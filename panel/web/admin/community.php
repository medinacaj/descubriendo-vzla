<?php
if (!isset($db, $ready)) {
    exit();
}
$db->exec("CREATE TABLE IF NOT EXISTS partners(uid INTEGER PRIMARY KEY,slug TEXT NOT NULL,plan TEXT,expires TEXT);
CREATE TABLE IF NOT EXISTS inbox(id INTEGER PRIMARY KEY,kind TEXT,slug TEXT,contact TEXT,body TEXT,arrival TEXT,departure TEXT,qty INTEGER,stars INTEGER,state TEXT,stamp TEXT);
CREATE INDEX IF NOT EXISTS inbox_dest ON inbox(slug,kind,state);");
$partner = $user && $user["role"] === "partner";
if ($partner) {
    $assignment = run(
        "SELECT * FROM partners WHERE uid=?",
        $user["id"],
    )->fetch();
}
if ($partner && empty($assignment)) {
    stop("Cuenta sin asignación", 403);
}
$topic = $_GET["slug"] ?? "";
if (!is_string($topic) || strlen($topic) > 150) {
    stop("Ficha inválida");
}
require __DIR__ . "/stays.php";
$allowedTopics = [
    "consulta" => "Consulta de alojamiento",
    "opinion" => "Opinión de viajero",
    "reclamo" => "Reclamar establecimiento",
    "correccion" => "Proponer corrección",
];
if ($view === "opinar" || $view === "reviews") {

    $target = (records(true) + baseRecords())[$topic] ?? null;
    if (!$target || !empty($target["removed"])) {
        stop("Ficha no disponible", 404);
    }
    if ($view === "reviews") {
        jsonOut(
            run(
                "SELECT body,stars,stamp FROM inbox WHERE kind='opinion' AND state='Aprobada' AND slug=? ORDER BY id DESC LIMIT 30",
                $topic,
            )->fetchAll(),
        );
    }
    $type = $_GET["tipo"] ?? "";
    if (
        !is_string($type) ||
        !isset($allowedTopics[$type]) ||
        ($type === "consulta" && $target["kind"] !== "Hospedaje")
    ) {
        stop("Tipo inválido");
    }
    $booking = $type === "consulta";
    $review = $type === "opinion";
    if ($post) {
        limitRate("inbox", 6);
        $mail = val("email", 180);
        if (
            !filter_var($mail, FILTER_VALIDATE_EMAIL) ||
            val("consent", 4) !== "on"
        ) {
            stop("Revisa el correo y el consentimiento");
        }
        $a = $booking ? val("arrival", 10) : "";
        $b = $booking ? val("departure", 10) : "";
        $n = $booking ? (int) val("qty", 3) : 0;
        $stars = $review ? (int) val("stars", 1) : 0;
        if (
            $booking &&
            (!day($a) ||
                !day($b) ||
                $a < $today ||
                $b <= $a ||
                $n < 1 ||
                $n > 100)
        ) {
            stop("Comprueba las fechas y huéspedes");
        }
        if ($review && ($stars < 1 || $stars > 5)) {
            stop("Puntuación incorrecta");
        }
        run(
            "INSERT INTO inbox(kind,slug,contact,body,arrival,departure,qty,stars,state,stamp) VALUES(?,?,?,?,?,?,?,?,'Nueva',?)",
            $type,
            $topic,
            $mail,
            val("body", 1800),
            $a,
            $b,
            $n,
            $stars,
            $today,
        );
        go("/admin/?v=opinar&tipo=" . $type . "&slug=" . $topic . "&ok=1");
    }
    page($allowedTopics[$type]);
    echo "<h2>" . h($target["title"]) . "</h2>";
    if (isset($_GET["ok"])) {
        exit(
            '<p>Recibido para revisión. No se ha confirmado ninguna reserva ni realizado ningún cargo.</p><a href="/directorio/">Volver al directorio</a>'
        );
    }
    ?><form method="post"><?php csrf(); ?>
 <label>Correo privado<input required type="email" name="email"></label>
 <?php if (
     $booking
 ) { ?><label>Llegada<input type="date" name="arrival" min="<?= $today ?>" required></label><label>Salida<input type="date" name="departure" min="<?= $today ?>" required></label><label>Huéspedes<input type="number" name="qty" min="1" max="100" required></label><p>Esta solicitud no bloquea fechas ni confirma una reserva.</p><?php } ?>
 <?php if (
     $review
 ) { ?><label>Valoración de 1 a 5<input type="number" min="1" max="5" name="stars" required></label><?php } ?>
 <label>Mensaje sin información sensible<textarea name="body" required maxlength="600"></textarea></label>
 <label><input type="checkbox" required name="consent"> Autorizo a la guía a conservar mi correo hasta 90 días para gestionar esta solicitud. <?= $review
     ? "Mi valoración y texto podrán publicarse sin mi correo."
     : ($booking
         ? "La guía podrá compartir la consulta y mi correo con el gestor asignado del hospedaje."
         : "") ?></label>
 <button name="action" value="inquiry">Enviar para revisión</button></form></main><?php exit();
}
if (
    $partner &&
    !in_array(
        $view,
        ["studio", "records", "proof", "write", "previous", "desk"],
        true,
    ) &&
    $action !== "logout"
) {
    go("/admin/?v=desk");
}
run(
    "UPDATE inbox SET contact='' WHERE stamp<? AND contact<>''",
    date("Y-m-d", strtotime("-90 days")),
);
if ($view !== "desk" || !$user) {
    return;
}
if (!$owner && !$partner) {
    stop("Acceso restringido", 403);
}
run(
    "UPDATE inbox SET contact='' WHERE stamp<? AND contact<>''",
    date("Y-m-d", strtotime("-90 days")),
);
run(
    "DELETE FROM inbox WHERE stamp<? AND NOT(kind='opinion' AND state='Aprobada')",
    date("Y-m-d", strtotime("-90 days")),
);
$statusList = [
    "Nueva",
    "En gestión",
    "Respondida",
    "Cerrada",
    "Rechazada",
    "Aprobada",
];
if ($post) {
    if ($action === "assign" && $owner) {
        $dest = val("dest", 150);
        $place = (records(true) + baseRecords())[$dest] ?? null;
        $name = val("name", 48);
        $pass = val("pass", 72);
        $plan = val("plan", 30);
        $end = val("end", 10);
        if (
            !$place ||
            !empty($place["removed"]) ||
            !day($end) ||
            !preg_match('/^[a-zA-Z0-9_.-]{3,48}$/D', $name) ||
            strlen($pass) < 14 ||
            run("SELECT id FROM users WHERE name=?", $name)->fetch()
        ) {
            stop("Revisa usuario, clave, fecha o destino");
        }
        $db->beginTransaction();
        run(
            "INSERT INTO users(name,hash,role) VALUES(?,?,'partner')",
            $name,
            password_hash($pass, PASSWORD_DEFAULT),
        );
        run(
            "INSERT INTO partners VALUES(?,?,?,?)",
            $db->lastInsertId(),
            $dest,
            $plan,
            $end,
        );
        audit("Gestor asignado a " . $dest);
        $db->commit();
    } elseif ($action === "lock" && $owner) {
        run(
            "UPDATE users SET enabled=1-enabled WHERE role='partner' AND id=?",
            $id,
        );
        audit("Cambio de acceso de gestor " . $id);
    } elseif ($action === "handle") {
        $in = run("SELECT * FROM inbox WHERE id=?", $id)->fetch();
        $status = val("state", 32);
        if (
            !$in ||
            !in_array($status, $statusList, true) ||
            ($partner &&
                ($in["kind"] !== "consulta" ||
                    $in["slug"] !== $assignment["slug"])) ||
            ($status === "Aprobada" && $in["kind"] !== "opinion")
        ) {
            stop("Cambio no permitido", 403);
        }
        run("UPDATE inbox SET state=? WHERE id=?", $status, $id);
        audit("Bandeja " . $id . " · " . $status);
    } else {
        stop("Acción no permitida", 403);
    }
    go("/admin/?v=desk");
}
page($partner ? "Mi establecimiento" : "Solicitudes y propietarios");
echo '<nav><a href="/admin/?v=bookings">Reservas y pagos</a><a href="/admin/?v=studio">Editar catálogo</a>' .
    ($owner ? '<a href="/admin/">Panel principal</a>' : "") .
    '</nav><form method="post" action="/admin/">';
csrf();
echo '<button name="action" value="logout">Salir</button></form>';
if ($owner) {

    echo "<details><summary>Actividad del directorio · últimos 30 días</summary>";
    foreach (
        run(
            "SELECT slug,metric,SUM(n) total FROM guide_stats WHERE day>=? GROUP BY slug,metric ORDER BY total DESC LIMIT 50",
            date("Y-m-d", strtotime("-29 days")),
        )
        as $g
    ) {
        echo "<p>" .
            h(
                $g["slug"] .
                    " · " .
                    ($g["metric"] === "visit"
                        ? "Vistas"
                        : "Clics de contacto") .
                    " · " .
                    $g["total"],
            ) .
            "</p>";
    }
    echo "<small>Conteos agregados. Pueden incluir repeticiones y tráfico automatizado.</small></details>";
    ?><details><summary>Asignar gestor tras verificar su identidad</summary><form method="post"><?php csrf(); ?><label>Ficha<select name="dest"><?php foreach (
    records(true) + baseRecords()
    as $key => $r
) {
    if (empty($r["removed"])) {
        echo '<option value="' . h($key) . '">' . h($r["title"]) . "</option>";
    }
} ?></select></label><label>Usuario<input name="name" required></label><label>Contraseña inicial<input type="password" name="pass" minlength="14" required></label><label>Plan registrado manualmente<select name="plan"><option>Gratuito</option><option>Profesional</option><option>Premium</option></select></label><label>Fecha de revisión del plan<input type="date" name="end" required></label><button name="action" value="assign">Crear acceso</button></form></details>
 <?php foreach (
     run(
         "SELECT users.id,name,enabled,slug,plan,expires FROM users JOIN partners ON users.id=partners.uid",
     )
     as $r
 ) {
     echo '<form method="post" action="?v=desk&amp;id=' . $r["id"] . '">';
     csrf();
     echo h(
         $r["name"] .
             " · " .
             $r["slug"] .
             " · " .
             $r["plan"] .
             " · " .
             $r["expires"],
     ) .
         '<button name="action" value="lock">' .
         ($r["enabled"] ? "Suspender" : "Habilitar") .
         "</button></form>";
 }
} else {
    echo "<p>" . h($assignment["slug"] . " · " . $assignment["plan"]) . "</p>";
}
$cases = $partner
    ? run(
        "SELECT * FROM inbox WHERE kind='consulta' AND slug=? ORDER BY id DESC LIMIT 100",
        $assignment["slug"],
    )
    : run("SELECT * FROM inbox ORDER BY id DESC LIMIT 100");
echo "<h2>Bandeja · últimas 100</h2>";
foreach ($cases as $r) {
    echo "<section><h3>" .
        h($allowedTopics[$r["kind"]] . " · " . $r["slug"]) .
        "</h3><p>" .
        h($r["stamp"] . " · " . $r["contact"]) .
        "</p><p>" .
        h($r["body"]) .
        "</p>";
    if ($r["qty"]) {
        echo "<p>" .
            h(
                $r["arrival"] .
                    " → " .
                    $r["departure"] .
                    " · " .
                    $r["qty"] .
                    " huéspedes",
            ) .
            "</p>";
    }
    if ($r["stars"]) {
        echo "<p>" . h($r["stars"]) . "/5</p>";
    }
    echo '<form method="post" action="?v=desk&amp;id=' . $r["id"] . '">';
    csrf();
    echo '<select name="state">';
    foreach ($statusList as $s) {
        if ($s !== "Aprobada" || $r["kind"] === "opinion") {
            echo "<option " .
                ($s === $r["state"] ? "selected" : "") .
                ">" .
                h($s) .
                "</option>";
        }
    }
    echo '</select><button name="action" value="handle">Actualizar</button></form></section>';
}
exit();
