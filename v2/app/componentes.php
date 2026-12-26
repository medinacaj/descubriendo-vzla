<?php
declare(strict_types=1);
/** Piezas de interfaz que comparten varias vistas. */
function color(string $categoria): string { return CATEGORIAS[$categoria][1] ?? '#396499'; }
/** Los hospedajes sin foto llevan una ilustración, siempre rotulada para que nadie la tome por el sitio real. */
function dibujoHospedaje(array $l): ?string {
    if ($l['categoria'] !== 'Hospedaje' || fotoDe($l)) return null;
    return array_values(array_intersect($l['tipos'] ?? [], ['posada', 'hotel', 'campo']))[0] ?? 'posada';
}
function imagenLugar(array $l, string $sizes = '(max-width:600px) 92vw, 380px', bool $primero = false): string {
    if ($f = fotoDe($l)) return etiquetaFoto($f, $sizes, $primero);
    if ($d = dibujoHospedaje($l)) return '<img src="' . u("/assets/arte/$d.svg") . '" alt="" loading="lazy" decoding="async">';
    return '<img src="' . u("/contorno/{$l['estado']}.svg") . '" alt="" loading="lazy" decoding="async">';
}
function donde(array $l): string { return implode(', ', array_unique(array_filter([$l['localidad'], estados()[$l['estado']]]))); }
function tarjeta(array $l): string {
    $f = fotoDe($l);
    return '<article class="tarjeta"><a href="' . u("/lugares/{$l['id']}/") . '"><figure>' . imagenLugar($l) . (dibujoHospedaje($l) ? '<small>Ilustración</small>' : '') . '</figure><h3>' . h($l['nombre']) . '</h3></a><p class="donde"><i style="--c:' . color($l['categoria']) . '"></i>'
        . h($l['categoria']) . ' · ' . h(donde($l)) . '</p><p>' . h(frase($l)) . '</p>' . ($f ? '<small>Foto: <a href="' . h($f['origen']) . '" rel="noopener">' . h($f['autor']) . '</a>, ' . h($f['licencia']) . '</small>' : '') . '</article>';
}
function anuncioTarjeta(array $a): string {
    return '<article class="tarjeta anuncio"><a href="' . u("/negocios/{$a['id']}/") . '"><figure>' . ($a['foto'] ? '<img src="' . u("/imagen/{$a['foto']}.webp") . '" alt="Foto de ' . h($a['negocio']) . '" loading="lazy">'
        : '<img src="' . u("/contorno/{$a['territorio']}.svg") . '" alt="">') . '</figure><h3>' . h($a['negocio']) . '</h3></a><p class="donde">' . ($a['plan'] === 'gratis' ? '' : '<b class="publi">Publicidad</b> ')
        . h($a['sector']) . ' · ' . h($a['localidad']) . ', ' . h(estados()[$a['territorio']]) . '</p><p>' . h(mb_strimwidth($a['descripcion'], 0, 130, '…')) . '</p><p class="ir" aria-hidden="true">Ver negocio ' . svg('flecha') . '</p></article>';
}
function bloquePatrocinio(string $espacio, string $titulo = 'Negocios que apoyan esta guía'): string {
    if (!$p = patrocinios($espacio)) return '';
    foreach ($p as $a) medir('anuncio_visto', (string)$a['id']);
    return '<section class="franja"><h2>' . h($titulo) . '</h2><div class="rejilla">' . implode('', array_map('anuncioTarjeta', $p)) . '</div></section>';
}
/** Campo de formulario con etiqueta, ayuda y el valor que la persona ya había escrito. */
function campo(string $k, string $rotulo, string $tipo = 'text', array $o = []): string {
    $v = is_string($_POST[$k] ?? null) && $tipo !== 'password' ? $_POST[$k] : (string)($o['valor'] ?? '');
    $id = 'c-' . $k; $attr = '';
    foreach (array_diff_key($o, array_flip(['valor', 'ayuda', 'opciones', 'vacio'])) as $a => $b) $attr .= $b === false ? '' : ($b === true ? " $a" : " $a=\"" . h($b) . '"');
    if (!empty($o['ayuda'])) $attr .= " aria-describedby=\"$id-a\"";
    if ($tipo === 'area') $c = "<textarea id=\"$id\" name=\"$k\" rows=\"5\"$attr>" . h($v) . '</textarea>';
    elseif ($tipo === 'lista') {
        $c = "<select id=\"$id\" name=\"$k\"$attr>" . (isset($o['vacio']) ? '<option value="">' . h($o['vacio']) . '</option>' : '');
        foreach ($o['opciones'] as $x => $n) $c .= '<option value="' . h($x) . '"' . ((string)$x === $v ? ' selected' : '') . '>' . h($n) . '</option>';
        $c .= '</select>';
    } else $c = "<input id=\"$id\" name=\"$k\" type=\"$tipo\"" . ($tipo === 'file' ? '' : ' value="' . h($v) . '"') . "$attr>";
    return "<div class=\"campo\"><label for=\"$id\">" . h($rotulo) . "</label>$c" . (!empty($o['ayuda']) ? "<small id=\"$id-a\">" . h($o['ayuda']) . '</small>' : '') . '</div>';
}
function casilla(string $k, string $texto, bool $marcada = false, string $valor = '1'): string {
    $m = isset($_POST[$k]) || $marcada;
    return '<label class="casilla"><input type="checkbox" name="' . h($k) . '" value="' . h($valor) . '"' . ($m ? ' checked' : '') . '><span>' . $texto . '</span></label>';
}
function mensajeError(): string { return isset($GLOBALS['falla']) ? '<p class="falla" role="alert" tabindex="-1">' . h($GLOBALS['falla']) . '</p>' : ''; }
/** Ejecuta el envío y, si algo no cuadra, deja el motivo para mostrarlo junto al formulario. */
function alEnviar(callable $f): mixed {
    if (!esPost()) return null;
    try { validarEnvio(); return $f(); }
    catch (Aviso $e) { $GLOBALS['falla'] = $e->getMessage(); if (http_response_code() === 200) http_response_code(422); return null; }
}
