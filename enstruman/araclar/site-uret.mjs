// Tanıtım sayfasını 10 dilde üretir: web/sayfa/<dil>.html (sunucu "/" ve "/<dil>" adreslerinde verir; mağaza düğmelerini
// yayin_ios ve yayin_android ayarına göre gösterir, o zamana kadar "Yakında" yazar) ve web/site/ altındaki görseller. Metinler uygulamadan ve mağaza açıklamasından gelir, burada yalnız
// başlıklar ve düğme yazıları durur; mağaza metni değişince yeniden çalıştırılır.
// Kullanım: node enstruman/araclar/site-uret.mjs            yalnız sayfalar
//           NODE_PATH=$(npm root -g) node enstruman/araclar/site-uret.mjs --resim   telefon ekranları, yazı tipi, paylaşım görseli
//           (--resim önce magaza/ekran.mjs'nin TR ve EN ekranlarını ister)
import { createRequire } from "node:module";
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const KOK = join(dirname(fileURLToPath(import.meta.url)), "..");
const oku = (yol) => JSON.parse(readFileSync(join(KOK, yol), "utf8"));
const ALAN = "https://enstruman.vardan.systems";
const APPLE_ID = "6850371817";
const APP_STORE = `https://apps.apple.com/app/id${APPLE_ID}`;
const GOOGLE_PLAY = "https://play.google.com/store/apps/details?id=com.vardan.enstruman";
mkdirSync(join(KOK, "web/sayfa"), { recursive: true });
mkdirSync(join(KOK, "web/site"), { recursive: true });

const R = { limon: "#BEF544", pembe: "#FFAFD4", cam: "#102E28", kagit: "#FFFEF9", sari: "#FFDA57" };
const resimler = readFileSync(join(KOK, "uygulama/src/tasarim/resimler.ts"), "utf8");
const sabit = (ad) => JSON.parse(resimler.match(new RegExp(`export const ${ad} = ("(?:[^"\\\\]|\\\\.)*")`))[1]);
const cizim = (id) => JSON.parse(resimler.match(new RegExp(`"${id}": ("(?:[^"\\\\]|\\\\.)*")`))[1]);
const ISARET = sabit("ISARET"), PATLAMA = sabit("PATLAMA"), KIVILCIM = sabit("KIVILCIM");

