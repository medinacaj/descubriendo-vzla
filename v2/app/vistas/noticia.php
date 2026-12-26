<?php $l = $n['lugar'] ? lugar($n['lugar']) : null; $f = $l ? fotoDe($l) : null ?>
<article class="tarjeta noticia"><a href="<?= h($n['url']) ?>" rel="noopener"><figure><?= $f ? etiquetaFoto($f, '(max-width:600px) 82vw, 380px') : '<img src="' . u('/assets/arte/campo.svg') . '" alt="" loading="lazy">' ?><?php if ($n['categoria']): ?><b class="tema"><?= h($n['categoria']) ?></b><?php endif ?></figure>
  <h3><?= h($n['titulo']) ?></h3></a>
  <p class="donde"><time datetime="<?= h($n['fecha']) ?>"><?= fecha($n['fecha']) ?></time><?php if ($n['vence'] < hoy()): ?> <b class="pasada">Archivo</b><?php endif ?></p><p><?= h($n['resumen']) ?></p>
  <p class="ir" aria-hidden="true">Leer en <?= h($n['fuente']) ?> <?= svg('flecha') ?></p>
  <?php if ($f): ?><small>Foto ilustrativa, <?= h($l['nombre']) ?>: <a href="<?= h($f['origen']) ?>" rel="noopener"><?= h($f['autor']) ?></a>, <?= h($f['licencia']) ?></small><?php endif ?></article>
