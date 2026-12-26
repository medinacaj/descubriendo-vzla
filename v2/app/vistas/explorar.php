<div class="hoja">
<h1>Explorar Venezuela</h1>
<form class="filtros" id="filtros">
  <?= str_replace('name="q"', 'name="q" placeholder="Nombre, pueblo o palabra"', campo('q', 'Buscar', 'search', ['valor' => $f['q']])) ?>
  <?= campo('ver', 'Qué buscas', 'lista', ['valor' => $f['ver'], 'vacio' => 'Todo', 'opciones' => EXPERIENCIAS + array_combine(array_column(CATEGORIAS, 0), array_keys(CATEGORIAS))]) ?>
  <?= campo('estado', 'Estado', 'lista', ['valor' => $f['estado'], 'vacio' => 'Todo el país', 'opciones' => estados()]) ?>
  <?= casilla('foto', 'Solo con foto', (bool)$f['foto']) ?>
  <button class="boton">Buscar</button>
</form>
<p class="cuenta" role="status"><?= $total ? cuenta($total, 'lugar', 'lugares') : 'No encontramos lugares con esa búsqueda.' ?><?php if (array_filter($f)): ?> <a href="<?= u('/explorar/') ?>">Quitar filtros</a><?php endif ?></p>
<?php if (!$total): ?><p>Prueba con menos palabras o elige otro estado. Si falta un lugar, <a href="<?= u('/contribuir/?tipo=lugar') ?>">propónlo para la guía</a>.</p><?php endif ?>
<h2 class="oculto">Resultados</h2><div class="rejilla"><?= implode('', array_map('tarjeta', $lugares)) ?></div>
<?php if ($paginas > 1): $url = fn($x) => u('/explorar/?' . http_build_query(array_filter($f) + ['pagina' => $x])) ?>
<nav class="paginas" aria-label="Páginas"><?php if ($n > 1): ?><a class="boton borde" href="<?= h($url($n - 1)) ?>">Anterior</a><?php endif ?><span>Página <?= $n ?> de <?= $paginas ?></span><?php if ($n < $paginas): ?><a class="boton borde" href="<?= h($url($n + 1)) ?>">Siguiente</a><?php endif ?></nav>
<?php endif ?>
</div>
