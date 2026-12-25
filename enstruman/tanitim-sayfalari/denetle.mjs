// Üretilen sayfaları denetler; hata varsa 1 ile çıkar. uret.mjs sonunda kendiliğinden çalışır.
// Baktıkları: başlık/özet/canonical/hreflang, ders vaadi, 18+ ve yapay zekâ yazısı, yasak sözler, kaynak ve kanıt, sayfalar arası
// benzerlik, kırık bağlantı ve çapa, 320 ve 390 px'te yana taşma, sunucu yamasının verdiği yanıt ve site haritası.
// Metnin kanıtla ANLAMCA uyuştuğunu betik bilemez, bir insan ya da eleştirmen okur; okununca --onayla metnin özetini onay.json'a yazar ve
// metin sonradan değişirse burada hata çıkar.
// Dış kaynak bağlantılarını yeniden açmaz: kaynak-durumu.json'daki son açılışa bakar (yenilemek: kaynak-denetle.py).
import { execFileSync } from "node:child_process";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { yamaliSunucu } from "./yama/dene.mjs";

const BURASI = dirname(fileURLToPath(import.meta.url));
const WEB = join(BURASI, "../web");
const CIKTI = join(BURASI, "cikti/web/calgi");
const ALAN = "https://enstruman.vardan.systems";
const DILLER = ["tr", "en"];
const oku = (yol) => JSON.parse(readFileSync(yol, "utf8"));
const adres = { tr: (id) => `/calgi/${id}`, en: (id) => `/en/instrument/${id}` };
let hata = 0;
const h = (...a) => (hata++, console.log("HATA", ...a));

