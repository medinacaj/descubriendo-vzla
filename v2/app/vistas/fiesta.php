<?php [$dia, , $mes] = explode(' ', fecha($f['desde'])); $hasta = $f['hasta'] !== $f['desde'] ? '–' . (int)substr($f['hasta'], 8) : '' ?>
<article class="fiesta" id="<?= h($f['id']) ?>" style="--c:<?= h($f['color']) ?>">
  <div class="escena"><span class="cuadro"><img src="<?= u("/assets/arte/fiesta-{$f['id']}.svg") ?>" alt="" loading="lazy" width="360" height="160"></span><span class="faltan"><?= $f['faltan'] ? ($f['faltan'] === 1 ? 'Falta 1 día' : "Faltan {$f['faltan']} días") : 'Es ahora' ?></span></div>
  <p class="hoja-dia"><b><?= $dia . $hasta ?></b><span><?= h($mes) ?></span><small><?= substr($f['desde'], 0, 4) ?></small></p>
  <div class="cuerpo"><h3><?= h($f['nombre']) ?></h3><p class="lugar"><?= h($f['lugar']) ?>, <?= h(estados()[$f['estado']]) ?></p>
  <p><?= h($f['resumen']) ?></p><p class="cuando"><?= h($f['cuando']) ?></p>
  <p class="pie-tarjeta"><a href="<?= u("/regiones/{$f['estado']}/") ?>">Qué ver en <?= h(estados()[$f['estado']]) ?> <?= svg('flecha') ?></a><small>Fuente: <a href="<?= h($f['url']) ?>" rel="noopener"><?= h($f['fuente']) ?></a></small></p></div>
</article>
