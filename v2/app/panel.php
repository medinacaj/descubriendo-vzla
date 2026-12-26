<?php
declare(strict_types=1);
/** Panel privado. Cada ruta comprueba la sesión, el perfil y el formulario antes de actuar. */
function atenderPanel(string $r): void {
    header('X-Robots-Tag: noindex, nofollow');
    sesion();
    if (!valor("SELECT 1 FROM usuarios WHERE rol='admin'")) { $r === '/panel/activar/' ? panelActivar() : ir('/panel/activar/'); return; }
    if ($r === '/panel/entrar/') { panelEntrar(); return; }
    $u = exigir();
    if (ajuste('mantenimiento') !== hoy()) mantenimiento();
    if (esPost()) validarEnvio();
    $rutas = [
        '/panel/' => ['panelInicio', []],
        '/panel/salir/' => ['panelSalir', []],
        '/panel/lugares/' => ['panelLugares', ['admin', 'editor']],
        '/panel/lugares/nuevo/' => ['panelNuevoLugar', ['admin', 'editor']],
        '/panel/lugares/([a-z0-9-]+)/' => ['panelLugar', []],
        '/panel/mensajes/' => ['panelMensajes', []],
        '/panel/anuncios/' => ['panelAnuncios', ['admin']],
        '/panel/anuncios\.csv' => ['panelCsv', ['admin']],
        '/panel/anuncios/(\d+)/' => ['panelAnuncio', ['admin']],
        '/panel/comprobante/(\d+)/' => ['panelComprobante', ['admin']],
        '/panel/tarifas/' => ['panelTarifas', ['admin']],
        '/panel/reservas/' => ['panelReservas', ['admin', 'gestor']],
        '/panel/reservas/(\d+)/' => ['panelReserva', ['admin', 'gestor']],
        '/panel/noticias/' => ['panelNoticias', ['admin', 'editor']],
        '/panel/equipo/' => ['panelEquipo', ['admin']],
        '/panel/ajustes/' => ['panelAjustes', ['admin']],
    ];
    foreach ($rutas as $p => [$f, $roles]) if (preg_match("~^$p$~", $r, $m)) {
        if ($roles && !in_array($u['rol'], $roles, true)) throw new SinPermiso();
        $f(...array_slice($m, 1));
        return;
    }
    throw new NoEncontrado();
}
/** Ejecuta una acción del panel, muestra el resultado y vuelve a la misma página. */
function accion(callable $f, string $listo, string $volver): void {
    if (!esPost()) return;
    try { $r = $f(); avisar(is_string($r) ? $r : $listo); } catch (Aviso $e) { $GLOBALS['falla'] = $e->getMessage(); http_response_code(422); return; }
    ir($volver);
}
function vistaPanel(string $v, array $d, string $titulo): void { pagina("panel/$v", $d + ['u' => usuario()], ['titulo' => $titulo]); }

