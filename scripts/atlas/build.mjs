// Preparar el atlas en el mismo proceso que las fichas y sus fotografías.
import { atlasFirst } from "./home.mjs";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { experiencesFor } from "../experiences.mjs";
import { catalogAliases } from "../../content/catalog-aliases.mjs";

const local=(name)=>readFileSync(new URL(name,import.meta.url),"utf8");
const json = (s) =>
  JSON.stringify(s).replaceAll("<", "\\u003c").replaceAll(">", "\\u003e");
const clean = (s) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

export function addAtlas(files,places,geo) {
  const data = JSON.parse(local("context.json"));
  const territories = Object.fromEntries(
    geo.features
      .filter((f) => f.properties.name)
      .map((f) => {
        const { name, iso } = f.properties;
        return [
          iso.slice(3),
          {
            name: name === "Vargas" ? "La Guaira" : name,
            rings: (f.geometry.type === "MultiPolygon"
              ? f.geometry.coordinates.flat()
              : f.geometry.coordinates
            ).map((r) => r.map((a) => a.map((n) => +n.toFixed(5)))),
          },
        ];
      }),
  );
  const codes = new Map(
    Object.keys(territories).map((k) => [territories[k].name, k]),
  );
  assert.equal(codes.size, new Set(places.map((p) => p.region)).size);
  const feature = [
    "parque-nacional-morrocoy",
    "701",
    "parque-nacional-sierra-nevada",
    "cayo-de-agua",
    "relampago-del-catatumbo",
    "colonia-tovar",
    "parque-nacional-mochima",
    "cerro-autana",
    "parque-nacional-waraira-repano",
    "playa-medina",
    "teatro-baralt",
    "laguna-de-mucubaji",
    "pampatar",
    "parque-nacional-yacambu",
    "hotel-humboldt",
    "cayo-sombrero",
    "galipan",
    "isla-de-plata-mochima",
    "panteon-nacional-de-venezuela",
  ];
  const order = (p) =>
    feature.includes(p.id)
      ? feature.indexOf(p.id)
      : p.photos.some((m) => m.kind === "photograph")
        ? 100
        : 200;
  const catalog = places.slice()
      .sort((a, b) => order(a) - order(b))
      .map((p) => {
        const {
          id,
          name,
          region,
          locality,
          category,
          description,
          reviewedAt,
          verification,
          sourceUrls,
          sourceLabels,
          unescoReference,
        } = p;
        const state = codes.get(region);
        assert(
          state &&
            !p.demo &&
            sourceUrls.every((s) => new URL(s).protocol === "https:"),
        );
        const photo = p.photos.find((m) => m.kind === "photograph");
        const town = data.cities.find(
          ([, , n]) =>
            clean(n) === clean(locality || "") ||
            (category === "Localidades" && clean(n) === clean(name)),
        );
        return {
          id,
          name,
          state,
          region,
          locality,
          category,
          description,
          reviewedAt,
          verification,
          sourceUrls,
          sourceLabels,
          unescoReference,
          photo,
          tags: experiencesFor(p),
          city: town?.[2],
        };
      });
  data.catalog = catalog;
  data.aliases = Object.fromEntries(catalogAliases);
  data.territories = territories;

  files["docs/index.html"] = atlasFirst(files["docs/index.html"],catalog);
  files["docs/sw.js"] = files["docs/sw.js"].replace('BASE+"cinematic-hero.css",BASE+"js/cinematic-hero.js",',
    'BASE+"atlas/inicio.css",BASE+"atlas/inicio.js",');
  files["docs/atlas/index.html"] = local("index.html").replace("@data@",()=>json(data));
  for (const name of ["atlas.css","viaje.js","inicio.css","inicio.js"]) files["docs/atlas/"+name] = local(name);
  const url = "https://medinacaj.github.io/descubriendovenezuela/atlas/";
  files["docs/sitemap.xml"] = files["docs/sitemap.xml"].replace("</urlset>", "<url><loc>"+url+"</loc></url>\n</urlset>");
}
