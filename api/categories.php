<?php
/**
 * Categories CRUD endpoint
 *
 * GET    /api/categories.php        – List categories, sorted (public)
 * POST   /api/categories.php        – Create category (auth required)
 * PUT    /api/categories.php?id=X   – Update category (auth required)
 * DELETE /api/categories.php?id=X   – Delete category (auth required)
 *                                      Refuses if any app still uses it —
 *                                      reassign or clear those apps first.
 * PATCH  /api/categories.php        – Bulk reorder (auth required) — body: [{id, sort_order}, ...]
 *
 * @license CC BY-NC-SA 4.0
 */
require_once __DIR__ . '/cors.php';
require_once __DIR__ . '/config.php';
require_once __DIR__ . '/helpers.php';

$db     = getDB();
$method = $_SERVER['REQUEST_METHOD'];

/**
 * Turns a category name into a URL-safe, unique-enough slug.
 */
function slugify(string $name): string {
    $slug = strtolower(trim($name));
    $slug = preg_replace('/[^a-z0-9]+/', '-', $slug);
    return trim($slug, '-');
}

// ── LIST (public) ────────────────────────────────────────────
if ($method === 'GET') {
    $stmt = $db->query('SELECT * FROM tft_categories ORDER BY sort_order ASC, name ASC');
    jsonResponse($stmt->fetchAll());
}

// ── CREATE ───────────────────────────────────────────────────
if ($method === 'POST') {
    requireAuth();
    $data = getBody();
    $name = trim($data['name'] ?? '');
    if (!$name) {
        errorResponse('name is required');
    }

    $slug  = trim($data['slug'] ?? '') ?: slugify($name);
    $check = $db->prepare('SELECT id FROM tft_categories WHERE slug = ?');
    $check->execute([$slug]);
    if ($check->fetch()) {
        errorResponse('A category with that slug already exists', 409);
    }

    $stmt = $db->prepare(
        'INSERT INTO tft_categories (name, slug, colour_bg, colour_fg, sort_order)
         VALUES (?, ?, ?, ?, ?)'
    );
    $stmt->execute([
        $name,
        $slug,
        trim($data['colour_bg'] ?? '') ?: '#4B8BBE',
        trim($data['colour_fg'] ?? '') ?: '#FFFFFF',
        (int) ($data['sort_order'] ?? 0),
    ]);

    $id  = $db->lastInsertId();
    $row = $db->prepare('SELECT * FROM tft_categories WHERE id = ?');
    $row->execute([$id]);
    jsonResponse($row->fetch(), 201);
}

// ── UPDATE ───────────────────────────────────────────────────
if ($method === 'PUT') {
    requireAuth();
    $id = (int) ($_GET['id'] ?? 0);
    if (!$id) errorResponse('id parameter required');
    $data = getBody();

    $existing = $db->prepare('SELECT * FROM tft_categories WHERE id = ?');
    $existing->execute([$id]);
    $current = $existing->fetch();
    if (!$current) {
        errorResponse('Category not found', 404);
    }

    $name = trim($data['name'] ?? $current['name']);
    $slug = trim($data['slug'] ?? '') ?: $current['slug'];

    $check = $db->prepare('SELECT id FROM tft_categories WHERE slug = ? AND id != ?');
    $check->execute([$slug, $id]);
    if ($check->fetch()) {
        errorResponse('A category with that slug already exists', 409);
    }

    $stmt = $db->prepare(
        'UPDATE tft_categories SET name=?, slug=?, colour_bg=?, colour_fg=?, sort_order=?
         WHERE id=?'
    );
    $stmt->execute([
        $name,
        $slug,
        trim($data['colour_bg'] ?? $current['colour_bg']),
        trim($data['colour_fg'] ?? $current['colour_fg']),
        (int) ($data['sort_order'] ?? $current['sort_order']),
        $id,
    ]);

    $row = $db->prepare('SELECT * FROM tft_categories WHERE id = ?');
    $row->execute([$id]);
    jsonResponse($row->fetch());
}

// ── DELETE ───────────────────────────────────────────────────
if ($method === 'DELETE') {
    requireAuth();
    $id = (int) ($_GET['id'] ?? 0);
    if (!$id) errorResponse('id parameter required');

    $inUse = $db->prepare('SELECT COUNT(*) FROM tft_app_categories WHERE category_id = ?');
    $inUse->execute([$id]);
    if ((int) $inUse->fetchColumn() > 0) {
        errorResponse('This category is still assigned to one or more apps — reassign or clear them first', 409);
    }

    $db->prepare('DELETE FROM tft_categories WHERE id = ?')->execute([$id]);
    jsonResponse(['message' => 'Deleted']);
}

// ── REORDER ──────────────────────────────────────────────────
if ($method === 'PATCH') {
    requireAuth();
    $order = getBody(); // [{id, sort_order}, ...]
    $stmt  = $db->prepare('UPDATE tft_categories SET sort_order = ? WHERE id = ?');
    foreach ($order as $item) {
        $stmt->execute([(int) ($item['sort_order'] ?? 0), (int) ($item['id'] ?? 0)]);
    }
    jsonResponse(['message' => 'Order saved']);
}

errorResponse('Method not allowed', 405);
