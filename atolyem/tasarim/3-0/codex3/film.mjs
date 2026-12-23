// son/hareket-*.html animasyonlarını kare kare çeker → cik/h-<ad>/000.png (6 s, 12 kare/s)
import { createRequire } from "node:module"; import http from "node:http"; import { readFileSync, readdirSync, existsSync, mkdirSync } from "node:fs";
const { chromium } = createRequire("/home/user/atl/cizim/x.js")("playwright");
const TUR = { html: "text/html; charset=utf-8", jpg: "image/jpeg", webp: "image/webp", svg: "image/svg+xml", png: "image/png" };
const s = http.createServer((q, y) => { const u = decodeURIComponent(q.url.split("?")[0]); const ad = u.slice(3); const yol = !u.startsWith("/g/") ? "son" + u : existsSync("g/" + ad) ? "g/" + ad : "../gorunus/g2/" + ad; if (!u.includes("..") && existsSync(yol)) { y.writeHead(200, { "content-type": TUR[yol.split(".").pop()] }); return y.end(readFileSync(yol)); } y.writeHead(404); y.end(); }).listen(8094, "127.0.0.1");
const t = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: "127.0.0.1" } } : {});
const L = readdirSync("son").filter((f) => f.startsWith("hareket-") && f.includes(process.argv[2] || ""));
await Promise.all(L.map(async (f) => { const ad = f.slice(8, -5); mkdirSync("cik/h-" + ad, { recursive: true }); const p = await (await t.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.5 })).newPage(); await p.goto("http://127.0.0.1:8094/" + f); await p.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map((i) => i.decode().catch(() => {}))); });
  const n = await p.evaluate(() => { const a = document.getAnimations(); a.forEach((x) => x.pause()); window.__a = a; return [a.length, [...new Set(a.map((x) => x.effect.getTiming().duration))].join()]; });
  for (let i = 0; i < 72; i++) { await p.evaluate((ms) => window.__a.forEach((x) => { x.currentTime = ms; }), (i * 6000) / 72); await p.screenshot({ path: `cik/h-${ad}/${String(i).padStart(3, "0")}.jpg`, quality: 88, type: "jpeg" }); }
  console.log(ad, "animasyon:", n[0], "süreler:", n[1]); }));
await t.close(); s.close();
