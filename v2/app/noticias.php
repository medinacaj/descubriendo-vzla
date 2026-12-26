<?php
// Noticias automáticas: lee los canales RSS públicos de varios medios y guarda solo título, extracto corto y enlace.
const CANALES = [
    'informeaereo' => ['Informe Aéreo', 'https://informeaereo.com/category/turismo/feed/'],
    'lapatilla' => ['La Patilla', 'https://lapatilla.com/tag/turismo/feed/'],
    'elimpulso' => ['El Impulso', 'https://www.elimpulso.com/feed/'],
    'noticiaalminuto' => ['Noticia al Minuto', 'https://noticiaalminuto.com/feed/'],
    'correodelcaroni' => ['Correo del Caroní', 'https://correodelcaroni.com/feed/'],
    'lanacion' => ['Diario La Nación', 'https://lanacionweb.com/feed/'],
    'otilca' => ['Otilca Radio', 'https://radio.otilca.org/feed/'],
    'albaciudad' => ['Alba Ciudad', 'https://albaciudad.org/feed/'],
    'eldiario' => ['El Diario', 'https://eldiario.com/feed/'],
    'ultimasnoticias' => ['Últimas Noticias', 'https://ultimasnoticias.com.ve/feed/'],
    'rnv' => ['RNV', 'https://rnv.gob.ve/feed/'],
];
const CANAL_DIAS = 15;  // no entra nada más antiguo
const CANAL_CUPO = 3;   // noticias por medio y día, para que ninguno ocupe toda la portada

/** Los textos se comparan sin tildes ni mayúsculas. */
const TURISMO_CLARO = '/\b(turis\w*|ecoturis\w*|temporadist\w*|vacacion\w*|posadas?|hoteler\w*|hospedajes?|balnearios?|playas?|teleferico|parques? nacional(es)?|fitven|avavit|conseturismo|venetur|monumento natural|patrimonio (cultural|mundial|inmaterial|de la humanidad)|ruta (gastronomica|cultural|turistica)|excursion\w*|senderismo|montanismo)\b/';
const TURISMO_LEVE = '/\b(viajer\w*|viajes?|viajar|destinos?|visitantes|aerolineas?|vuelos?|ferrys?|conferry|cruceros?|rutas? aereas?|festival\w*|gastronom\w*|museos?|carnaval\w*|semana santa|parrandas?|folclor\w*|artesan\w*)\b/';
const TURISMO_AJENO = '/\b(muert\w*|muri\w*|fallec\w*|falleci\w*|asesin\w*|homicid\w*|femicid\w*|cadaver\w*|ahog\w*|heridos?|heridas?|accidente\w*|choque|volc\w+|siniestr\w*|sismo|terremoto|incendi\w*|explosion|rob(o|os|aron|ado)|hurt\w*|deten\w*|detien\w*|detuv\w*|arrest\w*|captur\w*|secuestr\w*|desaparec\w*|droga\w*|narco\w*|cocaina|preso|presos|carcel|tribunal\w*|fiscalia|denunci\w*|protesta\w*|sancion\w*|militar\w*|misil\w*|ataque\w*|bombard\w*|deport\w+dos|deportacion\w*|migrante\w*|repatriac\w*|obispo|monsenor|eleccion\w*|electoral\w*|beisbol|futbol|lvbp|loteria|horoscopo)\b/';
const TEMAS_NOTICIA = ['Conectividad aérea' => '/\b(aerolineas?|vuelos?|aeropuertos?|aere[ao]s?)\b/', 'Parques nacionales' => '/\b(parques? nacional(es)?|monumento natural|teleferico|senderismo|montanismo)\b/', 'Playas y costas' => '/\b(playas?|balnearios?|islas?|cayos?|ferrys?|conferry|cruceros?)\b/',
    'Hospedajes' => '/\b(posadas?|hotel\w*|hospedajes?)\b/', 'Gastronomía' => '/\bgastronom\w*/', 'Cultura y fiestas' => '/\b(patrimonio|festival\w*|carnaval\w*|navidad\w*|museos?|parrandas?|folclor\w*|artesan\w*)\b/'];

