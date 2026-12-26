<section class="mar" id="mapa">
  <div class="mapa-caja">
    <?= dibujoMapa() ?>
    <div class="zoom"><button type="button" id="alejar" hidden><?= svg('cerrar') ?> Ver todo el país</button></div>
  </div>
  <div class="panel-mapa" id="panel-mapa">
    <div id="portada">
      <h1>¿A qué parte de Venezuela quieres ir?</h1>
      <form action="<?= u('/explorar/') ?>" class="busca" role="search"><label class="oculto" for="q">Busca un lugar, estado o pueblo</label><input id="q" name="q" type="search" placeholder="Salto Ángel, Choroní, Mérida…" autocomplete="off"><button aria-label="Buscar"><?= svg('buscar') ?></button></form>
      <div class="chips" role="group" aria-label="Filtrar el mapa">
        <?php foreach (['' => 'Todo', 'playas' => 'Playas', 'montanas' => 'Montañas', 'parques' => 'Parques', 'cultura' => 'Cultura', 'localidades' => 'Pueblos y ciudades', 'hospedaje' => 'Hospedaje', 'gastronomia' => 'Gastronomía'] as $k => $n): ?><a href="<?= u('/explorar/' . ($k ? "?ver=$k" : '')) ?>" data-ver="<?= $k ?>"<?= $k ? '' : ' aria-current="true"' ?>><?= $n ?></a><?php endforeach ?>
      </div>
      <p class="ayuda-mapa">Toca un estado para ver sus lugares. <button type="button" class="enlace" id="cerca" hidden><?= svg('cerca') ?> Usar mi ubicación</button></p>
      <p id="aviso-mapa" role="status"></p>
    </div>
    <div id="resultado" hidden aria-live="polite"></div>
  </div>
</section>
<div class="listones" aria-hidden="true"></div>

<?= bloquePatrocinio('portada') ?>

<section class="franja">
  <div class="titular"><h2>Empieza por estos lugares</h2><a class="mas" href="<?= u('/explorar/?foto=1') ?>">Ver todos los que tienen foto <?= svg('flecha') ?></a></div>
  <div class="mosaico"><?php foreach ($fotos as $i => $l): $f = fotoDe($l) ?><a href="<?= u("/lugares/{$l['id']}/") ?>"><?= etiquetaFoto($f, $i ? '(max-width:700px) 50vw, 300px' : '(max-width:700px) 100vw, 620px') ?><span><strong><?= h($l['nombre']) ?></strong><?= h(estados()[$l['estado']]) ?></span></a><?php endforeach ?></div>
  <p class="creditos">Fotos: <?= implode(', ', array_map(fn($l) => '<a href="' . h(fotoDe($l)['origen']) . '" rel="noopener">' . h(fotoDe($l)['autor']) . '</a> (' . h(fotoDe($l)['licencia']) . ')', $fotos)) ?>.</p>
</section>

<section class="franja sol-fondo">
  <div class="titular"><h2>Próximas fiestas</h2><a class="mas" href="<?= u('/calendario/') ?>">Ver el calendario <?= svg('flecha') ?></a></div>
  <ol class="fiestas"><?php foreach ($fiestas as $f): ?><li><?= parte('fiesta', compact('f')) ?></li><?php endforeach ?></ol>
</section>

<section class="franja">
  <div class="titular"><h2>Dónde quedarte</h2><a class="mas" href="<?= u('/hospedajes/') ?>">Ver todos los hospedajes <?= svg('flecha') ?></a></div>
  <div class="rejilla cuatro"><?= implode('', array_map('tarjeta', $camas)) ?></div>
</section>

<?php if ($noticias): ?><section class="franja"><div class="titular"><h2>Noticias</h2><a class="mas" href="<?= u('/noticias/') ?>">Ver todas <?= svg('flecha') ?></a></div><div class="rejilla"><?php foreach ($noticias as $n) echo parte('noticia', compact('n')) ?></div></section><?php endif ?>

<section class="franja oferta">
  <div><h2>¿Recibes viajeros en tu posada, restaurante o tour?</h2><p>Publica tu negocio gratis en el directorio. Si quieres más visibilidad, puedes aparecer en la portada o en la página de tu estado.</p><p><a class="boton sol" href="<?= u('/anunciantes/') ?>">Ver modalidades</a> <a class="boton borde" href="<?= u('/anunciar/') ?>">Publicar gratis</a></p></div>
  <div class="listones alto" aria-hidden="true"></div>
</section>
