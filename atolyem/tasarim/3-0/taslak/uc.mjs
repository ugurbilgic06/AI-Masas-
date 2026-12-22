import { createRequire } from "node:module"; import http from "node:http"; import fs from "node:fs"; import path from "node:path";
const { chromium } = createRequire(import.meta.url)("playwright"); const K = import.meta.dirname;
const s = http.createServer((q, y) => { const f = path.join(K, decodeURIComponent(q.url.split("?")[0])); if (!f.startsWith(K) || !fs.existsSync(f)) { y.writeHead(404); return y.end(); } y.writeHead(200, { "content-type": f.endsWith("html") ? "text/html" : f.endsWith("js") ? "text/javascript" : "application/octet-stream" }); fs.createReadStream(f).pipe(y); }).listen(8097, "127.0.0.1");
const t = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }); const p = await t.newPage({ viewport: { width: 960, height: 960 } });
p.on("console", (m) => console.log(m.text().slice(0, 300))); p.on("pageerror", (e) => console.log("HATA", e.message));
await p.goto("http://127.0.0.1:8097/uc.html"); await p.waitForFunction(() => window.hazir, null, { timeout: 40000 });
const [a, e, u] = process.argv.slice(2).map(Number); if (process.argv.length > 4) await p.evaluate(([a, e, u]) => window.ciz(a, e, u), [a, e, u]);
fs.writeFileSync("cik/uc.png", Buffer.from((await p.evaluate(() => document.querySelector("canvas").toDataURL("image/png"))).split(",")[1], "base64"));
await t.close(); s.close();
