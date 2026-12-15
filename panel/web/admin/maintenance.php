<?php
// Private CLI maintenance or inclusion from the panel. No public job endpoint.
$scheduled = PHP_SAPI === "cli" && !isset($view);
if ($scheduled) {
    date_default_timezone_set("America/Caracas");
    $file = dirname(__DIR__, 2) . "/.vem-pulsove/guia.sqlite";
    if (!is_file($file)) {
        fwrite(STDERR, "Sin instalación activa.\n");
        exit(1);
    }
    $db = new PDO("sqlite:" . $file, null, null, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    ]);
    $db->exec("PRAGMA busy_timeout=4000");
}
if (!isset($db)) {
    exit();
}
function maintainGuide($db, $date, $now)
{
    $db->exec(
        "CREATE TABLE IF NOT EXISTS tasks(slug TEXT,kind TEXT,item TEXT,due TEXT,PRIMARY KEY(slug,kind,item))",
    );
    $day90 = date("Y-m-d", strtotime($date . " -90 days"));
    $week = date("Y-m-d", strtotime($date . " +7 days"));
    $db->beginTransaction();
    try {
        $execute = function ($sql, ...$args) use ($db) {
            $st = $db->prepare($sql);
            $st->execute($args);
        };
        $execute(
            "UPDATE stays SET state='Vencida' WHERE state='Pendiente' AND (deadline<=? OR start<?)",
            $now,
            $date,
        );
        $execute(
            "UPDATE stays SET contact='' WHERE contact<>'' AND end<?",
            $day90,
        );
        $execute(
            "UPDATE inbox SET contact='' WHERE contact<>'' AND stamp<?",
            $day90,
        );
        $execute(
            "DELETE FROM inbox WHERE stamp<? AND NOT(kind='opinion' AND state='Aprobada')",
            $day90,
        );
        $execute("DELETE FROM leads WHERE created<?", $day90);
        $execute("DELETE FROM limits WHERE until<?", $now);
        // Regenerate derived work queues; no deletion of source records.
        $execute("DELETE FROM tasks");
        $execute(
            "INSERT INTO tasks SELECT slug,'Confirmación pendiente',id,start FROM stays WHERE state='Pendiente'",
        );
        $execute(
            "INSERT INTO tasks SELECT slug,'Llegada próxima',id,start FROM stays WHERE state='Confirmada' AND start BETWEEN ? AND ?",
            $date,
            $week,
        );
        $execute(
            "INSERT INTO tasks SELECT slug,'Saldo pendiente',id,start FROM stays s WHERE state='Confirmada' AND end>=? AND total>(SELECT COALESCE(sum(delta),0) FROM receipts WHERE stay=s.id)",
            $date,
        );
        $execute(
            "INSERT INTO tasks SELECT slug,'Revisar devolución',id,end FROM stays s WHERE state='Cancelada' AND (SELECT COALESCE(sum(delta),0) FROM receipts WHERE stay=s.id)>0",
        );
        $execute(
            "INSERT INTO tasks SELECT slug,'Revisar plan',uid,expires FROM partners WHERE expires<=?",
            $week,
        );
        $execute(
            "INSERT INTO tasks SELECT area,'Revisar campaña',id,end FROM entries WHERE kind='anuncio' AND live=1 AND end<>'' AND end<=?",
            $week,
        );
        $execute(
            "INSERT INTO tasks SELECT slug,'Consulta nueva',id,stamp FROM inbox WHERE kind='consulta' AND state='Nueva'",
        );
        $db->commit();
    } catch (Throwable $e) {
        $db->rollBack();
        throw $e;
    }
}
if ($scheduled) {
    maintainGuide($db, date("Y-m-d"), time());
    echo "Mantenimiento completado.\n";
    exit();
}
