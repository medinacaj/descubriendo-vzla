import { expect, it } from "vitest";
import { readFile, readdir } from "node:fs/promises";

it("el sitemap enumera una vez cada URL indexable con título y descripción propios", async () => {
  const xml = await readFile("docs/sitemap.xml", "utf8");
  const locations = Array.from(
    xml.matchAll(/<loc>([^<]+)<\/loc>/g),
    (m) => m[1],
  );
  const indexable: string[] = [];
  const titles = new Set<string>(),
    descriptions = new Set<string>();
  const files = await readdir("docs", { recursive: true });
  for (const file of files.filter((f) => f.endsWith(".html"))) {
    const html = await readFile("docs/" + file, "utf8");
    const robots = html.match(/<meta name="robots" content="([^"]+)"/)?.[1];
    expect(robots, file).toBeDefined();
    if (robots?.includes("noindex")) continue;
    const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
    const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
    const description = html.match(
      /<meta name="description" content="([^"]+)"/,
    )?.[1];
    expect(canonical, file).toBe(
      "https://medinacaj.github.io/descubriendo-vzla/" +
        file.replace(/index\.html$/, ""),
    );
    expect(title?.trim(), file).toBeTruthy();
    expect(description?.trim(), file).toBeTruthy();
    expect(titles.has(title!), file).toBe(false);
    expect(descriptions.has(description!), file).toBe(false);
    titles.add(title!);
    descriptions.add(description!);
    indexable.push(canonical!);
  }
  expect(locations.sort()).toEqual(indexable.sort());
});
