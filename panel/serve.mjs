import { loadNodeRuntime } from "@php-wasm/node";
import { PHP } from "@php-wasm/universal";
import https from "node:https";
import fs from "node:fs";
import path from "node:path";
const php = new PHP(
  await loadNodeRuntime("8.2", { emscriptenOptions: { processId: 1 } }),
);
php.mkdir("/home/web/admin");
for (let f of fs.readdirSync("preview/admin"))
  php.writeFile("/home/web/admin/" + f, fs.readFileSync("preview/admin/" + f));
let queue = Promise.resolve();
https
  .createServer(
    { key: fs.readFileSync("test.key"), cert: fs.readFileSync("test.crt") },
    async (req, res) => {
      let uri = new URL(req.url, "https://localhost"),
        page = uri.pathname;
      if (page === "/admin/") {
        let chunks = [];
        for await (let c of req) chunks.push(c);
        queue = queue
          .then(async () => {
            let body = Buffer.concat(chunks);
            let r = await php.run({
              scriptPath: "/home/web/admin/index.php",
              protocol: "https",
              relativeUri: req.url,
              method: req.method,
              headers: {
                cookie: req.headers.cookie || "",
                "content-type": req.headers["content-type"] || "",
              },
              $_SERVER: { REMOTE_ADDR: "127.0.0.1" },
              body: body.length ? body : undefined,
            });
            if (r.errors) console.log(r.errors.slice(0, 140));
            if (php.fileExists("/home/.vem-pulsove/activar.txt"))
              fs.writeFileSync(
                "temp-code",
                php.readFileAsText("/home/.vem-pulsove/activar.txt"),
              );
            let h = r.headers;
            delete h["content-length"];
            res.writeHead(r.httpStatusCode, h);
            res.end(r.bytes);
          })
          .catch((e) => {
            console.log(e.message);
            res.writeHead(500);
            res.end();
          });
        return;
      }
      let file = path.resolve(
        "preview",
        "." + page + (page.endsWith("/") ? "index.html" : ""),
      );
      if (
        !file.startsWith(path.resolve("preview") + "/") ||
        !fs.existsSync(file) ||
        file.endsWith(".php")
      ) {
        res.writeHead(404);
        res.end();
        return;
      }
      res.setHeader(
        "Content-Type",
        {
          ".js": "application/javascript",
          ".html": "text/html; charset=UTF-8",
          ".css": "text/css",
          ".webp": "image/webp",
          ".json": "application/json",
        }[path.extname(file)] || "application/octet-stream",
      );
      res.end(fs.readFileSync(file));
    },
  )
  .listen(8443, "127.0.0.1", () => console.log("QA ready"));
