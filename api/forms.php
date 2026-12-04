<?php
declare(strict_types=1);
ini_set('display_errors','0');
require __DIR__ . '/../tools/forms/server.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
try {
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        header('Allow: POST');
        throw new FormFailure(405);
    }
    $private = dirname(__DIR__, 2) . '/levchin-private';
    $cfg = require $private . '/forms.php';
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    if (!in_array($origin, array_map(fn($host) => 'https://' . $host, $cfg['hosts']), true)
        || $origin !== 'https://' . ($_SERVER['HTTP_HOST'] ?? '')) {
        throw new FormFailure(403);
    }
    if (strtolower(trim(explode(';', $_SERVER['CONTENT_TYPE'] ?? '')[0])) !== 'application/json') {
        throw new FormFailure(415);
    }
    $raw = file_get_contents('php://input', false, null, 0, 12289);
    if ($raw === false || strlen($raw) > 12288) throw new FormFailure(413);
    $input = json_decode($raw, true, 8);
    if (!is_array($input)) throw new FormFailure(400);
    umask(0077);
    $db = new PDO('sqlite:' . $private . '/limits.sqlite');
    $db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    processForm($input, substr($origin, 8), $_SERVER['REMOTE_ADDR'], $cfg, $db, 'vendorPost');
    echo '{"success":true}';
} catch (Throwable $e) {
    $status = $e instanceof FormFailure ? $e->getCode() : 503;
    if ($status === 503) error_log('LEVCHIN form service unavailable');
    http_response_code($status);
    echo '{"success":false}';
}

