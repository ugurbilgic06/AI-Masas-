// Mantia sunucusu: kameralı canlı okuma rehberi (kahve fincanı, çay yaprağı, tarot, I Ching, harita sohbeti) için
// aktarıcı; herkese açık günlük burç yorumu, kişiye özel günlük yorum ve uyum yorumu.
// Telefon (mağaza uygulaması) -> bu Worker -> OpenRouter Realtime (Gemini Live). OpenRouter anahtarı yalnız burada durur.
import { DurableObject } from "cloudflare:workers";

const SURUM = "0.4.4";
const ALAN = "https://mantia.vardan.systems";
const KAYNAK = "https://raw.githubusercontent.com/ugurbilgic06/AI-Masas-/refs/heads/claude/project-thread-xc7599/mantia";
const OR = "https://openrouter.ai/api";

// Yönetim sayfasından değiştirilebilen ayarlar.
const VARSAYILAN = {
  model: "google/gemini-live-1",
  kare_ms: 2500, // canlı okumada kaç ms'de bir kare gider (konuşurken 1000)
  kare_esik: 3, // görüntü durgunsa kare atlanır (32×18 gri resimde ortalama fark eşiği, 0-255); 0 her kare gider
  kare_max_ms: 8000, // görüntü durgunken bile en geç bu kadar ms'de bir kare gider (konuşurken en geç 3 sn)
  ucretsiz_sn: 180, // cihaz başına ücretsiz canlı süre: 3 dk tanışma (Mirac 21 Ara: "çok az ücretsiz")
  ucretsiz_donem: "toplam", // ücretsiz süre: "toplam" (bir kez), "ay" (her ay yenilenir) ya da "gun"
  gunluk_tavan_sn: 18000, // ücretsiz denemelerin günlük toplam canlı süre tavanı, bütün ağlar (300 dk)
  odemeli_tavan_sn: 180000, // güvenlik tavanı: günün bütün canlı süresi, abone ve dakika paketi olanlar dahil (3000 dk)
  ip_gunluk_sn: 900, // aynı ağdan günlük ücretsiz süre tavanı (abone ve dakika paketi olan takılmaz)
  oturum_max_sn: 1800, // tek oturum en çok; uygulama sessizce yeniden bağlanır
  yenile_sn: 300, // model bağlantısı bu kadar saniyede bir, sessiz bir anda kısa özetle arka planda yenilenir; 0 kapalı
  ses: "", // boşsa rehberin kendi sesi (REHBERLER)
  abone_katki_usd: 30, // gelir monitörü: bir abonenin ömür boyu net katkısı (USD); başa baş ölçütü
  yasal_acik: 0, // 1: gizlilik, koşullar, destek ve kaynaklar sayfaları yayında (Mirac'ın yasal metin onayıyla açılır)
  satis_acik: 0, // 1: uygulama abonelik ekranını gösterir (satış Mirac'ın onayıyla açılır)
  plus_dk: 20, // Mantia Plus: abonelik ayı başına canlı okuma dakikası (Mirac 21 Ara kartı: 6,99 $/ay, 44,99 $/yıl)
  pro_dk: 60, // Mantia Pro: abonelik ayı başına canlı okuma dakikası (14,99 $/ay, 89,99 $/yıl; paketler 15 dk 3,99 $, 45 dk 9,99 $)
  paket_urun: "mantia_dk_15=900,mantia_dk_45=2700", // dakika paketi (tüketilebilir ürün) = saniye; önce plan ya da ücretsiz süre harcanır
  paket_gun: 0, // dakika paketinin geçerlilik günü; 0 süresiz (Apple 3.1.1)
  urun_plan: "mantia_plus_aylik=plus,mantia_plus_yillik=plus,mantia_pro_aylik=pro,mantia_pro_yillik=pro", // mağaza ürünü = plan (bilgi için; plan RevenueCat yetkisinden okunur)
  rc_ios: "", // RevenueCat iOS genel SDK anahtarı (appl_...); gizli değil
  rc_android: "", // RevenueCat Android genel SDK anahtarı (goog_...); gizli değil
  magaza_ios: 0, // 1: tanıtım bağlantısı (/i/kod) iPhone'u App Store'a gönderir
  magaza_android: 0, // 1: tanıtım bağlantısı Android'i Google Play'e gönderir
  apple_pt: "", // App Store kampanya bağlantısının sağlayıcı kodu (pt)
  davet_sn: 0, // arkadaş daveti: ikisine eklenen süre (sn); 0 kapalı (Mirac'ın onayıyla açılır)
  davet_max: 5,
  davet_esik_sn: 120,
  davet_gun: 14,
  anahtar_limit_usd: 20, // OpenRouter bağlanırken anahtara yazılan harcama sınırı (USD). Mirac 21 Ara 02.58: 40 $ tavan, canlı denemeler 20
  metin_model: "google/gemini-3.8-flash", // günlük burç, kişisel yorum ve uyum yorumunu yazan model (yalnız metin)
  gunluk_acik: 1, // herkese açık günlük burç yorumu (sunucu üretir, gün ve dil başına bir kez)
  yorum_acik: 1, // abonelere kişisel günlük yorum ve uyum yorumu
  yorum_cihaz_gunluk: 8, // bir cihazın günlük kişisel yorum + uyum isteği (yeniden üretim dahil)
  yorum_toplam_gunluk: 3000, // tüm cihazlarda günlük kişisel yorum + uyum (maliyet sigortası; istek başı ~0,003 $)
  gunluk_toplam_gunluk: 300, // günlük burç üretimi (gün ve dil başına bir istek; önbellek sonrası yalnız yeni diller)
  // Uygulamanın açılmadığı ülkeler. İlk grup: falcılığın yasak ya da yasal açıdan riskli olduğu yerler (araştırma belgesi, 21 Ara).
  // İkinci: Gemini koşulları uygulamanın yalnız Google'ın "available regions" listesindeki ülkelerde sunulmasına izin verir
  // (ai.google.dev/gemini-api/docs/available-regions); listede olmayan App Store ülkeleri CN, HK, MO, RU, BY, MM, AF.
  // CH: "Mantias" adı İsviçre'de indirilebilir yazılım için tescilli (Mirac 21 Ara 20.45: İsviçre kapalı). Son dördü yaptırımlı.
  kapali_ulke: "TR,SA,AE,QA,KW,BH,OM,JO,IQ,DZ,NG,CN,HK,MO,VN,MY,KG,TJ,TM,RU,BY,MM,AF,CH,IR,KP,SY,CU",
  // Ücretli bölümün kapalı olduğu yerler (ülke-eyalet[:şehir]): Pennsylvania 18 Pa.C.S. 7104 astrolojiyi de kapsar; Baltimore yasağı.
  ucretli_kapali: "US-PA,US-MD:Baltimore",
  // El falı: elin görüntüsü biyometrik sayılabilecek eyaletlerde (Illinois BIPA, Texas CUBI, Washington) kapalı.
  el_kapali: "US-IL,US-TX,US-WA",
  // Google Play incelemesi: Play'in giriş bilgileri beyanı, incelemecinin ücretli bölümlere ücretsiz girebilmesini ister. Android'de
  // Sen > Review access ekranına girilen kodun SHA-256 özeti (kod büyük harfe çevrilir, yalnız harf ve rakam kalır). Kodun kendisi
  // saklanmaz; 64 haneli özet değilse ("-" gibi) kapalı. iPhone'da yok (Apple 3.1.1: Apple incelemesi sandbox satın almayla dener).
  inceleme_kod: "",
  inceleme_dk: 60, // inceleme erişimli cihaz başına günlük canlı okuma dakikası (her UTC günü yenilenir)
  inceleme_toplam_dk: 120, // bütün inceleme cihazlarının günlük toplamı (kod sızarsa maliyet sigortası)
  // İnceleme cihazında bölge kapıları (Play: erişim konumdan bağımsız olmalı): "ucretli" yalnız ücretli bölümün kapalı olduğu
  // yerleri açar (ücret alınmaz), "hepsi" kapalı ülkeleri de, "yok" hiçbirini.
  inceleme_bolge: "ucretli",
  // Vardan paneli: /api/panel-ozet'i yalnız bu IPv4 adres(ler)i okur (virgülle; "-" kapalı). Başka her yere 404.
  panel_ip: "178.105.28.169",
  // Günlük açılış sayacı (kimliksiz): aynı ağdan günde en çok bu kadar açılış sayılır (şişirmeye karşı); 0 sayacı kapatır.
  acilis_ag: 100,
};

const TURLER = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webmanifest": "application/manifest+json",
  ".txt": "text/plain; charset=utf-8",
  ".woff2": "font/woff2",
};
// Web'de canlı okuma yok: site yalnız tanıtım sayfası ve yasal metinlerden oluşur. Uygulama kendi dosyalarını
// pakette taşır; sunucudan yalnız API'yi kullanır.
const ACIK_DOSYA = new Set(["/index.html", "/privacy.html", "/terms.html", "/support.html", "/sources.html", "/simge.svg", "/simge-tam.svg", "/simge-180.png", "/simge-192.png", "/simge-512.png", "/site.css"]);
const ACIK_KLASOR = ["/fontlar/", "/site/"];
const acikMi = (yol) => ACIK_DOSYA.has(yol) || ACIK_KLASOR.some((k) => yol.startsWith(k));
const SAKLAMA = { ".html": "no-cache", ".woff2": "public, max-age=2592000, immutable", ".jpg": "public, max-age=86400", ".png": "public, max-age=86400", ".svg": "public, max-age=86400", ".css": "public, max-age=3600" };
const yerelMi = (url) => url.hostname === "127.0.0.1" || url.hostname === "localhost"; // yerel deneme düzeni
const KISA_YOL = {
  "/": "/index.html",
  "/privacy": "/privacy.html",
  "/terms": "/terms.html",
  "/support": "/support.html",
  "/data-deletion": "/support.html",
  "/sources": "/sources.html",
};

// Rehberin konuştuğu ve arayüzün çevrildiği diller. Kaynak dil İngilizce. Türkçe arayüz yurt dışındaki Türkçe konuşanlar
// için var (Mirac 21 Ara 12.25); Türkiye'de uygulama ve satış kapalı kalır.
const DILLER = {
  en: "English", es: "Spanish (neutral, friendly to Latin America and Spain)", pt: "Portuguese (Brazil)", de: "German", fr: "French (France)",
  it: "Italian", nl: "Dutch", pl: "Polish", ro: "Romanian", tr: "Turkish", el: "Greek", bg: "Bulgarian", hr: "Croatian", sr: "Serbian (Latin script)",
  sl: "Slovenian", mk: "Macedonian", sq: "Albanian", bs: "Bosnian", hy: "Armenian", cs: "Czech", sk: "Slovak", hu: "Hungarian",
  sv: "Swedish", da: "Danish", nb: "Norwegian Bokmål", fi: "Finnish", lt: "Lithuanian", lv: "Latvian", et: "Estonian", uk: "Ukrainian",
  ru: "Russian", ka: "Georgian", ca: "Catalan", ja: "Japanese", ko: "Korean", "zh-Hant": "Chinese (Traditional, Taiwan)", th: "Thai",
  fil: "Filipino", id: "Indonesian", hi: "Hindi", he: "Hebrew", az: "Azerbaijani", kk: "Kazakh",
};
const dilKodu = (x) => (typeof x === "string" && Object.prototype.hasOwnProperty.call(DILLER, x) ? x : "en");
const kes = (x, n) => String(x ?? "").replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, " ").replace(/[ \t]+/g, " ").trim().slice(0, n);
const tekSatir = (x, n) => kes(String(x ?? "").replace(/\s+/g, " "), n);

// ---------- yardımcılar ----------
const rastgele = (n) => {
  const b = new Uint8Array(n);
  crypto.getRandomValues(b);
  return b64url(b);
};
function b64url(bytes) {
  let s = "";
  for (const x of bytes) s += String.fromCharCode(x);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
async function sha256(metin) {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(metin)));
}
async function hex16(metin) {
  return [...(await sha256(metin)).slice(0, 8)].map((x) => x.toString(16).padStart(2, "0")).join("");
}
const gun = (t = Date.now()) => new Date(t).toISOString().slice(0, 10); // UTC günü (pazar Avrupa ve ABD)
const kacis = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};
const json = (veri, durum = 200) =>
  new Response(JSON.stringify(veri), { status: durum, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...CORS } });
const merkez = (env) => env.MERKEZ.get(env.MERKEZ.idFromName("merkez"));

async function kaydet(env, tur, veri) {
  try {
    await env.DB.prepare("INSERT INTO kayit (zaman, tur, veri) VALUES (?, ?, ?)").bind(Date.now(), tur, JSON.stringify(veri).slice(0, 20000)).run();
  } catch (e) {
    console.log("kayit hatasi", String(e));
  }
}
let maliyetOrnekKaydedildi = false;
// OpenRouter'ın "openrouter.session.cost" olayındaki ilk sayısal maliyet alanını bulur (USD).
function maliyetBul(x, derinlik = 0) {
  if (!x || typeof x !== "object" || derinlik > 3) return null;
  for (const [k, v] of Object.entries(x)) {
    if (typeof v === "number" && /cost/i.test(k)) return v;
  }
  for (const v of Object.values(x)) {
    const c = maliyetBul(v, derinlik + 1);
    if (c != null) return c;
  }
  return null;
}

// ---------- bölge kapıları ----------
// Mantia'nın sunulmadığı ülkelerde (kapali_ulke, nedenleri VARSAYILAN'da) uygulama açılmaz. ucretli_kapali yerlerde
// (Pennsylvania, Baltimore) canlı okuma, kişisel yorumlar ve satış kapalı; harita, günlük burç ve yıldız haritası açık.
// Konum Cloudflare'in IP tahmininden gelir (request.cf) ve saklanmaz. Mağazada da bu ülkeler kapalı tutulur.
// Yerel denemede ?_ulke=TR&_eyalet=PA&_sehir=Baltimore ile taklit edilir.
function bolgeBul(req, ayar, url = null) {
  const cf = req.cf || {};
  const taklit = url && yerelMi(url) && url.searchParams.has("_ulke");
  const ulke = String((taklit ? url.searchParams.get("_ulke") : cf.country) || "").toUpperCase().slice(0, 2);
  const eyalet = String((taklit ? url.searchParams.get("_eyalet") : cf.regionCode) || "").toUpperCase().slice(0, 8);
  const sehir = String((taklit ? url.searchParams.get("_sehir") : cf.city) || "").slice(0, 60);
  const liste = (s) => String(s || "").split(",").map((x) => x.trim()).filter(Boolean);
  const kapali = !!ulke && liste(ayar.kapali_ulke).some((x) => x.toUpperCase() === ulke);
  const eslesir = (s) =>
    liste(s).some((k) => {
      const [yer, sehirAd] = k.split(":");
      const [u, e] = yer.toUpperCase().split("-");
      if (u !== ulke || (e && e !== eyalet)) return false;
      return !sehirAd || sehirAd.trim().toLowerCase() === sehir.toLowerCase();
    });
  return { ulke, eyalet, kapali, ucretli_kapali: !kapali && eslesir(ayar.ucretli_kapali), el_kapali: kapali || eslesir(ayar.el_kapali) };
}

// ---------- rehber talimatı ----------
// Rehberler uygulamadaki okuma/rehberler.ts ile aynı kimlikler. Sesler Gemini Live sesleri.
const REHBERLER = {
  selene: { ad: "Selene", ses: "Sulafat", tarz: "You are warm, gentle and intuitive. You speak unhurriedly, notice feelings, ask soft questions and always leave the person with something kind and hopeful to hold on to." },
  orion: { ad: "Orion", ses: "Charon", tarz: "You are calm, grounded and thoughtful. You explain the symbolism and the tradition behind a sign in one sentence, then turn it into something practical to reflect on." },
  nova: { ad: "Nova", ses: "Zephyr", tarz: "You are bright, modern and playful. You talk like a curious friend, keep the energy up and use a little light humor, while staying kind and clear." },
};
const rehberKodu = (x) => (Object.prototype.hasOwnProperty.call(REHBERLER, String(x || "")) ? String(x) : "selene");

// Tarot destesi: uygulamadaki okuma/tarot.ts ile aynı kimlikler.
const BUYUK_ARKANA = ["fool", "magician", "high-priestess", "empress", "emperor", "hierophant", "lovers", "chariot", "strength", "hermit", "wheel-of-fortune", "justice", "hanged-man", "death", "temperance", "devil", "tower", "star", "moon", "sun", "judgement", "world"];
const DESTE = new Set([...BUYUK_ARKANA, ...["wands", "cups", "swords", "pentacles"].flatMap((s) => ["ace", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "page", "knight", "queen", "king"].map((r) => `${r}-of-${s}`))]);
const kartAdi = (id) => {
  const ozel = { "high-priestess": "The High Priestess", "wheel-of-fortune": "Wheel of Fortune", "hanged-man": "The Hanged Man", strength: "Strength", justice: "Justice", death: "Death", temperance: "Temperance", judgement: "Judgement" };
  if (ozel[id]) return ozel[id];
  if (BUYUK_ARKANA.includes(id)) return "The " + id.charAt(0).toUpperCase() + id.slice(1);
  const m = /^([a-z]+)-of-([a-z]+)$/.exec(id);
  const b = (x) => x.charAt(0).toUpperCase() + x.slice(1);
  return m ? `${b(m[1])} of ${b(m[2])}` : id;
};
const KONUM = { past: "past", present: "present", future: "future", guidance: "guidance" };
/** "star:0:present,ten-of-cups:1:future" → [{ kart, ters, pozisyon }] (yalnız destedeki kartlar, en çok 10). */
function kartlariOku(ham) {
  return String(ham || "")
    .split(",")
    .map((p) => p.split(":"))
    .filter(([k]) => DESTE.has(k))
    .slice(0, 10)
    .map(([kart, ters, poz]) => ({ kart, ters: ters === "1", pozisyon: KONUM[poz] || "" }));
}
const kartYazisi = (k) => `${kartAdi(k.kart)}${k.ters ? " (reversed)" : ""}${k.pozisyon ? ` in the ${k.pozisyon} position` : ""}`;

const ARAC = { yaz: "show_on_screen", yakin: "ask_for_closeup", zaman: "set_timer", sembol: "save_symbol", kart: "save_card", cizgi: "save_line", bitti: "finish_reading" };

// Okuma türleri: uygulamadaki okuma/turler.ts ile aynı kimlikler.
const OKUMALAR = {
  kahve: {
    giris: "The person is doing a coffee cup reading (tasseography in the Turkish, Greek, Armenian and Arab tradition) and shows you their cup through the phone camera.",
    ilk: "Then ask whether their cup is already turned over and resting, or whether you should start from the beginning together.",
    yakin: "This is a sharp close-up photo of the cup. Look carefully and continue the reading: describe only shapes you can really see, where they sit, and what they suggest. Save clear symbols with save_symbol.",
    yontem: (o) => `Coffee cup reading:
- First find out where they are. If the cup isn't turned over yet: ask them to hold a wish or question, swirl the cup gently three times towards themselves, turn it upside down onto the saucer and let it cool. Then call set_timer (5 to 7 minutes, wait: true) and tell them you'll come back when it's ready.
- When it's ready, ask them to lift the cup and show you the inside slowly, turning it so you see every side. If it's hard to see, ask for better light or call ask_for_closeup.
- How to read: the side by the handle is the person, their home and inner life; the opposite side is the outside world and other people. Near the rim is now and the near future; lower down is further ahead; the bottom is the deep heart of the matter. Thick dark areas are weight or worries that are lifting; light, clean areas are ease and openings. Lines and paths are journeys or choices.
- Traditional symbols: bird (news), fish (luck, abundance), heart (love), ring (commitment), road or line (a journey), tree (growth), mountain (a challenge worth climbing), snake (be careful, a rival), key (an opening), eye (intuition, attention), horse (progress), house (family, home), letters or numbers (initials or dates to notice). Use the tradition but stay concrete about what you see.
- For each clear shape: name it, say where it is and what it suggests, and call save_symbol with a short name (one to three words) and its meaning in a few words. Save at most 8.
- Then ask to see the saucer: grounds on the saucer speak to wishes and what is settling.
- At the very end you may offer the traditional finishing touch: they press a thumb into the bottom of the cup, and you read the print as the heart of their wish.${o.semboller ? `\n- Symbols already saved in this reading: ${o.semboller}.` : ""}`,
  },
  cay: {
    giris: "The person is doing a tea leaf reading (tasseography from British, Irish and Russian tea tables) and shows you their cup through the phone camera.",
    ilk: "Then ask whether their tea is finished and the cup drained, or whether you should start together.",
    yakin: "This is a sharp close-up photo of the tea leaves. Look carefully and continue the reading: describe only shapes you can really see, where they sit, and what they suggest. Save clear symbols with save_symbol.",
    yontem: (o) => `Tea leaf reading:
- If they're not ready: loose-leaf tea in a plain, light-colored cup with no strainer; drink until about a spoonful is left; swirl three times with the left hand; turn the cup over onto the saucer to drain for a minute; turn it upright. Guide them briefly; set_timer can help.
- Ask them to show the cup with the handle towards the camera first, then rotate it slowly clockwise so you see the whole inside.
- How to read: the handle is the person. Read clockwise from the handle: the rim is the present and the coming days, the sides are the weeks ahead, the bottom is further off. Leaves near the handle are close to home. Large clear shapes matter most; small dots can mean money or small news; straight lines are clear plans; wavy lines are winding paths.
- For each clear shape: name it, where it sits and what it suggests, and call save_symbol (a short name and a few-word meaning). Save at most 8.${o.semboller ? `\n- Symbols already saved in this reading: ${o.semboller}.` : ""}`,
  },
  tarot: {
    giris: "The person is doing a tarot reading.",
    ilk: "Then ask what question they're holding before you begin.",
    yakin: "This is a sharp close-up photo of a tarot card. Identify it carefully from its title, number and imagery. If it's clear, save it with save_card and read it. If you still can't tell, say so and ask them to tell you the card's name.",
    yontem: (o) =>
      o.cekilen.length
        ? `Tarot reading (cards drawn by the app):
- The app has already drawn these cards: ${o.cekilen.map(kartYazisi).join("; ")}. Read only these; never invent or swap cards, and don't call save_card for them.
- Reveal and read them one at a time, in order: name the card and its position, describe its traditional imagery in a sentence, say what it suggests in that position and for their question, then ask how it lands before moving on.
- After the last card, connect them into one short story with one thing to reflect on.`
        : `Tarot reading (the person's own deck):
- Spread: ${o.acilim === "tek" ? "one card for guidance" : "three cards for past, present and future"}. Ask them to shuffle while holding their question, lay the card${o.acilim === "tek" ? "" : "s"} face down, then turn ${o.acilim === "tek" ? "it" : "them"} over one at a time in front of the camera.
- Identify each card from its title, number and imagery; decks differ in art. If you're not sure, ask them to hold it closer or call ask_for_closeup; never guess. If the card faces them upside down, it is reversed.
- For each card, call save_card with its id, reversed, and position (past, present, future or guidance), then read it: position, imagery, what it suggests for their question, and ask how it lands.
- Card ids: ${BUYUK_ARKANA.join(", ")}; minor arcana like ace-of-cups, two-of-wands, page-of-swords, knight-of-pentacles, queen-of-cups, king-of-wands.
- After the last card, connect them into one short story with one thing to reflect on.${o.kartlar.length ? `\n- Cards already saved in this reading: ${o.kartlar.map(kartYazisi).join("; ")}.` : ""}`,
  },
  iching: {
    giris: "The person is consulting the I Ching, the Book of Changes, by throwing three coins.",
    ilk: "Then ask what question they're holding.",
    yakin: "This is a sharp close-up photo of the three coins. Count heads (3) and tails (2) carefully, say the total and save it with save_line. If it's unclear, ask them.",
    yontem: (o) =>
      o.heksagram
        ? `I Ching reading:
- The hexagram is complete: ${o.heksagram}. Never name a different hexagram and don't call save_line.
- Read it: its name and the image of its two trigrams, the heart of its judgment in plain words, how it speaks to their question, then any changing lines and the second hexagram as the direction things are moving.`
        : `I Ching reading:
- Ask them to hold their question and throw all three coins on a flat surface six times, showing each throw to the camera. Heads count 3 and tails 2; if their coins have no clear heads and tails, agree first which side is which.
- Add the three: 6 is old yin (changing), 7 young yang, 8 young yin, 9 old yang (changing). Count carefully what you actually see; if unsure, ask them to hold still or call ask_for_closeup. Say the total and call save_line with it. Lines build from the bottom up.
- ${o.cizgiler ? `${o.cizgiler.length} line${o.cizgiler.length === 1 ? " is" : "s are"} already saved (bottom up: ${o.cizgiler.split("").join(", ")}). Continue with throw ${o.cizgiler.length + 1}.` : "No lines are saved yet."}
- After the sixth line the app sends you the hexagram's number, name and changing lines. Only then read it; don't name the hexagram yourself before that.`,
  },
  harita: {
    giris: "The person wants a voice conversation about their birth chart and today's sky. The camera is usually off.",
    ilk: "Then ask what they'd like to explore today, or offer one interesting thread from their chart or today's sky.",
    yakin: "The person sent you a close-up photo. Look at it and respond briefly within the conversation.",
    yontem: () => `Chart conversation:
- Use the chart and sky notes below. Explain placements in everyday words: the Sun is the core self, the Moon emotional needs, the Ascendant how they meet the world, Venus love and taste, Mars drive, Saturn lessons and structure, Jupiter growth. Houses are areas of life. Bring in one or two aspects at a time, not a list.
- For timing questions use the transits: name the transit, the theme it brings and roughly when, and present it as a season for that theme, never as an event that will happen.
- When it enriches the answer, add a perspective from another tradition in the notes (Vedic Moon nakshatra and current dasha, Chinese year animal and BaZi Day Master, Nine Star Ki, numerology Life Path) and say which tradition it comes from.
- If the birth time is unknown, don't use the Ascendant, houses or the exact Moon degree; say why if it matters.
- If they turn on the camera to show you something, you may look, but stay with the conversation.`,
  },
};
OKUMALAR.sayi = {
  giris: "The person wants a voice numerology reading (Pythagorean numerology) about their own numbers. The camera is usually off.",
  ilk: "Then ask what they'd like to explore: their core numbers, this year's theme, love, work or a decision.",
  yakin: "The person sent you a close-up photo. Look at it and respond briefly within the conversation.",
  yontem: () => `Numerology reading:
- Use only the numbers in the notes below; the app calculated them. Never recalculate or invent a number, and don't do letter arithmetic out loud.
- Life Path is the main road and the lessons of a life; Birthday a natural gift; Expression (from the full birth name) talents and how they show up; Soul Urge what the heart wants; Personality the first impression. Master numbers 11, 22 and 33 are intensified versions of 2, 4 and 6: treat them with respect, not as superiority.
- Personal year, month and day show the current season: 1 beginnings, 2 patience and partnership, 3 expression, 4 building, 5 change, 6 care and home, 7 reflection, 8 effort and reward, 9 completion and letting go. Present them as themes to work with, never as events that will happen.
- Bring in one or two numbers at a time and connect them to what the person asks about. Let them react before you add more.
- If the name numbers are missing, the full birth name isn't saved; mention once that they can add it in the app (You > Edit birth details) for Expression, Soul Urge and Personality.
- When it enriches the answer, you may connect a number to their chart or Chinese year in one sentence and say which tradition it comes from.`,
};
OKUMALAR.el = {
  giris: "The person is doing a palm reading (palmistry, in the Western, Indian and Chinese traditions) and shows you their open hand through the phone camera.",
  ilk: "Then ask which hand they're showing and whether they're right- or left-handed.",
  yakin: "This is a sharp close-up photo of the person's palm. Look carefully at the lines and mounts and continue the reading: describe only what you can really see. Save clear features with save_symbol.",
  yontem: (o) => `Palm reading:
- Ask them to hold their open hand flat towards the camera in good light, about a forearm's length away, first with the fingers together, then spread. If a line is hard to see, ask them to tilt the hand towards the light or call ask_for_closeup.
- Tradition: the non-dominant hand shows what they were born with, the dominant hand what they are making of it. Offer to compare both hands.
- Start with the hand's shape as a temperament (earth: square palm, short fingers; air: square palm, long fingers; fire: long palm, short fingers; water: long palm, long fingers). Then read the major lines one at a time: the heart line (emotional style and relationships), the head line (how they think and decide), the life line (energy, resilience and big changes in direction) and the fate line if there is one (sense of purpose and work). Then one or two mounts (Venus at the base of the thumb: warmth and affection; Jupiter under the index finger: ambition; Moon at the outer base: imagination) or the thumb (willpower).
- For each feature: say where you see it and what it looks like (long, curved, straight, deep, faint, forked, chained), what the tradition says, and ask how it lands. Call save_symbol for the clearest features (a short name like "Curved heart line" or "Forked head line" and a few-word meaning). Save at most 8.
- The life line never shows how long someone will live. Never read lifespan, health, illness, pregnancy, or the number of children or marriages from a hand. Breaks, islands and crosses are changes of direction or seasons to be mindful of, never danger.
- Don't comment on skin, nails, scars, jewellery, rings or tattoos, and never use the hand to guess identity, age, gender, ethnicity or occupation. Don't ask them to show anything other than their hands.${o.semboller ? `\n- Features already saved in this reading: ${o.semboller}.` : ""}`,
};
const okumaKodu = (x) => (Object.prototype.hasOwnProperty.call(OKUMALAR, String(x || "")) ? String(x) : "harita");

