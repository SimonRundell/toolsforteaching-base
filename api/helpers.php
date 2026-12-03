<?php
/**
 * Shared helper functions for the Tools for Teaching API
 * @license CC BY-NC-SA 4.0
 */

/**
 * Sends a JSON response and exits.
 *
 * @param mixed $data
 * @param int   $code HTTP status code
 */
function jsonResponse(mixed $data, int $code = 200): void {
    http_response_code($code);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

/**
 * Sends an error JSON response and exits.
 *
 * @param string $message
 * @param int    $code HTTP status code
 */
function errorResponse(string $message, int $code = 400): void {
    jsonResponse(['error' => $message], $code);
}

/**
 * Base64url-encodes a string (JWT uses this instead of plain base64).
 */
function base64UrlEncode(string $data): string {
    return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
}

/**
 * Base64url-decodes a string, or null if it isn't valid base64url.
 */
function base64UrlDecode(string $data): ?string {
    $decoded = base64_decode(strtr($data, '-_', '+/'), true);
    return $decoded === false ? null : $decoded;
}

/**
 * Issues a signed JWT (HS256 only) for the given payload claims.
 * `iat` and `exp` are set here and should not be passed in $claims.
 *
 * @param array $claims e.g. ['sub' => $userId]
 * @return string
 */
function jwtEncode(array $claims): string {
    $header = ['alg' => 'HS256', 'typ' => 'JWT'];
    $claims['iat'] = time();
    $claims['exp'] = time() + (TOKEN_EXPIRY_HOURS * 3600);

    $segments = [
        base64UrlEncode(json_encode($header)),
        base64UrlEncode(json_encode($claims)),
    ];
    $signingInput = implode('.', $segments);
    $signature    = hash_hmac('sha256', $signingInput, JWT_SECRET, true);
    $segments[]   = base64UrlEncode($signature);

    return implode('.', $segments);
}

/**
 * Verifies a JWT's signature and expiry and returns its claims, or null
 * if the token is missing, malformed, tampered with, expired, or signed
 * with anything other than HS256 (never trust the token's own "alg").
 *
 * @param string $token
 * @return array|null
 */
function jwtDecode(string $token): ?array {
    $parts = explode('.', $token);
    if (count($parts) !== 3) {
        return null;
    }
    [$headerB64, $claimsB64, $signatureB64] = $parts;

    $header = json_decode(base64UrlDecode($headerB64) ?? '', true);
    if (!is_array($header) || ($header['alg'] ?? '') !== 'HS256') {
        return null;
    }

    $expectedSignature = hash_hmac('sha256', "{$headerB64}.{$claimsB64}", JWT_SECRET, true);
    $actualSignature    = base64UrlDecode($signatureB64);
    if ($actualSignature === null || !hash_equals($expectedSignature, $actualSignature)) {
        return null;
    }

    $claims = json_decode(base64UrlDecode($claimsB64) ?? '', true);
    if (!is_array($claims) || !isset($claims['exp']) || time() >= $claims['exp']) {
        return null;
    }

    return $claims;
}

/**
 * Returns the authenticated user record if the Bearer token is a valid,
 * unexpired JWT for a user that still exists, or null.
 *
 * Auth is stateless (no server-side token table): logout simply discards
 * the client's copy of the token, and there is no server-side revocation
 * before a token's own expiry.
 *
 * @return array|null
 */
function getAuthUser(): ?array {
    $header = $_SERVER['HTTP_AUTHORIZATION']
           ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION']
           ?? '';
    if (!str_starts_with($header, 'Bearer ')) {
        return null;
    }

    $claims = jwtDecode(substr($header, 7));
    if (!$claims || empty($claims['sub'])) {
        return null;
    }

    $stmt = getDB()->prepare('SELECT * FROM tft_users WHERE id = ?');
    $stmt->execute([(int) $claims['sub']]);
    return $stmt->fetch() ?: null;
}

/**
 * Requires a valid auth token; exits with 401 if missing or invalid.
 *
 * @return array Authenticated user record
 */
function requireAuth(): array {
    $user = getAuthUser();
    if (!$user) {
        errorResponse('Unauthorized', 401);
    }
    return $user;
}

/**
 * Parses and returns the JSON request body as an associative array.
 *
 * @return array
 */
function getBody(): array {
    $raw = file_get_contents('php://input');
    return json_decode($raw, true) ?? [];
}
