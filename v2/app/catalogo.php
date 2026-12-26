<?php
declare(strict_types=1);
/** Catálogo documental: importación, consultas, revisiones y calidad. */
const ALIAS = ['museo-de-los-ninos-de-caracas' => 'museo-de-los-ninos-caracas'];
const PORTADA = ['parque-nacional-morrocoy', '701', 'cayo-de-agua', 'parque-nacional-sierra-nevada', 'relampago-del-catatumbo', 'playa-medina',
    'colonia-tovar', 'cerro-autana', 'parque-nacional-mochima', 'pampatar', 'teatro-baralt', 'laguna-de-mucubaji', 'parque-nacional-waraira-repano', 'hotel-humboldt'];

function mapa(): array { static $m; return $m ??= json_decode(file_get_contents(__DIR__ . '/datos/mapa.json'), true); }
function estados(): array { static $e; return $e ??= array_map(fn($x) => $x['nombre'], mapa()['estados']); }

/** Conserva las ediciones del panel: solo actualiza las fichas que nadie ha editado. Admite cualquier cantidad de registros. */
function importarCatalogo(string $esquema): void {
    $slugs = array_flip(estados());
    $previas = q('SELECT id,rev,base FROM lugares')->fetchAll(PDO::FETCH_UNIQUE);
    $mejor = array_flip(PORTADA);
    foreach (json_decode(file_get_contents(fuente('places.json')), true, 64, JSON_THROW_ON_ERROR) as $p) {
        $huella = md5(aJson($p));
        $ya = $previas[$p['id']] ?? null;
        if ($ya && ($ya['rev'] > 0 || $ya['base'] === $huella)) continue;
        $c = ['nombre' => $p['name'], 'categoria' => $p['category'], 'estado' => $slugs[$p['region']], 'localidad' => $p['locality'] ?? '',
            'descripcion' => $p['description'], 'revisado' => $p['reviewedAt'], 'verificacion' => $p['verification'],
            'primaria' => $p['primaryUrl'] ?? '', 'primaria_ok' => $p['primaryConsulted'],
            'fuentes' => array_map(fn($url, $i) => ['url' => $url, 'nombre' => $p['sourceLabels'][$i] ?? parse_url($url, PHP_URL_HOST)], $p['sourceUrls'], array_keys($p['sourceUrls'])),
            'fotos' => array_map(fn($f) => ['src' => basename($f['src']), 'tipo' => $f['kind'] === 'map' ? 'mapa' : 'foto', 'alt' => $f['alt'], 'autor' => $f['author'],
                'origen' => $f['sourceUrl'], 'licencia' => $f['license'], 'licencia_url' => $f['licenseUrl'], 'cambios' => $f['changes'] ?? ''], $p['photos']),
            'unesco' => $p['unescoReference'] ?? null];
        if ($p['category'] === 'Hospedaje') $c['tipos'] = [preg_match('/^(Posada |Los Ranchos)/', $p['name']) ? 'posada' : (preg_match('/^(Finca|Estancia) /', $p['name']) ? 'campo' : 'hotel')];
        guardarFila($p['id'], $c, 0, true, $mejor[$p['id']] ?? 100, $huella);
    }
    importarNoticias();
    q('INSERT INTO ajustes VALUES(?,?) ON CONFLICT(clave) DO UPDATE SET valor=excluded.valor', ['esquema', $esquema]);
}
/** Las noticias de partida entran una sola vez: si el equipo borra una, no vuelve con la siguiente actualización. */
function importarNoticias(): void {
    $hay = array_column(filas('PRAGMA table_info(noticias)'), 'name');
    foreach (['categoria' => "TEXT NOT NULL DEFAULT ''", 'lugar' => "TEXT NOT NULL DEFAULT ''", 'canal' => "TEXT NOT NULL DEFAULT ''", 'oculta' => 'INTEGER NOT NULL DEFAULT 0'] as $c => $t)
        if (!in_array($c, $hay, true)) db()->exec("ALTER TABLE noticias ADD COLUMN $c $t");
    $antes = lista(ajuste('noticias_importadas') ?? '[]');
    $deFoto = [];
    foreach (filas('SELECT id,cuerpo FROM lugares WHERE foto=1') as $l) $deFoto[fotoDe(lista($l['cuerpo']))['src']] = $l['id'];
    $todas = NOTICIAS;
    foreach (json_decode(file_get_contents(fuente('editorial-highlights.json')), true)['news'] as $n)
        $todas[] = [$n['date'], $n['endsOn'] ?? null, mb_convert_case($n['category'], MB_CASE_LOWER), $deFoto[basename($n['image']['src'])] ?? '', $n['source'], $n['url'], $n['title'], $n['summary']];
    foreach ($todas as [$fecha, $vence, $categoria, $lugar, $medio, $url, $titulo, $resumen]) {
        if (in_array($url, $antes, true)) continue;
        q('INSERT INTO noticias(titulo,resumen,fuente,url,fecha,vence,categoria,lugar) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(url) DO UPDATE SET categoria=excluded.categoria,lugar=excluded.lugar',
            [$titulo, $resumen, $medio, $url, $fecha, $vence ?? date('Y-m-d', strtotime("$fecha +30 days")), mb_strtoupper(mb_substr($categoria, 0, 1)) . mb_substr($categoria, 1), $lugar]);
        $antes[] = $url;
    }
    ajuste('noticias_importadas', aJson($antes));
}
function experiencias(array $c): array {
    if ($c['categoria'] !== 'Naturaleza') return [];
    $n = normal($c['nombre']); $t = "$n " . normal($c['descripcion']); $r = [];
    if (preg_match('/\b(playas?|cayos?|islas?|archipielago|bahia|balneario|morrocoy|mochima|manglar|costa|costera|corales|marino)\b/', $t)) $r[] = 'playas';
    if (preg_match('/\b(montanas?|sierra|cordillera|picos?|nevad[oa]|tepuy(es)?|paramos?|cerros?|cumbres?|morros|altiplano)\b/', $t)) $r[] = 'montanas';
    if (preg_match('/\b(parque|reserva|refugio|monumento|bosque|selva|santuario|humedal)\b/', $n)) $r[] = 'parques';
    return $r;
}
function guardarFila(string $id, array $c, int $rev, bool $publicado, ?int $orden = null, ?string $base = null): void {
    $foto = (int)(bool)fotoDe($c);
    $marcas = array_merge(experiencias($c), array_map(fn($t) => "tipo-$t", $c['tipos'] ?? []));
    $busqueda = normal(implode(' ', [$c['nombre'], $c['localidad'], estados()[$c['estado']], $c['categoria'], resumen($c)])) . ' |' . implode('|', $marcas) . '|';
    q('INSERT INTO lugares(id,nombre,categoria,estado,localidad,cuerpo,busqueda,foto,orden,publicado,rev,base) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)
       ON CONFLICT(id) DO UPDATE SET nombre=excluded.nombre,categoria=excluded.categoria,estado=excluded.estado,localidad=excluded.localidad,cuerpo=excluded.cuerpo,
       busqueda=excluded.busqueda,foto=excluded.foto,publicado=excluded.publicado,rev=excluded.rev,base=coalesce(excluded.base,base)',
        [$id, $c['nombre'], $c['categoria'], $c['estado'], $c['localidad'], aJson($c), $busqueda, $foto, $orden ?? 100, (int)$publicado, $rev, $base]);
}
function fotoDe(array $c): ?array { foreach ($c['fotos'] as $f) if ($f['tipo'] === 'foto') return $f; return null; }
/** Descripción sin la advertencia genérica que se repetía en cada ficha. La advertencia aparece una sola vez, en «Antes de ir». */
function resumen(array $c): string {
    $f = preg_split('/(?<=[.!?])\s+/u', $c['descripcion']);
    $utiles = array_filter($f, fn($s) => !preg_match('/^(Esta ficha|La ficha|Los atractivos concretos|No se atribuyen)|finalidad documental|sin acreditar|responsables locales/iu', $s));
    return implode(' ', $utiles ?: array_slice($f, 0, 1));
}
function frase(array $c): string { return preg_split('/(?<=[.!?])\s+/u', resumen($c))[0]; }
function urlFoto(array $f, int $ancho = 800): string {
    if (str_starts_with($f['src'], 'img:')) return u('/imagen/' . substr($f['src'], 4) . '.webp');
    return u('/media/' . ($ancho >= 1200 || $f['tipo'] === 'mapa' ? $f['src'] : str_replace('.webp', "-$ancho.webp", $f['src'])));
}
function etiquetaFoto(array $f, string $sizes, bool $primero = false): string {
    $set = str_starts_with($f['src'], 'img:') || $f['tipo'] === 'mapa' ? '' : ' srcset="' . urlFoto($f, 480) . ' 480w, ' . urlFoto($f, 800) . ' 800w, ' . urlFoto($f, 1200) . ' 1200w" sizes="' . $sizes . '"';
    return '<img src="' . urlFoto($f, 800) . '"' . $set . ' alt="' . h($f['alt']) . '" ' . ($primero ? 'fetchpriority="high"' : 'loading="lazy"') . ' decoding="async">';
}
function lugar(string $id, bool $todos = false): ?array {
    $l = fila('SELECT * FROM lugares WHERE id=?' . ($todos ? '' : ' AND publicado=1'), [$id]);
    return $l ? abrir($l) : null;
}
function abrir(array $l): array { return lista($l['cuerpo']) + ['id' => $l['id'], 'rev' => (int)$l['rev'], 'publicado' => (int)$l['publicado']]; }
/** @return array{0:array,1:int} */
function buscarLugares(array $f, int $limite = 24, int $pagina = 1): array {
    [$w, $p] = [['publicado=1'], []];
    foreach (preg_split('/\s+/', normal(mb_substr($f['q'] ?? '', 0, 80)), 8, PREG_SPLIT_NO_EMPTY) as $x) { $w[] = "busqueda LIKE ? ESCAPE '!'"; $p[] = '%' . strtr($x, ['!' => '!!', '%' => '!%', '_' => '!_']) . '%'; }
    foreach (CATEGORIAS as $nombre => [$s]) if (($f['ver'] ?? '') === $s) { $w[] = 'categoria=?'; $p[] = $nombre; }
    if (isset(EXPERIENCIAS[$f['ver'] ?? ''])) { $w[] = 'busqueda LIKE ?'; $p[] = '%|' . $f['ver'] . '|%'; }
    if (isset(TIPOS_HOSPEDAJE[$f['tipo'] ?? ''])) { $w[] = 'busqueda LIKE ?'; $p[] = '%|tipo-' . $f['tipo'] . '|%'; }
    if (isset(estados()[$f['estado'] ?? ''])) { $w[] = 'estado=?'; $p[] = $f['estado']; }
    if (!empty($f['foto'])) $w[] = 'foto=1';
    $w = implode(' AND ', $w);
    $total = (int)valor("SELECT count(*) FROM lugares WHERE $w", $p);
    $r = filas("SELECT * FROM lugares WHERE $w ORDER BY orden, foto DESC, nombre LIMIT $limite OFFSET " . ($pagina - 1) * $limite, $p);
    return [array_map('abrir', $r), $total];
}

