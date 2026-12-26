// Adım fotoğrafları: küçük ve geniş görünüm, tam ekran pencere, geri ve Escape, yüklenemeyen fotoğraf.
// Çalıştırma: NODE_PATH=$(npm root -g) node sofrato/deneme/adim-foto.mjs (yerel sunucular açıkken)
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const t = await chromium.launch();
const ctx = await t.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: "tr-TR" });
await ctx.addInitScript((z) => localStorage.setItem("sofrato", JSON.stringify({ cihaz: "foto-cihaz-0001-abcdef", ayar: { gorunum: "acik", sef: "ada" }, onay: { t: z, surum: 2 } })), Date.now());
const p = await ctx.newPage();
const hatalar = []; p.on("pageerror", (e) => hatalar.push(e.message));
let gecen = 0, toplam = 0; const k = (ad, ok) => { toplam++; if (ok) gecen++; console.log((ok ? "  ✓ " : "  ✗ ") + ad); };
await p.goto("http://127.0.0.1:5173/");
await p.waitForFunction(() => !!window.__sofrato);
await p.evaluate(() => { const x = window.__sofrato; x.git("tarif", x.tarifBul("menemen")); });
await p.locator("#adim-baslik").click();
await p.waitForTimeout(800);
const kucuk = p.locator(".adim-listesi .foto");
const fotolu = await p.evaluate(() => window.__sofrato.tarifBul("menemen").adimlar.map((a) => !!a.foto));
const fotoSayisi = fotolu.filter(Boolean).length;
await p.waitForFunction(() => document.querySelectorAll(".adim-listesi .foto.hazir").length >= 2, null, { timeout: 8000 }).catch(() => {});
k(`menemen: fotoğrafı olan her adımda küçük fotoğraf (${fotoSayisi})`, fotoSayisi > 1 && (await kucuk.count()) === fotoSayisi);
k("fotoğrafsız adımda bileşen yok", (await Promise.all(fotolu.map(async (f, i) => f || (await p.locator(".adim-listesi li").nth(i).locator(".foto").count()) === 0))).every(Boolean));
await kucuk.first().scrollIntoViewIfNeeded();
await kucuk.first().click();
await p.waitForTimeout(400);
k("dokununca tam ekran açılır", await p.evaluate(() => !!document.querySelector("dialog[open]")));
k("büyük fotoğraf yüklenir", await p.waitForFunction(() => document.querySelector("dialog[open] .buyuk-foto.hazir"), null, { timeout: 5000 }).then(() => true).catch(() => false));
await p.keyboard.press("Escape");
await p.waitForTimeout(300);
k("Escape pencereyi kapatır", await p.evaluate(() => !document.querySelector("dialog[open]")));
k("Escape tarif ekranından çıkarmaz", await p.evaluate(() => window.__sofrato.ui.ekran === "tarif"));
await kucuk.first().click();
await p.waitForTimeout(300);
await p.locator("dialog[open] .kapat").click();
await p.waitForTimeout(300);
k("kapat düğmesi kapatır", await p.evaluate(() => !document.querySelector("dialog[open]")));
// Geri tuşu (Android) önce fotoğrafı kapatır, ekranda kalır
await kucuk.first().click();
await p.waitForTimeout(300);
await p.evaluate(() => window.__sofrato.geri());
await p.waitForTimeout(300);
k("geri önce fotoğrafı kapatır", await p.evaluate(() => !document.querySelector("dialog[open]") && window.__sofrato.ui.ekran === "tarif"));
// Adım açılınca geniş fotoğraf
await p.locator(".adim-listesi li").first().locator(".adim-dugme").click();
await p.waitForTimeout(500);
k("açık adımda geniş fotoğraf", (await p.locator(".adim-listesi li").first().locator(".foto.genis").count()) === 1);
// Bozuk adres: bileşen kendini gizler
await p.route("**/tarifler/adim/menemen-5.jpg", (r) => r.fulfill({ status: 404, body: "yok" }));
await p.evaluate(() => { const x = window.__sofrato; x.git("mutfak"); });
await p.waitForTimeout(300);
await p.reload();
await p.waitForFunction(() => !!window.__sofrato);
await p.evaluate(() => { const x = window.__sofrato; x.git("tarif", x.tarifBul("menemen")); });
await p.locator("#adim-baslik").click();
await p.waitForTimeout(1500);
await p.locator(".adim-listesi .foto").last().scrollIntoViewIfNeeded(); // küçük fotoğraflar yaklaşınca yüklenir
await p.waitForTimeout(800);
k("yüklenemeyen fotoğraf görünmez", (await p.locator(".adim-listesi .foto").count()) === fotoSayisi - 1);
k("sayfa hatası yok", hatalar.length === 0);
console.log(`${gecen}/${toplam} geçti`, hatalar.slice(0, 2));
await t.close();
