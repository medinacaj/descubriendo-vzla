<article class="fiesta" id="<?= h($f['id']) ?>">
  <img src="<?= u("/assets/arte/fiesta-{$f['id']}.svg") ?>" alt="" loading="lazy" width="360" height="160">
  <p class="dia"><?= fecha($f['desde']) ?></p>
  <div><p class="lugar"><?= h($f['lugar']) ?>, <a href="<?= u("/regiones/{$f['estado']}/") ?>"><?= h(estados()[$f['estado']]) ?></a></p><h3><?= h($f['nombre']) ?></h3>
  <p><?= h($f['cuando']) ?>. <?= $f['faltan'] ? 'Faltan ' . cuenta($f['faltan'], 'día', 'días') . '.' : 'Es ahora.' ?></p><small>Fuente: <a href="<?= h($f['url']) ?>" rel="noopener"><?= h($f['fuente']) ?></a></small></div>
</article>
