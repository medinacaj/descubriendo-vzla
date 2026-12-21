    $cohort=$_GET['month']??substr($today,0,7);
    if (!is_string($cohort)||!preg_match('/^20\d\d-(0[1-9]|1[012])$/D',$cohort)) stop('Mes no válido.');
    $counts=run("SELECT tier,count(*) requests,sum(CASE WHEN method IN ('gift','exchange') THEN 1 ELSE 0 END) courtesy,sum(state='paid') paid,
        sum(state IN ('new','due','review','correct')) pending,sum(state='refunded') refunded
        FROM ad_orders WHERE substr(created,1,7)=? GROUP BY tier",$cohort)->fetchAll();
    $byTier=array_column($counts,null,'tier');
    $paidCount=$paidLeads=$refunds=0;
    foreach ($counts as $c) {
        if ($c['tier']==='free') continue;
        $paidLeads+=(int)$c['requests']-(int)$c['courtesy'];
        $paidCount+=(int)$c['paid'];
        $refunds+=(int)$c['refunded'];
    }
    ?>
    <section class="conversion" id="conversion">
    <h2>De la solicitud al pago</h2>
    <form method="get" action="#conversion"><input type="hidden" name="v" value="comercio">
    <label>Mes de solicitud<input type="month" name="month" required value="<?=h($cohort)?>"></label>
    <button>Ver resultados</button></form>
    <?php if ($paidLeads) { ?>
    <div class="ratio"><b><?=number_format(100*$paidCount/$paidLeads,1,',','.')?> %</b>
    <span><?=$paidCount?> de <?=$paidLeads?> solicitudes de pago con abono confirmado · Solicitudes reembolsadas · <?=$refunds?></span></div>
    <progress aria-label="Solicitudes con abono confirmado" value="<?=$paidCount?>" max="<?=$paidLeads?>"></progress>
    <?php } else { ?><p class="empty-report">En el mes elegido no hay solicitudes de pago para calcular la conversión.</p><?php } ?>
    <div class="cards">
    <?php foreach ($tiers as $code=>[$name]) {
        $row=$byTier[$code]??[];
        $n=(int)($row['requests']??0); ?>
        <div class="breakdown"><b><?=h($name)?></b>
        <span>Solicitudes <strong><?=$n?></strong></span>
        <span>En trámite <strong><?=(int)($row['pending']??0)?></strong></span>
        <?php if ($code!=='free') { ?><span>Confirmadas <strong><?=(int)($row['paid']??0)?></strong></span><span>Sin cobro <strong><?=(int)($row['courtesy']??0)?></strong></span><?php } ?>
        </div>
    <?php } ?></div>
    <p>Se agrupan las solicitudes por el mes en que llegaron y se usa su estado actual. La ficha gratuita, las cortesías y los intercambios quedan fuera del porcentaje. Las reembolsadas cuentan como solicitudes, pero se descuentan de las confirmadas.</p>
    <a href="#reporte">Consultar ingresos y contactos por mes</a>
    </section>
    <?php
