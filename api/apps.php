<?php
/**
 * Apps CRUD endpoint
 *
 * GET    /api/apps.php         – List apps (public sees active only)
 *        Optional query params: category=<slug>[,<slug>...] (OR match),
 *        q=<search text> (matches title/description/more_info_body),
 *        page=<n>, per_page=<n> — omit page/per_page to get every matching
 *        row in one response (today's frontend does this; pagination is
 *        additive so nothing breaks before the Phase 3 UI adopts it).
 *        Every app carries a `categories` array: [{id, name, slug,
 *        colour_bg, colour_fg}]. The legacy badge/badge_class/badge_bg/
 *        badge_fg columns are still returned unchanged during the
 *        transition (see the rebuild proposal's rollout plan).
 * POST   /api/apps.php         – Create app (auth required)
 * PUT    /api/apps.php?id=X    – Update app (auth required)
 * DELETE /api/apps.php?id=X    – Delete app (auth required)
 * PATCH  /api/apps.php         – Bulk reorder (auth required) — body: [{id, sort_order}, ...]
 *
 * category_ids (int[]) may be sent on POST/PUT to set an app's categories.
 * Omitting the key on PUT leaves existing categories untouched, so the
 * current admin form (which doesn't send it yet) can't wipe them.
 *
 * @license CC BY-NC-SA 4.0
 */
require_once __DIR__ . '/cors.php';
require_once __DIR__ . '/config.php';
require_once __DIR__ . '/helpers.php';

$db     = getDB();
$method = $_SERVER['REQUEST_METHOD'];

/**
 * Attaches a `categories` array to each app row, in one extra query.
 *
 * @param array $apps Rows from tft_apps (each must have an `id`)
 * @return array
 */
function attachCategories(PDO $db, array $apps): array {
    if (!$apps) {
        return $apps;
    }
    $ids   = array_column($apps, 'id');
    $place = implode(',', array_fill(0, count($ids), '?'));

    $stmt = $db->prepare(
        "SELECT ac.app_id, c.id, c.name, c.slug, c.colour_bg, c.colour_fg
         FROM tft_app_categories ac
         JOIN tft_categories c ON c.id = ac.category_id
         WHERE ac.app_id IN ({$place})
         ORDER BY c.sort_order ASC, c.name ASC"
    );
    $stmt->execute($ids);

    $byApp = [];
    foreach ($stmt->fetchAll() as $row) {
        $byApp[$row['app_id']][] = [
            'id'        => (int) $row['id'],
            'name'      => $row['name'],
            'slug'      => $row['slug'],
            'colour_bg' => $row['colour_bg'],
            'colour_fg' => $row['colour_fg'],
        ];
    }

    foreach ($apps as &$app) {
        $app['categories'] = $byApp[$app['id']] ?? [];
    }
    return $apps;
}

/**
 * Replaces an app's category assignments. Called only when the request
 * body explicitly includes `category_ids` (even an empty array clears
 * them — omitting the key entirely leaves categories untouched).
 *
 * @param int   $appId
 * @param int[] $categoryIds
 */
function setAppCategories(PDO $db, int $appId, array $categoryIds): void {
    $db->prepare('DELETE FROM tft_app_categories WHERE app_id = ?')->execute([$appId]);
    if (!$categoryIds) {
        return;
    }
    $stmt = $db->prepare('INSERT IGNORE INTO tft_app_categories (app_id, category_id) VALUES (?, ?)');
    foreach (array_unique(array_map('intval', $categoryIds)) as $categoryId) {
        if ($categoryId > 0) {
            $stmt->execute([$appId, $categoryId]);
        }
    }
}

// ── LIST (public) ────────────────────────────────────────────
if ($method === 'GET') {
    $admin = getAuthUser();

    $where  = $admin ? ['1=1'] : ['a.active = 1'];
    $params = [];

    $categorySlugs = array_filter(array_map('trim', explode(',', $_GET['category'] ?? '')));
    if ($categorySlugs) {
        $place    = implode(',', array_fill(0, count($categorySlugs), '?'));
        $where[]  = "EXISTS (
            SELECT 1 FROM tft_app_categories ac2
            JOIN tft_categories c2 ON c2.id = ac2.category_id
            WHERE ac2.app_id = a.id AND c2.slug IN ({$place})
        )";
        array_push($params, ...$categorySlugs);
    }

    $q = trim($_GET['q'] ?? '');
    if ($q !== '') {
        $where[]  = '(a.title LIKE ? OR a.description LIKE ? OR a.more_info_body LIKE ?)';
        $like     = '%' . $q . '%';
        array_push($params, $like, $like, $like);
    }

    $whereSql = implode(' AND ', $where);

    $page    = isset($_GET['page']) ? max(1, (int) $_GET['page']) : null;
    $perPage = isset($_GET['per_page']) ? max(1, min(100, (int) $_GET['per_page'])) : null;

    $sql = "SELECT a.*, u.buymeacoffee_url AS author_bmc, u.github_url_stub AS author_github_stub
            FROM tft_apps a
            LEFT JOIN tft_users u ON u.id = a.author_id
            WHERE {$whereSql}
            ORDER BY a.sort_order ASC, a.id ASC";

    if ($page !== null && $perPage !== null) {
        $sql    .= ' LIMIT ? OFFSET ?';
        $stmt    = $db->prepare($sql);
        $i       = 1;
        foreach ($params as $p) { $stmt->bindValue($i++, $p); }
        $stmt->bindValue($i++, $perPage, PDO::PARAM_INT);
        $stmt->bindValue($i++, ($page - 1) * $perPage, PDO::PARAM_INT);
        $stmt->execute();

        $countStmt = $db->prepare("SELECT COUNT(*) FROM tft_apps a WHERE {$whereSql}");
        $countStmt->execute($params);
        header('X-Total-Count: ' . $countStmt->fetchColumn());
    } else {
        $stmt = $db->prepare($sql);
        $stmt->execute($params);
    }

    jsonResponse(attachCategories($db, $stmt->fetchAll()));
}

