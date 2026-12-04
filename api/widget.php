<?php
declare(strict_types=1);
ini_set('display_errors','0');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
try {
    $cfg = require dirname(__DIR__,2) . '/levchin-private/forms.php';
    if (!in_array($_SERVER['HTTP_HOST'] ?? '', $cfg['hosts'], true)) throw new RuntimeException();
    if (in_array($_SERVER['HTTP_HOST'], ['levchin.fr','www.levchin.fr'], true)) {
        foreach ($cfg['sites'] as $site) {
            if (preg_match('/^[123]x0{10}/', $site)) throw new RuntimeException();
        }
    }
    echo json_encode(['contact'=>$cfg['sites']['contact'], 'newsletter'=>$cfg['sites']['newsletter']], JSON_THROW_ON_ERROR);
} catch (Throwable $e) {
    http_response_code(503);
    echo '{}';
}

