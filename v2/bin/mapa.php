<?php
/** Genera app/datos/mapa.json: contornos simplificados de los territorios. Solo hace falta si cambia la cartografía. */
const ANCHO = 100, OESTE = 73.6, NORTE = 12.45, TOL = 0.011;
$geo = json_decode(file_get_contents(__DIR__ . '/../../content/maps/states.geojson'), true);
$fijos = ['Distrito Capital' => [-67.32, 11.02], 'La Guaira' => [-66.62, 11.06], 'Dependencias Federales' => [-66.2, 11.88],
    'Nueva Esparta' => [-63.99, 11.33], 'Carabobo' => [-68.0, 10.2], 'Aragua' => [-67.5, 10.08], 'Miranda' => [-66.3, 10.2]];

function distancia(array $p, array $a, array $b): float {
    [$dx, $dy] = [$b[0] - $a[0], $b[1] - $a[1]];
    $l = $dx * $dx + $dy * $dy;
    $t = $l ? max(0, min(1, (($p[0] - $a[0]) * $dx + ($p[1] - $a[1]) * $dy) / $l)) : 0;
    return hypot($p[0] - $a[0] - $t * $dx, $p[1] - $a[1] - $t * $dy);
}
function simplificar(array $p): array {
    $n = count($p);
    if ($n < 3) return $p;
    [$max, $i] = [0, 0];
    for ($k = 1; $k < $n - 1; $k++) if (($d = distancia($p[$k], $p[0], $p[$n - 1])) > $max) [$max, $i] = [$d, $k];
    if ($max <= TOL) return [$p[0], $p[$n - 1]];
    return array_merge(array_slice(simplificar(array_slice($p, 0, $i + 1)), 0, -1), simplificar(array_slice($p, $i)));
}
function dentro(float $x, float $y, array $r): bool {
    $c = false;
    for ($i = 0, $j = count($r) - 1; $i < count($r); $j = $i++)
        if (($r[$i][1] > $y) !== ($r[$j][1] > $y) && $x < ($r[$j][0] - $r[$i][0]) * ($y - $r[$i][1]) / ($r[$j][1] - $r[$i][1]) + $r[$i][0]) $c = !$c;
    return $c;
}
$proy = fn($q) => [round(($q[0] + OESTE) * ANCHO, 1), round((NORTE - $q[1]) * ANCHO * 1.009, 1)];
$slug = fn($s) => str_replace(' ', '-', strtolower(iconv('UTF-8', 'ASCII//TRANSLIT', strtr($s, ['á'=>'a','é'=>'e','í'=>'i','ó'=>'o','ú'=>'u']))));
$salida = [];
foreach ($geo['features'] as $f) {
    $nombre = $f['properties']['name'] ?? null;
    if (!$nombre) continue; // Isla de Aves queda fuera del encuadre
    if ($nombre === 'Vargas') $nombre = 'La Guaira';
    $g = $f['geometry'];
    $anillos = $g['type'] === 'MultiPolygon' ? array_merge(...$g['coordinates']) : $g['coordinates'];
    usort($anillos, fn($a, $b) => count($b) - count($a));
    $d = ''; $xs = $ys = [];
    foreach ($anillos as $r) {
        $m = intdiv(count($r), 2);
        $s = array_merge(array_slice(simplificar(array_slice($r, 0, $m + 1)), 0, -1), simplificar(array_slice($r, $m)));
        if (count($s) < 4) $s = $r;
        $pts = array_map($proy, array_slice($s, 0, -1));
        foreach ($pts as $q) { $xs[] = $q[0]; $ys[] = $q[1]; }
        $d .= 'M' . implode('L', array_map(fn($q) => "$q[0] $q[1]", $pts)) . 'Z';
    }
    $caja = [min($xs), min($ys), max($xs) - min($xs), max($ys) - min($ys)];
    if (isset($fijos[$nombre])) $centro = $proy($fijos[$nombre]);
    else { // punto interior más alejado del borde
        $r = $anillos[0]; [$mejor, $centro] = [-1, null];
        $lx = array_column($r, 0); $ly = array_column($r, 1);
        for ($i = 1; $i < 30; $i++) for ($j = 1; $j < 30; $j++) {
            $x = min($lx) + (max($lx) - min($lx)) * $i / 30; $y = min($ly) + (max($ly) - min($ly)) * $j / 30;
            if (!dentro($x, $y, $r)) continue;
            $min = INF;
            foreach ($r as $q) $min = min($min, hypot($q[0] - $x, $q[1] - $y));
            if ($min > $mejor) [$mejor, $centro] = [$min, $proy([$x, $y])];
        }
    }
    $salida[$slug($nombre)] = compact('nombre', 'd', 'caja', 'centro');
}
ksort($salida);
$ctx = json_decode(file_get_contents(__DIR__ . '/../../scripts/atlas/context.json'), true);
$ciudades = array_map(fn($c) => ['n' => $c[2], 'p' => $proy($c), 'r' => $c[3]], $ctx['cities']);
file_put_contents(__DIR__ . '/../app/datos/mapa.json', json_encode(['estados' => $salida, 'ciudades' => $ciudades], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
echo count($salida), ' territorios, ', filesize(__DIR__ . '/../app/datos/mapa.json'), " bytes\n";