// ── CREATE ───────────────────────────────────────────────────
if ($method === 'POST') {
    $user = requireAuth();
    $data = getBody();

    $authorId = (int) ($data['author_id'] ?? $user['id']);
    if ($authorId === 0) $authorId = null;

    $db->beginTransaction();
    try {
        $stmt = $db->prepare(
            'INSERT INTO tft_apps
                 (app_key, title, description, image_path, image_alt,
                  badge, badge_class, badge_bg, badge_fg, launch_url, github_url,
                  more_info_title, more_info_body, sort_order, author_id)
             VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)'
        );
        $stmt->execute([
            trim($data['app_key']        ?? ''),
            trim($data['title']          ?? ''),
            trim($data['description']    ?? ''),
            trim($data['image_path']     ?? ''),
            trim($data['image_alt']      ?? ''),
            strtoupper(trim($data['badge']       ?? '')),
            trim($data['badge_class']    ?? ''),
            trim($data['badge_bg']       ?? ''),
            trim($data['badge_fg']       ?? ''),
            trim($data['launch_url']     ?? ''),
            trim($data['github_url']     ?? ''),
            trim($data['more_info_title']?? ''),
            $data['more_info_body']      ?? '',
            (int) ($data['sort_order']   ?? 0),
            $authorId,
        ]);

        $id = (int) $db->lastInsertId();
        if (array_key_exists('category_ids', $data)) {
            setAppCategories($db, $id, (array) $data['category_ids']);
        }
        $db->commit();
    } catch (Throwable $e) {
        $db->rollBack();
        throw $e;
    }

    $row = $db->prepare(
        'SELECT a.*, u.buymeacoffee_url AS author_bmc, u.github_url_stub AS author_github_stub
         FROM tft_apps a LEFT JOIN tft_users u ON u.id = a.author_id
         WHERE a.id = ?'
    );
    $row->execute([$id]);
    jsonResponse(attachCategories($db, [$row->fetch()])[0], 201);
}

// ── UPDATE ───────────────────────────────────────────────────
if ($method === 'PUT') {
    requireAuth();
    $id   = (int) ($_GET['id'] ?? 0);
    if (!$id) errorResponse('id parameter required');
    $data = getBody();

    $authorId = array_key_exists('author_id', $data) ? (int) $data['author_id'] : null;
    if ($authorId === 0) $authorId = null;

    $db->beginTransaction();
    try {
        $stmt = $db->prepare(
            'UPDATE tft_apps SET
                 app_key=?, title=?, description=?, image_path=?, image_alt=?,
                 badge=?, badge_class=?, badge_bg=?, badge_fg=?, launch_url=?, github_url=?,
                 more_info_title=?, more_info_body=?, sort_order=?, active=?, author_id=?
             WHERE id=?'
        );
        $stmt->execute([
            trim($data['app_key']        ?? ''),
            trim($data['title']          ?? ''),
            trim($data['description']    ?? ''),
            trim($data['image_path']     ?? ''),
            trim($data['image_alt']      ?? ''),
            strtoupper(trim($data['badge']       ?? '')),
            trim($data['badge_class']    ?? ''),
            trim($data['badge_bg']       ?? ''),
            trim($data['badge_fg']       ?? ''),
            trim($data['launch_url']     ?? ''),
            trim($data['github_url']     ?? ''),
            trim($data['more_info_title']?? ''),
            $data['more_info_body']      ?? '',
            (int) ($data['sort_order']   ?? 0),
            (int) ($data['active']       ?? 1),
            $authorId,
            $id,
        ]);

        if (array_key_exists('category_ids', $data)) {
            setAppCategories($db, $id, (array) $data['category_ids']);
        }
        $db->commit();
    } catch (Throwable $e) {
        $db->rollBack();
        throw $e;
    }

    $row = $db->prepare(
        'SELECT a.*, u.buymeacoffee_url AS author_bmc, u.github_url_stub AS author_github_stub
         FROM tft_apps a LEFT JOIN tft_users u ON u.id = a.author_id
         WHERE a.id = ?'
    );
    $row->execute([$id]);
    jsonResponse(attachCategories($db, [$row->fetch()])[0]);
}

// ── DELETE ───────────────────────────────────────────────────
if ($method === 'DELETE') {
    requireAuth();
    $id = (int) ($_GET['id'] ?? 0);
    if (!$id) errorResponse('id parameter required');
    $db->prepare('DELETE FROM tft_apps WHERE id = ?')->execute([$id]);
    jsonResponse(['message' => 'Deleted']);
}

// ── REORDER ──────────────────────────────────────────────────
if ($method === 'PATCH') {
    requireAuth();
    $order = getBody(); // [{id, sort_order}, ...]
    $stmt  = $db->prepare('UPDATE tft_apps SET sort_order = ? WHERE id = ?');
    foreach ($order as $item) {
        $stmt->execute([(int)($item['sort_order'] ?? 0), (int)($item['id'] ?? 0)]);
    }
    jsonResponse(['message' => 'Order saved']);
}

errorResponse('Method not allowed', 405);
