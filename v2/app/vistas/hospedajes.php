<div class="hoja"><h1>Hospedajes</h1><p class="entrada">Posadas, hoteles, fincas y estancias. Confirma la disponibilidad con cada establecimiento.</p>
<form class="filtros" id="filtros"><?= campo('q', 'Nombre o localidad', 'search', ['valor' => $f['q']]) ?><?= campo('tipo', 'Tipo', 'lista', ['valor' => $f['tipo'], 'vacio' => 'Todos', 'opciones' => TIPOS_HOSPEDAJE]) ?>
<?= campo('estado', 'Estado', 'lista', ['valor' => $f['estado'], 'vacio' => 'Todo el país', 'opciones' => array_intersect_key(estados(), array_flip($territorios))]) ?><button class="boton">Buscar</button></form>
<p class="cuenta" role="status"><?= $total ? cuenta($total, 'hospedaje', 'hospedajes') : 'No hay hospedajes con esos filtros.' ?><?php if ($f['q'] || $f['tipo'] || $f['estado']): ?> <a href="<?= u('/hospedajes/') ?>">Quitar filtros</a><?php endif ?></p></div>
<?= bloquePatrocinio('hospedajes', 'Hospedajes destacados') ?>
<section class="franja"><h2 class="oculto">Todos los hospedajes</h2><div class="rejilla"><?= implode('', array_map('tarjeta', $lugares)) ?></div></section>
<section class="franja oferta"><div><h2>¿Tienes un hospedaje?</h2><p>Reclama tu ficha o publica una nueva. Podrás recibir consultas por WhatsApp y solicitudes de reserva.</p><p><a class="boton sol" href="<?= u('/anunciantes/') ?>">Promociona tu hospedaje</a></p></div><div class="listones alto" aria-hidden="true"></div></section>