const { calgilar } = oku(join(CIKTI, "liste.json"));
const dersler = Map.groupBy(oku(join(WEB, "dersler.json")).dersler, (d) => d.enstruman);
const { kaynaklar: DURUM } = oku(join(BURASI, "kaynak-durumu.json"));
const YASAK = /garanti|ücretsiz|bedava|(?<!\p{L})en iyi|guarantee|(?<!\p{L})free(?!\p{L}| reed|-reed)|(?<!\p{L})best(?!\p{L})|onaylı|approved by|certified|official app|resmî uygulama/u; // küçük harfe çevrilmiş metinde aranır
const UYGULAMA = /müzik hocam|my music teacher|uygulamada|uygulamamız|uygulamayı|(?<!\p{L})apps?(?!\p{L})/u; // çalgı metninde geçmez: uygulama iddiası yalnız üreticinin kalıbından gelir
const ONAY = join(BURASI, "onay.json");
const ozetle = (c) => createHash("sha256").update(JSON.stringify([c.tr, c.en, c.kaynaklar])).digest("hex").slice(0, 16);
if (process.argv.includes("--onayla")) writeFileSync(ONAY, `${JSON.stringify(Object.fromEntries(calgilar.map((id) => [id, ozetle(oku(join(BURASI, "icerik", `${id}.json`)))])), null, 1)}\n`);
const onay = existsSync(ONAY) ? oku(ONAY) : {};
const coz = (s) => s.replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const duz = (s) => coz(s.replace(/<(style|script|sup|svg)\b[\s\S]*?<\/\1>/g, " ").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
const tek = (html, re) => [...html.matchAll(re)].map((m) => coz(m[1]));

// ---------- 1. durağan denetim ----------
const sayfalar = new Map();
for (const id of calgilar) for (const dil of DILLER) sayfalar.set(adres[dil](id), { id, dil, html: readFileSync(join(CIKTI, dil, `${id}.html`), "utf8") });
const basliklar = new Map(), ozetler = new Map();
for (const [yol, { id, dil, html }] of sayfalar) {
  const [baslik] = tek(html, /<title>([^<]*)<\/title>/g), [ozet] = tek(html, /<meta name="description" content="([^"]*)"/g);
  if (!baslik || baslik.length > 60) h(yol, "başlık boyu", baslik?.length);
  if (!ozet || ozet.length < 100 || ozet.length > 160) h(yol, "özet boyu", ozet?.length);
  if (basliklar.has(baslik)) h(yol, "aynı başlık", basliklar.get(baslik));
  if (ozetler.has(ozet)) h(yol, "aynı özet", ozetler.get(ozet));
  basliklar.set(baslik, yol), ozetler.set(ozet, yol);
  if (tek(html, /<html lang="([^"]+)"/g)[0] !== dil) h(yol, "lang");
  if (tek(html, /<h1>([^<]*)<\/h1>/g).length !== 1) h(yol, "h1 tek değil");
  if (tek(html, /rel="canonical" href="([^"]+)"/g).join() !== ALAN + yol) h(yol, "canonical");
  const dilli = Object.fromEntries([...html.matchAll(/rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)].map((m) => [m[1], m[2]]));
  if (dilli.tr !== ALAN + adres.tr(id) || dilli.en !== ALAN + adres.en(id) || dilli["x-default"] !== dilli.en) h(yol, "hreflang", JSON.stringify(dilli));
  try { JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]); } catch { h(yol, "ld+json bozuk"); }

  const metin = duz(html);
  const [ai, yas, yakinda] = dil === "tr" ? ["yapay zekâ", "18 yaş ve üstü", "dersi yakında"] : ["is an AI", "ages 18 and over", "lessons are coming soon"];
  if (!metin.includes(ai)) h(yol, "yapay zekâ yazısı yok");
  if (!metin.includes(yas)) h(yol, "18+ yazısı yok");
  const vaat = html.includes('class="dersler"');
  if (vaat !== dersler.has(id)) h(yol, "ders vaadi dersler.json ile uyuşmuyor");
  if (!vaat && !metin.includes(yakinda)) h(yol, "'dersi yakında' yazısı yok");
  if (vaat && dersler.get(id).some((d) => !metin.includes(dil === "tr" ? d.baslik : d.en))) h(yol, "ders adı eksik");
  const y = `${metin} ${baslik} ${ozet}`.toLocaleLowerCase(dil).match(YASAK);
  if (y) h(yol, "yasak söz:", y[0]);

  // Kaynak ve kanıt
  const c = oku(join(BURASI, "icerik", `${id}.json`)), kanit = oku(join(BURASI, "kanit", `${id}.json`));
  if (dil === "tr" && onay[id] !== ozetle(c)) h(id, "metin onaydan sonra değişmiş: kanıtla yeniden karşılaştır, sonra --onayla");
  const u = JSON.stringify(c[dil]).toLocaleLowerCase(dil).match(UYGULAMA);
  if (u) h(yol, "çalgı metninde uygulama sözü:", u[0]);
  if (/noindex/i.test(html)) h(yol, "noindex");
  for (const g of tek(html, /property="og:image" content="([^"]+)"/g)) if (!g.startsWith(ALAN) || !existsSync(join(WEB, g.slice(ALAN.length)))) h(yol, "paylaşım görseli yok", g);
  if (c.kaynaklar.length < 2) h(yol, "2'den az kaynak");
  for (const k of c.kaynaklar) if (DURUM[k.url]?.durum !== 200) h(yol, "açılmamış kaynak", k.url);
  const no = new Set(c.kaynaklar.map((k) => k.no));
  const t = c[dil];
  const alanlar = [["giris", t.giris], ...["nedir", "ses", "adimlar", "hatalar"].flatMap((b) => t[b].map((p, i) => [`${b}.${i}`, p]))];
  for (const [alan, p] of alanlar) {
    if (!p.k?.length) h(yol, alan, "kaynaksız");
    for (const k of p.k || []) if (!no.has(k) || !kanit.some((z) => z.alan === alan && z.k === k && z.alinti)) h(yol, alan, "kanıtsız kaynak", k);
  }
  const govde = alanlar.map(([, p]) => `${p.b || ""} ${p.m}`).join(" ").toLocaleLowerCase(dil).match(/\p{L}+/gu);
  if (govde.length < 350) h(yol, "ince sayfa:", govde.length, "sözcük");
  sayfalar.get(yol).dizi = new Set(govde.slice(0, -4).map((_, i) => govde.slice(i, i + 5).join(" ")));
}
let enBenzer = [0];
for (const dil of DILLER) {
  const l = [...sayfalar].filter(([, s]) => s.dil === dil);
  l.forEach(([a, x], i) => l.slice(i + 1).forEach(([b, y]) => {
    const oran = [...x.dizi].filter((d) => y.dizi.has(d)).length / Math.min(x.dizi.size, y.dizi.size);
    if (oran > enBenzer[0]) enBenzer = [oran, a, b];
    if (oran > 0.08) h(a, b, "benzer sayfa", oran.toFixed(3));
  }));
}

// ---------- 2. sunucu yaması, bağlantılar, taşma ----------
const ayar = { yasal_acik: 1, yayin_ios: 1, yayin_android: 1 };
const sunucu = await yamaliSunucu(ayar);
const dosya = (yol) => (/^\/(site\/|simge\.svg$)/.test(yol) ? join(WEB, yol) : null);
const yanit = async (yol) => {
  const d = dosya(yol);
  if (d) return existsSync(d) ? new Response(readFileSync(d), { headers: { "Content-Type": yol.endsWith(".svg") ? "image/svg+xml" : "application/octet-stream" } }) : new Response("", { status: 404 });
  return sunucu.iste(yol);
};
const harita = await (await yanit("/sitemap.xml")).text();
const haritada = new Set(tek(harita, /<loc>([^<]+)<\/loc>/g));
for (const yol of sayfalar.keys()) if (!haritada.has(ALAN + yol)) h("site haritasında yok", yol);
for (const y of ["/tr", "/en", "/destek", "/gizlilik"]) if (!haritada.has(ALAN + y)) h("site haritasından eski adres düşmüş", y);
if (haritada.size !== tek(harita, /<loc>([^<]+)<\/loc>/g).length) h("site haritasında yinelenen adres");
for (const y of ["/calgi/yok-boyle-calgi", "/en/instrument/..%2f", "/calgi/", "/en/instrument/GITAR"]) if ((await yanit(y)).status !== 404) h("404 beklenirdi", y);

