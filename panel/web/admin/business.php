<?php
if (!isset($db,$tiers,$view)) exit;
$db->exec("CREATE TABLE IF NOT EXISTS ad_geo(id INTEGER PRIMARY KEY,lat REAL,lon REAL,region TEXT,municipality TEXT);
CREATE TABLE IF NOT EXISTS ad_daily(id INTEGER,day TEXT,metric TEXT,n INTEGER, PRIMARY KEY(id,day,metric));
CREATE TABLE IF NOT EXISTS ad_history(id INTEGER,stamp TEXT,actor TEXT,event TEXT,detail TEXT);
CREATE TABLE IF NOT EXISTS ad_follow(id INTEGER PRIMARY KEY,due TEXT);
CREATE TRIGGER IF NOT EXISTS ad_clear_follow AFTER DELETE ON leads BEGIN
 DELETE FROM ad_follow WHERE id IN (SELECT id FROM ad_orders WHERE lead_id=old.id OR lead_id IS NULL);
END;");
function adHistory($id,$event,$detail=''){
    global $user;
    run('INSERT INTO ad_history VALUES(?,?,?,?,?)',$id,date('Y-m-d H:i:s'),$user['name']??'Anunciante',$event,$detail);
}
function adCount($id,$metric){
    global $today;
    run("INSERT INTO ad_daily VALUES(?,?,?,1) ON CONFLICT(id,day,metric) DO UPDATE SET n=n+1",$id,$today,$metric);
}
function adCoordinates($id){
    $lat=val('lat',12,true); $lon=val('lon',12,true);
    $region=val('region',100,true); $municipality=val('municipality',100,true);
    if ($lat!==''||$lon!=='') {
        if (!preg_match('/^[0-9]{1,2}(?:\.\d{1,6})?$/D',$lat)||!preg_match('/^-[0-9]{2}(?:\.\d{1,6})?$/D',$lon)||
            (float)$lat>16||(float)$lon< -74||(float)$lon> -59||empty($_POST['geoOK'])||!$region||!$municipality)
            stop('Verifica las coordenadas, el estado, el municipio y el permiso de publicación.');
    }
    run('INSERT OR REPLACE INTO ad_geo VALUES(?,?,?,?,?)',$id,$lat===''?null:$lat,$lon===''?null:$lon,$region,$municipality);
}
function adGeoForm($id){
    $g=run('SELECT * FROM ad_geo WHERE id=?',$id)->fetch()?:[];
    ?>
    <details><summary>Ubicación pública en el Atlas</summary>
    <p>Usa solo la entrada pública autorizada del establecimiento. Deja ambas coordenadas vacías para retirarlo del mapa. Evita domicilios privados y lugares sensibles.</p>
    <div class="pair">
    <?php foreach(['region'=>'Estado o Distrito Capital','municipality'=>'Municipio','lat'=>'Latitud decimal','lon'=>'Longitud decimal negativa'] as $k=>$name){ ?>
    <label><?=$name?><input name="<?=$k?>" value="<?=h($g[$k]??'')?>" maxlength="<?=in_array($k,['lat','lon'])?12:100?>"></label>
    <?php } ?></div>
    <label><input type="checkbox" name="geoOK"> Verifiqué el punto y tengo permiso para mostrar la ubicación.</label></details>
    <?php
}
if ($view==='mapaEmpresas'){
    $publicShops=run("SELECT a.id,a.label,a.zone,a.sector,a.tier!='free' AS sponsored,g.lat,g.lon FROM ad_orders a JOIN ad_geo g USING(id)
    WHERE g.lat IS NOT NULL AND a.enabled=1 AND a.state IN ('waived','paid') AND a.starts<=? AND a.ends>=? ORDER BY a.label COLLATE NOCASE",$today,$today)->fetchAll();
    header('Content-Type: application/javascript; charset=utf-8');
    header('Cross-Origin-Resource-Policy: same-origin');
    exit('window.vemPublicShops='.json_encode($publicShops,JSON_HEX_TAG|JSON_HEX_AMP|JSON_HEX_APOS|JSON_HEX_QUOT|JSON_THROW_ON_ERROR).';');
}
function adReport(){
    global $today;
    $month=$_GET['month']??substr($today,0,7);
    if (!is_string($month)||!preg_match('/^20\d\d-(0[1-9]|1[012])$/D',$month)) stop('Mes no válido.');
    $prev=date('Y-m',strtotime($month.'-01 -1 month'));
    $next=date('Y-m-d',strtotime('+7 days'));
    echo '<section><h2>Pendientes del equipo</h2>';
    $tasks=run("SELECT a.id,coalesce(a.label,l.company) name,a.state,a.ends,f.due FROM ad_orders a LEFT JOIN leads l ON l.id=a.lead_id LEFT JOIN ad_follow f ON a.id=f.id
    WHERE a.state IN ('review','due','correct') OR (a.enabled=1 AND a.ends BETWEEN ? AND ?) OR (a.lead_id IS NOT NULL AND f.due<=?) ORDER BY a.state='review' DESC,coalesce(f.due,a.ends,a.created)",$today,$next,$today)->fetchAll();
    foreach ($tasks as $r) {
        $why=['review'=>'Verificar abono','due'=>'Transferencia pendiente','correct'=>'Esperar corrección'][$r['state']]??'';
        if ($r['ends']&&$r['ends']<=$next) $why.=' · Renovación '.$r['ends'];
        if ($r['due']&&$r['due']<=$today) $why.=' · Seguimiento '.$r['due'];
        echo '<p><a href="?v=comercio&amp;id='.$r['id'].'">'.h($r['name']).'</a> '.h(trim($why,' ·')).'</p>';
    }
    if (!$tasks) echo '<p>Sin alertas para hoy.</p>';
    echo '</section><details id="reporte"'.(isset($_GET['month'])?' open':'').'><summary>Informe mensual de actividad</summary><form method="get" action="#reporte"><input type="hidden" name="v" value="comercio"><label>Mes<input name="month" type="month" value="'.$month.'" required></label><button>Consultar informe</button></form>';
    echo '<div class="comparisons">';
    foreach ([$month,$prev] as $m){
        echo '<section>';
        echo '<h2>'.$m.'</h2>';
        $money=run("SELECT a.currency,sum(CASE WHEN h.event='confirm' THEN amount ELSE 0 END) received,sum(CASE WHEN h.event='refund' THEN amount ELSE 0 END) refunds FROM ad_history h JOIN ad_orders a USING(id) WHERE substr(h.stamp,1,7)=? AND h.event IN ('confirm','refund') GROUP BY a.currency",$m)->fetchAll();
        if (!$money) echo '<p>Sin movimientos registrados en el mes.</p>';
        foreach ($money as $r) echo '<p>Confirmado '.h(adMoney($r['received'],$r['currency'])).' · Devuelto '.h(adMoney($r['refunds'],$r['currency'])).' · Neto '.h(adMoney($r['received']-$r['refunds'],$r['currency'])).'</p>';
        $rows=run("SELECT a.label,g.region,g.municipality,sum(CASE WHEN metric='visit' THEN n ELSE 0 END) visits,sum(CASE WHEN metric='wa' THEN n ELSE 0 END) wa,sum(CASE WHEN metric IN ('wa','web') THEN n ELSE 0 END) contacts FROM ad_daily d JOIN ad_orders a USING(id) LEFT JOIN ad_geo g USING(id) WHERE substr(d.day,1,7)=? GROUP BY d.id ORDER BY contacts DESC,visits DESC",$m)->fetchAll();
        echo '<h3>Interacciones por negocio</h3>';
        $regions=$towns=[];
        foreach ($rows as $r){
            echo '<p><b>'.h($r['label']).'</b> · '.$r['visits'].' visitas · '.$r['contacts'].' clics de contacto · '.$r['wa'].' por WhatsApp</p>';
            $k=$r['region']?:'Estado sin registrar'; $regions[$k]=($regions[$k]??0)+$r['visits'];
            $key=$k.' · '.($r['municipality']?:'Municipio sin registrar'); $towns[$key]=($towns[$key]??0)+$r['visits'];
        }
        if (!$rows) echo '<p>Sin interacciones registradas.</p>';
        foreach (['Visitas por estado'=>$regions,'Visitas por municipio'=>$towns] as $title=>$values){
            if (!$values) continue;
            arsort($values); echo '<h3>'.$title.'</h3>';
            foreach ($values as $k=>$n) echo '<p>'.h($k).' · '.$n.'</p>';
        }
        $top=run("SELECT slug,sum(n) n FROM guide_stats WHERE metric='visit' AND substr(day,1,7)=? GROUP BY slug ORDER BY n DESC LIMIT 10",$m)->fetchAll();
        if ($top){
            $places=records(true)+baseRecords();
            echo '<h3>Destinos más consultados</h3>';
            foreach ($top as $place) if(isset($places[$place['slug']]['title'])) echo '<p>'.h($places[$place['slug']]['title']).' · '.$place['n'].'</p>';
        }
        echo '</section>';
    }
    echo '</div><p>Actividad desde la instalación. Importes según la fecha de confirmación o devolución. Las visitas y los clics pueden repetirse.</p></details>';
}
function adFollow($o){
    $id=$o['id'];
    if ($o['starts']){
        echo '<details><summary>Informe para el anunciante</summary><label>Resumen para copiar<textarea readonly rows="4">'.h($o['label'].' · Período del '.$o['starts'].' al '.$o['ends'].'. La ficha acumula '.$o['views'].' visitas y '.$o['taps'].' clics de contacto. Estas cifras pueden incluir visitas repetidas.').'</textarea></label></details>';
    }
    if ($o['lead_id'] && !in_array($o['state'],['refunded','rejected','expired'],true)){
        $due=run('SELECT due FROM ad_follow WHERE id=?',$id)->fetchColumn();
        echo '<details><summary>Programar seguimiento y preparar mensaje</summary>';
        adForm($o);
        echo '<label>Próxima gestión interna<input type="date" name="due" value="'.h($due).'"></label><p>Deja la fecha vacía para cancelar el recordatorio.</p><button name="action" value="follow">Guardar recordatorio</button></form>';
        $name=$o['label']??$o['company'];
        $messages=['Propuesta'=>"Hola, recibimos la solicitud de $name. Puedes consultar su estado con tu código privado en la sección Consultar solicitud.",'Transferencia'=>"Hola, para revisar la transferencia de $name, ingresa con tu código y adjunta el comprobante con los datos ajenos al pago ocultos. Si ya lo enviaste, espera nuestra confirmación."];
        if ($o['starts']) {
            $messages['Renovación']="Hola, el período de $name termina el ".$o['ends'].". ¿Te interesa revisar una nueva propuesta?";
        }
        foreach ($messages as $key=>$message) echo '<label>'.$key.'<textarea readonly rows="3">'.h($message).'</textarea></label>';
        echo '<p>Revisa el texto antes de copiarlo. El panel no envía mensajes.</p></details>';
    }
    echo '<details><summary>Historial de la solicitud</summary>';
    $events=['lead'=>'Solicitud recibida','approve'=>'Propuesta aprobada','submitProof'=>'Comprobante recibido','confirm'=>'Abono confirmado','observe'=>'Corrección solicitada','reject'=>'Rechazada','publish'=>'Publicación aprobada','pause'=>'Suspendida','resume'=>'Reactivada','refund'=>'Devolución registrada','follow'=>'Recordatorio','geo'=>'Ubicación actualizada'];
    foreach(run('SELECT * FROM ad_history WHERE id=? ORDER BY rowid DESC',$id) as $r)
        echo '<p>'.h($r['stamp'].' · '.$events[$r['event']].' '.$r['detail'].' · '.$r['actor']).'</p>';
    echo '</details>';
}
