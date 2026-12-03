<?php
/**
 * Shared CORS handling — required first by every endpoint, before config.php.
 *
 * Reflects the Origin header back when it matches localhost on any port
 * (so Vite's dev server is accepted regardless of which port it's on),
 * sets the JSON content type, and answers OPTIONS preflight requests
 * directly.
 *
 * @license CC BY-NC-SA 4.0
 */

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';

if (preg_match('#^https?://localhost(:\d+)?$#', $origin) || preg_match('#^https?://127\.0\.0\.1(:\d+)?$#', $origin)) {
    header('Access-Control-Allow-Origin: ' . $origin);
}

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Authorization, Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}