/* Acceso */
function panelActivar(): void {
    $archivo = DATOS . '/CODIGO-DE-ACTIVACION.txt';
    if (!is_file($archivo)) { file_put_contents($archivo, nuevoCodigo() . "\n"); chmod($archivo, 0600); }
    if (alEnviar(function () use ($archivo) {
        limitar('activar', 8);
        if (!hash_equals(huella(file_get_contents($archivo)), huella((string)($_POST['codigo'] ?? '')))) throw new Aviso('El código no coincide con el archivo CODIGO-DE-ACTIVACION.txt.');
        $id = crearUsuario('admin');
        ajuste('sitio', sitio());
        unlink($archivo);
        session_regenerate_id(true);
        $_SESSION['uid'] = $id;
        return true;
    })) ir('/panel/');
    pagina('panel/entrar', ['activar' => true], ['titulo' => 'Activar el panel']);
}
function crearUsuario(string $rol, ?string $lugar = null): int {
    $correo = mb_strtolower(texto('correo', 5, 120, 'Correo'));
    if (!filter_var($correo, FILTER_VALIDATE_EMAIL)) throw new Aviso('Revisa el correo.');
    if (valor('SELECT 1 FROM usuarios WHERE correo=?', [$correo])) throw new Aviso('Ya existe una cuenta con ese correo.');
    return insertar('usuarios', ['correo' => $correo, 'nombre' => texto('nombre', 2, 80, 'Nombre'), 'hash' => password_hash(claveNueva(), PASSWORD_DEFAULT), 'rol' => $rol, 'lugar_id' => $lugar]);
}
function claveNueva(): string {
    $c = (string)($_POST['clave'] ?? '');
    if (mb_strlen($c) < 12 || strlen($c) > 72) throw new Aviso('La contraseña debe tener entre 12 y 72 caracteres.');
    return $c;
}
function panelEntrar(): void {
    if (usuario()) ir('/panel/');
    if (alEnviar(function () {
        limitar('entrar', 8);
        $x = fila('SELECT id,hash FROM usuarios WHERE correo=? AND activo=1', [mb_strtolower(trim((string)($_POST['correo'] ?? '')))]);
        // Se compara siempre con una huella para que el tiempo de respuesta no revele qué correos existen.
        $ok = password_verify((string)($_POST['clave'] ?? ''), $x['hash'] ?? '$2y$12$usesomesillystringfore7hnbRJHxXVLeakoG8K30oukPsA.ztMG');
        if (!$x || !$ok) throw new Aviso('El correo o la contraseña no coinciden.');
        session_regenerate_id(true);
        $_SESSION['uid'] = $x['id'];
        $_SESSION['ficha'] = bin2hex(random_bytes(16));
        return true;
    })) ir('/panel/');
    pagina('panel/entrar', ['activar' => false], ['titulo' => 'Entrar al panel']);
}
function panelSalir(): void { if (!esPost()) throw new NoEncontrado(); $_SESSION = []; session_destroy(); ir('/'); }

/* Inicio: primero lo que espera una decisión */
function panelInicio(): void {
    $u = usuario(); $t = [];
    $mio = $u['rol'] === 'gestor' ? [$u['lugar_id']] : null;
    $anadir = function (int $n, string $uno, string $varios, string $ruta, bool $urge = false) use (&$t) { if ($n) $t[] = compact('n', 'ruta', 'urge') + ['texto' => $n === 1 ? $uno : $varios]; };
    if ($u['rol'] === 'admin') {
        $c = pares('SELECT estado, count(*) FROM anuncios GROUP BY estado');
        $anadir((int)($c['en_revision'] ?? 0), 'pago por comprobar en el banco', 'pagos por comprobar en el banco', '/panel/anuncios/?estado=en_revision', true);
        $anadir((int)($c['nuevo'] ?? 0), 'solicitud de anuncio nueva', 'solicitudes de anuncio nuevas', '/panel/anuncios/?estado=nuevo', true);
        $anadir((int)valor("SELECT count(*) FROM anuncios WHERE estado IN('pagado','sin_cobro') AND desde IS NULL"), 'anuncio listo para publicar', 'anuncios listos para publicar', '/panel/anuncios/?estado=listos', true);
        $anadir((int)valor("SELECT count(*) FROM anuncios a WHERE activo=1 AND plan<>'gratis' AND hasta BETWEEN ? AND ? AND NOT EXISTS(SELECT 1 FROM anuncios n WHERE n.renueva_a=a.id AND n.estado<>'rechazado')", [hoy(), date('Y-m-d', strtotime('+10 days'))]), 'anuncio por renovar en 10 días', 'anuncios por renovar en 10 días', '/panel/anuncios/?estado=renovar', true);
        $anadir((int)valor("SELECT count(*) FROM revisiones r WHERE modo='borrador' AND rev=(SELECT max(rev) FROM revisiones WHERE lugar_id=r.lugar_id)"), 'borrador por publicar', 'borradores por publicar', '/panel/lugares/?falta=borrador');
    }
    if ($u['rol'] !== 'editor') $anadir((int)valor("SELECT count(*) FROM reservas r JOIN habitaciones b ON b.id=r.habitacion_id WHERE r.estado='pendiente' AND r.creado>?" . ($mio ? ' AND b.lugar_id=?' : ''), [date('Y-m-d H:i:s', strtotime('-24 hours')), ...($mio ?? [])]), 'reserva por responder', 'reservas por responder', '/panel/reservas/', true);
    $anadir((int)valor("SELECT count(*) FROM bandeja WHERE estado='nuevo'" . ($mio ? " AND tipo='consulta' AND lugar_id=?" : ''), $mio ?? []), 'mensaje nuevo', 'mensajes nuevos', '/panel/mensajes/');
    $calidad = [];
    if ($u['rol'] !== 'gestor') foreach (q('SELECT cuerpo FROM lugares WHERE publicado=1') as $l) foreach (faltantes(lista($l['cuerpo'])) as $k => $n) $calidad[$k] = [$n, ($calidad[$k][1] ?? 0) + 1];
    $mes = preg_match('/^20\d\d-(0[1-9]|1[0-2])$/', $_GET['mes'] ?? '') ? $_GET['mes'] : date('Y-m');
    vistaPanel('inicio', ['tareas' => $t, 'calidad' => $calidad, 'mes' => $mes, 'r' => $u['rol'] === 'admin' ? resumenComercial($mes) : null,
        'vistos' => $u['rol'] === 'gestor' ? [] : filas("SELECT l.id,l.nombre,l.foto,sum(m.n) n FROM metricas m JOIN lugares l ON l.id=m.clave WHERE m.tipo='lugar' AND m.dia LIKE ? GROUP BY l.id ORDER BY n DESC LIMIT 8", ["$mes%"])], 'Inicio');
}

