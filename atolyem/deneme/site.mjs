// Türkçe site (sunucu 0.13.11): tanıtım sayfası, atölyeler ve proje listesi, 47 tarif sayfası, destek ve yasal sayfalar,
// site haritası. Sonda İngilizce site (global/site): dosyalardaki proje satırları katalogla aynı mı.
// Sayfaları sunucunun gerçek yolundan ister (Host: atolyem.test; yerelde localhost uygulamayı açar).
// Kullanım: NODE_PATH=$(npm root -g) node atolyem/deneme/site.mjs
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const { chromium, devices } = createRequire(import.meta.url)("playwright");

const KOK = path.resolve(import.meta.dirname, "..");
const D = path.join(process.env.ATOLYEM_DENEME || "/tmp/atolyem-deneme", "site");
fs.mkdirSync(D, { recursive: true });
const oku = (y) => JSON.parse(fs.readFileSync(path.join(KOK, y), "utf8"));

let gecti = 0, toplam = 0;
const bak = (ad, tamam, ek = "") => {
  toplam++;
  if (tamam) gecti++;
  console.log(`${tamam ? "GEÇTİ" : "KALDI"} · ${ad}${ek !== "" ? " · " + ek : ""}`);
};

// Katalog: örgü projeler.json'da, açık atölyeler kendi dosyalarında.
const atolyeler = oku("web/atolyeler.json").atolyeler.filter((a) => a.id === "orgu" || a.durum === "acik");
const katalog = atolyeler.flatMap((a) => oku(a.projeler || "web/projeler.json").projeler.filter((p) => p.id !== "serbest").map((p) => ({ ...p, atolye: a })));

const ayar = (govde) => fetch("http://127.0.0.1:8787/yonetim/ayar?kod=yerel-test-kodu-1234", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: govde, redirect: "manual" });
await ayar("magaza_ios=1&magaza_android=0&satis_acik=1");
// Yazının kâğıt zeminde (#f6f6f3) okunurluğu: küçük etikette en az 4,5.
const parlaklik = (renk) => {
  const [r, g, b] = renk.match(/\d+/g).slice(0, 3).map((x) => x / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const karsitlik = (renk) => (parlaklik("246,246,243") + 0.05) / (parlaklik(renk) + 0.05);

const tarayici = await chromium.launch({ args: ["--host-resolver-rules=MAP atolyem.test 127.0.0.1", "--no-proxy-server"] });
const ALAN = "http://atolyem.test:8787";
async function ac(yol, secenek, ad) {
  const c = await tarayici.newContext(secenek);
  const s = await c.newPage();
  const bozuk = [];
  s.on("response", (r) => r.status() >= 400 && r.url() !== ALAN + yol && bozuk.push(`${r.status()} ${r.url()}`));
  const r = await s.goto(ALAN + yol, { waitUntil: "networkidle" });
  if (ad) {
    // Görseller görünür olunca yüklenir: sonuna kadar inilir.
    await s.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 700) {
        scrollTo(0, y);
        await new Promise((t) => setTimeout(t, 40));
      }
      scrollTo(0, 0);
    });
    await s.waitForTimeout(300);
    await s.screenshot({ path: path.join(D, ad + ".png"), fullPage: true });
  }
  return { s, r, bozuk, kapat: () => c.close() };
}
const olc = (s) =>
  s.evaluate(() => ({
    tasan: document.documentElement.scrollWidth - innerWidth,
    kirik: [...document.images].filter((i) => i.complete && !i.naturalWidth).length,
    metin: document.body.innerText,
    magaza: document.querySelector(".al .yakinda")?.textContent ?? "",
    baslik: document.title,
    aciklama: document.querySelector("meta[name=description]").content,
    baglar: [...document.querySelectorAll(".projeler a")].map((a) => a.getAttribute("href")),
    atolye: [...document.querySelectorAll(".atolye h3")].map((h) => h.textContent),
    kapali: [...document.querySelectorAll(".atolye details:not([open])")].length,
  }));

