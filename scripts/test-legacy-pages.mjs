import { chromium, expect } from "@playwright/test";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
const server = createServer(async (req, res) => {
  try {
    const path = new URL(req.url, "http://localhost").pathname;
    if (!/^\/descubriendovenezuela\/(?:[a-z0-9-]+\/)*$/.test(path))
      throw Error();
    const html = await readFile("work/legacy-pages" + path + "index.html");
    res.writeHead(200, { "content-type": "text/html;charset=utf-8" }).end(html);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
});
try {
  for (const js of [true, false]) {
    const page = await browser.newPage({ javaScriptEnabled: js });
    await page.route("https://medinacaj.github.io/**", (r) =>
      r.fulfill({
        status: 200,
        contentType: "text/html",
        body: "Destino simulado",
      }),
    );
    for (const path of [
      "",
      "mapa/",
      "explorar/",
      "lugares/museo-de-los-ninos-de-caracas/",
      "regiones/falcon/",
    ]) {
      const query = "?guardados=1&plan=1#noticias";
      const got =
        "http://127.0.0.1:" +
        server.address().port +
        "/descubriendovenezuela/" +
        path +
        query;
      const dest =
        "https://medinacaj.github.io/descubriendo-vzla/" +
        path.replace(
          "museo-de-los-ninos-de-caracas",
          "museo-de-los-ninos-caracas",
        ) +
        (js ? query : "");
      await page.goto(got, { waitUntil: "commit" });
      await expect(page).toHaveURL(dest);
      console.log(js, path, "OK");
    }
    await page.close();
  }
} finally {
  await browser.close();
  server.close();
}
