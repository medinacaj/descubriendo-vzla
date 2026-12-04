import { rm, mkdir, cp, writeFile, readFile, readdir } from "node:fs/promises";
import { execFileSync } from "node:child_process";
// Only this disposable artifact is cleaned. Never remove the checked-in docs or data.
const destination = "work/pages";
const repository = process.env.GITHUB_REPOSITORY || "medinacaj/descubriendo-vzla";
const coordinates = /^(medinacaj)\/(descubriendo-vzla|descubriendovenezuela)$/.exec(repository);
if (!coordinates) throw new Error("Repositorio Pages no reconocido: " + repository);
const prefix = "/" + coordinates[2] + "/";
const legacyPrefix = "/descubriendovenezuela/";
const publicOrigin = "https://medinacaj.github.io";
const isText = /\.(html|js|css|json|webmanifest|xml|txt|svg)$/i;

async function alignPublicPaths(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = dir + "/" + entry.name;
    if (entry.isDirectory()) { await alignPublicPaths(path); continue; }
    if (!isText.test(path)) continue;
    const before = await readFile(path, "utf8");
    // Reescribir solo URLs de nuestro sitio y referencias raíz, no URLs externas.
    const after = before.replaceAll(publicOrigin + legacyPrefix, publicOrigin + prefix)
      .replace(/(?<![\w.\/-])\/descubriendovenezuela\//g, prefix);
    if (after !== before) await writeFile(path, after);
  }
}

await rm(destination, { recursive: true, force: true });
await mkdir(destination, { recursive: true });
execFileSync(process.execPath, ["scripts/build-pages.mjs"], {
  stdio: "inherit",
  env: { ...process.env, PAGES_OUTPUT_DIR: destination },
});
await alignPublicPaths(destination);
const explorer = await readFile(destination + "/explorar/index.html", "utf8");
const worker = await readFile(destination + "/sw.js", "utf8");
if (!explorer.includes('rel="canonical" href="' + publicOrigin + prefix + 'explorar/"') ||
    !explorer.includes('src="' + prefix + 'js/explore-experiences.js"') ||
    !worker.includes('BASE="' + prefix + '"')) throw new Error("Prefijo público inconsistente");
await cp("docs/media", destination + "/media", { recursive: true });
await writeFile(destination + "/.nojekyll", "");
