<article class="fiesta" id="<?= h($f['id']) ?>" style="--c:<?= $f['color'] ?>">
  <p class="dia"><b><?= (int)substr($f['desde'], 8) ?></b><span><?= explode(' ', fecha($f['desde']))[2] ?><br><?= substr($f['desde'], 0, 4) ?></span></p>
  <div><h3><?= h($f['nombre']) ?></h3><p><?= h($f['lugar']) ?>, <a href="<?= u("/regiones/{$f['estado']}/") ?>"><?= h(estados()[$f['estado']]) ?></a></p>
  <p><?= h($f['cuando']) ?>. <?= $f['faltan'] ? 'Faltan ' . cuenta($f['faltan'], 'día', 'días') . '.' : 'Es ahora.' ?></p><small>Fuente: <a href="<?= h($f['url']) ?>" rel="noopener"><?= h($f['fuente']) ?></a></small></div>
</article>
