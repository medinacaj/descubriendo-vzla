<?php $i = $c['image']; $foto = ['src' => basename($i['src']), 'tipo' => 'foto', 'alt' => $i['alt']]; $sitio = str_contains($c['url'], 'youtube.com') ? 'YouTube' : 'Instagram' ?>
<article class="tarjeta creador"><a href="<?= h($c['url']) ?>" rel="noopener"><figure><?= etiquetaFoto($foto, '(max-width:600px) 82vw, 330px') ?><small><?= h($i['caption']) ?></small></figure>
  <span class="retrato"><?= retrato($c) ?></span><span class="sobre"><?= h($c['tag']) ?></span><h3><?= h($c['name']) ?></h3></a>
  <p class="donde"><?= h($c['handle']) ?></p><p><?= h($c['focus']) ?>.</p>
  <p class="ir" aria-hidden="true">Ver en <?= $sitio ?> <?= svg('flecha') ?></p>
  <small>Foto del destino: <a href="<?= h($i['sourceUrl']) ?>" rel="noopener"><?= h($i['author']) ?></a>, <?= h($i['license']) ?></small></article>
