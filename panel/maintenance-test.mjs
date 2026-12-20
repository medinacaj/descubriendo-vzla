import { loadNodeRuntime } from "@php-wasm/node";
import { PHP } from "@php-wasm/universal";
import assert from "node:assert/strict";
import fs from "node:fs";

// La única base disponible aquí es la de prueba en el sistema virtual de test.mjs.
export async function checkMaintenance(php) {
  const db = "/home/.vem-pulsove/guia.sqlite";
  const script = "/home/web/admin/maintenance.php";
  async function execute(code) {
    const result = await php.run({
      code:
        "<?php date_default_timezone_set('America/Caracas'); $db = new PDO('sqlite:" +
        db +
        "'); " +
        code,
    });
    assert.equal(result.errors, "");
    return result.text;
  }
  await execute(`
    $db->prepare("UPDATE leads SET created=?")->execute([date('Y-m-d', strtotime('-91 days'))]);
    $db->exec("UPDATE ad_orders SET state='review',ref='ENSAYO',instructions='Prueba',receipt='imagen'");
    $db->exec("UPDATE stays SET state='Pendiente',deadline=1 WHERE id=3");
    $db->prepare("UPDATE stays SET start=?, end=? WHERE id=1")
       ->execute([date('Y-m-d', strtotime('-93 days')),date('Y-m-d', strtotime('-91 days'))]);
    $db->prepare("UPDATE inbox SET stamp=?")->execute([date('Y-m-d', strtotime('-91 days'))]);
  `);
  for (let pass = 0; pass < 2; pass++) {
    const cli = new PHP(
      await loadNodeRuntime("8.2", {
        emscriptenOptions: { processId: 2 + pass },
      }),
    );
    cli.mkdir("/home/.vem-pulsove");
    cli.mkdir("/home/web/admin");
    cli.writeFile(script, fs.readFileSync("preview/admin/maintenance.php"));
    cli.writeFile(db, php.readFileAsBuffer(db));
    const response = await cli.cli(["php", script]);
    assert.equal(await response.exitCode, 0);
    assert.match(await response.stdoutText, /Mantenimiento completado/);
    php.writeFile(db, cli.readFileAsBuffer(db));
    const report = await execute(`
      $queries = [
        "SELECT count(*) FROM ad_orders WHERE state='expired' AND ref IS NULL AND lead_id IS NULL AND secret IS NULL AND receipt IS NULL AND instructions IS NULL",
        "SELECT count(*) FROM stays WHERE id=1 AND contact=''",
        "SELECT count(*) FROM stays WHERE id=2 AND contact<>''",
        "SELECT count(*) FROM stays WHERE id=3 AND state='Vencida'",
        "SELECT count(*) FROM inbox WHERE kind='opinion' AND state='Aprobada' AND contact=''",
        "SELECT count(*) FROM inbox WHERE kind='consulta'",
        "SELECT count(*) FROM receipts WHERE stay=1",
        "SELECT count(*) FROM tasks WHERE kind='Saldo pendiente' AND item='2'",
        "SELECT count(*) FROM tasks WHERE kind='Confirmación pendiente'"
      ];
      echo json_encode(array_map(fn($q) => (int)$db->query($q)->fetchColumn(), $queries));
    `);
    assert.deepEqual(JSON.parse(report), [1, 1, 1, 1, 1, 0, 2, 1, 0]);
  }
  console.log(
    "OK PHP CLI dos veces, vencimiento, retención, opiniones, pagos y tareas",
  );
}