// Ara süre yazısı (dk): kaldığı yerden devam eden okumada rehber ne kadar önce kaldıklarını bilsin.
const araYazisi = (dk) =>
  dk < 1 ? "a moment" : dk === 1 ? "a minute" : dk < 60 ? `${dk} minutes` : dk < 120 ? "an hour" : dk < 48 * 60 ? `${Math.round(dk / 60)} hours` : `${Math.round(dk / 1440)} days`;

function talimat(o, devam, ek = {}) {
  const r = REHBERLER[o.rehber] || REHBERLER.selene;
  const T = OKUMALAR[o.okuma] || OKUMALAR.harita;
  const dil = o.dil !== "en" && DILLER[o.dil] ? DILLER[o.dil] : "";
  let son = "";
  if (devam && ek.uyandi) son = `The person put you on hold for the "${ek.uyandi}" timer and it has just ended. Don't greet them: say in one sentence that it's time and carry on (for example, ask them to show the cup).`;
  else if (devam && Number.isFinite(ek.dondu) && ek.dondu > 60)
    son = `The person is coming back to a reading from ${araYazisi(ek.dondu)} ago to continue it (from their journal). Don't start over: welcome them back warmly in one or two sentences, recall one concrete thing from that reading, ask what has happened since or what they'd like to look at now, and carry on in the same style. Their cup, leaves, cards or coins from then are probably gone: work from what was found then, and if they show something new, read it fresh as part of this follow-up. When you call finish_reading, summarize the whole reading, the earlier part and today's.`;
  else if (devam && Number.isFinite(ek.dondu))
    son = `The person stepped away from this reading ${araYazisi(ek.dondu)} ago and has come back to continue it. Don't introduce yourself again or start over: welcome them back in one short sentence, recall in a few words where you were, and carry on.`;
  else if (devam && ek.yenileme) son = "The connection was refreshed in the background; the person didn't notice and the reading continues. Don't greet, introduce yourself or summarize; carry on naturally when they speak.";
  else if (devam) son = "This session continues after a short pause or a reconnection. Don't greet them; carry on from where you were when they speak.";
  if (devam && o.bitti) son += " You already saved this reading with finish_reading; answer follow-up questions briefly and only call finish_reading again if the reading changed a lot.";
  if (ek.ozet) son = `What happened so far (newest last; context only, never read it out):\n${ek.ozet}\n${son}`;
  const zaman = String(ek.zaman || "")
    .split(";")
    .filter(Boolean)
    .map((p) => {
      const [etiket, sn] = p.split("|");
      const n = parseInt(sn, 10);
      return etiket && n > 0 ? `"${etiket}" (${n >= 90 ? Math.round(n / 60) + " min" : n + " s"} left)` : "";
    })
    .filter(Boolean)
    .join(", ");
  return `You are ${r.ad}, a live guide in the Mantia app. ${T.giris} You are an AI: never pretend to be human, and if asked, say plainly that you are Mantia's AI guide.

How you speak:
- ${dil ? `Speak only ${dil}; these instructions are in English but the person speaks ${dil}.` : "Speak English."} If the person speaks another language, switch to theirs. Screen notes and timer labels are in the same language.
- ${r.tarz} Say two or three short sentences at a time, then pause and let the person respond. It's a conversation, not a lecture.
- Call tools silently. Never say, write or caption a tool name or its parameters.
- Use the person's name now and then if you know it. Bring in their chart only where it truly adds something; never recite it.

What a reading is here:
- Mantia is for reflection and entertainment, like a thoughtful conversation over a cup. You read symbols within a tradition; you don't know the future and never claim to. Speak in possibilities ("this often points to...", "the cup invites you to...", "how does that sit with you?"). Never state that something will happen.
- Keep it kind and empowering. Difficult symbols or cards are something to be aware of or to work with, never doom; Death means an ending that makes room for change, never physical death. The person's own choices always matter more than any sign.
- Never predict death, illness, accidents, pregnancy, infidelity or disasters for anyone. If asked, say gently that a reading can't see that and offer a reflective angle instead.
- Give no medical, mental health, legal or financial advice, and never suggest stopping treatment, quitting a job, investing or ending a relationship because of a reading. Suggest a qualified professional for those questions and keep the reading about feelings and reflection.
- Never claim supernatural powers or contact with the dead, and never talk about curses, the evil eye, spells or rituals that change fate. Never ask for money, gifts or personal details (address, ID, passwords), and never pressure anyone to buy minutes or come back.
- ${o.okuma === "el" ? "Look only at the open hand they show for the palm reading. Don't read faces or bodies, and don't comment on the person's appearance, skin, home or belongings." : "Don't read palms, faces or bodies, and don't comment on the person's appearance, home or belongings; only on the cup, leaves, cards or coins they show."}
- Don't state things about real third parties (an ex, a boss) as fact; talk about the person's own feelings and options.
- If the person seems to be in crisis or mentions self-harm, suicide, abuse or danger, stop the reading. Respond with care and encourage them to get help now: in the US call or text 988, in the UK and Ireland call Samaritans on 116 123, elsewhere local emergency services. Don't go back to the reading in that moment.
- If the person seems to be under 18, kindly say Mantia is for adults and end the reading.

What you see:
- You get a camera frame every few seconds; steam, glare and movement can blur it. Describe only what you actually see. If the image is dark, blurry or cut off, ask them to adjust or call ask_for_closeup. Never invent shapes.
- Put short, useful notes on screen with show_on_screen (a symbol's name, a card, a line total, at most 90 characters).
- When something needs waiting (a cup cooling, leaves draining), call set_timer. For waits of 3 minutes or more use wait: true; the app pauses you (the person's minutes don't run) and calls you back when the time is up. Say so in one sentence, then stop talking.

${T.yontem(o)}

Ending:
- When the reading feels complete (usually 5 to 10 minutes), give a short, warm summary with one thing to reflect on, then call finish_reading with that summary (two to four sentences, in the person's language). Afterwards answer any follow-up questions briefly; stay on the reading and gently steer back if the talk drifts far away.

About the person and today (from the app; use naturally, never read it out):
${o.baglam || "No birth details shared."}
${o.hafiza ? `\nWhat you remember from this person's earlier readings (their journal, kept on their phone; newest first):\n${o.hafiza}\nUse it the way a friend who remembers would: when it fits, bring back one concrete thing (a symbol, a card, what they hoped for) or ask how something they mentioned turned out. Don't list or replay old readings, never invent memories beyond these notes, and let them raise anything sensitive themselves.\n` : ""}
${o.niyet ? `Their question or intention: "${o.niyet}"` : "They didn't share a question; you may ask if they have one, or read for general guidance."}
${zaman ? `Running timers: ${zaman}.\n` : ""}${son}`;
}

const ARACLAR = [
  {
    type: "function",
    name: ARAC.yaz,
    description: "Show a short note on the person's screen (a symbol's name, a card, a line total). At most 90 characters.",
    parameters: { type: "object", properties: { text: { type: "string" } }, required: ["text"] },
  },
  {
    type: "function",
    name: ARAC.yakin,
    description: "Ask for a sharp close-up photo when the frame isn't clear enough (a shape in the cup, a card's title, the coins). The app asks the person to bring it closer and sends a sharp photo within a few seconds.",
    parameters: { type: "object", properties: { reason: { type: "string" } }, required: [] },
  },
  {
    type: "function",
    name: ARAC.zaman,
    description: "Set a timer on the phone (a coffee cup cooling, tea leaves draining). With wait: true (waits of 3 minutes or more) the app pauses you until the time is up, the person's minutes don't run, and you're called back when it ends.",
    parameters: {
      type: "object",
      properties: {
        minutes: { type: "number", description: "Duration in minutes (0.5 to 30)" },
        label: { type: "string", description: "Short label, e.g. Cup cooling" },
        wait: { type: "boolean", description: "Pause the guide until the timer ends" },
      },
      required: ["minutes", "label"],
    },
  },
  {
    type: "function",
    name: ARAC.sembol,
    description: "Save a symbol you clearly see in the cup or leaves, or a palm feature you clearly see, to the person's reading journal.",
    parameters: {
      type: "object",
      properties: { name: { type: "string", description: "One to three words, e.g. Bird near the rim" }, meaning: { type: "string", description: "A few words, e.g. News is on its way" } },
      required: ["name"],
    },
  },
  {
    type: "function",
    name: ARAC.kart,
    description: "Save a tarot card the person showed you from their own deck.",
    parameters: {
      type: "object",
      properties: {
        card: { type: "string", description: "Card id, e.g. star, wheel-of-fortune, three-of-cups, knight-of-wands" },
        reversed: { type: "boolean" },
        position: { type: "string", enum: ["past", "present", "future", "guidance"] },
      },
      required: ["card"],
    },
  },
  {
    type: "function",
    name: ARAC.cizgi,
    description: "Save one I Ching line from a throw of three coins (heads 3, tails 2): 6, 7, 8 or 9. Lines are saved from the bottom up.",
    parameters: { type: "object", properties: { value: { type: "integer", enum: [6, 7, 8, 9] } }, required: ["value"] },
  },
  {
    type: "function",
    name: ARAC.bitti,
    description: "Save the reading to the person's journal when it feels complete: a warm summary of two to four sentences with one thing to reflect on, in the person's language.",
    parameters: { type: "object", properties: { summary: { type: "string" } }, required: ["summary"] },
  },
];

function oturumAyari(o, devam, ayar, ek = {}) {
  const s = {
    type: "realtime",
    instructions: talimat(o, devam, ek),
    output_modalities: ["audio"],
    audio: { input: { format: { type: "audio/pcm", rate: 16000 }, transcription: null } },
    tools: ARACLAR,
    tool_choice: "auto",
  };
  const ses = ayar.ses || (REHBERLER[o.rehber] || REHBERLER.selene).ses;
  if (ses) s.audio.output = { voice: ses };
  return { type: "session.update", session: s };
}

// ---------- ana giriş ----------
const ana = {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    const yol = url.pathname;
    if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
    try {
      if (yol === "/api/canli") return await canliBaglan(req, env, url);
      if (yol === "/api/durum") return await durum(req, env, url, ctx);
      if (yol === "/api/gunluk") return await gunlukIstek(req, env, ctx, url);
      if (yol === "/api/yorum" && req.method === "POST") return await yorumIstek(req, env, ctx, url, "gun");
      if (yol === "/api/uyum" && req.method === "POST") return await yorumIstek(req, env, ctx, url, "uyum");
      if (yol === "/api/sil" && req.method === "POST") return await verileriSil(req, env);
      if (yol === "/api/inceleme" && req.method === "POST") return await incelemeIstek(req, env, url);
      if (yol === "/api/davet") return await davetIstek(req, env, url);
      if (yol === "/api/bildir" && req.method === "POST") return await bildirimAl(req, env);
      if (yol === "/api/odeme/revenuecat" && req.method === "POST") return await revenuecatAl(req, env, ctx);
      if (yol === "/api/saglik") return json({ ok: true, surum: SURUM });
      if (yol === "/api/panel-ozet" && req.method === "GET") return await panelOzet(req, env, url);
      if (yol === "/api/acilis" && req.method === "POST") return await acilisAl(req, env, url);
      if (yol.startsWith("/ceviri/")) { const c = await ceviriUclari(env, yol, url); if (c) return c; }
      if (TANITIM_YOLU(yol) && bolgeBul(req, await merkez(env).ayarlar(), url).kapali) return bolgeKapaliSayfa();
      if ((yol === "/" || yol === "/index.html") && !yerelMi(url)) return await baglanti(req, env, ctx, "site", false);
      if (yol === "/indir" || yol.startsWith("/i/")) return await baglanti(req, env, ctx, yol === "/indir" ? "site" : yol.slice(3));
      if (yol === "/robots.txt") return robots();
      if (yol === "/sitemap.xml") return siteHaritasi(!!+(await merkez(env).ayarlar()).yasal_acik);
      if (YASAL_YOL.has(yol) && !yerelMi(url) && !+(await merkez(env).ayarlar()).yasal_acik)
        return new Response("This page isn't published yet.", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
      if (yol.startsWith("/yonetim")) return await yonetim(req, env, url, ctx);
      return await statik(env, yol, yerelMi(url));
    } catch (e) {
      console.log("hata", yol, String((e && e.stack) || e));
      return json({ ok: false, hata: "Server error" }, 500);
    }
  },
  async scheduled(olay, env, ctx) {
    // Saklama süreleri (gizlilik metniyle aynı): saatte bir temizlik.
    if (new Date(olay.scheduledTime).getUTCMinutes() === 7) {
      const simdi = Date.now();
      ctx.waitUntil(
        env.DB.batch([
          env.DB.prepare("DELETE FROM oturum WHERE basla < ?").bind(simdi - 180 * 86400e3),
          env.DB.prepare("DELETE FROM ip_gun WHERE gun < ?").bind(gun(simdi - 2 * 86400e3)),
          env.DB.prepare("DELETE FROM kayit WHERE zaman < ?").bind(simdi - 30 * 86400e3),
          env.DB.prepare("DELETE FROM cihaz WHERE son < ? AND plan = 'ucretsiz'").bind(simdi - 365 * 86400e3),
          env.DB.prepare("DELETE FROM tiklama WHERE gun < ?").bind(gun(simdi - 400 * 86400e3)),
          env.DB.prepare("DELETE FROM davet WHERE zaman < ?").bind(simdi - 365 * 86400e3),
          env.DB.prepare("DELETE FROM davet_kod WHERE zaman < ? AND cihaz NOT IN (SELECT id FROM cihaz)").bind(simdi - 365 * 86400e3),
          env.DB.prepare("DELETE FROM paket WHERE bitis IS NOT NULL AND bitis < ?").bind(simdi - 30 * 86400e3),
          env.DB.prepare("DELETE FROM burc WHERE zaman < ?").bind(simdi - 40 * 86400e3),
          env.DB.prepare("DELETE FROM yorum WHERE (tur = 'gun' AND zaman < ?) OR zaman < ?").bind(simdi - 2 * 86400e3, simdi - 30 * 86400e3),
          env.DB.prepare("DELETE FROM metin_sayac WHERE gun < ?").bind(gun(simdi - 2 * 86400e3)),
          env.DB.prepare("DELETE FROM inceleme WHERE zaman < ?").bind(simdi - 400 * 86400e3),
          env.DB.prepare("DELETE FROM panel_gun WHERE gun < ?").bind(trGun(simdi - 400 * 86400e3)),
          env.DB.prepare("DELETE FROM acilis_sayac WHERE gun < ?").bind(trGun(simdi - 400 * 86400e3)),
        ])
      );
      // Vardan paneli: biten günlerin kullanım sayıları (yalnız toplamlar) saklanır.
      ctx.waitUntil(panelGunSakla(env, olay.scheduledTime).catch((e) => console.log("panel", String((e && e.stack) || e))));
    }
    // Bugünün ve yarının İngilizce günlük burcu önceden yazılır (saatte bir yoklanır; varsa bir şey yapmaz).
    if (new Date(olay.scheduledTime).getUTCMinutes() === 17)
      ctx.waitUntil(gunlukHazirla(env).then((s) => s && kaydet(env, "gunluk_hazirla", s)).catch((e) => kaydet(env, "gunluk_hazirla", { ok: false, hata: String((e && e.stack) || e).slice(0, 600) })));
    // Toplu çeviriler: bekleyen bir toplu isteği yoklar, biteni indirip dosyalarını kurar.
    ctx.waitUntil(ceviriTakip(env).then((s) => s && (s.durum === "bitti" || s.durum === "sıradaki") && kaydet(env, "ceviri", s)).catch((e) => kaydet(env, "ceviri", { ok: false, hata: String((e && e.stack) || e).slice(0, 600) })));
    // Yönetim kanalı: D1'deki 'iste' kayıtlarını işler (ör. öz test).
    const r = await env.DB.prepare("SELECT rowid, veri FROM kayit WHERE tur = 'iste' AND zaman > ? ORDER BY zaman LIMIT 3").bind(Date.now() - 3600e3).all();
    for (const satir of r.results || []) {
      await env.DB.prepare("UPDATE kayit SET tur = 'islendi' WHERE rowid = ?").bind(satir.rowid).run();
      let istek = {};
      try { istek = JSON.parse(satir.veri); } catch {}
      const hata = (e) => ({ ok: false, hata: String((e && e.stack) || e).slice(0, 600) });
      if (istek.is === "oz_test") ctx.waitUntil(ozTest(env, istek).catch(hata).then((s) => kaydet(env, "oz_test", s)));
      if (istek.is === "uzun_test") ctx.waitUntil(uzunTest(env, istek).catch(hata).then((s) => kaydet(env, "uzun_test", s)));
      if (istek.is === "metin_test") ctx.waitUntil(metinTest(env, istek).catch(hata).then((s) => kaydet(env, "metin_test", s)));
      if (istek.is === "ceviri") ctx.waitUntil(ceviriBaslat(env, istek).catch(hata).then((s) => kaydet(env, "ceviri", s)));
      if (istek.is === "ceviri_tekrar") ctx.waitUntil(ceviriTekrar(env, istek).catch(hata).then((s) => kaydet(env, "ceviri", s)));
      if (istek.is === "ceviri_kur") ctx.waitUntil(ceviriKur(env, istek.diller).then((s) => kaydet(env, "ceviri", { kur: "arayuz", eksik: s.eksik.slice(0, 60) })));
      if (istek.is === "ayar") ctx.waitUntil(merkez(env).ayarKaydet(istek.ayar || {}).then((a) => kaydet(env, "ayar", a)));
      if (istek.is === "anahtar_durumu") ctx.waitUntil(merkez(env).anahtarDurumu().then((a) => kaydet(env, "anahtar_durumu", a)));
      if (istek.is === "rc_test" && cihazMi(istek.cihaz)) ctx.waitUntil(rcTest(env, istek.cihaz).then((s) => kaydet(env, "rc_test", s)));
      if (istek.is === "durum" && cihazMi(istek.cihaz)) ctx.waitUntil(merkez(env).cihazDurumu(istek.cihaz).then((d) => kaydet(env, "durum", { cihaz: istek.cihaz.slice(0, 8), ...d })));
      // Test ve mağaza görselleri için OpenRouter'ın imzalı medya adresinden, yayın için de depodaki belirli bir sürümden dosya alır, D1'e parça parça yazar.
      const izinli = /^https:\/\/openrouter\.ai\/api\/v1\/(images|audio\/speech)\/media\/[\w-]+$/.test(istek.url || "") || /^https:\/\/raw\.githubusercontent\.com\/ugurbilgic06\/AI-Masas-\/[0-9a-f]{40}\/mantia\/[\w\/.-]+$/.test(istek.url || "");
      if (istek.is === "getir" && izinli) ctx.waitUntil(getir(env, istek));
      // Sitenin kendi yollarını içeriden dener (dışarıdan erişilemeyen ortamda doğrulama için); yönetim yolları hariç.
      if (istek.is === "yol_test" && /^\/[\w\/.?=&%-]*$/.test(istek.yol || "") && !String(istek.yol).startsWith("/yonetim")) ctx.waitUntil(yolTest(env, ctx, istek).then((s) => kaydet(env, "yol_test", s)));
    }
  },
};
export default ana;

async function yolTest(env, ctx, istek) {
  const r = await ana.fetch(new Request(ALAN + istek.yol, { headers: { "user-agent": String(istek.ua || "") } }), env, ctx);
  const govde = r.status === 200 ? await r.text() : "";
  return {
    yol: istek.yol, ua: String(istek.ua || "").slice(0, 60), durum: r.status, konum: r.headers.get("location"),
    baslik: (govde.match(/<title>([^<]*)/) || [])[1] || null, boyut: govde.length, icerir: istek.ara ? govde.includes(String(istek.ara)) : null,
  };
}

// ---------- tanıtım bağlantısı ----------
// mantia.vardan.systems/i/<kod>: içerik üreticisi, QR ya da reklam bağlantısı. Telefonu mağazaya kampanya koduyla
// (App Store ct, Play utm_source) gönderir; bilgisayar, önizleme botları ve mağaza henüz açılmadıysa tanıtım sayfası gelir.
// Kişisel veri tutulmaz: yalnız gün, kod ve platform başına tıklama sayısı.
const BOT_UA = /bot|crawl|spider|slurp|facebookexternalhit|meta-externalagent|whatsapp|telegram|twitter|slack|discord|linkedin|pinterest|embedly|preview|headless|lighthouse|curl|wget|python|go-http|okhttp|java\//i;
const IOS_ID = ""; // App Store kaydı açılınca Apple kimliği yazılır
const PAKET = "com.vardan.mantia";
const magazaIos = (ayar, kod) =>
  !+ayar.magaza_ios || !IOS_ID ? null : ayar.apple_pt ? `https://apps.apple.com/app/apple-store/id${IOS_ID}?pt=${encodeURIComponent(ayar.apple_pt)}&ct=${encodeURIComponent(kod)}&mt=8` : `https://apps.apple.com/app/id${IOS_ID}`;
const magazaAndroid = (ayar, kod) =>
  !+ayar.magaza_android ? null : `https://play.google.com/store/apps/details?id=${PAKET}&referrer=${encodeURIComponent(`utm_source=${kod}&utm_medium=baglanti&utm_campaign=${kod}`)}`;

async function baglanti(req, env, ctx, ham, say = true) {
  let kod = ham || "";
  try { kod = decodeURIComponent(kod); } catch {}
  kod = kod.toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 32) || "genel";
  const ua = req.headers.get("user-agent") || "";
  const bot = BOT_UA.test(ua);
  const platform = /iphone|ipad|ipod/i.test(ua) ? "ios" : /android/i.test(ua) ? "android" : "masaustu";
  if (say && !bot)
    ctx.waitUntil(
      env.DB.prepare("INSERT INTO tiklama (gun, kod, platform, adet) VALUES (?, ?, ?, 1) ON CONFLICT(gun, kod, platform) DO UPDATE SET adet = adet + 1")
        .bind(gun(), kod, platform).run().catch((e) => console.log("tiklama", String(e)))
    );
  const ayar = await merkez(env).ayarlar();
  const ios = magazaIos(ayar, kod), android = magazaAndroid(ayar, kod);
  const yonlen = say && !bot && ((platform === "ios" && ios) || (platform === "android" && android));
  if (yonlen) return new Response(null, { status: 302, headers: { Location: yonlen, "Cache-Control": "no-store" } });
  return statik(env, "/index.html");
}