const TEL = { ...devices["iPhone 13"], deviceScaleFactor: 1 };
const PC = { viewport: { width: 1280, height: 900 } };
for (const [ad, secenek] of [["telefon", TEL], ["bilgisayar", PC]]) {
  const { s, r, bozuk, kapat } = await ac("/", secenek, "ana-" + ad);
  const o = await olc(s);
  bak(`${ad}: ana sayfa açılıyor, taşma ve kırık görsel yok`, r.status() === 200 && o.tasan <= 0 && !o.kirik && !bozuk.length, [o.tasan, o.kirik, ...bozuk].join(" "));
  bak(`${ad}: bütün açık atölyeler sırayla`, JSON.stringify(o.atolye) === JSON.stringify(atolyeler.map((a) => a.ad)), o.atolye.join(", "));
  bak(`${ad}: ${katalog.length} projenin hepsine bağlantı var`, katalog.every((p) => o.baglar.includes("/p/" + p.id)) && o.baglar.length === katalog.length, o.baglar.length);
  bak(`${ad}: başlıkta sayı doğru`, o.metin.includes(`${atolyeler.length} atölye, ${katalog.length} proje`));
  bak(`${ad}: ücretsiz süre, yaş ve mağaza yazıyor`, /İlk 10 dakika ücretsiz, hesap gerekmez\. 18 yaş ve üzeri için\./.test(o.metin) && o.magaza.startsWith("App Store'da, yakında Google Play'de"), o.magaza);
  bak(`${ad}: arama açıklaması her el işini sayıyor`, /nakış, boncuk ve kil/.test(o.aciklama) && !/örgü ve tığ hocası/.test(o.baslik), o.baslik);
  const soru = await s.evaluate(() => [...document.querySelectorAll(".sorular details")].map((x) => x.textContent));
  bak(`${ad}: sorular (yapay zekâ, kayıt, plan dakikaları, yaş)`, soru.length === 7 && /yapay zekâ/.test(soru[0]) && soru.some((x) => /55 güne kadar/.test(x)) && soru.some((x) => /ayda Hoca 45, Usta 65 dakika/.test(x)) && soru.some((x) => /18 yaş/.test(x)), soru.length);
  bak(`${ad}: yapay zekâ görselleri işaretli`, /FOTOĞRAF YAPAY ZEKÂYLA ÜRETİLDİ/i.test(o.metin) && /PROJE FOTOĞRAFLARI YAPAY ZEKÂYLA ÜRETİLDİ/i.test(o.metin));
  if (ad === "telefon") {
    // Kapalı bölüm dokununca açılır.
    const once = await s.locator(".atolye details").first().locator("li").first().isVisible();
    await s.locator(".atolye summary").first().click();
    bak("telefon: kalan projeler dokununca açılıyor", !once && (await s.locator(".atolye details").first().locator("li").first().isVisible()), `${o.kapali} kapalı bölüm`);
  }
  await kapat();
}

// Her tarif sayfası: açılır, malzemesi ve adımları tamdır, yapısal verisi okunur.
const c = await tarayici.newContext(TEL);
const s = await c.newPage();
const eksik = [], etiketsiz = [], soluk = [], desensiz = [];
let desenli = 0;
for (const p of katalog) {
  const r = await s.goto(`${ALAN}/p/${p.id}`, { waitUntil: "domcontentloaded" });
  const o = await s.evaluate(() => ({
    h1: document.querySelector("h1")?.textContent,
    adim: document.querySelectorAll(".adimlar li").length,
    malzeme: document.querySelectorAll(".malzeme li").length,
    tur: document.querySelector(".etiket.renk")?.textContent,
    ld: JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent).step.length,
    tasan: document.documentElement.scrollWidth - innerWidth,
    dugme: document.querySelector(".cagri .dugme")?.getAttribute("href"),
    ust: document.querySelector(".ust .etiket")?.textContent,
    not: document.querySelector(".yan figcaption")?.textContent,
    renk: getComputedStyle(document.querySelector(".etiket.renk")).color,
    boncuk: document.querySelectorAll(".desen circle").length,
  }));
  const tur = p.atolye.id === "orgu" ? /Tığ|Şiş|Amigurumi/ : new RegExp("^" + p.atolye.kisa);
  const n = p.adimlar.length;
  if (r.status() !== 200 || o.h1 !== p.baslik || o.adim !== n || o.ld !== n || o.malzeme !== (p.malzemeler || []).length || !tur.test(o.tur) || o.tasan > 0 || o.dugme !== `/i/p-${p.id}`)
    eksik.push(p.id + " " + JSON.stringify(o));
  if (!/yapay zekâ/i.test(o.ust) || !/yapay zekâ/i.test(o.not)) etiketsiz.push(p.id);
  if (karsitlik(o.renk) < 4.5) soluk.push(`${p.id} ${karsitlik(o.renk).toFixed(2)}`);
  const boncuk = p.piksel ? p.piksel.satirlar.join("").split("").filter((h) => p.piksel.palet[h]).length : 0;
  if (o.boncuk !== boncuk) desensiz.push(`${p.id} ${o.boncuk}/${boncuk}`);
  if (boncuk) desenli++;
}
bak(`${katalog.length} tarif sayfası tam`, !eksik.length, eksik.slice(0, 3).join(" ; "));
bak("her tarifte yapay zekâ hocası ve yapay zekâ fotoğrafı yazıyor", !etiketsiz.length, etiketsiz.join(" "));
bak("proje renginde yazı okunuyor (karşıtlık en az 4,5)", !soluk.length, soluk.join(" "));
bak("boncuk deseni tarifte çizili", desenli > 0 && !desensiz.length, `${desenli} desen ${desensiz.join(" ")}`);
const kapali = oku("web/atolyeler/dikis.json").projeler[0].id; // atölyesi henüz açılmadı
for (const id of ["olmayan-proje", kapali]) bak(`${id}: 404`, (await s.goto(`${ALAN}/p/${id}`)).status() === 404);
await c.close();
{
  const { s, bozuk, kapat } = await ac("/p/" + katalog.find((p) => p.atolye.id === "nakis").id, PC, "tarif-bilgisayar");
  const o = await olc(s);
  bak("bilgisayar: tarif sayfasında karekod, taşma yok", o.tasan <= 0 && !o.kirik && !bozuk.length && (await s.locator(".cagri .kare").isVisible()));
  await kapat();
}

