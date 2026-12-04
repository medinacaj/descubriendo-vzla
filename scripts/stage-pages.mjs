import { rm, mkdir, cp, writeFile, readFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { artifactPrefix } from "./pages-paths.mjs";
// Only this disposable artifact is cleaned. Never remove the checked-in docs or data.
const destination = "work/pages";
const prefix = artifactPrefix(process.env.GITHUB_REPOSITORY);
const publicOrigin = "https://medinacaj.github.io";

await rm(destination, { recursive: true, force: true });
await mkdir(destination, { recursive: true });
execFileSync(process.execPath, ["scripts/build-pages.mjs"], {
  stdio: "inherit",
  env: { ...process.env, PAGES_OUTPUT_DIR: destination },
});
const explorer = await readFile(destination + "/explorar/index.html", "utf8");
const worker = await readFile(destination + "/sw.js", "utf8");
if (!explorer.includes('rel="canonical" href="' + publicOrigin + prefix + 'explorar/"') ||
    !explorer.includes('src="' + prefix + 'js/explore-experiences.js"') ||
    !worker.includes('BASE="' + prefix + '"')) throw new Error("Prefijo público inconsistente");
await cp("docs/media", destination + "/media", { recursive: true });
await writeFile(destination + "/.nojekyll", "");
