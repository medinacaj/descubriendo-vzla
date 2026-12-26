<div class="hoja"><h1>Fiestas de Venezuela</h1><p class="entrada">Las próximas siete fiestas, ordenadas desde hoy. Son fechas tradicionales: confirma la programación local antes de viajar.</p>
<p class="acciones"><a class="boton" href="<?= u('/calendario.ics') ?>" download="fiestas-de-venezuela.ics"><?= svg('bajar') ?> Añadir a mi calendario</a></p>
<h2 class="oculto">Próximas fechas</h2><ol class="fiestas largo"><?php foreach ($fiestas as $f): ?><li><?= parte('fiesta', compact('f')) ?></li><?php endforeach ?></ol></div>
