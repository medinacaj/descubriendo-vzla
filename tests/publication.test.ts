import contactSettings from "../content/contribution-channel.json";
import { contributionChannel } from "../scripts/contribution-page.mjs";
import { beforeAll, expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import { readFile, readdir, stat } from "node:fs/promises";

beforeAll(() => {
  execFileSync(process.execPath, ["scripts/stage-pages.mjs"], { stdio: "pipe" });
});


it("robots se genera con líneas reales para que los buscadores lean sitemap y reglas", async () => {
  const robots = await readFile("docs/robots.txt", "utf8");
  expect(robots.split("\n")).toContain("User-agent: *");
  expect(robots.split("\n")).toContain(
    "Sitemap: https://medinacaj.github.io/descubriendo-vzla/sitemap.xml",
  );
  expect(robots).not.toContain("\\n");
});
it("el artefacto incluye todas las fichas y excluye datos privados y documentación operativa", async () => {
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
  const configuredRepo = process.env.GITHUB_REPOSITORY || "medinacaj/descubriendo-vzla";
  if (configuredRepo !== "medinacaj/descubriendo-vzla") return;
  const inventory = async (root: string) =>
    (await readdir(root, { recursive: true, withFileTypes: true }))
      .filter(entry => entry.isFile())
      .map(entry => entry.parentPath.slice(root.length) + "/" + entry.name)
      .sort();
  const files = await inventory("work/pages");
  expect(files.length).toBeGreaterThan(350);
  expect(await inventory("docs")).toEqual(files);
  for (const file of files) {
    const branchAsset = await readFile("docs" + file);
    const actionAsset = await readFile("work/pages" + file);
    expect(branchAsset.equals(actionAsset), file).toBe(true);
  }
  const map = await readFile("docs/mapa/index.html", "utf8");
  expect(map).toContain('rel="canonical" href="https://medinacaj.github.io/descubriendo-vzla/mapa/"');
  expect(map).toContain('src="/descubriendo-vzla/js/');
  expect(await readFile("docs/sw.js", "utf8")).toContain('BASE="/descubriendo-vzla/"');
});

it("la revisión offline incluye cada ficha y los bytes finales del JS compartido", async () => {
  const { createHash } = await import("node:crypto");
  const root = "work/pages";
  const assets = (await readdir(root, {recursive: true, withFileTypes: true}))
    .filter(entry => entry.isFile() && !entry.parentPath.startsWith(root + "/media") && entry.name !== ".nojekyll")
    .map(entry => entry.parentPath.slice(root.length) + "/" + entry.name)
    .sort();
  expect(assets.some(path => /^\/js\/script-.*\.js$/.test(path))).toBe(true);
  const revision = createHash("sha256");
  for (const path of assets) {
    const source = await readFile(root + path, "utf8");
    const contents = path === "/sw.js" ? source.replace(/CACHE="[^"]+"/, 'CACHE=""') : source;
    revision.update(JSON.stringify(["docs" + path, contents]) + "\n");
  }
  const worker = await readFile(root + "/sw.js", "utf8");
  expect(worker).toContain('CACHE="vzla-' + revision.digest("hex").slice(0, 24) + '"');
  expect(worker).toContain('new Request(path,{cache:"reload"})');
});

it("las aportaciones no exponen direcciones ni abren incidencias públicas", async () => {
  for (const file of ["contribuir/index.html", "js/contribute.js", "contribute.css", "privacidad/index.html", "politica-editorial/index.html"]) {
    const text = await readFile("work/pages/" + file, "utf8");
    expect(text).not.toMatch(/mailto:|[a-z0-9._%+-]+(?:@|%40|&#64;)[a-z0-9.-]+\.[a-z]{2,}/i);
  }
  const contribution = await readFile("work/pages/contribuir/index.html", "utf8");
  const channel = contributionChannel(contactSettings);
  if (channel) {
    expect(contribution).toContain('href="' + channel.url + '"');
    expect(contribution).not.toContain("temporalmente desactivado");
    expect(contribution).not.toContain("<iframe");
  } else {
    expect(contribution).toContain("El envío está temporalmente desactivado");
    expect(contribution).not.toContain('id="contribution-link"');
  }
  expect(contribution).toContain('<form id="contribution-form"');
  expect(contribution).not.toContain("github.com/");
  expect(contribution).not.toContain("GitHub");
  expect(contribution).toContain("form-action 'self'");
  for (const page of ["privacidad", "politica-editorial"]) {
    const html = await readFile("work/pages/" + page + "/index.html", "utf8");
    if (channel) expect(html).toContain(channel.provider);
    expect(html).not.toMatch(/GitHub Issues|\/issues\/new/);
    expect(html).toContain('/contribuir/"');
  }
});
