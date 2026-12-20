<?php
if (!isset($db,$tiers,$view)) exit;
function adTop($title) {
    global $view;
    page($title);
    if ($view!=='empresa') echo '<svg class="coast" viewBox="0 0 440 150" preserveAspectRatio="xMaxYMax meet" aria-hidden="true"><circle cx="321" cy="73" r="56" fill="#ffe1a6"/><circle cx="321" cy="73" r="43" fill="#ffac39"/><path d="M100 100 181 64l40 9 43-20 73 39L440 52v81H80Z" fill="#9ed8cf"/><path d="m75 118 90-44 52 21 73-16 60 18 90-24v67H64Z" fill="#44afa8"/><path d="m160 111 88-17 76 10 116-8v54H68Z" fill="#8bdfde"/><path d="M75 128q80-27 194-13-103 0-65 11t105 10q-186 6-234-8" fill="#fff7dd"/><path d="m440 60-39 16-46 32 43 13-80 29h122Z" fill="#127e74"/><path d="M440 94q-82 43-183 56h183Z" fill="#135c58"/><path d="M246 39q9-1 13 5 3-8 12-9m-41-7q5-1 9 4 3-5 8-6" fill="none" stroke="#17475a" stroke-width="2.5" stroke-linecap="round"/><path d="M0 150q56-3 105-29t63-14q40 14 94 43" fill="#ffc766"/><path d="M0 150q85-12 124-29 42-16 105 29" fill="#f78238"/></svg>';
    if ($view==='comercio') {
        echo '<nav class="adbar"><a href="/admin/">Panel</a><a href="?v=comercio">Publicidad y pagos</a><a href="?v=comercio#tarifas">Tarifas y cuentas</a><a href="?v=ventas">Exportar CSV</a></nav>';
        if (isset($_GET['saved'])) echo '<p class="notice" role="status">Cambios guardados.</p>';
    } else {
        echo '<nav class="adbar"><a href="?v=anunciar">Publica tu anuncio</a><a href="?v=seguimiento">Consultar solicitud</a><a href="?v=empresas">Ver negocios</a></nav>';
    }
}
function adForm($o,$upload=false) {
    echo '<form method="post"'.($upload?' enctype="multipart/form-data"':'').'>';
    csrf();
    echo '<input type="hidden" name="version" value="'.(int)$o['version'].'"><input type="hidden" name="tier" value="'.h($o['tier']).'">';
}
function adStatus($o) {
    global $today,$stages;
    if (!$o['starts'] || $o['state']==='refunded') return $stages[$o['state']];
    if ($o['ends']<$today) return 'Vencida';
    if (!$o['enabled']) return 'Suspendida';
    if ($o['starts']>$today) return 'Programada';
    return $o['ends']<=date('Y-m-d',strtotime('+7 days'))?'Vence pronto':'Activa';
}
if ($view==='anunciar') {
    adTop($stayOffer?'Promociona tu hospedaje':'Anuncia tu negocio');
    if (isset($_GET['ok'],$_SESSION['new_ad_code'])) {
        $code=$_SESSION['new_ad_code'];
        unset($_SESSION['new_ad_code']);
        ?>
        <section class="notice"><h2>Solicitud recibida</h2>
        <p>Guarda este código privado. Solo se muestra una vez. Te permite consultar la respuesta y adjuntar el comprobante durante 90 días.</p>
        <code><?=h($code)?></code>
        <p>Revisaremos la solicitud antes de publicar. Espera la aprobación antes de hacer una transferencia.</p>
        <a href="?v=seguimiento">Consultar solicitud</a></section></main>
        <?php exit;
    } ?>
    <p class="intro">Presenta tu negocio a quienes buscan destinos, hospedajes y experiencias en Venezuela. Solicitar una propuesta es gratis.</p>
    <form class="offer" method="post"><?php csrf() ?>
    <input type="hidden" name="action" value="lead"><input hidden name="fax" tabindex="-1" autocomplete="off">
    <fieldset class="tiers"><legend>1. Elige la modalidad</legend>
    <div class="cards">
    <?php foreach ($tiers as $key=>[$title,$copy]) { $rate=$rates[$key]??null; ?>
    <label class="tier"><input type="radio" name="tier" required value="<?=$key?>" <?=($stayOffer?'premium':'free')===$key?'checked':''?>>
    <b><?=$title?></b><span><?=$copy?></span>
    <strong><?= $key==='free'?'Sin costo':($rate?h(adMoney($rate['amount'],$rate['currency']).' · '.$rate['days'].' días'):'A convenir') ?></strong></label>
    <?php } ?></div></fieldset>
    <fieldset><legend>2. Cuéntanos sobre tu negocio</legend>
    <div class="pair"><label><?=$stayOffer?'Nombre del hospedaje':'Nombre del negocio'?><input name="company" autocomplete="organization" required maxlength="120"></label>
    <label>Ciudad o estado<input name="area" required maxlength="100"></label>
    <label>Correo comercial<input type="email" name="email" autocomplete="email" maxlength="160" required></label>
    <?php if ($stayOffer) { ?><input type="hidden" name="sector" value="0"><input type="hidden" name="plan" value="3">
    <p>Las campañas Premium y Patrocinador aparecerán en <a href="/#hospedajes">Hospedajes</a> según disponibilidad.</p>
    <?php } else { ?>
    <label>Categoría<select name="sector" required><option value="">Elige una categoría</option><?php options($sectors,'-1') ?></select></label>
    <label class="space">Espacio para Premium o Patrocinador<select name="plan"><?php options($plans) ?></select></label>
    <?php } ?></div></fieldset>
    <fieldset><legend>3. Envía tu solicitud</legend>
    <p>La ficha gratuita y la destacada se muestran en el directorio. Los patrocinios se identifican y se mantienen separados de las recomendaciones editoriales.</p>
    <p>Si eliges una modalidad de pago, espera la aprobación y consulta las instrucciones con tu código privado. Verificamos cada transferencia bancaria antes de activar un anuncio.</p>
    <label><input type="checkbox" required name="consent"> Autorizo el uso de estos datos para gestionar mi solicitud durante 90 días. <a href="/privacidad/#privacidad-anuncios">Privacidad</a></label>
    <button>Solicitar propuesta</button></fieldset></form>
    <details><summary>¿Cuándo aparece mi negocio?</summary><p>Tras la revisión de los datos y los permisos, acordamos el espacio y la duración. La publicación requiere aprobación manual, incluso después del pago.</p></details>
    <details><summary>¿Cómo renuevo un anuncio?</summary><p>Solicita un nuevo período antes del vencimiento e indica al equipo el negocio que deseas renovar. Cada acuerdo requiere tu autorización. No hay débitos automáticos.</p></details>
    <details><summary>¿Qué ocurre con el comprobante?</summary><p>Solo administración puede verlo durante la revisión. La imagen se elimina al resolverla o cuando se depura la solicitud. Se conserva el registro del movimiento para seguimiento.</p></details></main>
    <?php exit;
}
if ($view==='seguimiento') {
    adTop('Consulta tu solicitud');
    if (!$post) { ?>
    <form method="post"><?php csrf() ?><label>Código privado de 32 caracteres<input name="code" maxlength="32" minlength="32" autocomplete="off" required></label>
    <button name="action" value="track">Consultar estado</button></form></main>
    <?php exit; }
    $o=$order; ?>
    <section><small><?=h($tiers[$o['tier']][0])?> · <?=h($o['sector'])?></small><h2><?=h(adStatus($o))?></h2>
    <?php if ($o['note']) echo '<p>'.h($o['note']).'</p>';
    if ($o['starts']) echo '<p>Período acordado del '.h($o['starts']).' al '.h($o['ends']).'.</p>';
    if (adAvailable($o)) echo '<a href="?v=empresa&amp;id='.$o['id'].'">Ver ficha pública</a>';
    if ($o['state']==='review') echo '<p>Recibimos el comprobante. Espera la verificación del abono antes de realizar otra transferencia.</p>';
    if ($o['state']==='paid'&&!$o['starts']) echo '<p>Transferencia confirmada. Falta la revisión final de la publicación.</p>';
    if (in_array($o['state'],['due','correct'],true)) { ?>
    <h3><?=h(adMoney($o['amount'],$o['currency']))?> · <?=(int)$o['days']?> días</h3>
    <p><?=nl2br(h($o['instructions']))?></p>
    <p>Confirma los datos del beneficiario antes de transferir. Si ya pagaste, revisa el comprobante antes de repetir el pago.</p>
    </section>
    <form method="post" enctype="multipart/form-data"><?php csrf() ?>
    <input type="hidden" name="code" value="<?=h(val('code',48))?>">
    <h2>Informar transferencia</h2>
    <div class="pair"><label>Referencia bancaria<input name="reference" required minlength="4" maxlength="40" autocomplete="off"></label>
    <label>Fecha del abono<input type="date" name="paid_day" required min="<?=h($o['created'])?>" max="<?=$today?>"></label>
    <label>Importe en <?=h($o['currency'])?><input name="amount" required inputmode="decimal" maxlength="11"></label>
    <label>Comprobante · JPEG o PNG hasta 2 MB<input type="file" name="receipt" required accept="image/jpeg,image/png"></label></div>
    <p>La imagen será visible solo para administración y se retira al resolver la revisión. Conservamos fecha, referencia e importe del movimiento.</p>
    <label><input type="checkbox" name="redacted" required> Oculté saldos, números de cuenta y datos personales ajenos al pago.</label>
    <button name="action" value="submitProof">Enviar comprobante</button></form>
    <?php } else echo '</section>'; exit('</main>');
}
if ($view==='ventas') {
    header('Content-Type: text/csv; charset=utf-8');
    header('Content-Disposition: attachment; filename="publicidad.csv"');
    $file=fopen('php://output','w');
    fputcsv($file,['Solicitud','Creada','Modalidad','Estado','Moneda','Importe acordado','Fecha de abono','Desde','Hasta','Visitas','Contactos'],',','"','');
    foreach (run('SELECT id,created,tier,state,currency,amount,paid_day,starts,ends,views,taps FROM ad_orders ORDER BY id DESC') as $r) {
        $r['tier']=$tiers[$r['tier']][0]; $r['state']=$stages[$r['state']];
        $r['amount']=number_format($r['amount']/100,2,'.','');
        fputcsv($file,array_values($r),',','"','');
    }
    exit;
}
if (in_array($view,['empresas','empresa','contacto','portadaEmpresa'],true)) {
    $live="enabled=1 AND starts<=? AND ends>=? AND state IN ('paid','waived')";
    $fields='id,tier,sector,label,zone,details,link,hours,whatsapp,credit';
    if ($view!=='empresas') {
        $o=run("SELECT $fields FROM ad_orders WHERE id=? AND $live",$id,$today,$today)->fetch();
        if (!$o) stop('Esta ficha no está disponible.',404);
        if ($view==='portadaEmpresa') {
            $photo=run("SELECT COALESCE(cover,(SELECT photo FROM entries WHERE id=entry_id)) FROM ad_orders WHERE id=? AND $live",$id,$today,$today)->fetchColumn();
            if (!$photo) stop('Imagen no disponible.',404);
            header('Content-Type: image/jpeg');
            exit($photo);
        }
        if ($view==='contacto') {
            adCount($id,(($_GET['canal']??'')==='wa'&&$o['whatsapp'])||preg_match('~^https://(wa.me|api.whatsapp.com)/~i',$o['link'])?'wa':'web');
            run('UPDATE ad_orders SET taps=taps+1 WHERE id=?',$id);
            go(($_GET['canal']??'')==='wa' && $o['whatsapp']?'https://wa.me/'.$o['whatsapp']:$o['link']);
        }
        adCount($id,'visit');
        run('UPDATE ad_orders SET views=views+1 WHERE id=?',$id);
        adTop($o['label']); ?>
        <section><span class="tag"><?=$o['tier']==='free'?'Ficha gratuita':'Patrocinado'?></span>
        <?php if ($o['credit']) { ?><figure><img class="cover" alt="<?=h($o['label'])?>" src="?v=portadaEmpresa&amp;id=<?=$id?>"><figcaption><?=h($o['credit'])?></figcaption></figure><?php } ?>
        <h2><?=h($o['sector'].' · '.$o['zone'])?></h2><p><?=nl2br(h($o['details']))?></p>
        <?php if ($o['hours']) echo '<p><b>Horario</b> · '.h($o['hours']).'</p>'; ?>
        <?php if ($o['whatsapp']) { ?><a class="cta" rel="sponsored nofollow noopener" href="?v=contacto&amp;canal=wa&amp;id=<?=$id?>">WhatsApp ↗</a><?php } ?>
        <a class="cta"  rel="sponsored nofollow noopener" href="?v=contacto&amp;id=<?=$id?>">Contactar al negocio ↗</a>
        <?php $g=run('SELECT * FROM ad_geo WHERE id=? AND lat IS NOT NULL',$id)->fetch();
        if ($g) { ?><p><a href="/atlas/?negocio=<?=$id?>">Ver en el Atlas</a> · <a rel="noopener noreferrer" href="https://www.google.com/maps/dir/?api=1&amp;destination=<?=h($g['lat'].','.$g['lon'])?>">Cómo llegar ↗</a></p><?php } ?>
        <p>Consulta disponibilidad y condiciones directamente con el establecimiento.</p></section></main>
        <?php exit;
    }
    adTop('Negocios en Venezuela');
    $q=is_string($_GET['q']??null)?trim($_GET['q']):'';
    $sector=is_string($_GET['sector']??null)?$_GET['sector']:'';
    if (strlen($q)>120 || ($sector!==''&&!isset($sectors[$sector]))) stop('Filtro inválido.');
    ?>
    <form method="get" class="pair"><input type="hidden" name="v" value="empresas">
    <label>Nombre o localidad<input name="q" maxlength="120" value="<?=h($q)?>"></label>
    <label>Categoría<select name="sector"><option value="">Todas</option><?php options($sectors,$sector) ?></select></label>
    <button>Buscar</button><a href="?v=empresas">Limpiar filtros</a></form>
    <div class="cards">
    <?php
    $fold=static fn($s)=>strtolower(strtr($s,['á'=>'a','Á'=>'a','é'=>'e','É'=>'e','í'=>'i','Í'=>'i','ó'=>'o','Ó'=>'o','ú'=>'u','Ú'=>'u','ü'=>'u','Ü'=>'u','Ñ'=>'ñ']));
    $list=run("SELECT $fields FROM ad_orders WHERE $live AND (?='' OR sector=?) ORDER BY tier='free',label COLLATE NOCASE",$today,$today,$sector,$sectors[$sector]??'');
    $found=false;
    foreach ($list as $item) {
        if (!str_contains($fold($item['label'].' '.$item['zone']),$fold($q))) continue;
        $found=true; ?>
    <section><?php if ($item['credit']) { ?><img class="cover" loading="lazy" alt="<?=h($item['label'])?>" src="?v=portadaEmpresa&amp;id=<?=$item['id']?>"><small><?=h($item['credit'])?></small><br><?php } ?>
    <small><?=$item['tier']==='free'?'Ficha gratuita':'Patrocinado'?> · <?=h($item['sector'])?></small>
    <h2><a href="?v=empresa&amp;id=<?=$item['id']?>"><?=h($item['label'])?></a></h2>
    <p><?=h($item['zone'])?></p></section>
    <?php }
    if (!$found) echo '<p>No hay negocios publicados para esta consulta. <a href="/directorio/">Explora el catálogo turístico</a>.</p>';
    exit('</div></main>');
}
if (!$owner || $view!=='comercio') exit;
adTop('Publicidad y pagos');
if (!$id) {
    $metrics=run("SELECT count(*) total, sum(state='new') waiting,sum(state='review') proofs,sum(enabled=1 AND starts<=? AND ends>=?) active,sum(enabled=1 AND ends BETWEEN ? AND ?) ending FROM ad_orders",$today,$today,$today,date('Y-m-d',strtotime('+7 days')))->fetch();
    echo '<div class="cards">';
    foreach (['waiting'=>'Por revisar','proofs'=>'Comprobantes','active'=>'Anuncios activos','ending'=>'Vencen en 7 días'] as $key=>$label) {
        echo '<section class="count"><b>'.(int)$metrics[$key].'</b> '.$label.'</section>';
    }
    echo '</div><h2>Transferencias por moneda</h2>';
    $totalRows=run("SELECT currency,sum(CASE WHEN state='paid' THEN amount ELSE 0 END) received,sum(CASE WHEN state IN ('due','review','correct') THEN amount ELSE 0 END) pending,sum(CASE WHEN state='refunded' THEN amount ELSE 0 END) refunds FROM ad_orders WHERE currency IS NOT NULL GROUP BY currency")->fetchAll();
    if (!$totalRows) echo '<p>Todavía no se han acordado transferencias.</p>';
    foreach ($totalRows as $totals) {
        echo '<section><b>'.h($totals['currency']).'</b> · Confirmado neto '.h(adMoney($totals['received'],$totals['currency'])).' · Pendiente '.h(adMoney($totals['pending'],$totals['currency'])).' · Reembolsado '.h(adMoney($totals['refunds'],$totals['currency'])).'</section>';
    }
    ?>
    <h2>Solicitudes y anuncios</h2><p><a href="/admin/#solicitudes">Ver contactos y negociaciones</a> · <a href="?v=anunciar">Vista del anunciante</a></p>
    <?php
    adReport();
    $rows=run('SELECT a.id,a.tier,a.starts,a.ends,a.enabled,a.state,a.label,a.zone,a.created,l.company,l.area FROM ad_orders a LEFT JOIN leads l ON a.lead_id=l.id ORDER BY a.id DESC');
    if (!$metrics['total']) echo '<p>Aquí llegarán las nuevas solicitudes. Los contactos anteriores siguen disponibles en Solicitudes.</p>';
    foreach ($rows as $r) { ?>
    <article class="order"><a href="?v=comercio&amp;id=<?=$r['id']?>">#<?=$r['id']?> · <?=h($r['label']??$r['company']??'Contacto depurado')?></a>
    <span><?=h($tiers[$r['tier']][0])?> · <?=h($r['created'])?></span><b class="tag"><?=h(adStatus($r))?></b></article>
    <?php } ?>
    <h2 id="tarifas">Tarifas y cuentas de destino</h2>
    <p>El importe y la duración se muestran en la propuesta. Los datos para transferir se muestran solo con código privado y aprobación. Los cambios se aplican a nuevas aprobaciones. Usa únicamente los datos necesarios para recibir pagos.</p>
    <?php foreach ($tiers as $key=>[$name]) {
        if ($key==='free') continue;
        $r=$rates[$key]??[];
        ?>
        <details><summary><?=$name?> · <?= $r?h(adMoney($r['amount'],$r['currency'])):'Por configurar' ?></summary>
        <form method="post"><?php csrf() ?><input type="hidden" name="tier" value="<?=$key?>">
        <div class="pair"><label>Importe<input name="amount" inputmode="decimal" required maxlength="11" value="<?=$r?number_format($r['amount']/100,2,'.',''):''?>"></label>
        <label>Moneda · tres letras<input name="currency" minlength="3" maxlength="3" required value="<?=h($r['currency']??'')?>"></label>
        <label>Duración en días<input type="number" name="days" min="1" max="365" required value="<?=h($r['days']??'')?>"></label></div>
        <label>Banco, beneficiario y cuenta de destino<textarea name="instructions" rows="4" required maxlength="600"><?=h($r['instructions']??'')?></textarea></label>
        <button name="action" value="rate">Guardar tarifa</button></form>
        <?php if ($r) { ?><form method="post"><?php csrf() ?><input type="hidden" name="tier" value="<?=$key?>">
        <p>Las propuestas ya aprobadas conservan sus condiciones.</p>
        <button class="secondary" name="action" value="unrate">Retirar tarifa para nuevas propuestas</button></form><?php } ?></details>
    <?php } exit('</main>');
}
$o=run('SELECT a.*,l.company,l.email,l.area FROM ad_orders a LEFT JOIN leads l ON a.lead_id=l.id WHERE a.id=?',$id)->fetch();
if (!$o) stop('Solicitud no encontrada.',404);
$tier=$o['tier']; $rate=$rates[$tier]??null;
?>
<section><small>Solicitud #<?=$id?> · <?=h($o['created'])?></small>
<h2><?=h($o['label']??$o['company']??'Contacto depurado')?></h2>
<span class="tag"><?=h(adStatus($o))?></span>
<p><?=h($tiers[$tier][0].' · '.$o['sector'].' · '.$o['requested'])?></p>
<p><?=h(($o['area']??$o['zone']??'').' · '.($o['email']??'Contacto depurado'))?></p>
<?php if ($o['method']) { ?>
<p><?=h($methods[$o['method']])?> · <?=$o['amount']?h(adMoney($o['amount'],$o['currency'])).' · ':''?><?=$o['days']?> días</p>
<?php }
if ($o['starts']) {
    $clicks=$o['entry_id']?(int)run('SELECT clicks FROM entries WHERE id=?',$o['entry_id'])->fetchColumn():0;
    echo '<p>'.h($o['starts'].' — '.$o['ends']).'</p><p>'.$o['views'].' visitas a la ficha · '.$o['taps'].' clics de contacto · '.$clicks.' clics de campaña</p>';
    if (adAvailable($o)) echo '<a href="?v=empresa&amp;id='.$id.'">Ver ficha pública</a>';
}
if ($o['note']) echo '<p>'.h($o['note']).'</p>';
echo '</section>';
if ($o['state']==='new'&&$o['lead_id']) {
    adForm($o); ?>
    <h2>Revisar propuesta</h2>
    <?php if ($tier==='free') { ?><input type="hidden" name="method" value="free"><p>Ficha gratuita</p>
    <?php } else {
        if ($rate) { ?>
        <p>Transferencia de <?=h(adMoney($rate['amount'],$rate['currency']))?> por <?=$rate['days']?> días</p>
        <input type="hidden" name="quote" value="<?=hash('sha256',json_encode($rate))?>">
        <?php } else echo '<p>Configura una <a href="?v=comercio#tarifas">tarifa y cuenta</a> para recibir transferencias.</p>'; ?>
        <label>Acuerdo<select name="method" required><option value="">Elige el acuerdo</option>
        <?php if ($rate) echo '<option value="transfer">Transferencia bancaria</option>'; ?>
        <option value="gift">Cortesía</option><option value="exchange">Intercambio</option></select></label>
    <?php } ?>
    <label>Días para acuerdos sin pago<input type="number" name="days" min="1" max="365" <?=$tier==='free'?'required':''?>></label>
    <label><input type="checkbox" name="checked" required> Verifiqué al solicitante, el acuerdo y el espacio disponible.</label>
    <button name="action" value="approve">Aprobar propuesta</button></form>
<?php }
if ($o['state']==='review' && $o['receipt']) {
    adForm($o); ?>
    <h2>Conciliar transferencia</h2><p>Referencia <?=h($o['ref'])?> · <?=h($o['paid_day'])?></p>
    <a href="?v=recibo&amp;id=<?=$id?>" target="_blank" rel="noopener">Abrir comprobante privado</a>
    <label><input type="checkbox" name="verified" required> Verifiqué el ingreso, la moneda, la fecha y la referencia en la cuenta bancaria.</label>
    <button name="action" value="confirm">Confirmar abono</button></form>
<?php }
if (in_array($o['state'],['new','due','correct','review'],true)) {
    $review=$o['state']==='review';adForm($o); ?>
    <label>Mensaje para el anunciante, sin datos privados<textarea name="note" maxlength="240" required></textarea></label>
    <button class="secondary" name="action" value="<?=$review?'observe':'reject'?>"><?=$review?'Solicitar corrección':'Rechazar solicitud'?></button></form>
<?php }
if (in_array($o['state'],['paid','waived'],true)) {
    if (!$o['starts']) {
        adForm($o,true); ?>
        <h2>Preparar ficha pública</h2>
        <?php adGeoForm($id); ?>
        <div class="pair"><label>Nombre del negocio<input name="label" maxlength="120" required value="<?=h($o['company']??'')?>"></label>
        <label>Localidad<input name="zone" maxlength="100" required value="<?=h($o['area']??'')?>"></label></div>
        <label>Descripción pública<textarea name="details" rows="4" maxlength="900" required></textarea></label>
        <label>Web o enlace HTTPS de WhatsApp<input type="url" name="link" required maxlength="600"></label>
        <div class="pair"><label>Horario público (opcional)<input name="hours" maxlength="150"></label>
        <label>WhatsApp con código de país (opcional)<input type="tel" name="whatsapp" inputmode="numeric" pattern="[1-9][0-9]{7,14}" maxlength="15" placeholder="Solo números"></label></div>
        <details><summary>Agregar una foto del establecimiento</summary>
        <label>Foto pública · JPEG o PNG de hasta 2 MB y 5 megapíxeles<input type="file" name="cover" accept="image/jpeg,image/png"></label>
        <label>Autor y licencia o permiso<input name="credit" maxlength="240"></label>
        <label><input type="checkbox" name="authorized"> La foto corresponde al lugar y tengo autorización para publicarla.</label></details>
        <div class="pair"><label>Inicio<input type="date" name="starts" min="<?=$today?>" value="<?=$today?>" required></label>
        <label>Espacio<select name="placement"><option value="directorio">Directorio</option>
        <?php if (!in_array($tier,['free','plus'],true)) {
            echo '<option value=""'.($o['requested']===$plans[2]?' selected':'').'>Portada</option>';
            if ($o['sector']==='Hospedajes') echo '<option value="hospedajes"'.($o['requested']===$plans[3]?' selected':'').'>Hospedajes</option>';
            options($catalog,'-');
        } ?></select></label></div>
        <label><input type="checkbox" name="checked" required> Verifiqué el enlace, el período acordado y la autorización para publicar estos datos.</label>
        <button name="action" value="publish">Publicar ficha</button></form>
    <?php } elseif ($o['ends']>=$today) {
        adForm($o); ?>
        <?php adGeoForm($id); ?>
        <button name="action" value="geo">Guardar ubicación</button></form>
        <?php adForm($o); ?>
        <button name="action" value="<?=$o['enabled']?'pause':'resume'?>"><?=$o['enabled']?'Suspender anuncio':'Reactivar anuncio'?></button></form>
    <?php }
    if ($o['state']==='paid') {
        adForm($o); ?>
        <details><summary>Registrar reembolso total</summary>
        <label><input type="checkbox" name="verified" required> Ya devolví el importe completo por fuera de la plataforma. Se retirará el anuncio.</label>
        <button class="secondary" name="action" value="refund">Registrar devolución</button></details></form>
    <?php }
}
adFollow($o); ?>
</main>