/* Edición con control de versiones */
function guardarRevision(string $id, array $c, string $modo, int $vista, array $autor): int {
    if ($autor['rol'] !== 'admin' && $modo !== 'borrador') throw new SinPermiso();
    if ($autor['rol'] === 'gestor' && $autor['lugar_id'] !== $id) throw new SinPermiso();
    return tx(function () use ($id, $c, $modo, $vista, $autor) {
        $ultima = (int)valor('SELECT coalesce(max(rev),0) FROM revisiones WHERE lugar_id=?', [$id]);
        if ($ultima !== $vista) throw new Aviso('Otra persona guardó cambios en esta ficha. Abre de nuevo la ficha y vuelve a aplicar los tuyos.');
        if ($modo === 'publicada') {
            if (mb_strlen($c['descripcion']) < 40) throw new Aviso('Para publicar, la descripción necesita al menos 40 caracteres.');
            if (!$c['fuentes']) throw new Aviso('Para publicar, añade al menos una fuente.');
            if ($c['categoria'] === 'Hospedaje' && empty($c['tipos'])) throw new Aviso('Elige al menos un tipo de hospedaje.');
        }
        insertar('revisiones', ['lugar_id' => $id, 'rev' => $ultima + 1, 'modo' => $modo, 'cuerpo' => aJson($c), 'autor' => $autor['nombre'], 'creado' => ahora()]);
        if ($modo !== 'borrador') guardarFila($id, $c, $ultima + 1, $modo === 'publicada');
        anotar("lugar:$id", ['borrador' => 'Guardó un borrador', 'publicada' => 'Publicó la ficha', 'retirada' => 'Retiró la ficha'][$modo], $autor['nombre']);
        return $ultima + 1;
    });
}
/** Lo que falta en cada ficha, en orden de importancia para quien visita. */
function faltantes(array $c): array {
    $r = [];
    if (!fotoDe($c)) $r['foto'] = 'Sin foto del lugar';
    if (!$c['primaria_ok']) $r['fuente'] = 'Fuente primaria sin consultar';
    if ($c['revisado'] < date('Y-m-d', strtotime('-180 days'))) $r['fecha'] = 'Revisión con más de 180 días';
    if (mb_strlen(resumen($c)) < 90) $r['texto'] = 'Descripción muy corta';
    if (!$c['localidad'] && $c['categoria'] !== 'Naturaleza') $r['localidad'] = 'Sin localidad';
    return $r;
}

