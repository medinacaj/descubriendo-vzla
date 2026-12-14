// El destino contiene únicamente el inventario validado de Pages, adaptado al hosting.
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { catalogSchema } from "../content/schema.mjs";
import {
  catalogMedia,
  checkPageScope,
  publicFiles,
} from "./pages-inventory.mjs";
import {
  hostingTarget,
  hostedContent,
  hostingWorker,
  verifyHostedSitemap,
} from "./hosting.mjs";

const target = hostingTarget(process.argv[2]);
const source = "work/pages";
const output = "work/hosting";
execFileSync(process.execPath, ["scripts/stage-pages.mjs"], {
  stdio: "inherit",
});
const media = catalogMedia(
  catalogSchema.parse(
    JSON.parse(await readFile("content/places.json", "utf8")),
  ),
);
const inventory = await publicFiles(source, media);
inventory.delete(".nojekyll");
const pages = [];
const hash = createHash("sha256");
const worker = await readFile("scripts/hosting-worker.js", "utf8");
const texts = new Map();

for (const path of [...inventory].sort()) {
  if (path === "sw.js") continue;
  const data = await readFile(source + "/" + path);
  hash.update(path + "\0");
  if (media.has(path)) {
    hash.update(data);
    continue;
  }
  const text = hostedContent(path, data.toString("utf8"), target);
  if (
    text.includes("https://medinacaj.github.io/") ||
    /(?:href|src)="mailto:/i.test(text)
  ) {
    throw Error("Revisar referencias públicas en " + path);
  }
  checkPageScope(path, text, target.prefix, inventory, target.origin);
  if (
    path.endsWith(".html") &&
    !/<meta name="robots" content="[^"]*noindex/.test(text)
  ) {
    pages.push(target.base + path.replace(/index\.html$/, ""));
  }
  texts.set(path, text);
  hash.update(text);
}
verifyHostedSitemap(texts.get("sitemap.xml"), pages, target);
if (
  !texts.get("robots.txt").includes("Sitemap: " + target.base + "sitemap.xml")
) {
  throw Error("El sitemap anunciado no corresponde al hosting");
}
const revision = hash.update(worker).digest("hex").slice(0, 24);
const content = hostingWorker(target, inventory, revision, worker);
checkPageScope("sw.js", content, target.prefix, inventory, target.origin);
texts.set("sw.js", content);

// Solo limpiar la salida local desechable, nunca la raíz pública remota.
await rm(output, { recursive: true, force: true });
await mkdir(output + "/media", { recursive: true });
for (const [file, text] of texts) {
  await mkdir(dirname(output + "/" + file), { recursive: true });
  await writeFile(output + "/" + file, text);
}
for (const file of media) {
  const bytes = await readFile(source + "/" + file);
  await writeFile(output + "/" + file, bytes);
}
const staged = await publicFiles(output, media);
if (
  staged.size !== inventory.size ||
  [...staged].some((path) => !inventory.has(path))
) {
  throw Error("El inventario final no coincide con la guía");
}
console.log(
  target.base +
    " · " +
    staged.size +
    " archivos públicos y " +
    pages.length +
    " páginas indexables en " +
    output,
);
