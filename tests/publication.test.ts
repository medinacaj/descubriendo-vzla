import { expect, it } from "vitest";
import { readFile } from "node:fs/promises";
it("robots se genera con líneas reales para que los buscadores lean sitemap y reglas", async () => {
  const robots = await readFile("docs/robots.txt", "utf8");
  expect(robots.split("\n")).toContain("User-agent: *");
  expect(robots.split("\n")).toContain(
    "Sitemap: https://medinacaj.github.io/descubriendo-vzla/sitemap.xml",
  );
  expect(robots).not.toContain("\\n");
});
it("el artefacto incluye todas las fichas y excluye datos privados y documentación operativa", async () => {
  const { execFileSync } = await import("node:child_process");
  const { readdir, stat } = await import("node:fs/promises");
  execFileSync(process.execPath, ["scripts/stage-pages.mjs"], {
    stdio: "pipe",
  });
  const entries = await readdir("work/pages");
  for (const privateName of [
    ".env",
    ".data",
    "operations.md",
    "progress.md",
    "README.md",
  ])
    expect(entries).not.toContain(privateName);
  const places = JSON.parse(await readFile("content/places.json", "utf8"));
  for (const place of places)
    expect(
      (await stat(`work/pages/lugares/${place.id}/index.html`)).size,
    ).toBeGreaterThan(1000);
  const repoName = (process.env.GITHUB_REPOSITORY || "medinacaj/descubriendo-vzla").split("/")[1];
  const prefix = "/" + repoName + "/";
  const sitemap = "https://medinacaj.github.io" + prefix + "sitemap.xml";
  const robots = await readFile("work/pages/robots.txt", "utf8");
  expect(robots.split("\n")).toContain("Allow: " + prefix);
  expect(robots.split("\n")).toContain("Sitemap: " + sitemap);
  const html = await readFile("work/pages/explorar/index.html", "utf8");
  expect(html).toContain('src="' + prefix + 'js/explore-experiences.js"');
  const manifest = JSON.parse(await readFile("work/pages/manifest.webmanifest", "utf8"));
  expect(manifest.start_url).toBe(prefix);
  expect(manifest.scope).toBe(prefix);
  expect((await stat("work/pages/js/explore-experiences.js")).size).toBeGreaterThan(1000);
  if (repoName !== "descubriendovenezuela") {
    expect(html).not.toContain('src="/descubriendovenezuela/');
    expect(robots).not.toContain("/descubriendovenezuela/");
  }
});

it("la rama /docs y el artefacto de Actions sirven las mismas rutas del repositorio vigente", async () => {
  const { execFileSync } = await import("node:child_process");
  const { readdir } = await import("node:fs/promises");
  const configuredRepo = process.env.GITHUB_REPOSITORY || "medinacaj/descubriendo-vzla";
  if (configuredRepo !== "medinacaj/descubriendo-vzla") return;
  execFileSync(process.execPath, ["scripts/stage-pages.mjs"], {stdio:"pipe"});
  const files = (await readdir("work/pages", {recursive:true, withFileTypes:true}))
    .filter(entry => entry.isFile() && !entry.parentPath.startsWith("work/pages/media"))
    .map(entry => entry.parentPath.slice("work/pages".length) + "/" + entry.name);
  expect(files.length).toBeGreaterThan(350);
  for (const file of files) {
    const branchAsset = await readFile("docs" + file, "utf8");
    const actionAsset = await readFile("work/pages" + file, "utf8");
    expect(branchAsset, file).toBe(actionAsset);
  }
  const map = await readFile("docs/mapa/index.html", "utf8");
  expect(map).toContain('rel="canonical" href="https://medinacaj.github.io/descubriendo-vzla/mapa/"');
  expect(map).toContain('src="/descubriendo-vzla/js/');
  expect(await readFile("docs/sw.js", "utf8")).toContain('BASE="/descubriendo-vzla/"');
});
