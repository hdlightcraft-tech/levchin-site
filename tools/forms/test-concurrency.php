<?php
declare(strict_types=1);
if (PHP_SAPI !== 'cli') exit;
require __DIR__.'/server.php';
if (isset($argv[1])) {
    $db = new PDO('sqlite:'.$argv[1]);
    $db->exec('PRAGMA busy_timeout=5000');
    try {
        reserve($db,'fixture','recipient','same@example.invalid',120,1);
        exit(0);
    } catch (FormFailure $e) { exit($e->getCode() === 429 ? 2 : 1); }
}
$file = tempnam(sys_get_temp_dir(),'levchin-rate');
try {
    $db = new PDO('sqlite:'.$file);
    $db->exec('CREATE TABLE limits(k TEXT PRIMARY KEY,until_ts INTEGER NOT NULL,n INTEGER NOT NULL)');
    $workers = [];
    for ($i=0; $i<8; $i++) {
        $command = [PHP_BINARY];
        if (PHP_OS_FAMILY==='Windows') array_push($command,'-d','extension_dir='.ini_get('extension_dir'),'-d','extension=pdo_sqlite');
        array_push($command,__FILE__,$file);
        $workers[] = proc_open($command,[], $pipes);
    }
    $statuses = array_map('proc_close',$workers);
    sort($statuses);
    if ($statuses !== [0,2,2,2,2,2,2,2]) throw new RuntimeException('Reservation race failed');
    echo "PASS: one reservation accepted across eight PHP processes\n";
} finally {
    unset($db);
    unlink($file);
}

