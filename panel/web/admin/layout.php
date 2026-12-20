<?php
if (empty($owner)) {
    exit();
}
$sections = json_decode(
    file_get_contents(__DIR__ . "/layout.json"),
    true,
    512,
    JSON_THROW_ON_ERROR,
);
// Mantener textos históricos sin ofrecer controles de elementos retirados.
foreach (array_keys($sections) as $label) {
    if (preg_match('/^Carrusel [1-3]$/', $label)) unset($sections[$label]);
}
// En una actualización parcial, el índice y los textos de la instalación
// pueden ser de versiones distintas. Mantener solo los campos visibles.
$homePath = dirname(__DIR__) . "/index.html";
if (is_readable($homePath)) {
    $homeHtml = file_get_contents($homePath);
    if (str_contains($homeHtml, 'class="home-guide"')) {
        $sections["Portada"] = [];
        preg_match_all('/<(h[12]|p)\b[^>]* data-vem="(b[a-f0-9]{16})"[^>]*>([^<>]+)<\/\1>/u', $homeHtml, $homeFields, PREG_SET_ORDER);
        foreach ($homeFields as [, $tag, $key, $value]) {
            if ($key === "b" . substr(hash("sha256", "Portada" . $tag . $value), 0, 16)) {
                $sections["Portada"][$key] = html_entity_decode($value, ENT_QUOTES | ENT_HTML5, "UTF-8");
            }
        }
    }
}
// Tras una actualización parcial, conservar los registros del editor sin
// mostrar campos que ya no tienen destino en estas dos páginas públicas.
foreach (["/explorar/", "/privacidad/"] as $scope) {
    $path = dirname(__DIR__) . $scope . "index.html";
    if (!isset($sections[$scope]) || !is_readable($path)) continue;
    $html = file_get_contents($path);
    if (!$html || !str_contains($html, "data-vem=")) continue;
    $visible = [];
    preg_match_all('/<(h[12]|p)\b[^>]* data-vem="(b[a-f0-9]{16})"[^>]*>([^<>]+)<\/\1>/u', $html, $fields, PREG_SET_ORDER);
    foreach ($fields as [, $tag, $key, $value]) {
        if ($key === "b" . substr(hash("sha256", $scope . $tag . $value), 0, 16)) {
            $visible[$key] = html_entity_decode($value, ENT_QUOTES | ENT_HTML5, "UTF-8");
        }
    }
    if ($visible) $sections[$scope] = $visible;
}
$name = $_GET["section"] ?? "Portada";
if (!is_string($name) || !isset($sections[$name])) {
    stop("Sección inválida");
}
if ($post) {
    if ($action !== "blocks") {
        stop("Acción no válida");
    }
    $values = [];
    foreach ($sections[$name] as $key => $v) {
        $values[$key] = val($key, 5000, true);
    }
    $db->beginTransaction();
    foreach ($values as $key => $v) {
        if ($v === "" || $v === $sections[$name][$key]) {
            run("DELETE FROM blocks WHERE k=?", $key);
        } else {
            run("INSERT OR REPLACE INTO blocks VALUES(?,?)", $key, $v);
        }
    }
    audit("Actualización de textos · " . $name);
    $db->commit();
    go("/admin/?v=layout&section=" . rawurlencode($name) . "&ok=1");
}
page("Portada y textos");
echo '<a href="/admin/">← Panel</a><nav>';
foreach ($sections as $n => $v) {
    echo '<a href="?v=layout&amp;section=' .
        rawurlencode($n) .
        '">' .
        h($n) .
        "</a>";
}
echo "</nav><h2>" .
    h($name) .
    "</h2><p>Vacía un campo para recuperar su texto original. Las etiquetas idénticas de una sección se comparten. Las modificaciones se publican al guardar.</p>";
if (isset($_GET["ok"])) {
    echo "<p>Textos publicados</p>";
}
$current = run("SELECT k,v FROM blocks")->fetchAll(PDO::FETCH_KEY_PAIR);
echo '<form method="post">';
csrf();
foreach ($sections[$name] as $key => $v) {
    echo "<label>" .
        h($v) .
        '<textarea name="' .
        h($key) .
        '">' .
        h($current[$key] ?? $v) .
        "</textarea></label>";
}
echo '<button name="action" value="blocks">Publicar textos</button></form></main>';
exit();
