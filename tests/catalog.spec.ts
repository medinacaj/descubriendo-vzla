import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import catalog from "../content/places.json" with { type: "json" };
import edition from "../content/editorial-highlights.json" with { type: "json" };
import { newsHeading, newsKindLabel } from "../content/editorial-labels.mjs";
import type { Place } from "../src/lib/domain";

test("las fichas públicas de Next coinciden con el catálogo y las URL de Pages", async ({
  request,
}) => {
  const sitemap = await readFile("docs/sitemap.xml", "utf8");
  const staticIds = [
    ...sitemap.matchAll(/<loc>[^<]+\/lugares\/([^/]+)\/<\/loc>/g),
  ].map((m) => m[1]);
  const expectedIds = catalog.map((p) => p.id).sort();
  expect(staticIds.sort()).toEqual(expectedIds);

  const records: Place[] = [];
  let pages = 1;
  for (let page = 1; page <= pages; page++) {
    const response = await request.get("/api/places?page=" + page);
    expect(response.ok()).toBe(true);
    const data = await response.json();
    if (page === 1) pages = data.pages;
    expect(data.page).toBe(page);
    expect(data.pages).toBe(pages);
    records.push(...data.items.filter((p: Place) => p.catalogId !== null));
  }
  expect(records.map((p) => p.catalogId).sort()).toEqual(expectedIds);
  const byId = new Map(records.map((p) => [p.catalogId, p]));
  for (const p of catalog) {
    expect(byId.get(p.id), p.id).toMatchObject({
      name: p.name,
      region: p.region,
      category: p.category,
      reviewedAt: p.reviewedAt,
      source: p.sourceUrls[0],
      verificationNote: p.verification,
      mediaCredits: p.photos,
      published: true,
      demo: false,
      lat: null,
      lon: null,
    });
  }
});

test("Next conserva la fecha de revisión y el estado de las agendas", async ({
  page,
}) => {
  await page.goto("/");
  const heading = newsHeading(edition);
  await expect(page.locator("#noticias .eyebrow")).toHaveText(heading.eyebrow);
  await expect(page.locator(".editorial-news__aside p")).toHaveText(
    heading.description,
  );
  await expect(
    page.locator(
      ".editorial-news__card:not(.editorial-carousel__clone) .editorial-news__kind",
    ),
  ).toHaveText(
    edition.news.map((item) => newsKindLabel(item, heading.archivedOn)),
  );
});

test("Next sirve las variantes editoriales con crédito en el catálogo", async ({
  request,
}) => {
  const src = edition.news[0].image.src;
  for (const width of [480, 800]) {
    const response = await request.get(
      "/" + src.replace(/\.webp$/, "-" + width + ".webp"),
    );
    expect(response.ok()).toBe(true);
    expect(response.headers()["content-type"]).toBe("image/webp");
  }
  const unknown = await request.get("/media/foto-sin-ficha-480.webp");
  expect(unknown.status()).toBe(404);
});

test("el enlace histórico del museo redirige a su ficha publicada", async ({ request }) => {
  const res = await request.get("/lugares/museo-de-los-ninos-de-caracas", { maxRedirects: 0 });
  expect(res.status()).toBe(308);
  expect(res.headers().location).toBe("/lugares/museo-de-los-ninos-caracas");
});
