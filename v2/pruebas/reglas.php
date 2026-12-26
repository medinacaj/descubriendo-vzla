<?php
// php v2/pruebas/reglas.php · Reglas de negocio sobre una base desechable.
$dir = sys_get_temp_dir() . '/vem-' . bin2hex(random_bytes(4));
putenv("VEM_DATOS=$dir");
define('PUBLICO', dirname(__DIR__) . '/public');
$_SERVER['REMOTE_ADDR'] = '192.0.2.1';
foreach (['nucleo', 'catalogo', 'comercio', 'reservas', 'noticias'] as $m) require_once dirname(__DIR__) . "/app/$m.php";
$n = 0; $mal = 0;
function ok(bool $c, string $t): void { global $n, $mal; $n++; if (!$c) { $mal++; echo "FALLA  $t\n"; } }
function falla(callable $f, string $parte, string $t): void { try { $f(); ok(false, "$t (no falló)"); } catch (Aviso $e) { ok(str_contains($e->getMessage(), $parte), "$t: {$e->getMessage()}"); } }
$admin = ['rol' => 'admin', 'nombre' => 'Ana', 'lugar_id' => null]; $editor = ['rol' => 'editor'] + $admin; $gestor = ['rol' => 'gestor', 'lugar_id' => 'hotel-humboldt'] + $admin;

// Catálogo
$base = json_decode(file_get_contents(fuente('places.json')), true);
ok((int)valor('SELECT count(*) FROM lugares') === count($base), 'importa todas las fichas');
foreach ($base as $p) { $l = lugar($p['id']); ok($l && $l['descripcion'] === $p['description'] && count($l['fuentes']) === count($p['sourceUrls']) && count($l['fotos']) === count($p['photos']), "conserva {$p['id']}"); ok(resumen($l) !== '', "resumen {$p['id']}"); }
ok(!valor("SELECT 1 FROM lugares WHERE cuerpo LIKE '%finalidad documental%' AND busqueda LIKE '%finalidad documental%'"), 'la advertencia repetida no entra en la búsqueda');
ok(buscarLugares(['q' => 'merida pico'])[1] > 0, 'busca sin tildes'); ok(buscarLugares(['q' => '%'])[1] === 0, 'el comodín se trata como texto');
$c = array_diff_key(lugar('701'), array_flip(['id', 'rev', 'publicado']));
$c['nombre'] = 'Canaima editado';
ok(guardarRevision('701', $c, 'borrador', 0, $editor) === 1 && lugar('701')['nombre'] !== 'Canaima editado', 'el borrador no se publica');
falla(fn() => guardarRevision('701', $c, 'publicada', 0, $admin), 'Otra persona', 'detecta la edición simultánea');
try { guardarRevision('701', $c, 'publicada', 1, $editor); ok(false, 'el editor no publica'); } catch (SinPermiso) { ok(true, ''); }
try { guardarRevision('701', $c, 'borrador', 1, $gestor); ok(false, 'el gestor no toca otra ficha'); } catch (SinPermiso) { ok(true, ''); }
guardarRevision('701', $c, 'publicada', 1, $admin);
q("UPDATE lugares SET base='vieja'"); tx(fn() => importarCatalogo('x'));
ok(lugar('701')['nombre'] === 'Canaima editado', 'reimportar respeta las ediciones del panel');
guardarRevision('701', $c, 'retirada', 2, $admin); ok(lugar('701') === null, 'retirar oculta la ficha');

