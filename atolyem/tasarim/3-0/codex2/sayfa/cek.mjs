// son/*.html → cik/<ad>.png (2x) + denetim; node cek.mjs [süzgeç,süzgeç]
import { createRequire } from "node:module"; import http from "node:http"; import { readFileSync, readdirSync, existsSync } from "node:fs";
const { chromium } = createRequire("/home/user/atl/cizim/x.js")("playwright"); const suz = (process.argv[2] || "").split(",");
const B = { renk: [780, 680], menu: [390, 300], yazi: [390, 330], fotodili: [390, 330] };
const L = readdirSync("son").filter((x) => x.endsWith(".html") && suz.some((z) => x.startsWith(z)));
const TUR = { html: "text/html; charset=utf-8", jpg: "image/jpeg", webp: "image/webp", svg: "image/svg+xml", png: "image/png" };
const s = http.createServer((q, y) => { const u = decodeURIComponent(q.url.split("?")[0]); const ad = u.slice(3); const yol = !u.startsWith("/g/") ? "son" + u : existsSync("g/" + ad) ? "g/" + ad : "../gorunus/g2/" + ad; if (/^[\w./-]+$/.test(u) && !u.includes("..") && existsSync(yol)) { y.writeHead(200, { "content-type": TUR[yol.split(".").pop()] }); return y.end(readFileSync(yol)); } y.writeHead(404); y.end(); }).listen(8095, "127.0.0.1");
const t = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: "127.0.0.1" } } : {});
const is = async (f) => { const [W, H] = B[f.split("-")[0]] || [390, 844]; const c = await t.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2 }); const p = await c.newPage(), not = []; p.on("requestfailed", (r) => not.push("YOK " + r.url().slice(0, 80))); p.on("response", (r) => r.status() >= 400 && not.push(r.status() + " " + r.url().slice(21, 80)));
  await p.goto("http://127.0.0.1:8095/" + f, { waitUntil: "load", timeout: 40000 }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(350);
  await p.screenshot({ path: "cik/" + f.replace(".html", ".png"), clip: { x: 0, y: 0, width: W, height: H } });
  const r = await p.evaluate(([W, H]) => { const R = document.createRange(), o = []; const w = document.createTreeWalker(document.body, 4); let n; while ((n = w.nextNode())) { if (!n.textContent.trim() || n.parentElement.closest("svg,style,script")) continue; const cs = getComputedStyle(n.parentElement); if (cs.visibility === "hidden" || cs.display === "none") continue; R.selectNodeContents(n); const b = R.getBoundingClientRect(); if (!b.width) continue; const y = n.textContent.trim().slice(0, 18), f = parseFloat(cs.fontSize); if (b.top > H || b.left > W) continue; if (b.left < 5 || b.right > W - 5) o.push("KENAR " + y + " " + b.left.toFixed(0) + "-" + b.right.toFixed(0)); if (f < 12) o.push("KÜÇÜK " + y); }
    for (const e of document.querySelectorAll("button")) { if (e.scrollWidth > e.clientWidth + 1) o.push("DÜĞME " + e.textContent.trim().slice(0, 20)); const b = e.getBoundingClientRect(); if (b.top < H && (b.width < 43 || b.height < 43)) o.push("DAR " + (e.textContent.trim().slice(0, 14) || e.getAttribute("aria-label")) + " " + b.width.toFixed(0) + "x" + b.height.toFixed(0)); }
    return o; }, [W, H]);
  console.log(f.replace(".html", ""), r.concat(not).slice(0, 7).join(" | ") || "temiz"); await c.close(); };
const K = [...L]; await Promise.all([1, 2, 3, 4].map(async () => { while (K.length) await is(K.shift()); }));
await t.close(); s.close();
