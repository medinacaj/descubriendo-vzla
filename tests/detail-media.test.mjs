import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { renderDetailedPlace } from "../scripts/detail-pages.mjs";
import { createVisualResolver } from "../scripts/place-visuals.mjs";

const catalog = JSON.parse(readFileSync(new URL("../content/places.json", import.meta.url)));
const render = (place) => renderDetailedPlace(place, {
  h: String, url: (path) => "/preview/" + path,
  slug: (label) => label.toLowerCase(), visualFor: createVisualResolver(catalog),
});
const onlyMaps = catalog.filter(({ photos }) => photos.some((m) => m.kind === "map") &&
  !photos.some((m) => m.kind === "photograph"));
const notice = "Sin fotografía acreditada. El mapa es una referencia geográfica, no una indicación de acceso.";

test("las fichas con solo cartografía explican su alcance y conservan los créditos", () => {
  assert.ok(onlyMaps.length > 0);
  for (const place of onlyMaps) {
    const html = render(place);
    assert.ok(html.includes(notice), place.id);
    assert.ok(html.includes("Mapa documental"));
    assert.ok(html.includes(place.photos[0].licenseUrl));
    assert.ok(html.includes(place.photos[0].sourceUrl));
  }
});
test("una foto acreditada no recibe la advertencia de solo mapa", () => {
  const html = render(catalog.find(({ photos }) => photos.some((m) => m.kind === "photograph")));
  assert.ok(html.includes("Fotografía auténtica del lugar"));
  assert.ok(!html.includes(notice));
});
test("una ficha sin imágenes conserva el aviso de fotografía pendiente", () => {
  const html = render(catalog.find(({ photos }) => photos.length === 0));
  assert.ok(html.includes("Fotografía del lugar pendiente"));
  assert.ok(!html.includes(notice));
});
