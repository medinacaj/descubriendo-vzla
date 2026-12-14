<?php
if (!isset($db)) {
    exit();
}
$db->exec("CREATE TABLE IF NOT EXISTS blocks(k TEXT PRIMARY KEY,v TEXT);
CREATE TABLE IF NOT EXISTS editions(slug TEXT,rev INTEGER,body TEXT,mode TEXT,author INTEGER,stamp TEXT,PRIMARY KEY(slug,rev));
CREATE TABLE IF NOT EXISTS original_places(slug TEXT PRIMARY KEY,body TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS library(id TEXT PRIMARY KEY,slug TEXT,data BLOB);
CREATE TABLE IF NOT EXISTS guide_stats(slug TEXT,day TEXT,metric TEXT,n INTEGER,PRIMARY KEY(slug,day,metric));");
if ($view === "blocks") {
    jsonOut(
        (object) run("SELECT k,v FROM blocks")->fetchAll(PDO::FETCH_KEY_PAIR),
    );
}
function records($public = false)
{
    $where = $public ? "WHERE mode!='draft'" : "";
    $items = [];
    foreach (
        run(
            "SELECT e.* FROM editions e JOIN (SELECT slug,max(rev) m FROM editions $where GROUP BY slug) v ON e.slug=v.slug AND e.rev=v.m",
        )
        as $r
    ) {
        $d = json_decode($r["body"], true);
        if ($public && $r["mode"] === "trash") {
            $d = ["id" => $r["slug"], "removed" => true];
        }
        if (!$public) {
            $d["_rev"] = $r["rev"];
            $d["_status"] = $r["mode"];
        }
        $items[$r["slug"]] = $d;
    }
    return $items;
}
function baseRecords()
{
    global $db;
    if (!run("SELECT 1 FROM original_places LIMIT 1")->fetchColumn()) {
        $all = json_decode(
            file_get_contents(__DIR__ . "/base.json"),
            true,
            512,
            JSON_THROW_ON_ERROR,
        );
        if (count($all) !== 313) {
            stop("Catálogo incompleto", 503);
        }
        $db->beginTransaction();
        $q = $db->prepare("INSERT OR IGNORE INTO original_places VALUES(?,?)");
        foreach ($all as $key => $value) {
            $q->execute([
                $key,
                json_encode(
                    $value,
                    JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE,
                ),
            ]);
        }
        $db->commit();
    }
    $all = [];
    foreach (run("SELECT * FROM original_places") as $row) {
        $all[$row["slug"]] = json_decode(
            $row["body"],
            true,
            512,
            JSON_THROW_ON_ERROR,
        );
    }
    return $all;
}
if ($view === "count" && $post) {
    $k = val("slug", 150);
    $what = val("metric", 15);
    if (
        !in_array($what, ["visit", "contact"], true) ||
        !isset((records(true) + baseRecords())[$k])
    ) {
        stop("Sin ficha", 404);
    }
    run(
        "INSERT INTO guide_stats VALUES(?,?,?,1) ON CONFLICT(slug,day,metric) DO UPDATE SET n=n+1",
        $k,
        $today,
        $what,
    );
    exit();
}
if ($view === "changes") {
    jsonOut((object) records(true));
}
if ($view === "directory") {
    jsonOut((object) (records(true) + baseRecords()));
}
if ($view === "picture") {
    $key = $_GET["key"] ?? "";
    if (!is_string($key) || !preg_match('/^[a-f0-9]{32}$/D', $key)) {
        stop("Imagen inválida", 404);
    }
    $slug = run("SELECT slug FROM library WHERE id=?", $key)->fetchColumn();
    if (!$slug) {
        stop("Sin imagen", 404);
    }
    $live = run(
        "SELECT body FROM editions WHERE slug=? AND mode='live' AND rev=(SELECT MAX(rev) FROM editions WHERE slug=? AND mode!='draft')",
        $slug,
        $slug,
    )->fetchColumn();
    $allowed = false;
    foreach (json_decode($live ?: "{}", true)["gallery"] ?? [] as $p) {
        if ($p["key"] === $key) {
            $allowed = true;
        }
    }
    if (!$allowed) {
        stop("Sin imagen", 404);
    }
    header("Content-Type: image/webp");
    exit(run("SELECT data FROM library WHERE id=?", $key)->fetchColumn());
}
