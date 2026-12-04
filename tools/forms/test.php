<?php
declare(strict_types=1);
if (PHP_SAPI !== 'cli') exit;
require __DIR__ . '/server.php';
$cfg = ['counterKey'=>str_repeat('x',32),'brevoKey'=>'fixture','sender'=>'sender@example.invalid',
    'inbox'=>'inbox@example.invalid','listId'=>42,'doiTemplates'=>['fr'=>1],
    'secrets'=>['contact'=>'fixture1','newsletter'=>'fixture2']];
$contact = ['action'=>'contact','token'=>'synthetic','language'=>'fr','EMAIL'=>'test@example.invalid',
    'NOM'=>'Example','subject'=>'press','CONTACT_MESSAGE'=>'Document https://example.org/article'];
$news = ['action'=>'newsletter','token'=>'synthetic','language'=>'fr','EMAIL'=>'test@example.invalid','OPT_IN'=>'1'];
function runCase(string $name,array $input,int $expected,array $changes=[],string $outage='',?PDO $db=null): void {
    global $cfg;
    $attempts = 0;
    $mock = function($url,$payload,$key=null) use ($changes,$input,$outage,&$attempts) {
        if ($key === null) {
            if ($outage === 'verify') throw new FormFailure(503);
            return $changes + ['success'=>true,'hostname'=>'levchin.fr','action'=>$input['action'],'challenge_ts'=>gmdate('c')];
        }
        $attempts++;
        if ($outage === 'delivery') throw new FormFailure(503);
        if ($input['action']==='newsletter') {
            if (!str_ends_with($url,'/doubleOptinConfirmation') || $payload['includeListIds']!==[42]) throw new LogicException('DOI');
        } elseif (isset($payload['htmlContent']) || str_contains($payload['textContent'],'example.org') || $payload['to'][0]['email']!=='inbox@example.invalid') {
            throw new LogicException('Unsafe delivery');
        }
        return [];
    };
    $status = 200;
    try { processForm($input,'levchin.fr','192.0.2.1',$cfg,$db ?? new PDO('sqlite::memory:'),$mock); }
    catch (FormFailure $e) { $status=$e->getCode(); }
    if ($status !== $expected || $attempts !== (int)($expected===200 || $outage==='delivery')) throw new LogicException($name.' status '.$status.' attempts '.$attempts);
    echo "PASS $name\n";
}
runCase('contact',$contact,200);
runCase('newsletter DOI',$news,200);
runCase('missing token',['token'=>'']+$news,400);
runCase('invalid token',$contact,403,['success'=>false]);
runCase('expired',$contact,403,['challenge_ts'=>gmdate('c',time()-300)]);
runCase('wrong action',$news,403,['action'=>'contact']);
runCase('wrong hostname',$news,403,['hostname'=>'example.invalid']);
runCase('consent',['OPT_IN'=>'']+$news,400);
runCase('trap',['email_address_check'=>'filled']+$contact,400);
runCase('blocked email',['EMAIL'=>'test@sub.probox.my.id']+$contact,400);
runCase('blocked link',['CONTACT_MESSAGE'=>'test.je-partage.online']+$contact,400);
runCase('independent host',['CONTACT_MESSAGE'=>'https://je-partage.online.example.org']+$contact,200);
runCase('length limit',['NOM'=>str_repeat('x',81)]+$contact,400);
runCase('verification outage',$contact,503,[],'verify');
$db=new PDO('sqlite::memory:');
runCase('delivery outage',$news,503,[],'delivery',$db);
runCase('reused token',$news,429,[],'',$db);
runCase('duplicate recipient',['token'=>'fresh']+$news,429,[],'',$db);


runCase('blocked absolute URL',['CONTACT_MESSAGE'=>'https://sub.je-partage.online/link']+$contact,400);
runCase('legitimate reference in path',['CONTACT_MESSAGE'=>'https://safe.example.org/report/je-partage.online']+$contact,200);
runCase('plaintext markup',['CONTACT_MESSAGE'=>'A sample <title> in a design brief']+$contact,200);
runCase('custom subject',['subject'=>'other','CONTACT_SUBJECT'=>'An enquiry']+$contact,200);
runCase('missing custom subject',['subject'=>'other']+$contact,400);
$db=new PDO('sqlite::memory:');
for ($i=0;$i<15;$i++) {
    runCase('ip budget '.($i+1),['token'=>'ticket'.$i,'EMAIL'=>'trial'.$i.'@example.invalid']+$contact,200,[],'',$db);
}
runCase('ip budget exceeded',['token'=>'last','EMAIL'=>'last@example.invalid']+$contact,429,[],'',$db);
