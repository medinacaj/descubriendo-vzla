<?php
// Tarea programada: php /home/USUARIO/venezuela/bin/noticias.php · Con --prueba muestra qué elegiría, sin guardar nada.
if (PHP_SAPI !== 'cli') exit;
define('PUBLICO', dirname(__DIR__) . '/public');
foreach (['nucleo', 'catalogo', 'noticias'] as $m) require_once dirname(__DIR__) . "/app/$m.php";
$prueba = in_array('--prueba', $argv, true);
echo actualizarNoticias(null, $prueba ? function (string $s) { echo $s, "\n"; } : null, !$prueba), $prueba ? " entrarían\n" : " noticias nuevas\n";