// Calendario
ok(fechasFiesta('carnaval', 2027) === ['2027-02-08', '2027-02-09'] && fechasFiesta('corpus', 2027)[0] === '2027-05-27' && fechasFiesta('carnaval', 2024)[0] === '2024-02-12', 'fechas móviles');
$f27 = feriados(2027);
ok(count($f27) === 14 && isset($f27['2027-02-08'], $f27['2027-02-09'], $f27['2027-03-25'], $f27['2027-03-26']) && isset(feriados(2026)['2026-04-03']), 'feriados nacionales');
$d = proximosDescansos('2026-12-26');
ok($d[0]['desde'] === '2026-12-24' && $d[1]['desde'] === '2026-12-31' && $d[1]['hasta'] === '2027-01-03' && $d[1]['dias'] === 4 && count($d[1]['feriados']) === 2, 'une fin de año y año nuevo');
$j = array_values(array_filter($d, fn($x) => isset($x['feriados']['2027-06-24'])))[0];
ok($j['dias'] === 1 && $j['puente'] === 4, 'puente con un día libre');
ok($j['pide'] === '2027-06-25' && $j['puente'] === 4 && semanaDescanso($j) === ['2027-06-23' => '', '2027-06-24' => 'feriado', '2027-06-25' => 'pide', '2027-06-26' => 'libre', '2027-06-27' => 'libre', '2027-06-28' => '', '2027-06-29' => ''], 'la semana señala el día que conviene pedir');
foreach (feriados(2028) as $x) ok(isset(ARTE_FERIADOS[$x]) && is_file(__DIR__ . '/../public/assets/arte/feriado-' . ARTE_FERIADOS[$x][0] . '.svg'), "ilustración de $x");
foreach (proximosDescansos('2026-12-26', 60) as $x) ok(count(array_keys(semanaDescanso($x), 'feriado')) === count($x['feriados']) && count(semanaDescanso($x)) >= 7, 'semana del ' . $x['desde']);
ajuste('feriados', '2027-06-24 2027-06-25'); ok(isset(feriados(2027)['2027-06-25']) && !isset(feriados(2027)['2027-06-24']), 'traslado de un feriado'); ajuste('feriados', '');
falla(fn() => trasladosFeriados('2027-06-31 2027-07-01'), 'cambio de feriado', 'fecha imposible');
ok(proximasFiestas('2027-02-09')[0]['id'] === 'carnaval' && proximasFiestas('2026-12-26')[0]['desde'] === '2027-01-14', 'próxima fiesta');

// Anuncios
$ad = fn(array $x = []) => insertar('anuncios', $x + ['plan' => 'premium', 'espacio' => 'portada', 'negocio' => 'Prueba', 'sector' => 'Servicios', 'territorio' => 'lara', 'localidad' => 'Sanare', 'descripcion' => str_repeat('a', 40), 'persona' => 'Ana', 'contacto' => '584125550123', 'creado' => ahora()]);
$hacer = function (int $id, string $a, array $post = []) { $_POST = $post + ['version' => anuncio($id)['version']]; accionAnuncio($id, $a); };
$a = $ad();
falla(fn() => $hacer($a, 'aprobar'), 'tarifa', 'sin tarifa no se aprueba');
q("INSERT INTO tarifas VALUES('premium',4550,'USD',30,'Banco de prueba')");
falla(fn() => $hacer($a, 'publicar', ['desde' => hoy()]), 'estado actual', 'no se publica sin pago');
$hacer($a, 'aprobar'); q("UPDATE tarifas SET centavos=9900"); ok(anuncio($a)['centavos'] === 4550, 'el acuerdo conserva la tarifa');
falla(function () use ($a) { $_POST = ['version' => 1]; accionAnuncio($a, 'rechazar'); }, 'cambió', 'versión antigua');
q("UPDATE anuncios SET estado='en_revision', referencia='ABC1', pagado_el=? WHERE id=?", [hoy(), $a]);
$hacer($a, 'confirmar'); $hacer($a, 'publicar', ['desde' => hoy()]);
ok(anuncio($a)['hasta'] === date('Y-m-d', strtotime('+29 days')) && count(patrocinios('portada')) === 1, 'visible 30 días contando el primero');
$b = $ad(['estado' => 'en_revision', 'referencia' => 'ABC1', 'moneda' => 'USD', 'centavos' => 4550]);
falla(fn() => $hacer($b, 'confirmar'), 'ya respalda', 'una referencia no paga dos anuncios');
for ($i = 0; $i < 2; $i++) { $x = $ad(['estado' => 'sin_cobro', 'dias' => 10]); $hacer($x, 'publicar', ['desde' => hoy()]); }
$x = $ad(['estado' => 'sin_cobro', 'dias' => 10]);
falla(fn() => $hacer($x, 'publicar', ['desde' => hoy()]), 'cupo', 'máximo tres por espacio');
$hacer($x, 'publicar', ['desde' => date('Y-m-d', strtotime('+10 days'))]); ok((bool)anuncio($x)['activo'], 'hay cupo cuando terminan los anteriores');
session_id('prueba'); @session_start(); $_SESSION['ficha'] = 'x';
$hacer($a, 'renovar'); $r = fila('SELECT * FROM anuncios WHERE renueva_a=?', [$a]);
ok($r['estado'] === 'por_pagar' && $r['centavos'] === 9900 && $r['codigo'], 'la renovación usa la tarifa vigente'); falla(fn() => $hacer($a, 'renovar'), 'en curso', 'una sola renovación');
$hacer($a, 'suspender'); ok(count(patrocinios('portada')) === 2, 'suspender oculta'); $hacer($a, 'devolver'); falla(fn() => $hacer($a, 'reactivar'), 'estado actual', 'devuelto no se reactiva');
ok(resumenComercial(date('Y-m'))['pagos'] === [], 'una devolución sale de los ingresos');

