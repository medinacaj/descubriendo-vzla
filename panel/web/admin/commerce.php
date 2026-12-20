<?php
declare(strict_types=1);
if (!isset($db, $view, $owner)) exit;
$privateSales = in_array($view, ['comercio','recibo','ventas'], true);
if ($privateSales && !$owner) stop('Solo administración.',403);
if (!$ready) stop('Todavía no se reciben solicitudes.',503);

$tiers = [
    'free'=>['Gratuita','Ficha en el directorio con un enlace directo a tu negocio.'],
    'plus'=>['Destacada','Visibilidad adicional en el directorio comercial.'],
    'premium'=>['Premium','Una campaña en portada, en Hospedajes o junto a un destino.'],
    'sponsor'=>['Patrocinador','Patrocinio acordado para un espacio y un período concretos.'],
];
$sectors = ['Hospedajes','Gastronomía','Experiencias','Transporte','Turismo','Comercio','Entretenimiento','Creadores','Eventos','Otros'];
$methods = ['transfer'=>'Transferencia bancaria','free'=>'Gratuita','gift'=>'Cortesía','exchange'=>'Intercambio'];
$stages = ['expired'=>'Solicitud vencida','new'=>'En evaluación','due'=>'Pendiente de transferencia','review'=>'Comprobante en revisión','correct'=>'Con observaciones','paid'=>'Abono confirmado','waived'=>'Sin pago requerido','rejected'=>'Rechazada','refunded'=>'Reembolsada'];
$db->exec("CREATE TABLE IF NOT EXISTS ad_rates(
 tier TEXT PRIMARY KEY, amount INTEGER NOT NULL, currency TEXT NOT NULL, days INTEGER NOT NULL, instructions TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS ad_orders(
 id INTEGER PRIMARY KEY AUTOINCREMENT, lead_id INTEGER UNIQUE, secret TEXT UNIQUE, created TEXT NOT NULL,
 tier TEXT NOT NULL, sector TEXT NOT NULL, requested TEXT NOT NULL, state TEXT NOT NULL DEFAULT 'new',
 method TEXT, amount INTEGER, currency TEXT, instructions TEXT, days INTEGER, ref TEXT, paid_day TEXT, receipt BLOB,
 hours TEXT, whatsapp TEXT, cover BLOB, credit TEXT, note TEXT, entry_id INTEGER UNIQUE, label TEXT, zone TEXT, details TEXT, link TEXT, placement TEXT, starts TEXT, ends TEXT,
 enabled INTEGER NOT NULL DEFAULT 0, views INTEGER NOT NULL DEFAULT 0, taps INTEGER NOT NULL DEFAULT 0,
 version INTEGER NOT NULL DEFAULT 1);
CREATE UNIQUE INDEX IF NOT EXISTS ad_ref ON ad_orders(currency,ref) WHERE ref IS NOT NULL AND state IN ('paid','refunded');
CREATE TRIGGER IF NOT EXISTS ad_remove_contact AFTER DELETE ON leads BEGIN
 UPDATE ad_orders SET lead_id=NULL,secret=NULL,receipt=NULL,instructions=NULL,note=NULL,
 ref=CASE WHEN state IN ('paid','refunded') THEN ref END,
 paid_day=CASE WHEN state IN ('paid','refunded') THEN paid_day END,
 state=CASE WHEN state IN ('new','due','review','correct') THEN 'expired' ELSE state END,
 version=version+1 WHERE lead_id=old.id;
END;");
require __DIR__.'/business.php';
function adMoney($amount,$currency) {
    return $currency.' '.number_format($amount/100,2,',','.');
}
function adCents($s) {
    if (!preg_match('/^(\d{1,8})(?:[.,](\d{1,2}))?$/D',$s,$m)) stop('Indica un importe positivo con dos decimales como máximo.');
    $amount=(int)$m[1]*100+(int)str_pad($m[2]??'',2,'0');
    if ($amount<1) stop('El importe debe ser positivo.');
    return $amount;
}
function adDays() {
    $n=val('days',3);
    if (!preg_match('/^[1-9][0-9]{0,2}$/D',$n)|| (int)$n>365) stop('Elige entre 1 y 365 días.');
    return (int)$n;
}
function adDate($date) {
    return day($date) && $date>='2000-01-01' && $date<='9998-12-31';
}
function adCode() {
    $hash=hash('sha256',strtoupper(val('code',48)));
    $row=run('SELECT * FROM ad_orders WHERE secret=? AND created>=?', $hash,date('Y-m-d',strtotime('-90 days')))->fetch();
    if (!$row) stop('El código es incorrecto o ha vencido.',404);
    return $row;
}
function adImage($field) {
    $file=$_FILES[$field]??[];
    if (($file['error']??4)!==UPLOAD_ERR_OK || $file['size']>2000000 ||
        !is_uploaded_file($file['tmp_name']) || !function_exists('imagecreatefromstring')) stop('Usa una imagen JPEG o PNG de hasta 2 MB.');
    $info=@getimagesize($file['tmp_name']);
    if (!$info || !in_array($info[2],[IMAGETYPE_JPEG,IMAGETYPE_PNG],true) ||
        $info[0]*$info[1]>5000000) stop('La imagen debe ser JPEG o PNG de hasta 5 megapíxeles.');
    $image=@imagecreatefromstring(file_get_contents($file['tmp_name']));
    if (!$image) stop('No se pudo validar la imagen.');
    if (imagesx($image)>1600) $image=imagescale($image,1600);
    ob_start();
    $ok=imagejpeg($image,null,86);
    $data=ob_get_clean();
    if (!$ok || !$data || strlen($data)>2000000) stop('Reduce el tamaño de la imagen.');
    return $data;
}
function adAvailable($row) {
    global $today;
    return $row && $row['enabled'] && $row['starts']<=$today && $row['ends']>=$today &&
        in_array($row['state'],['paid','waived'],true);
}
function adRequire($ok) {
    if (!$ok) stop('Esta operación ya no corresponde al estado actual. Actualiza la página.',409);
}
$rates=run('SELECT tier,amount,currency,days,instructions FROM ad_rates')->fetchAll(PDO::FETCH_UNIQUE);
$cutoff=date('Y-m-d',strtotime('-90 days'));
if ($privateSales || $post) run('DELETE FROM leads WHERE created<?',$cutoff);
if ($view==='anunciar' && $post) {
    limitRate('lead',4);
    $mail=val('email',160);
    $plan=val('plan',1);
    $tier=isset($_POST['tier'])?val('tier',12):($plan==='0'?'plus':'premium');
    $sector=isset($_POST['sector'])?val('sector',2):($stayOffer?'0':'9');
    if ($action!=='lead'||!filter_var($mail,FILTER_VALIDATE_EMAIL)||!isset($plans[$plan],$tiers[$tier],$sectors[$sector])||
        ($stayOffer&&($plan!=='3'||$sector!=='0'))||empty($_POST['consent'])||!empty($_POST['fax'])) stop('Revisa los datos y la autorización.');
    if (in_array($tier,['free','plus'],true)) $plan='0';
    if ($plan==='3'&&$sector!=='0') stop('El espacio de hospedajes está reservado para alojamientos.');
    $code=strtoupper(bin2hex(random_bytes(16)));
    $db->beginTransaction();
    run("INSERT INTO leads(company,email,plan,area,status,created) VALUES(?,?,?,?,?,?)",val('company',120),$mail,$plans[$plan].' · '.$tiers[$tier][0],val('area',100),$states[0],$today);
    run('INSERT INTO ad_orders(lead_id,secret,created,tier,sector,requested) VALUES(?,?,?,?,?,?)',(int)$db->lastInsertId(),hash('sha256',$code),$today,$tier,$sectors[$sector],$plans[$plan]);
    adHistory((int)$db->lastInsertId(),'lead');
    $db->commit();
    $_SESSION['new_ad_code']=$code;
    go('/admin/?v=anunciar&ok=1'.($stayOffer?'&espacio=hospedajes':''));
}
if ($view==='seguimiento' && $post) {
    limitRate('ad_status',20);
    $order=adCode();
    if ($action==='submitProof') {
        limitRate('ad_proof',5);
        adRequire(in_array($order['state'],['due','correct'],true)&&$order['method']==='transfer');
        $receipt=adImage('receipt');
        $ref=strtoupper(val('reference',40));
        if (!preg_match('/^[A-Z0-9 -]{4,40}$/D',$ref)||empty($_POST['redacted'])) stop('Revisa la referencia y oculta los datos personales.');
        $ref=str_replace([' ','-'],'',$ref);
        $paidDay=val('paid_day',10);
        if (strlen($ref)<4||!adDate($paidDay)||$paidDay>$today||$paidDay<$order['created']||
            adCents(val('amount',11))!==(int)$order['amount']) stop('La fecha, la referencia o el importe no coinciden con la propuesta.');
        $db->exec('BEGIN IMMEDIATE');
        if (run("SELECT 1 FROM ad_orders WHERE currency=? AND ref=? AND state IN ('paid','refunded')",$order['currency'],$ref)->fetchColumn())
            stop('No se pudo registrar la referencia. Solicita una revisión.',409);
        adRequire(run("UPDATE ad_orders SET state='review', ref=?, paid_day=?, receipt=?,note=NULL,version=version+1 WHERE id=? AND version=? AND secret IS NOT NULL",
            $ref,$paidDay,$receipt,$order['id'],$order['version'])->rowCount()===1);
        adHistory($order['id'],'submitProof');
        $db->exec('COMMIT');
        $order=adCode();
    } elseif ($action!=='track') stop('Acción inválida.');
}
if ($view==='recibo') {
    $image=run("SELECT receipt FROM ad_orders WHERE id=? AND state='review' AND created>=?",$id,$cutoff)->fetchColumn();
    if (!$image) stop('Comprobante no disponible.',404);
    header('Content-Type: image/jpeg');
    header('Content-Disposition: inline; filename="comprobante.jpg"');
    exit($image);
}
if ($view==='comercio' && $post) {
    $tier=val('tier',12);
    if (!isset($tiers[$tier])) stop('Modalidad desconocida.');
    if ($action==='unrate') {
        $db->beginTransaction();
        run('DELETE FROM ad_rates WHERE tier=?',$tier);
        audit('Tarifa retirada · '.$tier);
        $db->commit();
        go('/admin/?v=comercio&saved=1');
    }
    if ($action==='rate') {
        $currency=strtoupper(val('currency',3));
        if ($tier==='free'||!preg_match('/^[A-Z]{3}$/D',$currency)) stop('Revisa la moneda.');
        $db->beginTransaction();
        run('INSERT OR REPLACE INTO ad_rates VALUES(?,?,?,?,?)',$tier,adCents(val('amount',11)),$currency,adDays(),val('instructions',600));
        audit('Configuración comercial · '.$tier);
        $db->commit();
        go('/admin/?v=comercio&saved=1');
    }
    $db->exec('BEGIN IMMEDIATE');
    $o=run('SELECT * FROM ad_orders WHERE id=?',$id)->fetch();
    adRequire($o && $o['tier']===$tier && (string)$o['version']===val('version',12));
    $state=$o['state'];
    $detail='';
    if ($action==='follow'){
        adRequire($o['lead_id']&&!in_array($state,['refunded','rejected','expired'],true));
        $due=val('due',10,true);
        if ($due!==''&&!adDate($due)) stop('Fecha inválida.');
        if ($due) run('INSERT OR REPLACE INTO ad_follow VALUES(?,?)',$id,$due);
        else run('DELETE FROM ad_follow WHERE id=?',$id);
        $detail=$due?:'cancelado';
    } elseif ($action==='geo'){
        adRequire($o['starts']&&in_array($state,['paid','waived'],true));
        adCoordinates($id);
    } elseif ($action==='approve') {
        adRequire($state==='new' && $o['lead_id'] && !empty($_POST['checked']));
        $method=val('method',12);
        if (!isset($methods[$method])||(($tier==='free')!==($method==='free'))) stop('Revisa la modalidad.');
        $transfer=$method==='transfer';
        $rate=$rates[$tier]??null;
        if ($transfer&&!$rate) stop('Primero configura el importe, la moneda y la cuenta de destino.');
        if ($transfer) adRequire(hash_equals(hash('sha256',json_encode($rate)),val('quote',64)));
        run('UPDATE ad_orders SET state=?,method=?,amount=?,currency=?,days=?,instructions=? WHERE id=?',
            $transfer?'due':'waived',$method,$transfer?$rate['amount']:0,$transfer?$rate['currency']:null,
            $transfer?$rate['days']:adDays(),$transfer?$rate['instructions']:null,$id);
        run("UPDATE leads SET status='Aceptada' WHERE id=?",$o['lead_id']);
    } elseif ($action==='reject') {
        adRequire(in_array($state,['new','due','correct'],true));
        run("UPDATE ad_orders SET state='rejected',note=?,instructions=NULL WHERE id=?",val('note',240),$id);
        run("UPDATE leads SET status='Cerrada' WHERE id=?",$o['lead_id']);
    } elseif ($action==='observe') {
        adRequire($state==='review');
        run("UPDATE ad_orders SET state='correct',note=?,receipt=NULL,ref=NULL,paid_day=NULL WHERE id=?",val('note',240),$id);
    } elseif ($action==='confirm') {
        adRequire($state==='review' && $o['receipt'] && $o['ref'] && !empty($_POST['verified']));
        if (run("SELECT 1 FROM ad_orders WHERE currency=? AND ref=? AND state IN ('paid','refunded')",$o['currency'],$o['ref'])->fetchColumn()) stop('Ya hay un abono confirmado con esta referencia.',409);
        run("UPDATE ad_orders SET state='paid',receipt=NULL,instructions=NULL WHERE id=?",$id);
    } elseif ($action==='publish') {
        adRequire(in_array($state,['paid','waived'],true)&&!$o['enabled']&&!empty($_POST['checked']));
        adCoordinates($id);
        $label=val('label',120); $zone=val('zone',100); $details=val('details',900); $link=val('link',600);
        $hours=val('hours',150,true);
        $whatsapp=val('whatsapp',15,true);
        if ($whatsapp!==''&&!preg_match('/^[1-9][0-9]{7,14}$/D',$whatsapp)) stop('Revisa el teléfono e incluye el código de país sin signos.');
        $cover=null; $credit='';
        if (($_FILES['cover']['error']??UPLOAD_ERR_NO_FILE)!==UPLOAD_ERR_NO_FILE) {
            $credit=val('credit',240);
            if (empty($_POST['authorized'])) stop('Confirma la autorización de la fotografía.');
            $cover=adImage('cover');
        }
        $starts=val('starts',10);
        if (!adDate($starts)||$starts<$today||!urlOK($link)) stop('Revisa la fecha de inicio y el enlace HTTPS.');
        $ends=date('Y-m-d',strtotime($starts.' +'.($o['days']-1).' days'));
        $placement=val('placement',150,true);
        if (!isset($catalog[$placement])&&!in_array($placement,['','directorio','hospedajes'],true)) stop('Espacio desconocido.');
        if (in_array($tier,['free','plus'],true)&&$placement!=='directorio') stop('Esta modalidad corresponde al directorio.');
        if ($placement==='hospedajes'&&$o['sector']!=='Hospedajes') stop('Selecciona un alojamiento.');
        $entryId=$o['entry_id'];
        adRequire(!$entryId && !$o['starts']);
        if ($tier!=='free') {
            adRoom($placement,$starts,$ends,0);
            run("INSERT INTO entries(kind,title,body,url,area,start,end,live,credit,photo,reviewed,price,paid) VALUES('anuncio',?,?,?,?,?,?,1,?,?,?,0,0)",$label,$details,$link,$placement,$starts,$ends,$credit,$cover,$today);
            $entryId=(int)$db->lastInsertId();
        }
        run('UPDATE ad_orders SET enabled=1,entry_id=?,label=?,zone=?,details=?,link=?,placement=?,starts=?,ends=?,hours=?,whatsapp=?,cover=?,credit=? WHERE id=?',
            $entryId,$label,$zone,$details,$link,$placement,$starts,$ends,$hours,$whatsapp,$entryId?null:$cover,$credit,$id);
    } elseif (in_array($action,['pause','resume','refund'],true)) {
        $resume=$action==='resume';
        if ($action==='refund') {
            adRequire($state==='paid' && !empty($_POST['verified']));
            run("UPDATE ad_orders SET state='refunded' WHERE id=?",$id);
        } else {
            adRequire($o['starts']&&$o['ends']>=$today&&in_array($state,['paid','waived'],true)&&$resume!==((bool)$o['enabled']));
        }
        if ($resume && $o['entry_id']) adRoom($o['placement'],$o['starts'],$o['ends'],$o['entry_id']);
        if ($o['entry_id']) run('UPDATE entries SET live=? WHERE id=?',(int)$resume,$o['entry_id']);
        run('UPDATE ad_orders SET enabled=? WHERE id=?',(int)$resume,$id);
    } else stop('Acción no reconocida.');
    run('UPDATE ad_orders SET version=version+1 WHERE id=?',$id);
    if (in_array($action,['refund','reject'],true)) run('DELETE FROM ad_follow WHERE id=?',$id);
    adHistory($id,$action,$detail);
    audit('Publicidad #'.$id.' · '.$action);
    $db->exec('COMMIT');
    go('/admin/?v=comercio&id='.$id.'&saved=1');
}
require __DIR__.'/commerce_views.php';