/* Lugares */
function panelLugares(): void {
    $f = filtros(); $falta = $_GET['falta'] ?? '';
    [$w, $p] = [['1'], []];
    foreach (preg_split('/\s+/', normal($f['q']), 6, PREG_SPLIT_NO_EMPTY) as $x) { $w[] = 'busqueda LIKE ?'; $p[] = "%$x%"; }
    if (isset(estados()[$f['estado']])) { $w[] = 'estado=?'; $p[] = $f['estado']; }
    $borr = pares("SELECT lugar_id, max(rev) FROM revisiones r WHERE modo='borrador' AND rev=(SELECT max(rev) FROM revisiones WHERE lugar_id=r.lugar_id) GROUP BY lugar_id");
    $visitas = pares("SELECT clave, sum(n) FROM metricas WHERE tipo='lugar' AND dia>=? GROUP BY clave", [date('Y-m-d', strtotime('-90 days'))]);
    $l = [];
    foreach (filas('SELECT * FROM lugares WHERE ' . implode(' AND ', $w) . ' ORDER BY nombre', $p) as $x) {
        $c = abrir($x); $c['faltan'] = faltantes($c); $c['borrador'] = isset($borr[$x['id']]); $c['visitas'] = (int)($visitas[$x['id']] ?? 0);
        if ($falta === 'borrador' ? $c['borrador'] : ($falta === '' || isset($c['faltan'][$falta]))) $l[] = $c;
    }
    foreach (array_diff_key($borr, array_flip(q('SELECT id FROM lugares')->fetchAll(PDO::FETCH_COLUMN))) as $id => $rev) // fichas nuevas que solo existen como borrador
        if ($falta === 'borrador') { $c = lista(valor('SELECT cuerpo FROM revisiones WHERE lugar_id=? AND rev=?', [$id, $rev])); $l[] = $c + ['id' => $id, 'publicado' => 0, 'faltan' => faltantes($c), 'borrador' => true, 'visitas' => 0]; }
    if ($falta && $falta !== 'borrador') usort($l, fn($a, $b) => $b['visitas'] <=> $a['visitas']); // primero lo que más gente ve
    vistaPanel('lugares', compact('l', 'f', 'falta'), 'Lugares');
}
function panelNuevoLugar(): void {
    accion(function () use (&$id) {
        $n = texto('nombre', 3, 120, 'Nombre'); $id = slug($n);
        if (!$id || $id === 'nuevo' || valor('SELECT 1 FROM lugares WHERE id=? UNION SELECT 1 FROM revisiones WHERE lugar_id=?', [$id, $id])) throw new Aviso('Ya existe una ficha con ese nombre. Añade la localidad para distinguirla.');
        guardarRevision($id, ['nombre' => $n, 'categoria' => opcion('categoria', array_keys(CATEGORIAS), 'Categoría'), 'estado' => opcion('estado', array_keys(estados()), 'Estado'), 'localidad' => '', 'descripcion' => '', 'revisado' => hoy(), 'verificacion' => '', 'primaria' => '', 'primaria_ok' => false, 'fuentes' => [], 'fotos' => [], 'unesco' => null], 'borrador', 0, usuario());
        ir("/panel/lugares/$id/");
    }, '', '/panel/lugares/');
    vistaPanel('nuevo', [], 'Nueva ficha');
}
function panelLugar(string $id): void {
    $u = usuario();
    if ($u['rol'] === 'gestor' && $u['lugar_id'] !== $id) throw new SinPermiso();
    $pub = lugar($id, true);
    $ult = fila('SELECT * FROM revisiones WHERE lugar_id=? ORDER BY rev DESC LIMIT 1', [$id]);
    if (!$pub && !$ult) throw new NoEncontrado();
    $c = $ult ? lista($ult['cuerpo']) : array_diff_key($pub, array_flip(['id', 'rev', 'publicado']));
    if (isset($_GET['rev']) && ($v = fila('SELECT cuerpo FROM revisiones WHERE lugar_id=? AND rev=?', [$id, (int)$_GET['rev']]))) $c = lista($v['cuerpo']);
    accion(function () use ($id, $c, $u) {
        $n = ['nombre' => texto('nombre', 3, 120, 'Nombre'), 'categoria' => opcion('categoria', array_keys(CATEGORIAS), 'Categoría'), 'estado' => opcion('estado', array_keys(estados()), 'Estado'),
            'localidad' => texto('localidad', 0, 80, 'Localidad'), 'descripcion' => texto('descripcion', 0, 3000, 'Descripción'), 'verificacion' => texto('verificacion', 0, 800, 'Qué se comprobó'), 'revisado' => diaValido('revisado', 'Fecha de revisión')] + $c;
        if ($n['revisado'] > hoy()) throw new Aviso('La fecha de revisión no puede estar en el futuro.');
        $n['fuentes'] = [];
        foreach (preg_split('/\R/', texto('fuentes', 0, 4000, 'Fuentes'), -1, PREG_SPLIT_NO_EMPTY) as $ln) {
            [$url, $nom] = array_map('trim', explode(' ', trim($ln), 2) + [1 => '']);
            if (!filter_var($url, FILTER_VALIDATE_URL) || !str_starts_with($url, 'https://')) throw new Aviso("Esta fuente no es un enlace https válido: $url");
            $n['fuentes'][] = ['url' => $url, 'nombre' => $nom ?: parse_url($url, PHP_URL_HOST)];
        }
        $n['primaria'] = $n['fuentes'][0]['url'] ?? ''; $n['primaria_ok'] = isset($_POST['primaria_ok']) && $n['primaria'];
        $n['tipos'] = $n['categoria'] === 'Hospedaje' ? array_values(array_intersect(array_keys(TIPOS_HOSPEDAJE), (array)($_POST['tipos'] ?? []))) : [];
        $quitar = (array)($_POST['quitar'] ?? []);
        $n['fotos'] = array_values(array_filter($c['fotos'], fn($f) => !in_array($f['src'], $quitar, true)));
        if (($_FILES['foto']['error'] ?? 4) !== UPLOAD_ERR_NO_FILE) {
            $f = ['tipo' => 'foto', 'alt' => texto('alt', 12, 200, 'Descripción de la foto'), 'autor' => texto('autor', 2, 120, 'Autor'), 'licencia' => opcion('licencia', LICENCIAS, 'Licencia'), 'origen' => enlaceHttps('origen', 'Enlace de origen') ?? '', 'licencia_url' => '', 'cambios' => 'Convertida a WebP y redimensionada.'];
            if (preg_match('/^CC (BY(?:-SA)?) (\d\.0)$/', $f['licencia'], $m)) $f['licencia_url'] = 'https://creativecommons.org/licenses/' . strtolower($m[1]) . "/$m[2]/";
            if (!$f['origen'] && $f['licencia'] !== 'Autorización del titular') throw new Aviso('Añade el enlace donde se comprueba la licencia de la foto.');
            array_unshift($n['fotos'], $f + ['src' => 'img:' . guardarImagen('foto', $id)]);
        }
        $modo = opcion('modo', ['borrador', 'publicada', 'retirada'], 'Acción');
        guardarRevision($id, $n, $modo, (int)($_POST['vista'] ?? -1), $u);
        return ['borrador' => 'Borrador guardado. El público sigue viendo la versión anterior.', 'publicada' => 'La ficha está publicada.', 'retirada' => 'La ficha ya no es visible.'][$modo];
    }, '', "/panel/lugares/$id/");
    vistaPanel('lugar', ['id' => $id, 'c' => $c, 'pub' => $pub, 'ult' => $ult, 'historia' => filas('SELECT rev,modo,autor,creado FROM revisiones WHERE lugar_id=? ORDER BY rev DESC LIMIT 30', [$id])], $c['nombre']);
}