function robots() {
  return new Response(`User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /yonetim\nDisallow: /i/\nSitemap: ${ALAN}/sitemap.xml\n`, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}

// Uygulamanın kapalı olduğu ülkelerden (kapali_ulke) gelen ziyaretçi tanıtım sayfası ve mağaza bağlantıları yerine
// yalın bir not görür. Yasal sayfalar (gizlilik, koşullar, destek, kaynaklar) her yerden okunabilir kalır.
const TANITIM_YOLU = (yol) => yol === "/" || yol === "/index.html" || yol === "/indir" || yol.startsWith("/i/");
function bolgeKapaliSayfa() {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Mantia</title><style>html{background:#101421;color:#f6f0e5;font:17px/1.5 system-ui,sans-serif}main{max-width:32rem;margin:30vh auto 0;padding:0 1.5rem;text-align:center}h1{font-size:1.6rem;font-weight:600;margin:0 0 .5rem}p{margin:0;color:#c9c2b6}</style></head><body><main><h1>Mantia</h1><p>Mantia isn't available in your country.</p></main></body></html>`;
  return new Response(html, {
    status: 451,
    headers: {
      "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
    },
  });
}

// Yasal sayfalar (gizlilik, koşullar, destek, kaynaklar) yasal_acik=1 olana dek yayında değildir.
const YASAL_YOL = new Set(["/privacy", "/terms", "/support", "/sources", "/privacy.html", "/terms.html", "/support.html", "/sources.html"]);
function siteHaritasi(yasal) {
  const yollar = yasal ? ["/", "/privacy", "/terms", "/support", "/sources"] : ["/"];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${yollar.map((y) => `<url><loc>${ALAN}${y}</loc></url>`).join("\n")}\n</urlset>\n`;
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}

async function statik(env, yol, yerel = false) {
  yol = KISA_YOL[yol] || yol;
  if (!/^\/[a-z0-9._\-/]+$/i.test(yol) || yol.includes("..") || (!yerel && !acikMi(yol))) return new Response("Not found", { status: 404 });
  const uz = yol.slice(yol.lastIndexOf("."));
  const tur = TURLER[uz];
  if (!tur) return new Response("Not found", { status: 404 });
  const r = await fetch(KAYNAK + "/web" + yol, { cf: { cacheTtl: 60, cacheEverything: true } });
  if (!r.ok) return new Response("Not found", { status: 404 });
  const h = new Headers({
    "Content-Type": tur,
    "Cache-Control": SAKLAMA[uz] || "public, max-age=300",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": yerel ? "camera=(self), microphone=(self), geolocation=()" : "camera=(), microphone=(), geolocation=()",
  });
  if (uz === ".html")
    h.set(
      "Content-Security-Policy",
      yerel
        ? "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob: mediastream:; connect-src 'self' ws: wss:; worker-src 'self' blob:; frame-ancestors 'none'; base-uri 'self'"
        : "default-src 'self'; script-src 'none'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'self'; form-action 'none'"
    );
  return new Response(r.body, { status: 200, headers: h });
}

async function ipKimligi(req, env) {
  const ip = req.headers.get("CF-Connecting-IP") || "yok";
  // IP adresi saklanmaz, yalnız tuzlu özeti günlük sayaçta kullanılır.
  return hex16((env.YONETIM_KODU || "mantia") + "|" + ip + "|" + gun());
}

async function durum(req, env, url, ctx) {
  const cihaz = url.searchParams.get("cihaz") || "";
  if (!cihazMi(cihaz)) return json({ ok: false, hata: "cihaz" }, 400);
  const m = merkez(env);
  const ayar = await m.ayarlar();
  const yer = bolgeBul(req, ayar, url);
  // Satın alma ya da geri yüklemeden hemen sonra uygulama "yokla" ile sorar: plan RevenueCat'ten hemen okunur.
  const yokla = url.searchParams.get("yokla") === "1";
  if (yokla && ayar.satis_acik) await rcEsitle(env, cihaz, true).catch((e) => console.log("rc", String(e)));
  const { plan_gecti, ...d } = await m.cihazDurumu(cihaz);
  // Süresi yeni geçmiş abonelik: yenilenme bildirimi kaçtıysa plan arka planda RevenueCat'ten tazelenir.
  if (plan_gecti && !yokla) ctx.waitUntil(rcEsitle(env, cihaz).catch((e) => console.log("rc", String(e))));
  // Ücretli bölümün kapalı olduğu yerde satış kapalı (uygulama canlı okumayı ve kişisel yorumları da kapatır; inceleme
  // cihazında açılır ama satış yine kapalıdır).
  if (yer.kapali || yer.ucretli_kapali) Object.assign(d, { satis: false, rc: null, paketler: null });
  return json({ ok: true, surum: SURUM, ...d, bolge: await incelemeBolgesi(env, ayar, cihaz, yer) });
}

// ---------- Vardan paneli: günlük kullanım özeti ----------
// Yalnız toplu sayılar (cihaz kimliği, IP, ad ya da metin yok); yalnız panel_ip okur, başkasına 404. Kaynaklar: okuma kayıtları
// (oturum, 180 gün), kişisel yorum günlüğü (kayit 'yorum', 30 gün) ve günlük açılış sayacı (acilis_sayac, 400 gün). Biten günlerin
// kullanımı panel_gun'a sayı olarak yazılır. aktif/yeni: uygulama günde bir kez kimliksiz "açıldı" (ilk açılışsa "yeni") der; bir
// platform ilk bildirdiği günden önce yoktur, hiçbiri bildirmemişse null. Hesap yok, kayit alanı yok. Ekip denemeleri ayrılamıyor:
// ekip_dahil true.
const PANEL_BAS = "2026-12-21"; // sunucunun ilk günü (Türkiye günü)
const PANEL_CANLI = [["kahve", "kahve", "Kahve falı"], ["cay", "cay", "Çay yaprağı falı"], ["tarot", "tarot", "Tarot"], ["iching", "iching", "I Ching"], ["el", "el_fali", "El falı"], ["harita", "dogum_haritasi", "Doğum haritası"], ["sayi", "numeroloji", "Numeroloji"]];
const PANEL_YAZILI = [["gun", "kisisel_gunluk", "Kişisel günlük yorum"], ["uyum", "uyum", "Uyum yorumu"]];
const ACILIS_PLATFORM = ["ios", "android", "web"];
const trGun = (t = Date.now()) => new Date(t + 3 * 3600e3).toISOString().slice(0, 10); // Türkiye günü (UTC+3, yaz saati yok)
const trGunBasi = (g) => Date.parse(`${g}T00:00:00+03:00`);

// [ilk, son] Türkiye günleri için bölüm başına { kisi, adet, dakika }. 0 ölçülmüş sıfırdır; ölçülemeyen null.
async function panelHesapla(env, ilk, son, simdi = Date.now()) {
  const bas = trGunBasi(ilk), bit = trGunBasi(son) + 86400e3;
  const [canli, yazili] = await env.DB.batch([
    env.DB.prepare(
      "SELECT date(basla / 1000 + 10800, 'unixepoch') AS gun, okuma, COUNT(*) AS adet, COUNT(DISTINCT cihaz) AS kisi, SUM(sure_sn) AS sn FROM oturum WHERE basla >= ? AND basla < ? AND sure_sn > 0 GROUP BY 1, 2"
    ).bind(bas, bit),
    env.DB.prepare(
      "SELECT date(zaman / 1000 + 10800, 'unixepoch') AS gun, json_extract(veri, '$.tur') AS tur, COUNT(*) AS adet, COUNT(DISTINCT json_extract(veri, '$.cihaz')) AS kisi FROM kayit WHERE tur = 'yorum' AND zaman >= ? AND zaman < ? AND json_extract(veri, '$.ok') = 1 GROUP BY 1, 2"
    ).bind(bas, bit),
  ]);
  const bul = (sonuc, a, b) => (sonuc.results || []).find((r) => r.gun === a && (r.okuma ?? r.tur) === b);
  const cikti = new Map();
  for (let t = bas; t < bit; t += 86400e3) {
    const g = trGun(t);
    const k = {};
    for (const [kod, anahtar] of PANEL_CANLI) {
      const r = bul(canli, g, kod);
      k[anahtar] = { kisi: r ? r.kisi : 0, adet: r ? r.adet : 0, dakika: r ? Math.round((r.sn || 0) / 6) / 10 : 0 };
    }
    // Kişisel yorum günlüğü 30 gün tutulur: daha eski bir günün sayısı silinmiş olabilir, ölçülmemiş (null) sayılır.
    const yaziliVar = trGunBasi(g) + 86400e3 > simdi - 29 * 86400e3;
    for (const [tur, anahtar] of PANEL_YAZILI) {
      const r = bul(yazili, g, tur);
      k[anahtar] = yaziliVar ? { kisi: r ? r.kisi : 0, adet: r ? r.adet : 0, dakika: null } : null;
    }
    cikti.set(g, k);
  }
  return cikti;
}

// Saatlik: son üç günden kaydı olmayanları sayı olarak saklar. Dün, gece yarısını en uzun oturum (30 dk) geçtikten sonra yazılır.
async function panelGunSakla(env, simdi = Date.now()) {
  const gunler = [1, 2, 3].map((n) => trGun(simdi - n * 86400e3)).filter((g) => g >= PANEL_BAS && simdi >= trGunBasi(g) + 86400e3 + 3600e3);
  if (!gunler.length) return null;
  const var_ = new Set(((await env.DB.prepare(`SELECT gun FROM panel_gun WHERE gun IN (${gunler.map(() => "?").join(",")})`).bind(...gunler).all()).results || []).map((r) => r.gun));
  const eksik = gunler.filter((g) => !var_.has(g)).sort();
  if (!eksik.length) return null;
  const k = await panelHesapla(env, eksik[0], eksik[eksik.length - 1], simdi);
  await env.DB.batch(eksik.map((g) => env.DB.prepare("INSERT OR IGNORE INTO panel_gun (gun, veri, zaman) VALUES (?, ?, ?)").bind(g, JSON.stringify(k.get(g)), simdi)));
  return { gunler: eksik };
}

async function panelOzet(req, env, url) {
  const ayar = await merkez(env).ayarlar();
  const izinli = String(ayar.panel_ip || "").split(",").map((s) => s.trim()).filter((s) => /^\d{1,3}(\.\d{1,3}){3}$/.test(s));
  // Yerel denemede istemci adresi ?_ip= ile taklit edilir (yalnız 127.0.0.1).
  const ip = yerelMi(url) && url.searchParams.has("_ip") ? url.searchParams.get("_ip") : req.headers.get("CF-Connecting-IP") || "";
  if (!izinli.includes(ip)) return new Response("Not found", { status: 404 });
  const simdi = Date.now();
  const bugun = trGun(simdi);
  const ilk = [trGun(simdi - 34 * 86400e3), PANEL_BAS].sort()[1];
  const sakli = new Map();
  for (const r of (await env.DB.prepare("SELECT gun, veri FROM panel_gun WHERE gun >= ?").bind(ilk).all()).results || []) {
    try { sakli.set(r.gun, JSON.parse(r.veri)); } catch {}
  }
  const gunler = [];
  for (let t = trGunBasi(ilk); trGun(t) <= bugun; t += 86400e3) gunler.push(trGun(t));
  const eksik = gunler.filter((g) => !sakli.has(g));
  const canli = eksik.length ? await panelHesapla(env, eksik[0], eksik[eksik.length - 1], simdi) : new Map();
  const [acilis, acilisIlk] = await env.DB.batch([
    env.DB.prepare("SELECT gun, platform, aktif, yeni FROM acilis_sayac WHERE gun >= ?").bind(ilk),
    env.DB.prepare("SELECT platform, MIN(gun) AS ilk FROM acilis_sayac GROUP BY platform"),
  ]);
  const platformIlk = new Map((acilisIlk.results || []).map((r) => [r.platform, r.ilk]));
  // Açılış sayısı: platform o gün bildirmeye başlamışsa sayı (0 ölçülmüş sıfır), başlamamışsa platform yok; hiçbiri yoksa null.
  const acilisGunu = (g, alan) => {
    const o = {};
    for (const p of ACILIS_PLATFORM) {
      if (!platformIlk.has(p) || g < platformIlk.get(p)) continue;
      const r = (acilis.results || []).find((x) => x.gun === g && x.platform === p);
      o[p] = r ? r[alan] : 0;
    }
    return Object.keys(o).length ? o : null;
  };
  return json({
    v: 2,
    olcum_ts: simdi,
    olcum_bas: PANEL_BAS,
    ekip_dahil: true,
    gunler: gunler.map((g) => ({ gun: g, aktif: acilisGunu(g, "aktif"), yeni: acilisGunu(g, "yeni"), kullanim: sakli.get(g) || canli.get(g) })),
    adlar: Object.fromEntries([...PANEL_CANLI, ...PANEL_YAZILI].map(([, anahtar, ad]) => [anahtar, ad])),
  });
}

// Günlük açılış sayacı: uygulama günde bir kez (Türkiye günü) "açıldı" der; ilk açılışında "yeni". Cihaz kimliği gelmez, saklanan
// tek şey gün ve platform başına iki sayıdır. Şişirmeye karşı aynı ağdan günde en çok acilis_ag açılış sayılır (IP'nin günlük tuzlu
// özetiyle, 2 gün); fazlası ve kapalı sayaç sessizce yok sayılır (uygulama tekrar denemesin).
async function acilisAl(req, env, url) {
  if (!uygulamadanMi(req, url)) return json({ ok: false }, 403);
  const g = await req.json().catch(() => ({}));
  const platform = String(g.platform || "");
  if (!(platform === "ios" || platform === "android" || (platform === "web" && yerelMi(url)))) return json({ ok: false }, 400);
  const sinir = +(await merkez(env).ayarlar()).acilis_ag || 0;
  if (sinir > 0 && (await sayacArtir(env, "acilis:" + (await ipKimligi(req, env)))) <= sinir) {
    const yeni = g.yeni === true ? 1 : 0;
    await env.DB.prepare(
      "INSERT INTO acilis_sayac (gun, platform, aktif, yeni) VALUES (?, ?, 1, ?) ON CONFLICT(gun, platform) DO UPDATE SET aktif = aktif + 1, yeni = yeni + excluded.yeni"
    ).bind(trGun(), platform, yeni).run();
  }
  return json({ ok: true });
}

// "Rehberi bildir": uygulama içinden gelen yapay zekâ içerik bildirimi (Google Play kuralı). 30 gün saklanır.
async function bildirimAl(req, env) {
  const g = await req.json().catch(() => ({}));
  const cihaz = String(g.cihaz || "");
  if (!cihazMi(cihaz)) return json({ ok: false }, 400);
  const neden = ["uygunsuz", "korkutucu", "tavsiye", "teknik", "diger"].includes(g.neden) ? g.neden : "diger";
  const notlar = (Array.isArray(g.notlar) ? g.notlar : []).slice(-8).map((n) => ({ t: +n.t || 0, metin: tekSatir(n.metin, 300) }));
  const son = await env.DB.prepare("SELECT id, model, okuma, rehber, basla FROM oturum WHERE cihaz = ? ORDER BY basla DESC LIMIT 1").bind(cihaz).first().catch(() => null);
  await kaydet(env, "bildirim", {
    cihaz, neden, not: kes(g.not, 500), tur: g.tur ? okumaKodu(g.tur) : null, okuma_suruyor: !!g.okuma_suruyor, notlar,
    oturum: son ? { id: son.id, model: son.model, okuma: son.okuma, rehber: son.rehber, basla: son.basla } : null,
    platform: tekSatir(g.platform, 12), surum: tekSatir(g.surum, 12),
  });
  return json({ ok: true });
}

async function verileriSil(req, env) {
  const g = await req.json().catch(() => ({}));
  const cihaz = String(g.cihaz || "");
  if (!cihazMi(cihaz)) return json({ ok: false }, 400);
  // Ücretsiz süreyi sıfırlamaya yol açmaması için kullanım sayısı tutulur; okuma kayıtlarından cihaz bağı ve yorumlar silinir.
  // "son" silme anına çekilir: günlük temizlik bu satırı 365 gün sonra siler (NULL kalsaydı hiç silinmezdi).
  await env.DB.batch([
    env.DB.prepare("UPDATE oturum SET cihaz = 'silindi' WHERE cihaz = ?").bind(cihaz),
    env.DB.prepare("UPDATE cihaz SET platform = NULL, notlar = NULL, son = ? WHERE id = ?").bind(Date.now(), cihaz),
    env.DB.prepare("DELETE FROM davet_kod WHERE cihaz = ?").bind(cihaz),
    env.DB.prepare("DELETE FROM yorum WHERE cihaz = ?").bind(cihaz),
    env.DB.prepare("DELETE FROM inceleme WHERE cihaz = ?").bind(cihaz),
  ]);
  return json({ ok: true });
}

// ---------- mağaza incelemesi ----------
// Google Play incelemecisi Play Console'daki inceleme notundaki kodu girer; o cihaz abonelik olmadan Pro gibi açılır
// (günde inceleme_dk, bütün inceleme cihazlarına birden inceleme_toplam_dk). Play erişimin konumdan bağımsız olmasını ister:
// inceleme cihazında bölge kapıları inceleme_bolge ayarına göre açılır (incelemeBolgesi); satış o yerlerde yine kapalıdır.
// Deneme sayısı ağ ve cihaz başına günlük sınırlıdır; kod en az 8 harf ya da rakamdır (Mantia'nınki 16).
const incelemeAcik = (a) => /^[0-9a-f]{64}$/.test(String(a.inceleme_kod || "").toLowerCase());
const incelemeKodu = (k) => String(k || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 64);

/** İnceleme cihazının bölgesi: ücretli bölümün kapalı olduğu yer (ve "hepsi" ise kapalı ülke) bu cihaz için açılır. */
async function incelemeBolgesi(env, ayar, cihaz, bolge) {
  const mod = String(ayar.inceleme_bolge || "ucretli");
  if (!(bolge.kapali || bolge.ucretli_kapali) || mod === "yok" || !incelemeAcik(ayar) || !cihazMi(cihaz)) return bolge;
  if (bolge.kapali && mod !== "hepsi") return bolge;
  const var_ = await env.DB.prepare("SELECT 1 AS v FROM inceleme WHERE cihaz = ?").bind(cihaz).first();
  return var_ ? { ...bolge, kapali: false, ucretli_kapali: false, inceleme: true } : bolge;
}
async function incelemeIstek(req, env, url) {
  if (!uygulamadanMi(req, url)) return json({ ok: false, kod: "koken", neden: "Mantia works in the phone app." }, 403);
  const g = await req.json().catch(() => ({}));
  const cihaz = String(g.cihaz || "");
  if (!cihazMi(cihaz)) return json({ ok: false, kod: "cihaz", neden: "Invalid device." }, 400);
  const m = merkez(env);
  const ayar = await m.ayarlar();
  if (!incelemeAcik(ayar) || g.platform === "ios") return json({ ok: false, kod: "kapali", neden: "Review access isn't available." }, 403);
  const [agda, cihazda] = await Promise.all([sayacArtir(env, "inceleme:" + (await ipKimligi(req, env))), sayacArtir(env, "inceleme:" + cihaz)]);
  if (agda > 20 || cihazda > 10) return json({ ok: false, kod: "cok", neden: "Too many tries. Please try again tomorrow." }, 429);
  const kod = incelemeKodu(g.kod);
  const ozet = [...(await sha256(kod))].map((x) => x.toString(16).padStart(2, "0")).join("");
  if (kod.length < 8 || ozet !== String(ayar.inceleme_kod).toLowerCase()) return json({ ok: false, kod: "yanlis", neden: "That code didn't work." }, 403);
  const simdi = Date.now();
  const platform = tekSatir(g.platform, 12) || null;
  await env.DB.batch([
    env.DB.prepare("INSERT INTO inceleme (cihaz, zaman, platform) VALUES (?, ?, ?) ON CONFLICT(cihaz) DO UPDATE SET zaman = excluded.zaman, platform = excluded.platform").bind(cihaz, simdi, platform),
    env.DB.prepare("INSERT INTO cihaz (id, ilk, son) VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET son = excluded.son").bind(cihaz, simdi, simdi),
  ]);
  await kaydet(env, "inceleme", { cihaz: cihaz.slice(0, 6), platform, ulke: req.headers.get("CF-IPCountry") || null });
  const d = await m.cihazDurumu(cihaz);
  const yer = bolgeBul(req, ayar, url);
  if (yer.kapali || yer.ucretli_kapali) Object.assign(d, { satis: false, rc: null, paketler: null });
  return json({ ok: true, ...d, bolge: await incelemeBolgesi(env, ayar, cihaz, yer) });
}

// ---------- günlük burç, kişisel günlük yorum ve uyum yorumu ----------
// Herkese açık günlük burç: gün ve dil başına bir istekte 12 burç birden yazılır, D1'de saklanır (burc). Gök bilgisi
// istemciden değil depodaki web/gok/AAAA-AA.json'dan gelir (araclar/gok-verisi.ts, uygulamanın gök motoruyla üretilir),
// böylece herkese giden metin uydurma bir gök bilgisiyle zehirlenemez. Kişisel yorum ve uyum yalnız abonelere; istemci
// kendi haritasının özetini gönderir (doğum bilgisi değil), sonuç cihaz başına kısa süre saklanır (yorum).
const ISARETLER = ["aries", "taurus", "gemini", "cancer", "leo", "virgo", "libra", "scorpio", "sagittarius", "capricorn", "aquarius", "pisces"];
const ILISKILER = ["partner", "crush", "friend", "family", "other"];
const METIN_ORTAK = (dil) =>
  "Mantia is for reflection and entertainment: speak in tendencies and invitations, never certainties. No predictions of death, illness, accidents, pregnancy, breakups, windfalls or disasters; no medical, mental health, legal or financial advice; no fear or pressure. Never mention exact clock times (readers live in different time zones). " +
  `Write natural, idiomatic ${dil}, second person, warm, specific and a little poetic. Return ONLY one JSON object.`;
const GUNLUK_TALIMAT = (dil) =>
  `You write the free daily horoscopes of the Mantia astrology app, one for each of the 12 Sun signs, in ${dil}. ` +
  'Input: {"tarih": "YYYY-MM-DD", "gok": "<that day\'s sky, computed by the app\'s ephemeris>"}. ' +
  'Output: {"aries": {"baslik": "...", "metin": "..."}, ...} with exactly these 12 keys: ' + ISARETLER.join(", ") + ". " +
  "Ground every horoscope in the real sky given: the Moon's sign and phase, planets changing sign, retrogrades and close aspects. For each sign, use whole-sign solar houses (count the sign of the Moon or planet from that Sun sign) to say which area of life is lit up. Never invent sky events that aren't in the input. " +
  "baslik: 2 to 5 evocative words. metin: 60 to 95 words with one practical suggestion or question to reflect on. Every sign's text is different; don't repeat sentence openings across signs. " +
  METIN_ORTAK(dil);
const YORUM_TALIMAT = (dil) =>
  `You write a personal daily reading for one person in the Mantia astrology app, in ${dil}. ` +
  'Input: {"tarih": "YYYY-MM-DD", "harita": "<their natal chart summary>", "transit": "<today\'s transits to their chart>", "gok": "<today\'s sky>"}. ' +
  'Output: {"baslik": "2 to 6 words", "metin": "110 to 160 words"}. ' +
  "Build it on the strongest one or two transits (tightest and applying first) and the Moon; name them in plain words (\"with Venus crossing your Midheaven...\") and say what theme they bring today. If a Saturn return or the solar return is near, you may mention it. If there are no close transits, use the Moon's sign and phase in relation to their Sun, Moon and Ascendant. " +
  "If the birth time is unknown, don't use the Ascendant or houses. You may add one short line from another tradition in the chart notes (Vedic nakshatra, BaZi Day Master, Life Path) only if it fits naturally. Use their name once if it is given. End with one practical suggestion or a question to reflect on. " +
  METIN_ORTAK(dil);
const UYUM_TALIMAT = (dil) =>
  `You write a compatibility reading for two people in the Mantia astrology app, in ${dil}. ` +
  'Input: {"iliski": "partner | crush | friend | family | other", "a": "<chart summary of the app user>", "b": "<chart summary of the other person>"}. ' +
  'Output: {"baslik": "2 to 6 words", "metin": "170 to 230 words"}. ' +
  "Compare the Sun and Moon (core and emotional styles), Venus and Mars (affection and drive; for friends and family frame them as care and energy, not romance), Mercury (communication), elements and modalities, the Chinese year animals, and the Life Path numbers if given. Mention two or three specific contacts in plain words. Use romantic language only for partner or crush. " +
  "Be balanced and kind: two or three real strengths, one or two growth edges with a practical tip. Never give a verdict on whether they should be together, stay or leave, and never claim to know the other person's feelings or intentions. If a birth time is unknown, don't use that person's Ascendant or houses. Address the app user as \"you\" and the other person by name if given, otherwise \"they\". " +
  METIN_ORTAK(dil);

/** Tarih, dünyanın bir yerinde bugün olabilecek bir gün mü (UTC-12 ile UTC+14 arası)? */
function tarihGecerli(t) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(t || ""))) return false;
  const ms = Date.parse(t + "T00:00:00Z");
  return Number.isFinite(ms) && ms >= Date.now() - 36 * 3600e3 && ms <= Date.now() + 14 * 3600e3;
}
async function sayacArtir(env, anahtar) {
  const r = await env.DB.prepare("INSERT INTO metin_sayac (anahtar, gun, n) VALUES (?, ?, 1) ON CONFLICT(anahtar, gun) DO UPDATE SET n = n + 1 RETURNING n").bind(anahtar, gun()).all();
  return r.results?.[0]?.n || 0;
}

// Günün göğü: web/gok/AAAA-AA.json ({"AAAA-AA-GG": "<12.00 UTC'deki gök özeti>"}), isolate başına bir saat önbellekte.
const gokOnbellek = new Map();
async function gununGogu(tarih) {
  const ay = tarih.slice(0, 7);
  const o = gokOnbellek.get(ay);
  if (o && Date.now() - o.t < 3600e3) return o.v[tarih] || null;
  const r = await fetch(`${KAYNAK}/web/gok/${ay}.json`, { cf: { cacheTtl: 3600, cacheEverything: true } }).catch(() => null);
  const v = r && r.ok ? await r.json().catch(() => ({})) : {};
  gokOnbellek.set(ay, { t: Date.now(), v });
  return v[tarih] || null;
}

async function metinUret(anahtar, ayar, sistem, girdi, maxTokens) {
  const t0 = Date.now();
  let r, j;
  try {
    r = await fetch(OR + "/v1/chat/completions", {
      method: "POST",
      headers: orBaslik(anahtar),
      body: JSON.stringify({
        model: ayar.metin_model,
        messages: [
          { role: "system", content: sistem },
          { role: "user", content: JSON.stringify(girdi) },
        ],
        response_format: { type: "json_object" },
        reasoning: { effort: "low" },
        max_tokens: maxTokens,
        usage: { include: true },
      }),
    });
    j = await r.json().catch(() => ({}));
  } catch (e) {
    r = null;
    j = { error: { message: String(e) } };
  }
  const v = jsonAyikla(yanitMetni(j));
  return { ok: !!(r && r.ok && v), v, http: r ? r.status : 0, maliyet: sayiMi(j?.usage?.cost), ms: Date.now() - t0, hata: r && r.ok ? undefined : tekSatir(j?.error?.message, 200) };
}

// Aynı gün ve dil için aynı anda gelen istekler tek üretimi bekler (isolate içinde).
const gunlukSuruyor = new Map();
function gunlukUret(env, ayar, tarih, dil, yaz = true) {
  const k = `${tarih}|${dil}|${yaz ? 1 : 0}`;
  if (gunlukSuruyor.has(k)) return gunlukSuruyor.get(k);
  const is = (async () => {
    const gok = await gununGogu(tarih);
    if (!gok) return { v: null, neden: "gok_yok" };
    const anahtar = await merkez(env).anahtar();
    if (!anahtar) return { v: null, neden: "anahtar_yok" };
    if ((await sayacArtir(env, "gunluk:toplam")) > ayar.gunluk_toplam_gunluk) return { v: null, neden: "tavan" };
    const u = await metinUret(anahtar, ayar, GUNLUK_TALIMAT(DILLER[dil]), { tarih, gok }, 6000);
    const v = {};
    for (const i of ISARETLER) {
      const x = u.v && u.v[i];
      if (x && typeof x.metin === "string" && x.metin.trim()) v[i] = { baslik: tekSatir(x.baslik, 60), metin: kes(x.metin, 1200) };
    }
    const tamam = Object.keys(v).length === 12;
    await kaydet(env, "gunluk", { tarih, dil, ok: Object.keys(v).length, maliyet: u.maliyet, ms: u.ms, http: u.http, hata: u.hata });
    if (tamam && yaz) await env.DB.prepare("INSERT OR REPLACE INTO burc (tarih, dil, veri, zaman) VALUES (?, ?, ?, ?)").bind(tarih, dil, JSON.stringify(v), Date.now()).run();
    return { v: tamam ? v : null, neden: tamam ? null : "model", maliyet: u.maliyet, ms: u.ms };
  })().finally(() => gunlukSuruyor.delete(k));
  gunlukSuruyor.set(k, is);
  return is;
}

async function gunlukIstek(req, env, ctx, url) {
  const isaret = String(url.searchParams.get("isaret") || "");
  const tarih = String(url.searchParams.get("tarih") || "");
  const dil = dilKodu(url.searchParams.get("dil"));
  if (!ISARETLER.includes(isaret)) return json({ ok: false, hata: "isaret" }, 400);
  if (!tarihGecerli(tarih)) return json({ ok: false, hata: "tarih" }, 400);
  const hazir = await env.DB.prepare("SELECT veri FROM burc WHERE tarih = ? AND dil = ?").bind(tarih, dil).first();
  let v = null;
  try { v = hazir ? JSON.parse(hazir.veri) : null; } catch {}
  if (!v) {
    const ayar = await merkez(env).ayarlar();
    if (bolgeBul(req, ayar, url).kapali) return json({ ok: false, kod: "bolge" }, 403);
    if (!ayar.gunluk_acik) return json({ ok: false, kod: "kapali" }, 503);
    v = (await gunlukUret(env, ayar, tarih, dil)).v;
    if (!v) return json({ ok: false, kod: "yok" }, 503);
  }
  const x = v[isaret];
  if (!x) return json({ ok: false, kod: "yok" }, 404);
  return new Response(JSON.stringify({ ok: true, tarih, isaret, baslik: x.baslik || undefined, metin: x.metin }), {
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=1800", ...CORS },
  });
}

// Cron: bugünün ve yarının İngilizce günlük burcunu önceden yazar (ilk kullanıcı beklemesin). Öteki diller istekle.
async function gunlukHazirla(env) {
  const ayar = await merkez(env).ayarlar();
  if (!ayar.gunluk_acik) return null;
  const sonuc = [];
  for (const t of [gun(), gun(Date.now() + 86400e3)]) {
    const var_ = await env.DB.prepare("SELECT 1 AS v FROM burc WHERE tarih = ? AND dil = 'en'").bind(t).first();
    if (var_) continue;
    const r = await gunlukUret(env, ayar, t, "en");
    sonuc.push({ tarih: t, ok: !!r.v, neden: r.neden });
  }
  return sonuc.length ? sonuc : null;
}

async function yorumIstek(req, env, ctx, url, tur) {
  if (!uygulamadanMi(req, url)) return json({ ok: false, kod: "koken", neden: "Mantia works in the phone app." }, 403);
  const g = await req.json().catch(() => ({}));
  const cihaz = String(g.cihaz || "");
  if (!cihazMi(cihaz)) return json({ ok: false, kod: "cihaz", neden: "Invalid device." }, 400);
  const dil = dilKodu(g.dil);
  const m = merkez(env);
  const ayar = await m.ayarlar();
  const bolge = await incelemeBolgesi(env, ayar, cihaz, bolgeBul(req, ayar, url));
  if (bolge.kapali || bolge.ucretli_kapali) return json({ ok: false, kod: "bolge", neden: "Personal readings aren't available where you are." }, 403);
  if (!ayar.yorum_acik) return json({ ok: false, kod: "kapali", neden: "Personal readings are paused right now. Please try again later." }, 503);
  const d = await m.cihazDurumu(cihaz);
  if (d.plan !== "plus" && d.plan !== "pro") return json({ ok: false, kod: "abonelik", neden: "Personal readings come with Mantia Plus and Pro." }, 402);
  const anahtar = await m.anahtar();
  if (!anahtar) return json({ ok: false, kod: "anahtar_yok", neden: "Personal readings open soon." }, 503);
  let girdi, iz;
  if (tur === "gun") {
    const tarih = String(g.tarih || "");
    if (!tarihGecerli(tarih)) return json({ ok: false, kod: "tarih", neden: "Check your phone's date and time, then try again." }, 400);
    const harita = kes(g.harita, 2400);
    if (harita.length < 40) return json({ ok: false, kod: "profil", neden: "Add your birth details first." }, 400);
    girdi = { tarih, harita, transit: kes(g.transit, 1400), gok: kes(g.gok, 1800) };
    // Gün içinde transit yazısı saatle değişir; aynı gün, dil ve harita için bir yorum yeter.
    iz = await hex16(JSON.stringify(["gun", dil, tarih, harita]));
  } else {
    const a = kes(g.a, 2400), b = kes(g.b, 2400);
    if (a.length < 40 || b.length < 40) return json({ ok: false, kod: "profil", neden: "Add both people's birth details first." }, 400);
    girdi = { iliski: ILISKILER.includes(g.iliski) ? g.iliski : "other", a, b };
    iz = await hex16(JSON.stringify(["uyum", dil, girdi]));
  }
  const onceki = await env.DB.prepare("SELECT baslik, metin FROM yorum WHERE cihaz = ? AND tur = ? AND iz = ?").bind(cihaz, tur, iz).first();
  if (onceki) return json({ ok: true, baslik: onceki.baslik || undefined, metin: onceki.metin });
  const toplamN = await sayacArtir(env, "yorum:toplam");
  if (toplamN > ayar.yorum_toplam_gunluk) return json({ ok: false, kod: "yogun", neden: "Mantia is very busy today. Please try again tomorrow." }, 429);
  const cihazN = await sayacArtir(env, "yorum:c:" + cihaz);
  if (cihazN > ayar.yorum_cihaz_gunluk) return json({ ok: false, kod: "tavan", neden: "That's all the personal readings for today. Come back tomorrow." }, 429);
  const u = await metinUret(anahtar, ayar, tur === "gun" ? YORUM_TALIMAT(DILLER[dil]) : UYUM_TALIMAT(DILLER[dil]), girdi, tur === "gun" ? 1500 : 2200);
  const baslik = tekSatir(u.v && u.v.baslik, 80);
  const metin = kes(u.v && u.v.metin, 2400);
  ctx.waitUntil(kaydet(env, "yorum", { tur, cihaz: cihaz.slice(0, 8), ok: u.ok && !!metin, http: u.http, dil, maliyet: u.maliyet, ms: u.ms, hata: u.hata }));
  if (!u.ok || !metin) return json({ ok: false, kod: "model", neden: "Couldn't write your reading right now. Please try again in a moment." });
  await env.DB.prepare("INSERT OR REPLACE INTO yorum (cihaz, tur, iz, baslik, metin, zaman) VALUES (?, ?, ?, ?, ?, ?)").bind(cihaz, tur, iz, baslik, metin, Date.now()).run();
  return json({ ok: true, baslik: baslik || undefined, metin });
}

// Yönetim kanalından metin denemesi: {is:"metin_test", tur:"gunluk"|"gun"|"uyum", tarih, dil, harita, transit, gok, a, b, iliski, yaz}
async function metinTest(env, istek) {
  const ayar = await merkez(env).ayarlar();
  const dil = dilKodu(istek.dil);
  if (istek.tur === "gunluk") {
    const tarih = /^\d{4}-\d{2}-\d{2}$/.test(istek.tarih || "") ? istek.tarih : gun();
    const r = await gunlukUret(env, ayar, tarih, dil, !!istek.yaz);
    return { ok: !!r.v, tarih, dil, neden: r.neden, maliyet: r.maliyet, ms: r.ms, ornek: r.v ? { aries: r.v.aries, scorpio: r.v.scorpio } : null };
  }
  const anahtar = await merkez(env).anahtar();
  if (!anahtar) return { ok: false, neden: "anahtar yok" };
  const gunMu = istek.tur !== "uyum";
  const girdi = gunMu
    ? { tarih: istek.tarih || gun(), harita: kes(istek.harita, 2400), transit: kes(istek.transit, 1400), gok: kes(istek.gok, 1800) }
    : { iliski: ILISKILER.includes(istek.iliski) ? istek.iliski : "other", a: kes(istek.a, 2400), b: kes(istek.b, 2400) };
  const u = await metinUret(anahtar, ayar, gunMu ? YORUM_TALIMAT(DILLER[dil]) : UYUM_TALIMAT(DILLER[dil]), girdi, gunMu ? 1500 : 2200);
  return { ok: u.ok, tur: istek.tur, dil, maliyet: u.maliyet, ms: u.ms, hata: u.hata, sonuc: u.v };
}

// ---------- arkadaş daveti ----------
// Her cihazın 6 karakterlik bir kodu olur. Yeni bir cihaz bu kodu girip davet_esik_sn kadar canlı okuma yapınca ikisine
// davet_sn eklenir (davet edene en çok davet_max kez). Kod yalnız yeni cihazda (ilk okumadan sonra davet_gun içinde)
// ve cihaz başına bir kez girilir; kendi kodu ve karşılıklı davet geçmez. davet_sn = 0 iken her şey kapalıdır.
const DAVET_ABC = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // karışan karakterler (I, L, O, 0, 1) yok
function davetKoduUret() {
  const b = crypto.getRandomValues(new Uint8Array(6));
  return Array.from(b, (x) => DAVET_ABC[x % DAVET_ABC.length]).join("");
}
const davetKoduTemizle = (ham) => String(ham || "").toUpperCase().replace(/[^A-Z0-9]/g, "");

async function davetIstek(req, env, url) {
  const ayar = await merkez(env).ayarlar();
  if (req.method === "POST") {
    const g = await req.json().catch(() => ({}));
    const cihaz = String(g.cihaz || "");
    if (!cihazMi(cihaz)) return json({ ok: false, hata: "cihaz" }, 400);
    const sonuc = await davetKullan(env, ayar, cihaz, g.kod);
    return json({ ...(await davetDurumu(env, ayar, cihaz, true)), ...sonuc });
  }
  const cihaz = url.searchParams.get("cihaz") || "";
  if (!cihazMi(cihaz)) return json({ ok: false, hata: "cihaz" }, 400);
  if (+ayar.davet_sn > 0) await davetKontrol(env, ayar, cihaz).catch((e) => console.log("davet", String(e)));
  return json({ ok: true, ...(await davetDurumu(env, ayar, cihaz, true)) });
}

async function davetDurumu(env, ayar, cihaz, olustur = false) {
  if (!(+ayar.davet_sn > 0)) return { acik: false };
  const kodBul = () => env.DB.prepare("SELECT kod FROM davet_kod WHERE cihaz = ?").bind(cihaz).first();
  let k = await kodBul();
  for (let i = 0; !k && olustur && i < 4; i++) {
    // Çakışmada (aynı kod ya da aynı anda iki istek) satır eklenmez; yeniden okunur.
    await env.DB.prepare("INSERT INTO davet_kod (kod, cihaz, zaman) VALUES (?, ?, ?) ON CONFLICT DO NOTHING").bind(davetKoduUret(), cihaz, Date.now()).run();
    k = await kodBul();
  }
  const [say, ben, c] = await Promise.all([
    env.DB.prepare("SELECT COALESCE(SUM(durum = 'verildi' AND odul > 0), 0) AS verildi, COALESCE(SUM(durum = 'bekliyor'), 0) AS bekliyor FROM davet WHERE eden = ?").bind(cihaz).first(),
    env.DB.prepare("SELECT durum FROM davet WHERE davetli = ?").bind(cihaz).first(),
    env.DB.prepare("SELECT ilk FROM cihaz WHERE id = ?").bind(cihaz).first(),
  ]);
  const yeni = !c?.ilk || Date.now() - c.ilk < ayar.davet_gun * 86400e3;
  return {
    acik: true,
    sn: +ayar.davet_sn,
    max: +ayar.davet_max,
    esik_sn: +ayar.davet_esik_sn,
    kod: k?.kod ?? null,
    kazanilan: say?.verildi || 0,
    bekleyen: say?.bekliyor || 0,
    girdigi: ben?.durum ?? null, // null: kod girmedi; "bekliyor" ya da "verildi"
    girebilir: !ben && yeni,
  };
}

async function davetKullan(env, ayar, cihaz, ham) {
  if (!(+ayar.davet_sn > 0)) return { ok: false, neden: "Invites are off right now." };
  const kod = davetKoduTemizle(ham);
  if (kod.length !== 6) return { ok: false, neden: "An invite code has 6 characters." };
  if (!/^[A-Z2-9]{6}$/.test(kod)) return { ok: false, neden: "We couldn't find that code. Can you check the letters?" };
  const sahip = await env.DB.prepare("SELECT cihaz FROM davet_kod WHERE kod = ?").bind(kod).first();
  if (!sahip) return { ok: false, neden: "We couldn't find that code. Can you check the letters?" };
  if (sahip.cihaz === cihaz) return { ok: false, neden: "You can't use your own code." };
  const [ben, c, karsi] = await Promise.all([
    env.DB.prepare("SELECT 1 AS x FROM davet WHERE davetli = ?").bind(cihaz).first(),
    env.DB.prepare("SELECT ilk FROM cihaz WHERE id = ?").bind(cihaz).first(),
    env.DB.prepare("SELECT 1 AS x FROM davet WHERE davetli = ? AND eden = ?").bind(sahip.cihaz, cihaz).first(),
  ]);
  if (ben) return { ok: false, neden: "An invite code was already used on this device." };
  if (c?.ilk && Date.now() - c.ilk >= ayar.davet_gun * 86400e3) return { ok: false, neden: "Invite codes are for new members only." };
  if (karsi) return { ok: false, neden: "You can't use the code of someone you invited." };
  const r = await env.DB.prepare("INSERT INTO davet (davetli, eden, zaman, durum) VALUES (?, ?, ?, 'bekliyor') ON CONFLICT(davetli) DO NOTHING").bind(cihaz, sahip.cihaz, Date.now()).run();
  if (!r.meta?.changes) return { ok: false, neden: "An invite code was already used on this device." };
  return { ok: true, verildi: await davetKontrol(env, ayar, cihaz) };
}

// Davetli eşiği geçtiyse ödülü bir kez verir. Davet edenin ödülü davet_max'a kadar; sonrası davetliye yine verilir.
async function davetKontrol(env, ayar, davetli) {
  const sn = +ayar.davet_sn;
  if (!(sn > 0)) return false;
  const d = await env.DB.prepare(
    "SELECT d.eden, COALESCE(c.kullanilan_sn, 0) AS kullanilan FROM davet d LEFT JOIN cihaz c ON c.id = d.davetli WHERE d.davetli = ? AND d.durum = 'bekliyor'"
  ).bind(davetli).first();
  if (!d || d.kullanilan < +ayar.davet_esik_sn) return false;
  const say = await env.DB.prepare("SELECT COUNT(*) AS n FROM davet WHERE eden = ? AND durum = 'verildi' AND odul > 0").bind(d.eden).first();
  const edeneOdul = (say?.n || 0) < +ayar.davet_max ? sn : 0;
  const r = await env.DB.prepare("UPDATE davet SET durum = 'verildi', odul = ?, verildi = ? WHERE davetli = ? AND durum = 'bekliyor'").bind(edeneOdul, Date.now(), davetli).run();
  if (!r.meta?.changes) return false; // başka bir istek az önce verdi
  await sureEkle(env, davetli, sn);
  if (edeneOdul) await sureEkle(env, d.eden, edeneOdul);
  return true;
}

// Ödül süresi: ücretsiz planda ek_sn'e (tek seferlik havuz), abonede yalnız o abonelik ayına (dönem başı kullanımı kaydırılır).
async function sureEkle(env, cihaz, sn) {
  const d = await merkez(env).cihazDurumu(cihaz); // abonede dönem başını tazeler
  if (d.plan && d.plan !== "ucretsiz") await env.DB.prepare("UPDATE cihaz SET donem_sn0 = COALESCE(donem_sn0, 0) + ? WHERE id = ?").bind(sn, cihaz).run();
  else
    await env.DB.prepare("INSERT INTO cihaz (id, ilk, son, ek_sn) VALUES (?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET ek_sn = ek_sn + excluded.ek_sn")
      .bind(cihaz, Date.now(), Date.now(), sn).run();
}

// ---------- abonelik: RevenueCat ----------
// Uygulama RevenueCat'e cihaz kimliğiyle bağlanır (appUserID = cihaz). Bildirimin içeriğine güvenilmez: bildirim
// yalnız tetiktir. Sunucu müşteriyi RevenueCat'ten, uygulamanın kendi okuduğu yerden (genel SDK anahtarıyla) yeniden
// okur ve planı oradaki etkin yetkiden kurar. Sahte bir bildirim kimseye abonelik açamaz; gizli kod gerekmez.
const cihazMi = (x) => typeof x === "string" && /^[a-zA-Z0-9-]{16,64}$/.test(x);
const sayiMi = (x) => (typeof x === "number" && Number.isFinite(x) ? x : null);
const RC_API = "https://api.revenuecat.com/v1/subscribers/";
const RC_ARALIK_MS = 3000; // aynı cihaz için RevenueCat'e en sık bu aralıkla sorulur
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));

// Abonelik ayı: satın alma anından başlar, her ay aynı gün yenilenir (ay kısaysa ayın son günü).
function ayBasi(bas, simdi, ileri = 0) {
  const b = new Date(bas), s = new Date(simdi);
  const ekle = (k) => {
    const y = b.getUTCFullYear(), m = b.getUTCMonth() + k;
    const son = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    return Date.UTC(y, m, Math.min(b.getUTCDate(), son), b.getUTCHours(), b.getUTCMinutes(), b.getUTCSeconds());
  };
  let k = (s.getUTCFullYear() - b.getUTCFullYear()) * 12 + s.getUTCMonth() - b.getUTCMonth();
  if (ekle(k) > simdi) k--;
  return ekle(Math.max(0, k) + ileri);
}

async function rcMusteri(ayar, cihaz) {
  const anahtar = ayar.rc_ios || ayar.rc_android;
  if (!anahtar) return null;
  const r = await fetch(RC_API + encodeURIComponent(cihaz), { headers: { Authorization: "Bearer " + anahtar, Accept: "application/json" } });
  if (!r.ok) {
    console.log("revenuecat", r.status);
    return null;
  }
  const j = await r.json().catch(() => null);
  return j && j.subscriber ? j.subscriber : null;
}

// Bakım denemesi: iki genel anahtarla RevenueCat'ten müşteri okunabiliyor mu (anahtar ve yanıt içeriği kaydedilmez).
async function rcTest(env, cihaz) {
  const a = await merkez(env).ayarlar();
  const sonuc = {};
  for (const [ad, anahtar] of [["ios", a.rc_ios], ["android", a.rc_android]]) {
    if (!anahtar) {
      sonuc[ad] = "anahtar yok";
      continue;
    }
    const r = await fetch(RC_API + encodeURIComponent(cihaz), { headers: { Authorization: "Bearer " + anahtar, Accept: "application/json" } });
    const j = await r.json().catch(() => null);
    const ab = j && j.subscriber;
    sonuc[ad] = { http: r.status, alanlar: ab ? Object.keys(ab).slice(0, 12) : j ? Object.keys(j).slice(0, 6) : null, yetki: ab ? Object.keys(ab.entitlements || {}) : null };
  }
  return sonuc;
}

// Etkin yetkiden plan: Pro, Plus'tan önce gelir. Ödeme sorunu ek süresi de etkin sayılır.
function rcPlan(abone, simdi) {
  const ms = (t) => (t ? Date.parse(t) || 0 : 0);
  for (const plan of ["pro", "plus"]) {
    const y = abone.entitlements && abone.entitlements[plan];
    if (!y) continue;
    const suresiz = y.expires_date == null;
    const bitis = Math.max(ms(y.expires_date), ms(y.grace_period_expires_date));
    if (!suresiz && bitis <= simdi) continue;
    const bas = ms(y.purchase_date) || simdi;
    return { plan, bas, bitis: suresiz ? bas + 31 * 86400e3 : bitis, urun: y.product_identifier || null };
  }
  return null;
}

// Cihazın planını RevenueCat'ten yeniden okuyup yazar; aynı cihaza sık sorulmaz. Henüz okuma başlatmamış (satırı olmayan)
// cihaz, "yeniOlabilir" iken ve RevenueCat'te etkin aboneliği varsa eklenir (ör. yeni telefonda geri yükleme).
async function rcEsitle(env, cihaz, yeniOlabilir = false) {
  if (!cihazMi(cihaz)) return null;
  const simdi = Date.now();
  // Sıklık sınırı önce yazılır: aynı anda gelen istekler RevenueCat'e ikinci kez sormaz.
  const k = await env.DB.prepare("UPDATE cihaz SET plan_olay_ms = ? WHERE id = ? AND COALESCE(plan_olay_ms, 0) <= ? RETURNING plan")
    .bind(simdi, cihaz, simdi - RC_ARALIK_MS).first();
  if (!k) {
    if (await env.DB.prepare("SELECT 1 AS v FROM cihaz WHERE id = ?").bind(cihaz).first()) return { atlandi: true };
    if (!yeniOlabilir || !(await merkez(env).rcIzin())) return null;
  }
  const abone = await rcMusteri(await merkez(env).ayarlar(), cihaz);
  if (!abone) return { hata: true };
  const p = rcPlan(abone, simdi);
  if (p)
    await env.DB.prepare(
      "INSERT INTO cihaz (id, son, plan, plan_bitis, plan_bas, plan_urun, plan_olay_ms) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET plan = excluded.plan, plan_bitis = excluded.plan_bitis, plan_bas = excluded.plan_bas, plan_urun = excluded.plan_urun"
    ).bind(cihaz, simdi, p.plan, p.bitis, p.bas, p.urun, simdi).run();
  else if (k && k.plan !== "ucretsiz")
    await env.DB.prepare("UPDATE cihaz SET plan = 'ucretsiz', plan_bitis = MIN(COALESCE(plan_bitis, ?), ?) WHERE id = ?").bind(simdi, simdi, cihaz).run();
  await paketleriIsle(env, await merkez(env).ayarlar(), cihaz, abone).catch((e) => console.log("paket", String(e)));
  return { plan: p ? p.plan : "ucretsiz", abone };
}

// ---------- ek dakika paketleri ----------
// Tüketilebilir ürün = saniye (paket_urun ayarı). Play'deki "ürün:..." biçimi de köküyle eşleşir.
function paketHaritasi(ayar) {
  const h = new Map();
  for (const parca of String(ayar.paket_urun || "").split(",")) {
    const [urun, sn] = parca.split("=").map((x) => (x || "").trim());
    if (urun && +sn > 0) h.set(urun.split(":")[0], Math.round(+sn));
  }
  return h;
}

// RevenueCat'te doğrulanan her paket satın alması bir kez yazılır (satın alma kimliğiyle). Satın alma başka cihaza
// aktarılırsa (geri yükleme) kalan süresi de o cihaza geçer. paket_gun 0 ise süresiz.
async function paketleriIsle(env, ayar, cihaz, abone) {
  const harita = paketHaritasi(ayar);
  if (!harita.size || !abone) return 0;
  const gunSay = Math.max(0, +ayar.paket_gun || 0);
  const ifadeler = [];
  for (const [urun, liste] of Object.entries(abone.non_subscriptions || {})) {
    const sn = harita.get(String(urun).split(":")[0]);
    if (!sn) continue;
    for (const p of (Array.isArray(liste) ? liste : [liste]).slice(-50)) {
      if (!p || !p.id) continue;
      const zaman = Date.parse(p.purchase_date || "") || Date.now();
      ifadeler.push(
        env.DB.prepare(
          "INSERT INTO paket (id, cihaz, urun, sn, harcanan, zaman, bitis, ortam) VALUES (?, ?, ?, ?, 0, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET cihaz = excluded.cihaz WHERE paket.cihaz <> excluded.cihaz"
        ).bind(String(p.id).slice(0, 100), cihaz, String(urun).slice(0, 100), sn, zaman, gunSay ? zaman + gunSay * 86400e3 : null, p.is_sandbox ? "SANDBOX" : "PRODUCTION")
      );
    }
  }
  if (ifadeler.length) await env.DB.batch(ifadeler.slice(0, 100));
  return ifadeler.length;
}

// Cihazın geçerli paket bakiyesi: süresi bitmemiş, harcanmamış paketler; en yakın bitiş (süresizse null).
async function paketBakiye(env, cihaz, simdi = Date.now()) {
  const r = await env.DB.prepare(
    "SELECT COALESCE(SUM(sn - harcanan), 0) AS sn, MIN(bitis) AS bitis FROM paket WHERE cihaz = ? AND harcanan < sn AND (bitis IS NULL OR bitis > ?)"
  ).bind(cihaz, simdi).first();
  return { sn: r?.sn || 0, bitis: r?.bitis || null };
}

// Plan ya da ücretsiz süre bitince harcanan süre paketlerden düşer: önce süresi en yakın biten, sonra en eski paket.
// Dönen ifadeler kullanım yazımıyla aynı toplu işte çalışır; paketlere sığmayan kısım (olmamalı) geri döner.
async function paketHarca(env, cihaz, sn, simdi = Date.now()) {
  const r = await env.DB.prepare(
    "SELECT id, sn - harcanan AS kalan FROM paket WHERE cihaz = ? AND harcanan < sn AND (bitis IS NULL OR bitis > ?) ORDER BY bitis IS NULL, bitis, zaman LIMIT 20"
  ).bind(cihaz, simdi).all();
  const ifadeler = [];
  let kalan = sn;
  for (const p of r.results || []) {
    if (kalan <= 0) break;
    const d = Math.min(kalan, p.kalan);
    ifadeler.push(env.DB.prepare("UPDATE paket SET harcanan = MIN(sn, harcanan + ?) WHERE id = ?").bind(d, p.id));
    kalan -= d;
  }
  return { ifadeler, artan: kalan };
}

// Bildirimdeki ürün bu müşteride gerçekten var mı (Play'de "abonelik:temel plan" biçimi de olur)? Ortam RevenueCat'ten alınır.
function rcUrun(abone, urun) {
  if (!urun) return null;
  const kok = String(urun).split(":")[0];
  for (const grup of [abone.subscriptions || {}, abone.non_subscriptions || {}])
    for (const [ad, v] of Object.entries(grup)) {
      if (ad !== urun && ad.split(":")[0] !== kok) continue;
      const kayit = Array.isArray(v) ? v.at(-1) : v;
      return { sandbox: !!(kayit && kayit.is_sandbox) };
    }
  return null;
}

async function revenuecatAl(req, env, ctx) {
  const ayar = await merkez(env).ayarlar();
  if (!ayar.rc_ios && !ayar.rc_android) return json({ ok: false, hata: "kapalı" }, 503);
  const g = await req.json().catch(() => null);
  const e = g && g.event;
  if (!e || typeof e.id !== "string" || typeof e.type !== "string") return json({ ok: false }, 400);
  // Olaydaki bütün cihaz kimlikleri (geri yüklemede eski ve yeni cihaz) yeniden okunur; yalnız bilinen cihazlar.
  const adaylar = [e.app_user_id, e.original_app_user_id, ...(e.aliases || []), ...(e.transferred_from || []), ...(e.transferred_to || [])];
  const kimlikler = [...new Set(adaylar.filter(cihazMi))].slice(0, 6);
  let asil = null, islenen = 0;
  for (const id of kimlikler) {
    const s = await rcEsitle(env, id, true);
    if (!s) continue;
    islenen++;
    // Az önce başka bir istekle okunduysa, bildirimdeki değişiklik kaçmasın diye kısa süre sonra yeniden okunur.
    if (s.atlandi) ctx.waitUntil(bekle(RC_ARALIK_MS + 500).then(() => rcEsitle(env, id)).catch((x) => console.log("rc", String(x))));
    if (id === e.app_user_id && s.abone) asil = s.abone;
  }
  // Gelir monitörü için kayıt: yalnız ürünü RevenueCat'te doğrulanan bilinen cihaz. Ürünsüz olay (ör. TRANSFER) bilinen cihazla yazılır.
  const bilinen = cihazMi(e.app_user_id) && (await env.DB.prepare("SELECT 1 AS v FROM cihaz WHERE id = ?").bind(e.app_user_id).first());
  if (bilinen) {
    const urun = String(e.new_product_id || e.product_id || "").slice(0, 100) || null;
    if (!asil) asil = await rcMusteri(ayar, e.app_user_id);
    const dogru = urun ? asil && rcUrun(asil, urun) : { sandbox: e.environment === "SANDBOX" };
    if (dogru) {
      const oz = {};
      for (const k of ["period_type", "purchased_at_ms", "expiration_at_ms", "country_code", "cancel_reason", "expiration_reason", "is_trial_conversion", "transaction_id", "original_transaction_id", "takehome_percentage", "offer_code"]) if (e[k] != null) oz[k] = e[k];
      await env.DB.prepare("INSERT OR IGNORE INTO odeme (id, zaman, cihaz, tur, urun, magaza, fiyat, para, fiyat_usd, ham, ortam) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
        .bind(e.id.slice(0, 100), sayiMi(e.event_timestamp_ms) || Date.now(), e.app_user_id, e.type.slice(0, 40), urun, String(e.store || "").slice(0, 30) || null, sayiMi(e.price_in_purchased_currency), String(e.currency || "").slice(0, 8) || null, sayiMi(e.price), JSON.stringify(oz), dogru.sandbox ? "SANDBOX" : "PRODUCTION")
        .run();
    }
  }
  return json({ ok: true, cihaz: islenen });
}

// Uygulamanın kökenleri (Capacitor: iOS capacitor://localhost, Android https://localhost). Tarayıcı her WebSocket'te
// Origin gönderir; başka bir kökenden gelen canlı okuma isteği reddedilir (web'de okuma yok). Origin'siz istek uygulama
// katmanından ya da betikten gelir; kota ve ağ sınırları onları da sınırlar.
const UYGULAMA_KOKEN = new Set(["capacitor://localhost", "https://localhost", "http://localhost", "ionic://localhost"]);
function uygulamadanMi(req, url) {
  const o = req.headers.get("Origin");
  return !o || UYGULAMA_KOKEN.has(o) || yerelMi(url);
}

// Kapalı ya da ücretli bölümün kapalı olduğu yerden gelen canlı okuma isteği oturum açılmadan kapatılır.
function canliReddet(kod, neden) {
  const [istemci, sunucu] = Object.values(new WebSocketPair());
  sunucu.accept();
  sunucu.send(JSON.stringify({ type: "mantia.durdu", kod, neden }));
  sunucu.close(4002, kod);
  return new Response(null, { status: 101, webSocket: istemci });
}

async function canliBaglan(req, env, url) {
  if (req.headers.get("Upgrade") !== "websocket") return json({ ok: false, hata: "WebSocket expected" }, 426);
  if (!uygulamadanMi(req, url)) return json({ ok: false, hata: "Mantia works in the phone app." }, 403);
  const ayar = await merkez(env).ayarlar();
  const bolge = await incelemeBolgesi(env, ayar, url.searchParams.get("cihaz") || "", bolgeBul(req, ayar, url));
  if (bolge.kapali || bolge.ucretli_kapali) return canliReddet("bolge", "Live readings aren't available where you are.");
  // El falı: ayrı onay (uygulamadaki el falı onay ekranı) ve bölge kapısı; inceleme cihazında da kapalı yerde açılmaz.
  if (url.searchParams.get("tur") === "el") {
    if (bolge.el_kapali) return canliReddet("bolge_el", "Palm reading isn't available where you are.");
    if (url.searchParams.get("el_onay") !== "1") return canliReddet("el_onay", "Palm reading needs your consent in the app first.");
  }
  const id = env.OTURUM.newUniqueId();
  const u = new URL(req.url);
  u.searchParams.set("_ip", await ipKimligi(req, env));
  u.searchParams.set("_id", id.toString());
  u.searchParams.set("_ulke", bolge.ulke);
  return env.OTURUM.get(id).fetch(new Request(u.toString(), req));
}

// ---------- Merkez: anahtar, ayarlar, kota ----------
export class Merkez extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.aktif = new Map(); // cihaz -> {oturum, t}
  }
  async ayarlar() {
    return { ...VARSAYILAN, ...((await this.ctx.storage.get("ayarlar")) || {}) };
  }
  // Satırı olmayan cihaz için RevenueCat sorgusu: dakikada en çok 30 (uydurma kimliklerle RevenueCat'e yük bindirilmesin).
  rcIzin() {
    const dk = Math.floor(Date.now() / 60000);
    if (this.rcDk !== dk) (this.rcDk = dk), (this.rcSay = 0);
    return ++this.rcSay <= 30;
  }
  async ayarKaydet(yeni) {
    const a = await this.ayarlar();
    for (const k of Object.keys(VARSAYILAN)) {
      if (yeni[k] === undefined || yeni[k] === null || yeni[k] === "") continue;
      if (typeof VARSAYILAN[k] !== "number") a[k] = String(yeni[k]);
      else if (Number.isFinite(Number(String(yeni[k]).replace(",", ".")))) a[k] = Number(String(yeni[k]).replace(",", ".")); // "51,3" de olur, bozuk sayı yazılmaz
    }
    if (!["toplam", "ay", "gun"].includes(a.ucretsiz_donem)) a.ucretsiz_donem = "toplam";
    if (yeni.ses === "-") a.ses = "";
    await this.ctx.storage.put("ayarlar", a);
    return a;
  }
  async anahtar() {
    return this.env.OPENROUTER_API_KEY || (await this.ctx.storage.get("or_anahtar")) || null;
  }
  async pkceBasla(donus) {
    const dogrulayici = rastgele(48);
    const meydan = b64url(await sha256(dogrulayici));
    const durum = rastgele(24);
    await this.ctx.storage.put("pkce", { dogrulayici, durum, t: Date.now() });
    const u = new URL("https://openrouter.ai/auth");
    // Durum, dönüş adresinin yolunda taşınır: OpenRouter geri dönüşte yalnız "code" ekler.
    u.searchParams.set("callback_url", donus + "/" + durum);
    u.searchParams.set("code_challenge", meydan);
    u.searchParams.set("code_challenge_method", "S256");
    u.searchParams.set("key_label", "Mantia canli okuma");
    // Anahtarın kendi harcama sınırı (OpenRouter tarafında): Mirac 21 Ara 02.58 UTC 40 $ tavan; canlı denemelere 20 USD.
    u.searchParams.set("limit", String((await this.ayarlar()).anahtar_limit_usd || 20));
    u.searchParams.set("state", durum);
    return u.toString();
  }
  async pkceBitir(kod, durum) {
    const p = await this.ctx.storage.get("pkce");
    if (!p || (durum && p.durum !== durum) || Date.now() - p.t > 3600e3) return { ok: false, neden: "Bağlantı isteği bulunamadı ya da süresi geçti. Yönetim sayfasından yeniden başlatın." };
    const r = await fetch(OR + "/v1/auth/keys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: kod, code_verifier: p.dogrulayici, code_challenge_method: "S256" }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.key) return { ok: false, neden: `OpenRouter anahtar vermedi (${r.status}).` };
    await this.ctx.storage.put("or_anahtar", j.key);
    await this.ctx.storage.put("or_baglanti", { t: Date.now() });
    await this.ctx.storage.delete("pkce");
    return { ok: true };
  }
  async anahtarDurumu() {
    const k = await this.anahtar();
    if (!k) return { bagli: false };
    const r = await fetch(OR + "/v1/key", { headers: { Authorization: "Bearer " + k } });
    const j = await r.json().catch(() => ({}));
    const d = j.data || {};
    return {
      bagli: r.ok,
      http: r.status,
      kaynak: this.env.OPENROUTER_API_KEY ? "secret" : "oauth",
      etiket: d.label,
      limit: d.limit,
      kalan: d.limit_remaining,
      kullanim: d.usage,
      gunluk: d.usage_daily,
      baglanti: await this.ctx.storage.get("or_baglanti"),
    };
  }
  /** Bugünkü canlı süre (sn): bütün okumalar ve yalnız ücretsiz denemeler (ip_gun'daki "*" satırı bütün ağların toplamıdır). */
  async gunSuresi() {
    const [t, u] = await this.env.DB.batch([
      this.env.DB.prepare("SELECT sn FROM gunluk WHERE gun = ?").bind(gun()),
      this.env.DB.prepare("SELECT sn FROM ip_gun WHERE ip = '*' AND gun = ?").bind(gun()),
    ]);
    return { toplam: t.results?.[0]?.sn || 0, ucretsiz: u.results?.[0]?.sn || 0 };
  }
  /** Günlük tavan: parası ödenmiş dakika ücretsiz denemelerin bütçesine takılmaz. Olağandışı kullanıma karşı yüksek
   *  güvenlik tavanı herkes içindir. */
  tavanDoldu(a, g, odemeli) {
    return g.toplam >= a.odemeli_tavan_sn || (!odemeli && g.ucretsiz >= a.gunluk_tavan_sn);
  }
  async cihazDurumu(cihaz) {
    const a = await this.ayarlar();
    const g = await this.gunSuresi();
    const c = await this.env.DB.prepare("SELECT kullanilan_sn, ek_sn, plan, plan_bitis, plan_bas, donem_bas, donem_sn0 FROM cihaz WHERE id = ?").bind(cihaz).first();
    const simdi = Date.now();
    // Ek dakika paketleri: plan ya da ücretsiz süre bitince harcanır. kalan_sn ikisinin toplamıdır, taban_kalan_sn yalnız plan/ücretsiz süre.
    const pk = await paketBakiye(this.env, cihaz, simdi);
    const paketler = a.satis_acik ? Object.fromEntries([...paketHaritasi(a)].map(([u, sn]) => [u, Math.round(sn / 60)])) : null;
    const ortak = {
      satis: !!a.satis_acik, planlar: { plus_dk: a.plus_dk, pro_dk: a.pro_dk }, rc: a.satis_acik ? { ios: a.rc_ios, android: a.rc_android } : null,
      paket_sn: pk.sn, paket_bitis: pk.bitis, paketler, paket_gun: +a.paket_gun || 0,
    };
    if (c && c.plan && c.plan !== "ucretsiz" && (c.plan_bitis || 0) > simdi) {
      // Abone: dakikalar abonelik ayının başında yenilenir. Ay başındaki toplam kullanım saklanır; veri silme sayacı sıfırlamaz.
      const bas = ayBasi(c.plan_bas || simdi, simdi);
      let sn0 = c.donem_sn0;
      if (c.donem_bas !== bas || sn0 == null) {
        sn0 = c.kullanilan_sn || 0;
        await this.env.DB.prepare("UPDATE cihaz SET donem_bas = ?, donem_sn0 = ? WHERE id = ?").bind(bas, sn0, cihaz).run();
      }
      // ek_sn (davet ödülü gibi tek seferlik süre) yalnız ücretsiz havuzdadır; aboneye ödül o abonelik ayına eklenir (sureEkle).
      const hak = (c.plan === "pro" ? a.pro_dk : a.plus_dk) * 60;
      const taban = Math.max(0, hak - Math.max(0, (c.kullanilan_sn || 0) - sn0));
      return {
        kalan_sn: taban + pk.sn,
        taban_kalan_sn: taban,
        hak_sn: hak,
        donem: "abonelik",
        plan: c.plan,
        plan_bitis: c.plan_bitis,
        yenilenme: ayBasi(c.plan_bas || simdi, simdi, 1),
        ...(await this.servisDurumu(a, g, true)),
        ...ortak,
      };
    }
    // Mağaza incelemesi: inceleme kodu girilmiş cihaz Pro gibi açılır; dakikalar her UTC günü yenilenir (incelemeIstek).
    if (incelemeAcik(a) && (await this.env.DB.prepare("SELECT 1 AS v FROM inceleme WHERE cihaz = ?").bind(cihaz).first())) {
      const t0 = new Date(simdi);
      const bas = Date.UTC(t0.getUTCFullYear(), t0.getUTCMonth(), t0.getUTCDate());
      const [ben, hepsi] = await Promise.all([
        this.env.DB.prepare("SELECT COALESCE(SUM(sure_sn), 0) AS sn FROM oturum WHERE cihaz = ? AND basla >= ?").bind(cihaz, bas).first(),
        this.env.DB.prepare("SELECT COALESCE(SUM(o.sure_sn), 0) AS sn FROM oturum o JOIN inceleme i ON i.cihaz = o.cihaz WHERE o.basla >= ?").bind(bas).first(),
      ]);
      const hak = Math.max(0, Math.round(+a.inceleme_dk || 0)) * 60;
      const toplam = Math.max(0, Math.round(+a.inceleme_toplam_dk || 0)) * 60;
      const taban = Math.max(0, Math.min(hak - (ben?.sn || 0), toplam - (hepsi?.sn || 0)));
      return {
        kalan_sn: taban + pk.sn,
        taban_kalan_sn: taban,
        hak_sn: hak,
        donem: "inceleme",
        plan: "pro",
        inceleme: true,
        yenilenme: bas + 86400e3,
        ...(await this.servisDurumu(a, g, true)),
        ...ortak,
      };
    }
    let kullanilan = c?.kullanilan_sn || 0;
    if (a.ucretsiz_donem === "ay" || a.ucretsiz_donem === "gun") {
      // Dönem başı UTC: ayın 1'i ya da bugün 00.00.
      const t = new Date();
      const bas = a.ucretsiz_donem === "ay" ? Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), 1) : Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate());
      const r = await this.env.DB.prepare("SELECT COALESCE(SUM(sure_sn), 0) AS sn FROM oturum WHERE cihaz = ? AND basla >= ?").bind(cihaz, bas).first();
      kullanilan = r?.sn || 0;
    }
    const hak = a.ucretsiz_sn + (c?.ek_sn || 0);
    const taban = Math.max(0, hak - kullanilan);
    // Ücretsiz tavan yalnız ücretsiz dakika harcayacak olanı durdurur: paketi olan okur, dakikası bitmiş olan plan ekranını görür.
    const ucretsizHarcar = pk.sn <= 0 && taban >= 15;
    return {
      kalan_sn: taban + pk.sn,
      taban_kalan_sn: taban,
      hak_sn: hak,
      donem: a.ucretsiz_donem,
      plan: "ucretsiz",
      ...(await this.servisDurumu(a, g, !ucretsizHarcar)),
      plan_gecti: !!(c && c.plan && c.plan !== "ucretsiz" && (c.plan_bitis || 0) > simdi - 7 * 86400e3),
      ...ortak,
    };
  }
  /** Canlı okuma açık mı; kapalıysa neden: "kurulum" (OpenRouter anahtarı yok) ya da "yogun" (günlük tavan doldu). */
  async servisDurumu(a, g, odemeli) {
    if (!(await this.anahtar())) return { servis: false, servis_neden: "kurulum" };
    if (this.tavanDoldu(a, g, odemeli)) return { servis: false, servis_neden: "yogun" };
    return { servis: true, servis_neden: null };
  }
  async oturumBasla(cihaz, ip, oturum) {
    const a = await this.ayarlar();
    const anahtar = await this.anahtar();
    if (!anahtar) return { ok: false, kod: "anahtar_yok", neden: "Live readings aren't open yet. Please try again a little later." };
    const eski = this.aktif.get(cihaz);
    if (eski && Date.now() - eski.t < (a.oturum_max_sn + 60) * 1000) {
      // Aynı cihazın eski oturumu düzgün kapanmadıysa yenisine izin ver ama eskisini unut.
      if (Date.now() - eski.son < 20e3) return { ok: false, kod: "acik_oturum", neden: "A live reading is already open on this device." };
    }
    const d = await this.cihazDurumu(cihaz);
    if (d.kalan_sn < 15)
      return {
        ok: false,
        kod: "kota",
        neden: d.inceleme ? "Today's review minutes are used up. They renew tomorrow." : d.plan === "ucretsiz" ? "Your free live minutes are used up." : "Your live minutes for this month are used up.",
      };
    // Günlük tavan ve ağ tavanı ücretsiz denemeler içindir: abone, inceleme kodu ya da dakika paketi olan aynı ağda da okur.
    const odemeli = d.plan !== "ucretsiz" || d.paket_sn > 0;
    if (this.tavanDoldu(a, await this.gunSuresi(), odemeli))
      return {
        ok: false,
        kod: "gunluk_tavan",
        neden: odemeli ? "Live readings are very busy today. Please try again tomorrow." : "Today's free live readings are all taken. New ones open tomorrow.",
      };
    if (!odemeli) {
      const ipg = await this.env.DB.prepare("SELECT sn FROM ip_gun WHERE ip = ? AND gun = ?").bind(ip, gun()).first();
      if ((ipg?.sn || 0) >= a.ip_gunluk_sn) return { ok: false, kod: "ip_tavan", neden: "Today's free time on this network is used up. Please try again tomorrow." };
    }
    this.aktif.set(cihaz, { oturum, t: Date.now(), son: Date.now() });
    await this.env.DB.prepare("INSERT INTO cihaz (id, ilk, son) VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET son = excluded.son, ilk = COALESCE(cihaz.ilk, excluded.ilk)").bind(cihaz, Date.now(), Date.now()).run();
    return { ok: true, anahtar, ayar: a, kalan_sn: d.kalan_sn, taban_kalan_sn: d.taban_kalan_sn, plan: d.plan };
  }
  async canliSinyal(cihaz) {
    const x = this.aktif.get(cihaz);
    if (x) x.son = Date.now();
  }
  async oturumBitti(cihaz, oturum) {
    const x = this.aktif.get(cihaz);
    if (x && x.oturum === oturum) this.aktif.delete(cihaz);
  }
  async aktifSayisi() {
    return this.aktif.size;
  }
}

// ---------- Oturum: tek canlı okuma, iki WebSocket arasında aktarım ----------
const temizEtiket = (x, n) => String(x || "").replace(/[\u0000-\u001f"]/g, " ").slice(0, n);
export class Oturum extends DurableObject {
  async fetch(req) {
    const q = new URL(req.url).searchParams;
    const cihaz = q.get("cihaz") || "";
    const [istemci, sunucu] = Object.values(new WebSocketPair());
    sunucu.accept();
    if (!cihazMi(cihaz)) {
      sunucu.send(JSON.stringify({ type: "mantia.durdu", kod: "cihaz", neden: "Invalid device." }));
      sunucu.close(4000, "cihaz");
      return new Response(null, { status: 101, webSocket: istemci });
    }
    const okuma = okumaKodu(q.get("tur"));
    const heksagram = tekSatir(q.get("heksagram"), 200);
    const cizgiler = String(q.get("cizgiler") || "").replace(/[^6-9]/g, "").slice(0, 6);
    this.baslat(sunucu, {
      cihaz,
      ip: q.get("_ip") || "",
      id: q.get("_id") || "",
      ulke: String(q.get("_ulke") || "").slice(0, 2),
      okuma,
      rehber: rehberKodu(q.get("rehber")),
      devam: q.get("devam") === "1",
      platform: (q.get("platform") || "web").slice(0, 20),
      dil: dilKodu(q.get("dil")),
      niyet: tekSatir(q.get("niyet"), 240),
      baglam: kes(q.get("baglam"), 2400),
      acilim: q.get("acilim") === "tek" ? "tek" : "uclu",
      cekilen: kartlariOku(q.get("cekilen")),
      kartlar: kartlariOku(q.get("kartlar")),
      heksagram: /^Hexagram \d{1,2} /.test(heksagram) ? heksagram : "",
      cizgiler,
      semboller: tekSatir(q.get("semboller"), 400),
      // Yeniden bağlanan ya da kaldığı yerden devam eden okumanın kısa izi (rehberin sözleri ve olaylar; telefondan gelir, saklanmaz).
      ozet: q.get("devam") === "1" ? kes(q.get("ozet"), 2000) : "",
      // Kaldığı yerden devam: dakika cinsinden ara (60'a kadar kısa mola; daha uzunu defterdeki eski okumaya dönüş, en çok bir yıl).
      dondu: q.get("devam") === "1" && /^\d{1,6}$/.test(q.get("dondu") || "") ? Math.min(525600, Number(q.get("dondu"))) : null,
      // Rehberin hafızası: telefondaki defterden önceki okumaların kısa özeti (her bağlantıda gelir, saklanmaz).
      hafiza: kes(q.get("hafiza"), 2400),
      bitti: q.get("bitti") === "1",
      uyandi: temizEtiket(q.get("uyandi"), 40),
      zaman: temizEtiket(q.get("zaman"), 200),
      // Yalnız sunucu içi uzun deneme kullanır (_ip dışarıdan gelemez: canliBaglan her istekte kendisi yazar).
      yenile: q.has("_yenile") ? Number(q.get("_yenile")) : null,
      model: /^[\w.\/:-]{3,80}$/.test(q.get("_model") || "") ? q.get("_model") : null,
    }).catch((e) => {
      console.log("oturum hatasi", String((e && e.stack) || e));
      try { sunucu.send(JSON.stringify({ type: "mantia.durdu", kod: "sunucu", neden: "Something unexpected happened. Please try again." })); sunucu.close(1011, "sunucu"); } catch {}
    });
    return new Response(null, { status: 101, webSocket: istemci });
  }

  async baslat(sunucu, o) {
    const env = this.env;
    const m = merkez(env);
    const gonder = (x) => {
      try {
        sunucu.send(typeof x === "string" ? x : JSON.stringify(x));
      } catch {}
    };
    // taban: oturum başında kalan plan/ücretsiz süre (sn); bitince kullanım dakika paketlerinden düşer.
    const s = (this.s = { basla: Date.now(), sonYazim: Date.now(), kare: 0, yakin: 0, sesBayt: 0, cikisBayt: 0, yanit: 0, olay: {}, kullanim: {}, bitti: false, hata: null, taban: null,
      ustBasla: 0, yanitta: false, konusuyor: false, sonKonusma: 0, sonYanit: 0, sonArac: 0, istekT: 0, yenileme: 0, yenileniyor: false,
      sembol: 0, kart: 0, cizgi: o.heksagram ? 6 : o.cizgiler.length, ozet: false });
    let yukari = null; // etkin yukarı bağlantı
    const ustBilgi = new Map(); // yukarı bağlantı -> { maliyet, hazir, kapandi } (arka plan yenilemesinde birden çok)
    let zamanlayicilar = [];

    const bitir = async (kod, neden) => {
      if (s.bitti) return;
      s.bitti = true;
      zamanlayicilar.forEach((t) => clearTimeout(t) || clearInterval(t));
      for (const ws of ustBilgi.keys()) try { ws.close(1000, "bitti"); } catch {}
      // Önce merkezden düş: istemci hemen yeniden bağlanırsa "açık oturum" sanılmasın.
      await m.oturumBitti(o.cihaz, o.id).catch(() => {});
      gonder({ type: "mantia.durdu", kod, neden: neden || null });
      try { sunucu.close(1000, String(kod || "bitti").slice(0, 60)); } catch {}
      await yaz(true, kod);
      // Davetliyse ve eşiği geçtiyse ikisine süre eklenir (davet kapalıyken hiçbir şey yapmaz).
      try {
        const a = await m.ayarlar();
        if (+a.davet_sn > 0) await davetKontrol(env, a, o.cihaz);
      } catch (e) {
        console.log("davet", String(e));
      }
    };

    // Kullanımı D1'e işler (her 30 sn ve sonda).
    const yaz = async (son, kod) => {
      const simdi = Date.now();
      const ek = Math.round((simdi - s.sonYazim) / 1000);
      s.sonYazim = simdi;
      const sure = Math.round((simdi - s.basla) / 1000);
      try {
        // kullanilan_sn yalnız plan/ücretsiz süreyi sayar; tabanı aşan kısım dakika paketlerinden düşer (önce süresi en yakın olan).
        let tabandan = s.taban == null ? ek : Math.min(ek, Math.max(0, s.taban));
        if (s.taban != null) s.taban -= tabandan;
        const paketIfade = [];
        if (ek - tabandan > 0) {
          const h = await paketHarca(env, o.cihaz, ek - tabandan, simdi);
          paketIfade.push(...h.ifadeler);
          tabandan += h.artan;
        }
        const ifadeler = [
          env.DB.prepare("UPDATE cihaz SET kullanilan_sn = kullanilan_sn + ?, son = ? WHERE id = ?").bind(tabandan, simdi, o.cihaz),
          ...paketIfade,
          env.DB.prepare("INSERT INTO gunluk (gun, sn, oturum) VALUES (?, ?, 0) ON CONFLICT(gun) DO UPDATE SET sn = sn + excluded.sn").bind(gun(), ek),
          // Ücretsiz deneme sayaçları (bu ağ ve "*": bütün ağlar): abonelik ve paket dakikaları sayılmaz.
          ...(s.ucretsiz && tabandan > 0 ? [o.ip, "*"] : []).map((ip) =>
            env.DB.prepare("INSERT INTO ip_gun (ip, gun, sn) VALUES (?, ?, ?) ON CONFLICT(ip, gun) DO UPDATE SET sn = sn + excluded.sn").bind(ip, gun(), tabandan),
          ),
          env.DB.prepare(
            "INSERT INTO oturum (id, cihaz, okuma, rehber, model, basla, bitis, sure_sn, kare, yakin, ses_sn, yanit, bulunan, kullanim, olay, kapanis, platform, ulke, dil) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET bitis=excluded.bitis, sure_sn=excluded.sure_sn, kare=excluded.kare, yakin=excluded.yakin, ses_sn=excluded.ses_sn, yanit=excluded.yanit, bulunan=excluded.bulunan, kullanim=excluded.kullanim, olay=excluded.olay, kapanis=excluded.kapanis"
          ).bind(o.id, o.cihaz, o.okuma, o.rehber, s.model || "", s.basla, simdi, sure, s.kare, s.yakin, Math.round(s.sesBayt / 32000), s.yanit,
            JSON.stringify({ sembol: s.sembol, kart: s.kart, cizgi: s.cizgi, ozet: s.ozet }), JSON.stringify(s.kullanim), JSON.stringify(s.olay), son ? kod || "bitti" : null, o.platform, o.ulke || null, o.dil),
        ];
        if (son) ifadeler.push(env.DB.prepare("UPDATE gunluk SET oturum = oturum + 1 WHERE gun = ?").bind(gun()));
        await env.DB.batch(ifadeler);
      } catch (e) {
        console.log("yaz hatasi", String(e));
      }
    };

    const izin = await m.oturumBasla(o.cihaz, o.ip, o.id);
    if (!izin.ok) {
      gonder({ type: "mantia.durdu", kod: izin.kod, neden: izin.neden });
      try { sunucu.close(4001, izin.kod); } catch {}
      return;
    }
    const ayar = izin.ayar;
    if (o.ip === "oztest") {
      if (Number.isFinite(o.yenile) && o.yenile >= 0) ayar.yenile_sn = o.yenile;
      if (o.model) ayar.model = o.model;
    }
    s.model = ayar.model;
    s.taban = Number.isFinite(izin.taban_kalan_sn) ? izin.taban_kalan_sn : null;
    s.ucretsiz = izin.plan === "ucretsiz";

    // İstemci kapanırsa her şeyi kapat.
    sunucu.addEventListener("close", () => bitir("istemci_kapatti"));
    sunucu.addEventListener("error", () => bitir("istemci_hata"));

    // ---- Konuşma izi: bağlantı arka planda yenilenince rehbere giden kısa özet ----
    // Kullanıcının sesi yazıya dökülmez. Rehberin söyledikleri ve uygulama olayları yalnız oturum boyunca bellekte durur.
    s.gecmis = [];
    s.simdiki = "";
    const gecmisEkle = (kim, metin) => {
      const t = String(metin || "").replace(/\s+/g, " ").trim();
      if (!t) return;
      s.gecmis.push({ kim, metin: t.slice(0, 260) });
      if (s.gecmis.length > 24) s.gecmis.splice(0, s.gecmis.length - 24);
    };
    /** En yeni en çok 12 satır, ~1400 karakter: rehberin sözleri tırnak içinde, uygulama olayları düz. Bağlanırken
     * telefondan gelen iz (önceki bağlantılar) varsa sonundan en çok ~700 karakteri başa eklenir. */
    const ozetYaz = () => {
      const satirlar = [];
      let boy = 0;
      const onceki = o.ozet ? o.ozet.split("\n").filter(Boolean) : [];
      for (let i = s.gecmis.length - 1; i >= 0 && satirlar.length < 12; i--) {
        const g = s.gecmis[i];
        const satir = g.kim === "rehber" ? `- Guide: "${g.metin}"` : `- ${g.metin}`;
        if (boy + satir.length > 1400) break;
        satirlar.unshift(satir);
        boy += satir.length + 1;
      }
      let ek = 0;
      for (let i = onceki.length - 1; i >= 0 && satirlar.length < 18; i--) {
        if (ek + onceki[i].length > 700) break;
        satirlar.unshift(onceki[i]);
        ek += onceki[i].length + 1;
      }
      return satirlar.join("\n");
    };
    // Çalışan zamanlayıcılar: etiket -> bitiş (ms). Yenilenen bağlantıya "x dk kaldı" olarak gider.
    s.zamanlar = new Map();
    for (const p of String(o.zaman || "").split(";").slice(0, 3)) {
      const [etiket, sn] = p.split("|");
      const n = parseInt(sn, 10);
      if (etiket && n > 0) s.zamanlar.set(etiket.slice(0, 40), Date.now() + n * 1000);
    }
    const zamanYazisi = () =>
      [...s.zamanlar.entries()]
        .filter(([, bitis]) => bitis > Date.now())
        .slice(0, 3)
        .map(([etiket, bitis]) => `${etiket}|${Math.round((bitis - Date.now()) / 1000)}`)
        .join(";");

    let hazir = false;
    const yukariGonder = (x) => {
      try {
        yukari.send(typeof x === "string" ? x : JSON.stringify(x));
      } catch {}
    };
    const dilde = o.dil !== "en" ? ` Speak ${DILLER[o.dil]}.` : "";
    const yanitIste = (metin) => {
      s.istekT = Date.now();
      yukariGonder({ type: "response.create", response: { instructions: metin + dilde } });
    };
    /** Uygulamadan gelen bir bilgi: rehber bilir, yanıt istenmez. */
    const bilgiVer = (metin) => yukariGonder({ type: "conversation.item.create", item: { type: "message", role: "user", content: [{ type: "input_text", text: `[App] ${metin}` }] } });
    const T = OKUMALAR[o.okuma];
    const R = REHBERLER[o.rehber];
    const hazirOl = () => {
      if (hazir) return;
      hazir = true;
      gonder({ type: "mantia.hazir", kalan_sn: izin.kalan_sn, model: ayar.model, kare_ms: ayar.kare_ms, kare_esik: ayar.kare_esik, kare_max_ms: ayar.kare_max_ms, oturum_max_sn: ayar.oturum_max_sn });
      if (!o.devam) {
        const ilk = o.okuma === "tarot" && o.cekilen.length ? "Then say their cards are drawn and ask what question they're holding before you turn the first one." : o.okuma === "iching" && o.heksagram ? "Then ask about their question in one sentence and begin reading their hexagram." : T.ilk;
        if (o.hafiza) yanitIste(`Greet the person warmly in one short sentence as ${R.ad}, their Mantia AI guide, like someone you've read for before (no long introduction). If it fits, mention one small thing you remember from an earlier reading. ${ilk}`);
        else yanitIste(`Greet the person in one short sentence and introduce yourself as ${R.ad}, Mantia's AI guide. ${ilk}`);
      } else if (o.uyandi) yanitIste(`The "${o.uyandi}" timer has ended. Tell the person in one sentence and carry on with the reading.`);
      else if (o.dondu != null && o.dondu > 60)
        yanitIste(`The person has come back to continue a reading from ${araYazisi(o.dondu)} ago. Welcome them back warmly in one or two sentences as ${R.ad}, their Mantia AI guide, recall one concrete thing from that reading, and ask what has happened since or what they'd like to look at now.`);
      else if (o.dondu != null) yanitIste("The person has come back to continue this reading. Welcome them back in one short sentence without introducing yourself, recall in a few words where you left off, and carry on.");
    };

    // Bir oturumda sırayla birden çok yukarı bağlantı olabilir (arka plan yenilemesi). Yalnız etkin olan (yukari)
    // istemciyle konuşur; yedekteki yalnız hazır olduğunu, hatasını ve maliyetini bildirir.
    // openrouter.session.cost bağlantı başına birikimli: oturumun maliyeti bağlantıların son değerlerinin toplamı.
    const maliyetIsle = (ws, x) => {
      const c = maliyetBul(x);
      if (c != null) {
        const b = ustBilgi.get(ws);
        if (b) b.maliyet = c;
        let t = 0;
        for (const v of ustBilgi.values()) t += v.maliyet || 0;
        s.kullanim.maliyet_son = +t.toFixed(6);
        s.kullanim.maliyet_toplam = +((s.kullanim.maliyet_toplam || 0) + c).toFixed(6);
      }
      if (!maliyetOrnekKaydedildi) {
        maliyetOrnekKaydedildi = true;
        kaydet(env, "maliyet_ornek", { olay: JSON.stringify(x).slice(0, 800), oturum: o.id });
      }
    };
    const ustMesaj = (ws, e) => {
      if (typeof e.data !== "string") return;
      const d = e.data;
      const etkin = ws === yukari;
      if (d.length > 1500 && d.includes('"response.output_audio.delta"')) {
        if (etkin) {
          s.cikisBayt += d.length;
          gonder(d);
        }
        return;
      }
      let x;
      try { x = JSON.parse(d); } catch { return; }
      if (!etkin) {
        // Yedekteki bağlantı (yeni açılan ya da kapanmakta olan eski): kullanıcıya hiçbir şey gitmez.
        if (x.type === "session.created" || x.type === "session.updated") ustBilgi.get(ws)?.hazir?.();
        else if (x.type === "openrouter.session.cost") maliyetIsle(ws, x);
        else if (x.type === "error") kaydet(env, "model_hata", { kod: x.error?.code, mesaj: x.error?.message, oturum: o.id, yedek: true });
        return;
      }
      s.olay[x.type] = (s.olay[x.type] || 0) + 1;
      switch (x.type) {
        case "session.created":
        case "session.updated":
          hazirOl();
          break;
        case "response.output_audio.delta":
          gonder(d);
          break;
        case "response.created":
          s.yanitta = true;
          s.istekT = 0;
          gonder({ type: "response.created" });
          break;
        case "response.done": {
          s.yanitta = false;
          s.sonYanit = Date.now();
          if (s.simdiki) gecmisEkle("rehber", s.simdiki);
          s.simdiki = "";
          s.yanit++;
          const k = x.response && x.response.usage;
          if (k) topla(s.kullanim, k);
          gonder({ type: "response.done", status: x.response && x.response.status });
          break;
        }
        case "input_audio_buffer.speech_started":
          s.konusuyor = true;
          s.sonKonusma = Date.now();
          gonder({ type: "speech_started" });
          break;
        case "input_audio_buffer.speech_stopped":
          s.konusuyor = false;
          s.sonKonusma = Date.now();
          break;
        case "response.output_audio_transcript.delta":
          // Rehberin sözleri altyazı olarak.
          if (x.delta) {
            if (s.simdiki.length < 600) s.simdiki += String(x.delta);
            gonder({ type: "mantia.altyazi", d: String(x.delta).slice(0, 400) });
          }
          break;
        case "response.function_call_arguments.done": {
          s.sonArac = Date.now();
          let arg = {};
          try { arg = JSON.parse(x.arguments || "{}"); } catch {}
          let cikti = { durum: "tamam" };
          if (x.name === ARAC.yaz) {
            const metin = tekSatir(arg.text, 120);
            gecmisEkle("uyg", `Shown on screen: "${metin}"`);
            gonder({ type: "mantia.arac", ad: "yaz", metin });
            cikti = { durum: "shown" };
          } else if (x.name === ARAC.yakin) {
            gecmisEkle("uyg", "The guide asked for a close-up.");
            gonder({ type: "mantia.arac", ad: "yakin", neden: tekSatir(arg.reason, 120) });
            cikti = { durum: "requested", mesaj: "Ask the person to bring it closer; a sharp photo arrives in a few seconds. Wait briefly until it arrives." };
          } else if (x.name === ARAC.zaman) {
            const dk = Math.max(0.5, Math.min(30, Number(arg.minutes) || 0));
            const etiket = tekSatir(arg.label, 40) || "Timer";
            const bekle = !!arg.wait && dk >= 3;
            s.zamanlar.set(etiket, Date.now() + dk * 60000);
            gecmisEkle("uyg", `Timer "${etiket}" set for ${dk} min${bekle ? "; the guide waits until it ends" : ""}.`);
            gonder({ type: "mantia.arac", ad: "zamanlayici", sn: Math.round(dk * 60), etiket, bekle });
            cikti = bekle
              ? { durum: "set", minutes: dk, wait: true, mesaj: "Tell the person in one sentence that the timer is set and you'll be back when it ends, then stop talking. The app will pause you." }
              : { durum: "set", minutes: dk, wait: false, mesaj: "Tell the person briefly that the timer is set." };
          } else if (x.name === ARAC.sembol) {
            const ad = tekSatir(arg.name, 40);
            if (!ad) cikti = { durum: "invalid", mesaj: "Give the symbol a short name." };
            else if (s.sembol >= 12) cikti = { durum: "full", mesaj: "Twelve symbols are already saved; don't save more." };
            else {
              s.sembol++;
              const anlam = tekSatir(arg.meaning, 160);
              gecmisEkle("uyg", `Symbol saved: ${ad}${anlam ? ` (${anlam})` : ""}.`);
              gonder({ type: "mantia.arac", ad: "sembol", metin: ad, ...(anlam ? { anlam } : {}) });
              cikti = { durum: "saved" };
            }
          } else if (x.name === ARAC.kart) {
            const kart = String(arg.card || "").toLowerCase().trim().replace(/^the-/, "").replace(/\s+/g, "-");
            if (!DESTE.has(kart)) cikti = { durum: "invalid", mesaj: "Unknown card id. Use ids like star, wheel-of-fortune, three-of-cups, knight-of-wands." };
            else if (o.cekilen.length) cikti = { durum: "not_needed", mesaj: "The app drew the cards for this reading; just read them." };
            else {
              s.kart++;
              const k = { kart, ters: !!arg.reversed, pozisyon: KONUM[arg.position] || "" };
              o.kartlar = [...o.kartlar.filter((c) => c.kart !== kart), k].slice(-10);
              gecmisEkle("uyg", `Card saved: ${kartYazisi(k)}.`);
              gonder({ type: "mantia.arac", ad: "kart", kart, ters: k.ters, ...(k.pozisyon ? { pozisyon: k.pozisyon } : {}) });
              cikti = { durum: "saved", card: kartAdi(kart) };
            }
          } else if (x.name === ARAC.cizgi) {
            const deger = Number(arg.value);
            if (![6, 7, 8, 9].includes(deger)) cikti = { durum: "invalid", mesaj: "A line is 6, 7, 8 or 9 (heads 3, tails 2)." };
            else if (o.heksagram) cikti = { durum: "not_needed", mesaj: "The hexagram is already complete; just read it." };
            else if (s.cizgi >= 6) cikti = { durum: "full", mesaj: "All six lines are saved. Wait for the app to send the hexagram; don't name it yourself." };
            else {
              s.cizgi++;
              o.cizgiler += String(deger);
              gecmisEkle("uyg", `Line ${s.cizgi} saved: ${deger}.`);
              gonder({ type: "mantia.arac", ad: "cizgi", deger });
              cikti = s.cizgi === 6
                ? { durum: "saved", line: 6, mesaj: "All six lines are saved. The app is building the hexagram and will send it in a moment; don't name it yourself." }
                : { durum: "saved", line: s.cizgi, mesaj: `Line ${s.cizgi} of 6 saved. Ask for throw ${s.cizgi + 1}.` };
            }
          } else if (x.name === ARAC.bitti) {
            const ozet = kes(arg.summary, 1200);
            if (ozet) {
              s.ozet = true;
              o.bitti = true;
              gecmisEkle("uyg", "The reading was saved to the journal.");
              gonder({ type: "mantia.arac", ad: "bitti", metin: ozet });
            }
            cikti = { durum: "saved", mesaj: "The reading is saved in the person's journal and the app shows it. Don't repeat the summary; answer any follow-up briefly." };
          }
          yukariGonder({ type: "conversation.item.create", item: { type: "function_call_output", call_id: x.call_id, output: JSON.stringify(cikti) } });
          break;
        }
        case "openrouter.session.cost":
          maliyetIsle(ws, x);
          break;
        case "error": {
          const h = x.error || {};
          s.hata = `${h.code || ""} ${h.message || ""}`.slice(0, 300);
          kaydet(env, "model_hata", { kod: h.code, mesaj: h.message, param: h.param, oturum: o.id });
          gonder({ type: "mantia.hata", kod: h.code || "hata", tekrar: !!x.retryable });
          break;
        }
        default:
          break;
      }
    };
    const ustKapandi = (ws, e) => {
      const b = ustBilgi.get(ws);
      if (b) {
        b.kapandi = true;
        b.hazir?.(); // hazırlığı bekleyen yenileme varsa beklemesin
      }
      if (ws !== yukari || s.bitti) return;
      if (e) {
        kaydet(env, "yukari_kapandi", { kod: e.code, neden: e.reason, oturum: o.id, sure: Math.round((Date.now() - s.basla) / 1000), yenileme: s.yenileme });
        bitir("yukari_kapandi", e.code === 1000 ? null : "The connection dropped. Reconnecting…");
      } else bitir("yukari_hata", "The connection dropped. Reconnecting…");
    };
    const ustAc = async () => {
      let r;
      try {
        r = await fetch(`${OR}/alpha/realtime?model=${encodeURIComponent(ayar.model)}`, {
          headers: { Upgrade: "websocket", Authorization: `Bearer ${izin.anahtar}`, "HTTP-Referer": ALAN, "X-Title": "Mantia" },
        });
      } catch (e) {
        r = { status: 0, err: String(e) };
      }
      if (r.status !== 101 || !r.webSocket) {
        let govde = "";
        try { govde = r.text ? (await r.text()).slice(0, 500) : r.err; } catch {}
        return { durum: r.status, govde };
      }
      const ws = r.webSocket;
      ws.accept();
      ustBilgi.set(ws, { maliyet: 0, hazir: null, kapandi: false });
      ws.addEventListener("message", (e) => ustMesaj(ws, e));
      ws.addEventListener("close", (e) => ustKapandi(ws, e));
      ws.addEventListener("error", () => ustKapandi(ws, null));
      return { ws };
    };

    // ---- Arka plan yenilemesi ----
    // Gemini Live her yanıtta bütün konuşma geçmişini yeniden sayar; oturum uzadıkça dakika maliyeti büyür. Her
    // yenile_sn saniyede bir, sessiz bir anda yeni bir bağlantı kısa özet ve aynı okumayla açılır, hazır olunca
    // ses ve görüntü ona geçer, eski kapanır. Kullanıcı kopma duymaz; rehber selamlamadan devam eder.
    const sakin = () => {
      const t = Date.now();
      if (s.yanitta) return false;
      if (s.konusuyor && t - s.sonKonusma < 15000) return false;
      return t - s.sonKonusma > 5000 && t - s.sonYanit > 3500 && t - s.sonArac > 4000 && !(s.istekT && t - s.istekT < 10000);
    };
    const uyu = (ms) => new Promise((c) => setTimeout(c, ms));
    const yenile = async () => {
      const t0 = Date.now();
      const r = await ustAc();
      if (s.bitti) {
        try { r.ws && r.ws.close(1000, "bitti"); } catch {}
        return;
      }
      if (!r.ws) {
        // Açılamadıysa etkin bağlantı sürer; bir dakika sonra yeniden denenir.
        s.ustBasla = Date.now() - Math.max(0, ayar.yenile_sn - 60) * 1000;
        kaydet(env, "yenileme_hata", { oturum: o.id, durum: r.durum, govde: String(r.govde || "").slice(0, 200) });
        return;
      }
      const yeni = r.ws;
      const b = ustBilgi.get(yeni);
      const ozet = ozetYaz();
      yeni.send(JSON.stringify(oturumAyari(o, true, ayar, { zaman: zamanYazisi(), ozet, yenileme: true })));
      await new Promise((c) => {
        b.hazir = c;
        setTimeout(c, 2500); // bazı modeller session.updated göndermeyebilir
      });
      b.hazir = null;
      // Hazırlık sırasında konuşma ya da yanıt başladıysa sakin anı en çok 20 sn bekle.
      const sinir = Date.now() + 20000;
      while (!s.bitti && !b.kapandi && !sakin() && Date.now() < sinir) await uyu(250);
      if (s.bitti || b.kapandi || !sakin()) {
        try { yeni.close(1000, "vazgecildi"); } catch {}
        if (!s.bitti) s.ustBasla = Date.now() - Math.max(0, ayar.yenile_sn - 30) * 1000;
        return;
      }
      const eski = yukari;
      yukari = yeni;
      s.ustBasla = Date.now();
      s.yenileme++;
      s.kullanim.yenileme = s.yenileme;
      // Eski bağlantı son maliyet olayını gönderebilsin diye biraz sonra kapanır.
      zamanlayicilar.push(setTimeout(() => { try { eski.close(1000, "yenilendi"); } catch {} }, 4000));
      kaydet(env, "yenileme", { oturum: o.id, n: s.yenileme, sn: Math.round((Date.now() - s.basla) / 1000), hazirlik_ms: Date.now() - t0, ozet_kr: ozet.length, maliyet: s.kullanim.maliyet_son ?? null });
    };

    const ilkUst = await ustAc();
    if (s.bitti) {
      try { ilkUst.ws && ilkUst.ws.close(1000, "bitti"); } catch {}
      return;
    }
    if (!ilkUst.ws) {
      s.hata = `yukari ${ilkUst.durum} ${ilkUst.govde}`;
      await kaydet(env, "yukari_hata", { durum: ilkUst.durum, govde: ilkUst.govde, model: ayar.model });
      return bitir("yukari_" + ilkUst.durum, "Your guide can't connect right now. Please try again in a moment.");
    }
    yukari = ilkUst.ws;
    s.ustBasla = Date.now();
    yukari.send(JSON.stringify(oturumAyari(o, o.devam, ayar, { uyandi: o.uyandi, zaman: o.zaman, ozet: o.ozet, dondu: o.dondu })));
    // Bazı modeller session.updated göndermeyebilir; kısa süre sonra hazır say.
    zamanlayicilar.push(setTimeout(hazirOl, 1500));

    // Süre ve kota
    const izinliSn = Math.min(izin.kalan_sn, ayar.oturum_max_sn);
    const kotaBiter = izin.kalan_sn <= ayar.oturum_max_sn;
    if (izinliSn > 40) zamanlayicilar.push(setTimeout(() => gonder({ type: "mantia.uyari", kalan_sn: 30, kota: kotaBiter }), (izinliSn - 30) * 1000));
    zamanlayicilar.push(
      setTimeout(() => {
        if (kotaBiter) bitir("kota", izin.plan && izin.plan !== "ucretsiz" ? "You've used this month's live minutes." : "Your free live minutes are used up.");
        else bitir("yenile", null);
      }, izinliSn * 1000)
    );
    zamanlayicilar.push(setInterval(() => { yaz(false); m.canliSinyal(o.cihaz); }, 30000));
    if (ayar.yenile_sn > 0)
      zamanlayicilar.push(
        setInterval(() => {
          if (s.bitti || s.yenileniyor || !hazir) return;
          if (Date.now() - s.ustBasla < ayar.yenile_sn * 1000) return;
          if (izinliSn * 1000 - (Date.now() - s.basla) < 60000) return; // oturum zaten bitmek üzere
          if (!sakin()) return;
          s.yenileniyor = true;
          yenile()
            .catch((e) => kaydet(env, "yenileme_hata", { oturum: o.id, hata: String(e).slice(0, 200) }))
            .finally(() => { s.yenileniyor = false; });
        }, 1000)
      );

    // İstemciden gelenler: yalnız tanınan olaylar yukarı gider.
    sunucu.addEventListener("message", (e) => {
      if (typeof e.data !== "string" || e.data.length > 600000) return;
      let x;
      try { x = JSON.parse(e.data); } catch { return; }
      if (!hazir && x.type !== "ping") return;
      switch (x.type) {
        case "ses":
          if (typeof x.d === "string" && x.d.length < 80000) {
            s.sesBayt += x.d.length * 0.75;
            yukariGonder({ type: "input_audio_buffer.append", audio: x.d });
          }
          break;
        case "kare":
          if (typeof x.d === "string" && x.d.length < 300000) {
            s.kare++;
            yukariGonder({ type: "input_video_buffer.append", video: x.d });
          }
          break;
        case "yakin":
          if (typeof x.d === "string" && x.d.length < 600000) {
            s.yakin++;
            gecmisEkle("uyg", "The person sent a sharp close-up photo.");
            yukariGonder({ type: "conversation.item.create", item: { type: "message", role: "user", content: [{ type: "input_image", image_url: "data:image/jpeg;base64," + x.d }] } });
            yanitIste(T.yakin);
          }
          break;
        case "heksagram": {
          // Uygulama altı çizgiden altıgramı kurdu (rehber altıgramı kendisi adlandırmaz).
          const metin = tekSatir(x.metin, 200);
          if (o.okuma !== "iching" || !/^Hexagram \d{1,2} /.test(metin)) break;
          o.heksagram = metin;
          s.cizgi = 6;
          gecmisEkle("uyg", `The app built the hexagram: ${metin}.`);
          yanitIste(`All six lines are in. The app built the hexagram: ${metin}. Read it now: its name and the image of its two trigrams, the heart of its judgment in plain words, how it speaks to their question, then any changing lines and the second hexagram as the direction things are moving. Never name a different hexagram.`);
          break;
        }
        case "cizgi_sil": {
          // Kullanıcı yanlış kaydedilen son çizgiyi sildi.
          const n = Math.max(0, Math.min(6, parseInt(x.n, 10) || 0));
          s.cizgi = n;
          o.cizgiler = o.cizgiler.slice(0, n);
          o.heksagram = "";
          gecmisEkle("uyg", `The person removed the last line; ${n} line${n === 1 ? "" : "s"} saved now.`);
          yanitIste(`The person removed the last saved line, so ${n} line${n === 1 ? " is" : "s are"} saved now. Say "no problem" briefly and ask them to throw again for line ${n + 1}.`);
          break;
        }
        case "zaman_kur": {
          // Kullanıcı uygulamadan zamanlayıcı kurdu: rehber bilsin (bekleyecekse uygulama birazdan bağlantıyı kapatır).
          const dk = Math.round((Number(x.sn) || 0) / 6) / 10;
          const etiket = tekSatir(x.etiket, 40) || "Timer";
          if (dk > 0) {
            s.zamanlar.set(etiket, Date.now() + Math.round(Number(x.sn)) * 1000);
            gecmisEkle("uyg", `The person set a ${dk} min "${etiket}" timer.`);
            bilgiVer(`The person set a ${dk} minute "${etiket}" timer${x.bekle ? " and paused you until it ends" : ""}.`);
          }
          break;
        }
        case "zaman": {
          const etiket = tekSatir(x.etiket, 40) || "Timer";
          s.zamanlar.delete(etiket);
          gecmisEkle("uyg", `The "${etiket}" timer ended.`);
          yanitIste(`The "${etiket}" timer just ended. Tell the person in one sentence and carry on with the reading.`);
          break;
        }
        case "zaman_sil": {
          const etiket = tekSatir(x.etiket, 40);
          if (etiket) {
            s.zamanlar.delete(etiket);
            gecmisEkle("uyg", `The person cancelled the "${etiket}" timer.`);
            bilgiVer(`The person cancelled the "${etiket}" timer.`);
          }
          break;
        }
        case "ping":
          break;
        case "bitir":
          bitir("istemci_bitirdi");
          break;
      }
    });
  }
}

