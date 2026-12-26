<?php
declare(strict_types=1);
define('PUBLICO', __DIR__);
// Con el servidor de desarrollo de PHP: archivos estáticos y fotografías del repositorio.
if (PHP_SAPI === 'cli-server') {
    $_SERVER['SCRIPT_NAME'] = '/index.php';
    $f = rawurldecode(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH));
    if (!str_contains($f, '..')) {
        if (is_file(__DIR__ . $f) && !str_ends_with($f, '.php')) return false;
        if (preg_match('~^/media/[\w.-]+\.webp$~', $f) && is_file($m = __DIR__ . '/../../docs' . $f)) { header('Content-Type: image/webp'); readfile($m); exit; }
    }
}
$app = dirname(__DIR__) . '/app';
foreach (['nucleo', 'catalogo', 'comercio', 'reservas', 'noticias', 'componentes', 'publico', 'panel', 'rutas'] as $m) require_once "$app/$m.php";
atender();