/* Mensajes */
function panelMensajes(): void {
    $u = usuario(); $w = $u['rol'] === 'gestor' ? " AND tipo='consulta' AND lugar_id=" . db()->quote((string)$u['lugar_id']) : '';
    accion(function () use ($w, $u) {
        $m = fila("SELECT * FROM bandeja WHERE id=?$w", [(int)($_POST['id'] ?? 0)]) ?? throw new NoEncontrado();
        $a = opcion('accion', ['aprobar', 'resolver', 'borrar'], 'Acción');
        if ($a === 'aprobar') {
            if ($m['tipo'] !== 'opinion' || $u['rol'] !== 'admin') throw new SinPermiso();
            q("UPDATE bandeja SET estado='aprobado' WHERE id=?", [$m['id']]); return 'La opinión ya es pública.';
        }
        if ($a === 'borrar') { if ($u['rol'] !== 'admin') throw new SinPermiso(); q('DELETE FROM bandeja WHERE id=?', [$m['id']]); return 'Mensaje borrado.'; }
        q("UPDATE bandeja SET estado='resuelto' WHERE id=?", [$m['id']]);
    }, 'Marcado como resuelto.', '/panel/mensajes/');
    vistaPanel('mensajes', ['l' => filas("SELECT b.*, l.nombre lugar FROM bandeja b LEFT JOIN lugares l ON l.id=b.lugar_id WHERE 1" . str_replace('lugar_id', 'b.lugar_id', $w) . " ORDER BY b.estado='nuevo' DESC, b.id DESC LIMIT 200")], 'Mensajes');
}

