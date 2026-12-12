// Lista de trabajo editorial fuera de la publicación estática.
import { readFile, writeFile } from "node:fs/promises";
import { catalogSchema } from "../content/schema.mjs";
import { docsPrefix } from "./pages-paths.mjs";

const places = catalogSchema.parse(
  JSON.parse(await readFile("content/places.json", "utf8")),
);
const pending = places.filter(
  (p) => !p.photos.some((m) => m.kind === "photograph"),
);
const groups = Object.groupBy(pending, (p) => p.region);
const regions = Object.keys(groups).sort(
  (a, b) => groups[b].length - groups[a].length || a.localeCompare(b, "es"),
);
const out = [
  "# Fotografías pendientes",
  "",
  "Faltan fotografías de " +
    pending.length +
    " de los " +
    places.length +
    " destinos. Se agrupan por territorio, empezando por los de mayor cobertura pendiente.",
  "",
  "La fuente documenta la identidad del lugar. Comprobar por separado la autoría, la licencia de la imagen y la correspondencia con el destino exacto. Registrar URL del original, autor, licencia con enlace, cambios y descripción antes de incorporar una fotografía. Conservar la cartografía.",
  "",
  "Actualizar esta lista con `node scripts/photos-pending.mjs` tras modificar el catálogo.",
];
for (const region of regions) {
  const rows = groups[region].sort((a, b) =>
    a.name.localeCompare(b.name, "es"),
  );
  out.push(
    "",
    "## " + region + " · " + rows.length,
    "",
    "| Destino | Material actual | Referencia documental |",
    "| --- | --- | --- |",
  );
  for (const place of rows) {
    const url =
      "https://medinacaj.github.io" + docsPrefix + "lugares/" + place.id + "/";
    const evidence =
      place.primaryUrl ||
      place.sourceUrls.find((s) => s.startsWith("https://"));
    if (!evidence?.startsWith("https://"))
      throw Error("Falta fuente HTTPS para " + place.id);
    const label = place.name.replace(/[|\[\]]/g, "\\$&");
    const material = place.photos.length ? "Solo mapa" : "Sin imagen";
    out.push(
      "| [" +
        label +
        "](" +
        url +
        ") | " +
        material +
        " | [" +
        new URL(evidence).hostname +
        "](<" +
        evidence +
        ">) |",
    );
  }
}
await writeFile("manual/FOTOS-PENDIENTES.md", out.join("\n") + "\n");
