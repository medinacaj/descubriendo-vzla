// El sitio de usuario sirve la ruta antigua. Este generador no publica nada.
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { docsPrefix, artifactPrefix } from "./pages-paths.mjs";
import { catalogAliases } from "../content/catalog-aliases.mjs";

const oldPrefix = artifactPrefix("medinacaj/descubriendovenezuela");
const root = "work/legacy-pages";
const base = "https://medinacaj.github.io" + docsPrefix;
const files = await readdir("work/pages", { recursive: true });
const routes = files.filter((file) =>
  /^(?:[a-z0-9-]+\/)*index\.html$/.test(file),
);
if (!routes.includes("index.html"))
  throw Error("Falta la portada del artefacto");
await mkdir("work", { recursive: true });
// Exigir salida nueva para no sobreescribir un sitio de usuario existente.
await mkdir(root);
for (const file of routes) {
  const path = file.slice(0, -"index.html".length);
  const id = path.match(/^lugares\/([a-z0-9-]+)\/$/)?.[1];
  const target = catalogAliases.get(id);
  const url = base + (target ? "lugares/" + target + "/" : path);
  const page = await readFile("work/pages/" + file, "utf8");
  if (!page.includes('rel="canonical" href="' + url + '"'))
    throw Error("Canónica inesperada: " + file);
  const html = [
    '<!doctype html><html lang="es"><head><meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width,initial-scale=1">',
    "<title>Venezuela en el Mapa · Nueva dirección</title>",
    '<meta name="robots" content="noindex,follow">',
    '<link rel="canonical" href="' + url + '">',
    "<script>location.replace(" +
      JSON.stringify(url) +
      "+location.search+location.hash)</script>",
    '<noscript><meta http-equiv="refresh" content="0;url=' +
      url +
      '"></noscript>',
    "</head><body><p>Venezuela en el Mapa cambió de dirección.</p>",
    '<a href="' + url + '">Continuar a la página actualizada</a></body></html>',
  ].join("\n");
  const output = root + oldPrefix + file;
  await mkdir(dirname(output), { recursive: true });
  await writeFile(output, html, { flag: "wx" });
}
console.log(
  routes.length + " páginas de redirección preparadas en " + root + oldPrefix,
);