/* Calendario */
const FIESTAS = [
    ['divina-pastora', 'Divina Pastora', 'Barquisimeto', 'lara', 'Procesión del 14 de enero', '#7b3fa3', 'https://www.aciprensa.com/noticias/109869/venezuela-millones-estaran-en-la-procesion-de-la-divina-pastora-el-14-de-enero', 'ACI Prensa',
        'La imagen de la Virgen recorre Barquisimeto acompañada por una multitud de fieles.'],
    ['carnaval', 'Carnaval de El Callao', 'El Callao', 'bolivar', 'Lunes y martes de Carnaval', '#c24f00', 'https://ich.unesco.org/es/RL/el-carnaval-de-el-callao-representacion-festiva-de-una-memoria-e-identidad-cultural-01198', 'UNESCO',
        'Madamas, mineros, mediopintos y diablos desfilan al ritmo del calipso.'],
    ['corpus', 'Diablos Danzantes', 'Costa y centro del país', 'aragua', 'Jueves de Corpus Christi', '#d3322a', 'https://ich.unesco.org/es/RL/diablos-danzantes-de-venezuela-00639', 'UNESCO',
        'Hombres, jóvenes y niños enmascarados bailan hacia atrás ante la procesión y se rinden ante el Santísimo.'],
    ['san-juan', 'San Juan Bautista', 'Costa central', 'la-guaira', '23 y 24 de junio', '#0064c8', 'https://ich.unesco.org/es/RL/ciclo-festivo-alrededor-de-la-veneracion-y-culto-de-san-juan-bautista-01682', 'UNESCO',
        'Repiques de tambor, bailes y procesiones que llevan la imagen del santo hasta el río.'],
    ['san-pedro', 'Parranda de San Pedro', 'Guarenas y Guatire', 'miranda', '29 de junio', '#14804a', 'https://ich.unesco.org/es/RL/la-parranda-de-san-pedro-de-guarenas-y-guatire-00907', 'UNESCO',
        'Los parranderos recrean la leyenda de María Ignacia con trajes de colores, música y coplas improvisadas.'],
    ['virgen-del-valle', 'Virgen del Valle', 'El Valle del Espíritu Santo', 'nueva-esparta', '8 de septiembre', '#0064c8', 'https://eldiario.com/2024/09/08/virgen-del-valle-dia-8-de-septiembre/', 'El Diario',
        'Procesión y misa en Margarita por la patrona del oriente del país y de los pescadores.'],
    ['coromoto', 'Virgen de Coromoto', 'Guanare', 'portuguesa', '11 de septiembre', '#c01f5d', 'https://eldiario.com/2024/09/11/virgen-de-coromoto-datos-relevantes-patrona-de-venezuela/', 'El Diario',
        'Guanare honra a la patrona de Venezuela en su santuario nacional.'],
];
/** @return array{0:string,1:string} primer y último día */
function fechasFiesta(string $k, int $a): array {
    // Pascua gregoriana (Meeus). Evita depender de la extensión calendar del alojamiento.
    $c = intdiv($a, 100); $g = $a % 19;
    $e = (19 * $g + $c - intdiv($c, 4) - intdiv($c - intdiv($c + 8, 25) + 1, 3) + 15) % 30;
    $l = (32 + 2 * ($c % 4) + 2 * intdiv($a % 100, 4) - $e - $a % 4) % 7;
    $n = $e + $l - 7 * intdiv($g + 11 * $e + 22 * $l, 451) + 114;
    $pascua = new DateTimeImmutable(sprintf('%d-%02d-%02d', $a, intdiv($n, 31), $n % 31 + 1));
    [$i, $f] = match ($k) {
        'carnaval' => [$pascua->modify('-48 days'), $pascua->modify('-47 days')],
        'corpus' => [$pascua->modify('+60 days'), $pascua->modify('+60 days')],
        'san-juan' => [new DateTimeImmutable("$a-06-23"), new DateTimeImmutable("$a-06-24")],
        default => (fn($d) => [$d, $d])(new DateTimeImmutable("$a-" . ['divina-pastora' => '01-14', 'san-pedro' => '06-29', 'virgen-del-valle' => '09-08', 'coromoto' => '09-11'][$k])),
    };
    return [$i->format('Y-m-d'), $f->format('Y-m-d')];
}
function proximasFiestas(?string $hoy = null): array {
    $hoy ??= hoy();
    $a = (int)substr($hoy, 0, 4);
    $r = array_map(function ($f) use ($hoy, $a) {
        [$i, $fin] = fechasFiesta($f[0], $a);
        if ($fin < $hoy) [$i, $fin] = fechasFiesta($f[0], $a + 1);
        return ['id' => $f[0], 'nombre' => $f[1], 'lugar' => $f[2], 'estado' => $f[3], 'cuando' => $f[4], 'color' => $f[5], 'url' => $f[6], 'fuente' => $f[7], 'resumen' => $f[8], 'desde' => $i, 'hasta' => $fin,
            'faltan' => max(0, (int)round((strtotime($i) - strtotime($hoy)) / 86400))];
    }, FIESTAS);
    usort($r, fn($x, $y) => $x['desde'] <=> $y['desde']);
    return $r;
}

