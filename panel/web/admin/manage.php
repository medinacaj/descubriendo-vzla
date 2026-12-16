<?php
if (empty($user)) {
    exit();
}
$slug = $_GET["slug"] ?? "";
if (!is_string($slug) || !preg_match('/^[a-z0-9-]{0,150}$/D', $slug)) {
    stop("Identificador inválido");
}
if (
    $partner &&
    !in_array($view, ["studio", "records"], true) &&
    $slug !== $assignment["slug"]
) {
    stop("Acceso restringido", 403);
}
if ($view === "studio") {
    header(
        "Content-Security-Policy: default-src 'self'; img-src 'self' data: blob:; frame-ancestors 'none'; base-uri 'none'; object-src 'none'; form-action 'self'",
    );
    echo '<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="csrf" content="' .
        h($_SESSION["csrf"]) .
        '"><title>Venezuela en el Mapa · Catálogo</title><link rel="stylesheet" href="studio.css?v=261215"><body><div id="app"' .
        ($owner && is_file(__DIR__ . "/aportes.php") ? " data-inbox" : "") .
        '>Cargando catálogo…</div><script src="editor.js?v=261215"></script><script src="studio.js?v=261216b"></script></body></html>';
    exit();
}
if ($view === "records" && $partner) {
    $key = $assignment["slug"];
    $mine = (records() + baseRecords())[$key] ?? null;
    if (!$mine || ($mine["_status"] ?? "") === "trash") {
        stop("Ficha retirada", 403);
    }
    jsonOut([
        "items" => (object) [$key => $mine],
        "owner" => false,
        "partner" => true,
    ]);
}
if ($view === "records") {
    jsonOut([
        "items" => records() + baseRecords(),
        "owner" => $owner,
        "stats" => run(
            "SELECT slug,sum(n) total FROM guide_stats GROUP BY slug ORDER BY total DESC LIMIT 20",
        )->fetchAll(),
    ]);
}
if ($view === "previous") {
    jsonOut(
        run(
            "SELECT rev,stamp,mode,body FROM editions WHERE slug=? ORDER BY rev DESC LIMIT 30",
            $slug,
        )->fetchAll(),
    );
}
if ($view === "proof") {
    $img = run(
        "SELECT data FROM library WHERE id=? AND slug=?",
        valKey(),
        $slug,
    )->fetchColumn();
    if (!$img) {
        stop("Sin imagen", 404);
    }
    header("Content-Type: image/webp");
    exit($img);
}
function valKey()
{
    return is_string($_GET["key"] ?? null) ? $_GET["key"] : "";
}
if (!$post || $view !== "write" || !$slug) {
    exit();
}
if ($action === "upload") {
    $f = $_FILES["photo"] ?? null;
    if (
        !$f ||
        $f["error"] ||
        $f["size"] > 3000000 ||
        !is_uploaded_file($f["tmp_name"])
    ) {
        stop("Revisa el tamaño del archivo");
    }
    if (
        !function_exists("imagewebp") ||
        !function_exists("imagecreatefromwebp")
    ) {
        stop("Falta GD con WebP en el servidor");
    }
    $dim = @getimagesize($f["tmp_name"]);
    if (
        !$dim ||
        $dim[2] !== IMAGETYPE_WEBP ||
        $dim[0] > 1800 ||
        $dim[1] > 1800
    ) {
        stop("Formato no válido");
    }
    $im = @imagecreatefromwebp($f["tmp_name"]);
    if (!$im) {
        stop("Foto no válida");
    }
    ob_start();
    imagewebp($im, null, 85);
    $bytes = ob_get_clean();
    if (!$bytes) {
        stop("No se pudo procesar");
    }
    $key = bin2hex(random_bytes(16));
    $q = $db->prepare("INSERT INTO library VALUES(?,?,?)");
    $q->bindValue(1, $key);
    $q->bindValue(2, $slug);
    $q->bindValue(3, $bytes, PDO::PARAM_LOB);
    $q->execute();
    jsonOut(["key" => $key]);
}
if ($action !== "commit") {
    stop("Acción incorrecta");
}
$mode = val("mode", 10);
if (
    !in_array($mode, ["draft", "live", "trash"], true) ||
    (!$owner && $mode !== "draft")
) {
    stop("Solo administración puede publicar", 403);
}
$input = json_decode(val("data", 250000), true);
if (!is_array($input)) {
    stop("Datos inválidos");
}
function txt($s, $max = 500)
{
    if (!is_string($s) || strlen($s) > $max) {
        stop("Revisa texto o longitud");
    }
    return trim($s);
}
$d = ["id" => $slug];
$base = baseRecords()[$slug] ?? [];
$d["mapOnly"] = !empty($base["mapOnly"]);
foreach (["original", "credit", "rights"] as $k) {
    $d[$k] = $base[$k] ?? ($k === "rights" ? [] : "");
}
foreach (
    explode(
        " ",
        "title kind region town summary description reviewed access hours rates evidence subtype address phone website email services policies checkin checkout tags lat lon seo meta nearby cuisine menu schedule duration difficulty transport video operator municipality currency",
    )
    as $k
) {
    $d[$k] = txt(
        $input[$k] ?? "",
        in_array($k, [
            "description",
            "evidence",
            "policies",
            "services",
            "menu",
        ])
            ? 15000
            : 1800,
    );
}
foreach (["title", "kind", "region"] as $k) {
    if (!$d[$k]) {
        stop("Faltan datos básicos");
    }
}
// El campo de texto subtype se conserva para detalles de las fichas antiguas.
if ($d["kind"] === "Hospedaje" && array_key_exists("stayTypes", $input)) {
    $types = $input["stayTypes"];
    if (!is_array($types) || count($types) > 4 || ($mode === "live" && !$types)) {
        stop("Revisa los tipos de hospedaje");
    }
    $d["stayTypes"] = [];
    foreach ($types as $type) {
        if (!in_array($type, ["posada", "hotel", "campo", "otro"], true)) {
            stop("Tipo de hospedaje desconocido");
        }
        if (!in_array($type, $d["stayTypes"], true)) {
            $d["stayTypes"][] = $type;
        }
    }
}
foreach (["website", "video"] as $k) {
    if ($d[$k] && !urlOK($d[$k])) {
        stop("Usa enlaces HTTPS");
    }
}
foreach (["lat" => 90, "lon" => 180] as $k => $limit) {
    if (
        $d[$k] !== "" &&
        (!is_numeric($d[$k]) || abs((float) $d[$k]) > $limit)
    ) {
        stop("Coordenadas inválidas");
    }
}
$d["featured"] = !empty($input["featured"]);
foreach (
    [
        "rooms" => ["name", "capacity", "price", "amenities", "album"],
        "gallery" => ["key", "album", "alt", "credit"],
        "sources" => ["label", "url"],
    ]
    as $field => $keys
) {
    $rows = $input[$field] ?? [];
    if (!is_array($rows) || count($rows) > 100) {
        stop("Revisa el número de elementos");
    }
    $d[$field] = [];
    foreach ($rows as $row) {
        $out = [];
        foreach ($keys as $key) {
            $out[$key] = txt($row[$key] ?? "", 1500);
        }
        if (
            $field === "gallery" &&
            (!$out["credit"] ||
                !$out["alt"] ||
                !run(
                    "SELECT 1 FROM library WHERE slug=? AND id=?",
                    $slug,
                    $out["key"],
                )->fetchColumn())
        ) {
            stop("Revisa crédito, imagen y descripción");
        }
        if (
            $field === "sources" &&
            !urlOK($out["url"]) &&
            !in_array(
                $out["url"],
                array_column($base["sources"] ?? [], "url"),
                true,
            )
        ) {
            stop("Fuente inválida");
        }
        if (
            $field === "rooms" &&
            (!$out["name"] ||
                !ctype_digit($out["capacity"]) ||
                (int) $out["capacity"] < 1 ||
                ($out["price"] !== "" && !validAmount($out["price"])))
        ) {
            stop("Revisa habitación, capacidad o tarifa");
        }
        if ($field === "rooms") {
            $out["price"] = str_replace(",", ".", $out["price"]);
        }
        $d[$field][] = $out;
    }
}
if ($mode === "live" && (!$d["description"] || !$d["sources"])) {
    stop("Para publicar incluye descripción y fuente");
}
$rev = (int) val("rev", 12);
$db->exec("BEGIN IMMEDIATE");
if (
    (int) run(
        "SELECT MAX(rev) FROM editions WHERE slug=?",
        $slug,
    )->fetchColumn() !== $rev
) {
    $db->exec("ROLLBACK");
    stop("Versión desactualizada. Recarga el catálogo.", 409);
}
run(
    "INSERT INTO editions VALUES(?,?,?,?,?,?)",
    $slug,
    $rev + 1,
    json_encode($d, JSON_THROW_ON_ERROR),
    $mode,
    $user["id"],
    date("Y-m-d H:i"),
);
audit("Catálogo $slug · $mode");
$db->exec("COMMIT");
jsonOut(["rev" => $rev + 1]);
