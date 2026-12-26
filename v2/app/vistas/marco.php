<?php $t = $p['titulo'] === 'Venezuela en el Mapa' ? $p['titulo'] . ' · Guía de viaje' : $p['titulo'] . ' · Venezuela en el Mapa';
$indexar = ($p['indexar'] ?? true) && indexable();
$aqui = $p['ruta'] ?? '';
$menu = ['/explorar/' => 'Explorar', '/estados/' => 'Estados', '/hospedajes/' => 'Hospedajes', '/negocios/' => 'Negocios', '/creadores/' => 'Creadores', '/calendario/' => 'Calendario', '/noticias/' => 'Noticias']; ?>
<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title><?= h($t) ?></title>
<?php if (!empty($p['descripcion'])): ?><meta name="description" content="<?= h($p['descripcion']) ?>">
<?php endif ?>
<meta name="robots" content="<?= $indexar ? 'index,follow,max-image-preview:large' : 'noindex' ?>">
<meta name="theme-color" content="#fff8f1">
<?php if ($aqui): ?><link rel="canonical" href="<?= h(sitio() . $aqui) ?>">
<meta property="og:url" content="<?= h(sitio() . $aqui) ?>">
<?php endif ?>
<meta property="og:type" content="website"><meta property="og:locale" content="es_VE"><meta property="og:site_name" content="Venezuela en el Mapa">
<meta property="og:title" content="<?= h($p['titulo']) ?>">
<meta property="og:description" content="<?= h($p['descripcion'] ?? 'Guía de viaje de Venezuela') ?>">
<meta property="og:image" content="<?= h(absoluta($p['imagen'] ?? u('/assets/compartir.jpg'))) ?>">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="<?= recurso('icono.svg') ?>" type="image/svg+xml">
<link rel="apple-touch-icon" href="<?= recurso('icono-512.png') ?>">
<link rel="manifest" href="<?= u('/manifest.webmanifest') ?>">
<link rel="preload" href="<?= u('/assets/dm-400.woff2') ?>" as="font" type="font/woff2" crossorigin><link rel="preload" href="<?= u('/assets/dm-700.woff2') ?>" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="<?= recurso('sitio.css') ?>">
<script src="<?= recurso('sitio.js') ?>" defer data-base="<?= h(BASE) ?>"></script>
<?php if (($p['clase'] ?? '') === 'inicio'): ?><link rel="stylesheet" href="<?= recurso('atlas.css') ?>"><script src="<?= recurso('atlas.js') ?>" defer></script>
<?php endif ?><?php if (!empty($p['ld'])): ?><script type="application/ld+json"><?= str_replace('<', '\u003c', aJson(['@context' => 'https://schema.org'] + $p['ld'])) ?></script>
<?php endif ?>
</head>
<body class="<?= h($p['clase'] ?? '') ?>">
<a class="saltar" href="#contenido">Saltar al contenido</a>
<header class="cabeza">
  <a class="marca" href="<?= u('/') ?>"><svg viewBox="0 0 36 40" aria-hidden="true"><defs><linearGradient id="v" x1="0" y1="0" x2="1" y2="1"><stop offset=".1" stop-color="#ffad28"/><stop offset=".75" stop-color="#ed481e"/></linearGradient></defs><path fill="url(#v)" d="M0 5h9l8 23 7-20 7 4-11 26h-8z"/><circle cx="30.5" cy="5" r="4.5" fill="#f45b25"/></svg><span>Venezuela<small>EN EL MAPA</small></span></a>
  <button class="abre" aria-expanded="false" aria-controls="menu" hidden><?= svg('menu') ?><span>Menú</span></button>
  <nav id="menu" aria-label="Principal"><?php foreach ($menu as $r => $n): ?><a href="<?= u($r) ?>"<?= $r === '/hospedajes/' ? ' class="cama"' : '' ?><?= str_starts_with($aqui, $r) ? ' aria-current="page"' : '' ?>><?= $r === '/hospedajes/' ? svg('cama') : '' ?><?= $n ?></a><?php endforeach ?><a class="boton noche" href="<?= u('/anunciantes/') ?>"><?= svg('megafono') ?> Publica tu anuncio</a></nav>
</header>
<main id="contenido" tabindex="-1"><?= $contenido ?></main>
<footer class="pie">
  <div class="pie-cols">
    <div><strong>Venezuela en el Mapa</strong><p>Guía documental de Venezuela. Cada ficha muestra sus fuentes y la fecha de su última revisión.</p></div>
    <nav aria-label="La guía"><a href="<?= u('/explorar/') ?>">Explorar lugares</a><a href="<?= u('/estados/') ?>">Estados</a><a href="<?= u('/calendario/') ?>">Feriados y fiestas</a><a href="<?= u('/creadores/') ?>">Creadores</a><a href="<?= u('/noticias/') ?>">Noticias</a></nav>
    <nav aria-label="Negocios"><a href="<?= u('/anunciantes/') ?>">Anuncia tu negocio</a><a href="<?= u('/seguimiento/') ?>">Consulta tu solicitud</a><a href="<?= u('/hospedajes/') ?>">Hospedajes</a><a href="<?= u('/negocios/') ?>">Directorio de negocios</a></nav>
    <nav aria-label="El proyecto"><a href="<?= u('/contribuir/') ?>">Propón un lugar</a><a href="<?= u('/politica-editorial/') ?>">Cómo hacemos la guía</a><a href="<?= u('/privacidad/') ?>">Privacidad</a><a href="<?= u('/panel/') ?>">Acceso del equipo</a></nav>
  </div>
  <p class="legal">Límites orientativos con datos de Natural Earth. Relieve de Natural Earth y Basemap. Verifica accesos, clima y seguridad con fuentes locales antes de viajar.</p>
</footer>
</body>
</html>