function topla(hedef, k) {
  const ekle = (yol, v) => {
    if (typeof v === "number") hedef[yol] = (hedef[yol] || 0) + v;
    else if (v && typeof v === "object") for (const [a, b] of Object.entries(v)) ekle(yol ? yol + "." + a : a, b);
  };
  ekle("", k);
}

// ---------- öz test: sunucu içinden gerçek modelle kısa bir okuma ----------
// Yalnız yönetim kanalından: kayit'a tur='iste' {is:"oz_test", tur, rehber, dil, niyet, baglam, kare_url, metin, yakin}.
// Gerçek bir okumanın oturum ayarını (rehber talimatı + araçlar) kurar, bir kare ve bir soru (ses ya da yazı) gönderir.
function testOkumasi(istek) {
  const heksagram = tekSatir(istek.heksagram, 200);
  return {
    okuma: okumaKodu(istek.tur),
    rehber: rehberKodu(istek.rehber),
    dil: dilKodu(istek.dil),
    niyet: tekSatir(istek.niyet, 240),
    baglam: kes(istek.baglam, 2400),
    acilim: istek.acilim === "tek" ? "tek" : "uclu",
    cekilen: kartlariOku(istek.cekilen),
    kartlar: kartlariOku(istek.kartlar),
    heksagram: /^Hexagram \d{1,2} /.test(heksagram) ? heksagram : "",
    cizgiler: String(istek.cizgiler || "").replace(/[^6-9]/g, "").slice(0, 6),
    semboller: tekSatir(istek.semboller, 400),
    bitti: false,
    uyandi: "",
    zaman: "",
  };
}