/* Noticias consultadas el 26/12/2026: fecha, vencimiento, categoría, ficha de la foto ilustrativa, medio, enlace, título y resumen propio. */
const NOTICIAS = [
    ['2026-12-26', null, 'conectividad aérea', 'galipan', 'Noticia al Minuto', 'https://noticiaalminuto.com/en-relacion-con-el-2025-sector-aereo-reporta-un-significativo-crecimiento-en-temporada-decembrina/',
        'El sector aéreo dice que diciembre crece frente a 2025', 'Vicky Herrera, presidenta de Conseturismo y de Avavit, afirma que las conexiones aéreas del país mejoraron respecto a diciembre de 2025, cuando las aerolíneas internacionales dejaron de volar. No dio cifras de pasajeros.'],
    ['2026-12-23', null, 'isla de Margarita', 'playa-el-yaque', 'Otilca Radio', 'https://radio.otilca.org/margarita-proyecta-fuerte-alza-de-turistas-en-la-temporada-navidena/',
        'Margarita espera más visitantes esta Navidad', 'El ministro de Transporte, Francisco Garcés, proyecta para diciembre unas 120.000 llegadas por avión y 67.000 por mar. Son estimaciones oficiales, todavía sin balance. En 2025 fueron 66.395 y 51.600.'],
    ['2026-12-04', null, 'ferias de turismo', 'parque-francisco-de-miranda', 'Noticia al Minuto', 'https://noticiaalminuto.com/anuncian-visado-digital-feriados-viernes-fitven-2026',
        'FITVEN 2026 abrió con el anuncio de un visado digital', 'En la feria de turismo de Caracas, el Gobierno anunció un visado digital, la tarjeta Visit Margarita y su intención de pasar feriados a viernes. La nota no indica cuándo empezarían a aplicarse.'],
    ['2026-12-02', null, 'parques nacionales', '701', 'AVN', 'https://avn.info.ve/70-del-turismo-nacional-en-temporada-decembrina-se-concentra-en-parque-nacionales/',
        'Los parques nacionales, el destino preferido de diciembre', 'El ministro de Ecosocialismo, Nelson Rodríguez, calcula que cerca del 70 % de quienes viajan dentro del país en diciembre va a un parque nacional. No explicó cómo se obtuvo la cifra.'],
];