// Ürün adları sunucudaki URUN_DILLER ile aynı.
const DILLER = {
  tr: {
    dil: "Türkçe", ad: "Müzik Hocam", yakinda: "Yakında App Store ve Google Play'de", iosYakinda: "App Store'da yakında", playYakinda: "Google Play'de yakında", ios: "App Store'dan indir", play: "Google Play'den al",
    h: ["Hocan önce gösterir", "Sen çal, telefon dinlesin", "Baştan sona dersler", "Dünyanın 130 enstrümanı", "Ücretsiz neler var"], gizli: "Kameran ve sesin nereye gider?",
    plan: "Daha fazla canlı ders için aylık ya da yıllık plan seçersin. Süren bitince tek seferlik ek dakika alabilirsin.",
  },
  en: {
    dil: "English", ad: "My Music Teacher", yakinda: "Coming soon to the App Store and Google Play", iosYakinda: "Coming soon to the App Store", playYakinda: "Coming soon to Google Play", ios: "Download on the App Store", play: "Get it on Google Play",
    h: ["Your teacher shows you first", "You play, your phone listens", "Full beginner courses", "130 instruments from around the world", "What's free"], gizli: "Where do your camera and voice go?",
    plan: "For more live lessons, choose a monthly or yearly plan. When your time runs out, you can buy one-time extra minutes.",
  },
  es: {
    dil: "Español", ad: "Mi Profe de Música", yakinda: "Muy pronto en App Store y Google Play", iosYakinda: "Muy pronto en App Store", playYakinda: "Muy pronto en Google Play", ios: "Descargar en App Store", play: "Disponible en Google Play",
    h: ["Tu profe te muestra primero", "Tú tocas, tu teléfono escucha", "Cursos completos para principiantes", "130 instrumentos de todo el mundo", "Qué es gratis"], gizli: "¿A dónde van tu cámara y tu voz?",
    plan: "Para más clases en vivo, elige un plan mensual o anual. Si se te acaba el tiempo, puedes comprar minutos extra en un pago único.",
  },
  pt: {
    dil: "Português", kod: "pt-BR", ad: "Meu Professor de Música", yakinda: "Em breve na App Store e no Google Play", iosYakinda: "Em breve na App Store", playYakinda: "Em breve no Google Play", ios: "Baixar na App Store", play: "Disponível no Google Play",
    h: ["Seu professor mostra primeiro", "Você toca, seu celular escuta", "Cursos completos para iniciantes", "130 instrumentos do mundo todo", "O que é grátis"], gizli: "Para onde vão sua câmera e sua voz?",
    plan: "Para mais aulas ao vivo, escolha um plano mensal ou anual. Quando o tempo acabar, você pode comprar minutos extras em um pagamento único.",
  },
  de: {
    dil: "Deutsch", ad: "Mein Musiklehrer", yakinda: "Bald im App Store und bei Google Play", iosYakinda: "Bald im App Store", playYakinda: "Bald bei Google Play", ios: "Laden im App Store", play: "Jetzt bei Google Play",
    h: ["Dein Lehrer zeigt es dir zuerst", "Du spielst, dein Handy hört zu", "Komplette Anfängerkurse", "130 Instrumente aus aller Welt", "Was kostenlos ist"], gizli: "Was passiert mit Kamera und Stimme?",
    plan: "Für mehr Live-Unterricht wählst du ein Monats- oder Jahresabo. Ist deine Zeit aufgebraucht, kannst du einmalig Extra-Minuten kaufen.",
  },
  fr: {
    dil: "Français", ad: "Mon Prof de Musique", yakinda: "Bientôt sur l'App Store et Google Play", iosYakinda: "Bientôt sur l'App Store", playYakinda: "Bientôt sur Google Play", ios: "Télécharger dans l'App Store", play: "Disponible sur Google Play",
    h: ["Ton prof te montre d'abord", "Tu joues, ton téléphone écoute", "Cours complets pour débutants", "130 instruments du monde entier", "Ce qui est gratuit"], gizli: "Que deviennent ta voix et tes images ?",
    plan: "Pour plus de cours en direct, choisis un abonnement mensuel ou annuel. Quand ton temps est écoulé, tu peux acheter des minutes en plus, en une seule fois.",
  },
  it: {
    dil: "Italiano", ad: "Il Mio Maestro di Musica", yakinda: "Presto su App Store e Google Play", iosYakinda: "Presto su App Store", playYakinda: "Presto su Google Play", ios: "Scarica su App Store", play: "Disponibile su Google Play",
    h: ["Il tuo maestro te lo mostra prima", "Tu suoni, il tuo telefono ascolta", "Corsi completi per principianti", "130 strumenti da tutto il mondo", "Cosa è gratis"], gizli: "Dove vanno la tua voce e le tue immagini?",
    plan: "Per altre lezioni dal vivo scegli un piano mensile o annuale. Quando il tempo finisce, puoi comprare minuti extra con un acquisto singolo.",
  },
  ja: {
    dil: "日本語", ad: "わたしの音楽先生", yakinda: "App StoreとGoogle Playで近日公開", iosYakinda: "App Storeで近日公開", playYakinda: "Google Playで近日公開", ios: "App Storeからダウンロード", play: "Google Playで手に入れよう",
    h: ["まずはAI先生がお手本を演奏", "あなたが弾くと、スマホが聴き取ります", "充実の初心者向けフルコース", "世界130種類の楽器", "無料で使える機能"], gizli: "カメラと音声の取り扱い",
    plan: "さらにレッスンを受けるには、月額または年額プランを選べます。時間がなくなったら、1回払いの追加時間を購入できます。",
  },
  ko: {
    dil: "한국어", ad: "나의 음악 선생님", yakinda: "App Store와 Google Play에 곧 출시돼요", iosYakinda: "App Store 출시 예정", playYakinda: "Google Play 출시 예정", ios: "App Store에서 다운로드", play: "Google Play에서 다운로드",
    h: ["선생님이 먼저 보여드려요", "연주하면 휴대폰이 들어요", "체계적인 입문 코스", "전 세계 130종의 악기", "무료로 쓸 수 있는 기능"], gizli: "카메라와 음성은 어디로 가나요?",
    plan: "실시간 레슨을 더 받으려면 월간 또는 연간 플랜을 선택하세요. 시간이 다 되면 1회 구매로 추가 시간을 살 수 있어요.",
  },
  id: {
    dil: "Bahasa Indonesia", ad: "Guru Musikku", yakinda: "Segera hadir di App Store dan Google Play", iosYakinda: "Segera hadir di App Store", playYakinda: "Segera hadir di Google Play", ios: "Unduh di App Store", play: "Dapatkan di Google Play",
    h: ["Gurumu mencontohkan lebih dulu", "Kamu bermain, ponselmu mendengarkan", "Kursus pemula lengkap", "130 alat musik dari seluruh dunia", "Yang gratis"], gizli: "Ke mana kamera dan suaramu dikirim?",
    plan: "Untuk lebih banyak pelajaran langsung, pilih paket bulanan atau tahunan. Saat waktumu habis, kamu bisa membeli menit tambahan sekali bayar.",
  },
};
const ENSTRUMANLAR = [["gitar", "#FFAFD4"], ["piyano", "#9CE6FF"], ["keman", "#FFC178"], ["ukulele", "#FFDA57"], ["bas-gitar", "#87E8CB"], ["baglama", "#EAC9FF"]];
const kacis = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const katalog = oku("web/enstrumanlar.json").enstrumanlar;

