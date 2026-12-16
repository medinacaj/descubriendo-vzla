import { addAtlas } from "./atlas/build.mjs";
import { catalogAliases, validateAliases } from "../content/catalog-aliases.mjs";
import { createHash } from "node:crypto";
import { alignPublicPaths, artifactPrefix, docsPrefix } from "./pages-paths.mjs";
import { validateEditorial } from "../content/editorial-schema.mjs";
import { readFile, writeFile, mkdir, stat } from "node:fs/promises";
import { dirname } from "node:path";
import { catalogSchema } from "../content/schema.mjs";
import { buildDirectories } from "./build-directories.mjs";
import { renderEditorialHighlights } from "./editorial-highlights.mjs";

const places = catalogSchema.parse(JSON.parse(await readFile("content/places.json","utf8")));
for (const place of places) for (const media of place.photos) await stat("docs/" + media.src);
const css = await readFile("src/app/globals.css","utf8");
const layout = JSON.parse(await readFile("scripts/pages-layout.json","utf8"));
const geo=JSON.parse(await readFile("content/maps/states.geojson","utf8"));
const files = buildDirectories(places,css,layout.hero,geo);
validateAliases(places);
for (const [legacy, target] of catalogAliases) {
  const path = "/descubriendovenezuela/lugares/" + target + "/";
  files["docs/lugares/" + legacy + "/index.html"] =
    '<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<meta name="robots" content="noindex,follow"><link rel="canonical" href="https://medinacaj.github.io' + path + '">' +
    '<meta http-equiv="refresh" content="0;url=' + path + '"><title>Ficha trasladada</title></head>' +
    '<body><a href="' + path + '">Abrir la ficha actualizada</a></body></html>';
}

// Incluir el mismo diccionario en los tres scripts sin agregar una petición.
async function withAliases(file) {
  const source = await readFile(file, "utf8");
  const marker = "const aliases=new Map();";
  if (!source.includes(marker)) throw Error("Falta el diccionario de IDs en " + file);
  return source.replace(marker, "const aliases=new Map(" + JSON.stringify([...catalogAliases]) + ");");
}

// Validar la firma evita dejar de generar esta mejora si cambia el renderizador.
const sharedCandidates = Object.keys(files).filter(path => /^docs\/js\/script-[a-z0-9]+-[0-9]+\.js$/.test(path) &&
  files[path].includes('navigator.serviceWorker.register("/descubriendovenezuela/sw.js"'));
if (sharedCandidates.length !== 1) throw new Error("No se encontró un único script común de fichas");
files[sharedCandidates[0]] += "\n" + await withAliases("scripts/detail-favorites.js");

