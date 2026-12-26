<?php
declare(strict_types=1);
/** Configuración, base de datos y utilidades compartidas. */
date_default_timezone_set('America/Caracas');
mb_internal_encoding('UTF-8');

define('DATOS', getenv('VEM_DATOS') ?: dirname(__DIR__) . '/data');
define('BASE', rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '/')), '/'));

/** Error previsto que se muestra a la persona. */
class Aviso extends RuntimeException {}
class NoEncontrado extends RuntimeException {}
class SinPermiso extends RuntimeException {}

const CATEGORIAS = [
    'Naturaleza' => ['naturaleza', '#2c7954'], 'Cultura' => ['cultura', '#894f95'], 'Localidades' => ['localidades', '#7c6449'],
    'Hospedaje' => ['hospedaje', '#bb4b1b'], 'Gastronomía' => ['gastronomia', '#b43445'], 'Negocios y servicios' => ['negocios', '#396499'],
];
const EXPERIENCIAS = ['playas' => 'Playas', 'montanas' => 'Montañas', 'parques' => 'Parques'];
const TIPOS_HOSPEDAJE = ['posada' => 'Posadas', 'hotel' => 'Hoteles', 'campo' => 'Fincas y estancias', 'otro' => 'Otros'];
const PLANES = ['gratis' => 'Gratuito', 'destacado' => 'Destacado', 'premium' => 'Premium', 'patrocinador' => 'Patrocinador'];
const LICENCIAS = ['CC0 1.0', 'CC BY 2.0', 'CC BY 3.0', 'CC BY 4.0', 'CC BY-SA 2.0', 'CC BY-SA 3.0', 'CC BY-SA 4.0', 'Dominio público', 'Autorización del titular'];

