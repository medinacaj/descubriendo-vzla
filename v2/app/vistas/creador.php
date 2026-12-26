<?php $red = str_contains($c['url'], 'youtube.com') ? 'YouTube' : 'Instagram' ?>
<article class="tarjeta creador"><a href="<?= h($c['url']) ?>" rel="noopener"><span class="lienzo"><img src="<?= u('/assets/arte/rutas.svg') ?>" alt="" width="360" height="120" loading="lazy"></span>
  <span class="retrato"><?= retrato($c) ?></span><span class="sobre"><?= h($c['tag']) ?></span><h3><?= h($c['name']) ?></h3></a>
  <p class="donde"><?= h($c['handle']) ?></p><p><?= h($c['focus']) ?>.</p>
  <p class="ir" aria-hidden="true">Ver en <?= $red ?> <?= svg('flecha') ?></p></article>