function limpio(string $t): string { return trim(preg_replace('/\s+/u', ' ', html_entity_decode(strip_tags($t), ENT_QUOTES | ENT_HTML5, 'UTF-8'))); }
function recortar(string $t, int $max): string { return mb_strlen($t) <= $max ? $t : rtrim(preg_replace('/\s+\S*$/u', '', mb_substr($t, 0, $max - 1)), ' ,;:.') . '…'; }
/** Devuelve el tema si la noticia trata de turismo en Venezuela, o null si no. Ante la duda, la descarta. */
function temaTurismo(string $titulo, string $extracto): ?string {
    $t = normal($titulo); $e = normal($extracto); $todo = "$t $e";
    if (preg_match(TURISMO_AJENO, $todo)) return null;
    static $sitios;
    $sitios ??= '/\b(caracas|maiquetia|porlamar|margarita|los roques|canaima|morrocoy|mochima|choroni|gran sabana|roraima|avila|waraira|galipan|colonia tovar|barquisimeto|maracaibo|valencia|puerto la cruz|puerto cabello|san cristobal|' . implode('|', array_map(fn($x) => preg_quote(normal($x), '/'), estados())) . ')\b/';
    // En el título: una palabra clara, o una señal leve junto a un sitio del país o a una palabra clara en el extracto.
    if (!preg_match(TURISMO_CLARO, $t) && !(preg_match(TURISMO_LEVE, $t) && (preg_match($sitios, $t) || preg_match(TURISMO_CLARO, $e)))) return null;
    if (!preg_match($sitios, $todo) && !preg_match('/\bvenezuel/', $todo)) return null;
    foreach (TEMAS_NOTICIA as $n => $p) if (preg_match($p, $t)) return $n;
    return 'Turismo';
}
/** Ficha cuya foto acompaña la noticia: el lugar nombrado, si no el estado, si no una de las más conocidas. */
function lugarDeNoticia(string $texto, string $url): string {
    static $fichas;
    $fichas ??= array_map(fn($l) => $l + ['n' => normal($l['nombre'])], filas('SELECT id,nombre,estado,categoria FROM lugares WHERE foto=1 AND publicado=1 ORDER BY length(nombre) DESC, orden'));
    $t = normal($texto);
    foreach ($fichas as $l) if (mb_strlen($l['n']) > 5 && preg_match('/\b' . preg_quote(preg_replace('/^(parque nacional|playa|isla de|isla) /', '', $l['n']), '/') . '\b/', $t)) return $l['id'];
    foreach (['margarita' => 'nueva-esparta', 'roques' => 'dependencias-federales', 'maiquetia' => 'la-guaira', 'caracas' => 'distrito-capital'] + array_flip(array_map('normal', estados())) as $n => $e)
        if (preg_match('/\b(en|a|hacia|desde|de|estado|isla de|los) ' . preg_quote($n, '/') . '\b/', $t) && ($id = valor("SELECT id FROM lugares WHERE foto=1 AND publicado=1 AND categoria<>'Hospedaje' AND estado=? ORDER BY orden, nombre LIMIT 1", [$e]))) return $id;
    $conocidos = q("SELECT id FROM lugares WHERE foto=1 AND publicado=1 AND categoria<>'Hospedaje' ORDER BY orden, nombre LIMIT 12")->fetchAll(PDO::FETCH_COLUMN);
    return $conocidos ? $conocidos[crc32($url) % count($conocidos)] : '';
}
/** Dos medios suelen contar lo mismo con casi las mismas palabras. */
function mismaNoticia(string $a, string $b): bool {
    $p = fn($s) => array_unique(array_filter(preg_split('/[^a-z0-9]+/', normal($s)), fn($x) => strlen($x) > 3));
    [$x, $y] = [$p($a), $p($b)];
    return $x && $y && count(array_intersect($x, $y)) / min(count($x), count($y)) >= .6;
}
/** @return list<array{titulo:string,extracto:string,url:string,fecha:string}> */
function leerCanal(string $xml, string $dominio): array {
    if (strlen($xml) > 3_000_000) throw new RuntimeException('El canal es demasiado grande');
    $antes = libxml_use_internal_errors(true);
    $x = simplexml_load_string(trim($xml), 'SimpleXMLElement', LIBXML_NONET | LIBXML_NOCDATA);
    libxml_clear_errors(); libxml_use_internal_errors($antes);
    if (!$x || !isset($x->channel)) throw new RuntimeException('La respuesta no es un canal RSS');
    $r = [];
    foreach ($x->channel->item as $i) {
        $url = trim((string)$i->link); $f = strtotime((string)$i->pubDate); $titulo = limpio((string)$i->title);
        $h = strtolower((string)parse_url($url, PHP_URL_HOST));
        if (!$f || $titulo === '' || !str_starts_with($url, 'https://') || ($h !== $dominio && !str_ends_with($h, ".$dominio"))) continue;
        $e = preg_replace('/\s*(The post .+ (appeared first|first appeared) on .+|La entrada .+ se publicó primero en .+|Leer más.*|\[?(…|\.\.\.|&hellip;)\]?)$/u', '', limpio((string)$i->description));
        $r[] = ['titulo' => mb_strimwidth($titulo, 0, 160, '…'), 'extracto' => $e, 'url' => $url, 'fecha' => date('Y-m-d', min($f, time()))];
    }
    return $r;
}
/** @param array<string,string> $urls @return array<string,array{0:int,1:string}> */
function descargar(array $urls): array {
    $m = curl_multi_init(); $c = []; $r = [];
    foreach ($urls as $k => $u) {
        $c[$k] = curl_init($u);
        curl_setopt_array($c[$k], [CURLOPT_RETURNTRANSFER => true, CURLOPT_FOLLOWLOCATION => true, CURLOPT_MAXREDIRS => 3, CURLOPT_PROTOCOLS => CURLPROTO_HTTPS, CURLOPT_REDIR_PROTOCOLS => CURLPROTO_HTTPS,
            CURLOPT_CONNECTTIMEOUT => 8, CURLOPT_TIMEOUT => 20, CURLOPT_ENCODING => '', CURLOPT_USERAGENT => 'VenezuelaEnElMapa/1.0']);
        curl_multi_add_handle($m, $c[$k]);
    }
    do { curl_multi_exec($m, $vivos); if ($vivos) curl_multi_select($m, 1); } while ($vivos);
    foreach ($c as $k => $x) { $r[$k] = [(int)curl_getinfo($x, CURLINFO_RESPONSE_CODE), (string)curl_multi_getcontent($x)]; curl_multi_remove_handle($m, $x); }
    return $r;
}
/** @param null|callable(string):void $contar recibe cada decisión, para la prueba desde la terminal */
function actualizarNoticias(?callable $bajar = null, ?callable $contar = null, bool $guardar = true): int {
    $pausados = lista(ajuste('canales_pausados') ?? '[]'); $estado = lista(ajuste('canales_estado') ?? '[]');
    $activos = array_diff_key(CANALES, array_flip($pausados));
    $bajadas = ($bajar ?? 'descargar')(array_map(fn($c) => $c[1], $activos));
    $limite = date('Y-m-d', strtotime('-' . CANAL_DIAS . ' days')); $total = 0;
    $titulos = array_column(filas('SELECT titulo FROM noticias WHERE fecha>=?', [date('Y-m-d', strtotime('-20 days'))]), 'titulo');
    foreach ($activos as $id => [$medio, $canal]) {
        [$codigo, $xml] = $bajadas[$id] ?? [0, ''];
        $e = ['visto' => ahora(), 'nuevas' => 0, 'falla' => ''] + ($estado[$id] ?? []);
        try {
            if ($codigo !== 200) throw new RuntimeException($codigo ? "El medio respondió con el código $codigo" : 'El medio no respondió');
            $porDia = [];
            foreach (leerCanal($xml, preg_replace('/^www\./', '', parse_url($canal, PHP_URL_HOST))) as $n) {
                $tema = $n['fecha'] < $limite ? null : temaTurismo($n['titulo'], $n['extracto']);
                if ($contar) $contar(($tema ? "SÍ  [$tema] " : 'no  ') . "$medio · {$n['fecha']} · {$n['titulo']}");
                if (!$tema || valor('SELECT 1 FROM noticias WHERE url=?', [$n['url']])) continue;
                $porDia[$n['fecha']] ??= (int)valor('SELECT count(*) FROM noticias WHERE canal=? AND fecha=?', [$id, $n['fecha']]);
                if ($porDia[$n['fecha']] >= CANAL_CUPO || array_filter($titulos, fn($t) => mismaNoticia($t, $n['titulo']))) continue;
                $porDia[$n['fecha']]++; $titulos[] = $n['titulo']; $e['nuevas']++; $total++;
                if ($guardar) insertar('noticias', ['titulo' => $n['titulo'], 'resumen' => recortar($n['extracto'], 200), 'fuente' => $medio, 'url' => $n['url'], 'fecha' => $n['fecha'],
                    'vence' => date('Y-m-d', strtotime("{$n['fecha']} +30 days")), 'categoria' => $tema, 'lugar' => lugarDeNoticia("{$n['titulo']} {$n['extracto']}", $n['url']), 'canal' => $id]);
            }
        } catch (RuntimeException $x) { $e['falla'] = $x->getMessage(); if ($contar) $contar("FALLA  $medio · {$e['falla']}"); }
        $estado[$id] = $e;
    }
    if ($guardar) {
        ajuste('canales_estado', aJson($estado));
        q("DELETE FROM noticias WHERE canal<>'' AND fecha<?", [date('Y-m-d', strtotime('-1 year'))]);
    }
    return $total;
}
