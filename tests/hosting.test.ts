import { describe, expect, it } from "vitest";
import {
  hostedContent,
  hostingTarget,
  hostingWorker,
  verifyHostedSitemap,
} from "../scripts/hosting.mjs";
import { checkPageScope } from "../scripts/pages-inventory.mjs";

const pages = "https://medinacaj.github.io/descubriendo-vzla/";
const root = hostingTarget("https://guia.example.org");
const folder = hostingTarget("https://guia.example.org/turismo");

describe("Producción en un alojamiento propio", () => {
  it.each([
    "http://guia.example.org/",
    "https://cuenta@guia.example.org/",
    "https://guia.example.org/../",
    "https://guia.example.org/?dato=1",
    "https://guia.example.org/turismo#estado",
    "https://guia.example.org//turismo/",
    "https://guia.example.org/%22",
    "https://guia.example.org/\\",
    "https://guia.example.org/a b",
    "",
  ])("rechaza un destino inválido (%#)", (value) => {
    expect(() => hostingTarget(value)).toThrow();
  });

  it.each([root, folder])(
    "mantiene el alcance de $base y las referencias externas",
    (target) => {
      const html =
        '<link rel="canonical" href="' +
        pages +
        'explorar/">' +
        '<a href="/descubriendo-vzla/mapa/">Mapa</a>' +
        '<img srcset="/descubriendo-vzla/media/foto.webp 480w, /descubriendo-vzla/media/foto2.webp 800w">' +
        '<a href="https://github.com/medinacaj/descubriendo-vzla/blob/main/README.md">Fuente</a>';
      const result = hostedContent("explorar/index.html", html, target);
      expect(result).toContain('href="' + target.base + 'explorar/"');
      expect(result).toContain('href="' + target.prefix + 'mapa/"');
      expect(result).toContain(
        "https://github.com/medinacaj/descubriendo-vzla/blob/main/README.md",
      );
      const files = new Set([
        "explorar/index.html",
        "mapa/index.html",
        "media/foto.webp",
        "media/foto2.webp",
      ]);
      expect(() =>
        checkPageScope(
          "explorar/index.html",
          result,
          target.prefix,
          files,
          target.origin,
        ),
      ).not.toThrow();
      files.delete("media/foto2.webp");
      expect(() =>
        checkPageScope(
          "explorar/index.html",
          result,
          target.prefix,
          files,
          target.origin,
        ),
      ).toThrow();
      const robots = hostedContent(
        "robots.txt",
        "Sitemap: " + pages + "sitemap.xml",
        target,
      );
      expect(robots).toBe("Sitemap: " + target.base + "sitemap.xml");
      expect(
        hostedContent(
          "privacidad/index.html",
          "GitHub Pages puede registrar datos",
          target,
        ),
      ).not.toContain("GitHub Pages");
    },
  );

  it("exige una sola entrada por página y el mismo dominio en todo el sitemap", () => {
    const index = [root.base, root.base + "explorar/"];
    const urls = index.map((url) => "<loc>" + url + "</loc>");
    expect(() => verifyHostedSitemap(urls.join(""), index, root)).not.toThrow();
    for (const xml of [
      urls[0],
      urls[0].repeat(2),
      urls.join("").replace(root.base, pages),
    ]) {
      expect(() => verifyHostedSitemap(xml, index, root)).toThrow();
    }
  });

  it("separa la caché de cada instalación y solo incorpora archivos públicos", () => {
    const paths = new Set([
      ".nojekyll",
      "index.html",
      "sw.js",
      "base.css",
      "lugares/coro/index.html",
    ]);
    const first = hostingWorker(root, paths, "a", "");
    const next = hostingWorker(root, paths, "b", "");
    const other = hostingWorker(folder, paths, "a", "");
    const namespace = (text: string) => text.match(/NAMESPACE="([^"]+)"/)?.[1];
    expect(namespace(first)).toBeTruthy();
    expect(namespace(first)).toEqual(namespace(next));
    expect(namespace(first)).not.toEqual(namespace(other));
    expect(first).not.toMatch(/\.nojekyll|sw\.js/);
    expect(first).toContain('const BASE="/";');
    expect(other).toContain('const BASE="/turismo/";');
  });
});
