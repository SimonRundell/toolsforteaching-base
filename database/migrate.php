<?php
/**
 * Lightweight migration runner — no framework, no shell-out to a DB client.
 *
 * Applies every database/migrations/*.sql file not yet recorded in
 * tft_schema_migrations, in filename order, via plain PDO. Each file is
 * split into statements with a quote-aware splitter (handles ' and ` with
 * backslash escaping) rather than a naive explode(';'), since migration
 * files can contain semicolons inside string literals.
 *
 * Usage (CLI only — never web-exposed):
 *   php database/migrate.php
 *
 * @license CC BY-NC-SA 4.0
 */

require_once __DIR__ . '/../api/config.php';

/**
 * Splits a SQL file's contents into individual statements, ignoring
 * semicolons inside '...' or `...` literals and stripping `-- ` line
 * comments and blank statements.
 *
 * @param string $sql
 * @return string[]
 */
function splitSqlStatements(string $sql): array {
    $statements = [];
    $current    = '';
    $inString   = null; // "'" or "`" while inside a literal, else null
    $len        = strlen($sql);

    for ($i = 0; $i < $len; $i++) {
        $ch = $sql[$i];

        if ($inString !== null) {
            $current .= $ch;
            if ($ch === '\\' && $inString === "'") {
                // consume the escaped character too
                if ($i + 1 < $len) {
                    $current .= $sql[++$i];
                }
                continue;
            }
            if ($ch === $inString) {
                $inString = null;
            }
            continue;
        }

        // A `-- ` line comment outside any string: skip to end of line
        // without scanning its contents, so a stray apostrophe in prose
        // (e.g. "proposal's") can never desync quote tracking.
        if ($ch === '-' && ($sql[$i + 1] ?? '') === '-') {
            $nl = strpos($sql, "\n", $i);
            $i  = ($nl === false) ? $len : $nl;
            continue;
        }

        if ($ch === "'" || $ch === '`') {
            $inString = $ch;
            $current .= $ch;
            continue;
        }

        if ($ch === ';') {
            $statements[] = trim($current);
            $current = '';
            continue;
        }

        $current .= $ch;
    }
    if (trim($current) !== '') {
        $statements[] = trim($current);
    }

    // Drop blank statements and stray `-- comment` only lines.
    return array_values(array_filter($statements, function (string $stmt): bool {
        $lines = array_filter(array_map('trim', explode("\n", $stmt)), function (string $l): bool {
            return $l !== '' && !str_starts_with($l, '--');
        });
        return count($lines) > 0;
    }));
}

$db = getDB();

$db->exec(
    'CREATE TABLE IF NOT EXISTS tft_schema_migrations (
        id INT AUTO_INCREMENT PRIMARY KEY,
        migration VARCHAR(191) NOT NULL UNIQUE,
        applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci'
);

$applied = $db->query('SELECT migration FROM tft_schema_migrations')->fetchAll(PDO::FETCH_COLUMN);

$files = glob(__DIR__ . '/migrations/*.sql');
sort($files);

if (!$files) {
    echo "No migration files found in database/migrations/.\n";
    exit(0);
}

foreach ($files as $file) {
    $name = basename($file);
    if (in_array($name, $applied, true)) {
        echo "skip  {$name} (already applied)\n";
        continue;
    }

    echo "apply {$name} ... ";
    $statements = splitSqlStatements(file_get_contents($file));

    try {
        foreach ($statements as $n => $stmt) {
            $db->exec($stmt);
        }
        $db->prepare('INSERT INTO tft_schema_migrations (migration) VALUES (?)')->execute([$name]);
        echo "ok (" . count($statements) . " statements)\n";
    } catch (PDOException $e) {
        echo "FAILED\n";
        fwrite(STDERR, "  statement " . ($n ?? '?') . ": " . $e->getMessage() . "\n");
        fwrite(STDERR, "  {$name} is NOT marked as applied — fix the issue and re-run.\n");
        exit(1);
    }
}

echo "Done.\n";