/* Feriados nacionales: artículo 184 de la LOTTT y Ley de Fiestas Nacionales. */
const FUENTE_FERIADOS = ['https://accesoalajusticia.org/glossary/dias-festivos/', 'Acceso a la Justicia, artículo 184 de la LOTTT'];
/** @return array<string,string> fecha => nombre, con los traslados que haya anotado la administración */
function feriados(int $a): array {
    $pascua = (new DateTimeImmutable(fechasFiesta('corpus', $a)[0]))->modify('-60 days');
    $r = ["$a-01-01" => 'Año Nuevo', $pascua->modify('-48 days')->format('Y-m-d') => 'Lunes de Carnaval', $pascua->modify('-47 days')->format('Y-m-d') => 'Martes de Carnaval',
        $pascua->modify('-3 days')->format('Y-m-d') => 'Jueves Santo', $pascua->modify('-2 days')->format('Y-m-d') => 'Viernes Santo',
        "$a-04-19" => 'Proclamación de la Independencia', "$a-05-01" => 'Día del Trabajador', "$a-06-24" => 'Batalla de Carabobo', "$a-07-05" => 'Día de la Independencia',
        "$a-07-24" => 'Natalicio del Libertador', "$a-10-12" => 'Día de la Resistencia Indígena', "$a-12-24" => 'Nochebuena', "$a-12-25" => 'Navidad', "$a-12-31" => 'Fin de Año'];
    foreach (trasladosFeriados(ajuste('feriados') ?? '') as $de => $al) if (isset($r[$de])) { $n = $r[$de]; unset($r[$de]); $r[$al] = isset($r[$al]) ? "{$r[$al]} y $n" : $n; }
    ksort($r);
    return $r;
}
/** Una línea por cambio: fecha original y fecha nueva. */
function trasladosFeriados(string $texto): array {
    $r = [];
    foreach (preg_split('/\R/', trim($texto), -1, PREG_SPLIT_NO_EMPTY) as $l) {
        if (!preg_match('/^\s*(\d{4})-(\d\d)-(\d\d)\s+(\d{4})-(\d\d)-(\d\d)\s*$/', $l, $m) || !checkdate((int)$m[2], (int)$m[3], (int)$m[1]) || !checkdate((int)$m[5], (int)$m[6], (int)$m[4]) || $m[1] !== $m[4])
            throw new Aviso('Escribe cada cambio de feriado así: 2027-06-24 2027-06-25. Las dos fechas deben ser del mismo año.');
        $r["$m[1]-$m[2]-$m[3]"] = "$m[4]-$m[5]-$m[6]";
    }
    return $r;
}
/** Agrupa cada feriado con los días libres que lo rodean. «puente» indica cuántos días se logran pidiendo uno libre. */
function proximosDescansos(?string $hoy = null, int $meses = 12): array {
    $hoy ??= hoy(); $a = (int)substr($hoy, 0, 4);
    $f = feriados($a - 1) + feriados($a) + feriados($a + 1) + feriados($a + 2);
    $mas = fn(string $d, int $n): string => date('Y-m-d', strtotime("$d $n days"));
    $libre = fn(string $d): bool => isset($f[$d]) || date('N', strtotime($d)) > 5;
    $extremo = function (string $d, int $paso) use ($mas, $libre): string { while ($libre($mas($d, $paso))) $d = $mas($d, $paso); return $d; };
    $dias = fn(string $x, string $y): int => (int)round((strtotime($y) - strtotime($x)) / 86400) + 1;
    $r = []; $tope = date('Y-m-d', strtotime("$hoy +$meses months"));
    foreach ($f as $d => $n) {
        [$i, $fin] = [$extremo($d, -1), $extremo($d, 1)];
        if ($fin < $hoy || $i > $tope) continue;
        if (isset($r[$i])) { $r[$i]['feriados'][$d] = $n; continue; }
        $t = $dias($i, $fin);
        $antes = $dias($ini = $extremo($mas($i, -1), -1), $fin); $despues = $dias($i, $ult = $extremo($mas($fin, 1), 1));
        $pide = $t < 3 && max($antes, $despues) > 3 ? ($antes >= $despues ? $mas($i, -1) : $mas($fin, 1)) : null;
        $r[$i] = ['desde' => $i, 'hasta' => $fin, 'dias' => $t, 'feriados' => [$d => $n], 'puente' => $pide ? max($antes, $despues) : 0, 'pide' => $pide,
            'tramo' => $pide ? ($pide < $i ? [$ini, $fin] : [$i, $ult]) : [$i, $fin],
            'faltan' => max(0, (int)round((strtotime($i) - strtotime($hoy)) / 86400))];
    }
    ksort($r);
    return array_values($r);
}
function nombresDescanso(array $d): string {
    $n = array_values($d['feriados']);
    if ($n === ['Lunes de Carnaval', 'Martes de Carnaval']) return 'Carnaval';
    if ($n === ['Jueves Santo', 'Viernes Santo']) return 'Semana Santa';
    return count($n) > 1 ? implode(', ', array_slice($n, 0, -1)) . ' y ' . end($n) : $n[0];
}
/** Ilustración y color de cada feriado. Un grupo usa los de su primer día. */
const ARTE_FERIADOS = ['Nochebuena' => ['navidad', '#b3262b'], 'Navidad' => ['navidad', '#b3262b'], 'Fin de Año' => ['ano-nuevo', '#4a3f9e'], 'Año Nuevo' => ['ano-nuevo', '#4a3f9e'],
    'Lunes de Carnaval' => ['carnaval', '#0b7480'], 'Martes de Carnaval' => ['carnaval', '#0b7480'], 'Jueves Santo' => ['semana-santa', '#7b3fa3'], 'Viernes Santo' => ['semana-santa', '#7b3fa3'],
    'Proclamación de la Independencia' => ['cabildo', '#b14f1d'], 'Día del Trabajador' => ['trabajo', '#1d7a5f'], 'Batalla de Carabobo' => ['carabobo', '#5b7a2a'], 'Día de la Independencia' => ['acta', '#1f5fa8'],
    'Natalicio del Libertador' => ['libertador', '#b3422a'], 'Día de la Resistencia Indígena' => ['resistencia', '#14804a']];
