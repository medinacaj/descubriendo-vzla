<?php $m = mapa()['estados'][$e]; [$x, $y, $w, $a] = $m['caja']; ?>
<section class="mar estado-cabeza"><div><nav class="migas" aria-label="Ruta"><a href="<?= u('/estados/') ?>">Estados</a></nav><h1><?= h($nombre) ?></h1>
<p class="entrada"><?= cuenta(count($lugares), 'lugar', 'lugares') ?> en la guía. <?php if ($grupos): ?>Salta a <?= implode(', ', array_map(fn($c) => '<a href="#' . CATEGORIAS[$c][0] . '">' . mb_strtolower($c) . '</a>', array_keys($grupos))) ?>.<?php endif ?></p>
<p class="acciones"><button class="boton sol" type="button" id="guardar" data-estado="<?= $e ?>" hidden><?= svg('bajar') ?> <span>Guardar para ver sin conexión</span></button></p><p id="estado-guardar" role="status"></p></div>
<svg class="silueta" viewBox="<?= implode(' ', [$x - 6, $y - 6, $w + 12, $a + 12]) ?>" aria-hidden="true"><path d="<?= $m['d'] ?>"/></svg></section>
<?= bloquePatrocinio("estado:$e", "Negocios en $nombre") ?>
<?php foreach ($grupos as $c => $ls): ?><section class="franja" id="<?= CATEGORIAS[$c][0] ?>"><h2><?= h($c) ?></h2><div class="rejilla"><?= implode('', array_map('tarjeta', $ls)) ?></div></section><?php endforeach ?>
<?php if ($fiestas): ?><section class="franja sol-fondo"><h2>Fiestas</h2><ol class="fiestas"><?php foreach ($fiestas as $f): ?><li><?= parte('fiesta', compact('f')) ?></li><?php endforeach ?></ol></section><?php endif ?>
<?php if ($negocios): ?><section class="franja"><h2>Directorio de negocios</h2><div class="rejilla"><?= implode('', array_map('anuncioTarjeta', $negocios)) ?></div></section><?php endif ?>
<section class="franja"><p>¿Falta algún lugar de <?= h($nombre) ?>? <a href="<?= u('/contribuir/?tipo=lugar') ?>">Propónlo para la guía</a>. ¿Tienes un negocio aquí? <a href="<?= u('/anunciar/') ?>">Publícalo gratis</a>.</p></section>
