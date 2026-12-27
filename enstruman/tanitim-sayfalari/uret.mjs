// Çalgı tanıtım sayfalarını üretir: icerik/<id>.json -> cikti/web/calgi/<dil>/<id>.html, liste.json ve KAYNAKLAR.md.
// Sayfa adresleri: /calgi/<id> (Türkçe), /en/instrument/<id> (İngilizce). Sunucu bağlantısı yama/ altındadır.
// Kullanım: node enstruman/tanitim-sayfalari/uret.mjs              üretir ve denetler (tek komut)
//           node enstruman/tanitim-sayfalari/uret.mjs --denetimsiz yalnız üretir
import { spawnSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { atolye, R } from "../araclar/atolye.mjs";

const BURASI = dirname(fileURLToPath(import.meta.url));
const KOK = join(BURASI, "..");
const oku = (yol) => JSON.parse(readFileSync(yol, "utf8"));
const kacis = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const ALAN = "https://enstruman.vardan.systems";
const APPLE_ID = "6850371817";
const APP_STORE = `https://apps.apple.com/app/id${APPLE_ID}`;
const GOOGLE_PLAY = "https://play.google.com/store/apps/details?id=com.vardan.enstruman";
const YAYIN = "2026-12-25"; // sayfaların ilk üretildiği gün (datePublished); değişmez
const UYGULAMA_OKUNDU = "2026-12-25"; // canlı site ve dersler.json'ın elle okunduğu gün; METIN'deki uygulama bilgisi yeniden okununca değiştir
// Her kaynağın açıldığı gün kaynak-denetle.py'den gelir.
const { kaynaklar: DURUM } = oku(join(BURASI, "kaynak-durumu.json"));

const adres = { tr: (id) => `/calgi/${id}`, en: (id) => `/en/instrument/${id}` };
const kucuk = { tr: (s) => s.toLocaleLowerCase("tr"), en: (s) => s.toLocaleLowerCase("en") };
const tarih = (dil, gun) => new Date(`${gun}T00:00:00Z`).toLocaleDateString(dil === "tr" ? "tr-TR" : "en-US", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

const METIN = {
  tr: {
    urun: "Müzik Hocam", obur: "English", oburKod: "en", 
    nedir: (ad) => `${ad} nedir?`, ses: "Nasıl ses verir?", adimlar: "Başlayana ilk adımlar", hatalar: "Sık yapılan hatalar", kaynaklar: "Kaynaklar",
    dersVar: "Bu çalgının dersi uygulamada var", dersYok: "Dersi yakında", atla: "Uygulamada neler var?",
    davetVar: (ad) => `Müzik Hocam'da ${kucuk.tr(ad)} dersleri`,
    davetVarMetin: (n) => `Uygulamada bu çalgı için ${n} başlangıç dersi var. Telefonun mikrofonu çaldığını dinleyip ölçer. Canlı hoca seninle konuşur; kamerayı açarsan duruşuna ve ellerine de bakar.`,
    dersler: "Uygulamadaki dersler", dk: "dk",
    davetYok: (ad) => `${ad} dersi yakında`,
    davetYokMetin: "Müzik Hocam'da bu çalgının dersi bugün yok. Uygulamada başlangıç dersleri hazır olan çalgılar şunlar:",
    hoca: "Hoca insan değil, yapay zekâdır; yanılabilir. Canlı hoca 18 yaş ve üstü içindir ve süresi sınırlıdır; daha fazlası için abonelik ya da ek dakika gerekir. Canlı derste sesin ve açarsan kamera karelerin yurt dışındaki yapay zekâ sunucularına gider.",
    ayrinti: "Ayrıntı: gizlilik politikası", ios: "App Store'dan indir", play: "Google Play'den al",
    iosYakinda: "App Store'da yakında", playYakinda: "Google Play'de yakında", yakinda: "Yakında App Store ve Google Play'de",
    kaynakNot: (gun) => `Metindeki sayılar bu kaynaklara gider. Son okuma: ${tarih("tr", gun)}. Kaynak sahiplerinin Müzik Hocam ile bir bağı yoktur.`,
    kaynakDili: { en: "İngilizce", tr: "Türkçe", de: "Almanca", fr: "Fransızca", es: "İspanyolca" },
    oburleri: "Öbür çalgılar", dersli: "Uygulamada dersi olanlar", derssiz: "Dersi yakında olanlar",
    altbilgi: [["/tr", "Ana sayfa"], ["/destek", "Destek"], ["/gizlilik", "Gizlilik politikası"], ["/kosullar", "Kullanım koşulları"]], gizlilik: "/gizlilik",
    sirket: "Vardan Endüstriyel Üretim Yapı ve Enerji Ticaret Limited Şirketi",
  },
  en: {
    urun: "My Music Teacher", obur: "Türkçe", oburKod: "tr", 
    nedir: (ad) => `About the ${kucuk.en(ad)}`, ses: "How does it make sound?", adimlar: "First steps for beginners", hatalar: "Common mistakes", kaynaklar: "Sources",
    dersVar: "Lessons for this instrument are in the app", dersYok: "Lessons coming soon", atla: "See what's in the app",
    davetVar: (ad) => `${ad} lessons in My Music Teacher`,
    davetVarMetin: (n) => `The app has ${n} beginner lessons for this instrument. Your phone's microphone listens and measures what you play. The live teacher talks with you, and if you turn on the camera it also looks at your posture and hands.`,
    dersler: "Lessons in the app", dk: "min",
    davetYok: (ad) => `${ad} lessons are coming soon`,
    davetYokMetin: "My Music Teacher has no lessons for this instrument today. Beginner lessons are ready for these instruments:",
    hoca: "The teacher is an AI, not a person, and it can be wrong. The live teacher is for ages 18 and over, and its time is limited; more requires a subscription or extra minutes. During a live lesson your voice, and camera frames if you turn the camera on, are sent to AI servers that may be outside your country.",
    ayrinti: "Details: privacy policy", ios: "Download on the App Store", play: "Get it on Google Play",
    iosYakinda: "Coming soon to the App Store", playYakinda: "Coming soon to Google Play", yakinda: "Coming soon to the App Store and Google Play",
    kaynakNot: (gun) => `The numbers in the text point to these sources. Last read: ${tarih("en", gun)}. Their owners have no connection with My Music Teacher.`,
    kaynakDili: { en: "English", tr: "Turkish", de: "German", fr: "French", es: "Spanish" },
    oburleri: "Other instruments", dersli: "Lessons in the app", derssiz: "Lessons coming soon",
    altbilgi: [["/en", "Home"], ["/support", "Support"], ["/privacy", "Privacy policy"], ["/terms", "Terms of use"]], gizlilik: "/privacy",
    sirket: "Vardan Endüstriyel Üretim Yapı ve Enerji Ticaret Limited Şirketi",
  },
};

const katalog = new Map(oku(join(KOK, "web/enstrumanlar.json")).enstrumanlar.map((e) => [e.id, e]));
const dersler = Map.groupBy(oku(join(KOK, "web/dersler.json")).dersler, (d) => d.enstruman);
const icerik = new Map(readdirSync(join(BURASI, "icerik")).filter((f) => f.endsWith(".json")).map((f) => [f.slice(0, -5), oku(join(BURASI, "icerik", f))]));
// Önce dersi olanlar, sonra katalog sırası.
const idler = [...katalog.keys()].filter((id) => icerik.has(id)).sort((a, b) => dersler.has(b) - dersler.has(a));
for (const id of icerik.keys()) if (!katalog.has(id)) throw new Error(`katalogda olmayan çalgı: ${id}`);
for (const id of dersler.keys()) if (!icerik.has(id)) throw new Error(`dersi olan çalgının içeriği yok: ${id}`);
const adi = (id, dil) => katalog.get(id)[dil === "tr" ? "ad" : "en"];

/** Atölye çizimlerinden yalnız istenen çalgının kullandığı parçalar (sayfa 60 KB yerine birkaç KB çizim taşısın). */
const parcalar = (() => {
  const ic = atolye.slice(atolye.indexOf("<defs>") + 6, atolye.lastIndexOf("</defs>"));
  const liste = [];
  let derinlik = 0, bas = 0;
  for (const m of ic.matchAll(/<(\/?)([a-zA-Z]+)[^>]*?(\/?)>/g)) {
    if (!derinlik && !m[1]) bas = m.index;
    if (m[1]) derinlik--;
    else if (!m[3]) derinlik++;
    if (!derinlik) liste.push(ic.slice(bas, m.index + m[0].length));
  }
  return liste.map((govde) => ({ govde, kimlik: [...govde.matchAll(/\sid="([^"]+)"/g)].map((x) => x[1]), bagli: [...govde.matchAll(/(?:url\(#|href="#)([^")]+)/g)].map((x) => x[1]) }));
})();
function cizim(id) {
  const gerekli = new Set();
  const kuyruk = [`atolye-${id}`];
  while (kuyruk.length) {
    const p = parcalar.find((x) => x.kimlik.includes(kuyruk[0]));
    if (!p) throw new Error(`çizim parçası yok: ${kuyruk[0]}`);
    kuyruk.shift();
    if (!gerekli.has(p)) {
      gerekli.add(p);
      kuyruk.push(...p.bagli);
    }
  }
  return `<svg width="0" height="0" aria-hidden="true" style="position:absolute"><defs>${parcalar.filter((p) => gerekli.has(p)).map((p) => p.govde.replace(/\s*\n\s*/g, " ")).join("")}</defs></svg>`;
}

const BICIM = `@font-face{font-family:SourceSerif4;font-weight:200 800;font-display:swap;src:url(/site/source-serif-4-latin-ext.woff2) format("woff2");unicode-range:U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113}
@font-face{font-family:SourceSerif4;font-weight:200 800;font-display:swap;src:url(/site/source-serif-4-latin.woff2) format("woff2");unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%;scroll-padding-top:16px}
body{margin:0;background:${R.kagit};color:${R.murekkep};font:17px/1.6 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;overflow-wrap:break-word}
h1,h2,h3,.marka,.dugme,.yakinda{font-family:SourceSerif4,Georgia,serif;font-weight:550;letter-spacing:-.015em}
h1,h2,h3,p,ol,ul{margin:0;padding:0}
h1,h2,h3{text-wrap:balance}
h1{font-size:clamp(34px,6.4vw,58px);line-height:1.06;letter-spacing:-.028em}
h2{font-size:clamp(27px,3.6vw,36px);line-height:1.12;letter-spacing:-.022em}
h3{font-size:20px;line-height:1.25}
p{text-wrap:pretty}
a{color:inherit;text-underline-offset:3px}
a:focus-visible{outline:3px solid ${R.murekkep};outline-offset:3px;border-radius:6px}
ol,ul{list-style:none}
.ic{max-width:1040px;margin:0 auto;padding-inline:20px}
.metin{max-width:680px}
.tepe,.hero{background:${R.krem}}
.hero{padding-bottom:clamp(36px,6vw,64px)}
.ust{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:76px}
.marka{display:flex;align-items:center;gap:10px;min-height:48px;font-size:19px;line-height:1.1;text-decoration:none}
.dil{display:flex;align-items:center;min-height:48px;padding:0 6px;font-weight:650;font-size:15px}
.durum{font-size:15px;font-weight:650;margin-bottom:14px}
.durum a{display:inline-flex;align-items:center;min-height:32px}
.giris{margin-top:20px;font-size:19px;line-height:1.55}
.resim{width:min(100%,380px);height:auto;display:block;margin:26px auto 0}
article>section{padding-top:clamp(40px,6vw,60px)}
article p{margin-top:14px}
.adimlar{counter-reset:a;margin-top:8px}
.adimlar li{counter-increment:a;position:relative;padding:20px 0 20px 52px;border-top:1px solid #d9c9b2}
.adimlar li:first-child,.hatalar li:first-child{border-top:0}
.adimlar li::before{content:counter(a);position:absolute;left:0;top:18px;width:34px;height:34px;display:grid;place-items:center;border-radius:50%;background:${R.murekkep};color:${R.kum};font:650 17px/1 SourceSerif4,Georgia,serif}
.hatalar{margin-top:8px}
.hatalar li{padding:20px 0;border-top:1px solid #d9c9b2}
article li p{margin-top:6px}
sup{font-size:12px;line-height:0;margin-left:1px}
sup{white-space:nowrap}
sup a{padding:12px 9px;text-decoration:none;color:#7d3517}
sup a:first-child{margin-left:-6px}
.davet{margin-top:clamp(48px,7vw,80px);background:${R.murekkep};color:${R.krem};padding-block:clamp(44px,6vw,72px)}
.davet p{margin-top:14px;max-width:680px}
.davet a:focus-visible{outline-color:${R.krem}}
.davet .kucuk{font-size:15px;line-height:1.55;margin-top:20px}
.dersler{margin-top:22px;max-width:680px}
.dersler li{display:flex;justify-content:space-between;gap:16px;padding:11px 0;border-top:1px solid #6b5140}
.dersler span:last-child{white-space:nowrap;opacity:.85}
.hazir{display:flex;flex-wrap:wrap;gap:2px 22px;margin-top:10px}
.hazir a{display:inline-flex;align-items:center;min-height:44px;font-weight:650}
.magaza{display:flex;flex-wrap:wrap;gap:12px;margin-top:26px}
.dugme,.yakinda{display:inline-flex;align-items:center;min-height:54px;padding:8px 24px;border-radius:999px;font-size:18px;line-height:1.15;border:2px solid currentColor}
.dugme{background:${R.murekkep};border-color:${R.murekkep};color:${R.krem};text-decoration:none}
.davet .dugme{background:${R.krem};border-color:${R.krem};color:${R.murekkep}}
.dugme:hover,.davet .dugme:hover{background:${R.sari};border-color:${R.sari};color:${R.murekkep}}
.kaynaklar{counter-reset:k;margin-top:14px;font-size:15.5px;line-height:1.7}
.kaynaklar li{counter-increment:k;position:relative;padding:7px 0 7px 32px}
.kaynaklar li::before{content:counter(k) ".";position:absolute;left:0;top:7px;font-weight:650}
.kaynaklar li:target{background:${R.krem}}
.kaynaklar a,.kucuk a{padding-block:6px;overflow-wrap:anywhere}
.not{font-size:15px;color:#5f4a3b}
.oburleri{padding-block:clamp(40px,6vw,64px)}
.oburleri h3{margin-top:22px}
footer{border-top:1px solid #d9c9b2;padding-block:22px 40px;font-size:14px;color:#5f4a3b}
@media (min-width:820px){.hero .iki{display:grid;grid-template-columns:1.35fr .65fr;gap:48px;align-items:center}.resim{margin-top:0}.hero .soz{padding-top:26px}}
@media (max-width:819px){.hero .soz{padding-top:14px}}`;

const blok = (ad, ic) => `<!--${ad}-->${ic}<!--/${ad}-->`; // hangisinin kalacağını sunucu seçer (worker.js, tanitim ile aynı)

function sayfa(id, dil) {
  const x = METIN[dil];
  const c = icerik.get(id);
  const t = c[dil];
  const ad = adi(id, dil);
  const liste = dersler.get(id);
  const url = ALAN + adres[dil](id);
  const no = new Map(c.kaynaklar.map((k, i) => [k.no, i + 1]));
  const isaret = (ks) => `<sup>${ks.map((k) => `<a href="#k${no.get(k)}" aria-label="${kacis(x.kaynaklar)} ${no.get(k)}">${no.get(k)}</a>`).join("")}</sup>`;
  const par = (p) => `<p>${kacis(p.m)}${isaret(p.k)}</p>`;
  const madde = (p) => `<li><h3>${kacis(p.b)}</h3>${par(p)}</li>`;
  const baslik = kacis(t.baslik);
  const ozet = kacis(t.ozet);
  const baglar = (secim) => `<div class="hazir">${idler.filter((i) => i !== id && dersler.has(i) === secim).map((i) => `<a href="${adres[dil](i)}">${kacis(adi(i, dil))}</a>`).join("")}</div>`;
  const magaza = `<div class="magaza">${blok("ios", `<a class="dugme" href="${APP_STORE}">${x.ios}</a>`)}${blok("ios-yakinda", `<span class="yakinda">${x.iosYakinda}</span>`)}${blok("play", `<a class="dugme" href="${GOOGLE_PLAY}">${x.play}</a>`)}${blok("play-yakinda", `<span class="yakinda">${x.playYakinda}</span>`)}${blok("yakinda", `<span class="yakinda">${x.yakinda}</span>`)}</div>`;
  const gunler = c.kaynaklar.map((k) => DURUM[k.url]?.tarih ?? YAYIN).sort();
  const veri = {
    "@context": "https://schema.org", "@type": "Article", headline: t.baslik, description: t.ozet, inLanguage: dil, mainEntityOfPage: url,
    image: `${ALAN}/site/paylasim-${dil}.jpg`, datePublished: YAYIN, dateModified: gunler.at(-1),
    author: { "@type": "Organization", name: x.urun, url: `${ALAN}/${dil}` }, publisher: { "@type": "Organization", name: x.urun, url: `${ALAN}/${dil}` },
    citation: c.kaynaklar.map((k) => k.url),
  };
  return `<!doctype html>
<html lang="${dil}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${baslik}</title>
<meta name="description" content="${ozet}">
<meta name="theme-color" content="${R.krem}">
<link rel="icon" href="/simge.svg" type="image/svg+xml">
<link rel="canonical" href="${url}">
<link rel="alternate" hreflang="tr" href="${ALAN}${adres.tr(id)}">
<link rel="alternate" hreflang="en" href="${ALAN}${adres.en(id)}">
<link rel="alternate" hreflang="x-default" href="${ALAN}${adres.en(id)}">
<meta property="og:type" content="article">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${baslik}">
<meta property="og:description" content="${ozet}">
<meta property="og:image" content="${ALAN}/site/paylasim-${dil}.jpg">
<meta property="og:image:width" content="1024">
<meta property="og:image:height" content="500">
<meta name="twitter:card" content="summary_large_image">
${blok("ios", `<meta name="apple-itunes-app" content="app-id=${APPLE_ID}">`)}
<script type="application/ld+json">${JSON.stringify(veri).replace(/</g, "\\u003c")}</script>
<style>${BICIM}</style>
</head>
<body>
${liste ? cizim(id) : ""}
<header class="tepe"><div class="ic ust"><a class="marka" href="/${dil}"><img src="/simge.svg" alt="" width="38" height="38">${x.urun}</a><a class="dil" href="${adres[x.oburKod](id)}" lang="${x.oburKod}" hreflang="${x.oburKod}">${x.obur}</a></div></header>
<main>
<div class="hero"><div class="ic">
<div class="${liste ? "iki" : "tek"}"><div class="soz metin">
<h1>${baslik}</h1>
<p class="giris">${kacis(t.giris.m)}${isaret(t.giris.k)}</p>
<p class="durum" style="margin-top:20px">${liste ? x.dersVar : x.dersYok}. <a href="#uygulama">${x.atla}</a></p>${liste ? magaza : ""}</div>
${liste ? `<svg class="resim" viewBox="0 0 600 420" role="img" aria-label="${kacis(ad)}"><use href="#atolye-${id}"/></svg>` : ""}</div>
</div></div>
<article class="ic">
<section class="metin"><h2>${kacis(x.nedir(ad))}</h2>${t.nedir.map(par).join("")}</section>
<section class="metin"><h2>${x.ses}</h2>${t.ses.map(par).join("")}</section>
<section class="metin"><h2>${x.adimlar}</h2><ol class="adimlar">${t.adimlar.map(madde).join("")}</ol></section>
<section class="metin"><h2>${x.hatalar}</h2><ul class="hatalar">${t.hatalar.map(madde).join("")}</ul></section>
<section class="metin"><h2>${x.kaynaklar}</h2><ol class="kaynaklar">${c.kaynaklar.map((k, i) => `<li id="k${i + 1}"><a href="${kacis(k.url)}" rel="noopener">${kacis(k.ad)}</a>, ${kacis(k.yayinci)}${k.dil === dil ? "" : ` (${x.kaynakDili[k.dil]})`}</li>`).join("")}</ol>
<p class="not">${x.kaynakNot(gunler[0])}</p></section>
</article>
<section class="davet" id="uygulama"><div class="ic">
<h2>${kacis(liste ? x.davetVar(ad) : x.davetYok(ad))}</h2>
<p>${liste ? x.davetVarMetin(liste.length) : x.davetYokMetin}</p>
${liste ? `<ol class="dersler" aria-label="${x.dersler}">${liste.map((d) => `<li><span>${kacis(dil === "tr" ? d.baslik : d.en)}</span><span>${d.dk} ${x.dk}</span></li>`).join("")}</ol>` : baglar(true)}
${magaza}
<p class="kucuk">${x.hoca} <a href="${x.gizlilik}">${x.ayrinti}</a></p>
</div></section>
<nav class="ic oburleri" aria-label="${x.oburleri}"><h2>${x.oburleri}</h2>${liste ? `<h3>${x.dersli}</h3>${baglar(true)}` : ""}<h3>${x.derssiz}</h3>${baglar(false)}</nav>
</main>
<footer><div class="ic"><div class="hazir">${x.altbilgi.map(([a, b]) => `<a href="${a}">${b}</a>`).join("")}</div><p>${x.sirket}</p></div></footer>
</body>
</html>
`;
}

const CIKTI = join(BURASI, "cikti/web/calgi");
rmSync(CIKTI, { recursive: true, force: true });
for (const dil of ["tr", "en"]) {
  mkdirSync(join(CIKTI, dil), { recursive: true });
  for (const id of idler) writeFileSync(join(CIKTI, dil, `${id}.html`), sayfa(id, dil));
}
// Sunucu site haritasını bu listeden kurar.
writeFileSync(join(CIKTI, "liste.json"), `${JSON.stringify({ calgilar: idler }, null, 1)}\n`);

const satir = (k, id) => `| ${id} | [${k.ad.replace(/\|/g, "/")}](${k.url}) | ${k.yayinci.replace(/\|/g, "/")} | ${DURUM[k.url]?.durum ?? "YOK"} | ${DURUM[k.url]?.tarih ?? "YOK"} |`;
writeFileSync(
  join(BURASI, "KAYNAKLAR.md"),
  `# Kaynaklar\n\nBu dosyayı \`uret.mjs\` yazar. Her olgunun kaynaktaki dayanağı \`kanit/<id>.json\` içindedir.\n\n## Uygulama bilgisi\n\n| Bilgi | Kaynak | Okunduğu tarih |\n|---|---|---|\n| Mağaza bağlantıları, canlı hocanın yapay zekâ oluşu, 18+, sürenin sınırlı oluşu, ses ve görüntünün nereye gittiği | [Canlı site, Türkçe](${ALAN}/tr) ve [İngilizce](${ALAN}/en) | ${UYGULAMA_OKUNDU} |\n| Dersi olan çalgılar, ders adları ve süreleri | \`web/dersler.json\` | ${UYGULAMA_OKUNDU} |\n\n## Çalgı sayfaları\n\n| Çalgı | Kaynak | Yayıncı | HTTP | Okunduğu tarih |\n|---|---|---|---|---|\n${idler.flatMap((id) => icerik.get(id).kaynaklar.map((k) => satir(k, id))).join("\n")}\n`
);
console.log(`${idler.length} çalgı, ${idler.length * 2} sayfa yazıldı: cikti/web/calgi/`);

if (!process.argv.includes("--denetimsiz")) process.exit(spawnSync(process.execPath, [join(BURASI, "denetle.mjs")], { stdio: "inherit" }).status ?? 1);
