import { describe, it, expect } from "vitest";
import catalog from "../content/places.json";
import { normaliseCatalogEntry, type CuratedEntry } from "../src/lib/catalog";

describe("puente del catálogo documental", () => {
  it("normaliza todas las fichas reales y preserva su procedencia", () => {
    const entries = catalog.map(entry => normaliseCatalogEntry(entry as CuratedEntry));
    expect(entries).toHaveLength(catalog.length);
    expect(new Set(entries.map(p => p.catalogId)).size).toBe(entries.length);
    expect(entries.every(p => p.source.startsWith("https://"))).toBe(true);
    expect(entries.every(p => p.verificationNote.length > 0)).toBe(true);
    expect(new Set(catalog.map(p => p.region)).size).toBe(25);
    for (const id of ["isla-de-plata-mochima", "parque-nacional-tapo-caparo", "parque-nacional-san-esteban", "parque-nacional-tirgua", "reserva-biosfera-delta-orinoco", "parque-nacional-yacambu", "parque-nacional-el-guache", "relampago-del-catatumbo"]) {
      expect(entries.some(p => p.catalogId === id)).toBe(true);
    }
    expect(catalog.find(p => p.id === "reserva-biosfera-delta-orinoco")?.verification).toContain("biosfera");
    expect(entries.find(p => p.name === "Porlamar")?.mediaCredits[0].kind).toBe("map");
    expect(entries.find(p => p.catalogId === "parque-nacional-morrocoy")?.source).toContain("inparques.gob.ve");
    for (const id of ["hacienda-chuao", "casco-historico-la-guaira"]) {
      const item = catalog.find(p => p.id === id);
      expect(item?.verification).toContain("Lista Indicativa");
      expect(item?.primaryConsulted).toBe(true);
    }
    expect(entries.filter(p => p.mediaCredits.some(m => m.kind === "photograph")).length).toBeGreaterThanOrEqual(20);
  });
  it("rechaza registros demo, sin fuente o de categoría arbitraria", () => {
    const item = catalog[0] as CuratedEntry;
    expect(() => normaliseCatalogEntry({ ...item, demo: true as false })).toThrow();
    expect(() => normaliseCatalogEntry({ ...item, sourceUrls: [] })).toThrow();
    expect(() => normaliseCatalogEntry({ ...item, category: "Inventado" })).toThrow();
  });
  it("no inventa coordenadas, fotografías o precios en la transformación", () => {
    const item = normaliseCatalogEntry(catalog[0] as CuratedEntry);
    expect(item).not.toHaveProperty("lat");
    expect(item).not.toHaveProperty("price");
    expect(item.mediaCredits.map(m => m.src)).toEqual(catalog[0].photos.map(m => m.src));
    expect(item.mediaCredits[0].sourceUrl).toContain("commons.wikimedia.org");
  });
});

it("el catálogo de Pages y la importación de Next exigen fechas de calendario", async () => {
  const { catalogSchema } = await import("../content/schema.mjs");
  for (const reviewedAt of ["2026-02-29", "2026-04-31"]) {
    const entry = { ...catalog[0], reviewedAt } as CuratedEntry;
    expect(catalogSchema.safeParse([entry]).success).toBe(false);
    expect(() => normaliseCatalogEntry(entry)).toThrow(/Fecha/);
  }
  const leapDay = { ...catalog[0], reviewedAt: "2024-02-29" } as CuratedEntry;
  expect(catalogSchema.safeParse([leapDay]).success).toBe(true);
  expect(normaliseCatalogEntry(leapDay).reviewedAt).toBe("2024-02-29");
});

it("la ficha única del museo conserva las dos rutas y todas sus fuentes", async () => {
  const { validateAliases } = await import("../content/catalog-aliases.mjs");
  expect(catalog.filter(p => p.name === "Museo de los Niños de Caracas" && p.region === "Distrito Capital")).toHaveLength(1);
  const museum = catalog.find(p => p.id === "museo-de-los-ninos-caracas")!;
  expect(museum.sourceUrls).toContain("https://www.venezuelatuya.com/caracas/museos_de_caracas.htm");
  expect(museum.sourceUrls).toContain("https://maravillosarealidad.com/");
  expect(museum.photos[0].kind).toBe("photograph");
  expect(() => validateAliases(catalog)).not.toThrow();
  expect(() => validateAliases(catalog.filter(p => p !== museum))).toThrow();
});