function h(mixed $s): string { return htmlspecialchars((string)$s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }
function u(string $ruta = '/'): string { return BASE . $ruta; }
function recurso(string $f): string { return u('/assets/' . $f) . '?v=' . (@filemtime(PUBLICO . '/assets/' . $f) ?: 1); }
function hoy(): string { return date('Y-m-d'); }
function ahora(): string { return date('Y-m-d H:i:s'); }
function normal(string $s): string {
    return trim(strtr(mb_strtolower($s), ['á'=>'a','é'=>'e','í'=>'i','ó'=>'o','ú'=>'u','ü'=>'u','ñ'=>'n']));
}
function slug(string $s): string { return trim(preg_replace('/[^a-z0-9]+/', '-', normal($s)), '-'); }
function lista(?string $j): array { return $j ? (json_decode($j, true) ?: []) : []; }
function aJson(mixed $v): string { return json_encode($v, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR); }
function fecha(string $f, bool $anio = true): string {
    $m = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
    $t = strtotime($f);
    return date('j', $t) . ' de ' . $m[date('n', $t) - 1] . ($anio ? ' de ' . date('Y', $t) : '');
}
function dinero(?int $c, ?string $moneda = 'USD'): string { return $c === null ? 'A convenir' : number_format($c / 100, 2, ',', '.') . ' ' . $moneda; }
function centavos(string $s): int {
    $s = str_replace(',', '.', trim($s));
    if (!preg_match('/^\d{1,8}(\.\d{1,2})?$/', $s)) throw new Aviso('Escribe el importe solo con números, por ejemplo 45,50.');
    return (int)round((float)$s * 100);
}
function cuenta(int $n, string $uno, string $varios): string { return $n . ' ' . ($n === 1 ? $uno : $varios); }

/** En el paquete, los datos van en app/datos. En el repositorio se leen de content/, la única fuente. */
function fuente(string $f): string { return is_file($p = __DIR__ . "/datos/$f") ? $p : dirname(__DIR__, 2) . "/content/$f"; }

function db(): PDO {
    static $db;
    if ($db) return $db;
    if (!is_dir(DATOS)) mkdir(DATOS, 0700, true);
    $db = new PDO('sqlite:' . DATOS . '/venezuela.sqlite', null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]);
    $db->exec('PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON;');
    $esquema = md5(implode('|', array_map(fn($f) => filesize($f) . filemtime($f), [__DIR__ . '/esquema.sql', __DIR__ . '/catalogo.php', fuente('places.json')])));
    $hay = (bool)$db->query("SELECT 1 FROM sqlite_master WHERE name='ajustes'")->fetch();
    if (!$hay || $db->query("SELECT valor FROM ajustes WHERE clave='esquema'")->fetchColumn() !== $esquema) {
        $db->exec('PRAGMA journal_mode=WAL');
        $db->exec(file_get_contents(__DIR__ . '/esquema.sql'));
        require_once __DIR__ . '/catalogo.php';
        tx(fn() => importarCatalogo($esquema), $db);
    }
    return $db;
}
function tx(callable $f, ?PDO $db = null): mixed {
    $db ??= db();
    $db->exec('BEGIN IMMEDIATE');
    try { $r = $f(); $db->exec('COMMIT'); return $r; }
    catch (Throwable $e) { $db->exec('ROLLBACK'); throw $e; }
}
function q(string $sql, array $p = []): PDOStatement { $s = db()->prepare($sql); $s->execute($p); return $s; }
function filas(string $sql, array $p = []): array { return q($sql, $p)->fetchAll(); }
function fila(string $sql, array $p = []): ?array { return q($sql, $p)->fetch() ?: null; }
function valor(string $sql, array $p = []): mixed { return q($sql, $p)->fetchColumn(); }
function insertar(string $tabla, array $d): int {
    q("INSERT INTO $tabla(" . implode(',', array_keys($d)) . ') VALUES(' . implode(',', array_fill(0, count($d), '?')) . ')', array_values($d));
    return (int)db()->lastInsertId();
}
function ajuste(string $k, ?string $nuevo = null): ?string {
    if ($nuevo !== null) q('INSERT INTO ajustes VALUES(?,?) ON CONFLICT(clave) DO UPDATE SET valor=excluded.valor', [$k, $nuevo]);
    return ($v = valor('SELECT valor FROM ajustes WHERE clave=?', [$k])) === false ? null : $v;
}
function anotar(string $objeto, string $accion, ?string $actor = null): void {
    insertar('historial', ['objeto' => $objeto, 'actor' => $actor ?? (usuario()['nombre'] ?? 'Sistema'), 'accion' => $accion, 'creado' => ahora()]);
}
function medir(string $tipo, string $clave): void {
    if (preg_match('/bot|crawl|spider|preview|facebookexternal/i', $_SERVER['HTTP_USER_AGENT'] ?? 'bot')) return;
    q('INSERT INTO metricas VALUES(?,?,?,1) ON CONFLICT DO UPDATE SET n=n+1', [hoy(), $tipo, $clave]);
}