function arteDescanso(array $d): array { return ARTE_FERIADOS[explode(' y ', reset($d['feriados']))[0]] ?? ['acta', '#1f5fa8']; }
/** Siete días alrededor del descanso, para ver de un vistazo cuáles quedan libres. @return array<string,string> fecha => clase */
function semanaDescanso(array $d): array {
    [$i, $fin] = $d['tramo'];
    $n = (int)round((strtotime($fin) - strtotime($i)) / 86400) + 1; $antes = intdiv(max(0, 7 - $n), 2); $r = [];
    for ($k = -$antes; $k < max(7, $n) - $antes; $k++) {
        $f = date('Y-m-d', strtotime("$i $k days"));
        $r[$f] = isset($d['feriados'][$f]) ? 'feriado' : ($f === $d['pide'] ? 'pide' : ($f >= $i && $f <= $fin ? 'libre' : ''));
    }
    return $r;
}
function diaSemana(string $f): string { return ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'][date('N', strtotime($f)) - 1]; }

/** Contorno del territorio para fichas que todavía no tienen una fotografía con permiso. */
function contorno(string $estado): string {
    $e = mapa()['estados'][$estado];
    [$x, $y, $w, $a] = $e['caja'];
    $k = min(250 / $w, 140 / $a); $dx = (400 - $w * $k) / 2 - $x * $k; $dy = (205 - $a * $k) / 2 - $y * $k;
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 205" preserveAspectRatio="xMidYMid slice"><defs><radialGradient id="g" cx=".68" cy=".3" r=".95"><stop stop-color="#348988"/><stop offset="1" stop-color="#0a384c"/></radialGradient></defs><path fill="url(#g)" d="M0 0h400v205H0z"/><g fill="none" stroke="#a2e5d7" opacity=".13"><circle cx="272" cy="62" r="80"/><circle cx="272" cy="62" r="150"/><circle cx="272" cy="62" r="230"/></g><path fill="#48b3a8" fill-opacity=".5" stroke="#a2e5d7" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke" transform="translate('
        . round($dx, 1) . ' ' . round($dy, 1) . ') scale(' . round($k, 4) . ')" d="' . $e['d'] . '"/></svg>';
}