/* Anuncios */
function panelAnuncios(): void {
    $e = $_GET['estado'] ?? ''; [$w, $p] = ['1', []];
    if (isset(ESTADOS_ANUNCIO[$e])) { $w = 'estado=?'; $p = [$e]; }
    elseif ($e === 'activos') { $w = SQL_VIGENTE; $p = [hoy(), hoy()]; }
    elseif ($e === 'listos') $w = "estado IN('pagado','sin_cobro') AND desde IS NULL";
    elseif ($e === 'renovar') { $w = "activo=1 AND plan<>'gratis' AND hasta BETWEEN ? AND ?"; $p = [hoy(), date('Y-m-d', strtotime('+10 days'))]; }
    vistaPanel('anuncios', ['l' => filas("SELECT * FROM anuncios WHERE $w ORDER BY id DESC LIMIT 300", $p), 'e' => $e], 'Anuncios');
}
function panelAnuncio(string $id): void {
    $id = (int)$id; anuncio($id);
    accion(fn() => accionAnuncio($id, (string)($_POST['accion'] ?? '')), 'Cambio guardado.', "/panel/anuncios/$id/");
    $codigo = $_SESSION['codigo_renovacion'] ?? null;
    vistaPanel('anuncio', ['a' => anuncio($id), 'historia' => filas('SELECT * FROM historial WHERE objeto=? ORDER BY id DESC', ["anuncio:$id"]), 'renovacion' => fila('SELECT id FROM anuncios WHERE renueva_a=? ORDER BY id DESC', [$id]), 'codigo' => $codigo && $codigo[0] === $id ? $codigo[1] : null,
        'cifras' => pares("SELECT tipo, sum(n) FROM metricas WHERE clave=? AND tipo LIKE 'anuncio%' GROUP BY tipo", [(string)$id])], anuncio($id)['negocio']);
}
function panelComprobante(string $id): void { enviarImagen(anuncio((int)$id)['comprobante'] ?? throw new NoEncontrado(), false); }
function panelCsv(): void {
    header('Content-Type: text/csv; charset=utf-8');
    header('Content-Disposition: attachment; filename="anuncios-' . hoy() . '.csv"');
    $o = fopen('php://output', 'w'); fwrite($o, "\u{FEFF}");
    fputcsv($o, ['Id', 'Negocio', 'Modalidad', 'Espacio', 'Estado', 'Importe', 'Moneda', 'Pagado', 'Desde', 'Hasta', 'Visitas', 'WhatsApp', 'Web'], ';', '"', '');
    $m = []; foreach (q("SELECT tipo,clave,sum(n) n FROM metricas WHERE tipo LIKE 'anuncio%' GROUP BY tipo,clave") as $x) $m[$x['clave']][$x['tipo']] = $x['n'];
    foreach (q('SELECT * FROM anuncios ORDER BY id') as $a) {
        $c = $m[$a['id']] ?? [];
        // Un apóstrofo evita que la hoja de cálculo interprete el nombre como fórmula.
        fputcsv($o, [$a['id'], preg_replace('/^(?=[=+\-@\t])/', "'", $a['negocio']), PLANES[$a['plan']], espacios()[$a['espacio']] ?? $a['espacio'], ESTADOS_ANUNCIO[$a['estado']], $a['centavos'] === null ? '' : number_format($a['centavos'] / 100, 2, ',', ''), $a['moneda'], $a['pagado_el'], $a['desde'], $a['hasta'], $c['anuncio'] ?? 0, $c['anuncio_whatsapp'] ?? 0, $c['anuncio_web'] ?? 0], ';', '"', '');
    }
}
function panelTarifas(): void {
    accion(function () {
        $p = opcion('plan', ['destacado', 'premium', 'patrocinador'], 'Modalidad');
        if (isset($_POST['quitar'])) { q('DELETE FROM tarifas WHERE plan=?', [$p]); return 'Tarifa retirada. Los acuerdos ya aprobados conservan su importe.'; }
        $m = strtoupper(texto('moneda', 3, 3, 'Moneda')); $d = (int)($_POST['dias'] ?? 0); $c = centavos((string)($_POST['importe'] ?? ''));
        if (!preg_match('/^[A-Z]{3}$/', $m)) throw new Aviso('La moneda lleva tres letras, por ejemplo USD o VES.');
        if ($d < 1 || $d > 365) throw new Aviso('La duración va de 1 a 365 días.');
        if ($c < 1) throw new Aviso('El importe debe ser mayor que cero.');
        q('REPLACE INTO tarifas VALUES(?,?,?,?,?)', [$p, $c, $m, $d, texto('instrucciones', 10, 1000, 'Datos para transferir')]);
        anotar("tarifa:$p", 'Cambió la tarifa a ' . dinero($c, $m));
    }, 'Tarifa guardada.', '/panel/tarifas/');
    vistaPanel('tarifas', ['t' => q('SELECT plan,* FROM tarifas')->fetchAll(PDO::FETCH_UNIQUE)], 'Tarifas');
}

