<?php [$arte, $color] = arteDescanso($d); $mes = fn(string $f): string => explode(' ', fecha($f))[2]; $cae = diaSemana(array_key_first($d['feriados'])); $junto = substr($d['desde'], 0, 7) === substr($d['hasta'], 0, 7) ?>
<article class="fiesta descanso" style="--c:<?= $color ?>">
  <div class="escena"><span class="cuadro"><img src="<?= u("/assets/arte/feriado-$arte.svg") ?>" alt="" loading="lazy" width="360" height="160"></span><span class="faltan"><?= $d['faltan'] ? ($d['faltan'] === 1 ? 'Falta 1 día' : "Faltan {$d['faltan']} días") : 'Es ahora' ?></span></div>
  <p class="hoja-dia"><b><?= (int)substr($d['desde'], 8) ?><?= $d['hasta'] !== $d['desde'] ? '–' . (int)substr($d['hasta'], 8) : '' ?></b><span><?= $junto ? $mes($d['desde']) : mb_substr($mes($d['desde']), 0, 3) . ' – ' . mb_substr($mes($d['hasta']), 0, 3) ?></span><small><?= substr($d['hasta'], 0, 4) ?></small></p>
  <div class="cuerpo"><h3><?= h(nombresDescanso($d)) ?></h3>
  <p><?= $d['dias'] > 2 ? "<strong>{$d['dias']} días seguidos</strong>, de " . diaSemana($d['desde']) . ' a ' . diaSemana($d['hasta']) : "Cae $cae" . ($d['pide'] ? '. Pide libre el ' . diaSemana($d['pide']) . " y tendrás <strong>{$d['puente']} días seguidos</strong>" : '') ?>.</p>
  <ol class="semana" aria-hidden="true"><?php foreach (semanaDescanso($d) as $f => $k): ?><li<?= $k ? " class=\"$k\"" : '' ?>><i><?= ['L', 'M', 'X', 'J', 'V', 'S', 'D'][date('N', strtotime($f)) - 1] ?></i><b><?= (int)substr($f, 8) ?></b></li><?php endforeach ?></ol>
  <p class="pie-tarjeta"><a href="<?= u('/hospedajes/') ?>">Buscar hospedaje <span class="oculto">para <?= h(nombresDescanso($d)) ?></span><?= svg('flecha') ?></a></p></div>
</article>
