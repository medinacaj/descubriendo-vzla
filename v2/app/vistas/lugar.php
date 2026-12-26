<?php $c = color($l['categoria']); $e = estados()[$l['estado']]; $mapaFoto = !$foto && $l['fotos'] ? $l['fotos'][0] : null; $enlace = sitio() . "/lugares/{$l['id']}/"; ?>
<article class="ficha" style="--c:<?= $c ?>">
<div class="ficha-cabeza">
  <div class="ficha-texto">
    <nav class="migas" aria-label="Ruta"><a href="<?= u('/estados/') ?>">Estados</a> <a href="<?= u("/regiones/{$l['estado']}/") ?>"><?= h($e) ?></a></nav>
    <h1><?= h($l['nombre']) ?></h1>
    <p class="donde"><i></i><?= h($l['categoria']) ?> · <?= h(donde($l)) ?></p>
    <?php if ($l['unesco'] ?? null): ?><p><a class="sello" href="https://whc.unesco.org/en/list/<?= (int)$l['unesco'] ?>/" rel="noopener">Patrimonio Mundial de la UNESCO</a></p><?php endif ?>
    <p class="entrada"><?= h(frase($l)) ?></p>
    <p class="acciones"><button class="boton" type="button" data-compartir="<?= h($enlace) ?>" data-titulo="<?= h($l['nombre']) ?>" hidden><?= svg('compartir') ?> Compartir</button>
    <a class="boton borde" href="https://wa.me/?text=<?= rawurlencode($l['nombre'] . ', ' . $e . '. ' . $enlace) ?>" rel="noopener">Enviar por WhatsApp</a></p>
  </div>
  <figure class="ficha-foto"><?= imagenLugar($l, '(max-width:900px) 100vw, 55vw', true) ?>
  <figcaption><?php if ($foto): ?><?= h($foto['alt']) ?>. Foto de <a href="<?= h($foto['origen']) ?>" rel="noopener"><?= h($foto['autor']) ?></a>, <?php if ($foto['licencia_url']): ?><a href="<?= h($foto['licencia_url']) ?>" rel="noopener license"><?= h($foto['licencia']) ?></a><?php else: ?><?= h($foto['licencia']) ?><?php endif ?>. <?= h($foto['cambios'] ?? '') ?><?php else: ?><?= dibujoHospedaje($l) ? 'La imagen es una ilustración. ' : '' ?>Todavía no tenemos una foto con permiso de este lugar. <a href="<?= u("/contribuir/?tipo=correccion&lugar={$l['id']}") ?>">¿Tienes una?</a><?php endif ?></figcaption></figure>
</div>

<div class="ficha-cuerpo">
<div>
<?php if ($habitaciones): ?><section><h2>Habitaciones</h2><ul class="filas"><?php foreach ($habitaciones as $b): ?><li><div><strong><?= h($b['nombre']) ?></strong><br>Hasta <?= cuenta((int)$b['capacidad'], 'persona', 'personas') ?>. <?= dinero((int)$b['centavos']) ?> por noche.</div><a class="boton" href="<?= u("/reservar/{$b['id']}/") ?>">Solicitar</a></li><?php endforeach ?></ul></section><?php endif ?>
<?php if ($negocio): ?><p><a class="boton" href="<?= u("/negocios/{$negocio['id']}/") ?>">Contactar al negocio</a></p><?php endif ?>
<?php if ($resto = trim(mb_substr(resumen($l), mb_strlen(frase($l))))): ?><section><h2>Sobre este lugar</h2><p><?= h($resto) ?></p></section><?php endif ?>
<section><h2>Antes de ir</h2><p>Esta guía identifica el lugar con fuentes públicas. No comprobamos en persona el acceso, los horarios, los precios ni la seguridad. Consulta con responsables locales antes de viajar.</p></section>
<?php if ($opiniones): ?><section><h2>Opiniones de visitantes</h2><?php foreach ($opiniones as $o): ?><blockquote><p class="nota" role="img" aria-label="<?= (int)$o['nota'] ?> de 5"><?= str_repeat(svg('estrella'), (int)$o['nota']) ?></p><p><?= nl2br(h($o['mensaje'])) ?></p><footer><?= h($o['nombre']) ?>, <?= fecha($o['creado']) ?></footer></blockquote><?php endforeach ?></section><?php endif ?>
<section><h2>¿Conoces este lugar?</h2><p class="acciones"><a class="boton borde" href="<?= u("/contribuir/?tipo=opinion&lugar={$l['id']}") ?>">Dejar una opinión</a> <a class="boton borde" href="<?= u("/contribuir/?tipo=correccion&lugar={$l['id']}") ?>">Corregir un dato</a></p>
<?php if (!$negocio && in_array($l['categoria'], ['Hospedaje', 'Gastronomía', 'Negocios y servicios'], true)): ?><p class="reclamo"><strong>¿Es tu negocio?</strong> Reclama la ficha para añadir tu WhatsApp, tu horario y tus fotos. <a href="<?= u("/anunciar/?lugar={$l['id']}") ?>">Reclamar gratis</a></p><?php endif ?></section>
</div>
<div>
<h2>Fuentes</h2>
<ul class="fuentes"><?php foreach ($l['fuentes'] as $s): ?><li><a href="<?= h($s['url']) ?>" rel="noopener"><?= h($s['nombre']) ?></a><?= $s['url'] === $l['primaria'] && $l['primaria_ok'] ? ' <span>Consultada</span>' : '' ?><small><?= h(preg_replace('/^www\./', '', parse_url($s['url'], PHP_URL_HOST))) ?></small></li><?php endforeach ?></ul>
<p>Última revisión: <time datetime="<?= h($l['revisado']) ?>"><?= fecha($l['revisado']) ?></time>.</p>
<details><summary>Qué comprobamos</summary><p><?= h($l['verificacion']) ?></p></details>
<?php if ($mapaFoto): ?><p><small>Mapa de referencia: <a href="<?= h($mapaFoto['origen']) ?>" rel="noopener"><?= h($mapaFoto['autor']) ?></a>, <?= h($mapaFoto['licencia']) ?></small></p><?php endif ?>
</div>
</div>
</article>
<?= bloquePatrocinio("estado:{$l['estado']}", "Negocios en $e") ?>
<?php if ($cerca): ?><section class="franja"><div class="titular"><h2>Más en <?= h($e) ?></h2><a class="mas" href="<?= u("/regiones/{$l['estado']}/") ?>">Ver el estado <?= svg('flecha') ?></a></div><div class="rejilla cuatro"><?= implode('', array_map('tarjeta', $cerca)) ?></div></section><?php endif ?>