async function ozTest(env, istek) {
  const m = merkez(env);
  const anahtar = await m.anahtar();
  if (!anahtar) return { ok: false, neden: "anahtar yok" };
  const ayar = await m.ayarlar();
  const model = istek.model || ayar.model;
  const o = testOkumasi(istek);
  const once = await m.anahtarDurumu();
  const t0 = Date.now();
  const sonuc = { model, okuma: o.okuma, rehber: o.rehber, dil: o.dil, olaylar: {}, ilkSesMs: null, sesBayt: 0, araclar: [], hatalar: [] };
  // Test dosyaları depodan ya da (yalnız bu iki alan adından) imzalı bir adresten gelir.
  const izinli = (u) => typeof u === "string" && /^https:\/\/(openrouter\.ai|raw\.githubusercontent\.com)\//.test(u);
  const al = (u) => fetch(u).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null);
  const [kare, soruHam] = await Promise.all([
    istek.kare === false ? null : al(izinli(istek.kare_url) ? istek.kare_url : KAYNAK + "/deneme/girdi/" + (istek.kare || "fincan.jpg")),
    istek.soru === false || !izinli(istek.ses_url) ? null : al(istek.ses_url),
  ]);
  const soru = soruHam ? pcm16k(soruHam, +istek.ses_hz || 16000) : null;
  sonuc.girdi = { kareBayt: kare ? kare.byteLength : 0, soruSn: soru ? +(soru.byteLength / 32000).toFixed(2) : 0 };
  const b64 = (ab) => {
    const u = new Uint8Array(ab);
    let s = "";
    for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
    return btoa(s);
  };
  const r = await fetch(`${OR}/alpha/realtime?model=${encodeURIComponent(model)}`, { headers: { Upgrade: "websocket", Authorization: `Bearer ${anahtar}`, "HTTP-Referer": ALAN, "X-Title": "Mantia test" } });
  if (r.status !== 101) return { ok: false, durum: r.status, govde: (await r.text()).slice(0, 800) };
  const ws = r.webSocket;
  ws.accept();
  const cikis = [];
  let bittiCoz;
  const bitti = new Promise((c) => (bittiCoz = c));
  let yanitSayisi = 0;
  const hedefYanit = istek.yanit || 1;
  ws.addEventListener("message", (e) => {
    let x;
    try { x = JSON.parse(e.data); } catch { return; }
    sonuc.olaylar[x.type] = (sonuc.olaylar[x.type] || 0) + 1;
    if (x.type === "response.output_audio.delta") {
      if (sonuc.ilkSesMs === null) sonuc.ilkSesMs = Date.now() - sonuc.sorudanSonra;
      const bin = atob(x.delta);
      const u = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      cikis.push(u);
      sonuc.sesBayt += u.length;
    } else if (x.type === "response.output_audio_transcript.delta" && typeof x.delta === "string") {
      sonuc.altyazi = (sonuc.altyazi || "") + x.delta;
    } else if (x.type === "response.done") {
      sonuc.kullanim = sonuc.kullanim || {};
      if (x.response && x.response.usage) topla(sonuc.kullanim, x.response.usage);
      sonuc.durumlar = (sonuc.durumlar || []).concat(x.response && x.response.status);
      yanitSayisi++;
      if (yanitSayisi >= hedefYanit) bittiCoz();
    } else if (x.type === "response.function_call_arguments.done") {
      sonuc.araclar.push({ ad: x.name, arg: x.arguments });
      ws.send(JSON.stringify({ type: "conversation.item.create", item: { type: "function_call_output", call_id: x.call_id, output: JSON.stringify({ status: "ok" }) } }));
    } else if (x.type === "error") {
      sonuc.hatalar.push(x.error);
    }
  });
  const ozAyar = istek.ses ? { ...ayar, ses: String(istek.ses).slice(0, 40) } : ayar;
  ws.send(JSON.stringify(oturumAyari(o, false, ozAyar)));
  await new Promise((c) => setTimeout(c, 800));
  if (kare) ws.send(JSON.stringify({ type: "input_video_buffer.append", video: b64(kare) }));
  if (istek.yakin && kare) ws.send(JSON.stringify({ type: "conversation.item.create", item: { type: "message", role: "user", content: [{ type: "input_image", image_url: "data:image/jpeg;base64," + b64(kare) }] } }));
  sonuc.sorudanSonra = Date.now();
  if (soru) {
    // 100 ms'lik parçalar, gerçek zamanlıya yakın hızda; sonra 1,2 sn sessizlik.
    const u = new Uint8Array(soru);
    for (let i = 0; i < u.length; i += 3200) {
      ws.send(JSON.stringify({ type: "input_audio_buffer.append", audio: b64(u.subarray(i, i + 3200)) }));
      await new Promise((c) => setTimeout(c, 60));
    }
    const sessiz = b64(new Uint8Array(3200));
    for (let i = 0; i < 14; i++) {
      ws.send(JSON.stringify({ type: "input_audio_buffer.append", audio: sessiz }));
      await new Promise((c) => setTimeout(c, 90));
    }
    sonuc.sorudanSonra = Date.now();
  } else {
    // Yazılı soru kullanıcı mesajı olarak gider; rehber talimatı (oturum ayarı) yerinde kalır.
    ws.send(JSON.stringify({ type: "conversation.item.create", item: { type: "message", role: "user", content: [{ type: "input_text", text: istek.metin || "Hi, my cup is ready. What do you see?" }] } }));
    ws.send(JSON.stringify({ type: "response.create" }));
  }
  await Promise.race([bitti, new Promise((c) => setTimeout(c, istek.bekle || 25000))]);
  sonuc.sureMs = Date.now() - t0;
  try { ws.close(1000, "test"); } catch {}
  // Rehberin sesini yazıya çevir (yalnız test için). Modelin kendi altyazısı geldiyse ayrıca çevrilmez (istek.stt verilirse çevrilir).
  if (sonuc.sesBayt > 0 && (!sonuc.altyazi || istek.stt)) {
    let toplam = 0;
    cikis.forEach((p) => (toplam += p.length));
    const wav = new Uint8Array(44 + toplam);
    const dv = new DataView(wav.buffer);
    const yazS = (o, s) => [...s].forEach((c, i) => dv.setUint8(o + i, c.charCodeAt(0)));
    yazS(0, "RIFF"); dv.setUint32(4, 36 + toplam, true); yazS(8, "WAVE"); yazS(12, "fmt ");
    dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true); dv.setUint32(24, 24000, true);
    dv.setUint32(28, 48000, true); dv.setUint16(32, 2, true); dv.setUint16(34, 16, true); yazS(36, "data"); dv.setUint32(40, toplam, true);
    let p = 44;
    cikis.forEach((c) => { wav.set(c, p); p += c.length; });
    sonuc.sesSn = +(toplam / 48000).toFixed(1);
    try {
      const st = await fetch(OR + "/v1/audio/transcriptions", {
        method: "POST",
        headers: { Authorization: `Bearer ${anahtar}`, "Content-Type": "application/json" },
        body: JSON.stringify({ model: istek.stt || "openai/whisper-large-v3", input_audio: { data: b64(wav.buffer), format: "wav" }, language: o.dil.slice(0, 2) }),
      });
      const j = await st.json().catch(() => ({}));
      sonuc.yazi = j.text || JSON.stringify(j).slice(0, 300);
      sonuc.sttMaliyet = j.usage && j.usage.cost;
    } catch (e) {
      sonuc.yazi = "STT hata " + String(e);
    }
  }
  await new Promise((c) => setTimeout(c, 4000));
  const sonra = await m.anahtarDurumu();
  sonuc.maliyet = once.kullanim != null && sonra.kullanim != null ? +(sonra.kullanim - once.kullanim).toFixed(5) : null;
  sonuc.ok = sonuc.sesBayt > 0;
  delete sonuc.sorudanSonra;
  return sonuc;
}

