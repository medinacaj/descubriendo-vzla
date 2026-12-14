import { loadNodeRuntime } from "@php-wasm/node";
import { PHP } from "@php-wasm/universal";
export const php = new PHP(
  await loadNodeRuntime("8.2", { emscriptenOptions: { processId: 1 } }),
);
import fs from "node:fs";
import assert from "node:assert/strict";
const file = "/home/web/admin/index.php";
php.mkdir("/home/web/admin");
php.writeFile(
  file,
  fs.readFileSync(new URL("./web/admin/index.php", import.meta.url)),
);
php.writeFile("/home/web/admin/catalogo.json", '{"coro":"Coro"}');
for (let f of [
  "catalog.php",
  "community.php",
  "manage.php",
  "layout.php",
  "base.json",
])
  php.writeFile("/home/web/admin/" + f, fs.readFileSync("preview/admin/" + f));
let cookie = "",
  csrf = "";
async function request(query = "", data = null, https = "on") {
  const r = await php.run({
    scriptPath: file,
    protocol: https === "on" ? "https" : "http",
    relativeUri: "/admin/" + query,
    method: data ? "POST" : "GET",
    headers: { cookie, "content-type": "application/x-www-form-urlencoded" },
    $_SERVER: { REMOTE_ADDR: "127.0.0.1" },
    body: data
      ? Buffer.from(new URLSearchParams({ csrf, ...data }).toString())
      : undefined,
  });
  const sc = r.headers["set-cookie"]?.[0];
  if (sc) cookie = sc.split(";")[0];
  csrf = r.text.match(/name="csrf" value="([^"]+)"/)?.[1] || csrf;
  if (r.errors || r.httpStatusCode >= 500 || https === "off")
    console.log(r.errors, r.text.slice(0, 120));
  return r;
}
try {
  assert.equal((await request("", null, "off")).httpStatusCode, 403);
  let r = await request();
  console.log(r.httpStatusCode, r.text.slice(0, 140));
  assert.match(r.text, /Activa tu panel/);
  const token = php.readFileAsText("/home/.vem-pulsove/activar.txt");
  const login = {
    action: "login",
    name: "prueba",
    pass: "solo-pruebas-de-integracion",
    token,
  };
  assert.equal(
    (await request("", { ...login, token: "invalid" })).httpStatusCode,
    403,
  );
  assert.equal((await request("", login)).httpStatusCode, 303);
  assert.match((await request()).text, /Panel de la guía/);
  const base = JSON.parse(fs.readFileSync("preview/admin/base.json", "utf8"));
  let rec = await request("?v=records");
  assert.equal(Object.keys(JSON.parse(rec.text).items).length, 313);
  const path = "?v=write&slug=los-ranchos-de-chano",
    doc = base["los-ranchos-de-chano"];
  doc.rooms = [{ name: "Doble", capacity: "2", price: "30" }];
  const save = {
    action: "commit",
    data: JSON.stringify(doc),
    rev: "0",
    mode: "draft",
  };
  assert.equal((await request(path, save)).httpStatusCode, 200);
  assert.deepEqual(JSON.parse((await request("?v=changes")).text), {});
  assert.equal((await request(path, save)).httpStatusCode, 409);
  assert.equal(
    (await request(path, { ...save, mode: "live", rev: "1" })).httpStatusCode,
    200,
  );
  assert.equal(
    JSON.parse((await request("?v=changes")).text)[doc.id].rooms[0].price,
    "30",
  );
  assert.equal(
    (await request(path, { ...save, mode: "trash", rev: "2" })).httpStatusCode,
    200,
  );
  assert.equal(
    JSON.parse((await request("?v=changes")).text)[doc.id].removed,
    true,
  );
  assert.equal(
    (await request(path, { ...save, mode: "live", rev: "3" })).httpStatusCode,
    200,
  );
  assert.equal(
    JSON.parse((await request("?v=previous&slug=" + doc.id)).text).length,
    4,
  );
  console.log(
    "313 fichas, borrador, publicación, papelera, restauración e historial OK",
  );
  const ask = {
    action: "inquiry",
    email: "test@example.org",
    consent: "on",
    body: "Solicitud de prueba",
    arrival: "2099-01-01",
    departure: "2099-01-03",
    qty: 2,
  };
  let askurl = "?v=opinar&slug=" + doc.id + "&tipo=";
  assert.equal((await request(askurl + "consulta", ask)).httpStatusCode, 303);
  assert.equal(
    (await request(askurl + "opinion", { ...ask, stars: 4 })).httpStatusCode,
    303,
  );
  let reviews = "?v=reviews&slug=" + doc.id;
  assert.equal(JSON.parse((await request(reviews)).text).length, 0);
  assert.equal(
    (await request("?v=desk&id=2", { action: "handle", state: "Aprobada" }))
      .httpStatusCode,
    303,
  );
  assert.equal(JSON.parse((await request(reviews)).text)[0].stars, 4);
  assert.equal(
    (
      await request("?v=desk", {
        action: "assign",
        name: "socio",
        pass: login.pass,
        dest: doc.id,
        plan: "Gratuito",
        end: "2099-01-01",
      })
    ).httpStatusCode,
    303,
  );
  await request("", { action: "logout" });
  cookie = "";
  await request();
  assert.equal(
    (await request("", { ...login, name: "socio" })).httpStatusCode,
    303,
  );
  let desk = await request("?v=desk");
  assert.match(desk.text, /Solicitud de prueba/);
  assert.equal(
    Object.keys(JSON.parse((await request("?v=records")).text).items).length,
    1,
  );
  assert.equal((await request("?v=previous&slug=coro")).httpStatusCode, 403);
  assert.equal(
    (await request(path, { ...save, mode: "live", rev: 4 })).httpStatusCode,
    403,
  );
  assert.equal(
    (await request("?v=desk&id=2", { action: "handle", state: "Nueva" }))
      .httpStatusCode,
    403,
  );
  await request("", { action: "logout" });
  cookie = "";
  await request();
  assert.equal((await request("", login)).httpStatusCode, 303);
  await request();
  console.log("Consultas, moderación, aislamiento de gestor OK");
  const ad = {
    action: "save",
    kind: "anuncio",
    title: "Demo",
    body: "Ficha de prueba",
    url: "https://example.org/",
    area: "",
    start: "2020-01-01",
    end: "2099-01-01",
    price: "100",
    paid: "75",
    checked: "on",
    live: "on",
  };
  assert.equal((await request("", { ...ad, csrf: "no" })).httpStatusCode, 403);
  assert.equal(
    (await request("", { ...ad, url: "javascript:void(0)" })).httpStatusCode,
    400,
  );
  assert.equal((await request("", ad)).httpStatusCode, 303);
  assert.equal(
    (await request("", { ...ad, end: "2021-01-01" })).httpStatusCode,
    303,
  );
  const draft = { ...ad };
  delete draft.live;
  assert.equal((await request("", draft)).httpStatusCode, 303);
  assert.equal(
    (await request("", { ...ad, area: "coro", kind: "actualizacion" }))
      .httpStatusCode,
    303,
  );
  assert.equal(
    (
      await request("?v=anunciar", {
        action: "lead",
        company: "Posada <demo>",
        email: "test@example.org",
        plan: 1,
        area: "Coro",
        consent: "1",
      })
    ).httpStatusCode,
    303,
  );
  const dash = (await request()).text;
  assert.match(dash, /Posada &lt;demo&gt;/);
  assert.match(dash, /225,00/);
  for (const expected of [303, 303, 303, 409])
    assert.equal(
      (await request("", { ...ad, area: "directorio" })).httpStatusCode,
      expected,
    );
  assert.equal(
    JSON.parse((await request("?v=feed&area=directorio")).text).length,
    3,
  );
  assert.equal(
    (await request("", { action: "editor", name: "equipo", pass: login.pass }))
      .httpStatusCode,
    303,
  );
  await request("", { action: "logout" });
  cookie = "";
  await request();
  assert.equal(
    (await request("", { ...login, name: "equipo" })).httpStatusCode,
    303,
  );
  assert.equal(
    (await request(path, { ...save, mode: "live", rev: "4" })).httpStatusCode,
    403,
  );
  const editor = (await request()).text;
  assert.ok(!editor.includes("test@example.org"));
  assert.equal((await request("", ad)).httpStatusCode, 403);
  cookie = "";
  const feed = (await request("?v=feed")).text;
  assert.equal(JSON.parse(feed).length, 1);
  assert.doesNotMatch(feed, /paid|price|test@example/);
  assert.equal(
    JSON.parse((await request("?v=feed&area=coro")).text)[0].kind,
    "actualizacion",
  );
  console.log("OK");
  process.exit(0);
} catch (e) {
  console.error(String(e).slice(0, 350), e.stack.split("\n").at(-1));
  process.exit(1);
}