// Reservas
$h = insertar('habitaciones', ['lugar_id' => 'hotel-humboldt', 'nombre' => 'Doble', 'capacidad' => 2, 'centavos' => 8000]);
$d = fn($n) => date('Y-m-d', strtotime("+$n days"));
$pedir = function (int $e, int $s, int $p = 2) use ($h, $d) { q('DELETE FROM limites'); $_POST = ['entrada' => $d($e), 'salida' => $d($s), 'personas' => $p, 'nombre' => 'Luis', 'contacto' => '584125550124', 'acepto' => 1]; solicitarReserva($h); return (int)valor('SELECT max(id) FROM reservas'); };
falla(fn() => $pedir(5, 5), '1 a 60', 'cero noches'); falla(fn() => $pedir(5, 7, 3), 'hasta 2', 'capacidad');
$r1 = $pedir(5, 8); $r2 = $pedir(7, 9); $r3 = $pedir(8, 10);
ok((int)reservaDe($r1, $admin)['centavos'] === 24000, 'total por noches');
accionReserva($r1, 'confirmar', $admin); falla(fn() => accionReserva($r2, 'confirmar', $admin), 'ocupa', 'sin doble reserva');
accionReserva($r3, 'confirmar', $gestor); ok(reservaDe($r3, $admin)['estado'] === 'confirmada', 'entrada el mismo día de otra salida');
falla(fn() => $pedir(6, 7), 'ocupada', 'no se solicita lo ocupado');
$r4 = $pedir(20, 22); q('UPDATE habitaciones SET capacidad=1 WHERE id=?', [$h]); falla(fn() => accionReserva($r4, 'confirmar', $admin), 'ya no admite', 'capacidad reducida después de solicitar');
q('UPDATE habitaciones SET capacidad=2, centavos=9000 WHERE id=?', [$h]); falla(fn() => accionReserva($r4, 'confirmar', $admin), 'tarifa cambió', 'tarifa cambiada después de solicitar');
$_POST = ['importe' => '250', 'referencia' => 'T-1']; falla(fn() => accionReserva($r1, 'abono', $admin), 'supera', 'abono mayor que el saldo');
$_POST = ['importe' => '100,50', 'referencia' => 'T-1']; accionReserva($r1, 'abono', $admin); ok(saldo(reservaDe($r1, $admin)) === 13950, 'saldo');
falla(fn() => accionReserva($r1, 'abono', $admin), 'ya está registrada', 'referencia repetida');
$_POST = ['importe' => '101', 'referencia' => 'D-1']; falla(fn() => accionReserva($r1, 'devolucion', $admin), 'más de lo recibido', 'devolución excesiva');
try { reservaDe($r1, ['lugar_id' => 'otro'] + $gestor); ok(false, 'el gestor no ve reservas ajenas'); } catch (SinPermiso) { ok(true, ''); }

// Retención
q("UPDATE reservas SET creado='2020-01-01 00:00:00' WHERE id=?", [$r4]);
$viejo = $ad(['creado' => '2020-01-01 00:00:00']); $vigente = $ad(['creado' => '2020-01-01 00:00:00', 'estado' => 'pagado', 'activo' => 1, 'desde' => '2020-01-01', 'hasta' => $d(5), 'espacio' => 'hospedajes']);
insertar('bandeja', ['tipo' => 'opinion', 'nombre' => 'Eva', 'contacto' => 'x@y.co', 'mensaje' => 'Muy bueno todo', 'nota' => 5, 'estado' => 'aprobado', 'creado' => '2020-01-01 00:00:00']);
mantenimiento();
ok(reservaDe($r4, $admin)['estado'] === 'vencida', 'la solicitud vence a las 24 horas');
ok(anuncio($viejo)['estado'] === 'vencido' && anuncio($viejo)['contacto'] === null, 'borra el contacto antiguo'); ok(anuncio($vigente)['contacto'] !== null, 'conserva el contacto de un anuncio visible');
ok(valor("SELECT count(*) FROM bandeja WHERE contacto IS NULL AND estado='aprobado'") === 1, 'la opinión publicada queda sin contacto');

// Noticias: base publicada antes de tener foto y tema
q("DELETE FROM ajustes WHERE clave='noticias_importadas'"); q("DELETE FROM noticias WHERE fecha>'2026-12-01'");
foreach (['categoria', 'lugar', 'canal', 'oculta'] as $k) db()->exec("ALTER TABLE noticias DROP COLUMN $k");
importarNoticias();
ok(!valor("SELECT 1 FROM noticias WHERE lugar='' OR categoria=''"), 'las noticias anteriores recuperan su foto y su tema');
foreach (filas('SELECT * FROM noticias') as $x) ok((bool)fotoDe(lugar($x['lugar'], true) ?? ['fotos' => []]), "foto de la noticia {$x['id']}");
$t = (int)valor('SELECT count(*) FROM noticias'); q("DELETE FROM noticias WHERE fecha='2026-12-23'"); importarNoticias();
ok((int)valor('SELECT count(*) FROM noticias') === $t - 1, 'una noticia borrada no vuelve');