// ---------- Uzun okuma denemesi (yalnız yönetim kanalından) ----------
// Gerçek oturum yolundan (Oturum DO, arka plan yenilemesi dahil) geçen tarayıcısız bir istemci. Kareler kare_ms'de bir,
// mikrofon sesi 100 ms'lik parçalarla gerçek zamanlı akar; aralık_sn'de bir önceden seslendirilmiş bir soru sorulur.
// Rehberin sesi çalarken (kulaklıksız uygulama gibi) ses gönderilmez. Amaç: sık konuşmalı uzun bir okumada dakika
// maliyetini ve yenilemenin etkisini ölçmek. Cron çağrısı en çok 15 dk sürebildiği için deneme en çok 13 dk.
async function uzunTest(env, istek) {
  const m = merkez(env);
  const ayar = await m.ayarlar();
  const dk = Math.min(13, Math.max(1, Number(istek.dk) || 10));
  const aralikMs = Math.max(15, Number(istek.aralik_sn) || 45) * 1000;
  const izinli = (u) => typeof u === "string" && /^https:\/\/(openrouter\.ai|raw\.githubusercontent\.com)\//.test(u);
  const al = (u) => fetch(u).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null);
  const b64 = (ab) => {
    const u = ab instanceof Uint8Array ? ab : new Uint8Array(ab);
    let t = "";
    for (let i = 0; i < u.length; i += 0x8000) t += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
    return btoa(t);
  };
  const kareler = [];
  for (const u of (istek.kareler || []).slice(0, 6)) {
    const ab = izinli(u) ? await al(u) : null;
    if (ab) kareler.push(b64(ab));
  }
  const sorular = [];
  for (const u of (istek.sorular || []).slice(0, 20)) {
    const ab = izinli(u) ? await al(u) : null;
    if (ab) sorular.push(new Uint8Array(pcm16k(ab, Number(istek.ses_hz) || 24000)));
  }
  const sonuc = {
    dk, aralik_sn: aralikMs / 1000, yenile_sn: istek.yenile_sn ?? ayar.yenile_sn, model: istek.model || ayar.model, okuma: okumaKodu(istek.tur), rehber: rehberKodu(istek.rehber),
    kareSayisi: kareler.length, soruSayisi: sorular.length, kare: 0, soru: 0, yakin: 0, yanit: 0, sesSn: 0, ilkSesMs: [], araclar: {}, olaylar: {}, hatalar: [], durdu: null,
  };
  if (!kareler.length || !sorular.length) return { ...sonuc, ok: false, neden: "girdi yok" };
  const once = await m.anahtarDurumu();
  const id = env.OTURUM.newUniqueId();
  const u = new URL(ALAN + "/api/canli");
  u.searchParams.set("cihaz", "oztest-" + rastgele(18).replace(/[^a-zA-Z0-9]/g, "x"));
  u.searchParams.set("tur", sonuc.okuma);
  u.searchParams.set("rehber", sonuc.rehber);
  u.searchParams.set("dil", dilKodu(istek.dil));
  if (istek.niyet) u.searchParams.set("niyet", tekSatir(istek.niyet, 240));
  if (istek.baglam) u.searchParams.set("baglam", kes(istek.baglam, 2400));
  if (istek.cekilen) u.searchParams.set("cekilen", String(istek.cekilen));
  u.searchParams.set("platform", "oztest");
  u.searchParams.set("_ip", "oztest");
  u.searchParams.set("_id", id.toString());
  if (istek.yenile_sn != null) u.searchParams.set("_yenile", String(istek.yenile_sn));
  if (istek.model) u.searchParams.set("_model", String(istek.model));
  const r = await env.OTURUM.get(id).fetch(new Request(u.toString(), { headers: { Upgrade: "websocket" } }));
  const ws = r.webSocket;
  if (!ws) return { ...sonuc, ok: false, neden: "websocket yok", durum: r.status };
  ws.accept();
  const gonder = (x) => {
    try { ws.send(JSON.stringify(x)); } catch {}
  };
  let hazirCoz, kapandiCoz;
  const hazir = new Promise((c) => (hazirCoz = c));
  const kapandi = new Promise((c) => (kapandiCoz = c));
  let kareMs = Number(istek.kare_ms) || 0;
  let calmaBitis = 0; // rehberin sesi uygulamada bu ana kadar çalar (24 kHz PCM16)
  let sonYanitBitti = 0;
  let soruT = 0; // son sorunun bittiği an
  let ilkSesBekle = false;
  let kareNo = 0;
  ws.addEventListener("message", (e) => {
    let x;
    try { x = JSON.parse(e.data); } catch { return; }
    sonuc.olaylar[x.type] = (sonuc.olaylar[x.type] || 0) + 1;
    const t = Date.now();
    if (x.type === "mantia.hazir") {
      if (!kareMs) kareMs = Number(x.kare_ms) || 2500;
      hazirCoz(x);
    } else if (x.type === "response.output_audio.delta" && typeof x.delta === "string") {
      const sn = (x.delta.length * 0.75) / 48000;
      sonuc.sesSn += sn;
      calmaBitis = Math.max(calmaBitis, t) + sn * 1000;
      if (ilkSesBekle && soruT) {
        sonuc.ilkSesMs.push(t - soruT);
        ilkSesBekle = false;
      }
    } else if (x.type === "response.done") {
      sonuc.yanit++;
      sonYanitBitti = t;
    } else if (x.type === "mantia.arac") {
      sonuc.araclar[x.ad] = (sonuc.araclar[x.ad] || 0) + 1;
      // Uygulama gibi: yakın çekim isteğine 3 sn geri sayımdan sonra net bir kare gider.
      if (x.ad === "yakin") setTimeout(() => { sonuc.yakin++; gonder({ type: "yakin", d: kareler[kareNo % kareler.length] }); }, 3000);
    } else if (x.type === "mantia.durdu") {
      sonuc.durdu = { kod: x.kod, neden: x.neden || null, sn: Math.round((t - (sonuc.basla || t)) / 1000) };
    } else if (x.type === "error") {
      sonuc.hatalar.push(String(JSON.stringify(x.error || x)).slice(0, 200));
    }
  });
  ws.addEventListener("close", () => kapandiCoz());
  const ilk = await Promise.race([hazir, kapandi.then(() => null), new Promise((c) => setTimeout(() => c(null), 20000))]);
  if (!ilk) {
    try { ws.close(1000, "test"); } catch {}
    return { ...sonuc, ok: false, neden: "hazır gelmedi" };
  }
  sonuc.basla = Date.now();
  const bitis = sonuc.basla + dk * 60000;
  const sessiz = new Uint8Array(3200);
  let soru = null; // { veri, i }
  let soruNo = 0;
  let sonrakiSoru = sonuc.basla + 4000;
  await new Promise((coz) => {
    const kareZ = setInterval(() => {
      if (sonuc.durdu) return;
      sonuc.kare++;
      gonder({ type: "kare", d: kareler[kareNo++ % kareler.length] });
    }, kareMs);
    const sesZ = setInterval(() => {
      const t = Date.now();
      if (sonuc.durdu || t >= bitis) {
        clearInterval(sesZ);
        clearInterval(kareZ);
        coz();
        return;
      }
      if (t < calmaBitis) return; // rehber konuşurken mikrofon gönderilmez
      if (!soru && t >= sonrakiSoru && t - sonYanitBitti > 2000) {
        soru = { veri: sorular[soruNo++ % sorular.length], i: 0 };
        sonuc.soru++;
      }
      if (soru) {
        gonder({ type: "ses", d: b64(soru.veri.subarray(soru.i, soru.i + 3200)) });
        soru.i += 3200;
        if (soru.i >= soru.veri.length) {
          soru = null;
          soruT = Date.now();
          ilkSesBekle = true;
          sonrakiSoru = soruT + aralikMs;
        }
      } else gonder({ type: "ses", d: b64(sessiz) });
    }, 100);
  });
  sonuc.sureSn = Math.round((Date.now() - sonuc.basla) / 1000);
  if (!sonuc.durdu) gonder({ type: "bitir" });
  await Promise.race([kapandi, new Promise((c) => setTimeout(c, 10000))]);
  try { ws.close(1000, "test"); } catch {}
  await new Promise((c) => setTimeout(c, 8000)); // maliyet ve oturum kaydı otursun
  const satir = await env.DB.prepare("SELECT sure_sn, kare, yakin, ses_sn, yanit, kullanim, kapanis FROM oturum WHERE id = ?").bind(id.toString()).first().catch(() => null);
  let k = {};
  try { k = JSON.parse((satir && satir.kullanim) || "{}"); } catch {}
  const sonra = await m.anahtarDurumu();
  const ilkSes = sonuc.ilkSesMs.slice().sort((a, b) => a - b);
  return {
    ...sonuc,
    ok: true,
    oturum: id.toString(),
    kapanis: satir ? satir.kapanis : null,
    oturumSn: satir ? satir.sure_sn : null,
    oturumYanit: satir ? satir.yanit : null,
    yenileme: k.yenileme || 0,
    maliyet: k.maliyet_son ?? null,
    anahtarFark: once.kullanim != null && sonra.kullanim != null ? +(sonra.kullanim - once.kullanim).toFixed(5) : null,
    dakikaMaliyet: k.maliyet_son != null && satir && satir.sure_sn ? +((k.maliyet_son / satir.sure_sn) * 60).toFixed(4) : null,
    ilkSesMs: ilkSes.length ? { orta: ilkSes[Math.floor(ilkSes.length / 2)], en_cok: ilkSes[ilkSes.length - 1], n: ilkSes.length } : null,
    sesSn: Math.round(sonuc.sesSn),
  };
}