for (const y of ["/destek", "/kosullar", "/gizlilik"]) {
  const { s, r, bozuk, kapat } = await ac(y, TEL);
  const o = await s.evaluate(() => ({ tasan: document.documentElement.scrollWidth - innerWidth, ust: !!document.querySelector("header.ust .marka"), alt: document.querySelectorAll("footer nav a").length, yazi: getComputedStyle(document.body).fontFamily, metin: document.body.innerText }));
  bak(`${y}: sitenin başlığı ve alt bilgisiyle açılıyor`, r.status() === 200 && o.tasan <= 0 && o.ust && o.alt === 3 && /Archivo/.test(o.yazi) && !bozuk.length, [o.tasan, ...bozuk].join(" "));
  if (y === "/destek") bak("destek: uygulamadaki adlar (Hesap, Sözünü kes), Ayarlar yok", /Hesap/.test(o.metin) && /Sözünü kes/.test(o.metin) && !/Ayarlar/.test(o.metin));
  await kapat();
}

const harita = await (await fetch("http://127.0.0.1:8787/sitemap.xml")).text();
bak("site haritasında bütün tarifler var", katalog.every((p) => harita.includes(`/p/${p.id}</loc>`)), (harita.match(/<loc>/g) || []).length + " adres");

await tarayici.close();
await ayar("magaza_ios=0&magaza_android=0");

// İngilizce site: proje satırları (ad, alt yazı, adım, süre) katalogdan, ABD yazımıyla; görseller ve stil sürümü yerinde.
{
  const S = path.join(KOK, "global/site"), abd = (x) => x.replace(/keyring/g, "keychain").replace(/Keyring/g, "Keychain");
  const en = new Map([...oku("global/icerik/projeler.en-US.json").projeler, ...["nakis", "boncuk", "kil"].flatMap((a) => oku(`web/atolyeler/${a}.en.json`).projeler)].map((p) => [p.id, p]));
  const html = fs.readFileSync(path.join(S, "index.html"), "utf8"), fark = [];
  const satirlar = [...html.matchAll(/<li><img src="\/projects\/([\w-]+)-small\.jpg".*?<b>(.*?)<\/b><span class="sub">(.*?)<\/span><span class="label">[^·]+· (.*?)<\/span>/g)];
  for (const [, id, ad, alt, sure] of satirlar) {
    const p = en.get(id);
    if (!p || abd(p.baslik) !== ad || abd(p.alt) !== alt || sure !== `${p.adimlar.length} steps · ~${p.sure_dk} min`) fark.push(id);
  }
  bak("İngilizce site: proje satırları katalogla aynı", satirlar.length === 16 && !fark.length, fark.join(" "));
  bak("İngilizce site: proje sayısı doğru", html.includes(`Four workshops, ${katalog.length} projects`) && atolyeler.length === 4);
  // Sunucusu yalnız ACIK listesindeki yolları verir; listede olmayan dosya yayında 404 olur.
  const acik = new RegExp(fs.readFileSync(path.join(KOK, "global/sunucu/worker.js"), "utf8").match(/const ACIK = \/(.+)\/;/)[1]);
  const yok = [...html.matchAll(/(?:src|href)="(\/[\w./-]+\.(?:jpg|png|svg|woff2))"/g)].map((m) => m[1]).filter((y) => !fs.existsSync(path.join(S, y)) || !acik.test(y));
  const surumler = new Set(fs.readdirSync(S).filter((f) => f.endsWith(".html")).map((f) => fs.readFileSync(path.join(S, f), "utf8").match(/site\.css\?v=(\d+)/)?.[1]));
  bak("İngilizce site: görseller yerinde ve sunucuda açık, bütün sayfalar aynı stil sürümünde", !yok.length && surumler.size === 1, [...yok, ...surumler].join(" "));
}
console.log(`\nÖZET: ${gecti} / ${toplam} geçti. Ekranlar: ${D}`);
process.exit(gecti === toplam ? 0 : 1);
