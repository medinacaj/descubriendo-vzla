import { afterEach, beforeEach, expect, it } from "vitest";
import { mkdir, mkdtemp, rm, symlink, writeFile } from "node:fs/promises";
import {
  verifyPagesParity,
  catalogMedia,
  checkPageScope,
} from "../scripts/pages-inventory.mjs";
import { docsPrefix } from "../scripts/pages-paths.mjs";

let root: string, docs: string, artifact: string;
const photo = "media/foto-prueba.webp";
const media = new Set([photo]);
beforeEach(async () => {
  await mkdir("work", { recursive: true });
  root = await mkdtemp("work/inventario-");
  docs = root + "/docs";
  artifact = root + "/pages";
  for (const tree of [docs, artifact]) {
    await mkdir(tree + "/media", { recursive: true });
    await writeFile(tree + "/" + photo, Buffer.from([0xff]));
    await writeFile(tree + "/.nojekyll", "");
  }
});
afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});

it("incluye solo los medios del catálogo y las variantes de fotografías", () => {
  expect(
    catalogMedia([
      {
        photos: [
          { kind: "photograph", src: photo },
          { kind: "map", src: "media/mapa-prueba.webp" },
        ],
      },
    ]),
  ).toEqual(
    new Set([
      photo,
      "media/foto-prueba-480.webp",
      "media/foto-prueba-800.webp",
      "media/mapa-prueba.webp",
    ]),
  );
});
it("compara también los bytes que no son UTF-8", async () => {
  await verifyPagesParity(docs, artifact, media);
  await writeFile(artifact + "/" + photo, Buffer.from([0xfe]));
  await expect(verifyPagesParity(docs, artifact, media)).rejects.toThrow(
    /contenido/i,
  );
});
it.each(["docs", "pages"])(
  "rechaza un script exclusivo en %s",
  async (tree) => {
    await writeFile(root + "/" + tree + "/sw.js", "");
    await expect(verifyPagesParity(docs, artifact, media)).rejects.toThrow(
      /exclusiv/i,
    );
  },
);
it.each(["operations.md", "media/sin-credito.webp"])(
  "rechaza %s aunque coincida en ambos árboles",
  async (file) => {
    for (const dir of [docs, artifact]) await writeFile(dir + "/" + file, "");
    await expect(verifyPagesParity(docs, artifact, media)).rejects.toThrow(
      /permitido/i,
    );
  },
);
it("rechaza enlaces simbólicos incluso si apuntan a otro archivo público", async () => {
  await symlink(".nojekyll", docs + "/sw.js");
  await expect(verifyPagesParity(docs, artifact, media)).rejects.toThrow(
    /simbólico/,
  );
});
it("rechaza directorios enlazados sin recorrerlos", async () => {
  await symlink("../pages", docs + "/regiones", "dir");
  await expect(verifyPagesParity(docs, artifact, media)).rejects.toThrow(
    /simbólico/,
  );
});
it.each([
  [
    "lugares/658/index.html",
    '<link rel="canonical" href="https://medinacaj.github.io/descubriendovenezuela/lugares/658/">',
  ],
  [
    "manifest.webmanifest",
    JSON.stringify({ start_url: docsPrefix, scope: "/" }),
  ],
  ["sw.js", 'const BASE="/";'],
])(
  "comprueba el ámbito de %s incluso si ambas salidas coinciden",
  (file, content) => {
    expect(() =>
      checkPageScope(file, content, docsPrefix, new Set([file])),
    ).toThrow();
  },
);

it("detecta un recurso ausente incluso si ambas copias del HTML lo enlazan", async () => {
  const html =
    '<link rel="canonical" href="https://medinacaj.github.io/descubriendo-vzla/">' +
    '<script src="/descubriendo-vzla/js/explore-experiences.js"></script>';
  for (const dir of [docs, artifact])
    await writeFile(dir + "/index.html", html);
  await expect(verifyPagesParity(docs, artifact, media)).rejects.toThrow(
    /sin destino/,
  );
});

it("comprueba también los candidatos de srcset", () => {
  const html =
    '<link rel="canonical" href="https://medinacaj.github.io/descubriendo-vzla/">' +
    '<img src="media/foto-prueba.webp" srcset="media/foto-prueba.webp 1x, media/foto-ausente.webp 2x">';
  expect(() =>
    checkPageScope(
      "index.html",
      html,
      docsPrefix,
      new Set(["index.html", photo]),
    ),
  ).toThrow(/foto-ausente/);
});
