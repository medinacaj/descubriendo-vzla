<article class="descanso<?= $d['dias'] > 2 ? ' largo' : '' ?>">
  <p class="rango"><b><?= (int)substr($d['desde'], 8) ?><?= $d['hasta'] !== $d['desde'] ? '–' . (int)substr($d['hasta'], 8) : '' ?></b> <?= substr($d['desde'], 0, 7) === substr($d['hasta'], 0, 7) ? explode(' ', fecha($d['desde']))[2] : mb_substr(explode(' ', fecha($d['desde']))[2], 0, 3) . ' – ' . mb_substr(explode(' ', fecha($d['hasta']))[2], 0, 3) ?> <span><?= substr($d['hasta'], 0, 4) ?></span></p>
  <h3><?= h(nombresDescanso($d)) ?></h3>
  <p><?= $d['dias'] > 2 ? "{$d['dias']} días seguidos, de " . diaSemana($d['desde']) . ' a ' . diaSemana($d['hasta']) : ($d['puente'] ? 'Cae ' . diaSemana(array_key_first($d['feriados'])) . ". Con un día libre más, {$d['puente']} días seguidos" : 'Cae ' . diaSemana(array_key_first($d['feriados']))) ?>.</p>
  <small><?= $d['faltan'] ? 'Faltan ' . cuenta($d['faltan'], 'día', 'días') : 'Es ahora' ?></small>
</article>