// Lectura automática
foreach ([['Los Roques recibe más turistas esta Navidad', '', true], ['Nueva ruta aérea a Porlamar favorecerá el turismo', 'Los vuelos a Margarita comienzan en enero.', true], ['Reabren el teleférico de Mérida', '', true],
    ['Hallan muerto a un turista en una playa de Margarita', '', false], ['España supera los 90 millones de turistas', 'El sector hotelero celebra.', false], ['Precio del dólar en Venezuela', '', false], ['Anticipan alza del 80 % en vuelos hacia la isla de Margarita', '', true], ['Museos de Caracas anuncian horarios especiales y entrada gratis', '', true], ['Monseñor llama a la paz durante la Navidad en Margarita', '', false], ['Una Navidad triste para los venezolanos por restricciones de viaje', '', false], ['Colombia registra divisas por turismo', '', false], ['Detienen a tres hombres en una posada de Mérida', '', false], ['Vuelos de repatriación llegan a Maiquetía', 'Llegaron migrantes.', false]] as [$ti, $ex, $si]) ok((temaTurismo($ti, $ex) !== null) === $si, "filtro: $ti");
$pieza = fn($t, $u, $f = 'now', $d = '') => "<item><title><![CDATA[$t]]></title><link>$u</link><pubDate>" . date(DATE_RSS, strtotime($f)) . "</pubDate><description><![CDATA[<p>$d</p> <script>x</script> The post X appeared first on Y.]]></description></item>";
$rss = fn(string ...$i) => '<?xml version="1.0"?><rss version="2.0"><channel>' . implode('', $i) . '</channel></rss>';
$bajar = fn($u) => ['elimpulso' => [200, $rss($pieza('Turistas llenan las playas de Falcón', 'https://www.elimpulso.com/a', 'now', str_repeat('Largo texto de la nota. ', 40)), $pieza('Posadas de Mérida con buena ocupación', 'https://otro.test/b'), $pieza('Turismo en Lara crece', 'https://www.elimpulso.com/c', '-40 days'),
    $pieza('Parque nacional Canaima estrena sendero', 'https://www.elimpulso.com/d'), $pieza('Turismo rural en Táchira', 'https://www.elimpulso.com/e'), $pieza('Hoteles de Margarita esperan turistas', 'https://www.elimpulso.com/f'))],
    'noticiaalminuto' => [200, $rss($pieza('Los turistas llenan playas de Falcón', 'https://noticiaalminuto.com/a'))], 'rnv' => [500, ''], 'otilca' => [200, '<html>no es rss']];
ok(actualizarNoticias($bajar) === 3, 'cupo por medio, sin repetidas, viejas ni ajenas'); ok(actualizarNoticias($bajar) === 0, 'la segunda lectura no duplica');
$x = fila("SELECT * FROM noticias WHERE url='https://www.elimpulso.com/a'"); ok(mb_strlen($x['resumen']) <= 200 && !str_contains($x['resumen'], 'appeared') && $x['lugar'] !== '' && $x['canal'] === 'elimpulso', 'extracto corto, con foto');
ok(lugar(lugarDeNoticia('Viajes desde Puerto La Cruz a Margarita', 'x'), true)['estado'] === 'nueva-esparta' && lugar(lugarDeNoticia('Museos de Caracas abren', 'x'), true)['estado'] === 'distrito-capital', 'la foto corresponde al lugar nombrado'); ok(recortar('uno dos tres cuatro', 10) === 'uno dos…', 'recorta por palabras');
$e = lista(ajuste('canales_estado')); ok(str_contains($e['rnv']['falla'], '500') && str_contains($e['otilca']['falla'], 'RSS') && $e['elimpulso']['falla'] === '', 'anota qué medio falla');
q("DELETE FROM noticias WHERE canal='elimpulso'"); ajuste('canales_pausados', '["elimpulso"]'); actualizarNoticias($bajar); ok(!valor("SELECT 1 FROM noticias WHERE canal='elimpulso'"), 'un medio en pausa no se lee');

foreach (glob("$dir/*") as $f) unlink($f); rmdir($dir);
echo $mal ? "$mal de $n comprobaciones fallaron\n" : "$n comprobaciones correctas\n";
exit($mal ? 1 : 0);