/* Reservas */
function panelReservas(): void {
    $u = usuario();
    $mio = $u['rol'] === 'gestor' ? ' AND b.lugar_id=' . db()->quote((string)$u['lugar_id']) : '';
    accion(function () use ($u) {
        $l = $u['rol'] === 'gestor' ? $u['lugar_id'] : (string)($_POST['lugar'] ?? '');
        if (isset($_POST['alternar'])) {
            $n = q('UPDATE habitaciones SET activa=1-activa WHERE id=?' . ($u['rol'] === 'gestor' ? ' AND lugar_id=?' : ''), $u['rol'] === 'gestor' ? [(int)$_POST['alternar'], $l] : [(int)$_POST['alternar']])->rowCount();
            if (!$n) throw new NoEncontrado();
            return 'Habitación actualizada.';
        }
        if ((lugar($l)['categoria'] ?? '') !== 'Hospedaje') throw new Aviso('Elige un hospedaje publicado.');
        $c = (int)($_POST['capacidad'] ?? 0); $n = texto('nombre', 2, 80, 'Nombre de la habitación'); $i = centavos((string)($_POST['importe'] ?? ''));
        if ($c < 1 || $c > 30) throw new Aviso('La capacidad va de 1 a 30 personas.');
        if ($i < 1) throw new Aviso('La tarifa debe ser mayor que cero.');
        if (valor('SELECT 1 FROM habitaciones WHERE lugar_id=? AND nombre=?', [$l, $n])) throw new Aviso('Ya existe una habitación con ese nombre.');
        insertar('habitaciones', ['lugar_id' => $l, 'nombre' => $n, 'capacidad' => $c, 'centavos' => $i]);
    }, 'Habitación añadida.', '/panel/reservas/');
    vistaPanel('reservas', ['reservas' => filas("SELECT r.*, b.nombre habitacion, l.nombre lugar FROM reservas r JOIN habitaciones b ON b.id=r.habitacion_id JOIN lugares l ON l.id=b.lugar_id WHERE 1$mio ORDER BY r.estado='pendiente' DESC, r.entrada DESC LIMIT 200"),
        'habitaciones' => filas("SELECT b.*, l.nombre lugar FROM habitaciones b JOIN lugares l ON l.id=b.lugar_id WHERE 1$mio ORDER BY l.nombre,b.nombre"), 'hoteles' => pares("SELECT id,nombre FROM lugares WHERE categoria='Hospedaje' AND publicado=1 ORDER BY nombre")], 'Reservas');
}
function panelReserva(string $id): void {
    $u = usuario(); $r = reservaDe((int)$id, $u);
    accion(fn() => accionReserva((int)$id, (string)($_POST['accion'] ?? ''), $u), 'Cambio guardado.', "/panel/reservas/$id/");
    vistaPanel('reserva', ['r' => $r, 'l' => lugar($r['lugar_id'], true), 'mov' => filas('SELECT * FROM movimientos WHERE reserva_id=? ORDER BY id', [$id]), 'historia' => filas('SELECT * FROM historial WHERE objeto=? ORDER BY id DESC', ["reserva:$id"])], 'Reserva ' . $id);
}

