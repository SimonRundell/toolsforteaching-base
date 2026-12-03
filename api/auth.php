<?php
/**
 * Authentication endpoint
 *
 * POST   /api/auth.php  – Login; returns {token, expires_at, user}
 * GET    /api/auth.php  – Verify current token; returns {user}
 * DELETE /api/auth.php  – Logout
 *
 * Auth is stateless JWT: there is no server-side token table, so logout
 * only tells the client to discard its copy. A token remains technically
 * valid, from the server's point of view, until its own expiry.
 *
 * @license CC BY-NC-SA 4.0
 */
require_once __DIR__ . '/cors.php';
require_once __DIR__ . '/config.php';
require_once __DIR__ . '/helpers.php';

$method = $_SERVER['REQUEST_METHOD'];

function publicUser(array $user): array {
    return [
        'id'               => (int) $user['id'],
        'username'         => $user['username'],
        'email'            => $user['email'],
        'github_url_stub'  => $user['github_url_stub'],
        'buymeacoffee_url' => $user['buymeacoffee_url'],
        'college_email'    => $user['college_email'],
    ];
}

// ── LOGIN ────────────────────────────────────────────────────
if ($method === 'POST') {
    $body     = getBody();
    $username = trim($body['username'] ?? '');
    $password = $body['password'] ?? '';

    if (!$username || !$password) {
        errorResponse('Username and password are required');
    }

    $db   = getDB();
    $stmt = $db->prepare('SELECT * FROM tft_users WHERE username = ?');
    $stmt->execute([$username]);
    $user = $stmt->fetch();

    if (!$user || !password_verify($password, $user['password_hash'])) {
        errorResponse('Invalid credentials', 401);
    }

    $token     = jwtEncode(['sub' => (int) $user['id']]);
    $expiresAt = date('Y-m-d H:i:s', time() + TOKEN_EXPIRY_HOURS * 3600);

    jsonResponse([
        'token'      => $token,
        'expires_at' => $expiresAt,
        'user'       => publicUser($user),
    ]);
}

// ── VERIFY ───────────────────────────────────────────────────
if ($method === 'GET') {
    $user = requireAuth();
    jsonResponse(['user' => publicUser($user)]);
}

// ── LOGOUT ───────────────────────────────────────────────────
if ($method === 'DELETE') {
    requireAuth();
    // Stateless JWT: nothing to revoke server-side. The client deletes its
    // stored token; this endpoint exists so the frontend has a logout call
    // that behaves the same shape as before.
    jsonResponse(['message' => 'Logged out']);
}

errorResponse('Method not allowed', 405);
