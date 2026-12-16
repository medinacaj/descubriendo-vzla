<?php
declare(strict_types=1);
ini_set('display_errors','0');
date_default_timezone_set('America/Caracas');
header('Cache-Control: private, no-store');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');
header("Content-Security-Policy: default-src 'self'; frame-ancestors 'none'; form-action 'self'; base-uri 'none'; object-src 'none'");
function stop($msg,$status=400){http_response_code($status);exit(htmlspecialchars($msg,ENT_QUOTES,'UTF-8'));}
set_exception_handler(function($e){error_log('Panel VEM '.get_class($e).' línea '.$e->getLine());stop('Servicio temporalmente no disponible.',503);});
if(($_SERVER['HTTPS']??'')!=='on')stop('Usa HTTPS para acceder.',403);
function h($v){return htmlspecialchars((string)$v,ENT_QUOTES|ENT_SUBSTITUTE,'UTF-8');}
function val($key,$len=200,$optional=false){
 $s=$_POST[$key]??''; if(!is_string($s)||strlen($s)>$len||!preg_match('//u',$s)||(!$optional&&trim($s)===''))stop('Revisa el campo '.$key);
 return trim($s);
}
function run($sql,...$args){global $db;$q=$db->prepare($sql);$q->execute($args);return $q;}
function go($path='/admin/'){header('Location: '.$path,true,303);exit;}
function day($d){return preg_match('/^\d{4}-\d{2}-\d{2}$/D',$d)&&date('Y-m-d',strtotime($d)?:0)===$d;}
function urlOK($u){return filter_var($u,FILTER_VALIDATE_URL)&&str_starts_with($u,'https://')&&!str_contains($u,'@');}
function jsonOut($v){header('Content-Type: application/json');exit(json_encode($v,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR));}
$dir=dirname(__DIR__,2).'/.vem-pulsove';
umask(0077);
if(!extension_loaded('pdo_sqlite'))stop('Se requiere PDO SQLite en el hosting.',503);
if(!is_dir($dir)&&!mkdir($dir,0700))stop('Falta el directorio privado.',503);
$db=new PDO('sqlite:'.$dir.'/guia.sqlite',null,null,[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC]);
$db->exec("PRAGMA busy_timeout=4000;
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, name TEXT UNIQUE, hash TEXT, role TEXT, enabled INTEGER DEFAULT 1);
CREATE TABLE IF NOT EXISTS entries(id INTEGER PRIMARY KEY, kind TEXT, title TEXT, body TEXT, url TEXT, area TEXT, start TEXT, end TEXT, live INTEGER, credit TEXT, photo BLOB, clicks INTEGER DEFAULT 0, reviewed TEXT, price INTEGER, paid INTEGER);
CREATE TABLE IF NOT EXISTS leads(id INTEGER PRIMARY KEY, company TEXT,email TEXT,plan TEXT,area TEXT,status TEXT,created TEXT);
CREATE TABLE IF NOT EXISTS audit(id INTEGER PRIMARY KEY,who TEXT,what TEXT,stamp TEXT);
CREATE TABLE IF NOT EXISTS limits(k TEXT PRIMARY KEY,n INTEGER,until INTEGER);");
$view=$_GET['v']??'';$today=date('Y-m-d');$post=$_SERVER['REQUEST_METHOD']==='POST';
$visible="live=1 AND start<='$today' AND (end='' OR end>='$today')";
$id=(int)($_GET['id']??0);
$types=['nota'=>'Noticia','evento'=>'Evento','ficha'=>'Ficha adicional','actualizacion'=>'Actualización de ficha','anuncio'=>'Patrocinado'];
$plans=['Directorio comercial','Patrocinio por destino','Patrocinio de portada','Patrocinio en Hospedajes'];
$stayOffer=$view==='anunciar'&&($_GET['espacio']??'')==='hospedajes';
$states=['Nueva','En conversación','Propuesta enviada','Aceptada','Cerrada'];
$catalog=json_decode(file_get_contents(__DIR__.'/catalogo.json'),true,512,JSON_THROW_ON_ERROR);
require __DIR__.'/catalog.php';
if($view==='feed'){
 $area=$_GET['area']??'';
 if(!is_string($area)||($area!==''&&$area!=='directorio'&&$area!=='hospedajes'&&!isset($catalog[$area])))stop('Destino desconocido.');
 $q=run("SELECT id,kind,title,body,url,area,start,end,credit,photo IS NOT NULL AS image,reviewed FROM entries WHERE $visible AND (area=? OR (?='' AND kind!='actualizacion' AND kind!='anuncio')) ORDER BY id DESC",$area,$area);
 $out=[];$counts=[];
 foreach($q as $item){$k=$item['kind'];$counts[$k]=($counts[$k]??0)+1;if($counts[$k]<=($k==='anuncio'?3:($k==='actualizacion'?1:4)))$out[]=$item;}
 jsonOut($out);
}
if($view==='photo'){
 $img=run("SELECT photo FROM entries WHERE id=? AND $visible",$id)->fetchColumn();
 if(!$img)stop('Imagen no disponible.',404);
 header('Content-Type: image/jpeg');exit($img);
}
if($view==='click'){
 if(!$post||($_SERVER['HTTP_X_VEM']??'')!=='1')stop('Solicitud inválida.',403);
 run("UPDATE entries SET clicks=clicks+1 WHERE id=? AND kind='anuncio' AND $visible",$id);exit;
}
session_name('__Host-vem');
ini_set('session.use_strict_mode','1');
session_set_cookie_params(['secure'=>true,'httponly'=>true,'samesite'=>'Lax','path'=>'/']);
session_start();
if(($_SESSION['last']??time())<time()-1800)$_SESSION=[];
$_SESSION['last']=time();$_SESSION['csrf']??=bin2hex(random_bytes(32));
function csrf(){echo '<input type="hidden" name="csrf" value="'.h($_SESSION['csrf']).'">';}
function audit($what){global $user;run('INSERT INTO audit(who,what,stamp) VALUES(?,?,?)',$user['name']??'Sistema',$what,date('Y-m-d H:i'));}
function limitRate($scope,$max){
 $key=hash('sha256',$scope.($_SERVER['REMOTE_ADDR']??''));
 run('DELETE FROM limits WHERE until<?',time());
 run('INSERT INTO limits VALUES(?,1,?) ON CONFLICT(k) DO UPDATE SET n=n+1',$key,time()+900);
 if(run('SELECT n FROM limits WHERE k=?',$key)->fetchColumn()>$max)stop('Espera 15 minutos antes de volver a intentar.',429);
}
function options($a,$selected=''){foreach($a as $key=>$label)echo '<option value="'.h($key).'"'.((string)$selected===(string)$key?' selected':'').'>'.h($label).'</option>';}
function page($title){
 global $view,$owner,$user,$stayOffer;
 $public=in_array($view,['anunciar','aportar','opinar','stay','status'],true);
 $login=!$user && !$public && in_array($title,['Acceso editorial','Activa tu panel'],true);
 $office=$user && !$public && in_array($title,['Panel de la guía','Mi establecimiento','Solicitudes y propietarios','Reservas y pagos directos','Portada y textos','Aportes de la guía'],true);
 $assets='<link rel="stylesheet" href="/admin/panel.css">';
 $attr='';
 if($stayOffer){
  $attr=' class="stay-offer"';
  $assets.='<link rel="stylesheet" href="/atlas/inicio.css">';
 }
 if($office||$login){
  $assets='<link rel="stylesheet" href="/admin/studio.css?v=261215"><script defer src="/admin/editor.js?v=261215"></script>';
  $attr=$login?' class="signin"':' data-office="'.h($user['role']).'" data-screen="'.h(is_string($view)?$view:'').'"';
  if($office&&$owner&&is_file(__DIR__.'/aportes.php'))$attr.=' data-inbox';
 }
 echo '<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>'.h($title).' · Venezuela en el Mapa</title>'.$assets.'<main'.$attr.'><nav><a href="/">Venezuela en el Mapa</a><span>Guía turística y comercial</span></nav><h1>'.h($title).'</h1>';
}
$ready=(bool)run("SELECT COUNT(*) FROM users")->fetchColumn();
$user=run('SELECT id,name,role FROM users WHERE id=? AND enabled=1',$_SESSION['uid']??0)->fetch();
$owner=$user&&$user['role']==='admin';
if($post&&!hash_equals($_SESSION['csrf'],val('csrf',64)))stop('Actualiza la página para continuar.',403);
$action=$post?val('action',24):'';
require __DIR__.'/community.php';
if($view==='anunciar'){
 if(!$post)page($stayOffer?'Promociona tu hospedaje':'Anuncia tu negocio');
 if(!$ready)exit('<p>Las solicitudes aún no están abiertas.</p>');
 if($post){
  limitRate('lead',4);
  $mail=val('email',160);$plan=val('plan',1);
  if(!filter_var($mail,FILTER_VALIDATE_EMAIL)||!isset($plans[$plan])||($stayOffer&&$plan!=='3')||empty($_POST['consent'])||!empty($_POST['fax']))stop('Revisa el correo y la autorización.');
  run('DELETE FROM leads WHERE created<?',date('Y-m-d',strtotime('-90 days')));
  run("INSERT INTO leads(company,email,plan,area,status,created) VALUES(?,?,?,?,?,?)",val('company',120),$mail,$plans[$plan],val('area',100),$states[0],$today);
  go('/admin/?v=anunciar&ok=1'.($stayOffer?'&espacio=hospedajes':''));
 }
 if(isset($_GET['ok']))exit('<section><h2>Solicitud recibida</h2><p>Quedó registrada para revisión. No se realizó ningún cobro.</p><a href="/">Volver a la guía</a></section>');
 ?>
 <?php if($stayOffer){ ?>
 <div class="stay-scope"><b>Tu posada, hotel, finca o estancia en la guía</b>
 <p>Presenta tu alojamiento con una foto autorizada, una descripción y un enlace de contacto. Tu campaña aparecerá con la etiqueta «Patrocinado» en <a href="/#hospedajes">Hospedajes</a>, justo debajo del Atlas.</p></div>
 <p>Indica dónde está tu negocio y a qué correo podemos enviarte una propuesta con fechas y precio. Enviar esta solicitud es gratuito.</p>
 <?php }else{ ?>
 <p>Presenta tu posada, restaurante o experiencia a quienes están preparando su viaje. Elige un espacio para solicitar una propuesta.</p>
 <div class="grid"><section><b>Directorio comercial</b><p>Una presentación en la sección de negocios con enlace a tu sitio.</p></section><section><b>Por destino</b><p>Tu negocio junto a la ficha de un lugar relacionado.</p></section><section><b>Portada</b><p>Una campaña por fechas en la página principal.</p></section><section><b>Hospedajes</b><p>Una campaña para posadas, hoteles, fincas y estancias.</p></section></div>
 <?php } ?>
 <form method="post"><?php csrf() ?><input type="hidden" name="action" value="lead"><input hidden name="fax" tabindex="-1" autocomplete="off">
 <label><?=$stayOffer?'Nombre del hospedaje':'Nombre del negocio'?><input name="company" maxlength="120" required></label><label>Ciudad o estado<input name="area" maxlength="100" required></label>
 <label>Correo comercial<input type="email" name="email" maxlength="160" required></label><?php if($stayOffer){ ?><input type="hidden" name="plan" value="3"><?php }else{ ?><label>Espacio de interés<select name="plan"><?php options($plans) ?></select></label><?php } ?>
 <label><input type="checkbox" required name="consent"> Autorizo el uso de estos datos para gestionar mi solicitud durante 90 días. <a href="/privacidad/">Privacidad</a></label>
 <p>Los espacios se identifican como patrocinados. Los precios se acuerdan por separado. La solicitud no garantiza publicación ni modifica las recomendaciones editoriales.</p>
 <button>Solicitar propuesta</button></form></main><?php exit;
}
if(!$user){
 $file=$dir.'/activar.txt';
 if(!$ready&&!file_exists($file)){
  $fp=fopen($file,'x');if($fp){fwrite($fp,bin2hex(random_bytes(24)));fclose($fp);}
 }
 if($post){
  limitRate('login',8);
  $name=val('name',48);$pass=val('pass',72);
  if(!$ready){
   $token=trim((string)file_get_contents($file));
   if(strlen($token)!==48||!hash_equals($token,val('token',48))||strlen($pass)<14||!preg_match('/^[a-zA-Z0-9_.-]{3,48}$/D',$name))stop('Verifica el código, el usuario y la contraseña.',403);
   run("INSERT INTO users(id,name,hash,role) VALUES(1,?,?,'admin')",$name,password_hash($pass,PASSWORD_DEFAULT));
   unlink($file);
  }
  $u=run('SELECT * FROM users WHERE name=? AND enabled=1',$name)->fetch();
  if(!$u||!password_verify($pass,$u['hash']))stop('Acceso incorrecto.',403);
  session_regenerate_id(true);$_SESSION=['uid'=>$u['id']];go();
 }
 page($ready?'Acceso editorial':'Activa tu panel');
 ?><form method="post"><?php csrf() ?><input type="hidden" name="action" value="login">
 <?php if(!$ready){ ?><p>En el administrador de archivos de cPanel, activa «Mostrar archivos ocultos». Desde Inicio abre <b>.vem-pulsove/activar.txt</b> y usa su código privado una sola vez.</p><label>Código de activación<input type="password" name="token" required autocomplete="off"></label><?php } ?>
 <label>Usuario<input name="name" required pattern="[a-zA-Z0-9_.\-]{3,48}" autocomplete="username"></label>
 <label>Contraseña · 14 caracteres como mínimo<input type="password" name="pass" minlength="14" maxlength="72" required autocomplete="<?=$ready?'current-password':'new-password'?>"></label>
 <button><?=$ready?'Entrar':'Crear administrador'?></button></form></main><?php exit;
}
if($view==='layout'&&$owner)require __DIR__.'/layout.php';
if(in_array($view,['studio','records','write','previous','proof'],true))require __DIR__.'/manage.php';
if($action==='logout'){$_SESSION=[];session_destroy();go();}
if($owner)run('DELETE FROM leads WHERE created<?',date('Y-m-d',strtotime('-90 days')));
$entry=run('SELECT * FROM entries WHERE id=?',$id)->fetch();
if(!$owner&&($entry['kind']??'')==='anuncio')stop('Solo administración.',403);
if($post){
 if($action==='save'){
  if(strlen(trim((string)($_POST['body']??'')))<1)stop('Agrega una descripción.');
  $k=val('kind');$a=val('area',150,true);$url=val('url',600,true);$start=val('start');$end=val('end',10,true);$live=isset($_POST['live'])?1:0;
  $ad=$k==='anuncio';$credit=val('credit',220,true);
  if(!$owner&&($ad||$live||!empty($entry['live'])))stop('Solo administración puede publicar o cambiar contenido público.',403);
  if(!isset($types[$k])||($id&&!$entry)||($entry&&$entry['kind']!==$k)||($a!==''&&!isset($catalog[$a])&& !($ad&&in_array($a,['directorio','hospedajes'],true)))||($k==='actualizacion'&&!isset($catalog[$a])))stop('Selecciona una categoría y destino válidos.');
  if(!day($start)||($end!==''&&(!day($end)||$end<$start))||(($ad||$k==='evento')&&!$end))stop('Revisa las fechas. Campañas y eventos requieren fecha final.');
  if(($url!==''&&!urlOK($url))||($live&&(!$url||!isset($_POST['checked']))))stop('Para publicar debes verificar la fuente HTTPS, el contenido y los permisos.');
  $price=$paid=0;
  if($ad){
   foreach(['price','paid'] as $f){
    $n=val($f,12);if(!preg_match('/^\d{1,8}(\.\d{1,2})?$/D',$n))stop('Importe inválido.');
    $$f=(int)round((float)$n*100);
   }
   if($paid>$price)stop('El importe recibido supera lo acordado.');
  }
  $photo=isset($_POST['remove'])?null:($entry['photo']??null);
  if(($_FILES['image']['error']??4)!==4){
   $img=$_FILES['image'];
   if($img['error']||$img['size']>3000000||!is_uploaded_file($img['tmp_name'])||!function_exists('imagecreatefromjpeg'))stop('Comprueba el JPEG de hasta 3 MB y la extensión GD.');
   $info=getimagesize($img['tmp_name']);
   if(!$info||$info[2]!==IMAGETYPE_JPEG||$info[0]*$info[1]>8000000)stop('Usa un JPEG de hasta 8 megapíxeles.');
   $im=imagecreatefromjpeg($img['tmp_name']);if(!$im)stop('Imagen no válida.');
   if(imagesx($im)>1200)$im=imagescale($im,1200);
   ob_start();imagejpeg($im,null,82);$photo=ob_get_clean();
  }
  if($photo&&!$credit)stop('Indica autor y licencia o autorización.');
  $args=[$k,val('title',150),val('body',2400),$url,$a,$start,$end,$live,$credit,$photo,$today,$price,$paid];
  $db->beginTransaction();
  if($ad&&$live){
   $days=[$start];
   $periods=run("SELECT start,end FROM entries WHERE kind='anuncio' AND area=? AND live=1 AND id<>? AND end>=? AND start<=?",$a,$id,$start,$end)->fetchAll();
   foreach($periods as $period)if($period['start']>$start)$days[]=$period['start'];
   foreach($days as $date){
    $occupied=0;
    foreach($periods as $period)if($period['start']<=$date&&$period['end']>=$date)$occupied++;
    if($occupied>=3){$db->rollBack();stop('Ya hay tres campañas en ese espacio el '.$date.'. Elige otras fechas.',409);}
   }
  }
  if($entry)run('UPDATE entries SET kind=?,title=?,body=?,url=?,area=?,start=?,end=?,live=?,credit=?,photo=?,reviewed=?,price=?,paid=? WHERE id=?',...array_merge($args,[$id]));
  else{run('INSERT INTO entries(kind,title,body,url,area,start,end,live,credit,photo,reviewed,price,paid) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)',...$args);$id=(int)$db->lastInsertId();}
  audit(($live?'Publicación':'Borrador').' #'.$id);$db->commit();go('/admin/?saved=1');
 }
 if(!$owner&&$action!=='password')stop('Acceso restringido.',403);
 if($action==='lead'){
  $status=val('status');if(!isset($states[$status]))stop('Estado inválido.');
  if(isset($_POST['forget']))run('DELETE FROM leads WHERE id=?',$id);
  else run('UPDATE leads SET status=? WHERE id=?',$states[$status],$id);
  audit('Solicitud #'.$id);go('/admin/#solicitudes');
 }
 if($action==='editor'){
  $name=val('name',48);$pass=val('pass',72);
  if(!preg_match('/^[a-zA-Z0-9_.-]{3,48}$/D',$name)||strlen($pass)<14||run('SELECT id FROM users WHERE name=?',$name)->fetch())stop('Revisa usuario disponible y contraseña.');
  run("INSERT INTO users(name,hash,role) VALUES(?,?,'editor')",$name,password_hash($pass,PASSWORD_DEFAULT));audit('Alta de editor');go('/admin/#equipo');
 }
 if($action==='toggle'){
  run("UPDATE users SET enabled=1-enabled WHERE id=? AND role='editor'",$id);audit('Cambio de acceso #'.$id);go('/admin/#equipo');
 }
 if($action==='password'){
  $old=run('SELECT hash FROM users WHERE id=?',$user['id'])->fetchColumn();$new=val('pass',72);
  if(strlen($new)<14||!password_verify(val('old',72),$old))stop('Revisa las contraseñas.');
  run('UPDATE users SET hash=? WHERE id=?',password_hash($new,PASSWORD_DEFAULT),$user['id']);audit('Cambio de contraseña');session_destroy();go();
 }
 stop('Acción no reconocida.');
}
function money($n){return '$'.number_format($n/100,2,',','.');}
page('Panel de la guía');
if(!$owner){
 unset($types['anuncio']);
 echo '<details><summary>Cambiar mi contraseña</summary><form method="post">';
 csrf();
 echo '<label>Contraseña actual<input type="password" name="old" required></label><label>Nueva contraseña<input type="password" name="pass" minlength="14" required></label><button name="action" value="password">Actualizar</button></form></details>';
}
?>
<nav><a href="/admin/?v=studio">Catálogo y galerías</a><?php if($owner){ ?><a href="/admin/?v=desk">Propietarios y consultas</a><a href="/admin/?v=bookings">Reservas y pagos</a><a href="/admin/?v=layout">Portada y textos</a><?php } ?><a href="/admin/">Resumen</a><a href="/admin/?v=editar">Crear contenido</a>
<?php if($owner){ ?><a href="/admin/?v=editar&ad=1">Crear campaña</a><a href="/admin/#solicitudes">Solicitudes</a><a href="/admin/#equipo">Equipo</a><?php } ?>
<form class="inline" method="post"><?php csrf() ?><button name="action" value="logout">Salir · <?=h($user['name'])?></button></form></nav>
<?php if($view==='editar'){
 $e=$entry?:[];$kind=$e['kind']??(isset($_GET['ad'])&&$owner?'anuncio':'nota');
 if($entry)$types=[$kind=>$types[$kind]];
 ?>
 <form method="post" enctype="multipart/form-data"><?php csrf() ?><input type="hidden" name="action" value="save">
 <h2><?=$entry?'Editar publicación':'Nueva publicación'?></h2>
 <div class="grid"><label>Tipo<select name="kind" id="kind"><?php options($types,$kind) ?></select></label>
 <label>Ubicación<select name="area" id="area"><option value="">Portada</option><?php if($owner)options(['directorio'=>'Directorio comercial','hospedajes'=>'Hospedajes'],$e['area']??'');options($catalog,$e['area']??'') ?></select></label></div>
 <p>Las actualizaciones aparecen en la ficha elegida y conservan su texto y fuentes originales. Para anuncios elige portada, directorio, Hospedajes o un destino. En Hospedajes publica solo alojamientos y sus enlaces de contacto. Cada espacio muestra las tres campañas activas más recientes.</p>
 <label>Título o negocio<input name="title" maxlength="150" required value="<?=h($e['title']??'')?>"></label>
 <label>Descripción<textarea name="body" rows="5" maxlength="2400" required><?=h($e['body']??'')?></textarea></label>
 <label>Fuente o enlace comercial HTTPS<input type="url" name="url" maxlength="600" value="<?=h($e['url']??'')?>"></label>
 <div class="grid"><label>Desde<input type="date" required name="start" value="<?=h($e['start']??$today)?>"></label><label>Hasta · obligatorio en eventos y anuncios<input type="date" name="end" value="<?=h($e['end']??'')?>"></label></div>
 <label>Foto propia o autorizada · JPEG hasta 3 MB<input type="file" name="image" accept="image/jpeg"></label>
 <?php if(!empty($e['photo'])){ ?><label><input type="checkbox" name="remove"> Quitar foto actual</label><?php } ?>
 <label>Autor y licencia o autorización<input name="credit" maxlength="220" value="<?=h($e['credit']??'')?>"></label>
 <?php if($owner){ ?>
 <fieldset id="amounts"><legend>Importes privados de la campaña · USD</legend><div class="grid"><label>Precio acordado<input type="number" name="price" min="0" step=".01" value="<?=(int)($e['price']??0)/100?>"></label><label>Cobrado acumulado<input type="number" name="paid" min="0" step=".01" value="<?=(int)($e['paid']??0)/100?>"></label></div><p>Registro manual. El panel no procesa pagos.</p></fieldset>
 <label><input type="checkbox" name="checked"> Revisé la fuente, las fechas, el consentimiento y los derechos de publicación.</label>
 <label><input type="checkbox" name="live" <?=!empty($e['live'])?'checked':''?>> Publicar durante las fechas indicadas. Desmarca para guardar como borrador o retirar.</label>
 <?php } ?><button>Guardar</button></form></main><?php exit;
}
if(isset($_GET['saved']))echo '<section>Cambios guardados.</section>';
if($owner){
 $total=run("SELECT coalesce(sum(paid),0) paid,coalesce(sum(price-paid),0) due FROM entries WHERE kind='anuncio'")->fetch();
 $metrics=['Solicitudes nuevas'=>run("SELECT count(*) FROM leads WHERE status='Nueva'")->fetchColumn(),'Campañas vigentes'=>run("SELECT count(*) FROM entries WHERE kind='anuncio' AND $visible")->fetchColumn(),'Cobrado · USD'=>money($total['paid']),'Por cobrar · USD'=>money($total['due'])];
 echo '<div class="grid">';foreach($metrics as $label=>$amount)echo '<section>'.h($label).'<strong>'.h($amount).'</strong></section>';echo '</div><p>Importes acumulados de todos los acuerdos, incluidos borradores y campañas vencidas. <a href="/admin/?v=anunciar">Ver formulario comercial</a></p>';
}
?>
<section><h2>Contenido y campañas</h2>
<?php
$rows=run('SELECT id,kind,title,start,end,area,live,clicks,price,paid FROM entries '.($owner?'':"WHERE kind!='anuncio'").' ORDER BY id DESC')->fetchAll();
if(!$rows)echo '<p>El catálogo base conserva sus '.count($catalog).' fichas. Crea una actualización para añadir información a cualquiera de ellas.</p>';
foreach($rows as $r){
 $status=!$r['live']?'Borrador':($r['start']>$today?'Programada':($r['end']&&$r['end']<$today?'Vencida':'Vigente'));
 echo '<article data-status="'.h($status).'"><b>'.h($r['title']).'</b> · '.h($types[$r['kind']]).' · '.$status.' · '.h($catalog[$r['area']]??(['directorio'=>'Directorio','hospedajes'=>'Hospedajes'][$r['area']]??'Portada')).' · '.h($r['start']).' — '.h($r['end']?:'sin cierre');
 if($r['kind']==='anuncio')echo '<p>'.$r['clicks'].' clics registrados · '.money($r['paid']).' de '.money($r['price']).'</p>';
 if($owner||!$r['live'])echo ' <a href="/admin/?v=editar&id='.$r['id'].'">Editar</a>';
 echo '</article>';
}
?></section>
<?php if($owner){ ?>
<section id="solicitudes"><h2>Solicitudes comerciales</h2><p>Conservación de 90 días. Contacta solo por la propuesta solicitada.</p>
<?php foreach(run('SELECT * FROM leads ORDER BY id DESC') as $l){ ?>
<form method="post" action="/admin/?id=<?=$l['id']?>"><?php csrf() ?><b><?=h($l['company'].' · '.$l['area'])?></b>
<p><?=h($l['created'].' · '.$l['plan'].' · '.$l['email'])?></p>
<label>Seguimiento<select name="status"><?php options($states,array_search($l['status'],$states,true)) ?></select></label>
<label><input type="checkbox" name="forget"> Eliminar los datos de esta solicitud al guardar</label>
<button name="action" value="lead">Guardar seguimiento</button></form>
<?php } ?></section>
<section id="equipo"><h2>Equipo editorial</h2><p>Los editores pueden preparar borradores. Solo administración publica y accede a las ventas.</p>
<?php foreach(run("SELECT id,name,enabled FROM users WHERE role='editor'") as $u){ ?><form method="post" action="/admin/?id=<?=$u['id']?>"><?php csrf() ?><?=h($u['name'])?> <button name="action" value="toggle"><?=$u['enabled']?'Desactivar':'Activar'?></button></form><?php } ?>
<details><summary>Crear editor</summary><form method="post"><?php csrf() ?><label>Usuario<input name="name" required></label><label>Contraseña inicial<input type="password" name="pass" minlength="14" required autocomplete="new-password"></label><button name="action" value="editor">Crear editor</button></form></details>
<details><summary>Cambiar contraseña de administración</summary><form method="post"><?php csrf() ?><label>Contraseña actual<input type="password" name="old" required></label><label>Nueva contraseña<input type="password" name="pass" minlength="14" required></label><button name="action" value="password">Actualizar</button></form></details></section>
<section><h2>Actividad reciente</h2><?php foreach(run('SELECT * FROM audit ORDER BY id DESC LIMIT 20') as $log)echo '<p>'.h(implode(' · ',[$log['stamp'],$log['who'],$log['what']])).'</p>'; ?></section>
<?php } ?></main>