/* Sesión, formularios y permisos */
function sesion(): void {
    if (session_status() === PHP_SESSION_ACTIVE) return;
    $https = ($_SERVER['HTTPS'] ?? '') === 'on' || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';
    session_name($https ? '__Host-vem2' : 'vem2');
    session_set_cookie_params(['path' => '/', 'secure' => $https, 'httponly' => true, 'samesite' => 'Lax']);
    ini_set('session.use_strict_mode', '1');
    session_start();
    if (isset($_SESSION['uid']) && ($_SESSION['visto'] ?? 0) < time() - 1800) { $_SESSION = []; session_regenerate_id(true); }
    $_SESSION['visto'] = time();
    $_SESSION['ficha'] ??= bin2hex(random_bytes(16));
}
function usuario(): ?array {
    if (session_status() !== PHP_SESSION_ACTIVE || !isset($_SESSION['uid'])) return null;
    static $u = [];
    return $u[$_SESSION['uid']] ??= fila('SELECT id,correo,nombre,rol,lugar_id FROM usuarios WHERE id=? AND activo=1', [$_SESSION['uid']]);
}
function exigir(string ...$roles): array {
    $usuario = usuario();
    if (!$usuario) ir('/panel/entrar/');
    if ($roles && !in_array($usuario['rol'], $roles, true)) throw new SinPermiso();
    return $usuario;
}
function campoSesion(): string { sesion(); return '<input type="hidden" name="_f" value="' . h($_SESSION['ficha']) . '">'; }
function esPost(): bool { return ($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST'; }
function validarEnvio(): void {
    sesion();
    if (!is_string($_POST['_f'] ?? null) || !hash_equals($_SESSION['ficha'], $_POST['_f'])) throw new Aviso('La página estuvo abierta mucho tiempo. Vuelve a enviar el formulario.');
}
/** Ventanas de 15 minutos por origen. La dirección se guarda como huella con una clave propia de la instalación. */
function limitar(string $que, int $max): void {
    $sal = ajuste('sal') ?? ajuste('sal', bin2hex(random_bytes(16)));
    $v = intdiv(time(), 900);
    $clave = $que . ':' . hash_hmac('sha256', $_SERVER['REMOTE_ADDR'] ?? '', $sal);
    q('INSERT INTO limites VALUES(?,?,1) ON CONFLICT DO UPDATE SET n=n+1', [$clave, $v]);
    if (valor('SELECT n FROM limites WHERE clave=? AND ventana=?', [$clave, $v]) > $max) {
        http_response_code(429);
        throw new Aviso('Recibimos demasiados intentos desde tu conexión. Espera 15 minutos y prueba otra vez.');
    }
}
function texto(string $k, int $min, int $max, string $rotulo): string {
    $v = is_string($_POST[$k] ?? '') ? trim(str_replace("\0", '', $_POST[$k] ?? '')) : '';
    $n = mb_strlen($v);
    if ($n < $min) throw new Aviso($n ? "$rotulo debe tener al menos $min caracteres." : "Completa el campo «{$rotulo}».");
    if ($n > $max) throw new Aviso("$rotulo admite hasta $max caracteres.");
    return $v;
}
function opcion(string $k, array $validas, string $rotulo): string {
    $v = $_POST[$k] ?? '';
    if (!is_string($v) || !in_array($v, $validas, true)) throw new Aviso("Elige una opción en «{$rotulo}».");
    return $v;
}
function enlaceHttps(string $k, string $rotulo): ?string {
    $v = texto($k, 0, 300, $rotulo);
    if ($v === '') return null;
    if (!preg_match('~^https?://~i', $v)) $v = "https://$v";
    if (!filter_var($v, FILTER_VALIDATE_URL) || !str_starts_with(strtolower($v), 'https://')) throw new Aviso("$rotulo debe ser un enlace que empiece por https://");
    return $v;
}
function telefono(string $k, string $rotulo): ?string {
    $v = preg_replace('/\D/', '', texto($k, 0, 30, $rotulo));
    if ($v === '') return null;
    if (strlen($v) < 10 || strlen($v) > 15) throw new Aviso("$rotulo necesita el código de país, por ejemplo 58 412 5550123.");
    return $v;
}
function diaValido(string $k, string $rotulo): string {
    $v = $_POST[$k] ?? '';
    $d = is_string($v) ? DateTime::createFromFormat('!Y-m-d', $v) : false;
    if (!$d || $d->format('Y-m-d') !== $v) throw new Aviso("Revisa la fecha de «{$rotulo}».");
    return $v;
}
function nuevoCodigo(): string { return strtoupper(implode('-', str_split(bin2hex(random_bytes(12)), 6))); }
function huella(string $codigo): string { return hash('sha256', preg_replace('/[^A-F0-9]/', '', strtoupper($codigo))); }

/** Vuelve a codificar la imagen: elimina metadatos y todo lo que no sean píxeles. */
function guardarImagen(string $campo, ?string $lugar, int $lado = 1600): ?string {
    $f = $_FILES[$campo] ?? null;
    if (!$f || $f['error'] === UPLOAD_ERR_NO_FILE) return null;
    if ($f['error'] !== UPLOAD_ERR_OK || $f['size'] > 6_000_000) throw new Aviso('La imagen supera el máximo de 6 MB o no terminó de subir.');
    $i = @getimagesize($f['tmp_name']);
    if (!$i || !in_array($i[2], [IMAGETYPE_JPEG, IMAGETYPE_PNG, IMAGETYPE_WEBP], true)) throw new Aviso('Usa una imagen JPG, PNG o WebP.');
    if ($i[0] * $i[1] > 24_000_000) throw new Aviso('La imagen es demasiado grande. Usa una de hasta 24 megapíxeles.');
    $o = @imagecreatefromstring(file_get_contents($f['tmp_name']));
    if (!$o) throw new Aviso('No pudimos leer la imagen. Prueba con otra copia.');
    if ($i[2] === IMAGETYPE_JPEG && function_exists('exif_read_data')) {
        $giro = [3 => 180, 6 => -90, 8 => 90][@exif_read_data($f['tmp_name'])['Orientation'] ?? 0] ?? 0;
        if ($giro) $o = imagerotate($o, $giro, 0);
    }
    $k = min(1, $lado / max(imagesx($o), imagesy($o)));
    $n = imagecreatetruecolor(max(1, (int)(imagesx($o) * $k)), max(1, (int)(imagesy($o) * $k)));
    imagefill($n, 0, 0, imagecolorallocate($n, 255, 255, 255));
    imagecopyresampled($n, $o, 0, 0, 0, 0, imagesx($n), imagesy($n), imagesx($o), imagesy($o));
    ob_start(); imagewebp($n, null, 80); $datos = ob_get_clean();
    $clave = bin2hex(random_bytes(12));
    $s = db()->prepare('INSERT INTO imagenes VALUES(?,?,?,?)');
    $s->bindValue(1, $clave); $s->bindValue(2, $lugar); $s->bindValue(3, $datos, PDO::PARAM_LOB); $s->bindValue(4, ahora());
    $s->execute();
    return $clave;
}

/* Respuestas */
function ir(string $ruta, int $codigo = 303): never {
    header('Location: ' . (preg_match('~^https://~', $ruta) ? $ruta : u($ruta)), true, $codigo);
    exit;
}
function avisar(string $m): void { sesion(); $_SESSION['aviso'] = $m; }
function sitio(): string {
    if ($s = ajuste('sitio')) return $s;
    $https = ($_SERVER['HTTPS'] ?? '') === 'on' || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';
    return ($https ? 'https://' : 'http://') . preg_replace('/[^a-z0-9.:\-]/i', '', $_SERVER['HTTP_HOST'] ?? 'localhost') . BASE;
}
function parte(string $vista, array $v = []): string {
    extract($v, EXTR_SKIP);
    ob_start();
    require __DIR__ . "/vistas/$vista.php";
    return ob_get_clean();
}
/** $p: titulo, descripcion, ruta, imagen, ld, indexar, clase */
function pagina(string $vista, array $v = [], array $p = []): void {
    $contenido = parte($vista, $v);
    echo parte(str_starts_with($vista, 'panel/') ? 'panel/marco' : 'marco', ['contenido' => $contenido, 'p' => $p]);
}
function svg(string $n): string {
    static $i = [
        'cama' => 'M2 5v15m20 0v-6H2m8 0V8h8q4 0 4 4v2M8 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0', 'megafono' => 'M3 9h5l11-5v15L8 14H3zM8 9v5m-3 0 2 6h3l-2-6m14-5v5',
        'buscar' => 'M17 17l4 4M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0', 'flecha' => 'M4 12h16m-6-6 6 6-6 6', 'cerrar' => 'M6 6l12 12M18 6 6 18', 'visto' => 'M5 12.5l4.5 4.5L19 7.5',
        'cerca' => 'M12 2v4m0 12v4M2 12h4m12 0h4M18 12a6 6 0 1 1-12 0 6 6 0 0 1 12 0', 'bajar' => 'M12 3v12m-5-5 5 5 5-5M4 20h16',
        'compartir' => 'M12 15V3m-4 4 4-4 4 4M6 11H4v10h16V11h-2', 'menu' => 'M4 7h16M4 12h16M4 17h16', 'estrella' => 'M12 3l2.7 5.8 6.3.8-4.6 4.3 1.2 6.2L12 17l-5.6 3.1 1.2-6.2L3 9.6l6.3-.8z',
    ];
    return '<svg class="i" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="' . $i[$n] . '"/></svg>';
}
