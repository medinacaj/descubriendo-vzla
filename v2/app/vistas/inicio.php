<?php $temas = ['' => 'Todo', 'fiestas' => 'Fiestas', 'playas' => 'Playas', 'montanas' => 'Montañas', 'parques' => 'Parques', 'cultura' => 'Cultura', 'hospedaje' => 'Hospedaje', 'gastronomia' => 'Gastronomía', 'negocios' => 'Comercios', 'localidades' => 'Localidades', 'naturaleza' => 'Naturaleza']; $p1 = $fotos[0] ?? null; ?>
<section class="atlas" id="mapa" aria-label="Mapa de Venezuela" data-base="<?= h(BASE) ?>" data-geo="<?= recurso('atlas/geografia.json') ?>" data-localidades="<?= recurso('atlas/localidades.json') ?>" data-fiestas="<?= h(aJson(array_map(fn($f) => ['i' => $f['id'], 'n' => $f['nombre'], 'l' => $f['lugar'], 'e' => $f['estado'], 'd' => $f['cuando'], 'q' => fecha($f['desde']), 'z' => $f['faltan'], 'o' => $f['url'], 'a' => $f['fuente']], $todas))) ?>" data-categorias="<?= h(aJson(array_combine(array_column(CATEGORIAS, 0), array_keys(CATEGORIAS)))) ?>">
<div class="themes" role="group" aria-label="Elige una experiencia" id="themes"><?php foreach ($temas as $k => $n): ?><button type="button" disabled><?= $n ?></button><?php endforeach ?></div>
<div class="lookup">
  <form action="<?= u('/explorar/') ?>" role="search"><label><i data-icon="search"></i><input id="query" name="q" type="search" autocomplete="off" aria-label="Buscar destino, estado o localidad" placeholder="Busca un destino o estado"><kbd aria-hidden="true">/</kbd></label></form>
  <button type="button" class="square" id="near" title="Lugares cerca de mí" aria-label="Lugares cerca de mí" hidden><i data-icon="near"></i></button>
  <div id="suggest" class="popup" hidden></div>
</div>
<div class="cuerpo-atlas">
<div class="chart" id="chart" role="group" aria-label="Mapa interactivo de Venezuela">
  <canvas id="map" role="application" aria-label="Mapa por territorios. También puedes elegir el territorio en el menú superior. Usa las flechas para moverte y los signos más y menos para el zoom." tabindex="0"></canvas>
  <div id="pins"></div>
  <div class="topTools">
    <button type="button" id="choose" aria-expanded="false" aria-controls="zones"><i data-icon="pin"></i><span id="zoneName">Toda Venezuela</span><i data-icon="down"></i></button>
    <button type="button" id="layers" aria-expanded="false" aria-controls="filters"><i data-icon="layers"></i>Capas</button>
    <button type="button" id="surprise" class="square" title="Descubre un lugar de esta selección" aria-label="Sorpréndeme"><i data-icon="shuffle"></i></button>
    <button type="button" id="expand" class="square" title="Ampliar el mapa" aria-label="Ampliar el mapa"><i data-icon="expand"></i></button>
    <button type="button" id="fold" class="square" title="Ocultar la lista" aria-label="Ocultar la lista"><i data-icon="right"></i></button>
  </div>
  <div id="zones" class="popup floater" hidden></div><div id="filters" class="popup floater" hidden></div>
  <div class="zoom"><button type="button" class="square" id="center" title="Volver al encuadre inicial" aria-label="Volver al encuadre inicial"><i data-icon="cross"></i></button><div><button type="button" class="square" id="plus" title="Acercar" aria-label="Acercar"><i data-icon="plus"></i></button><button type="button" class="square" id="minus" title="Alejar" aria-label="Alejar"><i data-icon="minus"></i></button></div></div>
  <div id="readout"></div>
  <div id="preview" aria-hidden="true" hidden></div>
  <div id="parada" role="group" aria-label="Recorrido por Venezuela" hidden></div>
  <div id="mapBottom"><div class="switch"><button type="button" id="flat" aria-pressed="true"><i data-icon="fold"></i>Mapa</button><button type="button" id="round" aria-pressed="false"><i data-icon="globe"></i>Globo</button></div><button type="button" id="tour" aria-label="Recorrido automático" aria-pressed="false"><i data-icon="play"></i><span>Recorrido</span></button><button type="button" id="seeResults" class="mobile"></button></div>
  <div class="foot"><button type="button" id="credits">Natural Earth · Basemap</button><span id="legend">Cifras por territorio</span><span id="scale"></span></div>
  <button type="button" id="openCountry" hidden>Explorar Venezuela <i data-icon="arrow"></i></button>
  <div id="mapNote" role="status" hidden></div>
