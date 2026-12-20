import { build } from "esbuild";
import { readFileSync, writeFileSync } from "node:fs";
const js = (
  await build({
    entryPoints: ["app.tsx"],
    bundle: true,
    write: false,
    minify: true,
    define: { "process.env.NODE_ENV": '"production"' },
  })
).outputFiles[0].text;
writeFileSync(
  "index.html",
  `<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#163459"><title>警察官試験ノート｜高卒程度の採用試験対策</title><style>${readFileSync("style.css", "utf8").replace("hero.png", "data:image/png;base64," + readFileSync("hero.png").toString("base64"))}</style></head><body><div id="root">JavaScriptを有効にしてブラウザで開いてください。</div><script>${js.replaceAll("</script", "<\\/script")}</script></body></html>`,
);