function panelNoticias(): void {
    accion(function () {
        if (isset($_POST['borrar'])) { q("DELETE FROM noticias WHERE id=? AND canal=''", [(int)$_POST['borrar']]); return 'Noticia borrada.'; }
        // Una noticia automática se oculta en lugar de borrarse: si no, volvería con la siguiente lectura.
        if (isset($_POST['alternar'])) { q('UPDATE noticias SET oculta=1-oculta WHERE id=?', [(int)$_POST['alternar']]); return 'Cambio guardado.'; }
        if (isset($_POST['canal'])) {
            $c = opcion('canal', array_keys(CANALES), 'Medio'); $p = lista(ajuste('canales_pausados') ?? '[]');
            ajuste('canales_pausados', aJson(in_array($c, $p, true) ? array_values(array_diff($p, [$c])) : [...$p, $c]));
            return in_array($c, $p, true) ? 'Medio reanudado.' : 'Medio en pausa. Sus noticias ya publicadas siguen visibles.';
        }
        if (isset($_POST['leer'])) { limitar('leer-noticias', 4); $n = actualizarNoticias(); return $n ? cuenta($n, 'noticia nueva.', 'noticias nuevas.') : 'No hay noticias nuevas.'; }
        $d = ['titulo' => texto('titulo', 8, 160, 'Título'), 'resumen' => texto('resumen', 30, 500, 'Resumen'), 'fuente' => texto('fuente', 2, 80, 'Medio'), 'url' => enlaceHttps('url', 'Enlace') ?? throw new Aviso('Añade el enlace de la noticia.'), 'fecha' => diaValido('fecha', 'Fecha'), 'vence' => diaValido('vence', 'Visible hasta'), 'categoria' => texto('categoria', 0, 40, 'Tema'), 'lugar' => (string)($_POST['lugar'] ?? '')];
        if ($d['lugar'] !== '' && !valor('SELECT 1 FROM lugares WHERE id=? AND foto=1 AND publicado=1', [$d['lugar']])) throw new Aviso('Elige una foto de la lista.');
        if ($d['fecha'] > hoy()) throw new Aviso('La fecha de la noticia no puede estar en el futuro.');
        if ($d['vence'] < hoy()) throw new Aviso('Elige una fecha de vencimiento desde hoy.');
        if (valor('SELECT 1 FROM noticias WHERE url=?', [$d['url']])) throw new Aviso('Esa noticia ya está en la guía.');
        insertar('noticias', $d);
    }, 'Noticia publicada.', '/panel/noticias/');
    vistaPanel('noticias', ['pausados' => lista(ajuste('canales_pausados') ?? '[]'), 'estado' => lista(ajuste('canales_estado') ?? '[]'), 'fotos' => q('SELECT id, nombre FROM lugares WHERE foto=1 AND publicado=1 ORDER BY nombre')->fetchAll(PDO::FETCH_KEY_PAIR), 'l' => filas('SELECT * FROM noticias ORDER BY vence>=? DESC, fecha DESC LIMIT 100', [hoy()])], 'Noticias');
}
function panelEquipo(): void {
    accion(function () {
        if (isset($_POST['alternar'])) {
            if ((int)$_POST['alternar'] === (int)usuario()['id']) throw new Aviso('No puedes desactivar tu propia cuenta.');
            q('UPDATE usuarios SET activo=1-activo WHERE id=?', [(int)$_POST['alternar']]); return 'Cuenta actualizada.';
        }
        $r = opcion('rol', ['admin', 'editor', 'gestor'], 'Perfil'); $l = null;
        if ($r === 'gestor') { $l = (string)($_POST['lugar'] ?? ''); if (!lugar($l)) throw new Aviso('Elige la ficha que va a gestionar.'); }
        crearUsuario($r, $l);
    }, 'Cuenta creada. Entrega la contraseña por un canal seguro.', '/panel/equipo/');
    vistaPanel('equipo', ['l' => filas('SELECT u.*, l.nombre lugar FROM usuarios u LEFT JOIN lugares l ON l.id=u.lugar_id ORDER BY u.id'), 'fichas' => pares("SELECT id,nombre FROM lugares WHERE publicado=1 AND categoria IN('Hospedaje','Gastronomía','Negocios y servicios') ORDER BY nombre")], 'Equipo');
}
function panelAjustes(): void {
    accion(function () {
        if (isset($_POST['clave'])) {
            if (!password_verify((string)($_POST['actual'] ?? ''), valor('SELECT hash FROM usuarios WHERE id=?', [usuario()['id']]))) throw new Aviso('La contraseña actual no coincide.');
            q('UPDATE usuarios SET hash=? WHERE id=?', [password_hash(claveNueva(), PASSWORD_DEFAULT), usuario()['id']]); return 'Contraseña cambiada.';
        }
        if (isset($_POST['copia'])) { copiaSeguridad(); }
        ajuste('sitio', rtrim(enlaceHttps('sitio', 'Dirección') ?? throw new Aviso('Escribe la dirección del sitio.'), '/'));
        trasladosFeriados($t = is_string($_POST['feriados'] ?? null) ? trim(mb_substr($_POST['feriados'], 0, 2000)) : ''); ajuste('feriados', $t);
        ajuste('indexar', isset($_POST['indexar']) ? '1' : '0');
    }, 'Ajustes guardados.', '/panel/ajustes/');
    vistaPanel('ajustes', ['peso' => filesize(DATOS . '/venezuela.sqlite')], 'Ajustes');
}
/** Copia consistente aunque haya personas usando el sitio. */
function copiaSeguridad(): never {
    $f = DATOS . '/copia-' . bin2hex(random_bytes(6)) . '.sqlite';
    q('VACUUM INTO ?', [$f]);
    anotar('sistema', 'Descargó una copia de la base');
    header('Content-Type: application/vnd.sqlite3');
    header('Content-Disposition: attachment; filename="venezuela-' . date('Y-m-d-Hi') . '.sqlite"');
    header('Content-Length: ' . filesize($f));
    readfile($f); unlink($f);
    exit;
}
