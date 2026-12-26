<?php
// Tarea programada opcional: php /home/USUARIO/venezuela/bin/mantenimiento.php
if (PHP_SAPI !== 'cli') exit;
define('PUBLICO', dirname(__DIR__) . '/public');
foreach (['nucleo', 'catalogo', 'comercio'] as $m) require_once dirname(__DIR__) . "/app/$m.php";
echo aJson(mantenimiento()), "\n";
