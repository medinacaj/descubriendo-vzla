<?php
// php v2/bin/empaquetar.php [salida.zip] · Reúne la aplicación, el catálogo y las fotos en un ZIP listo para cPanel.
if (PHP_SAPI !== 'cli') exit;
$v2 = dirname(__DIR__); $repo = dirname($v2);
$salida = $argv[1] ?? "$v2/venezuela-v2.zip";
@unlink($salida);
$zip = new ZipArchive();
if ($zip->open($salida, ZipArchive::CREATE) !== true) exit("No se pudo crear $salida\n");
$meter = function (string $dir, string $en, string $patron = '~~') use ($zip): int {
    $n = 0;
    foreach (new RecursiveIteratorIterator(new RecursiveDirectoryIterator($dir, FilesystemIterator::SKIP_DOTS)) as $f) {
        $r = substr($f->getPathname(), strlen($dir) + 1);
        if (!preg_match($patron, $r)) continue;
        $zip->addFile($f->getPathname(), "venezuela/$en/$r"); $n++;
    }
    return $n;
};
$meter("$v2/app", 'app');
$meter("$v2/public", 'public');
$meter("$v2/bin", 'bin', '~^(mantenimiento\.php|noticias\.php|\.htaccess)$~');
$zip->addFile("$v2/data/.htaccess", 'venezuela/data/.htaccess'); // nunca la base ni el código de activación
$zip->addFile("$v2/README.md", 'venezuela/LEEME.md');
foreach (['places.json', 'editorial-highlights.json'] as $f) $zip->addFile("$repo/content/$f", "venezuela/app/datos/$f");
$fotos = [];
foreach (json_decode(file_get_contents("$repo/content/places.json"), true) as $p) foreach ($p['photos'] as $f) $fotos[] = basename($f['src']);
$faltan = 0;
foreach (array_unique($fotos) as $f) foreach (['', '-480', '-800'] as $t) {
    $n = preg_replace('/\.webp$/', "$t.webp", $f);
    if ($t && str_starts_with($f, 'mapa-')) continue; // los mapas solo existen en su tamaño original
    if (is_file("$repo/docs/media/$n")) $zip->addFile("$repo/docs/media/$n", "venezuela/public/media/$n"); else { $faltan++; echo "Falta $n\n"; }
}
$total = $zip->numFiles;
if (!$zip->close()) exit("No se pudo escribir $salida\n");
printf("%s: %d archivos, %.1f MB\n", $salida, $total, filesize($salida) / 1048576);
exit($faltan ? 1 : 0);
