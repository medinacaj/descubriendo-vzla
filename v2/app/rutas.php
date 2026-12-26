<?php
declare(strict_types=1);
function atender(): void {
    header("Content-Security-Policy: default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'self'; form-action 'self'");
    header('X-Content-Type-Options: nosniff');
    header('Referrer-Policy: strict-origin-when-cross-origin');
    header('Permissions-Policy: geolocation=(self), camera=(), microphone=()');
    header_remove('X-Powered-By');
    ini_set('display_errors', '0');
    $ruta = rawurldecode(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?: '/');
    if (BASE && str_starts_with($ruta, BASE)) $ruta = substr($ruta, strlen(BASE)) ?: '/';
    try {
        if (!str_ends_with($ruta, '/') && !str_contains(basename($ruta), '.') && !esPost()) ir("$ruta/" . (($_SERVER['QUERY_STRING'] ?? '') ? '?' . $_SERVER['QUERY_STRING'] : ''), 301);
        header('Cache-Control: ' . (preg_match('~^/(panel|seguimiento|anunciar|reservar|contribuir)/~', $ruta) ? 'no-store, private' : 'no-cache'));
        if (str_starts_with($ruta, '/panel/')) { atenderPanel($ruta); return; }
        foreach (rutasPublicas() as $patron => $f) if (preg_match("~^$patron$~", $ruta, $m)) { $f(...array_slice($m, 1)); return; }
        throw new NoEncontrado();
    } catch (NoEncontrado) {
        error(404, 'No encontramos esta página', 'Puede que el lugar haya cambiado de dirección o que el anuncio ya no esté vigente.');
    } catch (SinPermiso) {
        error(403, 'Tu cuenta no tiene acceso a esta sección', 'Pide a administración que revise tu perfil.');
    } catch (Aviso $e) {
        if (http_response_code() === 200) http_response_code(422);
        error(http_response_code(), 'No pudimos completar la acción', $e->getMessage());
    } catch (Throwable $e) {
        error_log((string)$e);
        error(500, 'Algo falló de nuestro lado', 'Vuelve a intentarlo en unos minutos.');
    }
}
function error(int $codigo, string $titulo, string $texto): void {
    while (ob_get_level()) ob_end_clean();
    http_response_code($codigo);
    pagina('error', compact('titulo', 'texto'), ['titulo' => $titulo, 'indexar' => false]);
}