const YAZI = `@font-face{font-family:Bricolage;font-weight:200 800;font-display:swap;src:url(/site/bricolage-latin-ext.woff2) format("woff2");unicode-range:U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113}
@font-face{font-family:Bricolage;font-weight:200 800;font-display:swap;src:url(/site/bricolage-latin.woff2) format("woff2");unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}`;
const BICIM = `${YAZI}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:${R.kagit};color:${R.cam};font:17px/1.55 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
h1,h2,.marka,.dugme,.yakinda,.adimlar b{font-family:Bricolage,system-ui,-apple-system,sans-serif;font-weight:800;letter-spacing:-.02em}
h1,h2{margin:0;text-wrap:balance}
h1{font-size:clamp(46px,12.8vw,88px);line-height:.97;letter-spacing:-.035em}
.uzun h1{font-size:clamp(36px,9.4vw,72px);line-height:1.08}
.uzun.ja h1{font-size:clamp(26px,8.1vw,50px);line-height:1.2}
.ja h1,.ja h2,.ja .yakinda{word-break:auto-phrase}
.cumle{display:inline-block}
h2{font-size:clamp(31px,5vw,50px);line-height:1.04;letter-spacing:-.03em}
p{margin:0;text-wrap:pretty}
a{color:inherit}
a:focus-visible,summary:focus-visible{outline:3px solid ${R.cam};outline-offset:3px;border-radius:8px}
img,svg{display:block}
.ic{position:relative;max-width:1120px;margin:0 auto;padding-inline:22px}
.hero{position:relative;overflow:hidden;background:${R.limon}}
.patlama{position:absolute;color:${R.pembe};width:min(118vw,780px);aspect-ratio:1;right:max(-34vw,-300px);bottom:-120px;transform:rotate(8deg)}
.patlama.sari{color:${R.sari};width:min(62vw,340px);left:-110px;right:auto;bottom:-70px;transform:rotate(-19deg)}
.ust{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:76px}
.marka{display:flex;align-items:center;gap:11px;font-size:20px;line-height:1.1;text-decoration:none}
.marka svg{flex:none;width:40px;height:40px;padding:7px;border-radius:13px;background:${R.cam};color:${R.limon}}
.dil{position:relative;z-index:3}
.dil summary{list-style:none;cursor:pointer;display:flex;align-items:center;min-height:44px;padding:0 16px;border:2px solid ${R.cam};border-radius:999px;font-weight:700;font-size:15px;white-space:nowrap}
.dil summary::-webkit-details-marker{display:none}
.dil summary::after{content:"";width:8px;height:8px;margin:-4px 0 0 10px;border:solid ${R.cam};border-width:0 2px 2px 0;transform:rotate(45deg)}
.dil ul{position:absolute;right:0;top:52px;margin:0;padding:8px;list-style:none;min-width:200px;background:${R.kagit};border:2px solid ${R.cam};border-radius:20px}
.dil li a{display:flex;align-items:center;min-height:44px;padding:0 14px;border-radius:12px;text-decoration:none;font-weight:600}
.dil li a:hover,.dil li a[aria-current]{background:${R.limon}}
.iki{display:grid;gap:34px}
.soz{padding-top:26px}
.vaat{margin-top:20px;font-size:clamp(18px,2.2vw,22px);line-height:1.42;font-weight:500;max-width:34em}
.magaza{display:flex;flex-wrap:wrap;gap:12px;margin-top:26px}
.dugme,.yakinda{display:inline-flex;align-items:center;min-height:56px;padding:8px 25px;border-radius:999px;font-size:18px;line-height:1.15;letter-spacing:-.01em;border:2px solid ${R.cam}}
.yakinda{padding-inline:21px;font-size:clamp(14.5px,4.1vw,18px);text-align:center;text-wrap:balance}
.dugme{background:${R.cam};color:${R.limon};text-decoration:none}
.dugme:hover{background:#1d4a41}
.not{margin-top:15px;font-size:15px;max-width:32em}
.telefon{position:relative;width:min(74vw,304px);margin-inline:auto;padding:8px;border-radius:50px;background:${R.cam};box-shadow:0 22px 50px rgb(16 46 40 / 20%)}
.telefon img{width:100%;height:auto;aspect-ratio:390/844;border-radius:42px;background:${R.kagit}}
.hero .telefon{margin-bottom:-150px}
.kivilcim{position:absolute;width:34px;fill:${R.cam}}
section{padding-block:clamp(56px,8vw,104px)}
section .iki{align-items:center}
section p.metin{margin-top:16px;font-size:18px;max-width:36em}
.adimlar{display:grid;gap:14px;margin:30px 0 0;padding:0;list-style:none;counter-reset:a}
.adimlar li{display:flex;align-items:center;gap:15px;min-height:76px;padding:14px 20px;border:2px solid ${R.cam};border-radius:24px;background:${R.kagit};counter-increment:a}
.adimlar li::before{content:counter(a);flex:none;display:grid;place-items:center;width:42px;height:42px;border-radius:50%;background:${R.cam};color:${R.pembe};font:800 20px/1 Bricolage,system-ui,sans-serif}
.adimlar b{font-size:22px;line-height:1.1}
.pembe{background:${R.pembe}}
.aletler{display:grid;grid-template-columns:repeat(2,1fr);gap:12px;margin:30px 0 0;padding:0;list-style:none}
.aletler li{display:flex;flex-direction:column;align-items:center;gap:6px;padding:18px 10px 15px;border-radius:26px;font-weight:700;text-align:center}
.aletler svg{width:min(100%,112px);height:auto}
.sari-zemin{background:${R.sari}}
.guven{padding:clamp(26px,4vw,46px);border:2px solid ${R.cam};border-radius:34px}
.guven h2{font-size:clamp(26px,3.4vw,36px)}
.guven .metin{font-size:16px;max-width:52em}
.baglar{display:flex;flex-wrap:wrap;gap:6px 20px;margin-top:18px;font-weight:700}
.baglar a{display:inline-flex;align-items:center;min-height:44px}
.son{position:relative;overflow:hidden;background:${R.cam};color:${R.limon};text-align:center}
.son .magaza{justify-content:center}
.son .dugme{background:${R.limon};color:${R.cam};border-color:${R.limon}}
.son .yakinda{border-color:${R.limon}}
.son .not{margin-inline:auto}
footer{padding-block:34px 46px;font-size:14px;line-height:1.55;color:#4d6059}
footer .baglar{margin:0 0 12px;font-size:15px;color:${R.cam}}
@media (min-width:820px){
.ust{min-height:96px}.marka{font-size:23px}
.iki{grid-template-columns:1.12fr .88fr;gap:56px}
.ters .telefon{order:-1}.ters{grid-template-columns:.88fr 1.12fr}
.soz{padding-block:34px 110px;align-self:center}
.telefon{width:304px}.hero .telefon{width:320px;margin-block:6px -190px}
.patlama{right:-70px;bottom:-210px}
.adimlar{grid-template-columns:repeat(3,1fr)}
.aletler{grid-template-columns:repeat(6,1fr)}
}
@media (prefers-reduced-motion:no-preference){.hero .telefon{animation:gel .7s cubic-bezier(.2,.8,.2,1) both}@keyframes gel{from{transform:translateY(46px)}to{transform:none}}}`;

