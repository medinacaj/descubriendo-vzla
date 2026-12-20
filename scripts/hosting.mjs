import { ownerLink } from "./atlas/stays.mjs";
import { createHash } from "node:crypto";
import { alignPublicPaths } from "./pages-paths.mjs";

// Únicamente un origen HTTPS público y, si procede, la carpeta bajo ese dominio.
export function hostingTarget(value) {
  const invalid = () =>
    new Error(
      "Indica una URL HTTPS del sitio, sin credenciales, consultas ni fragmentos.",
    );
  if (
    typeof value !== "string" ||
    !/^https:\/\/[a-z0-9.-]+(?::443)?(?:\/[a-z0-9_-]+)*\/?$/i.test(value)
  ) {
    throw invalid();
  }
  let url;
  try {
    url = new URL(value);
  } catch {
    throw invalid();
  }
  if (
    !url.hostname.includes(".") ||
    !url.hostname
      .split(".")
      .every((label) => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label))
  )
    throw invalid();
  const prefix = url.pathname.endsWith("/") ? url.pathname : url.pathname + "/";
  return { origin: url.origin, prefix, base: url.origin + prefix };
}

export function hostedContent(file, text, target) {
  const result = alignPublicPaths(text, target.prefix, target.origin)
    .replace('ad-link" href="https://descubriendovenezuela.pulsove.site/admin/?v=anunciar"', 'ad-link" href="'+target.prefix+'contribuir/"');
  // El paquete estático aún no contiene el panel comercial de PulsoVE.
  if (file === "index.html") {
    return result.replace(ownerLink, target.prefix+"contribuir/").replace("Promociona tu hospedaje","Propón un hospedaje");
  }
  if (file === "politica-editorial/index.html") {
    return result.replace(
      "https://github.com/medinacaj/descubriendovenezuela/blob/main/content/RESEARCH.md",
      "https://github.com/medinacaj/descubriendo-vzla/blob/main/content/RESEARCH.md",
    );
  }
  if (file === "privacidad/index.html") {
    return result.replace(
      "GitHub Pages puede registrar",
      "El proveedor de alojamiento puede registrar",
    );
  }
  return result;
}

export function verifyHostedSitemap(xml, htmlPages, target) {
  const locations = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
    (match) => match[1],
  );
  const expected = new Set(htmlPages);
  if (
    !expected.size ||
    locations.length !== expected.size ||
    !locations.every(
      (link) => link.startsWith(target.base) && expected.delete(link),
    )
  ) {
    throw Error(
      "El sitemap no coincide con las páginas indexables del dominio",
    );
  }
}

// Separar las cachés de instalaciones en distintas carpetas del mismo dominio.
export function hostingWorker(target, files, revision, source) {
  const id = createHash("sha256")
    .update(target.base)
    .digest("hex")
    .slice(0, 16);
  const allowed = [...files]
    .filter((file) => file !== "sw.js" && file !== ".nojekyll")
    .sort();
  const shell = allowed.filter(
    (file) =>
      file !== "cinematic-hero.css" && file !== "js/cinematic-hero.js" && (
      file.endsWith(".css") ||
      file.endsWith(".js") ||
      [
        "index.html",
        "explorar/index.html",
        "mapa/index.html",
        "estados/index.html",
        "posadas/index.html",
        "contribuir/index.html",
        "icon.svg",
        "manifest.webmanifest",
      ].includes(file)),
  );
  const configuration = {
    BASE: target.prefix,
    NAMESPACE: "vzla:" + id + ":",
    REVISION: revision,
    PATHS: allowed,
    SHELL: shell,
  };
  return (
    Object.entries(configuration)
      .map(([key, value]) => "const " + key + "=" + JSON.stringify(value) + ";")
      .join("\n") +
    "\n" +
    source
  );
}