</div>
<div id="results" role="region" aria-label="Lugares del catálogo">
  <div class="heading"><div><div class="kicker" id="kicker">DESCUBRIENDO VENEZUELA</div><h1 id="title">Explora Venezuela</h1></div><button type="button" id="toMap" class="mobile" aria-label="Volver al mapa"><i data-icon="fold"></i> Mapa</button><button type="button" id="clear" hidden><i data-icon="x"></i>Limpiar</button></div>
  <div id="resultTools"><span role="status" id="count"><?= $total ?> lugares en <?= count(estados()) ?> territorios</span><button type="button" id="photos" aria-pressed="false"><i data-icon="camera"></i>Solo con foto</button></div>
  <div id="resumen"></div>
  <div id="scroll"><section id="detail"><?php if ($p1): $f = fotoDe($p1) ?><article><div class="cover"><?= etiquetaFoto($f, '(max-width:850px) 92vw, 440px', true) ?><div class="coverName"><h2><?= h($p1['nombre']) ?></h2></div></div><p><?= h(frase($p1)) ?></p><div class="btns"><a class="btn" href="<?= u("/lugares/{$p1['id']}/") ?>">Ver ficha</a></div></article><?php endif ?></section>
  <div class="more"><h2 id="moreTitle">Más para descubrir</h2><button type="button" id="all">Ver lista <i data-icon="arrow"></i></button></div>
  <div id="other"><?php foreach (array_slice($fotos, 1) as $l): ?><a class="item row" href="<?= u("/lugares/{$l['id']}/") ?>"><span><strong><?= h($l['nombre']) ?></strong><small><?= h(estados()[$l['estado']]) ?></small></span></a><?php endforeach ?></div></div>
</div>
</div>
<dialog id="modal" aria-labelledby="heading"><div class="modalTop"><h2 id="heading"></h2><button type="button" class="square" aria-label="Cerrar ventana" id="close"><i data-icon="x"></i></button></div><section id="body"></section></dialog>
<div id="toast" role="status"></div>
</section>

<?= bloquePatrocinio('portada') ?>

<?php if ($descansos): ?><section class="franja" id="puentes">
  <div class="titular"><div><span class="sobre">Cuándo viajar</span><h2>Próximos feriados</h2></div><a class="mas" href="<?= u('/calendario/') ?>">Ver todos los feriados <?= svg('flecha') ?></a></div>
  <ol class="descansos"><?php foreach (array_slice($descansos, 0, 4) as $d): ?><li><?= parte('descanso', compact('d')) ?></li><?php endforeach ?></ol>
</section><?php endif ?>

<section class="franja" id="hospedajes">
  <div class="titular"><div><span class="sobre">Dónde quedarte</span><h2>Hospedajes</h2></div><a class="mas" href="<?= u('/anunciantes/') ?>">Promociona tu hospedaje <?= svg('flecha') ?></a></div>
  <form class="filtros compacto" action="<?= u('/hospedajes/') ?>"><?= campo('q', 'Nombre o localidad', 'search') ?><?= campo('tipo', 'Tipo', 'lista', ['vacio' => 'Todos', 'opciones' => TIPOS_HOSPEDAJE]) ?><?= campo('estado', 'Estado', 'lista', ['vacio' => 'Todo el país', 'opciones' => array_intersect_key(estados(), array_flip($dondeCamas))]) ?><button class="boton">Buscar</button></form>
  <div class="rejilla"><?= implode('', array_map('tarjeta', $camas)) ?></div>
  <p class="acciones centro"><a class="boton borde" href="<?= u('/hospedajes/') ?>">Ver los <?= $numCamas ?> hospedajes</a></p>
</section>

<section class="franja">
  <div class="titular"><div><span class="sobre">Fotografías con licencia</span><h2>Destinos destacados</h2></div><a class="mas" href="<?= u('/explorar/?foto=1') ?>">Ver todos los que tienen foto <?= svg('flecha') ?></a></div>
  <div class="rejilla"><?= implode('', array_map('tarjeta', $fotos)) ?></div>
</section>

<section class="franja" id="creadores">
  <div class="titular"><div><span class="sobre">Viajes en video y fotografía</span><h2>Creadores que recorren Venezuela</h2></div><a class="mas" href="<?= u('/creadores/') ?>">Ver todos <?= svg('flecha') ?></a></div>
  <ul class="riel" data-solo tabindex="0" aria-label="Creadores"><?php foreach ($creadores as $c): ?><li><?= parte('creador', compact('c')) ?></li><?php endforeach ?></ul>
</section>

<section class="franja" id="fiestas">
  <div class="titular"><div><span class="sobre">Próximas fechas</span><h2>Fiestas de Venezuela</h2></div><a class="mas" href="<?= u('/calendario/#fiestas') ?>">Ver todas <?= svg('flecha') ?></a></div>
  <ol class="fiestas"><?php foreach ($fiestas as $f): ?><li><?= parte('fiesta', compact('f')) ?></li><?php endforeach ?></ol>
</section>

<?php if ($noticias): ?><section class="franja" id="noticias">
  <div class="titular"><div><span class="sobre">Turismo y cultura</span><h2>Noticias de nuestra Venezuela</h2></div><a class="mas" href="<?= u('/noticias/') ?>">Ver todas <?= svg('flecha') ?></a></div>
  <ul class="riel" tabindex="0" aria-label="Noticias"><?php foreach ($noticias as $n): ?><li><?= parte('noticia', compact('n')) ?></li><?php endforeach ?></ul>
</section><?php endif ?>

<section class="llamada"><div><h2>¿Conoces un lugar que falta?</h2><p>Comparte los datos de una posada, un comercio o una experiencia local.</p></div><p class="acciones"><a class="boton noche" href="<?= u('/contribuir/?tipo=lugar') ?>">Proponer un lugar</a><a class="boton borde" href="<?= u('/anunciar/') ?>">Publicar mi negocio gratis</a></p></section>