const egik = await yanit("/calgi/gitar/");
if (egik.status !== 301 || egik.headers.get("location") !== `${ALAN}/calgi/gitar`) h("sonu eğik çizgili adres yönlenmiyor", egik.status);

const http = createServer(async (req, res) => {
  const r = await yanit(new URL(req.url, "http://x").pathname).catch((e) => new Response(String(e), { status: 500 }));
  res.writeHead(r.status, Object.fromEntries(r.headers)).end(Buffer.from(await r.arrayBuffer()));
});
await new Promise((t) => http.listen(0, "127.0.0.1", t));
const TABAN = `http://127.0.0.1:${http.address().port}`;
let playwright;
try { playwright = createRequire(import.meta.url)("playwright"); } catch { playwright = createRequire(join(execFileSync("npm", ["root", "-g"], { encoding: "utf8" }).trim(), "x.js"))("playwright"); }
const tarayici = await playwright.chromium.launch();
const bakilan = new Map();
const kuyruk = [...sayfalar.keys()];
let bagSayisi = 0;
async function gez() {
  const s = await tarayici.newPage();
  let simdiki = "";
  s.on("console", (m) => m.type() === "error" && h(simdiki, "tarayıcı:", m.text()));
  s.on("requestfailed", (r) => h(simdiki, "istek düştü", r.url()));
  while (kuyruk.length) {
    const yol = (simdiki = kuyruk.shift());
    await s.setViewportSize({ width: 320, height: 800 });
    const r = await s.goto(TABAN + yol, { waitUntil: "load" });
    if (r.status() !== 200) h(yol, "durum", r.status());
    await s.evaluate(() => document.fonts.ready);
    for (const en of [320, 390]) {
      await s.setViewportSize({ width: en, height: 800 });
      const tasan = await s.evaluate(() => {
        const g = document.documentElement.clientWidth;
        const l = [...document.querySelectorAll("body *")].filter((e) => !e.closest("svg[width='0']") && !e.closest("svg.resim > *")).filter((e) => { const k = e.getBoundingClientRect(); return k.width && (k.right > g + 0.5 || k.left < -0.5); });
        return { sayfa: document.documentElement.scrollWidth - g, l: l.slice(0, 3).map((e) => `${e.tagName}.${e.className} ${e.textContent.slice(0, 30)}`) };
      });
      if (tasan.sayfa > 0 || tasan.l.length) h(yol, `${en}px taşma`, JSON.stringify(tasan));
    }
    const { baglar, capa } = await s.evaluate(() => ({
      baglar: [...document.querySelectorAll("a[href]")].map((a) => a.getAttribute("href")),
      capa: [...document.querySelectorAll("a[href^='#'],use[href^='#']")].map((a) => a.getAttribute("href")).filter((x) => !document.getElementById(x.slice(1))),
    }));
    if (capa.length) h(yol, "boş çapa", capa.join(" "));
    for (const b of baglar) {
      bagSayisi++;
      if (b.startsWith("#")) continue;
      if (b.startsWith("/")) {
        if (!bakilan.has(b)) bakilan.set(b, yanit(b).then((x) => x.status));
        if ((await bakilan.get(b)) !== 200) h(yol, "kırık iç bağlantı", b, await bakilan.get(b));
      } else if (DURUM[b]?.durum !== 200) h(yol, "açıldığı görülmemiş dış bağlantı", b);
    }
    if ((await s.content()).includes("yakinda-->")) h(yol, "mağaza blokları çözülmemiş");
  }
  await s.close();
}
await Promise.all([gez(), gez(), gez()]);
// Mağaza düğmelerinin öbür durumları ("yakında" yazıları) birer kısa ve uzun sayfada denenir.
for (const [ios, android] of [[0, 0], [1, 0], [0, 1]]) {
  Object.assign(ayar, { yayin_ios: ios, yayin_android: android });
  kuyruk.push("/calgi/bas-gitar", "/en/instrument/baglama", "/calgi/ney", "/en/instrument/didgeridoo");
  await Promise.all([gez(), gez()]);
}
await tarayici.close();
http.close();
sunucu.kapat();

console.log(`${sayfalar.size} sayfa, ${sayfalar.size * 2} ekran ölçümü, ${bagSayisi} bağlantı; en benzer iki sayfa %${(enBenzer[0] * 100).toFixed(1)} (${enBenzer.slice(1).join(" ~ ")})`);
console.log(`${hata} hata`);
process.exit(hata ? 1 : 0);
