<?php
declare(strict_types=1);
final class FormFailure extends RuntimeException {
    public function __construct(int $status) { parent::__construct('Form unavailable', $status); }
}
function field(array $data, string $key, int $max, bool $required = true): string {
    $v = $data[$key] ?? '';
    if (!is_string($v) || !mb_check_encoding($v, 'UTF-8') || mb_strlen($v, 'UTF-8') > $max
        || preg_match('/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/', $v)) throw new FormFailure(400);
    $v = trim($v);
    if ($required && $v === '') throw new FormFailure(400);
    if ($key !== 'CONTACT_MESSAGE' && preg_match('/[\r\n]/', $v)) throw new FormFailure(400);
    return $v;
}
function domainMatches(string $host, string $domain): bool {
    $host = strtolower(rtrim($host, '.'));
    return $host === $domain || str_ends_with($host, '.' . $domain);
}
// Parse text locally. Links are never fetched, even when the host is unfamiliar.
function safeMessage(string $body, array $blocked): string {
    $pattern = '~(?:[a-z][a-z0-9+.-]*://[^\\s<>"\']+|(?:[\\pL\\pN_-]+\\.|[a-z0-9_-]+[。．｡](?=[a-z0-9_-]))+[\\pL\\pN-]+(?::[0-9]+)?(?:[/?\\#][^\\s<>"\']*)?)~iu';
    return preg_replace_callback($pattern, function($m) use ($blocked) {
        $raw = $m[0];
        $normalized = str_replace(['。','．','｡'],'.',$raw);
        $url = str_contains($normalized,'://') ? $normalized : 'https://'.$normalized;
        $host = parse_url($url, PHP_URL_HOST);
        if (is_string($host)) {
            foreach ($blocked as $domain) {
                if (domainMatches($host,$domain)) throw new FormFailure(400);
            }
        }
        return str_replace(['.',':','。','．','｡'],['[.]','[:]','[.]','[.]','[.]'],$raw);
    }, $body);
}
// Store only keyed counters. A unique key and a conditional update serialize concurrent reservations.
function reserve(PDO $db, string $secret, string $bucket, string $identity, int $seconds, int $limit): void {
    $now = time();
    $key = hash_hmac('sha256', $bucket . "\0" . $identity, $secret);
    $q = $db->prepare('INSERT INTO limits(k,until_ts,n) VALUES(?,?,1)
        ON CONFLICT(k) DO UPDATE SET n=CASE WHEN until_ts<=? THEN 1 ELSE n+1 END,
        until_ts=CASE WHEN until_ts<=? THEN excluded.until_ts ELSE until_ts END WHERE until_ts<=? OR n<?');
    $q->execute([$key,$now+$seconds,$now,$now,$now,$limit]);
    if ($q->rowCount() !== 1) throw new FormFailure(429);
}
function vendorPost(string $url, array $params, ?string $apiKey = null): array {
    $ch = curl_init($url);
    $headers = ['Content-Type: application/json','Accept: application/json'];
    if ($apiKey !== null) $headers[] = 'api-key: ' . $apiKey;
    curl_setopt_array($ch, [CURLOPT_HTTPHEADER=>$headers, CURLOPT_POST=>true,
        CURLOPT_POSTFIELDS=>json_encode($params, JSON_THROW_ON_ERROR), CURLOPT_RETURNTRANSFER=>true,
        CURLOPT_FOLLOWLOCATION=>false, CURLOPT_CONNECTTIMEOUT=>3, CURLOPT_TIMEOUT=>8]);
    $result = curl_exec($ch);
    $code = curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
    if ($result === false || $code < 200 || $code >= 300) throw new FormFailure(503);
    return $result === '' ? [] : json_decode($result, true, 16, JSON_THROW_ON_ERROR);
}
function processForm(array $d, string $hostname, string $ip, array $cfg, PDO $db, callable $post): void {
    $action = field($d,'action',12);
    if (!in_array($action,['contact','newsletter'],true) || ($d['email_address_check'] ?? '') !== '') throw new FormFailure(400);
    $secret = $cfg['secrets'][$action] ?? '';
    if (!$secret || strlen($cfg['counterKey'] ?? '') < 32 || empty($cfg['brevoKey'])) throw new FormFailure(503);
    if (in_array($hostname,['levchin.fr','www.levchin.fr'],true)
        && preg_match('/^[123]x0{10}/', $secret)) throw new FormFailure(503);
    $token = field($d,'token',2048);
    $email = field($d,'EMAIL',254);
    if (!filter_var($email,FILTER_VALIDATE_EMAIL)) throw new FormFailure(400);
    $lang = field($d,'language',2);
    if (!in_array($lang,['fr','en','es','de','it','pt','ja','ko','zh'],true)) throw new FormFailure(400);
    $name = field($d,'NOM',80,$action === 'contact');
    if ($action === 'contact') {
        $rules = require __DIR__ . '/domains.php';
        foreach ($rules['email'] as $domain) {
            if (domainMatches(substr(strrchr($email,'@'),1),$domain)) throw new FormFailure(400);
        }
        $subjects = ['maison'=>'Informations sur la Maison','collections'=>'Collections et créations',
            'collaboration'=>'Collaborations et perspectives','partnerships'=>'Partenariats et développement',
            'press'=>'Presse et médias','privacy'=>'Données personnelles'];
        $id = field($d,'subject',16);
        $subject = $id === 'other' ? field($d,'CONTACT_SUBJECT',200) : ($subjects[$id] ?? '');
        if (!$subject) throw new FormFailure(400);
        $message = field($d,'CONTACT_MESSAGE',500);
        $body = implode("\n",[$name,$subject,$message]);
        $body = safeMessage($body,$rules['links']);
        if (!filter_var($cfg['sender'] ?? '', FILTER_VALIDATE_EMAIL) || !filter_var($cfg['inbox'] ?? '', FILTER_VALIDATE_EMAIL)) throw new FormFailure(503);
        $url = 'https://api.brevo.com/v3/smtp/email';
        $payload = ['sender'=>['email'=>$cfg['sender']], 'to'=>[['email'=>$cfg['inbox']]],
            'replyTo'=>['email'=>$email], 'subject'=>'LEVCHIN | Contact', 'textContent'=>$body];
    } else {
        if (($d['OPT_IN'] ?? '') !== '1') throw new FormFailure(400);
        $title = field($d,'CIVILITE',10,false);
        if (!in_array($title,['','Madame','Monsieur'],true)) throw new FormFailure(400);
        $template = $cfg['doiTemplates'][$lang] ?? 0;
        if (!is_int($template) || $template < 1 || !is_int($cfg['listId'] ?? null) || $cfg['listId'] < 1) throw new FormFailure(503);
        $url = 'https://api.brevo.com/v3/contacts/doubleOptinConfirmation';
        $attrs = ['LANGUE_NEWSLETTER'=>$lang,'OPT_IN'=>true,'NOM'=>$name,'PRENOM'=>field($d,'PRENOM',80,false),'CIVILITE'=>$title];
        $payload = ['email'=>$email,'attributes'=>array_filter($attrs,fn($v)=>$v !== ''),
            'templateId'=>$template,'includeListIds'=>[$cfg['listId']],
            'redirectionUrl'=>'https://' . $hostname . '/' . ($lang === 'fr' ? '' : $lang.'/') . 'newsletter-confirmation'];
    }
    $db->exec('PRAGMA busy_timeout=3000');
    $db->exec('CREATE TABLE IF NOT EXISTS limits(k TEXT PRIMARY KEY, until_ts INTEGER NOT NULL,n INTEGER NOT NULL)');
    $db->exec('CREATE INDEX IF NOT EXISTS limits_expiry ON limits(until_ts)');
    $db->exec('DELETE FROM limits WHERE until_ts<=' . time());
    $key = $cfg['counterKey'];
    reserve($db,$key,'ip',$ip,600,15);
    reserve($db,$key,'service','global',60,120);
    $verdict = $post('https://challenges.cloudflare.com/turnstile/v0/siteverify',['secret'=>$secret,'response'=>$token]);
    $stamp = strtotime($verdict['challenge_ts'] ?? '') ?: 0;
    $age = time()-$stamp;
    if (($verdict['success'] ?? false) !== true || ($verdict['hostname'] ?? '') !== $hostname
        || ($verdict['action'] ?? '') !== $action || $age < -5 || $age >= 300) throw new FormFailure(403);
    reserve($db,$key,'token',$token,305,1);
    // Keep reservations on ambiguous upstream failures to avoid duplicate deliveries.
    reserve($db,$key,$action,strtolower($email),$action === 'newsletter' ? 3600 : 120,1);
    $post($url,$payload,$cfg['brevoKey']);
}

