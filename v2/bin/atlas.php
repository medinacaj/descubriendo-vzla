<?php
// php v2/bin/atlas.php · Extrae del atlas original el relieve, el globo, la geografía y las licencias como archivos que el navegador guarda.
if (PHP_SAPI !== 'cli') exit;
$repo = dirname(__DIR__, 2); $sale = dirname(__DIR__) . '/public/assets/atlas';
$js = file_get_contents("$repo/scripts/atlas/viaje.js");
foreach (['relief' => 'relieve', 'natural' => 'natural', 'globe' => 'globo'] as $k => $n) {
    if (!preg_match("/\"$k\":\"data:image\/webp;base64,([^\"]+)\"/", $js, $m)) exit("Falta la capa $k\n");
    file_put_contents("$sale/$n.webp", base64_decode($m[1]));
}
$redondear = function ($x) use (&$redondear) { return is_array($x) ? array_map($redondear, $x) : (is_float($x) ? round($x, 3) : $x); };
$geo = json_decode(file_get_contents("$repo/scripts/atlas/context.json"), true);
$claves = array_flip(array_map(fn($e) => $e['nombre'], json_decode(file_get_contents(dirname(__DIR__) . '/app/datos/mapa.json'), true)['estados']));
foreach (json_decode(file_get_contents("$repo/content/maps/states.geojson"), true)['features'] as $f) {
    if (!$n = $f['properties']['name']) continue;
    if ($n === 'Vargas') $n = 'La Guaira';
    $g = $f['geometry'];
    $geo['territories'][substr($f['properties']['iso'], 3)] = ['name' => $n, 'slug' => $claves[$n] ?? exit("Territorio sin clave: $n\n"), 'rings' => $g['type'] === 'MultiPolygon' ? array_merge(...$g['coordinates']) : $g['coordinates']];
}
ini_set('serialize_precision', '-1');
file_put_contents("$sale/geografia.json", json_encode($redondear($geo), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
preg_match('~<template id="licenses">(.*?)</template>~s', file_get_contents("$repo/scripts/atlas/index.html"), $m);
file_put_contents("$sale/LICENCIAS.txt", html_entity_decode($m[1])
    . "\nCoordenadas de localidades (localidades.json): GeoNames, https://www.geonames.org/, Creative Commons Attribution 4.0. Seleccionadas y emparejadas con el catálogo.\n");
echo implode("\n", array_map(fn($f) => basename($f) . ' ' . intdiv(filesize($f), 1024) . ' KB', glob("$sale/*"))), "\n";
