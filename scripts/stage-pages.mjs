import { rm, mkdir, copyFile, writeFile, readFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { catalogSchema } from "../content/schema.mjs";
import { artifactPrefix } from "./pages-paths.mjs";
import {
  catalogMedia,
  publicFiles,
  verifyPagesParity,
} from "./pages-inventory.mjs";

const destination = "work/pages";
const prefix = artifactPrefix(process.env.GITHUB_REPOSITORY);
const media = catalogMedia(
  catalogSchema.parse(
    JSON.parse(await readFile("content/places.json", "utf8")),
  ),
);

// Solo se limpia el artefacto desechable. Revisar docs antes de leer o copiar medios.
await rm(destination, { recursive: true, force: true });
await publicFiles("docs", media);
await mkdir(destination + "/media", { recursive: true });
execFileSync(process.execPath, ["scripts/build-pages.mjs"], {
  stdio: "inherit",
  env: { ...process.env, PAGES_OUTPUT_DIR: destination },
});
for (const file of media)
  await copyFile("docs/" + file, destination + "/" + file);
await writeFile(destination + "/.nojekyll", "");

const count = await verifyPagesParity("docs", destination, media, prefix);
console.log(
  "Inventario público validado para " + prefix + " (" + count + " archivos).",
);