function sayfa(d) {
  const x = DILLER[d];
  const kod = x.kod || d;
  const sozluk = d === "tr" ? {} : oku(`uygulama/src/diller/${d}.json`);
  const t = (s, ...a) => {
    const c = d === "tr" ? s : sozluk[s];
    if (!c) throw new Error(`${d}: çeviri yok: ${s}`);
    return kacis(c.replace(/\{(\d)\}/g, (_, n) => a[+n]));
  };
  const magaza = oku(d === "tr" || d === "en" ? `magaza/metinler-${d}.json` : `magaza/yerel/${d}.json`);
  const bolum = magaza.appstore.description.split("\n\n").map((p) => kacis(p.split("\n").slice(1).join(" ")));
  if (bolum.length < 9 || [1, 2, 3, 4, 6].some((i) => bolum[i].length < 30)) throw new Error(`${d}: mağaza açıklamasının bölümleri beklendiği gibi değil`);
  const cevrilen = d === "tr" || d === "en" ? null : oku(`web/ceviri/${d}.json`).enstruman;
  const aletAdi = (id) => {
    const e = katalog.find((k) => k.id === id);
    const ad = d === "tr" ? e.ad : d === "en" ? e.en : cevrilen[id]?.ad;
    if (!ad) throw new Error(`${d}: enstrüman adı yok: ${id}`);
    return kacis(ad);
  };
  const r = d === "tr" ? "tr" : "en"; // ekran görüntüleri iki dilde
  const telefon = (ad, alt, ilk = false) => `<div class="telefon"><img src="/site/ekran-${ad}-${r}.jpg" width="780" height="1688" alt="${alt}"${ilk ? ' fetchpriority="high"' : ' loading="lazy"'}></div>`;
  // Blokların hangisinin kalacağını sunucu seçer (worker.js tanitim).
  const blok = (ad, ic) => `<!--${ad}-->${ic}<!--/${ad}-->`;
  const bag = (adres, yazi) => `<a class="dugme" href="${kacis(adres)}">${kacis(yazi)}</a>`;
  const hap = (yazi) => `<span class="yakinda">${kacis(yazi)}</span>`;
  const dugmeler = `<div class="magaza">${blok("ios", bag(APP_STORE, x.ios))}${blok("ios-yakinda", hap(x.iosYakinda))}${blok("play", bag(GOOGLE_PLAY, x.play))}${blok("play-yakinda", hap(x.playYakinda))}${blok("yakinda", hap(x.yakinda))}</div>`;
  const ucretsiz = `${t("Canlı hocayla ilk {0} dakika ücretsiz.", 10)}${d === "ja" ? "" : " "}${t("Hesap açmak gerekmez. İlerlemen telefonunda kalır.")}`;
  const patlama = (s) => `<svg class="patlama ${s}" viewBox="0 0 100 100" aria-hidden="true">${PATLAMA}</svg>`;
  const h = x.h.map(kacis);
  const [destek, gizlilik, kosul] = d === "tr" ? ["/destek", "/gizlilik", "/kosullar"] : ["/support", "/privacy", "/terms"];
  const sirket = d === "tr"
    ? "Vardan Endüstriyel Üretim Yapı ve Enerji Ticaret Limited Şirketi, Konya Teknokent firmasıdır."
    : "Vardan Endüstriyel Üretim Yapı ve Enerji Ticaret Limited Şirketi is a Konya Teknokent (technology park) company.";
  const adres = `Selçuk Üniversitesi Teknoloji Geliştirme Bölgesi TGB1 Alanı, Akademi Mah. Gürbulut Sok. No: 67, Konya Teknokent Binası A1 Blok, Ofis No: A-B01/T, Selçuklu\u00a0/\u00a0Konya${d === "tr" ? "" : ", Türkiye"}`;
  const baslik = kacis(magaza.appstore.name.includes(":") ? magaza.appstore.name : `${x.ad}: ${magaza.appstore.subtitle}`);
  const ozet = kacis(magaza.play.short);
  return `<!doctype html>
<html lang="${kod}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${baslik}</title>
<meta name="description" content="${ozet}">
<meta name="theme-color" content="${R.limon}">
<link rel="icon" href="/simge.svg" type="image/svg+xml">
<link rel="canonical" href="${ALAN}/${d}">
${Object.entries(DILLER).map(([k, v]) => `<link rel="alternate" hreflang="${v.kod || k}" href="${ALAN}/${k}">`).join("\n")}
<link rel="alternate" hreflang="x-default" href="${ALAN}/">
<meta property="og:type" content="website">
<meta property="og:url" content="${ALAN}/${d}">
<meta property="og:title" content="${baslik}">
<meta property="og:description" content="${ozet}">
<meta property="og:image" content="${ALAN}/site/paylasim-${r}.jpg">
<meta property="og:image:width" content="1024">
<meta property="og:image:height" content="500">
<meta name="twitter:card" content="summary_large_image">
<!--ios--><meta name="apple-itunes-app" content="app-id=${APPLE_ID}"><!--/ios-->
<style>${BICIM}</style>
</head>
<body${["ja", "ko", "id"].includes(d) ? ` class="uzun ${d}"` : ""}>
<header class="hero">${patlama("")}${patlama("sari")}
<div class="ic">
<div class="ust"><a class="marka" href="/${d}"><svg viewBox="0 0 512 512" aria-hidden="true">${ISARET}</svg>${kacis(x.ad)}</a>
<details class="dil"><summary aria-label="${t("Dil")}: ${x.dil}">${x.dil}</summary><ul>${Object.entries(DILLER).map(([k, v]) => `<li><a href="/${k}" lang="${v.kod || k}" hreflang="${v.kod || k}"${k === d ? ' aria-current="page"' : ""}>${v.dil}</a></li>`).join("")}</ul></details></div>
<div class="iki"><div class="soz"><h1>${t("Sen çal.")}<br>${t("Ben dinlerim.")}</h1>
<p class="vaat">${t("Telefonun her notayı dinler. Canlı yapay zekâ hocan seni görür, kendi dilinde yol gösterir.")}</p>
${dugmeler}
<p class="not">${ucretsiz}</p></div>
${telefon("canli", h[0], true)}</div>
</div></header>
<main>
<section><div class="ic"><h2>${h[0]}</h2><p class="metin">${bolum[1]}</p>
<ol class="adimlar"><li><b>${t("Dinle")}</b></li><li><b>${t("Birlikte")}</b></li><li><b>${t("Sen çal")}</b></li></ol></div></section>
<section class="pembe"><div class="ic iki"><div><h2>${h[1]}</h2><p class="metin">${bolum[2]}</p></div>${telefon("bul", h[1])}</div></section>
<section><div class="ic"><h2>${h[2]}</h2><p class="metin">${bolum[3]}</p>
<ul class="aletler">${ENSTRUMANLAR.map(([id, renk]) => `<li style="background:${renk}"><svg viewBox="0 0 120 120" aria-hidden="true">${cizim(id)}</svg>${aletAdi(id)}</li>`).join("")}</ul></div></section>
<section class="sari-zemin"><div class="ic iki ters"><div><h2>${h[3]}</h2><p class="metin">${bolum[4]}</p></div>${telefon("kesfet", h[3])}</div></section>
<section><div class="ic iki"><div><h2>${h[4]}</h2><p class="metin">${bolum[6]}</p>
<p class="metin">${kacis(x.plan)}</p></div>${telefon("akort", h[4])}</div></section>
<section style="padding-top:0"><div class="ic"><div class="guven"><h2>${kacis(x.gizli)}</h2>
<p class="metin">${t("Canlı hoca, Google'ın yapay zekâ modeli Gemini ile çalışır. Ders sırasında sesin ve kamera karelerin yurt dışına, OpenRouter (ABD) ve Google sunucularına gider; Müzik Hocam bunları kaydetmez. Google, gönderilenleri kötüye kullanımı önlemek için kendi koşullarına göre 55 güne kadar saklayabilir. Alıştırmayı çalarken seni yalnız telefon dinler; hocaya ölçüm sonucu gider.")}</p>
<p class="metin">${t("Canlı hoca 18 yaş ve üstü içindir. Telefonun dinlediği alıştırmalar, akort ve metronom açık.")}</p>
<div class="baglar"><a href="${gizlilik}">${t("Gizlilik politikası")}</a><a href="${kosul}">${t("Kullanım koşulları")}</a></div></div></div></section>
<section class="son"><div class="ic"><h2><span class="cumle">${t("Sen çal.")}</span> <span class="cumle">${t("Ben dinlerim.")}</span></h2>${dugmeler}<p class="not">${ucretsiz}</p></div></section>
</main>
<footer><div class="ic"><div class="baglar"><a href="${destek}">${t("Destek")}</a><a href="mailto:info@vardan.systems">info@vardan.systems</a><a href="${gizlilik}">${t("Gizlilik politikası")}</a><a href="${kosul}">${t("Kullanım koşulları")}</a></div>
<p>${sirket}<br>${adres}</p></div></footer>
</body>
</html>
`;
}

