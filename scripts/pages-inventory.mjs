import { catalogAliases } from "../content/catalog-aliases.mjs";
import { photoVariants } from "../content/photo-variants.mjs";
import { lstat, readdir, readFile } from "node:fs/promises";
import { docsPrefix } from "./pages-paths.mjs";

// Las pruebas de navegador y la publicación deben admitir las mismas rutas.
const publicPaths = [
  /^atlas\/(?:index\.html|atlas\.css|viaje\.js|inicio\.(?:css|js))$/,
  /^(?:\.nojekyll|index\.html|404\.html|vista-demo\.html|icon\.svg|manifest\.webmanifest|sitemap\.xml|robots\.txt|sw\.js)$/,
  /^(?:explorar|mapa|posadas|contribuir|privacidad|politica-editorial|estados)\/index\.html$/,
  /^(?:lugares|regiones)\/[a-z0-9-]+\/index\.html$/,
  /^media\/[a-z0-9-]+\.webp$/,
  /^js\/(?:script-[a-z0-9]+-[0-9]+|cinematic-hero|contribute|editorial-highlights|explore-experiences|trip-planner)\.js$/,
  /^(?:base|layout-balance|states|contribute|cinematic-hero|editorial-highlights)\.css$/,
];
export function isPublicPath(file) {
  return publicPaths.some((pattern) => pattern.test(file));
}

const pagesOrigin = "https://medinacaj.github.io";

export function catalogMedia(places) {
  const media = new Set();
  for (const { photos } of places) {
    for (const { src, kind } of photos) {
      if (!/^media\/[a-z0-9-]+\.webp$/.test(src))
        throw Error("Medio no permitido: " + src);
      media.add(src);
      if (kind === "photograph") {
        for (const variant of photoVariants(src)) media.add(variant);
      }
    }
  }
  return media;
}

export async function publicFiles(root, media) {
  if (!(await lstat(root)).isDirectory())
    throw Error("La raíz debe ser un directorio sin enlace simbólico");
  const files = new Set();
  async function walk(dir) {
    for (const entry of await readdir(root + "/" + dir, {
      withFileTypes: true,
    })) {
      const file = dir + entry.name;
      if (entry.isSymbolicLink())
        throw Error("Enlace simbólico en " + root + ": " + file);
      if (entry.isDirectory()) {
        await walk(file + "/");
        continue;
      }
      if (
        !entry.isFile() ||
        !isPublicPath(file) ||
        (file.startsWith("media/") && !media.has(file))
      ) {
        throw Error("Archivo no permitido en " + root + ": " + file);
      }
      files.add(file);
    }
  }
  await walk("");
  for (const file of media)
    if (!files.has(file))
      throw Error("Falta un medio en " + root + ": " + file);
  return files;
}

export function checkPageScope(file, text, prefix, files, origin = pagesOrigin) {
  if (file.endsWith(".html")) {
    const route =
      file === "vista-demo.html"
        ? ""
        : file.replace(/(^|\/)index\.html$/, "$1");
    const id = route.match(/^lugares\/([a-z0-9-]+)\/$/)?.[1];
    const target = catalogAliases.get(id);
    const canonical = target ? "lugares/" + target + "/" : route;
    const expected = origin + prefix + canonical;
    if (target && !text.includes('http-equiv="refresh" content="0;url=' + prefix + canonical + '"')) {
      throw Error("Redirección incorrecta: " + file);
    }
    const urls = [...text.matchAll(/<link rel="canonical" href="([^"]+)"/g)];
    if (urls.length !== 1 || urls[0][1] !== expected)
      throw Error("Canónica incorrecta: " + file);
    // Comprobar las referencias HTML literales sin consultar servicios externos.
    for (const [, attr, value] of text.matchAll(
      /\s(href|src|srcset)="([^"]+)"/g,
    )) {
      const links =
        attr === "srcset"
          ? value.split(",").map((part) => part.trim().split(/\s+/)[0])
          : [value];
      for (const link of links) {
        const url = new URL(link, origin + prefix + file);
        if (url.origin !== origin) continue;
        const path =
          url.pathname.slice(prefix.length) +
          (url.pathname.endsWith("/") ? "index.html" : "");
        if (!url.pathname.startsWith(prefix) || !files.has(path)) {
          throw Error(
            "Referencia local sin destino en " + file + ": " + url.pathname,
          );
        }
      }
    }
  } else if (file === "manifest.webmanifest") {
    const manifest = JSON.parse(text);
    if (manifest.start_url !== prefix || manifest.scope !== prefix)
      throw Error("Ámbito del manifiesto incorrecto");
  } else if (
    file === "sw.js" &&
    !text.startsWith('const BASE="' + prefix + '"')
  ) {
    throw Error("Ámbito del service worker incorrecto");
  }
}

export async function verifyPagesParity(
  docs,
  artifact,
  media,
  prefix = docsPrefix,
) {
  const left = await publicFiles(docs, media);
  const right = await publicFiles(artifact, media);
  for (const file of left)
    if (!right.has(file))
      throw Error("Archivo exclusivo de " + docs + ": " + file);
  for (const file of right)
    if (!left.has(file))
      throw Error("Archivo exclusivo de " + artifact + ": " + file);

  for (const file of left) {
    const a = await readFile(docs + "/" + file);
    const b = await readFile(artifact + "/" + file);
    // El destino histórico modifica las URL y la revisión de caché.
    if ((prefix === docsPrefix || media.has(file)) && !a.equals(b))
      throw Error("Contenido diferente: " + file);
    if (
      file.endsWith(".html") ||
      file === "manifest.webmanifest" ||
      file === "sw.js"
    ) {
      checkPageScope(file, a.toString(), docsPrefix, left);
      if (prefix !== docsPrefix)
        checkPageScope(file, b.toString(), prefix, right);
    }
  }
  return left.size;
}