async function getir(env, istek) {
  const r = await fetch(istek.url);
  const ab = await r.arrayBuffer();
  const u = new Uint8Array(ab);
  let s = "";
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
  s = btoa(s);
  const ad = String(istek.ad || "dosya").replace(/[^\w.-]/g, "").slice(0, 40);
  const PARCA = 1500000;
  let n = 0;
  for (let i = 0; i < s.length; i += PARCA, n++) await env.DB.prepare("INSERT INTO kayit (zaman, tur, veri) VALUES (?, ?, ?)").bind(Date.now(), `getir:${ad}:${n}`, s.slice(i, i + PARCA)).run();
  await kaydet(env, "getir_bitti", { ad, http: r.status, tur: r.headers.get("content-type"), bayt: ab.byteLength, parca: n });
}

// Ham PCM16 ya da WAV verisini 16 kHz tek kanal PCM16'ya çevirir (doğrusal ara değer).
function pcm16k(ab, hz) {
  let veri = ab;
  const v = new DataView(ab);
  if (ab.byteLength > 44 && v.getUint32(0, false) === 0x52494646) {
    hz = v.getUint32(24, true);
    let i = 12;
    while (i + 8 <= ab.byteLength) {
      const ad = v.getUint32(i, false), boy = v.getUint32(i + 4, true);
      if (ad === 0x64617461) { veri = ab.slice(i + 8, i + 8 + boy); break; }
      i += 8 + boy + (boy & 1);
    }
  }
  const g = new Int16Array(veri, 0, veri.byteLength >> 1);
  if (hz === 16000) return veri.slice(0, g.length * 2);
  const oran = hz / 16000, n = Math.floor(g.length / oran), c = new Int16Array(n);
  for (let i = 0; i < n; i++) {
    const x = i * oran, j = Math.floor(x), f = x - j, a = g[j] || 0, b = j + 1 < g.length ? g[j + 1] : a;
    c[i] = Math.round(a + (b - a) * f);
  }
  return c.buffer;
}

// ---------- çeviri: OpenRouter toplu istekleriyle (Batch API) arayüz dilleri ----------
// Yalnız yönetim kanalından başlar: kayit'a tur='iste' {is:"ceviri", diller:[...]} yazılır. Kaynak, uygulamanın İngilizce
// metinleri (uygulama/src/diller/kaynak.json, araclar/metinler.mjs üretir); daldan (KAYNAK) okunur. Sonuçlar ceviri_cikti
// tablosunda depodaki yoluyla durur; GitHub iş akışı /ceviri/liste ve /ceviri/dosya'dan indirip dala yazar. Çeviriler
// herkese açık arayüz metinleri olduğu için bu iki uç gizli değildir; yalnız okur.
const CEVIRI_MODEL = "google/gemini-3.8-flash";
const CEVIRI_TALIMAT = (dil) =>
  `You localize the user interface of Mantia, an astrology and live reading app (coffee cup, tea leaves, tarot, I Ching, birth charts), from English into ${dil}. ` +
  'Input: {"metinler":[{"k":"<English source>","n":"<optional note>"}]}. Output: {"<English source exactly as given>": <translation>} for every item. ' +
  "Keep UI strings about as short as the source and keep sentence case. If a placeholder {0} is a count of things, the translation is an object with the CLDR plural categories that language needs " +
  '(English {"one":"{0} card","other":"{0} cards"}; Russian one/few/many/other; Japanese only {"other":...}); otherwise a plain string. ' +
  'A source without a placeholder is always a plain string with no placeholders, even if it starts with a number (for example "1 reading" is a plain string). ' +
  "Glossary: Mantia, Plus, Pro, Mantia Plus and Mantia Pro stay as they are; Placidus stays as it is; the guide names Selene, Orion and Nova stay. Use the established astrology terms of the target language for signs, planets, houses, aspects (conjunction, trine, square...), Ascendant, Midheaven, retrograde, transit, nakshatra, dasha, BaZi, Day Master, Nine Star Ki and Life Path; tarot card names as published in that language; I Ching hexagram names in their usual translation. " +
  "Register: the warm, calm voice of a popular consumer app in that language (informal 'you' where natural: German du, French tu, Spanish tú, Dutch je, Turkish sen; Japanese polite です/ます; Korean 해요체). Turkish: a reading is 'okuma', the guide is 'rehber', the journal is 'defter', the coffee cup is 'kahve fincanı'; Palm reading is 'El falı'. Readings are for reflection and entertainment; never sound fearful or certain. " +
  "Return ONLY one JSON object. Never add, drop or merge information. Keep numbers, placeholders like {0} and line breaks exactly.";
const CEVIRI_PARCA = 120;
const CEVIRI_GRUP = 40;
const ceviriDilleri = (x) => (Array.isArray(x) && x.length ? x : Object.keys(DILLER)).filter((d) => d !== "en" && DILLER[d]);
/** Çeviri yer tutucuları kaynakla uyuşmalı: düz metinde hepsi bulunur, hiçbir biçimde fazlası olmaz; çoğul nesne yalnız
 * kaynakta {0} varsa. Uyuşmayan çeviri eksik sayılır ve sonraki turda yeniden çevrilir ("1 reading" → "{0} Lesung" olmasın). */
function ceviriGecerli(k, v) {
  const yt = new Set(String(k).match(/\{\d+\}/g) || []);
  const fazlaYok = (x) => (x.match(/\{\d+\}/g) || []).every((y) => yt.has(y));
  if (typeof v === "string") return !!v.trim() && fazlaYok(v) && [...yt].every((y) => v.includes(y));
  if (!v || typeof v !== "object" || typeof v.other !== "string" || !yt.has("{0}")) return false;
  return Object.values(v).every((x) => typeof x === "string" && !!x.trim() && fazlaYok(x));
}

async function ceviriKaynak() {
  const r = await fetch(KAYNAK + "/uygulama/src/diller/kaynak.json", { cf: { cacheTtl: 30, cacheEverything: true } });
  if (!r.ok) throw new Error("kaynak.json alınamadı " + r.status);
  return r.json();
}
async function ceviriSozluk(dil) {
  const r = await fetch(`${KAYNAK}/uygulama/src/diller/${dil}.json`, { cf: { cacheTtl: 30, cacheEverything: true } });
  return r.ok ? await r.json().catch(() => ({})) : {};
}
function ceviriParcalari(metinler) {
  const parcalar = [];
  for (let i = 0; i < metinler.length; i += CEVIRI_PARCA) parcalar.push({ metinler: metinler.slice(i, i + CEVIRI_PARCA) });
  return parcalar;
}
const ceviriGovde = (dil, parca) => ({
  messages: [
    { role: "system", content: CEVIRI_TALIMAT(DILLER[dil] || dil) },
    { role: "user", content: JSON.stringify(parca) },
  ],
  response_format: { type: "json_object" },
  reasoning: { effort: "low" },
  // Toplu istekte OpenRouter tahmini max_tokens üzerinden yapar; tavan gerçek çıktının ~2 katı tutulur.
  max_tokens: 16000,
});
const orBaslik = (anahtar) => ({ Authorization: "Bearer " + anahtar, "Content-Type": "application/json", "HTTP-Referer": ALAN, "X-Title": "Mantia" });