for (const d of Object.keys(DILLER)) writeFileSync(join(KOK, `web/sayfa/${d}.html`), sayfa(d));
console.log(`${Object.keys(DILLER).length} dilde sayfa yazıldı: web/sayfa/`);

if (process.argv.includes("--resim")) {
  const { chromium } = createRequire(import.meta.url)("playwright");
  const yazi = join(KOK, "uygulama/node_modules/@fontsource-variable");
  copyFileSync(join(yazi, "bricolage-grotesque/files/bricolage-grotesque-latin-wght-normal.woff2"), join(KOK, "web/site/bricolage-latin.woff2"));
  copyFileSync(join(yazi, "bricolage-grotesque/files/bricolage-grotesque-latin-ext-wght-normal.woff2"), join(KOK, "web/site/bricolage-latin-ext.woff2"));
  // Durum çubuğu ve ada mağaza görsellerindekiyle aynı (magaza/gorsel.mjs).
  const gorsel = readFileSync(join(KOK, "magaza/gorsel.mjs"), "utf8");
  const durum = gorsel.match(/const DURUM = `([\s\S]*?)`;/)[1].replace(/\$\{R\.cam\}/g, R.cam);
  const T = await chromium.launch();
  const veri = (yol, tur) => `data:image/${tur};base64,${readFileSync(yol).toString("base64")}`;
  for (const r of ["tr", "en"]) {
    for (const ad of ["canli", "bul", "kesfet", "akort"]) {
      const s = await T.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
      await s.setContent(`<!doctype html><link rel="stylesheet" href="${pathToFileURL(join(yazi, "inter/wght.css")).href}"><style>body{margin:0;position:relative;height:844px;overflow:hidden;font-family:"Inter Variable",system-ui,sans-serif}img{width:390px;height:844px;display:block}
.durum{position:absolute;inset:0 0 auto;height:54px;display:flex;align-items:center;justify-content:space-between;padding:0 35px 0 41px;box-sizing:border-box;color:${R.cam}}.saat{font-weight:650;font-size:17px;padding-top:4px}.sag{width:74px;padding-top:4px}
.ada{position:absolute;left:133px;top:11px;width:124px;height:36px;background:#000;border-radius:99px}.ev{position:absolute;left:128px;bottom:8px;width:134px;height:5px;background:${R.cam};border-radius:99px}</style>
<img src="${veri(join(process.env.ENSTRUMAN_MAGAZA || "/tmp/enstruman-magaza", r, `${ad}.png`), "png")}"><div class="durum"><span class="saat">9:41</span>${durum}</div><span class="ada"></span><span class="ev"></span>`);
      await s.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth));
      await s.screenshot({ path: join(KOK, `web/site/ekran-${ad}-${r}.jpg`), type: "jpeg", quality: 80 });
      await s.close();
    }
    const s = await T.newPage({ viewport: { width: 1024, height: 500 } });
    await s.setContent(`<body style="margin:0"><img style="display:block" src="${veri(join(KOK, r === "tr" ? "magaza/gorseller" : "magaza/gorseller-en", "play-tanitim-1024x500.png"), "png")}">`);
    await s.waitForFunction(() => document.images[0].complete && document.images[0].naturalWidth);
    await s.screenshot({ path: join(KOK, `web/site/paylasim-${r}.jpg`), type: "jpeg", quality: 86 });
    await s.close();
  }
  await T.close();
  console.log("görseller yazıldı: web/site/");
}
