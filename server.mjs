import { createServer } from "node:http";
import { readFileSync } from "node:fs";
const html = readFileSync(new URL("index.html", import.meta.url));
createServer((req, res) => {
  if (!["/", "/index.html"].includes(req.url.split("?")[0]))
    return res.writeHead(404).end();
  res
    .writeHead(200, {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-cache",
      "X-Content-Type-Options": "nosniff",
    })
    .end(html);
}).listen(3000, "0.0.0.0");