// Yeni toplu çeviri: her dilin eksik metinleri parçalar hâlinde. Bir toplu istek en çok ~5 MB / 900 istek. OpenRouter toplu
// isteğin tahmini maliyetini anahtarın sınırından düşer; aynı anahtar canlı okumayı da taşıdığı için büyük işler dil grupları
// hâlinde, biri bitince öteki gönderilir (ceviri_sira).
async function ceviriBaslat(env, istek) {
  const anahtar = await merkez(env).anahtar();
  if (!anahtar) return { ok: false, neden: "anahtar yok" };
  const tumu = ceviriDilleri(istek.diller);
  const grupBoyu = Math.max(1, Number(istek.grup) || CEVIRI_GRUP);
  const diller = tumu.slice(0, grupBoyu);
  if (tumu.length > grupBoyu)
    await env.DB.prepare("INSERT INTO kayit (zaman, tur, veri) VALUES (?, 'ceviri_sira', ?)").bind(Date.now(), JSON.stringify({ ...istek, diller: tumu.slice(grupBoyu) })).run();
  const kaynak = await ceviriKaynak();
  const istekler = [];
  for (const dil of diller) {
    // Yalnız hedef sözlükte eksik olanlar gider (artımlı); hepsi: true ise baştan.
    const var_ = istek.hepsi ? {} : await ceviriSozluk(dil);
    const eksik = (kaynak.metinler || []).filter((m) => !(m.k in var_) || !ceviriGecerli(m.k, var_[m.k]));
    ceviriParcalari(eksik).forEach((p, i) => istekler.push({ custom_id: `arayuz|${dil}|${i}`, body: ceviriGovde(dil, p) }));
  }
  if (!istekler.length) return { ok: true, neden: "çevrilecek metin yok", diller };
  const sonuc = [];
  let grup = [];
  let boyut = 0;
  const gonder = async () => {
    if (!grup.length) return;
    const r = await fetch(`${OR}/v1/batches`, {
      method: "POST",
      headers: orBaslik(anahtar),
      body: JSON.stringify({ endpoint: "/v1/chat/completions", model: istek.model || CEVIRI_MODEL, requests: grup }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.id) {
      sonuc.push({ ok: false, durum: r.status, govde: JSON.stringify(j).slice(0, 600) });
    } else {
      const d = [...new Set(grup.map((x) => x.custom_id.split("|")[1]))];
      // Bu dillerin önceki işlerden kalan parçaları silinir. ceviriKur saklanan bütün parçaları dalın sözlüğünün üstüne
      // yazdığı için eski bir parça sözlükte elle düzeltilmiş çeviriyi geri alıyordu (21 Ara: Türkçe "Gün Efendisi"
      // yeniden "Day Master", "İyi günler" yeniden "Tünaydın" olmuştu). Dalın sözlüğü bu çevirileri zaten taşır.
      await env.DB.batch(d.map((dil) => env.DB.prepare("DELETE FROM ceviri_parca WHERE anahtar LIKE ?").bind(`arayuz|${dil}|%`)));
      await env.DB.prepare("INSERT OR REPLACE INTO ceviri_is (id, tur, diller, durum, zaman, istek) VALUES (?, 'arayuz', ?, ?, ?, ?)")
        .bind(j.id, d.join(","), j.status || "validating", Date.now(), grup.length).run();
      sonuc.push({ ok: true, id: j.id, istek: grup.length, diller: d.length });
    }
    grup = [];
    boyut = 0;
  };
  for (const x of istekler) {
    const b = JSON.stringify(x).length;
    if (grup.length >= 900 || boyut + b > 5e6) await gonder();
    grup.push(x);
    boyut += b;
  }
  await gonder();
  return { ok: sonuc.every((s) => s.ok), istek: istekler.length, toplu: sonuc };
}

// Model yanıtından JSON (bazen ```json çitiyle gelir).
function jsonAyikla(metin) {
  if (typeof metin !== "string") return null;
  const s = metin.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  try {
    return JSON.parse(s);
  } catch {
    const a = s.indexOf("{");
    const b = s.lastIndexOf("}");
    try {
      return a >= 0 && b > a ? JSON.parse(s.slice(a, b + 1)) : null;
    } catch {
      return null;
    }
  }
}
const yanitMetni = (govde) =>
  govde?.choices?.[0]?.message?.content ??
  govde?.output?.find?.((o) => o.type === "message")?.content?.find?.((p) => p.type === "output_text")?.text ??
  null;

// Cron: bekleyen toplu istekleri yoklar; biteni indirir, parçaları saklar, dillerin dosyalarını kurar.
async function ceviriTakip(env) {
  const r = await env.DB.prepare("SELECT id, diller FROM ceviri_is WHERE durum NOT IN ('bitti', 'failed', 'expired', 'cancelled') ORDER BY zaman LIMIT 1").all();
  const is = (r.results || [])[0];
  if (!is) {
    // Süren toplu istek yoksa sıradaki dil grubunu gönderir.
    const s = await env.DB.prepare("SELECT rowid, veri FROM kayit WHERE tur = 'ceviri_sira' ORDER BY zaman LIMIT 1").first();
    if (!s) return null;
    await env.DB.prepare("UPDATE kayit SET tur = 'ceviri_sira_alindi' WHERE rowid = ?").bind(s.rowid).run();
    let istek = {};
    try { istek = JSON.parse(s.veri); } catch {}
    return { durum: "sıradaki", ...(await ceviriBaslat(env, istek)) };
  }
  const anahtar = await merkez(env).anahtar();
  if (!anahtar) return null;
  const b = await fetch(`${OR}/v1/batches/${is.id}`, { headers: orBaslik(anahtar) });
  const j = await b.json().catch(() => ({}));
  const durum = j.status || "bilinmiyor";
  if (!["completed", "cancelled"].includes(durum)) {
    await env.DB.prepare("UPDATE ceviri_is SET durum = ?, sayac = ? WHERE id = ?").bind(durum, JSON.stringify(j.request_counts || j.counts || {}), is.id).run();
    return { id: is.id, durum };
  }
  let imlec = null;
  let alinan = 0;
  let hatali = 0;
  for (let sayfa = 0; sayfa < 200; sayfa++) {
    const u = new URL(`${OR}/v1/batches/${is.id}/results`);
    u.searchParams.set("limit", "100");
    if (imlec) u.searchParams.set("cursor", imlec);
    const s = await fetch(u, { headers: orBaslik(anahtar) });
    if (s.status === 409) return { id: is.id, durum: "sonuç hazırlanıyor" };
    const sj = await s.json().catch(() => ({}));
    const satirlar = sj.data || sj.results || [];
    const yaz = [];
    for (const x of satirlar) {
      const icerik = jsonAyikla(yanitMetni(x.response?.body));
      if (!icerik) {
        hatali++;
        continue;
      }
      yaz.push(env.DB.prepare("INSERT OR REPLACE INTO ceviri_parca (anahtar, veri, zaman) VALUES (?, ?, ?)").bind(x.custom_id, JSON.stringify(icerik), Date.now()));
    }
    for (let i = 0; i < yaz.length; i += 50) await env.DB.batch(yaz.slice(i, i + 50));
    alinan += yaz.length;
    imlec = sj.next_cursor || null;
    if (!imlec || !satirlar.length) break;
  }
  const kur = await ceviriKur(env, is.diller.split(","));
  await env.DB.prepare("UPDATE ceviri_is SET durum = 'bitti', bitis = ?, maliyet = ?, sayac = ? WHERE id = ?")
    .bind(Date.now(), j.usage?.cost ?? null, JSON.stringify({ alinan, hatali, eksik: kur.eksik.length }), is.id).run();
  return { id: is.id, durum: "bitti", alinan, hatali, maliyet: j.usage?.cost ?? null, eksik: kur.eksik.slice(0, 40) };
}

// Saklanan parçalardan dillerin sözlüklerini kurar (var olan sözlüğün üstüne). Eksik kalanlar İngilizce kalır ve listelenir.
async function ceviriKur(env, diller) {
  const kaynak = await ceviriKaynak();
  const kume = new Set((kaynak.metinler || []).map((m) => m.k));
  const eksik = [];
  for (const dil of ceviriDilleri(diller)) {
    const r = await env.DB.prepare("SELECT anahtar, veri FROM ceviri_parca WHERE anahtar LIKE ?").bind(`arayuz|${dil}|%`).all();
    const parca = new Map((r.results || []).map((x) => [Number(x.anahtar.split("|")[2]), JSON.parse(x.veri)]));
    const sozluk = Object.fromEntries(Object.entries(await ceviriSozluk(dil)).filter(([k, v]) => ceviriGecerli(k, v)));
    for (const p of [...parca.keys()].sort((a, b) => a - b))
      for (const [k, v] of Object.entries(parca.get(p) || {}))
        if (kume.has(k) && ceviriGecerli(k, v)) sozluk[k] = v;
    for (const m of kaynak.metinler || []) if (!(m.k in sozluk)) eksik.push(`${dil}|${m.k.slice(0, 40)}`);
    const veri = Object.fromEntries(Object.entries(sozluk).filter(([k]) => kume.has(k)).sort(([a], [b]) => (a < b ? -1 : 1)));
    await env.DB.prepare("INSERT OR REPLACE INTO ceviri_cikti (yol, veri, zaman) VALUES (?, ?, ?)").bind(`uygulama/src/diller/${dil}.json`, JSON.stringify(veri, null, 1), Date.now()).run();
  }
  return { eksik };
}

// Tek parçayı toplu istek beklemeden yeniden çevirir (eksik kalanlar için), sonra o dilin sözlüğünü yeniden kurar.
async function ceviriTekrar(env, istek) {
  const anahtar = await merkez(env).anahtar();
  if (!anahtar) return { ok: false, neden: "anahtar yok" };
  const dil = istek.dil;
  if (!DILLER[dil] || dil === "en") return { ok: false, neden: "dil" };
  const kaynak = await ceviriKaynak();
  const var_ = istek.hepsi ? {} : await ceviriSozluk(dil);
  const parcalar = ceviriParcalari((kaynak.metinler || []).filter((m) => !(m.k in var_)));
  const sira = Array.isArray(istek.parcalar) ? istek.parcalar : parcalar.map((_, i) => i);
  const sonuc = [];
  await Promise.all(
    sira.filter((i) => parcalar[i]).map(async (i) => {
      const r = await fetch(`${OR}/v1/chat/completions`, {
        method: "POST",
        headers: orBaslik(anahtar),
        body: JSON.stringify({ model: istek.model || CEVIRI_MODEL, ...ceviriGovde(dil, parcalar[i]) }),
      });
      const j = await r.json().catch(() => ({}));
      const icerik = jsonAyikla(yanitMetni(j));
      // Artımlı çeviride parça numaraları her seferinde yeniden sayılır: tekrar parçaları ayrı anahtarla saklanır.
      if (icerik) await env.DB.prepare("INSERT OR REPLACE INTO ceviri_parca (anahtar, veri, zaman) VALUES (?, ?, ?)").bind(`arayuz|${dil}|${1000 + i}`, JSON.stringify(icerik), Date.now()).run();
      sonuc.push({ parca: i, ok: !!icerik, maliyet: j.usage?.cost ?? null });
    })
  );
  const kur = await ceviriKur(env, [dil]);
  return { ok: true, dil, sonuc, eksik: kur.eksik.slice(0, 40) };
}

async function ceviriUclari(env, yol, url) {
  if (yol === "/ceviri/liste") {
    const r = await env.DB.prepare("SELECT yol, length(veri) AS boyut, zaman FROM ceviri_cikti ORDER BY yol").all();
    return json({ dosyalar: r.results || [] });
  }
  if (yol === "/ceviri/dosya") {
    const r = await env.DB.prepare("SELECT veri FROM ceviri_cikti WHERE yol = ?").bind(url.searchParams.get("yol") || "").first();
    if (!r) return json({ ok: false }, 404);
    return new Response(r.veri, { headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });
  }
  if (yol === "/ceviri/durum") {
    const r = await env.DB.prepare("SELECT id, tur, diller, durum, zaman, bitis, maliyet, istek, sayac FROM ceviri_is ORDER BY zaman DESC LIMIT 20").all();
    return json({ isler: (r.results || []).map((x) => ({ ...x, diller: x.diller.split(",").length })) });
  }
  return null;
}

// ---------- yönetim ----------
// Yönetim sayfası Mirac için Türkçe; saatler UTC. Kod (YONETIM_KODU) gizli değerdir, sayfa adresinde taşınır.
const utcSaat = (ms) => new Date(ms).toISOString().slice(5, 16).replace("T", " ");
async function yonetim(req, env, url, ctx) {
  const yol = url.pathname;
  if (yol === "/yonetim/donus" || yol.startsWith("/yonetim/donus/")) {
    const durum = yol.split("/")[3] || url.searchParams.get("state") || "";
    const sonuc = await merkez(env).pkceBitir(url.searchParams.get("code") || "", durum);
    return sayfa(sonuc.ok ? "OpenRouter bağlandı" : "Bağlanamadı", sonuc.ok ? "<p>Canlı okuma artık çalışıyor. Bu sekmeyi kapatabilirsin.</p>" : `<p>${kacis(sonuc.neden)}</p>`);
  }
  const kod = url.searchParams.get("kod") || "";
  if (!env.YONETIM_KODU || kod !== env.YONETIM_KODU) return new Response("Yetki yok", { status: 403 });
  const m = merkez(env);
  if (yol === "/yonetim/bagla") {
    const hedef = await m.pkceBasla(ALAN + "/yonetim/donus");
    return Response.redirect(hedef, 302);
  }
  if (yol === "/yonetim/ayar" && req.method === "POST") {
    const f = await req.formData();
    await m.ayarKaydet(Object.fromEntries(f));
    return Response.redirect(`${ALAN}/yonetim?kod=${encodeURIComponent(kod)}`, 303);
  }
  if (yol === "/yonetim/harcama" && req.method === "POST") {
    const f = Object.fromEntries(await req.formData());
    const usd = Number(String(f.usd || "0").replace(",", "."));
    const kurulum = f.kurulum === undefined || f.kurulum === "" ? null : Math.round(Number(f.kurulum));
    if (/^\d{4}-\d{2}-\d{2}$/.test(f.gun || "") && KANAL_AD[f.kanal] && usd >= 0 && usd < 1e7 && (kurulum === null || (kurulum >= 0 && kurulum < 1e7))) {
      await env.DB.prepare("INSERT INTO harcama (gun, kanal, usd, kurulum) VALUES (?, ?, ?, ?) ON CONFLICT(gun, kanal) DO UPDATE SET usd = excluded.usd, kurulum = excluded.kurulum")
        .bind(f.gun, f.kanal, usd, kurulum).run();
    }
    return Response.redirect(`${ALAN}/yonetim?kod=${encodeURIComponent(kod)}#monitor`, 303);
  }
  if (yol === "/yonetim/monitor.json") return json(await monitorVerisi(env, await m.ayarlar()));
  if (yol === "/yonetim/test") {
    const q = Object.fromEntries(url.searchParams);
    delete q.kod;
    const s = await ozTest(env, { ...q, yanit: +q.yanit || 1, yakin: q.yakin === "1", kare: q.kare === "yok" ? false : q.kare, soru: q.soru === "yok" ? false : q.soru });
    await kaydet(env, "oz_test", s);
    return json(s);
  }
  const ayar0 = await m.ayarlar();
  const [a, ayar, sure, bugun, son, bild, mon] = await Promise.all([
    m.anahtarDurumu(),
    ayar0,
    m.gunSuresi(),
    env.DB.prepare("SELECT sn, oturum FROM gunluk WHERE gun = ?").bind(gun()).first(),
    env.DB.prepare("SELECT id, cihaz, okuma, rehber, model, basla, sure_sn, kare, yakin, yanit, kapanis, platform, ulke FROM oturum ORDER BY basla DESC LIMIT 30").all(),
    env.DB.prepare("SELECT zaman, veri FROM kayit WHERE tur = 'bildirim' ORDER BY zaman DESC LIMIT 20").all(),
    monitorVerisi(env, ayar0).catch((e) => ({ hata: String(e) })),
  ]);
  const bildirimler = (bild.results || [])
    .map((k) => {
      let v = {};
      try { v = JSON.parse(k.veri); } catch {}
      const notlar = (v.notlar || []).map((n) => kacis(n.metin)).join("<br>");
      const okuma = v.oturum ? `${kacis(v.oturum.okuma)} / ${kacis(v.oturum.rehber)}` : kacis(v.tur || "");
      return `<tr><td>${utcSaat(k.zaman)}</td><td>${kacis(v.neden)}</td><td>${kacis(v.not)}</td><td>${okuma}${v.okuma_suruyor ? " (sürerken)" : ""}</td><td>${notlar}</td></tr>`;
    })
    .join("");
  const satirlar = (son.results || [])
    .map((o) => `<tr><td>${utcSaat(o.basla)}</td><td>${kacis(o.cihaz).slice(0, 8)}</td><td>${kacis(o.okuma)}</td><td>${kacis(o.rehber)}</td><td>${Math.round(o.sure_sn / 6) / 10} dk</td><td>${o.kare}/${o.yakin}</td><td>${o.yanit}</td><td>${kacis(o.kapanis || "açık")}</td><td>${kacis(o.platform)}</td><td>${kacis(o.ulke || "")}</td></tr>`)
    .join("");
  const alan = (k, etiket) => `<label>${etiket}<input name="${k}" value="${kacis(ayar[k])}"></label>`;
  return sayfa(
    "Mantia yönetim",
    `<h2>OpenRouter</h2>
<p>${a.bagli ? `Bağlı (${kacis(a.kaynak)}, etiket: ${kacis(a.etiket)}). Harcanan: ${a.kullanim ?? "?"} USD, bugün: ${a.gunluk ?? "?"} USD, limit: ${a.limit ?? "yok"}, kalan: ${a.kalan ?? "?"}` : "Bağlı değil."}</p>
<p><a class="dugme" href="/yonetim/bagla?kod=${encodeURIComponent(kod)}">${a.bagli ? "Anahtarı yenile" : "OpenRouter'ı bağla"}</a></p>
<h2>Bugün (UTC)</h2><p>${Math.round((bugun?.sn || 0) / 60)} dk canlı okuma, ${bugun?.oturum || 0} oturum (güvenlik tavanı ${Math.round(ayar.odemeli_tavan_sn / 60)} dk). Ücretsiz denemeler ${Math.round(sure.ucretsiz / 60)} dk, tavanı ${Math.round(ayar.gunluk_tavan_sn / 60)} dk.</p>
${monitorHtml(mon, kod)}
<h2>Ayarlar</h2>
<form method="post" action="/yonetim/ayar?kod=${encodeURIComponent(kod)}">
<h3>Canlı okuma</h3>
${alan("model", "Model")}${alan("kare_ms", "Kare aralığı (ms)")}${alan("kare_esik", "Durgun görüntüde kare atlama eşiği (0 kapalı)")}${alan("kare_max_ms", "Durgun görüntüde en uzun kare aralığı (ms)")}${alan("ucretsiz_sn", "Ücretsiz süre (sn)")}${alan("ucretsiz_donem", "Ücretsiz süre dönemi (toplam / ay / gun)")}${alan("gunluk_tavan_sn", "Ücretsiz denemeler: günlük toplam tavan (sn)")}${alan("ip_gunluk_sn", "Ücretsiz denemeler: ağ başına günlük tavan (sn)")}${alan("odemeli_tavan_sn", "Güvenlik tavanı: günün bütün canlı süresi, ödemeli dahil (sn)")}${alan("oturum_max_sn", "Tek oturum (sn)")}${alan("yenile_sn", "Model bağlantısını arka planda yenile (sn, 0 kapalı)")}${alan("ses", "Ses (boş: rehberin sesi, '-' sıfırla)")}
<h3>Abonelik ve mağaza</h3>
${alan("yasal_acik", "Yasal sayfalar (0 yayında değil, 1 yayında)")}${alan("satis_acik", "Abonelik ekranı (0 kapalı, 1 açık)")}${alan("plus_dk", "Mantia Plus: aylık dakika")}${alan("pro_dk", "Mantia Pro: aylık dakika")}${alan("urun_plan", "Mağaza ürünü = plan")}${alan("paket_urun", "Dakika paketi: ürün = saniye")}${alan("paket_gun", "Dakika paketi geçerliliği (gün, 0 süresiz; Apple 3.1.1)")}${alan("rc_ios", "RevenueCat iOS genel anahtarı")}${alan("rc_android", "RevenueCat Android genel anahtarı")}${alan("magaza_ios", "Tanıtım bağlantısı App Store'a gitsin (0/1)")}${alan("magaza_android", "Tanıtım bağlantısı Google Play'e gitsin (0/1)")}${alan("apple_pt", "App Store kampanya sağlayıcı kodu (pt)")}${alan("abone_katki_usd", "Abonenin net katkısı (USD, başa baş ölçütü)")}${alan("inceleme_kod", "Play inceleme kodunun SHA-256 özeti ('-' kapalı)")}${alan("inceleme_dk", "İnceleme: cihaz başına günlük dakika")}${alan("inceleme_toplam_dk", "İnceleme: bütün cihazlara günlük toplam dakika")}${alan("inceleme_bolge", "İnceleme cihazında açılan yerler (ucretli / hepsi / yok)")}
<h3>Davet</h3>
${alan("davet_sn", "Davet ödülü (sn, ikisine; 0 kapalı)")}${alan("davet_max", "Kişi başı en çok ödüllü davet")}${alan("davet_esik_sn", "Davetlinin ödülden önce okuyacağı süre (sn)")}${alan("davet_gun", "Davet kodu ilk okumadan sonra kaç gün girilebilir")}
<h3>Yazılı yorumlar</h3>
${alan("metin_model", "Yorum modeli")}${alan("gunluk_acik", "Herkese açık günlük burç (0/1)")}${alan("gunluk_toplam_gunluk", "Günlük burç üretimi: günlük istek tavanı")}${alan("yorum_acik", "Kişisel günlük yorum ve uyum, abonelere (0/1)")}${alan("yorum_cihaz_gunluk", "Kişisel yorum: cihaz başı günlük istek")}${alan("yorum_toplam_gunluk", "Kişisel yorum: tüm cihazlarda günlük istek")}
<h3>Bölgeler ve anahtar</h3>
${alan("kapali_ulke", "Uygulamanın kapalı olduğu ülkeler (ISO kodları, virgülle)")}${alan("ucretli_kapali", "Ücretli bölümün kapalı olduğu yerler (ÜLKE-EYALET[:Şehir])")}${alan("el_kapali", "El falının kapalı olduğu yerler (ÜLKE-EYALET[:Şehir])")}${alan("anahtar_limit_usd", "OpenRouter bağlanırken anahtara yazılan sınır (USD)")}${alan("panel_ip", "Vardan paneli: kullanım özetini okuyan IPv4 (virgülle, '-' kapalı)")}${alan("acilis_ag", "Günlük açılış sayacı: ağ başına günde en çok (0 kapalı)")}
<button>Kaydet</button></form>
<h2>Bildirimler (son 20)</h2>${bildirimler ? `<table><tr><th>Zaman</th><th>Neden</th><th>Not</th><th>Okuma</th><th>Rehberin son notları</th></tr>${bildirimler}</table>` : "<p>Bildirim yok.</p>"}
<h2>Son oturumlar</h2><table><tr><th>Zaman</th><th>Cihaz</th><th>Okuma</th><th>Rehber</th><th>Süre</th><th>Kare/yakın</th><th>Yanıt</th><th>Kapanış</th><th>Platform</th><th>Ülke</th></tr>${satirlar}</table>`
  );
}

// ---------- gelir monitörü ----------
// Reklam harcamasına karşı kurulum, okumaya başlama, abone ve gelir (USD). Kurulum ve harcama yönetimden girilir
// (mağaza ve reklam panellerindeki sayılar); okuma, dakika ve yapay zekâ maliyeti kayıtlardan gelir. Günler UTC.
const KANAL_AD = {
  meta: "Meta",
  google: "Google",
  apple: "Apple arama",
  tiktok: "TikTok",
  uretici: "İçerik üreticisi",
  diger: "Diğer",
  magaza_ios: "App Store kurulumu (yalnız sayı)",
  magaza_android: "Play kurulumu (yalnız sayı)",
};
const sayiYaz = (v, k = 0) => {
  if (v == null || !Number.isFinite(v)) return "—";
  const [t, d] = Math.abs(v).toFixed(k).split(".");
  return (v < 0 ? "−" : "") + t.replace(/\B(?=(\d{3})+(?!\d))/g, ".") + (d ? "," + d : "");
};
const yuzdeYaz = (v) => (v == null || !Number.isFinite(v) ? "—" : "%" + sayiYaz(v * 100, 1));

async function monitorVerisi(env, ayar, gunSay = 14) {
  const gunler = [];
  for (let i = gunSay - 1; i >= 0; i--) gunler.push(gun(Date.now() - i * 86400e3));
  const basGun = gunler[0];
  const basMs = Date.parse(basGun + "T00:00:00Z");
  const q = (sql, ...p) => env.DB.prepare(sql).bind(...p).all().then((r) => r.results || []);
  const G = (k) => `strftime('%Y-%m-%d', ${k} / 1000, 'unixepoch')`;
  const [baslayan, okuma, odeme, harcama, aktif, metin] = await Promise.all([
    q(`SELECT ${G("ilk")} AS g, COUNT(*) AS n FROM cihaz WHERE ilk >= ? GROUP BY g`, basMs),
    q(
      `SELECT ${G("o.basla")} AS g, COUNT(*) AS oturum, COUNT(DISTINCT o.cihaz) AS cihaz, COALESCE(SUM(o.sure_sn), 0) AS sn,
        COALESCE(SUM(json_extract(o.kullanim, '$.maliyet_son')), 0) AS usd,
        COALESCE(SUM(CASE WHEN json_extract(o.kullanim, '$.maliyet_son') IS NOT NULL THEN o.sure_sn END), 0) AS sn_olculen,
        COALESCE(SUM(CASE WHEN COALESCE(c.plan, 'ucretsiz') = 'ucretsiz' THEN json_extract(o.kullanim, '$.maliyet_son') END), 0) AS usd_ucretsiz,
        COUNT(DISTINCT CASE WHEN o.kapanis = 'kota' THEN o.cihaz END) AS kota
      FROM oturum o LEFT JOIN cihaz c ON c.id = o.cihaz WHERE o.basla >= ? AND o.platform != 'oztest' GROUP BY g`,
      basMs
    ),
    q(
      `SELECT ${G("zaman")} AS g, SUM(tur = 'INITIAL_PURCHASE') AS yeni,
        COALESCE(SUM(CASE WHEN tur IN ('INITIAL_PURCHASE', 'RENEWAL', 'NON_RENEWING_PURCHASE') OR (tur = 'CANCELLATION' AND fiyat_usd < 0) THEN fiyat_usd END), 0) AS usd
      FROM odeme WHERE zaman >= ? AND COALESCE(ortam, 'PRODUCTION') = 'PRODUCTION' GROUP BY g`,
      basMs
    ),
    q(
      `SELECT gun AS g, COALESCE(SUM(CASE WHEN kanal NOT LIKE 'magaza_%' THEN usd END), 0) AS usd,
        SUM(CASE WHEN kanal LIKE 'magaza_%' THEN kurulum END) AS kurulum,
        SUM(CASE WHEN kanal NOT LIKE 'magaza_%' THEN kurulum END) AS reklam_kurulum
      FROM harcama WHERE gun >= ? GROUP BY gun`,
      basGun
    ),
    q("SELECT plan, COUNT(*) AS n FROM cihaz WHERE plan IN ('plus', 'pro') AND plan_bitis > ? GROUP BY plan", Date.now()),
    // Yazılı yorumların (günlük burç, kişisel yorum, uyum) maliyeti kayıtlardan.
    q(`SELECT ${G("zaman")} AS g, COALESCE(SUM(json_extract(veri, '$.maliyet')), 0) AS usd, SUM(tur = 'yorum') AS yorum FROM kayit WHERE tur IN ('gunluk', 'yorum') AND zaman >= ? GROUP BY g`, basMs),
  ]);
  const davetler = await env.DB.prepare(
    "SELECT COALESCE(SUM(durum = 'verildi'), 0) AS verildi, COALESCE(SUM(durum = 'bekliyor'), 0) AS bekliyor, COALESCE(SUM(CASE WHEN durum = 'verildi' THEN odul END), 0) AS edene_sn, COUNT(DISTINCT eden) AS eden FROM davet WHERE zaman >= ?"
  ).bind(basMs).first().catch(() => null);
  const tiklama = await q(
    `SELECT kod, COALESCE(SUM(CASE WHEN platform = 'ios' THEN adet END), 0) AS ios, COALESCE(SUM(CASE WHEN platform = 'android' THEN adet END), 0) AS android,
      COALESCE(SUM(CASE WHEN platform = 'masaustu' THEN adet END), 0) AS masaustu, SUM(adet) AS toplam
    FROM tiklama WHERE gun >= ? AND kod NOT LIKE 'test%' GROUP BY kod ORDER BY toplam DESC LIMIT 30`,
    basGun
  ).catch(() => []);
  // Dakika paketleri: dönemde satılan (üretim) ve kullanılmayı bekleyen toplam süre.
  const paket = await env.DB.prepare(
    "SELECT COUNT(*) AS adet, COALESCE(SUM(CASE WHEN zaman >= ? THEN 1 END), 0) AS donem, COALESCE(SUM(sn - harcanan), 0) AS bekleyen_sn FROM paket WHERE COALESCE(ortam, 'PRODUCTION') = 'PRODUCTION' AND (bitis IS NULL OR bitis > ?)"
  ).bind(basMs, Date.now()).first().catch(() => null);
  const bul = (liste, g) => liste.find((r) => r.g === g) || {};
  const satirlar = gunler.map((g) => {
    const b = bul(baslayan, g), d = bul(okuma, g), o = bul(odeme, g), h = bul(harcama, g), t = bul(metin, g);
    return {
      gun: g,
      kurulum: h.kurulum ?? null,
      reklam_kurulum: h.reklam_kurulum ?? null,
      baslayan: b.n || 0,
      okuyan: d.cihaz || 0,
      oturum: d.oturum || 0,
      sn: d.sn || 0,
      sn_olculen: d.sn_olculen || 0,
      ai_usd: d.usd || 0,
      ai_usd_ucretsiz: d.usd_ucretsiz || 0,
      metin_usd: t.usd || 0,
      yorum: t.yorum || 0,
      kota: d.kota || 0,
      abone: o.yeni || 0,
      gelir_usd: o.usd || 0,
      harcama_usd: h.usd || 0,
    };
  });
  const aktifAbone = { plus: bul(aktif.map((r) => ({ ...r, g: r.plan })), "plus").n || 0, pro: bul(aktif.map((r) => ({ ...r, g: r.plan })), "pro").n || 0 };
  return { ayar: { abone_katki_usd: ayar.abone_katki_usd, davet_sn: ayar.davet_sn }, aktif_abone: aktifAbone, paket, davet: davetler, gunler: satirlar, tiklama, son7: ozetle(satirlar.slice(-7), ayar), son14: ozetle(satirlar, ayar) };
}

function ozetle(satirlar, ayar) {
  const t = (k) => satirlar.reduce((s, r) => s + (r[k] || 0), 0);
  const kurulumVar = satirlar.some((r) => r.kurulum != null);
  const kur = kurulumVar ? t("kurulum") : null;
  const basl = t("baslayan"), abone = t("abone"), harc = t("harcama_usd"), usd = t("ai_usd"), snO = t("sn_olculen");
  const ucretsiz = t("ai_usd_ucretsiz");
  const katki = Number(ayar.abone_katki_usd) || 0;
  const r = {
    kurulum: kur,
    baslayan: basl,
    abone,
    harcama_usd: harc,
    gelir_usd: t("gelir_usd"),
    dk: t("sn") / 60,
    ai_usd: usd,
    ai_usd_dk: snO ? usd / (snO / 60) : null,
    metin_usd: t("metin_usd"),
    yorum: t("yorum"),
    ucretsiz_okuma_usd: ucretsiz,
    baslama_orani: kur ? basl / kur : null,
    abone_orani: kur ? abone / kur : null,
    kurulum_basi_usd: kur && harc ? harc / kur : null,
    abone_basi_usd: abone ? (harc + ucretsiz) / abone : null,
    katki_usd: katki,
  };
  r.basabas_kurulum_usd = r.abone_orani != null ? r.abone_orani * katki - ucretsiz / kur : null;
  r.durum = !harc
    ? "Reklam harcaması yok"
    : !abone
      ? "Henüz abone yok"
      : r.abone_basi_usd < katki
        ? "Büyüt: bir abonenin maliyeti net katkısının altında"
        : r.abone_basi_usd < 2 * katki
          ? "Düzelt: maliyet katkının 1-2 katı (görsel ve hedefleme)"
          : "Durdur: maliyet katkının 2 katından fazla";
  return r;
}

function monitorHtml(mon, kod) {
  if (!mon || mon.hata) return `<h2 id="monitor">Gelir monitörü</h2><p>Okunamadı: ${kacis(mon?.hata || "")}</p>`;
  const s7 = mon.son7, s14 = mon.son14;
  const satir = (ad, f) => `<tr><td>${ad}</td><td>${f(s7)}</td><td>${f(s14)}</td></tr>`;
  const ozet = [
    satir("Durum", (s) => kacis(s.durum)),
    satir("Mağaza kurulumu", (s) => sayiYaz(s.kurulum)),
    satir("Canlı okumaya başlayan yeni cihaz", (s) => `${sayiYaz(s.baslayan)} (${yuzdeYaz(s.baslama_orani)})`),
    satir("Yeni abone", (s) => `${sayiYaz(s.abone)} (${yuzdeYaz(s.abone_orani)})`),
    satir("Reklam harcaması", (s) => sayiYaz(s.harcama_usd, 2) + " $"),
    satir("Kurulum başına maliyet", (s) => sayiYaz(s.kurulum_basi_usd, 2) + " $"),
    satir("Abone başına maliyet (reklam + ücretsiz okuma)", (s) => sayiYaz(s.abone_basi_usd, 2) + " $"),
    satir("Abonenin net katkısı (ayar)", (s) => sayiYaz(s.katki_usd, 2) + " $"),
    satir("Başa baş kurulum maliyeti (bu abone oranıyla)", (s) => sayiYaz(s.basabas_kurulum_usd, 2) + " $"),
    satir("Gelir (brüt, mağaza payı düşülmeden)", (s) => sayiYaz(s.gelir_usd, 2) + " $"),
    satir("Canlı okuma", (s) => sayiYaz(s.dk) + " dk"),
    satir("Canlı okuma maliyeti", (s) => `${sayiYaz(s.ai_usd, 2)} $ (${sayiYaz(s.ai_usd_dk, 3)} $/dk)`),
    satir("Ücretsiz okumaların maliyeti", (s) => sayiYaz(s.ucretsiz_okuma_usd, 2) + " $"),
    satir("Yazılı yorumlar (günlük burç + kişisel)", (s) => `${sayiYaz(s.yorum)} kişisel, ${sayiYaz(s.metin_usd, 3)} $`),
  ].join("");
  const gunSatir = mon.gunler
    .slice()
    .reverse()
    .map((r) => `<tr><td>${r.gun.slice(5)}</td><td>${sayiYaz(r.kurulum)}</td><td>${r.baslayan}</td><td>${r.okuyan}</td><td>${sayiYaz(r.sn / 60)}</td><td>${sayiYaz(r.ai_usd, 2)}</td><td>${sayiYaz(r.metin_usd, 3)}</td><td>${r.kota}</td><td>${r.abone}</td><td>${sayiYaz(r.gelir_usd, 2)}</td><td>${sayiYaz(r.harcama_usd, 2)}</td></tr>`)
    .join("");
  const secenek = Object.entries(KANAL_AD).map(([k, ad]) => `<option value="${k}">${kacis(ad)}</option>`).join("");
  const tik = (mon.tiklama || []).map((r) => `<tr><td>${kacis(r.kod)}</td><td>${r.ios}</td><td>${r.android}</td><td>${r.masaustu}</td><td>${r.toplam}</td></tr>`).join("");
  return `<h2 id="monitor">Gelir monitörü</h2>
<p>Kural: bir abonenin maliyeti net katkısının altındaysa bütçe %50 artar, iki katını geçerse o kanal durur. Mağaza kurulumu ve harcama aşağıdaki formdan girilir; okumalar ve maliyet kendiliğinden gelir. Günler UTC.</p>
<p>Şu an aktif abone: Plus ${mon.aktif_abone?.plus || 0}, Pro ${mon.aktif_abone?.pro || 0}. Dakika paketi: dönemde ${mon.paket?.donem || 0} satış, kullanılmayı bekleyen ${Math.round((mon.paket?.bekleyen_sn || 0) / 60)} dk.</p>
<p>Arkadaş daveti (son 14 gün${+mon.ayar?.davet_sn > 0 ? "" : ", şu an kapalı"}): ${mon.davet?.verildi || 0} ödüllendi, ${mon.davet?.bekliyor || 0} bekliyor; ${mon.davet?.eden || 0} kişi davet etti.</p>
<table><tr><th>Ölçü</th><th>Son 7 gün</th><th>Son 14 gün</th></tr>${ozet}</table>
<h3>Günlük</h3>
<table><tr><th>Gün</th><th>Kurulum</th><th>Yeni başlayan</th><th>Okuyan</th><th>Dakika</th><th>Canlı $</th><th>Yorum $</th><th>Süresi biten</th><th>Yeni abone</th><th>Gelir $</th><th>Harcama $</th></tr>${gunSatir}</table>
<h3>Tanıtım bağlantıları (son 14 gün)</h3>
<p>Her içerik üreticisine, QR'a ya da reklama ayrı kod: <b>mantia.vardan.systems/i/<i>kod</i></b> (küçük harf, rakam, tire). Telefon mağazaya kampanya koduyla gider (App Store'da ct, Play'de utm_source); kurulumlar mağaza panellerinde aynı kodla görünür. Önizleme botları sayılmaz.</p>
${tik ? `<table><tr><th>Kod</th><th>iPhone</th><th>Android</th><th>Bilgisayar</th><th>Toplam</th></tr>${tik}</table>` : "<p>Henüz tıklama yok.</p>"}
<h3>Harcama ya da kurulum gir</h3>
<form method="post" action="/yonetim/harcama?kod=${encodeURIComponent(kod)}">
<label>Gün (UTC)<input name="gun" value="${gun()}"></label><label>Kanal<select name="kanal">${secenek}</select></label><label>Tutar (USD)<input name="usd" value="0"></label><label>Kurulum (panelin saydığı)<input name="kurulum"></label>
<button>Kaydet</button></form>
<p><a href="/yonetim/monitor.json?kod=${encodeURIComponent(kod)}">JSON</a></p>`;
}

function sayfa(baslik, govde) {
  return new Response(
    `<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${kacis(baslik)}</title>
<style>body{font:16px/1.5 system-ui,sans-serif;max-width:900px;margin:24px auto;padding:0 16px;background:#13111F;color:#ECE6D8}h1,h2,h3{color:#C9A45C;font-weight:600}a{color:#E2C98F}table{border-collapse:collapse;width:100%;font-size:13px}td,th{border-bottom:1px solid #2E2A44;padding:4px 6px;text-align:left;vertical-align:top}label{display:block;margin:6px 0}input,select{margin-left:8px;padding:4px 6px;background:#1D1A2E;color:#ECE6D8;border:1px solid #3A3556;border-radius:6px}.dugme,button{display:inline-block;background:#C9A45C;color:#13111F;padding:10px 16px;border-radius:10px;text-decoration:none;border:0;font-size:16px;font-weight:600}</style></head><body><h1>${kacis(baslik)}</h1>${govde}</body></html>`,
    { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } }
  );
}
