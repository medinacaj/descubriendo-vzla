<?php
/**
 * Genera public/assets/atlas/localidades.json: coordenadas de los pueblos que nombra el catálogo.
 * Uso: php v2/bin/localidades.php cities500.json   (GeoNames, en el formato del paquete geonamescache)
 * Solo empareja nombres iguales dentro del mismo territorio. El punto señala el pueblo, nunca el sitio exacto del lugar.
 */
if (PHP_SAPI !== 'cli') exit;
$dir = dirname(__DIR__) . '/public/assets/atlas';
$n = fn(string $s): string => trim(mb_strtolower(preg_replace('/\p{Mn}/u', '', strtr($s, ['á' => 'a', 'é' => 'e', 'í' => 'i', 'ó' => 'o', 'ú' => 'u', 'ü' => 'u', 'ñ' => 'n', 'Á' => 'a', 'É' => 'e', 'Í' => 'i', 'Ó' => 'o', 'Ú' => 'u']))));
$dentro = function (float $x, float $y, array $anillos): bool {
    $d = false;
    foreach ($anillos as $r) for ($i = 0, $j = count($r) - 1; $i < count($r); $j = $i++)
        if (($r[$i][1] > $y) !== ($r[$j][1] > $y) && $x < ($r[$j][0] - $r[$i][0]) * ($y - $r[$i][1]) / ($r[$j][1] - $r[$i][1]) + $r[$i][0]) $d = !$d;
    return $d;
};
$geo = json_decode(file_get_contents("$dir/geografia.json"), true);
$indice = [];
foreach (json_decode(file_get_contents($argv[1]), true) as $c) {
    if ($c['countrycode'] !== 'VE') continue;
    foreach ($geo['territories'] as $t) if ($dentro($c['longitude'], $c['latitude'], $t['rings'])) {
        foreach (array_unique(array_map($n, [$c['name'], ...$c['alternatenames']])) as $k) {
            $propio = $n($c['name']) === $k; // el nombre principal gana a un nombre alternativo; después, la población
            $ya = $indice[$t['name']][$k] ?? null;
            if (!$ya || [$propio, $c['population']] > [$ya[0], $ya[1]['population']]) $indice[$t['name']][$k] = [$propio, $c];
        }
        break;
    }
}
$slug = array_column($geo['territories'], 'slug', 'name');
$salida = []; $fichas = 0;
foreach (json_decode(file_get_contents(dirname(__DIR__, 2) . '/content/places.json'), true) as $p) {
    $l = ($p['locality'] ?? '') ?: ($p['category'] === 'Localidades' ? $p['name'] : '');
    if (!$l || !($c = $indice[$p['region']][$n($l)][1] ?? null)) continue;
    $salida[$slug[$p['region']] . '|' . $n($l)] = [round($c['longitude'], 4), round($c['latitude'], 4), $l];
    $fichas++;
}
ksort($salida);
file_put_contents("$dir/localidades.json", json_encode($salida, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
printf("%d pueblos para %d fichas\n", count($salida), $fichas);