files["docs/layout-balance.css"] = await readFile("src/app/layout-balance.css", "utf8");
files["docs/contribute.css"] = await readFile("src/app/contribute.css", "utf8");
files["docs/js/contribute.js"] = await readFile("scripts/contribute.js", "utf8");
files["docs/states.css"] = await readFile("src/app/states.css", "utf8");
files["docs/cinematic-hero.css"] = await readFile("src/app/cinematic-hero.css", "utf8");
files["docs/js/cinematic-hero.js"] = await readFile("scripts/hero-carousel.js", "utf8");
files["docs/js/explore-experiences.js"] = await withAliases("scripts/explore-experiences.js");
// Utilizar únicamente fuentes HTTPS ya documentadas por el catálogo; no afirmar vigencia operativa.
const tripEvidence = Object.fromEntries(places.flatMap(p => {
  const source=(p.sourceUrls||[]).find(link => typeof link === "string" && /^https:\/\//.test(link));
  return source ? [[p.id,source]] : [];
}));
const plannerTemplate = await withAliases("scripts/trip-planner.js");
const evidenceMarker = "const EVIDENCE=Object.create(null);";
if (!plannerTemplate.includes(evidenceMarker)) throw new Error("No se encontró el punto de inserción de fuentes del planificador");
files["docs/js/trip-planner.js"] = plannerTemplate.replace(evidenceMarker,
  "const EVIDENCE=" + JSON.stringify(tripEvidence).replace(/</g,"\\u003c") + ";");
const editorialRaw = await readFile("content/editorial-highlights.json", "utf8");
const editorial = validateEditorial(JSON.parse(editorialRaw), places);
if (!Array.isArray(editorial.news) || !Array.isArray(editorial.creators) || !editorial.news.length || !editorial.creators.length) {
  throw new Error("Sección editorial sin noticias o creadores");
}
const licensedPhotos = new Map(places.flatMap(place =>
  place.photos.filter(media => media.kind === "photograph").map(media => [media.src, media])));
for (const entry of [...editorial.news, ...editorial.creators]) {
  const image = entry.image, photo = licensedPhotos.get(image?.src);
  if (!photo || !image.src.startsWith("media/foto-") || !image.src.endsWith(".webp") ||
      !image.alt || !image.caption ||
      ["author", "sourceUrl", "license", "licenseUrl"].some(key => image[key] !== photo[key])) {
    throw new Error("Imagen editorial sin origen/licencia verificados: " + entry.id);
  }
}
files["docs/editorial-highlights.css"] = await readFile("src/app/editorial-highlights.css", "utf8");
files["docs/js/editorial-highlights.js"] = await readFile("scripts/editorial-carousel.js", "utf8");
files["docs/index.html"] = files["docs/index.html"]
  .replace("</head>", `<link rel="stylesheet" href="/descubriendovenezuela/editorial-highlights.css"></head>`)
  .replace("</main>", renderEditorialHighlights(editorial) + "</main>")
  .replace("</body>", `<script defer src="/descubriendovenezuela/js/editorial-highlights.js"></script></body>`);
if (!files["docs/index.html"].includes("id=\"editorial-creators-title\"")) throw new Error("Fallo al incorporar el carrusel");
const cardsCss = await readFile("src/app/cards.css", "utf8");
files["docs/states.css"] += "\n" + cardsCss;
files["docs/editorial-highlights.css"] += "\n" + cardsCss;
files["docs/sw.js"] = files["docs/sw.js"]
  .replace('BASE+"js/cinematic-hero.js",', 'BASE+"js/cinematic-hero.js",BASE+"js/explore-experiences.js",BASE+"js/trip-planner.js",BASE+"editorial-highlights.css",BASE+"js/editorial-highlights.js",')
  .replace(/CACHE="[^"]+"/, 'CACHE=""');
files["docs/vista-demo.html"] = '<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="robots" content="noindex,follow"><meta http-equiv="refresh" content="0;url=/descubriendovenezuela/"><link rel="canonical" href="https://medinacaj.github.io/descubriendovenezuela/"><title>Venezuela en el Mapa</title></head><body><a href="/descubriendovenezuela/">Abrir el directorio actualizado</a></body></html>';
addAtlas(files,places,geo);
const outputRoot = process.env.PAGES_OUTPUT_DIR || "docs";
const prefix = process.env.PAGES_OUTPUT_DIR ? artifactPrefix(process.env.GITHUB_REPOSITORY) : docsPrefix;
// Derivar la revisión del resultado final, incluido el código que se agrega
// al JS compartido sin cambiar su nombre. La caché instalada deja de reutilizarse
// cuando cambia una ficha o cualquiera de los recursos generados.
const output = Object.fromEntries(Object.entries(files)
  .map(([path, content]) => [path, alignPublicPaths(content, prefix)]));
const revision = createHash("sha256");
for (const path of Object.keys(output).sort()) {
  revision.update(JSON.stringify([path, output[path]]) + "\n");
}
output["docs/sw.js"] = output["docs/sw.js"].replace('CACHE=""', `CACHE="vzla-${revision.digest("hex").slice(0, 24)}"`);
for (const [path, content] of Object.entries(output)) {
  const destination = path.replace(/^docs(?=\/)/, outputRoot);
  await mkdir(dirname(destination), {recursive: true});
  await writeFile(destination, content);
}
console.log("Catálogo generado desde una sola fuente: "+places.length+" fichas, "+Object.keys(files).length+" archivos.");
