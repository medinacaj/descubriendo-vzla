<?php
if (!isset($db, $partner)) {
    exit();
}
$db->exec("CREATE TABLE IF NOT EXISTS units(id INTEGER PRIMARY KEY,slug TEXT NOT NULL,room TEXT NOT NULL,label TEXT NOT NULL,active INTEGER DEFAULT 1,UNIQUE(slug,label));
CREATE TABLE IF NOT EXISTS stays(id INTEGER PRIMARY KEY,unit INTEGER NOT NULL,slug TEXT NOT NULL,room TEXT NOT NULL,start TEXT NOT NULL,end TEXT NOT NULL,pax INTEGER,total INTEGER,contact TEXT,lookup TEXT UNIQUE,state TEXT,created INTEGER,deadline INTEGER);
CREATE INDEX IF NOT EXISTS dates ON stays(unit,state,start,end);
CREATE TABLE IF NOT EXISTS receipts(id INTEGER PRIMARY KEY,stay INTEGER,delta INTEGER,reference TEXT,actor INTEGER,stamp TEXT,UNIQUE(stay,reference));
CREATE TABLE IF NOT EXISTS stay_events(id INTEGER PRIMARY KEY,stay INTEGER,event TEXT,actor INTEGER,stamp TEXT);");
function stayLog($key, $message)
{
    global $user;
    run(
        "INSERT INTO stay_events(stay,event,actor,stamp) VALUES(?,?,?,?)",
        $key,
        $message,
        $user["id"] ?? null,
        date("Y-m-d H:i"),
    );
}
function cashUSD($n)
{
    return "USD " . number_format($n / 100, 2, ",", ".");
}
function validAmount($v)
{
    return preg_match('/^\d{1,7}(?:[.,]\d{1,2})?$/D', $v) === 1;
}
function cents($v)
{
    if (!validAmount($v)) {
        return 0;
    }
    $num = explode(".", str_replace(",", ".", $v));
    return 100 * (int) $num[0] + (int) str_pad($num[1] ?? "", 2, "0");
}
function choices($place)
{
    if (
        ($place["kind"] ?? "") !== "Hospedaje" ||
        strtoupper($place["currency"] ?? "" ?: "USD") !== "USD"
    ) {
        return [];
    }
    $rooms = [];
    $seen = [];
    foreach ($place["rooms"] as $room) {
        $n = $room["name"];
        if (isset($seen[$n])) {
            unset($rooms[$n]);
            continue;
        }
        $seen[$n] = true;
        if (cents($room["price"]) > 0) {
            $rooms[$n] = $room;
        }
    }
    return $rooms;
}
// Leer la tarifa y la capacidad publicadas dentro de la transacción de escritura.
function currentQuote($slug, $name, $qty, $nights)
{
    $rooms = choices((records(true) + baseRecords())[$slug] ?? []);
    if (!isset($rooms[$name]) || $qty > (int) $rooms[$name]["capacity"]) {
        return 0;
    }
    return cents($rooms[$name]["price"]) * $nights;
}
function occupied($unit, $a, $b)
{
    return run(
        "SELECT 1 FROM stays WHERE unit=? AND state='Confirmada' AND start<? AND end>?",
        $unit,
        $b,
        $a,
    )->fetchColumn();
}
function balanceOf($key)
{
    return (int) run(
        "SELECT COALESCE(SUM(delta),0) FROM receipts WHERE stay=?",
        $key,
    )->fetchColumn();
}
function showStay($r)
{
    $paid = balanceOf($r["id"]);
    echo "<h2>" .
        h($r["room"]) .
        " · " .
        h($r["state"]) .
        "</h2><p>" .
        h(
            $r["slug"] .
                " · " .
                $r["start"] .
                " → " .
                $r["end"] .
                " · " .
                $r["pax"] .
                ((int) $r["pax"] === 1 ? " huésped" : " huéspedes"),
        ) .
        "</p><p>Importe acordado " .
        cashUSD($r["total"]) .
        " · Pagos netos verificados " .
        cashUSD($paid) .
        "</p>";
    if ($r["state"] === "Cancelada" && $paid) {
        echo "<p>Revisar devolución directa con el hospedaje según sus condiciones.</p>";
    }
    if ($r["state"] === "Confirmada") {
        echo "<strong>Saldo " . cashUSD($r["total"] - $paid) . "</strong>";
    }
    if ($r["state"] === "Pendiente") {
        echo "<p>La solicitud vence el " .
            date("Y-m-d H:i", $r["deadline"]) .
            " (Caracas). Todavía no hay una habitación asignada. No pagues hasta confirmar.</p>";
    }
}
function stayForm($key)
{
    echo '<form method="post">';
    csrf();
    echo '<input type="hidden" name="key" value="' . (int) $key . '">';
}
require __DIR__ . "/maintenance.php";
if ($view === "bookings" && ($owner || $partner)) {
    maintainGuide($db, $today, time());
} else {
    run(
        "UPDATE stays SET state='Vencida' WHERE state='Pendiente' AND (deadline<=? OR start<?)",
        time(),
        $today,
    );
    run(
        "UPDATE stays SET contact='' WHERE contact<>'' AND end<?",
        date("Y-m-d", strtotime("-90 days")),
    );
}
if ($view === "status") {
    page("Estado de mi solicitud");
    if ($post) {
        limitRate("lookup", 12);
        $lookup = hash("sha256", trim(val("code", 80)));
        $row = run("SELECT * FROM stays WHERE lookup=?", $lookup)->fetch();
        if ($row) {
            echo "<section>";
            showStay($row);
            echo "</section>";
        } else {
            echo "<p>Código no reconocido.</p>";
        }
    }
    stayForm(0);
    echo '<label>Código privado<input type="password" name="code" autocomplete="off" required></label><button name="action" value="lookup">Consultar</button></form>';
    exit();
}
if ($view === "stay") {
    $place = (records(true) + baseRecords())[$topic] ?? [];
    if (($place["kind"] ?? "") !== "Hospedaje") {
        stop("Alojamiento no disponible", 404);
    }
    $rooms = choices($place);
    $a = $today;
    $b = date("Y-m-d", strtotime("+1 day"));
    $qty = 1;
    if ($post) {
        $a = val("start", 10);
        $b = val("end", 10);
        $qty = filter_var(val("qty", 3), FILTER_VALIDATE_INT);
        if (
            !day($a) ||
            !day($b) ||
            $a < $today ||
            $a > date("Y-m-d", strtotime("+2 years")) ||
            $b <= $a ||
            !$qty ||
            $qty < 1 ||
            $qty > 100
        ) {
            stop("Revisa las fechas y el número de personas.");
        }
        $days = (new DateTimeImmutable($a))->diff(new DateTimeImmutable($b))
            ->days;
        if ($days > 60) {
            stop("Máximo 60 noches.");
        }
        if ($action === "requestStay") {
            limitRate("stay", 8);
            $email = val("email", 180);
            $room = val("room", 1500);
            $expected = val("quote", 16);
            if (
                !filter_var($email, FILTER_VALIDATE_EMAIL) ||
                val("consent", 3) !== "on"
            ) {
                stop("Revisa el correo y el consentimiento.");
            }
            $db->exec("BEGIN IMMEDIATE");
            $total = currentQuote($topic, $room, $qty, $days);
            $unit = null;
            if ($total > 0 && $expected === (string) $total) {
                foreach (
                    run(
                        "SELECT id FROM units WHERE active=1 AND slug=? AND room=? ORDER BY id",
                        $topic,
                        $room,
                    )
                    as $u
                ) {
                    if (!occupied($u["id"], $a, $b)) {
                        $unit = $u["id"];
                        break;
                    }
                }
            }
            if (!$unit) {
                $db->exec("ROLLBACK");
                stop(
                    "Cambió la disponibilidad o la tarifa. Vuelve a buscar.",
                    409,
                );
            }
            $code = bin2hex(random_bytes(16));
            run(
                "INSERT INTO stays(unit,slug,room,start,end,pax,total,contact,lookup,state,created,deadline) VALUES(?,?,?,?,?,?,?,?,?,'Pendiente',?,?)",
                $unit,
                $topic,
                $room,
                $a,
                $b,
                $qty,
                $total,
                $email,
                hash("sha256", $code),
                time(),
                time() + 86400,
            );
            $key = (int) $db->lastInsertId();
            stayLog($key, "Solicitud recibida");
            $db->exec("COMMIT");
            $_SESSION["receipt"] = $code;
            go("/admin/?v=stay&slug=" . $topic . "&received=1");
        }
    }
    page($place["title"]);
    if (isset($_GET["received"]) && isset($_SESSION["receipt"])) {
        echo "<section><h2>Solicitud recibida</h2><p>Guarda este código privado. Se muestra una sola vez.</p><code>" .
            h($_SESSION["receipt"]) .
            '</code><p>El hospedaje dispone de hasta 24 horas para confirmar. No se ha realizado ningún cargo.</p><a href="?v=status">Consultar estado</a></section>';
        unset($_SESSION["receipt"]);
        exit();
    }
    echo '<p>Pago directo al hospedaje tras confirmar. Aquí no se procesan pagos. <a href="?v=status">Consultar una solicitud</a></p>';
    stayForm(0);
    echo '<div class="grid"><label>Llegada<input required type="date" name="start" min="' .
        $today .
        '" value="' .
        $a .
        '"></label><label>Salida<input required type="date" name="end" min="' .
        $today .
        '" value="' .
        $b .
        '"></label><label>Personas<input required type="number" name="qty" min="1" max="100" value="' .
        $qty .
        '"></label></div><button name="action" value="searchStay">Ver disponibilidad</button></form>';
    if ($post) {
        $available = [];
        foreach (
            run("SELECT * FROM units WHERE slug=? AND active=1", $topic)
            as $u
        ) {
            $n = $u["room"];
            if (
                isset($rooms[$n]) &&
                $rooms[$n]["capacity"] >= $qty &&
                !occupied($u["id"], $a, $b)
            ) {
                $available[$n] = ($available[$n] ?? 0) + 1;
            }
        }
        if (!$available) {
            echo '<section>Sin unidades habilitadas para estas fechas y capacidad. <a href="?v=opinar&amp;tipo=consulta&amp;slug=' .
                h($topic) .
                '">Consultar al establecimiento</a></section>';
        }
        foreach ($available as $name => $count) {
            $total = cents($rooms[$name]["price"]) * $days;
            stayForm(0);
            echo "<h2>" .
                h($name) .
                " · " .
                cashUSD($total) .
                "</h2><p>" .
                $days .
                ($days === 1 ? " noche · " : " noches · ") .
                $count .
                ($count === 1 ? " unidad disponible" : " unidades disponibles") .
                " en la guía</p><p>" .
                h($place["policies"] ?? "") .
                "</p>";
            foreach (
                [
                    "start" => $a,
                    "end" => $b,
                    "qty" => $qty,
                    "room" => $name,
                    "quote" => $total,
                ]
                as $k => $v
            ) {
                echo '<input type="hidden" name="' .
                    $k .
                    '" value="' .
                    h($v) .
                    '">';
            }
            echo '<label>Correo para coordinar<input type="email" name="email" required></label><label><input type="checkbox" name="consent" required> Autorizo compartir mi correo con el hospedaje y conservarlo hasta 90 días después de la salida. Entiendo que la solicitud no bloquea fechas.</label><button name="action" value="requestStay">Solicitar reserva</button></form>';
        }
    }
    exit();
}
if ($view !== "bookings") {
    return;
}
if (!$owner && !$partner) {
    stop("Acceso restringido", 403);
}
$mine = $partner ? $assignment["slug"] : $topic;
if ($partner && $topic !== "" && $topic !== $mine) {
    stop("Acceso restringido", 403);
}
$places = records(true) + baseRecords();
$rooms = choices($places[$mine] ?? []);
$self = "/admin/?v=bookings&slug=" . rawurlencode($mine);
if ($post) {
    $key = (int) val("key", 12);
    if ($action === "addUnit") {
        $room = val("room", 1500);
        $label = val("label", 60);
        if (!isset($rooms[$room])) {
            stop("Publica primero la habitación con tarifa en USD.");
        }
        run(
            "INSERT OR IGNORE INTO units(slug,room,label) VALUES(?,?,?)",
            $mine,
            $room,
            $label,
        );
        if (!run("SELECT changes()")->fetchColumn()) {
            stop("Nombre de unidad repetido", 409);
        }
        audit("Alta de unidad en " . $mine);
        go($self);
    }
    if ($action === "toggleUnit") {
        $u = run(
            "SELECT * FROM units WHERE id=? AND slug=?",
            $key,
            $mine,
        )->fetch();
        if (!$u) {
            stop("Acceso restringido", 403);
        }
        run(
            "UPDATE units SET active=1-active WHERE id=? AND slug=?",
            $key,
            $mine,
        );
        audit("Cambio de unidad " . $key);
        go($self);
    }
    $db->exec("BEGIN IMMEDIATE");
    $s = run("SELECT * FROM stays WHERE id=? AND slug=?", $key, $mine)->fetch();
    $rollback = function ($msg, $http = 409) use ($db) {
        $db->exec("ROLLBACK");
        stop($msg, $http);
    };
    if (!$s) {
        $rollback("Acceso restringido", 403);
    }
    if (in_array($action, ["confirmStay", "cancelStay"], true)) {
        $state = $action === "confirmStay" ? "Confirmada" : "Cancelada";
        if ($state === "Confirmada") {
            if (
                $s["state"] !== "Pendiente" ||
                $s["deadline"] <= time() ||
                $s["start"] < $today
            ) {
                $rollback("Solicitud vencida o no disponible");
            }
            $nights = (new DateTimeImmutable($s["start"]))->diff(
                new DateTimeImmutable($s["end"]),
            )->days;
            $total = currentQuote($mine, $s["room"], $s["pax"], $nights);
            if ($total <= 0 || $total !== (int) $s["total"]) {
                $rollback("Cambió la habitación, la capacidad o la tarifa. Revisa la ficha con el viajero antes de solicitar de nuevo.");
            }
            $unit = null;
            foreach (
                run(
                    "SELECT id FROM units WHERE slug=? AND room=? AND active=1 ORDER BY id",
                    $mine,
                    $s["room"],
                )
                as $u
            ) {
                if (!occupied($u["id"], $s["start"], $s["end"])) {
                    $unit = $u["id"];
                    break;
                }
            }
            if (!$unit) {
                $rollback(
                    "Sin disponibilidad. Otra reserva ocupa esas fechas.",
                );
            }
            run(
                "UPDATE stays SET state='Confirmada',unit=? WHERE id=?",
                $unit,
                $key,
            );
        } else {
            if (
                !in_array($s["state"], ["Pendiente", "Confirmada"], true) ||
                $s["end"] <= $today
            ) {
                $rollback("Estado no cancelable");
            }
            run("UPDATE stays SET state='Cancelada' WHERE id=?", $key);
        }
        stayLog($key, $state);
    } elseif (in_array($action, ["receipt", "refund"], true)) {
        $amount = cents(val("amount", 12));
        $ref = val("reference", 50);
        if (
            !$amount ||
            !preg_match('/^[A-Za-z0-9_-]{3,50}$/D', $ref) ||
            val("verified", 4) !== "on"
        ) {
            $rollback("Verifica importe y referencia", 400);
        }
        $paid = balanceOf($key);
        $delta = $action === "receipt" ? $amount : -$amount;
        if (
            ($delta > 0 && $s["state"] !== "Confirmada") ||
            $paid + $delta < 0 ||
            $paid + $delta > $s["total"]
        ) {
            $rollback(
                "El movimiento supera el saldo o no corresponde al estado",
            );
        }
        run(
            "INSERT OR IGNORE INTO receipts(stay,delta,reference,actor,stamp) VALUES(?,?,?,?,?)",
            $key,
            $delta,
            $ref,
            $user["id"],
            date("Y-m-d H:i"),
        );
        if (!run("SELECT changes()")->fetchColumn()) {
            $rollback("Referencia ya registrada");
        }
        stayLog(
            $key,
            $delta > 0 ? "Cobro verificado" : "Devolución verificada",
        );
    } else {
        $rollback("Acción inválida", 400);
    }
    audit("Reserva " . $key . " · " . $action);
    $db->exec("COMMIT");
    go($self);
}
page("Reservas y pagos directos");
echo '<nav><a href="?v=desk">Bandeja</a><a href="?v=studio">Editar ficha</a></nav>';
$queue = $partner
    ? run(
        "SELECT * FROM tasks WHERE slug=? AND kind NOT IN ('Revisar plan','Revisar campaña') ORDER BY due",
        $mine,
    )
    : run("SELECT * FROM tasks ORDER BY due");
$queue = $queue->fetchAll();
echo "<details><summary>Recordatorios · " . count($queue) . "</summary>";
foreach ($queue as $task) {
    echo "<p>" .
        h(
            $task["due"] .
                " · " .
                $task["kind"] .
                " · " .
                $task["slug"] .
                " · #" .
                $task["item"],
        ) .
        "</p>";
}
echo "</details>";
if ($owner) {
    echo '<form method="get"><input type="hidden" name="v" value="bookings"><label>Establecimiento<select name="slug">';
    $labels = [];
    foreach ($places as $k => $place) {
        if (($place["kind"] ?? "") === "Hospedaje") {
            $labels[$k] = $place["title"];
        }
    }
    foreach (run("SELECT DISTINCT slug FROM stays") as $s) {
        $labels[$s["slug"]] ??= $s["slug"] . " (archivo)";
    }
    options($labels, $mine);
    echo "</select></label><button>Abrir calendario</button></form>";
}
if (!$mine) {
    exit();
}
echo "<h2>" . h($places[$mine]["title"] ?? $mine) . "</h2>";
if ($rooms) {
    stayForm(0);
    echo '<label>Tipo publicado<select name="room">';
    foreach ($rooms as $n => $r) {
        echo "<option>" . h($n) . "</option>";
    }
    echo '</select></label><label>Identificador interno único de la unidad<input name="label" maxlength="60" placeholder="Ej. Habitación 101" required></label><button name="action" value="addUnit">Habilitar unidad</button></form>';
} else {
    echo "<p>Para abrir disponibilidad publica tipos de habitación con nombres únicos y tarifa positiva en USD.</p>";
}
echo "<h2>Calendario de ocupación</h2><p>Solo las confirmaciones bloquean noches. La fecha de salida queda libre. Pausar una unidad conserva sus reservas confirmadas.</p>";
foreach (run("SELECT * FROM units WHERE slug=?", $mine) as $u) {
    stayForm($u["id"]);
    echo "<strong>" .
        h($u["label"] . " · " . $u["room"]) .
        '</strong> <button name="action" value="toggleUnit">' .
        ($u["active"] ? "Pausar" : "Habilitar") .
        "</button>";
    foreach (
        run(
            "SELECT start,end FROM stays WHERE unit=? AND state='Confirmada' AND end>? ORDER BY start",
            $u["id"],
            $today,
        )
        as $r
    ) {
        echo "<p>" . h($r["start"] . " → " . $r["end"]) . "</p>";
    }
    echo "</form>";
}
$net = run(
    "SELECT COALESCE(SUM(delta),0) FROM receipts JOIN stays ON stays.id=receipts.stay WHERE stays.slug=?",
    $mine,
)->fetchColumn();
echo "<h2>Movimientos netos · " .
    cashUSD($net) .
    "</h2><p>Registra únicamente dinero ya verificado con el establecimiento. No se realizan transferencias ni se guardan datos bancarios.</p>";
foreach (
    run(
        "SELECT * FROM stays WHERE slug=? ORDER BY (state='Pendiente') DESC,id DESC",
        $mine,
    )
    as $s
) {
    $k = $s["id"];
    echo "<section><b>Solicitud #" . $k . " · " . h($s["contact"]) . "</b>";
    showStay($s);
    if (
        in_array($s["state"], ["Pendiente", "Confirmada"], true) &&
        $s["end"] > $today
    ) {
        stayForm($k);
        if ($s["state"] === "Pendiente") {
            echo '<button name="action" value="confirmStay">Confirmar reserva</button> ';
        }
        echo '<button name="action" value="cancelStay">Cancelar reserva</button></form>';
    }
    $paid = balanceOf($k);
    if ($s["state"] === "Confirmada" || $paid > 0) {
        stayForm($k);
        echo '<div class="grid"><label>Importe USD<input name="amount" inputmode="decimal" required></label><label>Referencia interna sin datos bancarios<input name="reference" maxlength="50" required></label></div><label><input type="checkbox" required name="verified"> Comprobé el movimiento con el hospedaje</label>';
        if ($s["state"] === "Confirmada") {
            echo '<button name="action" value="receipt">Registrar pago</button> ';
        }
        if ($paid > 0) {
            echo '<button name="action" value="refund">Registrar devolución</button>';
        }
        echo "</form>";
    }
    echo "<details><summary>Historial</summary>";
    foreach (
        run("SELECT * FROM stay_events WHERE stay=? ORDER BY id", $k)
        as $e
    ) {
        echo "<p>" .
            h($e["stamp"] . " · " . $e["event"] . " · #" . $e["actor"]) .
            "</p>";
    }
    foreach (run("SELECT * FROM receipts WHERE stay=? ORDER BY id", $k) as $e) {
        echo "<p>" . h($e["reference"] . " · " . cashUSD($e["delta"])) . "</p>";
    }
    echo "</details></section>";
}
exit();
