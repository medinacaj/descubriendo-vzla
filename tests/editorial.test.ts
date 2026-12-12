import { expect, it } from "vitest";
import data from "../content/editorial-highlights.json";
import places from "../content/places.json";
import {
  validateEditorial,
  editorialFreshness,
} from "../content/editorial-schema.mjs";
it("noticias documentadas conservan evidencia, fechas, créditos e imágenes licenciadas", () => {
  expect(validateEditorial(data, places).news.length).toBeGreaterThanOrEqual(6);
});
it("rechaza enlaces peligrosos, fechas imposibles y noticias duplicadas", () => {
  const p = structuredClone(data);
  p.news[0].url = "javascript:alert(1)";
  expect(() => validateEditorial(p, places)).toThrow();
  const d = structuredClone(data);
  d.news[0].date = "2026-02-30";
  expect(() => validateEditorial(d, places)).toThrow();
  expect(() =>
    validateEditorial({ ...data, news: [...data.news, data.news[0]] }, places),
  ).toThrow();
});
it("detecta una selección editorial sin revisar y no altera su fecha automáticamente", () => {
  const fixture = {
    ...data,
    newsArchivedOn: undefined,
    reviewedOn: "2026-11-09",
  };
  expect(editorialFreshness(fixture, "2026-11-09").stale).toBe(false);
  expect(editorialFreshness(fixture, "2026-12-09").stale).toBe(true);
  expect(fixture.reviewedOn).toBe("2026-11-09");
});
it("renovar la fecha general no oculta noticias sin revisar ni agendas vencidas", () => {
  const fixture = {
    ...data,
    newsArchivedOn: undefined,
    reviewedOn: "2026-12-09",
  };
  expect(editorialFreshness(fixture, "2026-12-09").stale).toBe(true);
  expect(editorialFreshness(fixture, "2026-12-09").staleEntries.length).toBe(
    data.news.length,
  );
  expect(
    editorialFreshness(fixture, "2026-12-09").expiredAgendas.length,
  ).toBeGreaterThan(0);
});

it("la portada presenta las agendas archivadas como históricas en lugar de invitar a asistir", async () => {
  const { renderEditorialHighlights } =
    await import("../scripts/editorial-highlights.mjs");
  const { newsKindLabel } = await import("../content/editorial-labels.mjs");
  const fixture = { ...data, newsArchivedOn: "2026-12-12" };
  const html = renderEditorialHighlights(validateEditorial(fixture, places));
  expect(html).toContain("ARCHIVO DE NOTICIAS");
  expect(html).toContain("Agenda pasada · 13 nov 2026 – 23 nov 2026");
  expect(html).toContain("Agenda pasada · 2 nov 2026 – 21 nov 2026");
  expect(html).not.toContain("Agenda anunciada");
  expect(html).not.toContain("antes de asistir");
  expect(newsKindLabel(data.news[0], undefined)).toContain("Agenda anunciada");
  expect(editorialFreshness(fixture, "2026-12-12").staleEntries).toHaveLength(
    6,
  );
  expect(() =>
    validateEditorial({ ...fixture, newsArchivedOn: "2026-11-23" }, places),
  ).toThrow();
});
