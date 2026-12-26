<?php
declare(strict_types=1);
function rutasPublicas(): array {
    $a = fn(string $r) => fn() => ir($r, 301);
    return [
        '/' => 'verInicio',
        '/explorar/' => 'verExplorar',
        '/lugares/([a-z0-9-]+)/' => 'verLugar',
        '/estados/' => 'verEstados',
        '/regiones/([a-z-]+)/' => 'verEstado',
        '/hospedajes/' => 'verHospedajes',
        '/reservar/(\d+)/' => 'verReservar',
        '/negocios/' => 'verNegocios',
        '/negocios/(\d+)/' => 'verNegocio',
        '/ir/(\d+)/(whatsapp|web)/' => 'salir',
        '/calendario/' => fn() => pagina('calendario', ['fiestas' => proximasFiestas(), 'descansos' => proximosDescansos()], ['titulo' => 'Feriados y fiestas de Venezuela', 'descripcion' => 'Feriados nacionales, puentes y fiestas tradicionales de Venezuela en los próximos doce meses.', 'ruta' => '/calendario/']),
        '/calendario\.ics' => 'verIcs',
        '/creadores/' => fn() => pagina('creadores', ['creadores' => json_decode(file_get_contents(fuente('editorial-highlights.json')), true)['creators']], ['titulo' => 'Creadores que recorren Venezuela', 'descripcion' => 'Doce perfiles independientes que publican viajes, rutas y cultura de Venezuela.', 'ruta' => '/creadores/']),
        '/noticias/' => fn() => pagina('noticias', ['vigentes' => filas('SELECT * FROM noticias WHERE oculta=0 AND vence>=? ORDER BY fecha DESC', [hoy()]), 'archivo' => filas('SELECT * FROM noticias WHERE oculta=0 AND vence<? ORDER BY fecha DESC LIMIT 60', [hoy()])], ['titulo' => 'Noticias de turismo y cultura', 'descripcion' => 'Selección de noticias con su fuente original.', 'ruta' => '/noticias/']),
        '/anunciantes/' => fn() => pagina('anunciantes', ['tarifas' => q('SELECT plan,* FROM tarifas')->fetchAll(PDO::FETCH_UNIQUE)], ['titulo' => 'Anuncia tu negocio en Venezuela en el Mapa', 'descripcion' => 'Publica gratis en el directorio o elige una modalidad destacada para tu posada, restaurante o servicio.', 'ruta' => '/anunciantes/']),
        '/anunciar/' => 'verAnunciar',
        '/seguimiento/' => 'verSeguimiento',
        '/contribuir/' => 'verContribuir',
        '/privacidad/' => fn() => pagina('privacidad', [], ['titulo' => 'Privacidad', 'ruta' => '/privacidad/']),
        '/politica-editorial/' => fn() => pagina('politica', ['total' => valor('SELECT count(*) FROM lugares WHERE publicado=1'), 'fotos' => valor('SELECT sum(foto) FROM lugares WHERE publicado=1')], ['titulo' => 'Cómo hacemos esta guía', 'ruta' => '/politica-editorial/']),
        '/datos\.json' => 'verDatos',
        '/contorno/([a-z-]+)\.svg' => 'verContorno',
        '/imagen/([a-f0-9]{24})\.webp' => 'verImagen',
        '/retrato/([a-z0-9-]+)\.jpg' => 'verRetrato',
        '/sitemap\.xml' => 'verSitemap',
        '/robots\.txt' => 'verRobots',
        '/manifest\.webmanifest' => 'verManifiesto',
        '/salud/' => function () { header('Content-Type: application/json'); header('Cache-Control: no-store'); echo aJson(['estado' => valor('SELECT count(*) FROM lugares') ? 'listo' : 'sin catálogo']); },
        '/sin-conexion/' => fn() => pagina('error', ['titulo' => 'Estás sin conexión', 'texto' => 'Puedes abrir los estados que guardaste y las páginas que ya visitaste.'], ['titulo' => 'Sin conexión', 'indexar' => false]),
        // Direcciones de la versión anterior.
        '/(?:atlas|mapa)/' => $a('/'), '/directorio/' => $a('/explorar/'), '/posadas/' => $a('/hospedajes/?tipo=posada'), '/(?:index|404)\.html' => $a('/'),
        '/admin/' => function () {
            $n = (int)($_GET['id'] ?? 0);
            ir(match ($_GET['v'] ?? '') { 'empresas' => '/negocios/', 'anunciar' => '/anunciar/', 'seguimiento', 'status' => '/seguimiento/', 'aportar' => '/contribuir/', 'empresa' => $n ? "/negocios/$n/" : '/negocios/', default => '/panel/' }, 302);
        },
    ];
}
function verInicio(): void {
    medir('visita', 'portada');
    pagina('inicio', [
        'fotos' => array_map('abrir', filas('SELECT * FROM lugares WHERE publicado=1 AND foto=1 AND categoria<>\'Hospedaje\' ORDER BY orden, nombre LIMIT 6')),
        'camas' => array_map('abrir', filas("SELECT * FROM lugares WHERE publicado=1 AND categoria='Hospedaje' ORDER BY foto DESC, orden, nombre LIMIT 3")),
        'numCamas' => (int)valor("SELECT count(*) FROM lugares WHERE publicado=1 AND categoria='Hospedaje'"),
        'dondeCamas' => q("SELECT DISTINCT estado FROM lugares WHERE categoria='Hospedaje' AND publicado=1")->fetchAll(PDO::FETCH_COLUMN),
        'creadores' => json_decode(file_get_contents(fuente('editorial-highlights.json')), true)['creators'],
        'todas' => proximasFiestas(), 'fiestas' => array_slice(proximasFiestas(), 0, 4), 'descansos' => array_values(array_filter(proximosDescansos(), fn($d) => $d['dias'] > 2 || $d['puente'])), 'noticias' => filas('SELECT * FROM noticias WHERE oculta=0 ORDER BY vence>=? DESC, fecha DESC LIMIT 6', [hoy()]),
        'total' => (int)valor('SELECT count(*) FROM lugares WHERE publicado=1'),
    ], ['titulo' => 'Venezuela en el Mapa', 'descripcion' => 'Guía de viaje de Venezuela: playas, montañas, pueblos, hospedajes y fiestas de cada estado, con sus fuentes.', 'ruta' => '/', 'clase' => 'inicio',
        'ld' => ['@type' => 'WebSite', 'name' => 'Venezuela en el Mapa', 'url' => sitio() . '/', 'inLanguage' => 'es', 'potentialAction' => ['@type' => 'SearchAction', 'target' => sitio() . '/explorar/?q={q}', 'query-input' => 'required name=q']]]);
}
function filtros(): array { return array_map(fn($k) => is_string($_GET[$k] ?? '') ? trim($_GET[$k] ?? '') : '', array_combine($k = ['q', 'ver', 'estado', 'foto', 'tipo'], $k)); }
function verExplorar(): void {
    $f = filtros(); $n = max(1, min(500, (int)($_GET['pagina'] ?? 1)));
    [$l, $t] = buscarLugares($f, 24, $n);
    pagina('explorar', ['lugares' => $l, 'total' => $t, 'f' => $f, 'n' => $n, 'paginas' => (int)ceil($t / 24)], ['titulo' => 'Explorar lugares de Venezuela', 'descripcion' => 'Busca playas, parques, museos, pueblos y hospedajes de Venezuela por estado y experiencia.', 'ruta' => '/explorar/' . ($n > 1 ? "?pagina=$n" : ''), 'indexar' => !array_filter($f)]);
}
function verLugar(string $id): void {
    if (isset(ALIAS[$id])) ir('/lugares/' . ALIAS[$id] . '/', 301);
    $l = lugar($id) ?? throw new NoEncontrado();
    medir('lugar', $id);
    $f = fotoDe($l);
    $cerca = array_map('abrir', filas('SELECT * FROM lugares WHERE publicado=1 AND estado=? AND id<>? ORDER BY (localidad<>"" AND localidad=?) DESC, categoria=? DESC, foto DESC, orden, nombre LIMIT 4', [$l['estado'], $id, $l['localidad'], $l['categoria']]));
    $tipo = ['Hospedaje' => 'LodgingBusiness', 'Naturaleza' => 'TouristAttraction', 'Cultura' => 'TouristAttraction', 'Localidades' => 'Place', 'Gastronomía' => 'TouristAttraction'][$l['categoria']] ?? 'Place';
    pagina('lugar', ['l' => $l, 'foto' => $f, 'cerca' => $cerca,
        'opiniones' => filas("SELECT nombre,mensaje,nota,creado FROM bandeja WHERE lugar_id=? AND tipo='opinion' AND estado='aprobado' ORDER BY id DESC LIMIT 20", [$id]),
        'habitaciones' => $l['categoria'] === 'Hospedaje' ? filas('SELECT * FROM habitaciones WHERE lugar_id=? AND activa=1 ORDER BY centavos', [$id]) : [],
        'negocio' => fila('SELECT id FROM anuncios WHERE lugar_id=? AND ' . SQL_VIGENTE . ' ORDER BY id DESC', [$id, hoy(), hoy()])],
        ['titulo' => $l['nombre'] . ', ' . estados()[$l['estado']], 'descripcion' => mb_strimwidth(resumen($l), 0, 158, '…'), 'ruta' => "/lugares/$id/", 'imagen' => $f ? urlFoto($f, 1200) : null,
            'ld' => ['@graph' => [
                ['@type' => $tipo, 'name' => $l['nombre'], 'description' => resumen($l), 'url' => sitio() . "/lugares/$id/", 'address' => array_filter(['@type' => 'PostalAddress', 'addressLocality' => $l['localidad'], 'addressRegion' => estados()[$l['estado']], 'addressCountry' => 'VE'])] + ($f ? ['image' => absoluta(urlFoto($f, 1200))] : []),
                migas([['Explorar', '/explorar/'], [estados()[$l['estado']], "/regiones/{$l['estado']}/"], [$l['nombre'], "/lugares/$id/"]])]]]);
}
function absoluta(string $r): string { return sitio() . substr($r, strlen(BASE)); }
function migas(array $m): array { return ['@type' => 'BreadcrumbList', 'itemListElement' => array_map(fn($x, $i) => ['@type' => 'ListItem', 'position' => $i + 1, 'name' => $x[0], 'item' => sitio() . $x[1]], $m, array_keys($m))]; }
function verEstados(): void {
    pagina('estados', ['n' => filas('SELECT estado, count(*) n, sum(foto) fotos FROM lugares WHERE publicado=1 GROUP BY estado')], ['titulo' => 'Los estados de Venezuela', 'descripcion' => 'Elige un estado y descubre sus lugares, hospedajes y fiestas.', 'ruta' => '/estados/']);
}
function verEstado(string $e): void {
    $n = estados()[$e] ?? throw new NoEncontrado();
    [$l] = buscarLugares(['estado' => $e], 200);
    medir('estado', $e);
    $grupos = [];
    foreach ($l as $x) $grupos[$x['categoria']][] = $x;
    uksort($grupos, fn($a, $b) => array_search($a, array_keys(CATEGORIAS)) <=> array_search($b, array_keys(CATEGORIAS)));
    pagina('estado', ['e' => $e, 'nombre' => $n, 'lugares' => $l, 'grupos' => $grupos, 'negocios' => negocios(['estado' => $e]), 'fiestas' => array_filter(proximasFiestas(), fn($f) => $f['estado'] === $e)],
        ['titulo' => "Qué ver en $n", 'descripcion' => cuenta(count($l), 'lugar', 'lugares') . " para conocer $n, Venezuela: naturaleza, cultura, pueblos y hospedajes.", 'ruta' => "/regiones/$e/", 'ld' => migas([['Estados', '/estados/'], [$n, "/regiones/$e/"]])]);
}
function verHospedajes(): void {
    $f = ['ver' => 'hospedaje'] + filtros();
    [$l, $t] = buscarLugares($f, 100);
    pagina('hospedajes', ['lugares' => $l, 'total' => $t, 'f' => $f, 'territorios' => q("SELECT DISTINCT estado FROM lugares WHERE categoria='Hospedaje' AND publicado=1")->fetchAll(PDO::FETCH_COLUMN)],
        ['titulo' => 'Hospedajes y posadas en Venezuela', 'descripcion' => 'Posadas, hoteles, fincas y estancias de Venezuela, por estado y tipo.', 'ruta' => '/hospedajes/', 'indexar' => !($f['q'] || $f['estado'] || $f['tipo'])]);
}
function verReservar(string $id): void {
    $b = habitacion((int)$id); $l = lugar($b['lugar_id']) ?? throw new NoEncontrado();
    if ($c = alEnviar(fn() => solicitarReserva((int)$id))) { $_SESSION['codigo'] = [$c, 'reserva']; ir('/seguimiento/'); }
    pagina('reservar', ['b' => $b, 'l' => $l], ['titulo' => 'Solicitar reserva', 'indexar' => false]);
}
function verNegocios(): void {
    $f = filtros() + ['sector' => is_string($_GET['sector'] ?? '') ? $_GET['sector'] ?? '' : ''];
    pagina('negocios', ['anuncios' => negocios($f), 'f' => $f], ['titulo' => 'Negocios y servicios en Venezuela', 'descripcion' => 'Posadas, restaurantes, guías y comercios que reciben a quienes viajan por Venezuela.', 'ruta' => '/negocios/', 'indexar' => !array_filter($f)]);
}
function verNegocio(string $id): void {
    $a = anuncioVigente((int)$id);
    medir('anuncio', $id);
    pagina('negocio', ['a' => $a], ['titulo' => $a['negocio'] . ', ' . $a['localidad'], 'descripcion' => mb_strimwidth($a['descripcion'], 0, 158, '…'), 'ruta' => "/negocios/$id/", 'imagen' => $a['foto'] ? u("/imagen/{$a['foto']}.webp") : null,
        'ld' => ['@type' => $a['sector'] === 'Hospedaje' ? 'LodgingBusiness' : 'LocalBusiness', 'name' => $a['negocio'], 'description' => $a['descripcion'], 'url' => sitio() . "/negocios/$id/", 'address' => ['@type' => 'PostalAddress', 'addressLocality' => $a['localidad'], 'addressRegion' => estados()[$a['territorio']], 'addressCountry' => 'VE']]]);
}
function salir(string $id, string $canal): void {
    $a = anuncioVigente((int)$id);
    if (!$a[$canal]) throw new NoEncontrado();
    medir("anuncio_$canal", $id);
    header('X-Robots-Tag: noindex');
    ir($canal === 'web' ? $a['web'] : 'https://wa.me/' . $a['whatsapp'] . '?text=' . rawurlencode("Hola, vi {$a['negocio']} en Venezuela en el Mapa y quisiera más información."), 302);
}
function verAnunciar(): void {
    $l = is_string($_GET['lugar'] ?? null) ? lugar($_GET['lugar']) : null;
    if ($c = alEnviar('solicitarAnuncio')) { $_SESSION['codigo'] = [$c, 'anuncio']; ir('/seguimiento/'); }
    pagina('anunciar', ['l' => $l], ['titulo' => $l ? 'Reclama la ficha de ' . $l['nombre'] : 'Publica tu negocio', 'ruta' => '/anunciar/', 'indexar' => !$l]);
}
function verSeguimiento(): void {
    sesion();
    $nuevo = $_SESSION['codigo'] ?? null;
    unset($_SESSION['codigo']);
    $r = null; $hecho = null;
    if (esPost()) {
        $r = alEnviar(function () { limitar('seguir', 20); return porCodigo((string)($_POST['codigo'] ?? '')) ?? throw new Aviso('No encontramos ese código. Revisa que tenga los 24 caracteres.'); });
        if ($r && $r[0] === 'anuncio' && isset($_POST['informar'])) {
            alEnviar(fn() => informarPago($r[1]));
            if (!isset($GLOBALS['falla'])) $hecho = 'Recibimos tu comprobante. Lo revisaremos contra el movimiento del banco.';
            $r = porCodigo((string)$_POST['codigo']);
        }
    }
    pagina('seguimiento', compact('nuevo', 'r', 'hecho'), ['titulo' => 'Consulta tu solicitud', 'indexar' => false]);
}
function verContribuir(): void {
    $l = is_string($_REQUEST['lugar'] ?? null) ? lugar($_REQUEST['lugar']) : null;
    $tipo = in_array($_REQUEST['tipo'] ?? '', ['opinion', 'correccion', 'lugar', 'consulta'], true) ? $_REQUEST['tipo'] : ($l ? 'correccion' : 'lugar');
    if (!$l && $tipo !== 'lugar') $tipo = 'lugar';
    $listo = alEnviar(function () use ($l, $tipo) {
        limitar('contribuir', 6);
        if (!empty($_POST['pagina_web'])) return true; // trampa para robots
        $d = ['tipo' => $tipo, 'lugar_id' => $l['id'] ?? null, 'nombre' => texto('nombre', 2, 80, 'Tu nombre'), 'contacto' => texto('contacto', 0, 120, 'Contacto') ?: null, 'mensaje' => texto('mensaje', 15, 1500, 'Mensaje'), 'creado' => ahora()];
        if ($tipo === 'opinion') { $n = (int)($_POST['nota'] ?? 0); if ($n < 1 || $n > 5) throw new Aviso('Elige una valoración de 1 a 5.'); $d['nota'] = $n; }
        if ($tipo === 'consulta' && !$d['contacto']) throw new Aviso('Deja un teléfono o correo para poder responderte.');
        if (empty($_POST['acepto'])) throw new Aviso('Necesitamos tu autorización para revisar el mensaje.');
        if (valor('SELECT 1 FROM bandeja WHERE mensaje=? AND coalesce(lugar_id,"")=?', [$d['mensaje'], $d['lugar_id'] ?? ''])) return true;
        insertar('bandeja', $d);
        return true;
    });
    pagina('contribuir', compact('l', 'tipo', 'listo'), ['titulo' => 'Ayuda a mejorar la guía', 'ruta' => '/contribuir/', 'indexar' => !$l]);
}
/** Índice compacto para el mapa y la búsqueda instantánea. */
function verDatos(): void {
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: public, max-age=300');
    echo aJson(array_map(function ($l) {
        $c = lista($l['cuerpo']); $f = fotoDe($c);
        preg_match('/\|(.*)\|$/', $l['busqueda'], $m);
        return array_filter(['i' => $l['id'], 'n' => $l['nombre'], 'c' => CATEGORIAS[$l['categoria']][0], 'e' => $l['estado'], 'l' => $l['localidad'], 'd' => mb_strimwidth(frase($c), 0, 205, '…'), 'x' => $m[1] ?? '']
            + ($f ? ['f' => urlFoto($f, 480), 't' => $f['alt'], 'a' => $f['autor'], 'o' => $f['origen'], 'k' => $f['licencia'], 'u' => $f['licencia_url']] : []));
    }, filas('SELECT * FROM lugares WHERE publicado=1 ORDER BY orden, foto DESC, nombre')));
}
function verContorno(string $e): void {
    if (!isset(estados()[$e])) throw new NoEncontrado();
    header('Content-Type: image/svg+xml');
    header('Cache-Control: public, max-age=2592000');
    echo contorno($e);
}
/** Solo sirve imágenes que alguna ficha o anuncio visible está usando. */
function verImagen(string $k): void {
    $ok = valor('SELECT 1 FROM anuncios WHERE foto=? AND ' . SQL_VIGENTE, [$k, hoy(), hoy()]) || valor('SELECT 1 FROM lugares WHERE publicado=1 AND instr(cuerpo,?)', ["img:$k"]);
    if (!$ok) { sesion(); if (!usuario()) throw new NoEncontrado(); }
    enviarImagen($k, $ok);
}
function enviarImagen(string $k, bool $publica): void {
    $d = valor('SELECT datos FROM imagenes WHERE clave=?', [$k]) ?: throw new NoEncontrado();
    header('Content-Type: image/webp');
    header('Cache-Control: ' . ($publica ? 'public, max-age=3600' : 'private, no-store'));
    echo $d;
}
/** Retratos autorizados de creadores: data/retratos/{id}.jpg. No están en el repositorio; sin archivo se ven las iniciales. */
function rutaRetrato(string $id): string { return DATOS . "/retratos/$id.jpg"; }
function retrato(array $c): string {
    return is_file(rutaRetrato($c['id'])) ? '<img src="' . h(u("/retrato/{$c['id']}.jpg")) . '" alt="" width="112" height="112" loading="lazy">' : '<b aria-hidden="true">' . h($c['initials']) . '</b>';
}
function verRetrato(string $id): void {
    if (!is_file($f = rutaRetrato($id))) throw new NoEncontrado();
    header('Content-Type: image/jpeg');
    header('Cache-Control: public, max-age=86400');
    readfile($f);
}
function verIcs(): void {
    header('Content-Type: text/calendar; charset=utf-8');
    $e = fn($s) => str_replace([',', ';'], ['\,', '\;'], $s);
    $r = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Venezuela en el Mapa//ES', 'X-WR-CALNAME:Feriados y fiestas de Venezuela'];
    for ($a = (int)date('Y'); $a <= date('Y') + 2; $a++) foreach (feriados($a) as $d => $n)
        array_push($r, 'BEGIN:VEVENT', 'UID:feriado-' . str_replace('-', '', $d) . '@venezuela-en-el-mapa', 'DTSTAMP:' . gmdate('Ymd') . 'T000000Z', 'DTSTART;VALUE=DATE:' . str_replace('-', '', $d), 'DTEND;VALUE=DATE:' . date('Ymd', strtotime("$d +1 day")), 'SUMMARY:' . $e("Feriado: $n"), 'END:VEVENT');
    for ($a = (int)date('Y'); $a <= date('Y') + 2; $a++) foreach (FIESTAS as $f) {
        [$i, $fin] = fechasFiesta($f[0], $a);
        array_push($r, 'BEGIN:VEVENT', "UID:{$f[0]}-$a@venezuela-en-el-mapa", 'DTSTAMP:' . gmdate('Ymd') . 'T000000Z', 'DTSTART;VALUE=DATE:' . str_replace('-', '', $i), 'DTEND;VALUE=DATE:' . date('Ymd', strtotime("$fin +1 day")), 'SUMMARY:' . $e($f[1]), 'LOCATION:' . $e("{$f[2]}, " . estados()[$f[3]]), "URL:{$f[6]}", 'END:VEVENT');
    }
    echo implode("\r\n", [...$r, 'END:VCALENDAR', '']);
}
function indexable(): bool { return ajuste('indexar') === '1'; }
function verRobots(): void {
    header('Content-Type: text/plain');
    echo indexable() ? "User-agent: *\nDisallow: " . BASE . "/panel/\nDisallow: " . BASE . "/ir/\nSitemap: " . sitio() . "/sitemap.xml\n" : "User-agent: *\nDisallow: /\n";
}
function verSitemap(): void {
    header('Content-Type: application/xml; charset=utf-8');
    $r = ['/', '/explorar/', '/estados/', '/hospedajes/', '/negocios/', '/calendario/', '/creadores/', '/noticias/', '/anunciantes/', '/contribuir/', '/politica-editorial/', '/privacidad/'];
    foreach (array_keys(estados()) as $e) $r[] = "/regiones/$e/";
    foreach (q('SELECT id FROM lugares WHERE publicado=1 ORDER BY id') as $l) $r[] = "/lugares/{$l['id']}/";
    foreach (q('SELECT id FROM anuncios WHERE ' . SQL_VIGENTE, [hoy(), hoy()]) as $a) $r[] = "/negocios/{$a['id']}/";
    echo '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', implode('', array_map(fn($x) => '<url><loc>' . h(sitio() . $x) . '</loc></url>', $r)), '</urlset>';
}
function verManifiesto(): void {
    header('Content-Type: application/manifest+json');
    echo aJson(['name' => 'Venezuela en el Mapa', 'short_name' => 'Venezuela', 'lang' => 'es', 'start_url' => u('/'), 'scope' => u('/'), 'display' => 'standalone', 'background_color' => '#fff8f1', 'theme_color' => '#fff8f1',
        'icons' => [['src' => u('/assets/icono.svg'), 'sizes' => 'any', 'type' => 'image/svg+xml'], ['src' => u('/assets/icono-512.png'), 'sizes' => '512x512', 'type' => 'image/png', 'purpose' => 'any maskable']]]);
}
