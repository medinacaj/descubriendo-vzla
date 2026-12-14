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
