<?php
declare(strict_types=1);
/** Catálogo documental: importación, consultas, revisiones y calidad. */
const ALIAS = ['museo-de-los-ninos-de-caracas' => 'museo-de-los-ninos-caracas'];
const PORTADA = ['701', 'cayo-de-agua', 'parque-nacional-sierra-nevada', 'relampago-del-catatumbo', 'playa-medina', 'parque-nacional-morrocoy',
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
    if (!valor('SELECT count(*) FROM noticias')) foreach (json_decode(file_get_contents(fuente('editorial-highlights.json')), true)['news'] as $n)
        insertar('noticias', ['titulo' => $n['title'], 'resumen' => $n['summary'], 'fuente' => $n['source'], 'url' => $n['url'], 'fecha' => $n['date'],
            'vence' => $n['endsOn'] ?? date('Y-m-d', strtotime($n['date'] . ' +21 days'))]);
    q('INSERT INTO ajustes VALUES(?,?) ON CONFLICT(clave) DO UPDATE SET valor=excluded.valor', ['esquema', $esquema]);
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
    ['divina-pastora', 'Divina Pastora', 'Barquisimeto', 'lara', 'Procesión del 14 de enero', '#7b3fa3', 'https://www.aciprensa.com/noticias/109869/venezuela-millones-estaran-en-la-procesion-de-la-divina-pastora-el-14-de-enero', 'ACI Prensa'],
    ['carnaval', 'Carnaval de El Callao', 'El Callao', 'bolivar', 'Lunes y martes de Carnaval', '#c24f00', 'https://ich.unesco.org/es/RL/el-carnaval-de-el-callao-representacion-festiva-de-una-memoria-e-identidad-cultural-01198', 'UNESCO'],
    ['corpus', 'Diablos Danzantes', 'Costa y centro del país', 'aragua', 'Jueves de Corpus Christi', '#d3322a', 'https://ich.unesco.org/es/RL/diablos-danzantes-de-venezuela-00639', 'UNESCO'],
    ['san-juan', 'San Juan Bautista', 'Costa central', 'la-guaira', '23 y 24 de junio', '#0064c8', 'https://ich.unesco.org/es/RL/ciclo-festivo-alrededor-de-la-veneracion-y-culto-de-san-juan-bautista-01682', 'UNESCO'],
    ['san-pedro', 'Parranda de San Pedro', 'Guarenas y Guatire', 'miranda', '29 de junio', '#14804a', 'https://ich.unesco.org/es/RL/la-parranda-de-san-pedro-de-guarenas-y-guatire-00907', 'UNESCO'],
    ['virgen-del-valle', 'Virgen del Valle', 'El Valle del Espíritu Santo', 'nueva-esparta', '8 de septiembre', '#0064c8', 'https://eldiario.com/2024/09/08/virgen-del-valle-dia-8-de-septiembre/', 'El Diario'],
    ['coromoto', 'Virgen de Coromoto', 'Guanare', 'portuguesa', '11 de septiembre', '#c01f5d', 'https://eldiario.com/2024/09/11/virgen-de-coromoto-datos-relevantes-patrona-de-venezuela/', 'El Diario'],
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
        return ['id' => $f[0], 'nombre' => $f[1], 'lugar' => $f[2], 'estado' => $f[3], 'cuando' => $f[4], 'color' => $f[5], 'url' => $f[6], 'fuente' => $f[7], 'desde' => $i, 'hasta' => $fin,
            'faltan' => max(0, (int)round((strtotime($i) - strtotime($hoy)) / 86400))];
    }, FIESTAS);
    usort($r, fn($x, $y) => $x['desde'] <=> $y['desde']);
    return $r;
}

/** Trama de color para lugares sin fotografía: el contorno del territorio aparece al desfasar las líneas. */
function rayas(string $color, string $estado): string {
    $e = mapa()['estados'][$estado];
    [$x, $y, $w, $a] = $e['caja'];
    $k = min(300 / $w, 200 / $a); $dx = (400 - $w * $k) / 2 - $x * $k; $dy = (260 - $a * $k) / 2 - $y * $k;
    $f = fn($id, $o) => "<pattern id=\"$id\" width=\"16\" height=\"260\" patternUnits=\"userSpaceOnUse\" patternTransform=\"translate($o)\"><path d=\"M0 0h6v260H0z\" fill=\"$color\"/><path d=\"M6 0h3v260H6z\" fill=\"#ffc91f\"/><path d=\"M9 0h5v260H9z\" fill=\"#fff\"/><path d=\"M14 0h2v260h-2z\" fill=\"#10203f\"/></pattern>";
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice"><defs>' . $f('a', 0)
        . '<pattern id="b" width="8" height="260" patternUnits="userSpaceOnUse"><path d="M0 0h8v260H0z" fill="' . $color . '"/><path d="M0 0h2v260H0z" fill="#10203f" opacity=".45"/></pattern></defs><path fill="url(#a)" d="M0 0h400v260H0z"/><path fill="url(#b)" transform="translate('
        . round($dx, 1) . ' ' . round($dy, 1) . ') scale(' . round($k, 4) . ')" d="' . $e['d'] . '"/></svg>';
}
