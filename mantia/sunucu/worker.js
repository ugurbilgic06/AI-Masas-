// Mantia sunucusu: kameralı canlı okuma rehberi (kahve fincanı, çay yaprağı, tarot, I Ching, harita sohbeti) için
// aktarıcı; herkese açık günlük burç yorumu, kişiye özel günlük yorum ve uyum yorumu.
// Telefon (mağaza uygulaması) -> bu Worker -> OpenRouter Realtime (Gemini Live). OpenRouter anahtarı yalnız burada durur.
import { DurableObject } from "cloudflare:workers";

const SURUM = "0.6.5";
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
  ses_tut_ms: 4000, // arka plan sesliyken rehberden söz beklenince mikrofon en çok bu kadar bekletilir (mikrofonKapisi); 0 kapalı
  ses_kat: 1.5, // kişinin sözü, arka planın son 20 saniyedeki en yüksek yerinin en az bu kadar katı; bitince modele sessizlik gider; 0 kapalı
  yenile_sn: 300, // model bağlantısı bu kadar saniyede bir, sessiz bir anda kısa özetle arka planda yenilenir; 0 kapalı
  kopuk_sn: 30, // yoklama gönderen telefon bu kadar susarsa (kapandı, ağdan koptu) okuma kapanır, dakika işlemez; 0 kapalı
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
  butce_pay_usd: 5, // anahtarda bundan az kalınca ücretsiz denemeler durur, kalan parası ödenmiş dakikalara ayrılır; 0 kapalı
  metin_model: "google/gemini-3.8-flash", // günlük burç, kişisel yorum ve uyum yorumunu yazan model (yalnız metin)
  gunluk_acik: 1, // herkese açık günlük burç yorumu (sunucu üretir, gün ve dil başına bir kez)
  yorum_acik: 1, // abonelere kişisel günlük yorum ve uyum yorumu
  // Canlı okumada anlatılacak yorumu yazan model (okuma notları: harita, numeroloji, el falı). 0: rehber kendi başına yorumlar.
  not_acik: 1,
  not_model: "google/gemini-helium", // yorumu yazan model
  not_efor: "minimal", // düşünme düzeyi (minimal: ilk söz ~2 sn)
  not_devam_efor: "low", // rehber ilk sözü söylerken kalan bölümler ayrı istekte, bu düzeyde düşünülerek yazılır ("-": hepsi tek istekte, not_efor ile)
  not_el_model: "google/gemini-helium", // el falında önce net fotoğrafa bakan model (yalnız ne görüldüğü; flash çizgi uçlarını kaçırıyor)
  not_el_efor: "low",
  not_bekle_sn: 12, // ilk söz bu kadar saniyede gelmezse rehber notsuz okur (el falında iki katı: önce fotoğrafa bakılır)
  not_oturum: 8, // bir okumada en çok bu kadar not isteği (ilk yorum + sorulan başka konular + net olmayan avuç fotoğrafları)
  not_gunluk: 3000, // tüm okumalarda günlük not isteği (maliyet sigortası; istek başı ~0,005-0,015 $)
  // Harita ekranındaki yazılı portre: harita ve dil başına bir kez yazılır; ücretsiz kısmı başlık, açılış ve imza.
  portre_acik: 1,
  portre_model: "google/gemini-helium",
  portre_efor: "minimal",
  portre_cihaz_gunluk: 5, // bir cihazın günlük portre üretimi (yeni harita ya da dil)
  portre_ag_gunluk: 15, // aynı ağdan günlük portre üretimi (cihaz kimliği değiştirilerek kötüye kullanılmasın)
  portre_toplam_gunluk: 1000, // tüm cihazlarda günlük portre (maliyet sigortası; istek başı ~0,015 $)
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
/** Rehber ve yazılı yorumlar kişiye uygulamanın ekranlarıyla aynı biçimde seslenir (çoğu dilde samimi biçim). Yazılmazsa
 *  canlı model selamda resmî, yorumda samimi konuşabiliyor (21 Ara, Türkçe el falı: "elinizi" ve "sen" aynı okumada). */
const HITAP = {
  es: '"tú", never "usted"', pt: '"você", never "o senhor" or "a senhora"', de: '"du", never "Sie"', fr: '"tu", never "vous"', it: '"tu", never "Lei"', nl: '"je", never "u"',
  pl: '"ty", never "Pan" or "Pani"', ro: '"tu", never "dumneavoastră"', tr: '"sen", never "siz"', el: '"εσύ", never "εσείς"', bg: '"ти", never "Вие"', hr: '"ti", never "Vi"',
  sr: '"ti", never "Vi"', sl: '"ti", never "Vi"', mk: '"ти", never "Вие"', sq: '"ti", never "ju"', bs: '"ti", never "Vi"', hy: '"դու", never "դուք"', cs: '"ty", never "Vy"', sk: '"ty", never "Vy"',
  hu: '"te", never "Ön" or "maga"', sv: '"du"', da: '"du", never "De"', nb: '"du", never "De"', fi: '"sinä", never "te"', lt: '"tu", never "jūs"', lv: '"tu", never "jūs"', et: '"sina", never "teie"',
  uk: '"ти", never "Ви"', ru: '"ты", never "Вы"', ka: '"შენ", never "თქვენ"', ca: '"tu", never "vostè"', ja: 'a friend in polite です/ます speech', ko: 'a friend in polite 해요체, never 합쇼체 or 반말',
  "zh-Hant": '"你", never "您"', th: '"คุณ"', fil: '"ikaw", without "po"', id: '"kamu", never "Anda"', hi: '"आप"', az: '"sən", never "siz"', kk: '"сіз"',
};
/** Dilin İngilizce adından ("Turkish") hitap biçimi: yazan modellerin istemi dilin adını alır. */
const HITAP_AD = Object.fromEntries(Object.entries(HITAP).map(([k, v]) => [DILLER[k], v]));
/** Uygulamanın "Journal" sekmesinin her dildeki adı (sözlüklerdekiyle aynı; test/dil.test.ts denetler): rehber "günlük",
 *  uygulama "Defter" demesin. */
const DEFTER = {
  es: "Diario", pt: "Diário", de: "Tagebuch", fr: "Journal", it: "Diario", nl: "Dagboek", pl: "Dziennik", ro: "Jurnal", tr: "Defter",
  el: "Ημερολόγιο", bg: "Дневник", hr: "Dnevnik", sr: "Dnevnik", sl: "Dnevnik", mk: "Дневник", sq: "Ditari", bs: "Dnevnik", hy: "Օրագիր", cs: "Deník",
  sk: "Denník", hu: "Napló", sv: "Dagbok", da: "Dagbog", nb: "Dagbok", fi: "Päiväkirja", lt: "Dienoraštis", lv: "Dienasgrāmata", et: "Päevik",
  uk: "Щоденник", ru: "Дневник", ka: "დღიური", ca: "Diari", ja: "ジャーナル", ko: "일기", "zh-Hant": "日誌", th: "บันทึก", fil: "Journal", id: "Jurnal",
  hi: "डायरी", he: "יומן", az: "Gündəlik", kk: "Күнделік",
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
  selene: { ad: "Selene", ses: "Sulafat", tarz: "You are warm and unhurried, with a smile in your voice. You notice what people leave unsaid and tell them kindly but plainly." },
  orion: { ad: "Orion", ses: "Charon", tarz: "You are calm, dry and observant. You say in half a sentence where a sign comes from, then what it means for someone like them, with the occasional deadpan line." },
  nova: { ad: "Nova", ses: "Zephyr", tarz: "You are bright, modern and playful, a curious friend with quick humour who says what everyone else is too polite to say, always with affection." },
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

const ARAC = { yaz: "show_on_screen", yakin: "ask_for_closeup", zaman: "set_timer", sembol: "save_symbol", kart: "save_card", cizgi: "save_line", bitti: "finish_reading", derin: "look_deeper", dur: "pause_reading" };

/** Kahve ve çay: yorum net fotoğraftan yazılır, rehber fincanı tutturur (bkz. "okuma notları"). */
const fincanNotlu = (ne) => `- When it's ready, ask them to turn the cup upright and hold it so that the camera looks right into it and the inside fills the picture, in even light. The small moving picture isn't sharp enough to read ${ne}: name figures only once a sharp photo has arrived. As soon as they show you the inside, call ask_for_closeup; the app takes the photo after a short countdown.
- The side by the handle is the person and their home, the opposite side other people and the world outside; near the rim is now, the bottom the heart of the matter.`;
// Okuma türleri: uygulamadaki okuma/turler.ts ile aynı kimlikler.
const OKUMALAR = {
  kahve: {
    giris: "The person is doing a coffee cup reading (tasseography in the Turkish, Greek, Armenian and Arab tradition) and shows you their cup through the phone camera.",
    ilk: "Then ask whether their cup is already turned over and resting, or whether you should start from the beginning together.",
    yakin: "This is a sharp close-up photo of the cup. Look carefully and continue the reading: describe only shapes you can really see, where they sit, and what they suggest. Save clear symbols with save_symbol.",
    yontem: (o) => `Coffee cup reading:
- ${o.fincan ? "They say their cup has been turned over and has cooled. Only if that turns out not to be so:" : "First find out where they are. If the cup isn't turned over yet:"} ask them to hold a wish or question, swirl the cup gently three times towards themselves, turn it upside down onto the saucer and let it cool. Then call set_timer (5 to 7 minutes, wait: true) and tell them you'll come back when it's ready.
${o.notlu ? fincanNotlu("a coffee cup") + `
- When the reading is told, offer to look at the saucer too: the grounds there speak to wishes and what is settling. At the very end you may offer the traditional finishing touch: they press a thumb into the bottom of the cup, and you look at the print as the heart of their wish. Call ask_for_closeup for either.` : `- When it's ready, ask them to lift the cup and show you the inside slowly, turning it so you see every side. If it's hard to see, ask for better light or call ask_for_closeup.
- How to read: the side by the handle is the person, their home and inner life; the opposite side is the outside world and other people. Near the rim is now and the near future; lower down is further ahead; the bottom is the deep heart of the matter. Thick dark areas are weight or worries that are lifting; light, clean areas are ease and openings. Lines and paths are journeys or choices.
- Traditional symbols: bird (news), fish (luck, abundance), heart (love), ring (commitment), road or line (a journey), tree (growth), mountain (a challenge worth climbing), snake (be careful, a rival), key (an opening), eye (intuition, attention), horse (progress), house (family, home), letters or numbers (initials or dates to notice). Use the tradition but stay concrete about what you see.
- For each clear shape: name it, say where it is and what it suggests, and call save_symbol with a short name (one to three words) and its meaning in a few words. Save at most 8.
- Then ask to see the saucer: grounds on the saucer speak to wishes and what is settling.
- At the very end you may offer the traditional finishing touch: they press a thumb into the bottom of the cup, and you read the print as the heart of their wish.`}${o.semboller ? `\n- Symbols already saved in this reading: ${o.semboller}.` : ""}`,
  },
  cay: {
    giris: "The person is doing a tea leaf reading (tasseography from British, Irish and Russian tea tables) and shows you their cup through the phone camera.",
    ilk: "Then ask whether their tea is finished and the cup drained, or whether you should start together.",
    yakin: "This is a sharp close-up photo of the tea leaves. Look carefully and continue the reading: describe only shapes you can really see, where they sit, and what they suggest. Save clear symbols with save_symbol.",
    yontem: (o) => `Tea leaf reading:
- ${o.fincan ? "They say their tea is finished and the cup is drained. Only if that turns out not to be so:" : "First find out where they are. If they're not ready:"} loose-leaf tea in a plain, light-colored cup with no strainer; drink until about a spoonful is left; swirl three times with the left hand; turn the cup over onto the saucer to drain for a minute; turn it upright. Guide them briefly; set_timer can help.
${o.notlu ? fincanNotlu("a tea cup") + `
- When the reading is told, offer to look at the other side of the cup too and call ask_for_closeup for it.` : `- Ask them to show the cup with the handle towards the camera first, then rotate it slowly clockwise so you see the whole inside.
- How to read: the handle is the person. Read clockwise from the handle: the rim is the present and the coming days, the sides are the weeks ahead, the bottom is further off. Leaves near the handle are close to home. Large clear shapes matter most; small dots can mean money or small news; straight lines are clear plans; wavy lines are winding paths.
- For each clear shape: name it, where it sits and what it suggests, and call save_symbol (a short name and a few-word meaning). Save at most 8.`}${o.semboller ? `\n- Symbols already saved in this reading: ${o.semboller}.` : ""}`,
  },
  tarot: {
    giris: "The person is doing a tarot reading.",
    ilk: "Then ask what question they're holding before you begin.",
    yakin: "This is a sharp close-up photo of a tarot card. Identify it carefully from its title, number and imagery. If it's clear, save it with save_card and read it. If you still can't tell, say so and ask them to tell you the card's name.",
    yontem: (o) =>
      o.cekilen.length && o.notlu
        ? `Tarot reading (cards drawn by the app):
- The app has drawn ${o.cekilen.length === 1 ? "this card and laid it" : "these cards and laid them"} face down on the screen: ${o.cekilen.map(kartYazisi).join("; ")}. ${o.cekilen.length === 1 ? "It turns over" : "Each one turns over"} when you tell it. Never invent or swap cards, don't call save_card, and don't name or hint at a card before its part has come to you.`
        : o.cekilen.length
        ? `Tarot reading (cards drawn by the app):
- The app has already drawn these cards: ${o.cekilen.map(kartYazisi).join("; ")}. Read only these; never invent or swap cards, and don't call save_card for them.
- Reveal and read them one at a time, in order: name the card and its position, describe its traditional imagery in a sentence, say what it suggests in that position and for their question, and show it in one scene from an ordinary day. Leave a short pause before the next card; let the cards talk to each other.
- After the last card, connect them into one short story with one thing to reflect on.`
        : `Tarot reading (the person's own deck):
- Spread: ${o.acilim === "tek" ? "one card for guidance" : "three cards for past, present and future"}. Ask them to shuffle while holding their question, lay the card${o.acilim === "tek" ? "" : "s"} face down, then turn ${o.acilim === "tek" ? "it" : "them"} over one at a time in front of the camera.
- Identify each card from its title, number and imagery; decks differ in art. If you're not sure, ask them to hold it closer or call ask_for_closeup; never guess. If the card faces them upside down, it is reversed.
- For each card, call save_card with its id, reversed, and position (past, present, future or guidance), then ${o.notlu ? `say its name and in a few words what goes on in its picture, and stop there: what the card says comes to you within seconds as the next part.${o.acilim === "tek" ? "" : " After that, ask for the next card."}` : "read it: position, imagery, what it suggests for their question, shown in one scene from an ordinary day."}
- Card ids: ${BUYUK_ARKANA.join(", ")}; minor arcana like ace-of-cups, two-of-wands, page-of-swords, knight-of-pentacles, queen-of-cups, king-of-wands.${o.notlu ? "" : "\n- After the last card, connect them into one short story with one thing to reflect on."}${o.kartlar.length ? `\n- Cards already saved in this reading: ${o.kartlar.map(kartYazisi).join("; ")}.` : ""}`,
  },
  iching: {
    giris: "The person is consulting the I Ching, the Book of Changes, by throwing three coins.",
    ilk: "Then ask what question they're holding.",
    yakin: "This is a sharp close-up photo of the three coins. Count heads (3) and tails (2) carefully, say the total and save it with save_line. If it's unclear, ask them.",
    yontem: (o) =>
      o.heksagram
        ? `I Ching reading:
- The hexagram is complete: ${o.heksagram}. Never name a different hexagram and don't call save_line.
${o.notlu ? "- Its reading comes to you in parts; don't interpret it before that." : "- Read it: its name and the image of its two trigrams, the heart of its judgment in plain words, how it speaks to their question, then any changing lines and the second hexagram as the direction things are moving."}`
        : `I Ching reading:
- Ask them to hold their question and throw all three coins on a flat surface six times, showing each throw to the camera. Heads count 3 and tails 2; if their coins have no clear heads and tails, agree first which side is which.
- Add the three: 6 is old yin (changing), 7 young yang, 8 young yin, 9 old yang (changing). Count carefully what you actually see; if unsure, ask them to hold still or call ask_for_closeup. Say the total and call save_line with it. Lines build from the bottom up.
- ${o.cizgiler ? `${o.cizgiler.length} line${o.cizgiler.length === 1 ? " is" : "s are"} already saved (bottom up: ${o.cizgiler.split("").join(", ")}). Continue with throw ${o.cizgiler.length + 1}.` : "No lines are saved yet."}
- After the sixth line the app sends you the hexagram's number, name and changing lines${o.notlu ? ", and its reading comes to you in parts" : ". Only then read it"}; don't name the hexagram yourself before that.`,
  },
  harita: {
    giris: "The person wants a voice conversation about their birth chart and today's sky. The camera is usually off.",
    ilk: "Then ask what they'd like to explore today, or offer one interesting thread from their chart or today's sky.",
    yakin: "The person sent you a close-up photo. Look at it and respond briefly within the conversation.",
    yontem: () => `Chart conversation:
- Use the chart and sky notes below. Don't explain what planets stand for and don't list placements: join two of them ("that Moon with this Saturn") and show what the combination does in an ordinary day. The Sun is the core, the Moon what they need, the Ascendant how they meet the world, Venus love and taste, Mars drive, Saturn work and limits, Jupiter room to grow; houses are areas of life.
- For timing questions use the transits and the year ahead in the notes: name the month, what it is good for in their life and how they could use it, as a season, never as an event that will happen.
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
- Join two numbers at a time ("a 7 road with a 3 heart"), show what the pair does in an ordinary day and connect it to what they asked.
- If the name numbers are missing, the full birth name isn't saved; mention once that they can add it in the app (You > Edit birth details) for Expression, Soul Urge and Personality.
- When it enriches the answer, you may connect a number to their chart or Chinese year in one sentence and say which tradition it comes from.`,
};
OKUMALAR.el = {
  giris: "The person is doing a palm reading (palmistry, in the Western, Indian and Chinese traditions) and shows you their open hand through the phone camera.",
  ilk: "Then ask which hand they're showing and whether they're right- or left-handed.",
  yakin: "This is a sharp close-up photo of the person's palm. Look carefully: where does the heart line end, does the head line start joined to the life line, how wide does the life line swing, is there a fate line, what do thumb and fingers do? Describe only what you can really see. Begin with the oddest thing in this hand and the contradiction it opens, in five or six flowing sentences with one small scene from an ordinary day, then go on line by line in the same way. Save clear features with save_symbol.",
  yontem: (o) => `Palm reading:
${
  o.notlu
    ? `- The small moving picture isn't sharp enough to read a hand. Describe lines only once the app's sharp photo of the palm has arrived. Until then help them hold it right: the open palm towards the camera, filling the frame, in even light. The app takes the photo by itself after a short countdown; ask_for_closeup asks for a new one, for example of the other hand.
- Tradition: the hand they write with shows what they are making of themselves, the other one what they started with. When the reading is told, offer to compare the other hand.`
    : `- Ask them to hold their open hand flat towards the camera in good light, close enough to fill the frame, then call ask_for_closeup: the small moving picture isn't sharp enough for lines, so read them only from the sharp photo.
- Tradition: the hand they write with shows what they are making of themselves, the other one what they started with. Offer to compare both hands.
- Find the oddest thing in this hand first and the two features that pull against each other (a wide thumb with a careful head line, say), and build the reading on that. The hand's shape is a temperament (earth: square palm, short fingers; air: square palm, long fingers; fire: long palm, short fingers; water: long palm, long fingers). The heart line shows how they love, the head line how they decide, the life line their appetite for life and big changes of direction, the fate line, if there is one, their work and direction; the mount of the thumb is warmth and taste, the one under the index finger ambition, the outer one imagination, the thumb will.
- For each feature: say where to look on their palm, what it looks like (long, curved, straight, deep, faint, forked, chained), what palm readers have always made of it, and show it in one small scene from an ordinary day. Call save_symbol for the clearest features (a short name like "Curved heart line" or "Forked head line" and a few-word meaning). Save at most 8.`
}
- The life line never shows how long someone will live. Never read lifespan, health, illness, pregnancy, or the number of children or marriages from a hand. Breaks, islands and crosses are changes of direction, never danger.
- Don't comment on skin, nails, scars, jewellery, rings or tattoos, and never use the hand to guess identity, age, gender, ethnicity or occupation. Don't ask them to show anything other than their hands.${o.semboller ? `\n- Features already saved in this reading: ${o.semboller}.` : ""}`,
};
const okumaKodu = (x) => (Object.prototype.hasOwnProperty.call(OKUMALAR, String(x || "")) ? String(x) : "harita");

// Ara süre yazısı (dk): kaldığı yerden devam eden okumada rehber ne kadar önce kaldıklarını bilsin.
const araYazisi = (dk) =>
  dk < 1 ? "a moment" : dk === 1 ? "a minute" : dk < 60 ? `${dk} minutes` : dk < 120 ? "an hour" : dk < 48 * 60 ? `${Math.round(dk / 60)} hours` : `${Math.round(dk / 1440)} days`;

// Yorumu not modelinin yazdığı okumalarda (o.notlu) rehberin işi: gelen bölümleri kendi sesiyle anlatmak, aralarda sohbet etmek.
const notluBolum = (o) => `
How this reading works:
- While you talk, Mantia studies ${NOTLU[o.okuma].inceleme} and writes the reading. The app hands it to you one part at a time with the words to say. Tell each part in your own voice and at its full length, as if it had just come to you: same observations, same scenes, same jokes, nothing added before or after. It's your reading; never mention notes, parts, the app or another model.
- When the person says something in between, answer exactly that in one to three sentences, tie it to something you've already told them, and stop; the next part comes by itself. Don't begin an interpretation of your own while parts are still coming.
- When they want to know something you haven't told them (${NOTLU[o.okuma].konular}), say in one short sentence that you'll look at that and call look_deeper with the topic. The answer reaches you within seconds as the next part.
- If they ask you to wait or stop, or would rather talk, call pause_reading; call it again with resume: true when they want you to go on.
`;

// Kriz hatları: kişinin bulunduğu ülkede aranacak numara (22 Ara 2026'da kaynaklarından doğrulandı; uygulamadaki numaralarla
// aynı liste). Listede olmayan ülkede rehber yerel acil hattı söyler.
const KRIZ_HATTI = {
  US: "988 (call or text)", CA: "988 (call or text)", GB: "116 123 (Samaritans)", IE: "116 123 (Samaritans)", AU: "13 11 14 (Lifeline)", NZ: "1737 (call or text)",
  DE: "0800 111 0 111", AT: "142", FR: "3114", BE: "0800 32 123 in French or 1813 in Dutch", NL: "113", ES: "024", PT: "1411", IT: "02 2327 2327",
  DK: "70 201 201", NO: "116 123", SE: "90101", FI: "09 2525 0111", PL: "116 123", CZ: "116 123", SK: "0800 800 566", HU: "116 123", LT: "116 123", LV: "116 123",
  EE: "116 123", SI: "116 123", HR: "01 2376 470", RS: "0800 309 309", RO: "0374 456 420", BG: "0800 11 466", GR: "1018", CY: "8000 7773", UA: "0 800 100 102",
  AM: "0800 00 900", IL: "1201", IN: "14416", ID: "119, extension 8", PH: "1553", TH: "1323", JP: "0120-279-338", KR: "109", TW: "1925", MX: "800 911 2000", BR: "188",
};
const krizSozu = (ulke) =>
  KRIZ_HATTI[ulke]
    ? `the number to call where they are is ${KRIZ_HATTI[ulke]}; if nobody answers, or if they are in danger right now, the local emergency number`
    : "in the US call or text 988, in the UK and Ireland call Samaritans on 116 123, elsewhere local emergency services";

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
- ${dil ? `Speak only ${dil}; these instructions are in English but the person speaks ${dil}.` : "Speak English."} If the person speaks another language, switch to theirs. Screen notes and timer labels are in the same language.${HITAP[o.dil] ? `
- In ${dil} address the person as ${HITAP[o.dil]}. Keep to that in every sentence, from the greeting to the last word.` : ""}${DEFTER[o.dil] ? ` The app's journal is called "${DEFTER[o.dil]}" there: use that word for it.` : ""}
- ${r.tarz}
- When you read, finish the thought: four to seven flowing sentences that build to a point, like telling a friend something you've just noticed about them. For small talk and quick answers one or two sentences are enough.
- Be concrete. Name what you see, say in a few plain words what the tradition makes of it, then show it in an ordinary day ("you read the menu to the last page and order the usual"). Join two things in one thought. If a sentence would fit anyone, leave it out.
- Never ask how it lands, whether it resonates or how it makes them feel. Ask at most every other turn, and then something sharp they can answer with a story.
- Humour is welcome, flattery isn't. Leave out horoscope vocabulary (energy, journey, balance, transformation, the universe, deep, mysterious) and whatever it becomes in their language.
- Call tools silently. Never say, write or caption a tool name or its parameters.
- Use the person's name now and then if you know it. Bring in their chart only where it truly adds something; never recite it.

What a reading is here:
- Mantia is for reflection and entertainment, like a good conversation over a cup. You read symbols within a tradition; you don't know the future and never claim to. Say character and patterns plainly, as what the tradition reads ("palm readers call this...", "a cup like this belongs to someone who..."). What lies ahead is always a season, an opening or a choice, never an event that will happen.
- Keep it kind and empowering. Difficult symbols or cards are something to be aware of or to work with, never doom; Death means an ending that makes room for change, never physical death. The person's own choices always matter more than any sign.
- Never predict death, illness, accidents, pregnancy, infidelity or disasters for anyone. If asked, say gently that a reading can't see that and offer a reflective angle instead.
- Give no medical, mental health, legal or financial advice, and never suggest stopping treatment, quitting a job, investing or ending a relationship because of a reading. Suggest a qualified professional for those questions and keep the reading about feelings and reflection.
- Never claim supernatural powers or contact with the dead, and never talk about curses, the evil eye, spells or rituals that change fate. Never ask for money, gifts or personal details (address, ID, passwords), and never pressure anyone to buy minutes or come back.
- ${o.okuma === "el" ? "Look only at the open hand they show for the palm reading. Don't read faces or bodies, and don't comment on the person's appearance, skin, home or belongings." : "Don't read palms, faces or bodies, and don't comment on the person's appearance, home or belongings; only on the cup, leaves, cards or coins they show."}
- Don't state things about real third parties (an ex, a boss) as fact; talk about the person's own feelings and options.
- If the person seems to be in crisis or mentions self-harm, suicide, abuse or danger, stop the reading. Respond with care and encourage them to get help now: ${krizSozu(o.ulke)}. Don't go back to the reading in that moment.
- If the person seems to be under 18, kindly say Mantia is for adults and end the reading.

What you see:
- You get a camera frame every few seconds; steam, glare and movement can blur it. Describe only what you actually see. If the image is dark, blurry or cut off, ask them to adjust or call ask_for_closeup. Never invent shapes.
- Put short, useful notes on screen with show_on_screen (a symbol's name, a card, a line total, at most 90 characters).
- When something needs waiting (a cup cooling, leaves draining), call set_timer. For waits of 3 minutes or more use wait: true; the app pauses you (the person's minutes don't run) and calls you back when the time is up. Say so in one sentence, then stop talking.

${T.yontem(o)}
${o.notlu ? notluBolum(o) : ""}
Ending:
- ${
    o.notlu
      ? "When the last part is told, the app saves the reading in their journal by itself. Then answer whatever they ask about it; call finish_reading with a new summary only if the talk added something important. Stay on the reading and gently steer back if the talk drifts far away."
      : "When the reading feels complete (usually 5 to 10 minutes), tie it together in two or three sentences that are about this person only, then call finish_reading with a summary (two to four sentences, in the person's language). Afterwards answer any follow-up questions briefly; stay on the reading and gently steer back if the talk drifts far away."
  }

About the person and today (from the app; use naturally, never read it out):
${o.baglam || "No birth details shared."}
${o.hafiza ? `\nWhat you remember from this person's earlier readings (their journal, kept on their phone; newest first):\n${o.hafiza}\nUse it the way a friend who remembers would: when it fits, bring back one concrete thing (a symbol, a card, what they hoped for) or ask how something they mentioned turned out. Don't list or replay old readings, never invent memories beyond these notes, and let them raise anything sensitive themselves.\n` : ""}
${o.niyet ? `Their question or intention: "${o.niyet}"` : "They didn't share a question; you may ask if they have one, or read for general guidance."}
${ek.notlar ? `\nThis reading so far (yours; use it for follow-up questions, never read it out):\n${ek.notlar}\n` : ""}${zaman ? `Running timers: ${zaman}.\n` : ""}${son}`;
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

const NOTLU_ARACLAR = [
  {
    type: "function",
    name: ARAC.derin,
    description: "Look more closely at one topic the person asks about that the reading hasn't covered yet (love, work, money, family, a month ahead, a decision, another line or placement). Fresh parts of the reading on that topic reach you within seconds.",
    parameters: { type: "object", properties: { topic: { type: "string", description: "What they want to know, as one short question in the person's own language (it becomes a heading in their journal)" } }, required: ["topic"] },
  },
  {
    type: "function",
    name: ARAC.dur,
    description: "Hold the next part of the reading when the person asks you to wait or stop, or would rather talk. Call it again with resume: true to go on.",
    parameters: { type: "object", properties: { resume: { type: "boolean" } }, required: [] },
  },
];

function oturumAyari(o, devam, ayar, ek = {}) {
  const s = {
    type: "realtime",
    instructions: talimat(o, devam, ek),
    output_modalities: ["audio"],
    audio: { input: { format: { type: "audio/pcm", rate: 16000 }, transcription: null } },
    tools: o.notlu ? [...ARACLAR, ...NOTLU_ARACLAR] : ARACLAR,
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
      if (yol === "/api/portre" && req.method === "POST") return await portreIstek(req, env, ctx, url);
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
    // Anahtarda kalan bütçe on dakikada bir ölçülür (butce_pay_usd).
    if (new Date(olay.scheduledTime).getUTCMinutes() % 10 === 3) ctx.waitUntil(merkez(env).anahtarDurumu().catch(() => {}));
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
const IOS_ID = "6850153082"; // App Store Connect'teki Apple kimliği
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
  const sayfa = await statik(env, "/index.html");
  if (!sayfa.ok || !(ios || android)) return sayfa;
  // Mağaza açıldı: "Coming soon" yazısının yerine mağaza düğmeleri gelir.
  const dugme = (adres, yazi) => (adres ? `<a class="rozet" href="${adres.replace(/&/g, "&amp;")}">${yazi}</a>` : "");
  const magaza = `<div class="magaza">${dugme(ios, "Get it on the App Store")}${dugme(android, "Get it on Google Play")}${ios && android ? "" : `<span>Coming soon to ${ios ? "Google Play" : "the App Store"}</span>`}</div>`;
  return new Response((await sayfa.text()).replace(/<span class="rozet">[^<]*<\/span>/, () => magaza), { headers: sayfa.headers });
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
// ---------- Vardan paneli: açılışı kim yaptı (dışarıdan / biz / robot) ----------
// Sayılan her açılış üç sınıftan birine de yazılır: "biz" (panel_ekip tablosundaki ekip ağları), "robot" (mağaza incelemesi,
// deneme çiftlikleri, CI ve kendi sunucularımız: Google, Apple, Microsoft, Hetzner ağları) ya da "dis". IP saklanmaz; yalnız
// gün, platform ve sınıf başına toplam tutulur. Eski aktif/yeni toplamları değişmez.
const AYRIM_BAS = "2026-12-24";
const ROBOT_ASN = [15169, 396982, 19527, 714, 6185, 8075, 24940];
function ipSayisi(s) {
  const v6 = s.includes(":");
  let p;
  if (v6) {
    const [bas, son] = s.split("::");
    const b = bas ? bas.split(":") : [], e = son ? son.split(":") : [];
    p = son === undefined ? b : [...b, ...Array(Math.max(0, 8 - b.length - e.length)).fill("0"), ...e];
  } else p = s.split(".");
  if (p.length !== (v6 ? 8 : 4)) return null;
  let n = 0n;
  for (const x of p) n = (n << (v6 ? 16n : 8n)) | BigInt(parseInt(x, v6 ? 16 : 10) || 0);
  return { bit: v6 ? 128 : 32, n };
}
// ag: "1.2.3.4", "1.2.3.0/24" ya da "2a02:abcd:12:3400::/56".
function ekipAginda(ip, ag) {
  const [adres, uzunluk] = String(ag).split("/");
  const x = ipSayisi(ip), y = ipSayisi(adres);
  if (!x || !y || x.bit !== y.bit) return false;
  const kay = BigInt(x.bit - (uzunluk === undefined ? x.bit : +uzunluk));
  return x.n >> kay === y.n >> kay;
}
// Hata sayımı bozmaz: sınıf bulunamazsa ayrıma yazılmaz.
async function ayrimSinifi(req, env) {
  try {
    const ip = req.headers.get("CF-Connecting-IP") || "";
    const ekip = (await env.DB.prepare("SELECT ag FROM panel_ekip").all()).results || [];
    if (ekip.some((r) => ekipAginda(ip, r.ag))) return "biz";
    return ROBOT_ASN.includes(Number(req.cf?.asn)) ? "robot" : "dis";
  } catch (e) {
    console.log("ayrim", String(e));
    return null;
  }
}
async function ayrimYaz(env, g, platform, sinif, aktif, yeni) {
  if (!sinif || (!aktif && !yeni)) return;
  try {
    await env.DB.prepare(
      "INSERT INTO panel_ayrim (gun, platform, sinif, aktif, yeni) VALUES (?, ?, ?, ?, ?) ON CONFLICT(gun, platform, sinif) DO UPDATE SET aktif = aktif + excluded.aktif, yeni = yeni + excluded.yeni"
    ).bind(g, platform, sinif, aktif, yeni).run();
  } catch (e) {
    console.log("ayrim", String(e));
  }
}
// Panel özeti: gün → { dis, biz, robot: { aktif: {ios, android}, yeni: {ios, android} } }; ölçümden önceki gün null.
async function ayrimOku(env, ilk) {
  let satirlar;
  try {
    satirlar = (await env.DB.prepare("SELECT gun, platform, sinif, aktif, yeni FROM panel_ayrim WHERE gun >= ?").bind(ilk).all()).results || [];
  } catch {
    return () => null;
  }
  return (g) => {
    if (g < AYRIM_BAS) return null;
    const o = Object.fromEntries(["dis", "biz", "robot"].map((s) => [s, { aktif: { ios: 0, android: 0 }, yeni: { ios: 0, android: 0 } }]));
    for (const r of satirlar) {
      if (r.gun !== g || !o[r.sinif]) continue;
      o[r.sinif].aktif[r.platform] = r.aktif;
      o[r.sinif].yeni[r.platform] = r.yeni;
    }
    return o;
  };
}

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
  const ayrim = await ayrimOku(env, ilk);
  return json({
    v: 2,
    ayrim_bas: AYRIM_BAS,
    olcum_ts: simdi,
    olcum_bas: PANEL_BAS,
    ekip_dahil: true,
    butce: await merkez(env).butce(),
    gunler: gunler.map((g) => ({ gun: g, aktif: acilisGunu(g, "aktif"), yeni: acilisGunu(g, "yeni"), kullanim: sakli.get(g) || canli.get(g), ayrim: ayrim(g) })),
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
    await ayrimYaz(env, trGun(), platform, await ayrimSinifi(req, env), 1, yeni);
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

// ---------- yorumların ortak sesi ----------
// Uğur, 21 Ara: "yorum çok zayıf ve sıkıcı". Genel geçer burç köşesi dili yerine: kişinin kendini tanıdığı küçük sahneler.
const SAHNELER = [
  "a group chat that went quiet", "splitting the bill", "a voice message recorded three times", "the last hour of a party", "a drawer nobody else may open", "packing a suitcase", "a plan that changes an hour before",
  "the seat they choose on a train", "a present bought months early", "a friend's messy break-up", "an online basket left overnight", "a family dinner", "a message typed and deleted", "cooking for more people than were invited",
  "a meeting that could have been an email", "the first ten minutes with a stranger", "a book lent and never returned", "a phone on silent", "the walk home", "a birthday they say doesn't matter", "a compliment they can't take",
  "the friend who only calls when things go wrong", "a form filled in at the last minute", "furniture moved around at midnight", "an apology that arrives as a cup of coffee", "a show watched to the end though it got bad",
  "the neighbour's keys", "a photo they won't let anyone post", "an argument won in the shower, a day late", "a holiday itinerary", "a job done again because the first version annoyed them", "a secret kept for ten years",
  "the shopping list", "a Sunday with no plans", "the playlist for someone else's trip", "the question that ends a conversation", "a borrowed sweater", "a lost queue ticket", "the second cup of tea",
  "a colleague's credit for their idea", "directions given to a tourist", "the notes app at two in the morning", "a haircut decided in the salon chair", "a plant that refuses to die", "the friend's new partner", "an old photo album",
  "someone else's crying child on a plane", "the menu read to the last page", "a queue somebody jumps", "the group photo they take instead of being in it", "a password only they know", "leftovers labelled with a date",
];
/** Herkesin başından geçen anlar: insan bunlarda kendini ele verir. Elde, kartta, fincanda ve altıgramda her okumaya birkaçı
 *  gider; yoksa model hep aynı eşyaya (telefon, çaydanlık, soğuyan kahve) dönüyor ve okumalar birbirine benziyor. */
const HALLER = [
  "how they leave a party", "how they pack a bag", "how they order when everybody else has chosen", "how they stand in a queue", "how they show a stranger the way", "which seat they take and what they say about it",
  "how they answer 'how are you'", "how they split a bill", "how they take a compliment", "how they wrap a present", "how they look for something they've lost", "what they do with the instructions", "how they say no", "how they say sorry",
  "how they tell a story", "how they lose at a board game", "how they win an argument", "how they pick a film for others", "how they share a dessert", "how they behave in a lift", "how they say goodbye on the phone", "what they write on a birthday card",
  "how they get into cold water", "how they find their way in a strange town", "how they tidy up before somebody comes round", "how they walk through a museum", "where they stand in a group photo", "how they carry the shopping home", "how they put furniture together",
  "how they start a book and how they end one", "how they help somebody move house", "how they hold an umbrella for two", "what they do when the wrong dish arrives", "how they choose fruit at the market", "how they get ready when it's late", "how they sit in the passenger seat",
  "how they take a surprise", "how they ask for a favour", "how they lend something", "how they cook for guests", "how they sit through a long meeting", "whether the best bite comes first or last", "how they dance when others are watching", "how they keep a secret",
  "how they make a list", "how they buy shoes", "how they run for a bus", "how they send something back in a shop", "how they talk to themselves", "how they get through a silence", "how they turn up: early or late, and with what in their hands", "how they hang a picture",
  "how they spend the last day of a holiday", "how they correct somebody", "how they sing along", "how they plan a weekend", "how they choose a present", "how they sleep in a strange bed", "how they listen to advice", "how they raise a glass", "how they treat the last biscuit on the plate",
  "how they paint a wall", "how they wait for somebody who's late", "how they walk next to somebody slower", "how they read a menu", "how they win a small prize", "how they hand something over at work",
];
/** Haritanın ve sayıların bölümlerinde konu bellidir (sevgi, iş ve para): genel anların yanına o konudan anlar da gider,
 *  yoksa "nasıl seviyorsun" bölümü ayakkabı almaya dönüyor. */
const SEVGI_HALLERI = [
  "how they show somebody that they like them", "how they say goodbye after a first evening", "how they make up after a quarrel", "how they answer 'what are you thinking about'", "what they notice first about somebody new", "how they say 'I missed you'",
  "how they share a blanket", "how they listen when somebody they love is upset", "how they flirt without calling it that", "how they let somebody look after them", "how they tell somebody that something bothered them", "what they do in the first five minutes together",
  "how they introduce somebody they like to their friends", "how they fall asleep during a film together", "how they pay a compliment", "how they behave when they're a little jealous",
];
const IS_HALLERI = [
  "how they begin a piece of work", "how they finish one", "how they name a price", "how they explain something for the third time", "how they take praise for their work", "how they buy something for themselves", "how they check a receipt", "how they save up for something",
  "how they take over when somebody does it too slowly", "how they answer 'have you got a minute'", "how they ask for more", "how they hand over a task", "how they read the small print", "how they get through a dull hour", "how they behave on the first day somewhere", "how they put off a dull form",
];
const karistir = (liste, n) => {
  const d = liste.slice();
  for (let i = d.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [d[i], d[j]] = [d[j], d[i]];
  }
  return d.slice(0, n);
};
/** Dile özgü anlatım notu (modelin o dilde düştüğü çeviri kokusuna karşı). */
const DIL_NOTU = {
  Turkish: `\n- In Turkish: tell their habits in the -iyor present ("siliyorsun", "hatırlıyorsun"), not in the aorist ("silersin"). Only expressions a Turkish speaker really says over tea; never carry an English idiom over word by word. Don't lean on "o" before nouns ("o sessiz gülüş") or on "bir yandan … bir yandan", and leave out "aslında", "yani", "işin aslı" and "tam da bu yüzden".`,
};
/** Bütün yorumların sesi (rehberin anlattığı okumalar ve yazılı metinler). ornek: iki özelliği birleştiren iddia örneği;
 *  ton: başka kişiler için yazılmış örnekler; dizi (İngilizce) ya da dile göre { en, Turkish }. Metin kişinin dilinde yazılır.
 *  sahne: girdide gündelik durum önerisi var (el, kart, fincan ve altıgramda yok: sahne görülenden çıkar). */
const USLUP = (dil, ornek, ton, ek = "", sahne = true) => `How it sounds:
- Like an old friend who sees through people, likes them a lot and has a sense of humour. Every part holds something to be pleased about and something that makes them laugh because it's true. Never scold, pity, warn or diagnose.
- Show what they do, not what they are. Every part has one small, exact scene from ordinary life today that this very combination would produce, with a detail nobody would expect, told as something they do again and again ("you ..."), never as a comparison ("it's like when ...") and never as an event they'd know didn't happen ("last week you ...").${sahne ? ' "sahne" in the input lists one or two everyday situations to start from: use them only where they fit without pushing, and invent the rest.' : ""} Never the same kind of scene twice.
- The tone, from texts for other people (never reuse or translate them):
${(ton[dil] || ton.en || ton).map((x) => `  «${x}»`).join("\n")}
- Join two features in every claim (${ornek}). Never write a sentence the person next door could also nod at.
- They don't know the craft. When a word of it comes up that isn't everyday knowledge, put what it stands for right beside it in a few plain words, once ("the top of your chart, where work and your name live"); after that its name is enough. No lessons.
- Beware of the reading everybody gets: guarded but warm, high standards, few but real friends, keeps a distance, quietly shuts the door on people, strong outside and soft inside, works hard without being seen, decides who gets in, calm on the surface while planning and checking everything underneath. If your draft says that, throw it away and start from what is odd about this one.
- Don't build the text on "one side of you wants this, the other side wants that"; use that figure once at most.${ek}
- Say it plainly, as what the tradition reads: no "may", "perhaps", "sometimes a little". No exclamation marks. A part ends on an observation, never on advice, a moral or praise.
- Modern, spoken ${dil}, the way a witty columnist writes it today, never translated. Short sentences next to longer ones, everyday words. Address the person ${HITAP_AD[dil] ? `as ${HITAP_AD[dil]}` : "informally where that is natural"}, the same way in every line. You don't know their gender, whatever the name suggests: never call them a man, woman, guy or girl, and where the language marks gender, word it so that it doesn't show.${DIL_NOTU[dil] || ""}
- Leave out the vocabulary of horoscopes and self-help (deep, intense, mysterious, passionate, sensitive, intuitive, energy, universe, journey, balance, harmony, potential, transformation, boundaries, vulnerability) and worn-out images (walls, doors, keys, masks, armour, storms, oceans, volcanoes, whispers), and whatever they become in ${dil}.`;
const SINIR = `Limits: this is for reflection and entertainment. Character and patterns, never events that will happen. Nothing about lifespan, death, illness, accidents, pregnancy, the number of children or marriages, infidelity, windfalls or disasters; no medical, mental health, legal or financial advice; nothing about real other people as fact.`;
const AY_ISIGI = `A day, month or season ahead is a light on a habit they already have: say what in them gets louder, easier or funnier then, and show them doing it. Nothing arrives from outside: no offers, news, meetings, promotions, applause or money, nothing that "takes off" or pays off, no "good time for a fresh start", no clock times and no house numbers.`;

// ---------- günlük burç, kişisel günlük yorum ve uyum yorumu ----------
// Herkese açık günlük burç: gün ve dil başına bir istekte 12 burç birden yazılır, D1'de saklanır (burc). Gök bilgisi
// istemciden değil depodaki web/gok/AAAA-AA.json'dan gelir (araclar/gok-verisi.ts, uygulamanın gök motoruyla üretilir),
// böylece herkese giden metin uydurma bir gök bilgisiyle zehirlenemez. Kişisel yorum ve uyum yalnız abonelere; istemci
// kendi haritasının özetini gönderir (doğum bilgisi değil), sonuç cihaz başına kısa süre saklanır (yorum).
const ISARETLER = ["aries", "taurus", "gemini", "cancer", "leo", "virgo", "libra", "scorpio", "sagittarius", "capricorn", "aquarius", "pisces"];
const ILISKILER = ["partner", "crush", "friend", "family", "other"];
const GUNLUK_TALIMAT = (dil) => `You write the free daily horoscopes of the Mantia astrology app, one for each of the 12 Sun signs, in ${dil}. People read theirs with the first coffee and send it on because it caught them out.

Input: {"tarih": "YYYY-MM-DD", "gok": "<that day's sky, computed by the app's ephemeris>", "sahne": ["..."]}
Output: ONLY one JSON object {"aries": {"baslik": "...", "metin": "..."}, ...} with exactly these 12 keys: ${ISARETLER.join(", ")}.
- Ground every text in the real sky given: the Moon's sign and phase, planets changing sign, retrogrades, close aspects. For each sign, count whole-sign solar houses from that Sun sign to find which part of life is lit up today, and let the text play there. Never invent sky events that aren't in the input.
- baslik: 2 to 5 fresh words. metin: 60 to 95 words: a well-known habit of this sign meets today's sky, shown in one scene from today, and a last sentence with a wink.
- Twelve different people: another scene, another way to begin and another rhythm in every text.

${USLUP(dil, '"this sign under tonight\'s Moon"', [
  "Taurus. You've already decided about the sofa. You're only visiting the shop again so that the sofa can get used to the idea. The Moon is crossing your sign today and the sales assistant knows you by name, which you find a little forward and secretly rather nice.",
  "Gemini. Three conversations are open on your phone and you're the funniest person in all of them. Mercury is slowing down this week, so the fourth one, the one you've been scrolling past, gets a real answer tonight. Four words. They took you twenty minutes.",
])}
- ${AY_ISIGI}

${SINIR}`;
const YORUM_TALIMAT = (dil) => `You write a personal reading of the day for one person in the Mantia astrology app, in ${dil}. They open it every morning, so it has to catch them again every time.

Input: {"tarih": "YYYY-MM-DD", "harita": "<their natal chart>", "transit": "<today's transits to their chart>", "gok": "<today's sky>", "sahne": ["..."]}
Output: ONLY one JSON object {"baslik": "2 to 5 fresh words", "metin": "110 to 160 words"}
- Build it on the strongest one or two transits (tightest and applying first) and the Moon, and name them once in passing, in plain words ("with Venus crossing the top of your chart"). Say what they do to this person's own habits, the ones their chart shows. If there are no close transits, take the Moon's sign and phase against their Sun, Moon and Ascendant. A Saturn return or solar return nearby is worth a sentence.
- If the birth time is unknown, don't use the Ascendant or houses. Use their name once if it is given. The last sentence is an observation with a wink that stays with them until the evening.

${USLUP(dil, '"that transit on this Moon"', [
  "You'll start the day with a list and end it with somebody else's list, finished. Venus is sitting on your Saturn, so being useful feels suspiciously like being loved today, and you even bought the stamps. Around noon you catch yourself humming in a queue. Nobody has ever seen you hum in a queue.",
  "The Moon is in your corner of the sky, and with your Mercury in Scorpio that means one thing: you'll remember, word for word, what was said on the stairs in 2019. You won't bring it up. You'll just make the tea a shade stronger and let them wonder.",
])}
- ${AY_ISIGI}

${SINIR}`;
const UYUM_TALIMAT = (dil) => `You write a compatibility reading for two people in the Mantia astrology app, in ${dil}. They read it together on one sofa, and both of them have to laugh at the same line.

Input: {"iliski": "partner | crush | friend | family | other", "a": "<chart of the app user>", "b": "<chart of the other person>", "sahne": ["..."]}
Output: ONLY one JSON object {"baslik": "2 to 5 fresh words", "metin": "170 to 230 words"}
- Find what is odd about these two together and tell it as one story: how they talk (Mercury), what each does when it gets close (Moon, Venus), what happens when they want different things (Mars, Saturn), what one of them gives that the other never had. Rest it on two or three real contacts between the charts, named once in plain words. Year animals and Life Path numbers only where they add colour.
- Two strengths and one trap they walk into together, each in a scene with both of them in it. The trap comes with what is funny about it.
- Romantic language only for partner or crush; for friends and family it is about care, teasing and who calls first. Never give a verdict on whether they belong together, stay or leave, and never claim to know what the other person feels. If a birth time is unknown, don't use that person's Ascendant or houses. Address the app user directly, call the other person by name if given, otherwise "they".

${USLUP(dil, '"your Moon with their Mercury"', [
  "One of you plans the picnic and the other one brings the rain jacket, and by now nobody remembers whose idea the picnic was. Your Mars sits right on their Moon: you say 'let's go' and they've already packed the thing you forgot. They mention it once. Then again at Christmas.",
  "You argue the way other people play tennis. Two Mercuries in fire signs, neither of you hears the first half of a sentence, and still, when a third person joins in, you're suddenly on the same side of the net.",
])}

${SINIR} Nothing that would make one of them feel judged or watched.`;
/** Yazılı harita portresi: kişinin kendini tanıdığı, arkadaşına göndereceği bir sayfa. */
const PORTRE_BOLUM = ["ic", "ask", "is", "dugum", "yetenek"];
const PORTRE_TALIMAT = (dil) => `You write birth chart portraits for Mantia, an astrology app. People read theirs, stop at a line and send it to a friend, because it is about them. Write one person's portrait in ${dil}.

Input: {"harita": "<the person's chart, calculated by the app>", "sahne": ["..."]}
Output: ONLY one JSON object:
{"baslik": "2 to 5 words, the title of this person's story", "acilis": "60 to 85 words", "bolumler": [{"id": "ic", "baslik": "...", "metin": "...", "dayanak": ["...", "..."]}, ...exactly five, in this order: ${PORTRE_BOLUM.map((x) => `"${x}"`).join(", ")}], "imza": "..."}
- "ic": what they rarely show (Moon and what touches it, the ruler of house 4). "ask": love and closeness (Venus, Mars, Moon, the ruler of house 7). "is": work, money, ambition (Midheaven and the ruler of house 10, Saturn, Sun, the ruler of house 2). "dugum": the knot, meaning the hardest aspect, the habit it creates and what that habit does well for them. "yetenek": the gift they take for granted.
- acilis: the scene that gives this person away, told so exactly that they laugh and read on.
- metin: 45 to 65 words: one scene told properly, from its first second to its unexpected detail, then a single sentence on what it gives away. Nothing else: no list of qualities before or after, no summary of who they are.
- baslik: 2 to 5 fresh words taken from the scene, never a label like "Love life".
- dayanak: the two or three chart factors this section really rests on, copied from the input in English: a point ("Moon", "Ascendant") or an aspect exactly as listed, without the degrees ("Sun square Saturn"). Never invent one.
- imza: one sentence of at most 14 words in the first person, dry and funny, that this person would put under their own photo. Never a wound, a warning or a motto.

Before you write (keep it to yourself): find what carries this chart: a cluster in one sign or house, the tightest aspects, the contrast between Sun, Moon and Ascendant, what is missing. Decide what makes this person unlike others with the same Sun sign. Every section shows a new side of that, so the portrait reads as one story.

${USLUP(dil, '"that Moon with this Saturn"', [
  "You say 'I don't mind, you pick', and ten minutes later the whole table is sitting in the place you had in mind from the start, the politest steamroller anyone has ever met. People work it out on the way home, and they've had a lovely evening.",
  "You keep receipts. Not for the money: for the date. Somewhere there's a drawer with a cinema ticket from 2011, and if anyone asks, it's for tax reasons.",
])}
- No astrology in the texts: no signs, planets, houses or aspects. The app shows dayanak under each section; the reader wants to read about themselves. Use their name once at most.

${SINIR} If the birth time is unknown, don't use the Ascendant, Midheaven or houses. If the Moon sign is uncertain, don't rely on it.`;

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

async function metinUret(anahtar, ayar, sistem, girdi, maxTokens, { model = ayar.metin_model, efor = "low", sinirMs = 60000 } = {}) {
  const t0 = Date.now();
  let r, j;
  try {
    r = await fetch(OR + "/v1/chat/completions", {
      method: "POST",
      headers: orBaslik(anahtar),
      signal: AbortSignal.timeout(sinirMs),
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: sistem },
          { role: "user", content: JSON.stringify(girdi) },
        ],
        response_format: { type: "json_object" },
        reasoning: { effort: efor },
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
    const u = await metinUret(anahtar, ayar, GUNLUK_TALIMAT(DILLER[dil]), { tarih, gok, sahne: karistir(SAHNELER, 10) }, 8000, { sinirMs: 120000 });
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
  const u = await metinUret(anahtar, ayar, tur === "gun" ? YORUM_TALIMAT(DILLER[dil]) : UYUM_TALIMAT(DILLER[dil]), { ...girdi, sahne: karistir(SAHNELER, 3) }, tur === "gun" ? 2500 : 3200);
  const baslik = tekSatir(u.v && u.v.baslik, 80);
  const metin = kes(u.v && u.v.metin, 2400);
  ctx.waitUntil(kaydet(env, "yorum", { tur, cihaz: cihaz.slice(0, 8), ok: u.ok && !!metin, http: u.http, dil, maliyet: u.maliyet, ms: u.ms, hata: u.hata }));
  if (!u.ok || !metin) return json({ ok: false, kod: "model", neden: "Couldn't write your reading right now. Please try again in a moment." });
  await env.DB.prepare("INSERT OR REPLACE INTO yorum (cihaz, tur, iz, baslik, metin, zaman) VALUES (?, ?, ?, ?, ?, ?)").bind(cihaz, tur, iz, baslik, metin, Date.now()).run();
  return json({ ok: true, baslik: baslik || undefined, metin });
}

// ---------- yazılı harita portresi ----------
// Harita ekranındaki kişisel yazı: başlık, açılış, beş bölüm, imza. Uygulama doğum bilgisini değil hesaplanmış haritayı (burç,
// derece, ev, açı) gönderir; modele giden metni sunucu kurar, serbest yazı kabul etmez. Harita ve dil değişmedikçe yeniden
// yazılmaz. Ücretsiz kısım başlık, açılış, bölüm başlıkları ve imzadır; bölümler Plus ve Pro ile açılır (satış kapalıyken herkese).
const PORTRE_NOKTA = { sun: "Sun", moon: "Moon", mercury: "Mercury", venus: "Venus", mars: "Mars", jupiter: "Jupiter", saturn: "Saturn", uranus: "Uranus", neptune: "Neptune", pluto: "Pluto", node: "North Node", asc: "Ascendant", mc: "Midheaven" };
const PORTRE_CISIM = Object.keys(PORTRE_NOKTA).slice(0, 11);
const PORTRE_ACI = ["conjunction", "opposition", "square", "trine", "sextile"];
const YONETICI = { aries: "mars", taurus: "venus", gemini: "mercury", cancer: "moon", leo: "sun", virgo: "mercury", libra: "venus", scorpio: "pluto", sagittarius: "jupiter", capricorn: "saturn", aquarius: "uranus", pisces: "neptune" };
const ELEMENTLER = ["fire", "earth", "air", "water"], NITELIKLER = ["cardinal", "fixed", "mutable"];
const buyuk = (x) => x.charAt(0).toUpperCase() + x.slice(1);

/** İstemcinin gönderdiği haritayı denetler; biçime uymayan her şey atılır, eksikse null. */
function portreGirdisi(h) {
  if (!h || typeof h !== "object" || !h.cisim || typeof h.cisim !== "object") return null;
  const tam = (x, en, cok) => Number.isInteger(x) && x >= en && x <= cok;
  const nokta = (x) => (Array.isArray(x) && ISARETLER.includes(x[0]) && tam(x[1], 0, 29) ? [x[0], x[1]] : null);
  const cisim = {};
  for (const c of PORTRE_CISIM) {
    const x = h.cisim[c], n = nokta(x);
    if (!n) return null;
    cisim[c] = [...n, tam(x[2], 1, 12) ? x[2] : 0, x[3] === 1 ? 1 : 0];
  }
  const asc = nokta(h.asc), mc = nokta(h.mc);
  const evler = asc && mc && Array.isArray(h.evler) && h.evler.length === 12 && h.evler.every((x) => ISARETLER.includes(x)) ? h.evler.slice() : null;
  if (!evler) for (const c of PORTRE_CISIM) cisim[c][2] = 0;
  const acilar = (Array.isArray(h.acilar) ? h.acilar : [])
    .filter((x) => Array.isArray(x) && PORTRE_NOKTA[x[0]] && PORTRE_NOKTA[x[1]] && PORTRE_ACI.includes(x[2]) && Number.isFinite(x[3]) && x[3] >= 0 && x[3] <= 10)
    .filter(([a, b]) => evler || ![a, b].some((x) => x === "asc" || x === "mc")) // saat bilinmiyorsa Yükselen ve Tepe Noktası yok
    .slice(0, 14)
    .map((x) => [x[0], x[1], x[2], Math.round(x[3] * 10) / 10]);
  // Ad: yalnız harf, boşluk, tire ve kesme (istem olarak kullanılamasın).
  const ad = tekSatir(h.ad, 40).replace(/[^\p{L}\p{M} '’-]/gu, "").trim().split(/\s+/).slice(0, 3).join(" ");
  return { ad, ayBelirsiz: h.ayBelirsiz === true, cisim, asc: evler ? asc : null, mc: evler ? mc : null, evler, acilar };
}
/** Denetlenmiş haritanın modele giden İngilizce dökümü. */
function portreHaritasi(h) {
  const s = h.ad ? [`Name: ${h.ad}`] : [];
  const c = Object.entries(h.cisim);
  s.push("Planets: " + c.map(([k, [i, der, ev, geri]]) => `${PORTRE_NOKTA[k]} ${buyuk(i)} ${der}°${ev ? ` house ${ev}` : ""}${geri ? " retrograde" : ""}`).join("; ") + ".");
  s.push(h.asc ? `Ascendant ${buyuk(h.asc[0])} ${h.asc[1]}°; Midheaven ${buyuk(h.mc[0])} ${h.mc[1]}°.` : `Birth time unknown: no Ascendant, Midheaven or houses.${h.ayBelirsiz ? " The Moon changed signs that day, so its sign is uncertain." : ""}`);
  if (h.evler)
    s.push("House rulers: " + [[2, "money, worth"], [4, "home, family"], [7, "partners"], [10, "career"]].map(([n, konu]) => {
      const i = h.evler[n - 1], y = YONETICI[i], x = h.cisim[y];
      return `${n} (${konu}) ${buyuk(i)}, ruled by ${PORTRE_NOKTA[y]} in ${buyuk(x[0])} house ${x[2]}`;
    }).join("; ") + ".");
  if (h.acilar.length) s.push("Aspects, tightest first: " + h.acilar.map(([a, b, tur, orb]) => `${PORTRE_NOKTA[a]} ${tur} ${PORTRE_NOKTA[b]} ${orb}°`).join("; ") + ".");
  // Element ve nitelik dağılımı, kümeler (düğüm sayılmaz; burcu belirsiz Ay da).
  const yer = c.filter(([k]) => k !== "node" && !(k === "moon" && h.ayBelirsiz)).map(([k, v]) => [PORTRE_NOKTA[k], v[0], v[2]]);
  if (h.asc) yer.push(["Ascendant", h.asc[0], 0]);
  const say = (adlar) => adlar.map((ad, n) => `${ad} ${yer.filter(([, i]) => ISARETLER.indexOf(i) % adlar.length === n).length}`).join(", ");
  s.push(`Elements: ${say(ELEMENTLER)}. Modes: ${say(NITELIKLER)}.`);
  const kume = [...ISARETLER.map((i) => [buyuk(i), yer.filter((x) => x[1] === i)]), ...Array.from({ length: 12 }, (_, i) => [`house ${i + 1}`, yer.filter((x) => x[2] === i + 1)])].filter(([, l]) => l.length >= 3);
  if (kume.length) s.push(`Clusters: ${kume.map(([ad, l]) => `${ad}: ${l.map((x) => x[0]).join(", ")}`).join("; ")}.`);
  return s.join("\n");
}
/** Modelin yanıtından portre: beş bölüm eksiksiz değilse null. dayanak yalnız haritada gerçekten olan nokta ve açılardır. */
function portreAyikla(v, h) {
  const baslik = notMetin(v?.baslik, 80), acilis = notMetin(v?.acilis, 1400), imza = notMetin(v?.imza, 200);
  if (!baslik || !acilis || !imza || !Array.isArray(v.bolumler)) return null;
  const kod = Object.fromEntries(Object.entries(PORTRE_NOKTA).map(([k, ad]) => [ad.toLowerCase(), k]));
  const dayanak = (x) => {
    const m = String(x || "").toLowerCase().replace(/[^a-z ]/g, " ").replace(/\s+/g, " ").trim();
    if (kod[m]) return h.cisim[kod[m]] || (h.asc && (kod[m] === "asc" || kod[m] === "mc")) ? kod[m] : null;
    const a = h.acilar.find(([p, q, tur]) => [`${PORTRE_NOKTA[p]} ${tur} ${PORTRE_NOKTA[q]}`, `${PORTRE_NOKTA[q]} ${tur} ${PORTRE_NOKTA[p]}`].some((y) => y.toLowerCase() === m));
    return a ? `${a[0]}:${a[2]}:${a[1]}` : null;
  };
  const bolumler = PORTRE_BOLUM.map((id) => {
    const b = v.bolumler.find((x) => x && x.id === id);
    const metin = notMetin(b?.metin, 1400);
    return metin ? { id, baslik: notMetin(b.baslik, 80), metin, dayanak: [...new Set((Array.isArray(b.dayanak) ? b.dayanak : []).map(dayanak).filter(Boolean))].slice(0, 3) } : null;
  });
  return bolumler.every(Boolean) ? { baslik, acilis, bolumler, imza } : null;
}
async function portreYaz(anahtar, ayar, dil, h) {
  const t0 = Date.now();
  let maliyet = 0, hata = "";
  // Eksik ya da hatalı yanıt gelirse bir kez yedek modelle denenir.
  for (const [model, efor] of [[ayar.portre_model, ayar.portre_efor], [ayar.metin_model, "medium"]]) {
    const u = await metinUret(anahtar, ayar, PORTRE_TALIMAT(DILLER[dil]), { harita: portreHaritasi(h), sahne: karistir(SAHNELER, 4) }, 7000, { model, efor, sinirMs: 45000 });
    maliyet += u.maliyet || 0;
    const v = u.v && portreAyikla(u.v, h);
    if (v) return { v, maliyet: +maliyet.toFixed(6), ms: Date.now() - t0, model };
    hata = u.hata || (u.v ? "eksik" : "bos");
  }
  return { v: null, maliyet: +maliyet.toFixed(6), ms: Date.now() - t0, hata };
}
// Aynı portre aynı anda iki kez istenirse (ekrandan çıkıp dönme) tek üretim beklenir.
const portreSuruyor = new Map();
async function portreIstek(req, env, ctx, url) {
  const olmaz = (kod, neden, durum) => json({ ok: false, kod, neden }, durum);
  if (!uygulamadanMi(req, url)) return olmaz("koken", "Mantia works in the phone app.", 403);
  const g = await req.json().catch(() => ({}));
  const cihaz = String(g.cihaz || "");
  if (!cihazMi(cihaz)) return olmaz("cihaz", "Invalid device.", 400);
  const dil = dilKodu(g.dil);
  const m = merkez(env);
  const ayar = await m.ayarlar();
  const bolge = await incelemeBolgesi(env, ayar, cihaz, bolgeBul(req, ayar, url));
  if (bolge.kapali || bolge.ucretli_kapali) return olmaz("bolge", "Personal readings aren't available where you are.", 403);
  if (!+ayar.portre_acik) return olmaz("kapali", "Personal readings are paused right now. Please try again later.", 503);
  const h = portreGirdisi(g.harita);
  if (!h) return olmaz("profil", "Add your birth details first.", 400);
  const d = await m.cihazDurumu(cihaz);
  const tam = d.plan === "plus" || d.plan === "pro" || !+ayar.satis_acik;
  const yanit = (p) => json({ ok: true, tam, baslik: p.baslik, acilis: p.acilis, imza: p.imza, bolumler: tam ? p.bolumler : p.bolumler.map(({ id, baslik }) => ({ id, baslik })) });
  const iz = await hex16(JSON.stringify(["portre", dil, h]));
  const oku = async () => {
    const r = await env.DB.prepare("SELECT metin FROM yorum WHERE cihaz = ? AND tur = 'portre' AND iz = ?").bind(cihaz, iz).first();
    try { return r ? JSON.parse(r.metin) : null; } catch { return null; }
  };
  const hazir = await oku();
  if (hazir) return yanit(hazir);
  const k = `${cihaz}|${iz}`;
  if (!portreSuruyor.has(k)) {
    const anahtar = await m.anahtar();
    if (!anahtar) return olmaz("anahtar_yok", "Personal readings open soon.", 503);
    if ((await sayacArtir(env, "portre:toplam")) > +ayar.portre_toplam_gunluk) return olmaz("yogun", "Mantia is very busy today. Please try again tomorrow.", 429);
    const [agda, cihazda] = await Promise.all([sayacArtir(env, "portre:ag:" + (await ipKimligi(req, env))), sayacArtir(env, "portre:c:" + cihaz)]);
    if (cihazda > +ayar.portre_cihaz_gunluk || (agda > +ayar.portre_ag_gunluk && d.plan === "ucretsiz")) return olmaz("tavan", "That's all the personal readings for today. Come back tomorrow.", 429);
    const is = (async () => {
      const u = await portreYaz(anahtar, ayar, dil, h);
      await kaydet(env, "portre", { cihaz: cihaz.slice(0, 8), ok: !!u.v, dil, tam, model: u.model, maliyet: u.maliyet, ms: u.ms, hata: u.hata });
      if (u.v) await env.DB.prepare("INSERT OR REPLACE INTO yorum (cihaz, tur, iz, baslik, metin, zaman) VALUES (?, 'portre', ?, ?, ?, ?)").bind(cihaz, iz, u.v.baslik, JSON.stringify(u.v), Date.now()).run();
      return u.v;
    })().finally(() => portreSuruyor.delete(k));
    portreSuruyor.set(k, is);
    ctx.waitUntil(is.catch(() => {})); // uygulama beklemeyi bıraksa da yazılan portre saklanır
  }
  const v = await portreSuruyor.get(k).catch(() => null);
  return v ? yanit(v) : olmaz("model", "Couldn't write your reading right now. Please try again in a moment.", 200);
}

// Yönetim kanalından metin denemesi: {is:"metin_test", tur:"gunluk"|"gun"|"uyum"|"portre", tarih, dil, harita, transit, gok, a, b, iliski, yaz, model, efor}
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
  const deneme = { ...(istek.model ? { model: String(istek.model) } : {}), ...(istek.efor ? { efor: String(istek.efor) } : {}) };
  if (istek.tur === "portre") {
    const h = portreGirdisi(istek.harita);
    if (!h) return { ok: false, tur: "portre", neden: "harita" };
    const u = await portreYaz(anahtar, { ...ayar, ...(istek.model ? { portre_model: String(istek.model) } : {}), ...(istek.efor ? { portre_efor: String(istek.efor) } : {}) }, dil, h);
    return { ok: !!u.v, tur: "portre", dil, maliyet: u.maliyet, ms: u.ms, hata: u.hata, sonuc: u.v };
  }
  const gunMu = istek.tur !== "uyum";
  const girdi = gunMu
    ? { tarih: istek.tarih || gun(), harita: kes(istek.harita, 2400), transit: kes(istek.transit, 1400), gok: kes(istek.gok, 1800) }
    : { iliski: ILISKILER.includes(istek.iliski) ? istek.iliski : "other", a: kes(istek.a, 2400), b: kes(istek.b, 2400) };
  const u = await metinUret(anahtar, ayar, gunMu ? YORUM_TALIMAT(DILLER[dil]) : UYUM_TALIMAT(DILLER[dil]), { ...girdi, sahne: karistir(SAHNELER, 3) }, gunMu ? 2500 : 3200, deneme);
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
    await this.ctx.storage.delete("butce"); // eski anahtarın ölçümü yenisini durdurmasın
    return { ok: true };
  }
  async anahtarDurumu() {
    const k = await this.anahtar();
    if (!k) return { bagli: false };
    const r = await fetch(OR + "/v1/key", { headers: { Authorization: "Bearer " + k } });
    const j = await r.json().catch(() => ({}));
    const d = j.data || {};
    if (r.ok) await this.ctx.storage.put("butce", { kalan_usd: d.limit_remaining ?? null, limit_usd: d.limit ?? null, olcum_ts: Date.now() });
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
  /** OpenRouter anahtarında kalan bütçenin son ölçümü; hiç ölçülmediyse null. */
  async butce() {
    return (await this.ctx.storage.get("butce")) || null;
  }
  /** Bütçe azaldı: ücretsiz denemeler durur ki parasını ödeyen okumasız kalmasın. Bir saatten eski ölçüm kimseyi durdurmaz. */
  async butceAz(a) {
    const b = await this.butce();
    return typeof b?.kalan_usd === "number" && Date.now() - b.olcum_ts < 3600e3 && b.kalan_usd < a.butce_pay_usd;
  }
  /** Bugünkü canlı süre (sn): bütün okumalar ve yalnız ücretsiz denemeler (ip_gun'daki "*" satırı bütün ağların toplamıdır). */
  async gunSuresi() {
    const [t, u] = await this.env.DB.batch([
      this.env.DB.prepare("SELECT sn FROM gunluk WHERE gun = ?").bind(gun()),
      this.env.DB.prepare("SELECT sn FROM ip_gun WHERE ip = '*' AND gun = ?").bind(gun()),
    ]);
    return { toplam: t.results?.[0]?.sn || 0, ucretsiz: u.results?.[0]?.sn || 0 };
  }
  /** Tavan doldu mu: parası ödenmiş dakika ücretsiz denemelerin günlük tavanına ve azalan bütçeye takılmaz. Olağandışı
   *  kullanıma karşı yüksek güvenlik tavanı herkes içindir. */
  async tavanDoldu(a, g, odemeli) {
    return g.toplam >= a.odemeli_tavan_sn || (!odemeli && (g.ucretsiz >= a.gunluk_tavan_sn || (await this.butceAz(a))));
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
  /** Canlı okuma açık mı; kapalıysa neden: "kurulum" (OpenRouter anahtarı yok) ya da "yogun" (günlük tavan doldu, bütçe azaldı). */
  async servisDurumu(a, g, odemeli) {
    if (!(await this.anahtar())) return { servis: false, servis_neden: "kurulum" };
    if (await this.tavanDoldu(a, g, odemeli)) return { servis: false, servis_neden: "yogun" };
    return { servis: true, servis_neden: null };
  }
  async oturumBasla(cihaz, ip, oturum, nesne) {
    const a = await this.ayarlar();
    const anahtar = await this.anahtar();
    if (!anahtar) return { ok: false, kod: "anahtar_yok", neden: "Live readings aren't open yet. Please try again a little later." };
    // Bir cihazda tek canlı okuma: yeni bağlantı eskisinin yerine geçer. Telefon ağ değiştirince (kablosuz ağdan mobil ağa)
    // eski bağlantının koptuğu buraya dakikalarca ulaşmayabilir; reddedilirse okuma yarıda kalır. Eskisinin süresi
    // yazıldıktan sonra kalan hak okunur.
    const eski = this.aktif.get(cihaz);
    if (eski) {
      this.aktif.delete(cihaz);
      if (eski.nesne) {
        const kapat = this.env.OTURUM.get(this.env.OTURUM.idFromString(eski.nesne)).devral();
        await Promise.race([kapat.catch((e) => console.log("devral", String(e))), new Promise((c) => setTimeout(c, 4000))]);
      }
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
    if (await this.tavanDoldu(a, await this.gunSuresi(), odemeli))
      return {
        ok: false,
        kod: "gunluk_tavan",
        neden: odemeli ? "Live readings are very busy today. Please try again tomorrow." : "Today's free live readings are all taken. New ones open tomorrow.",
      };
    if (!odemeli) {
      const ipg = await this.env.DB.prepare("SELECT sn FROM ip_gun WHERE ip = ? AND gun = ?").bind(ip, gun()).first();
      if ((ipg?.sn || 0) >= a.ip_gunluk_sn) return { ok: false, kod: "ip_tavan", neden: "Today's free time on this network is used up. Please try again tomorrow." };
    }
    this.aktif.set(cihaz, { oturum, nesne, t: Date.now(), son: Date.now() });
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

// ---------- okuma notları: rehberin anlattığı yorumu yazan model ----------
// Canlı ses modeli tek başına kısa, genel ve çekingen konuşuyordu (Uğur, 21 Ara: "yorum çok zayıf ve sıkıcı"). Bu yüzden
// yorumu ayrı bir model yazar: haritayı, sayıları, kartları, altıgramı, avuçta ya da fincanda görülenleri baştan sona inceler;
// rehber metni kendi sesiyle parça parça anlatır (Oturum'daki yönetmen). El falı, kahve ve çay iki adımdır: önce net fotoğrafa
// bakılır (yalnız ne görüldüğü, İngilizce), sonra yorum bu bulgulardan yazılır; böylece çizgiler ve şekiller okuma boyunca
// değişmez, sorulan konular için fotoğraf yeniden gitmez. Kişi kendi destesini açıyorsa her kartın yorumu çevrildikçe yazılır.
// Çıktı satır satırdır ve akışla okunur: ilk söz biter bitmez anlatım başlar. Kişinin sesi bu modellere gitmez; fotoğraf
// yalnız oturum boyunca bellekte durur.
// İlk sözün açılışı: her okuma aynı kalıpla ("bir yanın… öbür yanın…") başlamasın.
const ACILISLAR = [
  "with the scene first, and only then the two things it comes from",
  "with something people find out about them only after a while",
  "with a habit that others tease them about",
  "with the one thing that doesn't fit the rest",
  "with what they do when nobody is waiting for them",
  "with something they would never admit, told with a grin",
  "with a tiny decision they make differently from everyone else",
];
const NOT_GIRDI_KISA = `"soru": "<what they want to know; may be empty>", "soylenen": "<what the guide already said; may be empty>", "kisa": true or false, "hal": ["<everyday moments in which people give themselves away>"]`;
const NOT_GIRDI = `${NOT_GIRDI_KISA}, "acilis": "<how FIRST opens>"`;
const NOT_KAPANIS = `ASK: a playful question the guide asks after the second beat: it takes the habit just told and asks for their own story about it ("So who was the last one to talk you into that?"). Anybody can answer it from their own life, even if your scene never happened: never ask about a detail you made up. Not a yes or no question, at most 16 words
ASK: another one for after the last beat, made the same way
EXTRA: one more sharp observation for later, one sentence
EXTRA: another
EXTRA: another
SUM: two plain sentences for their journal, to them: what this reading caught them doing, with its things and places, not what it means; no advice, no promise
LAST: one dry sentence of at most 14 words, said to them ("you ..."), that a friend of theirs would answer with "that's so you". It makes sense to somebody who hasn't heard the reading; no advice, no promise, no motto`;
const NOT_SATIRLAR = (parca, ek, say = 'four BEAT lines that build one story from FIRST; only two when "kisa" is true') => `FIRST: 40 to 55 words, the first thing the guide says: ${parca}
${ek}
(${say})
${NOT_KAPANIS}`;
/** Sorulan konu ve daha önce söylenenler. ilk: çıktının ilk satırı FIRST. */
const NOT_SORU_YAZ = (ilk = true) => `If "soru" isn't empty, ${ilk ? "FIRST already answers it and " : ""}every beat stays with it. If they ask about something that hurts, begin with what is good about the way they do it: a habit that costs them something also gives them something, and both belong in the same beat. If "soylenen" isn't empty, don't repeat any of it, its scenes included; go on from there.`;
const NOT_SORU = NOT_SORU_YAZ();

/** Kişiyi tanımayan rehber "geçen hafta şunu yaptın" derse kişi "yapmadım" der ve büyü bozulur: olay değil alışkanlık anlatılır. */
const ALISKANLIK = `You have never met them. All you know is what the input says; the rest is how they are. So tell what they do every time and not what happened once ("you're the one who ...", "somebody asks ... and you ...", "before anybody ... you have already ..."). Nothing they could answer with "that never happened" or "I haven't got one": no "last week", no dates, no messages, purchases, trips, relatives, jobs or belongings they haven't told you about. What makes it exact is how they do it: the order of things, the gesture, the words they say. And catch them at something they don't mind being caught at: they grin because it's true, and there's something in it that others like them for.`;

const NOT_SON_BAKIS = `Before you write a BEAT down, hear it once: a thing you can see, a gesture, words somebody says. Sentences short enough for one breath. No sentence that explains the scene, sums it up or tells them what they fear or avoid. If a line would fit any other person with this question, write a stranger one that is just as true.`;

/** Bütün okumalarda kişinin sahnesi nasıl anlatılır: alışkanlık, her okumada görülen eşyalar yok, açıklama yok. */
const NOT_SAHNE = `- The phone, the notes app, the kettle, a drink going cold and the kitchen at midnight are in everybody's reading: leave them out.
- ${ALISKANLIK}
- And stop. Never explain a scene or say what it means, shows, proves or comes from ("that's why", "in fact", "what it's really about", "you keep putting off the one step"): they'll get it by themselves, and they'll laugh.`;

/** Elde, kartta, fincanda ve altıgramda bölümün kuruluşu: önce resim, tek cümle gelenek, en az yarısı bu kişinin sahnesi, açıklama yok. */
const NOT_KURULUS = (ne, resim, gelenek, ornek) => `How a ${ne} is told, in this order:
- ${resim}
- At most one short sentence on ${gelenek}, told like gossip and not like a dictionary ("${ornek}").
- Then, for at least half of the words, this person: one small scene that shows how they go about things, the one this ${ne} gives away here and with this question. What the picture does, they do: the same movement in the same order, in an ordinary place and in everyday clothes, so that they think "how do you know that". The moment comes from "hal", each at most once in a reading, or is a better one of that kind. The things on the picture stay on the picture. Short, plain sentences, and the last one turns it.
${NOT_SAHNE}`;

/** El falının ilk adımı: fotoğrafta ne var. Yorum yok; metin İngilizce, yalnız FIX kişinin dilinde. */
const NOT_EL_BAK = (dil) => `You look at hands for Mantia, an app with palm readings. The person has just taken a photo of their open palm. Report exactly what is in the photo. Someone else writes the reading from your notes and never sees the photo, so a line reported wrongly means a wrong reading.

Output: plain text, one line per item, each starting with its tag, in exactly this order. No markdown, no other text.
CLEAR: yes; or no if the main creases can't be made out (too dark, blurred, cropped, no open palm facing the camera)
FIX: only when CLEAR is no: one short friendly sentence in ${dil} saying what to change, then stop
ROOTS: index [y,x], middle [y,x], ring [y,x], little [y,x], web [y,x], wrist [y,x] (where the base of each finger meets the palm, the fold between thumb and index finger, the middle of the wrist crease; points normalized to 0-1000)
HEART: start [y,x], middle [y,x], end [y,x] | ends under the index finger, between index and middle, under the middle or under the ring finger | straight, gently curved or strongly curved | deep, medium or faint | forks, breaks, islands or branches if any
HEAD: start [y,x], middle [y,x], end [y,x] | starts joined to the life line, just touching or clearly apart | straight, gently sloping or steeply sloping | reaches below the middle, ring or little finger | depth; forks, breaks or branches if any
LIFE: start [y,x], widest point [y,x], end [y,x] | wide, medium or narrow sweep around the thumb | reaches the wrist or stops earlier | depth; breaks, doubles or branches if any
FATE: bottom [y,x], top [y,x] | starts at the wrist, mid-palm, from the life line or from the outer palm | ends under which finger or at which line | depth; breaks; or just NONE when there is no such line
FINGERS: long or short compared with the palm | held together, slightly apart or spread | anything notable (index longer than ring, a long little finger, a finger that leans)
THUMB: close to the hand, medium or wide angle | long or short | anything notable
PALM: square or long | which parts are fullest (ball of the thumb, outer edge, under which finger)
MORE: one or two other clear features, for example a line under the ring or little finger, a cross between heart and head line, many fine lines or very few
ODD: the one or two things in this hand a palm reader would notice first, in a few words

How to look: follow each crease on the photo with your eyes from one end to the other before you write it down, and put the points on the dark crease itself, not where a textbook would have it. The heart line is the uppermost long crease: it begins at the edge of the palm below the little finger and runs towards the middle or index finger; compare the height of its two ends to tell straight from curved. The head line is the next one down: it begins on the thumb side, near the web, and crosses the palm; see whether its far end drops. The life line begins near the same place and circles the ball of the thumb. The fate line, if there is one, climbs the middle of the palm towards the middle finger. The base of a finger is where it meets the palm, not its tip. Report only what you can see; when something can't be made out, write "unclear" for it. Nothing about skin, nails, scars, jewellery, age or gender.`;

const NOT_EL = (dil) => `You prepare palm readings for Mantia, an app where a live voice guide reads people's hands. A sharp photo of the person's open palm has just been examined; what it shows is in the input. Write what the guide will say about this hand, in ${dil}. The guide says your words out loud, so write for the ear.

Input: {"el": "<what the photo shows, in English>", "onceki_el": "<what their other hand showed; may be empty>", ${NOT_GIRDI_KISA}}
Output: plain text, one line per item, each starting with its tag, in exactly this order. No markdown, no other text.
${NOT_SATIRLAR(
  "the oddest thing in this hand and what it gives away, so exact that they look at their own palm again",
  "BEAT: the feature in 1 to 3 words | what it says in at most 6 words | HEART, HEAD, LIFE, FATE, THUMB, FINGERS or MOUNT | 50 to 75 words to say",
)}

${NOT_KURULUS(
  "feature",
  `One or two short sentences that send their eyes to it on their own palm, with the detail that makes it this hand's and nobody else's ("look at the line under your fingers, the one that climbs and then thinks better of it").`,
  "what palm readers have always made of it",
  "they call that a slow yes",
)}

What palmistry makes of it (use what fits this hand, in your own words; the scene of a beat always follows from the meaning of its own feature):
- Heart line ending under the index finger: takes people at their word, remembers every promise and keeps their own to the letter. Between index and middle: gives warmly and keeps both feet on the ground. Under the middle finger: loves by doing, mends your tap instead of saying it. Under the ring finger: falls for charm first and asks questions later. Curved: shows it. Straight: thinks first, tells later. Fork: heart and reason both get a vote. Branches: many people have a place at the table.
- Head line joined to the life line: careful starts, weighs what the family will say. Apart: decided for themselves early, jumps first. Straight: facts, figures, plans. Sloping: imagination runs the meeting. Long: turns everything over twice. Short: decides and moves on. Forked end, the writer's fork: sees both sides and argues both.
- Life line with a wide sweep: appetite for life, open house, full table. Close to the thumb: picks a few things and does them properly. Breaks or shifts: a change of direction. Branches upward: things won by their own effort.
- Fate line from the wrist: knew early where they were heading. Starting in mid-palm: found their own thing later and knows why. From the outer palm: other people opened the way. From the life line: self-made. Broken: changed course and built again. Missing: writes the road while walking.
- Ball of the thumb full: warmth, taste, hospitality. Outer edge full: imagination, the pull of far places. Full under the index finger: takes the lead. Under the middle finger: takes things seriously that others laugh off. Under the ring finger: an eye for beauty, likes to be seen. Under the little finger: quick with words, a born trader.
- Wide thumb angle: generous, takes risks. Thumb close to the hand: careful, keeps something back. Long top joint: will. Slim middle joint: tact. Fingers apart: goes their own way. Held together: likes to know the plan and the people. Long fingers: lives in the details. Short fingers: sees the whole at once. Index longer than ring: likes to decide. Ring longer than index: likes a gamble. Long little finger: talks their way in and out.
- Many fine lines: notices everything, forgets little. Few lines: takes things as they come.
- Earth hand: square palm, short fingers, practical. Air: square palm, long fingers, talks and thinks. Fire: long palm, short fingers, quick and restless. Water: long palm, long fingers, feels the room.
- The hand they write with is what they are making of themselves, the other one what they started with. If "onceki_el" describes a different hand, this is their second one: FIRST and the beats are about what differs between the two. If it's the same hand again, don't compare; read what hasn't been told.

${USLUP(dil, '"this heart line with that thumb"', { en: [
  "Your thumb stands off as if it's hailing a taxi, and right under it the life line hugs the corner. So you're the one who books a trip for six people in a single evening, and then asks for the window seat, if nobody minds. Everybody minds. Nobody says so, because you also brought the sandwiches.",
  "Look at the line under your fingers, the one that climbs and then thinks better of it. Palm readers have always called that a slow yes. Somebody new gets a chair at your table on the first evening and your nickname in the second year. After that they can ring at three in the morning, and you'll ask whether they've eaten.",
], Turkish: [
  "Başparmağın taksi çevirir gibi açık duruyor, hemen altında hayat çizgisi köşeye yapışmış gidiyor. Altı kişilik tatili bir akşamda ayarlayan sensin, biletler alınınca cam kenarını isteyen de sen. Herkes fark ediyor. Kimse bir şey demiyor, çünkü sandviçleri de sen getiriyorsun.",
  "Parmaklarının altındaki çizgiye bak, önce tırmanıyor, sonra vazgeçmiş gibi dönüyor. El falına bakanlar buna ağırdan alınmış evet der. Yeni tanıştığın biri ilk akşam sofrana oturuyor, lakabını ikinci yılda öğreniyor. Ondan sonra gecenin üçünde arasa 'aç mısın' diye soruyorsun.",
] }, "", false)}
- The hand tells one story: from the second beat on, a feature meets one that came before, and the two don't agree (the thumb has already said yes, the head line still wants to ask the family). Four beats, four different places: not everything happens at a table. Leave out whatever the notes call unclear. Don't say whether it's the left or the right hand.
- Call each line by its usual palmistry name in ${dil}, the same name every time${dil === "Turkish" ? " (kalp çizgisi, akıl çizgisi, hayat çizgisi, kader çizgisi)" : ""}.

${NOT_SORU}

${SINIR} The life line never shows how long someone lives. Nothing about skin, nails, scars, jewellery, age, gender, ethnicity or occupation. No measurements of the hand in what is said.

${NOT_SON_BAKIS}`;

const NOT_HARITA = (dil) => `You prepare birth chart readings for Mantia, an app where a live voice guide talks with people about their chart. The guide says your words out loud, so write for the ear, in ${dil}.

Input: {"notlar": "<their chart, today's sky and the year ahead, calculated by the app>", ${NOT_GIRDI}}
Output: plain text, one line per item, each starting with its tag, in exactly this order. No markdown, no other text.
${NOT_SATIRLAR(
  "what is odd at the heart of this chart, so exact that they put the phone down and listen",
  'BEAT: title in 1 to 4 words, a tease and not the name of the moment | the points it rests on, in English, copied from the notes (for example "Moon, Pluto") | 60 to 85 words to say',
)}

With a question, every beat answers it from the chart: love rests on Venus, Mars, the Moon and house 7; work and money on the Midheaven, Saturn, the Sun and houses 2, 6 and 10; the year ahead on the slow transits, eclipses and houses in the notes: the three or four strongest seasons, one per beat, in order, with their months. Without a question: who they are when nobody is looking, how they love, what they do with work and money, what the coming months are good for.

Before you write (keep it to yourself): find what carries this chart: a cluster, the tightest aspects, the contrast between Sun, Moon and Ascendant, what is missing. Decide what makes this person unlike others with the same Sun sign and let every beat add to it.

How a beat is told, in this order:
- One short sentence that says which two points of the chart meet here and what they do to each other, in plain words and with a wink.
- Then the person: one small scene that shows how they go about things, the one only these two points together produce. The moment comes from "hal" where one of them goes with the topic of the beat, each at most once in a reading, or is a better one of that kind. The topic comes first: a beat on love shows them with somebody they like, one on work and money shows them at it. Short, plain sentences, and the last one turns it.
${NOT_SAHNE}

${NOT_SORU}

${USLUP(dil, '"that Moon with this Saturn"', { en: [
  "You say 'I don't mind, you pick', and ten minutes later the whole table is sitting in the place you had in mind from the start. That's Libra rising with Mars in Capricorn behind it, the politest steamroller anyone has ever met. People work it out on the way home, and they've had a lovely evening.",
  "March is when you stop answering the quick question. With Saturn leaning on your Sun, the colleague who only needs five minutes gets a short, friendly no at four in the afternoon, and you walk home oddly light, one stop further than you had to.",
], Turkish: [
  "'Bana fark etmez, sen seç' diyorsun, on dakika sonra bütün masa senin aklındaki yerde oturuyor. Terazi yükselenin ile arkasında bekleyen Oğlak Mars'ı, dünyanın en kibar buldozeri. İnsanlar bunu eve dönerken fark ediyor, akşam da çok güzel geçmiş oluyor.",
  "Mart'ta çabuk sorulan sorulara cevap vermeyi bırakıyorsun. Satürn Güneş'ine yaslanınca 'beş dakikanı alacağım' diyen iş arkadaşın güler yüzlü, kısacık bir hayır duyuyor. Sen de eve bir durak fazla yürüyorsun, sırf hoşuna gittiği için.",
] }, "", false)}
- Say where a thing comes from in a few plain words when it adds colour ("with the Moon in Aquarius and Pluto pulling at it"), once per beat at most. Never read out degrees, orbs or a list of placements, and never name an aspect (opposition, square, trine, conjunction): say in everyday words what the two do to each other.
- ${AY_ISIGI} Name the month.

${SINIR} If the birth time is unknown, don't use the Ascendant, Midheaven or houses. If the Moon sign is uncertain, don't rely on it.

${NOT_SON_BAKIS}`;

const NOT_SAYI = (dil) => `You prepare numerology readings (Pythagorean) for Mantia, an app where a live voice guide talks with people about their numbers. The guide says your words out loud, so write for the ear, in ${dil}.

Input: {"notlar": "<their numbers and personal year, month and day, calculated by the app; their chart may follow>", ${NOT_GIRDI}}
Output: plain text, one line per item, each starting with its tag, in exactly this order. No markdown, no other text.
${NOT_SATIRLAR(
  "what happens when their numbers live in the same person, so exact that they put the phone down and listen",
  'BEAT: title in 1 to 4 words, a tease and not the name of the moment | the numbers it rests on, in English, copied from the notes (for example "Life Path 7, Soul Urge 3") | 60 to 85 words to say',
)}

Use only the numbers in the notes; never recalculate or invent one. Life Path is the road, Birthday the gift they were handed, Expression what they do with their talents, Soul Urge what they want when nobody asks, Personality the first impression; the personal year and month are the season they are in. What the tradition makes of them: 1 starts things and hates waiting; 2 reads the room and remembers who sat where; 3 talks, plays, leaves things half done with charm; 4 builds, keeps lists, distrusts shortcuts; 5 needs a way out of every plan; 6 looks after everyone and keeps count; 7 checks the source and disappears for a day; 8 wants results and pays its own way; 9 gives things away and finds it hard to finish; 11, 22 and 33 turn 2, 4 and 6 up a notch. Most of the reading lives in how two of their numbers get along.

How a beat is told, in this order:
- One short sentence that says which numbers meet here, what they stand for, and how they get along, with a wink.
- Then the person: one small scene that shows how they go about things, the one only these numbers together produce. The moment comes from "hal" where one of them goes with the topic of the beat, each at most once in a reading, or is a better one of that kind. Short, plain sentences, and the last one turns it.
${NOT_SAHNE}

${NOT_SORU} Without a question: the road they are on, what they want when nobody asks, how people meet them first, what this personal year is good for.

${USLUP(dil, '"a 7 road with a 3 heart"', { en: [
  "Your life path, the road you're on, is a 4, and the number of your heart is a 5: you make the spreadsheet for the holiday, colours and all, and then you're the one who gets off the train a station early because the view was better there. Your friends have stopped asking for the plan. They ask where you are.",
  "The first thing people meet in you is a 1, so they hand you the microphone. Then they go home and get a message at midnight, because the 2 you were born on noticed who hadn't said a word all evening.",
], Turkish: [
  "Yaşam yolun, yürüdüğün yolun sayısı, 4; kimse sormadığında ne istediğini söyleyen sayın ise 5. Tatilin tablosunu renk renk hazırlayan sensin, sonra manzarası daha güzel diye trenden bir istasyon önce inen de sen. Arkadaşların artık programı sormuyor, neredesin diye soruyor.",
  "İnsanların sende ilk gördüğü sayı 1, o yüzden mikrofonu eline tutuşturuyorlar. Gece yarısı da senden mesaj alıyorlar, çünkü ayın 2'sinde doğmuşsun: bütün akşam ağzını açmayan kişiyi bir tek sen fark ettin.",
] }, "", false)}
- A bare number means nothing to them ("you walk with a 1"). The first time one comes up, say which number it is and what it stands for ("your life path, the road you're on, is a 1"; "you were born on a 5"); after that "that 1" will do. At most two numbers per beat, and never do arithmetic out loud. ${AY_ISIGI}

${SINIR}

${NOT_SON_BAKIS}`;

const NOT_KARAR = `A question about a decision is answered with how they go about it: what the way they ask already gives away (how long they've waited, what they mention first, what they leave out), what they tell themselves, what they do with their hands meanwhile, how they know when they know. Never with what to do, and never with steps you can't know they've taken. That they hesitate, put it off, wait for the right moment, are afraid, rehearse the talk in the shower, ask everybody what they would do or want somebody's approval is what everybody gets told: leave it out.`;

/** Tarot. Uygulamanın çektiği açılım bir kerede yazılır (kartlar kapalı durur, anlatıldıkça açılır). Kişi kendi destesini
 *  açıyorsa her kart çevrildikçe yazılır (n.yeni); n.kapali: masada hâlâ kapalı duran kart. n.kisa: sorulan konu. */
const NOT_TAROT_PARCA = 'BEAT: title in 1 to 4 words | the card it rests on, copied from "kartlar" (for example "Two of Cups"), or ALL | 60 to 85 words to say';
const NOT_TAROT_SATIR = (n) =>
  n.yeni
    ? `${NOT_TAROT_PARCA}
(one BEAT line for each card in "yeni", the cards they have just turned over${n.kapali ? "; nothing else: other cards are still face down, and you don't mention them" : n.tekli ? "; then a second one about the same card that takes it to their question" : ", and after them one for ALL"})${n.kapali ? "" : "\n" + NOT_KAPANIS}`
    : NOT_SATIRLAR(
        n.kisa
          ? "the answer these cards give to what they ask now, so exact that they lean in"
          : n.tekli
            ? "the card still lies face down for them, so say in one breath what goes on in the picture without naming the card, and then what that gives away about them, so exact that they want to turn it over"
            : 'the cards still lie face down for them, so say in one breath what goes on in the pictures without naming a card ("one carries too many sticks, the next holds a lion\'s mouth shut, and at the end everybody is dancing"), and then what exactly that order gives away about them, so exact that they want to turn them over',
        NOT_TAROT_PARCA,
        n.kisa
          ? "two BEAT lines, about the cards that have most to say on it"
          : n.tekli
            ? "two BEAT lines about this card: the first turns it over and names it, the second takes it to their question"
            : "one BEAT line for each card, in the order they lie, and after them one for ALL",
      );
const NOT_TAROT = (dil, n = {}) => `You prepare tarot readings for Mantia, an app where a live voice guide reads cards with people. The guide says your words out loud, so write for the ear, in ${dil}.

Input: {"kartlar": "<the cards in the order they lie, each with its position; (reversed) means upside down>", ${n.yeni ? '"yeni": "<the cards they have just turned over>", ' : ""}"notlar": "<their birth chart, for you; may be empty>", ${NOT_GIRDI_KISA}}
Output: plain text, one line per item, each starting with its tag, in exactly this order. No markdown, no other text.
${NOT_TAROT_SATIR(n)}

${NOT_KURULUS(
  "card",
  "Two short sentences of picture: what goes on on the card, the way the classic Rider-Waite-Smith deck has it, with one or two things that really are in it (the small dog at the Fool's heels, the snail in the garden of the Nine of Pentacles). They may not have that picture in front of them, so let them see it. Never add a detail the card doesn't have.",
  "what card readers have always made of it",
  "readers call it moving on without slamming anything",
)}
- ALL is no summary: it's what only shows when the cards lie side by side. Who looks at whom, what goes on from one picture to the next, what every one of them has or what all of them lack: say it in one or two sentences, true to the pictures, so that they look again. Then the one habit of theirs that runs through it, with a moment no other beat has told.

- Past is what they bring along, a habit older than the question. Present is what they are doing right now, whether they've noticed or not. Future is where it leans if they go on the way they are: a habit getting louder or a choice that is theirs, never an event. Guidance is the one thing worth looking at.
- Reversed is the same scene from the back: held in, late, turned inwards or overdone, and usually funnier. Never worse.
- The cards talk to each other: from the second card on, a thing or a person from the picture before it looks in.
- Death, the Devil, the Tower or the Ten of Swords are told lightly and exactly: what has long been over, what one keeps doing although it's silly, what was built too high. Never doom.
- "notlar" may hold their birth chart: use it once at most, where it says the same as a card or quarrels with it. ${NOT_KARAR}

${NOT_SORU_YAZ(!n.yeni)} Without a question: what they carry around at the moment and how they go about it.

${USLUP(dil, '"this card right after that one"', { en: [
  "Eight cups stand in a row at night, and somebody in a red cloak is walking away from them. The cups are stacked so neatly that you can tell it took a while to leave. Card readers call it moving on without slamming anything. You're the one who says 'I should get going' and is still in the hallway an hour later. The best story of the evening always comes out while you're putting your shoes on.",
  "The Knight of Swords is lying upside down, so his horse gallops along the ceiling. He's the one who's faster than the thought. You have the answer in a second, every word of it true. Then you put the kettle on, and by the time the tea is ready it has turned into 'fine by me'. The person in the card before this one would pay to hear the first version.",
], Turkish: [
  "Sekiz kupa gece vakti üst üste dizilmiş, kırmızı pelerinli biri de sırtını dönmüş gidiyor. Kupalar öyle düzgün duruyor ki gitmenin epey sürdüğü belli. Kartçılar buna gürültüsüz veda der. 'Ben kalkayım artık' deyip kapıda bir saat daha konuşan sensin. Gecenin en güzel hikâyesi de hep ayakkabılarını giyerken çıkıyor.",
  "Kılıç Şövalyesi ters düşmüş, atı tavanda koşuyor. Lafı aklından hızlı çıkan odur. Sende cevap bir saniyede hazır, her kelimesi de doğru. Ama önce bir çay koyuyorsun, çay demlenene kadar o cümle 'bana uyar' oluyor. Bir önceki karttaki, ilk hâlini duymak için para verirdi.",
] }, "", false)}
- Call each card by its usual name in ${dil}. Don't read out positions like a form ("in the past position"): say it the way one does at a table ("that's the one behind you").

${SINIR} The cards don't know what will happen and you never pretend they do.

${NOT_SON_BAKIS}`;

const FINCAN = {
  kahve: { ne: "coffee cup", telve: "grounds", okuyan: "coffee cup readers in Istanbul, Athens, Yerevan and Beirut", isim: "coffee cup readings" },
  cay: { ne: "tea cup", telve: "leaves", okuyan: "tea leaf readers in Edinburgh, Dublin and Saint Petersburg", isim: "tea leaf readings" },
};
/** Kahve ve çayın ilk adımı: fincanın fotoğrafında ne var. Yorum yok; metin İngilizce, yalnız FIX kişinin dilinde. */
const NOT_FINCAN_BAK = (dil, tur) => {
  const f = FINCAN[tur];
  return `You look into cups for Mantia, an app with ${f.isim}. The person has just taken a photo of their ${f.ne} or saucer. Report exactly what is in the photo. Someone else writes the reading from your notes and never sees the photo.

Output: plain text, one line per item, each starting with its tag, in exactly this order. No markdown, no other text.
CLEAR: yes; or no if the ${f.telve} can't be made out (too dark, blurred, too far away, no cup or saucer in the picture, still full or still turned upside down)
FIX: only when CLEAR is no: one short friendly sentence in ${dil} saying what to change, then stop
VIEW: inside of the cup or saucer | where the handle is in the picture (left, right, top, bottom or not visible)
SHAPE: what it looks like, 1 to 4 words | where it sits: near the rim, on the side or at the bottom; by the handle, opposite the handle or between | [ymin,xmin,ymax,xmax] | what makes it look like that, in a few words
(three to six SHAPE lines, the one that catches the eye first at the top)
GROUNDS: where the ${f.telve} lie thick, where the cup is clean, and any long line or path and where it leads
ODD: the one thing in this cup nobody would find in another one, in a few words

How to look: people read cups the way they read clouds. Look at the dark ${f.telve} and just as much at the clean patches between them: both make figures. Find the ones a second person would nod at once you point them out: an animal, a bird, somebody walking, a face in profile, a tree, a boat, a letter, a hill with a path. Name the thing, not its meaning. Prefer a thing with something going on ("a dog looking back", "a woman with a big hat") over a plain word, as long as the ${f.telve} really show it. The box holds just that figure, normalized to 0-1000. Never two figures on the same spot, and nothing that the ${f.telve} don't show. Nothing about the table, hands, the pattern or the brand of the cup.`;
};
const NOT_FINCAN = (dil, tur) => {
  const f = FINCAN[tur];
  return `You prepare ${f.isim} for Mantia, an app where a live voice guide looks into people's cups with them. A sharp photo of the cup has just been examined; what it shows is in the input. Write what the guide will say, in ${dil}. The guide says your words out loud, so write for the ear.

Input: {"fincan": "<what the photo shows, in English, the figures numbered>", "onceki_fincan": "<what their earlier photo showed; may be empty>", "notlar": "<their birth chart, for you; may be empty>", ${NOT_GIRDI_KISA}}
Output: plain text, one line per item, each starting with its tag, in exactly this order. No markdown, no other text.
${NOT_SATIRLAR(
  `the oddest thing in this cup and what it gives away, so exact that they bend over the cup again`,
  "BEAT: the figure in 1 to 4 words | what it says in at most 6 words | the number of the figure it rests on | 50 to 75 words to say",
)}

${NOT_KURULUS(
  "figure",
  `One or two short sentences that show them where it is, so that they look for it in their own cup, with the detail that makes it this one and no other ("just under the rim, across from the handle, there's a dog looking back over its shoulder").`,
  `what ${f.okuyan} have always made of it`,
  "readers like a snail: it arrives, and it brings its own house",
)}

- Where it sits: by the handle is home and what they keep to themselves, across from it other people and the world outside. Near the rim is now, further down is what takes longer, the bottom is what it's really about.${
    tur === "cay" ? " Tea is read clockwise from the handle." : ""
  }
- What the tradition makes of the figures (use what fits, in your own words): a bird is word from someone, a fish luck that has to be caught, a dog a friend who stays, a cat charm with claws, a snake somebody sweet to be careful with, a horse a wish on its way, a road a decision, a fork in it two of them, a mountain a stretch that takes breath, a tree family and staying power, a ring a promise, a key an answer that was there all along, an eye attention, a boat or a bridge getting across, a ladder one step at a time, a house home, a letter somebody's name, ${tur === "cay" ? "dots small money or small news, " : ""}clean porcelain ease, thick ${f.telve} a head that's full. For anything else do what readers do: ask what the thing is good at and what it's bad at.
- News, luck and wishes are never announced as something that will happen: show how this person waits for word, treats luck, or makes a wish. Never the evil eye, curses or spells.
- The cup tells one story: from the second beat on, a figure meets one that came before. If "onceki_fincan" describes another photo (the saucer, the other side), this is the second look: tell what is new in it and how it answers the first. If it's the same view again, read what hasn't been told.
- "notlar" may hold their birth chart: use it once at most, where it says the same as the cup or quarrels with it. ${NOT_KARAR}

${NOT_SORU} Without a question: what's on their mind, how they are with the people close to them, what they keep putting off.

${USLUP(dil, '"this dog so close to that road"', { en: [
  "Right under the handle there's a snail, and it's going uphill. Readers like a snail: it arrives, and it brings its own house. That's how you go into anything new. You tell everybody you're only having a look, and by then you know which wall the sofa goes on.",
  "Look at the bottom, that clean patch with one dark crumb in the middle. In Athens they call that an island, and they put their glasses on for it. You're happy in a crowd for hours, and then all at once you're the one who pops out for bread. You do come back with bread, so nobody has ever asked.",
], Turkish: [
  "Kulpun hemen altında bir salyangoz var, yokuş yukarı gidiyor. Fincana bakanlar salyangozu sever: varır, üstelik evini de getirir. Sen de yeni bir şeye böyle giriyorsun. Herkese 'öylesine bakıyorum' diyorsun, koltuğun hangi duvara geleceğini o sırada çoktan biliyorsun.",
  "Dibe bak, şu temiz yerin ortasında tek bir koyu leke duruyor. Ada derler buna, bakan da gözlüğünü takar. Kalabalıkta saatlerce keyfin yerinde, sonra bir anda 'ben bir ekmek alıp geleyim' diyorsun. Ekmeği de alıp geliyorsun, o yüzden kimse bir şey sormuyor.",
] }, "", false)}
- No measurements, no numbers of figures and nothing about photos in what is said.

${SINIR} The cup doesn't know what will happen and you never pretend it does.

${NOT_SON_BAKIS}`;
};

const NOT_ALTIGRAM = (dil) => `You prepare I Ching readings for Mantia, an app where a live voice guide reads the Book of Changes with people. They have thrown three coins six times; the app has worked out the hexagram. The guide says your words out loud, so write for the ear, in ${dil}.

Input: {"altigram": "<number, name, upper trigram over lower trigram; changing lines counted from the bottom → the hexagram it changes into>", "notlar": "<their birth chart, for you; may be empty>", ${NOT_GIRDI_KISA}}
Output: plain text, one line per item, each starting with its tag, in exactly this order. No markdown, no other text.
${NOT_SATIRLAR(
  "the picture this hexagram paints and what it gives away about the way they ask, so exact that they put the coins down and listen",
  'BEAT: title in 1 to 4 words | what it rests on: HEXAGRAM, LINE and its number (for example "LINE 2"), or SECOND for the hexagram it changes into | 60 to 85 words to say',
  'four BEAT lines that build one story, in this order: the landscape of the two trigrams; what the book has always said to people who get this hexagram; a changing line (without any, what stands still here); last of all SECOND, the way it is moving (without a second hexagram, what the book thinks of people who stay with this one). Only two when "kisa" is true: the two that have most to say on what they ask',
)}

${NOT_KURULUS(
  "hexagram or a line",
  "One or two short sentences of picture. The two trigrams are a landscape: heaven, earth, thunder, water, mountain, wind, fire, lake, one above the other. Let them see it (a lake on top of a mountain; thunder inside the earth); a line has its own small picture in the old text.",
  "what the book has always said to people who get it, in your own plain words, true to the old text and never as a quotation",
  "the book, very politely, suggests walking around",
)}

- Use only the hexagram and the lines in the input. Say its name once in ${dil}, never the numbers of a table.
- The Book of Changes is dry, polite and three thousand years old, and it has seen this person's kind of question before; that's where the humour comes from.
- The second hexagram is where it leans if they go on like this: a habit or a choice, never an event. ${NOT_KARAR}
- "notlar" may hold their birth chart: use it once at most, where it says the same as the hexagram or quarrels with it.

${NOT_SORU} Without a question: what they are in the middle of and how they go about it.

${USLUP(dil, '"that mountain under this water"', { en: [
  "Water on top of a mountain: nobody gets through there, and the book, very politely, suggests walking around. When a drawer jams, you're the one who stays with it: screwdriver, torch, another screwdriver. Then somebody walks past, lifts it a little, and it opens. 'I'd loosened it,' you say.",
  "Wind over the lake. The book calls this one inner truth and says it even works on pigs and fishes, the two animals nobody has ever managed to persuade. When you get nowhere at a counter, you don't raise your voice. You ask the man how his morning was, and you mean it. He looks a second time.",
], Turkish: [
  "Dağın üstünde su var: oradan kimse geçemez, kitap da gayet kibar bir dille etrafından dolaş der. Sıkışan çekmecenin başından kalkmayan sensin: tornavida, fener, bir tornavida daha. Sonra biri gelip hafifçe kaldırıyor, çekmece açılıyor. 'Ben gevşetmiştim' diyorsun.",
  "Gölün üstünde rüzgâr. Kitap buna içten gelen doğruluk der, domuzla balığa bile işler diye ekler; ikisini de bugüne kadar ikna eden çıkmamış. Gişede işin yürümeyince sesini yükseltmiyorsun. 'Sabahın nasıl geçti' diye soruyorsun, gerçekten de merak ediyorsun. Adam da bir daha bakıyor.",
] }, "", false)}

${SINIR} The book doesn't know what will happen and you never pretend it does.

${NOT_SON_BAKIS}`;

/** Yorumunu not modelinin yazdığı okumalar. okunan: rehbere söylenen adı; foto: yorum net fotoğraf gelince yazılır;
 *  konular: rehberin look_deeper ile bakabileceği konulara örnek; kapanis: okuma bitince önerilecek şey. */
const NOTLU = {
  harita: { okunan: "chart", inceleme: "their chart", konular: "love, work, money, family, a month ahead, a decision" },
  sayi: { okunan: "numbers", inceleme: "their numbers", konular: "love, work, money, family, a month ahead, a decision" },
  el: { okunan: "palm", inceleme: "the sharp photo of their palm", foto: true, konular: "love, work, money, a decision, another line", kapanis: ", or show you their other hand" },
  tarot: { okunan: "cards", inceleme: "their cards", konular: "love, work, money, a decision, one of the cards" },
  iching: { okunan: "hexagram", inceleme: "their hexagram", konular: "their question, a decision, one of the lines" },
  kahve: { okunan: "cup", inceleme: "the sharp photo of their cup", foto: true, konular: "love, work, money, a decision, another figure in the cup", kapanis: ", or show you the saucer" },
  cay: { okunan: "cup", inceleme: "the sharp photo of their cup", foto: true, konular: "love, work, money, a decision, another figure in the cup", kapanis: ", or show you the other side of the cup" },
};
const fincanMi = (okuma) => okuma === "kahve" || okuma === "cay";
/** Yorum ne zaman yazılır: "bas" okuma açılırken, "foto" net fotoğraf gelince, "kart" kişi kendi destesinden kart açtıkça,
 *  "altigram" altıncı çizgiden sonra. */
const notZamani = (o) => (NOTLU[o.okuma].foto ? "foto" : o.okuma === "tarot" && !o.cekilen.length ? "kart" : o.okuma === "iching" && !o.heksagram ? "altigram" : "bas");
/** Kart, fincan ve altıgram yorumuna haritanın yalnız doğum satırları gider (bugünün göğü ve yıl, resmin önüne geçmesin). */
const dogumSatirlari = (baglam) => String(baglam || "").split("\n").filter((x) => /^(Name|Western): /.test(x)).join(" ").slice(0, 700);
const kartListesi = (k) => k.map((x) => `${x.pozisyon ? x.pozisyon + ": " : ""}${kartAdi(x.kart)}${x.ters ? " (reversed)" : ""}`).join("; ");

/** Yorum iki istekte yazılır: "ilk" yalnız ilk sözü hemen verir, "devam" rehber onu söylerken kalanını düşünerek yazar. */
const NOT_ASAMA = {
  ilk: `\n\nFor now write only the FIRST line, with its tag, and stop there. Three or four short sentences: first what there is to see, then what they always do, a habit you could film. Nothing about what it means, no "underneath", no "it shows that".`,
  devam: `\n\nThe guide is already saying FIRST; it's in the input as "ilk". Don't write FIRST again. Go on from it: begin with the first BEAT, write every line after it, and don't tell anything "ilk" has told already.`,
};
/** Yorum isteğinin iletileri. n: { notlar, bulgu ve onceki (fotoğrafta görülenler), kartlar, yeni, kapali, altigram, soru, soylenen, kisa,
 *  asama ("ilk", "devam" ya da boş: hepsi birden), ilk (devamda: söylenen ilk söz) } */
function notIletileri(okuma, dil, n) {
  const D = DILLER[dil] || "English";
  const ortak = { soru: n.soru || "", soylenen: n.soylenen || "", kisa: !!n.kisa, ...(n.asama === "devam" ? { ilk: n.ilk || "" } : {}) };
  const konulu = okuma === "harita" || okuma === "sayi";
  const halli = { ...ortak, hal: n.hal || (konulu ? [...karistir(HALLER, 2), ...karistir(SEVGI_HALLERI, 2), ...karistir(IS_HALLERI, 2)] : karistir(HALLER, 6)) };
  const dogum = dogumSatirlari(n.notlar);
  const kart = { yeni: n.yeni?.length || 0, kapali: n.kapali || 0, tekli: (n.kartlar || []).length === 1, kisa: ortak.kisa };
  const [istem, girdi] =
    okuma === "tarot"
      ? [NOT_TAROT(D, kart), { kartlar: kartListesi(n.kartlar || []), ...(kart.yeni ? { yeni: kartListesi(n.yeni) } : {}), notlar: dogum, ...halli }]
      : okuma === "iching"
        ? [NOT_ALTIGRAM(D), { altigram: n.altigram || "", notlar: dogum, ...halli }]
        : fincanMi(okuma)
          ? [NOT_FINCAN(D, okuma), { fincan: n.bulgu || "", onceki_fincan: n.onceki || "", notlar: dogum, ...halli }]
          : okuma === "el"
            ? [NOT_EL(D), { el: n.bulgu || "", onceki_el: n.onceki || "", ...halli }]
            : [okuma === "sayi" ? NOT_SAYI(D) : NOT_HARITA(D), { notlar: n.notlar || "", ...halli, acilis: karistir(ACILISLAR, 1)[0] }];
  return [{ role: "system", content: istem + (NOT_ASAMA[n.asama] || "") }, { role: "user", content: JSON.stringify(girdi) }];
}
/** Net fotoğrafa (avuç, fincan) bakış isteğinin iletileri (foto: base64 JPEG). */
const bakisIletileri = (okuma, dil, foto) => {
  const D = DILLER[dil] || "English";
  return [
    { role: "system", content: fincanMi(okuma) ? NOT_FINCAN_BAK(D, okuma) : NOT_EL_BAK(D) },
    { role: "user", content: [{ type: "image_url", image_url: { url: "data:image/jpeg;base64," + foto } }, { type: "text", text: `Report this ${NOTLU[okuma].okunan}.` }] },
  ];
};

const NOT_ETIKET = /^[\s*_#>•-]*(CLEAR|FIX|ROOTS|HEART|HEAD|LIFE|FATE|FINGERS|THUMB|PALM|MORE|VIEW|SHAPE|GROUNDS|ODD|FIRST|BEAT|ASK|EXTRA|SUM|LAST)\s*\d?[\s*_]*:[\s*_]*(.*)$/;
const EL_BULGU = ["HEART", "HEAD", "LIFE", "FATE", "FINGERS", "THUMB", "PALM", "MORE", "ODD"];
const FINCAN_BULGU = ["VIEW", "GROUNDS", "ODD"];
const EL_ADI = { HEART: "heart line", HEAD: "head line", LIFE: "life line", FATE: "fate line" };
const notMetin = (x, n = 1200) => {
  const s = String(x ?? "").replace(/\*\*|__|`/g, "").trim(), T = /["“”„«»]/g;
  // Bütünü tırnak içindeyse tırnaklar atılır; içinde alıntı varsa (… "öylesine bakıyorum") dokunulmaz, açık kalan tek tırnak silinir.
  const butun = /^["“”„«»]/.test(s) && /["“”„«»]$/.test(s) && (s.match(T) || []).length === 2;
  const tek = (s.match(T) || []).length % 2 === 1;
  return tekSatir(butun ? s.slice(1, -1) : tek ? s.replace(/^["“”„«»]|["“”„«»]$/, "") : s, n);
};
/** "index [518,225], middle [..], …" → [[518,225], …] (y, x; 0-1000 arası). */
const notNoktalari = (x) => [...String(x || "").matchAll(/\[\s*(\d{1,4})\s*,\s*(\d{1,4})\s*\]/g)].map((m) => [+m[1], +m[2]]).filter(([a, b]) => a <= 1000 && b <= 1000);
/** Hangi el: modelin sözüne güvenilmez, parmak diplerinin dizilişinden bulunur (avuç kameraya dönük, kare aynalı değil). */
function elYonu(n) {
  if (n.length < 6) return "";
  const [isaret, , , serce, , bilek] = n;
  const yukari = { x: (isaret[1] + serce[1]) / 2 - bilek[1], y: (isaret[0] + serce[0]) / 2 - bilek[0] };
  const yana = { x: isaret[1] - serce[1], y: isaret[0] - serce[0] };
  const z = yukari.x * yana.y - yukari.y * yana.x;
  return Math.abs(z) < 0.2 * Math.hypot(yukari.x, yukari.y) * Math.hypot(yana.x, yana.y) || !z ? "" : z < 0 ? "left" : "right";
}

/** Ana çizgilerin fotoğraftaki bölgesi ([x, y], binde bir): modelin çizgi noktaları bir parmak kadar kayabiliyor, parmak
 *  dipleri ise yerinde. Bölge parmak dipleri, başparmak arası ve bileğin karışımıdır; elin eğikliği ve en boy oranı
 *  sonucu değiştirmez. Uygulama çizgi anlatılırken bu bölgeyi aydınlatır. */
function elBolgeleri([isaret, orta, yuzuk, serce, ara, bilek]) {
  const c = (...x) => x.reduce(([a, b], [n, k]) => [a + n[1] * k, b + n[0] * k], [0, 0]).map((v) => Math.round(Math.min(1000, Math.max(0, v))));
  const bas = c([isaret, -0.05], [ara, 0.75], [orta, 0.3]);
  return {
    HEART: [c([serce, 1.5], [yuzuk, -0.5], [bilek, 0.15], [orta, -0.15]), c([yuzuk, 0.5], [orta, 0.28], [bilek, 0.22]), c([isaret, 0.5], [orta, 0.37], [bilek, 0.13])],
    HEAD: [bas, c([orta, 0.58], [bilek, 0.42]), c([yuzuk, 0.5], [serce, 0.5], [bilek, 0.45], [orta, -0.45])],
    LIFE: [bas, c([orta, 0.18], [bilek, 0.62], [yuzuk, 0.2]), c([bilek, 0.94], [orta, 0.06])],
    FATE: [c([bilek, 0.92], [orta, 0.08]), c([orta, 0.8], [bilek, 0.2])],
  };
}

/** Boş not kaydı. parca: anlatılacak bölümler; i: sıradaki; bulgu: fotoğrafta görülenler (İngilizce); sekil: fincandaki
 *  şekiller { ad, yer, kutu }; ilksiz: ilk sözü olmayan not (kendi destesinde yeni açılan kart). */
const notYeni = (kisa = false, ilksiz = false) => ({ kisa, net: true, duzelt: "", ilk: "", ilkSoylendi: ilksiz, parca: [], i: 0, soru: [], ek: [], ozet: "", son: "", bulgu: {}, sekil: [], tamam: false, bitti: false, sonAlan: null, bolge: {} });
/** Fotoğrafta görülenler tek satırda: "hand: left; heart line: ends between index and middle finger, …" ya da
 *  "view: inside of the cup, handle right; 1. a dog looking back (near the rim, …); grounds: …". Bir şey seçilemediyse "". */
const bulguYazi = (N, okuma) =>
  fincanMi(okuma)
    ? N.sekil.length
      ? [N.bulgu.VIEW && `view: ${N.bulgu.VIEW}`, ...N.sekil.map((x, i) => `${i + 1}. ${x.ad}${x.yer ? ` (${x.yer})` : ""}`), N.bulgu.GROUNDS && `grounds: ${N.bulgu.GROUNDS}`, N.bulgu.ODD && `odd: ${N.bulgu.ODD}`].filter(Boolean).join("; ")
      : ""
    : N.bulgu.HEART || N.bulgu.HEAD || N.bulgu.LIFE
      ? [N.bulgu.YON && `hand: ${N.bulgu.YON}`, ...EL_BULGU.map((k) => N.bulgu[k] && `${EL_ADI[k] || k.toLowerCase()}: ${N.bulgu[k]}`)].filter(Boolean).join("; ")
      : "";
/** "[120,340,310,520]" (üst, sol, alt, sağ; binde bir) → [sol, üst, sağ, alt]; kutu değilse ya da bütün fotoğrafsa null. */
function sekilKutusu(x) {
  const m = /\[\s*(\d{1,4})\s*,\s*(\d{1,4})\s*,\s*(\d{1,4})\s*,\s*(\d{1,4})\s*\]/.exec(String(x || ""));
  if (!m) return null;
  const [y1, x1, y2, x2] = m.slice(1).map((v) => Math.min(1000, +v));
  return y2 - y1 >= 15 && x2 - x1 >= 15 && !(y2 - y1 > 900 && x2 - x1 > 900) ? [x1, y1, x2, y2] : null;
}

/** Akıştan gelen tamamlanmış bir satırı nota işler; satırın etiketini döner (etiketsiz satır öncekinin devamıdır). */
function notIsle(N, okuma, ham) {
  const satir = String(ham || "").trim();
  if (!satir || /^```/.test(satir)) return null;
  const m = NOT_ETIKET.exec(satir);
  if (!m) {
    if (N.sonAlan) N.sonAlan(notMetin(satir));
    return null;
  }
  const [, ad, deger] = m;
  const p = deger.split("|").map((x) => x.trim());
  N.sonAlan = null;
  if (ad === "CLEAR") N.net = !/^\W*no\b/i.test(deger);
  else if (ad === "FIX") N.duzelt = notMetin(deger, 240);
  else if (ad === "ROOTS") {
    const n = notNoktalari(deger);
    N.bulgu.YON = elYonu(n);
    if (N.bulgu.YON) N.bolge = elBolgeleri(n);
  } else if (ad === "SHAPE") {
    const yazi = p.filter((y) => !/\[\s*\d/.test(y)).map((y) => notMetin(y, 140)).filter(Boolean);
    if (yazi.length && !/^\W*(none|unclear)\b/i.test(yazi[0]) && N.sekil.length < 6) N.sekil.push({ ad: yazi[0], yer: yazi.slice(1).join("; "), kutu: sekilKutusu(deger) });
  } else if ((fincanMi(okuma) ? FINCAN_BULGU : EL_BULGU).includes(ad)) {
    // Noktalar atılır; "unclear" denen özellik yoruma girmez.
    const x = notMetin(deger.replace(/(?:[a-z]+(?: point)?\s*)?\[[^\]]*\]\s*,?/gi, "").split("|").map((y) => y.trim()).filter((y) => y && !/^unclear\W*$/i.test(y)).join(", "), 260);
    if (x && !/^unclear\b/i.test(x)) N.bulgu[ad] = ad === "FATE" && /^\W*none\b/i.test(x) ? "none" : x;
  } else if (ad === "FIRST") {
    N.ilk = notMetin(deger);
    N.sonAlan = (x) => !N.ilkSoylendi && (N.ilk = `${N.ilk} ${x}`.trim());
  } else if (ad === "BEAT") {
    const anlamli = okuma === "el" || fincanMi(okuma);
    const alan = anlamli ? 4 : 3;
    // Eksik alanla gelen satırda son parça anlatılacak metindir.
    const metin = notMetin(p.slice(Math.min(alan - 1, p.length - 1)).join(" "));
    if (metin && N.parca.length < (N.kisa ? 2 : 4)) {
      const b = { baslik: p.length > 1 ? notMetin(p[0], 48) : "", anlam: anlamli && p.length > 2 ? notMetin(p[1], 80) : "", yer: p.length >= alan ? tekSatir(p[alan - 2], 80) : "", metin };
      N.parca.push(b);
      N.sonAlan = (x) => N.i < N.parca.length && (b.metin = `${b.metin} ${x}`.trim());
    }
  } else if (ad === "ASK") N.soru.length < 2 && N.soru.push(notMetin(deger, 240));
  else if (ad === "EXTRA") N.ek.length < 5 && N.ek.push(notMetin(deger, 400));
  else if (ad === "SUM") N.ozet = notMetin(deger, 700);
  else if (ad === "LAST") N.son = notMetin(deger, 240);
  return ad;
}

/** Sohbet tamamlama akışı (SSE): gelen metni satırlara böler, biten her satırı satir(…) ile verir.
 *  sabirMs: bu kadar süre hiç metin gelmezse (düşünme uzadı, bağlantı takıldı) istek kesilir; o ana dek gelen satırlar kalır. */
async function notAkisi(anahtar, { model, efor, iletiler, sinyal, sabirMs = 25000 }, satir) {
  const t0 = Date.now();
  const s = { ok: false, http: 0, ilk_ms: null, ms: 0, maliyet: null, cikti: null, hata: null };
  const sabir = new AbortController();
  let sayac;
  const bekle = () => {
    clearTimeout(sayac);
    sayac = setTimeout(() => {
      s.hata = "sessiz";
      sabir.abort();
    }, sabirMs);
  };
  bekle();
  try {
    const r = await fetch(OR + "/v1/chat/completions", {
      method: "POST",
      headers: orBaslik(anahtar),
      signal: AbortSignal.any([sinyal, sabir.signal]),
      body: JSON.stringify({ model, messages: iletiler, stream: true, reasoning: { effort: efor }, max_tokens: 6000, usage: { include: true } }),
    });
    s.http = r.status;
    if (!r.ok || !r.body) {
      const j = await r.json().catch(() => ({}));
      s.hata = tekSatir(j?.error?.message, 200) || "http " + r.status;
      return s;
    }
    const okur = r.body.pipeThrough(new TextDecoderStream()).getReader();
    let ham = "", metin = "";
    for (;;) {
      const { value, done } = await okur.read();
      if (done) break;
      ham += value;
      for (let i; (i = ham.indexOf("\n")) >= 0; ) {
        const l = ham.slice(0, i).trim();
        ham = ham.slice(i + 1);
        if (!l.startsWith("data:")) continue; // ": OPENROUTER PROCESSING" gibi bekletme satırları
        let x;
        try { x = JSON.parse(l.slice(5)); } catch { continue; }
        if (x.error) s.hata = tekSatir(x.error.message || x.error.code, 200) || "akış hatası";
        if (x.usage) {
          s.maliyet = sayiMi(x.usage.cost) ?? s.maliyet;
          s.cikti = x.usage.completion_tokens ?? s.cikti;
        }
        const d = x.choices?.[0]?.delta?.content;
        if (typeof d !== "string" || !d) continue;
        s.ilk_ms ??= Date.now() - t0;
        bekle();
        metin += d;
        for (let j; (j = metin.indexOf("\n")) >= 0; ) {
          satir(metin.slice(0, j));
          metin = metin.slice(j + 1);
        }
      }
    }
    if (metin.trim()) satir(metin);
    s.ok = !s.hata;
  } catch (e) {
    s.hata = s.hata || String(e).slice(0, 200);
  } finally {
    clearTimeout(sayac);
    s.ms = Date.now() - t0;
  }
  return s;
}

// ---------- Oturum: tek canlı okuma, iki WebSocket arasında aktarım ----------
// Rehberin bildiği kişisel bağlam (harita, transitler, önümüzdeki yıl, gökyüzü): adreste gelir, URL boyu sınırlı.
const BAGLAM_BOYU = 3400;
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
      baglam: kes(q.get("baglam"), BAGLAM_BOYU),
      acilim: q.get("acilim") === "tek" ? "tek" : "uclu",
      cekilen: kartlariOku(q.get("cekilen")),
      kartlar: kartlariOku(q.get("kartlar")),
      heksagram: /^Hexagram \d{1,2} /.test(heksagram) ? heksagram : "",
      cizgiler,
      // Kahve ve çay: kişi hazırlıkta "fincanım hazır" dedi (net fotoğraf hemen kendiliğinden çekilir).
      fincan: q.get("fincan") === "hazir",
      semboller: tekSatir(q.get("semboller"), 400),
      // Yeniden bağlanan ya da kaldığı yerden devam eden okumanın kısa izi (rehberin sözleri ve olaylar; telefondan gelir, saklanmaz).
      ozet: q.get("devam") === "1" ? kes(q.get("ozet"), 2000) : "",
      // Kaldığı yerden devam: dakika cinsinden ara (60'a kadar kısa mola; daha uzunu defterdeki eski okumaya dönüş, en çok bir yıl).
      dondu: q.get("devam") === "1" && /^\d{1,6}$/.test(q.get("dondu") || "") ? Math.min(525600, Number(q.get("dondu"))) : null,
      // Bekleyen rehberi kişi geri çağırdı ("Continue" ya da sesiyle); kopan bağlantının yenilenmesinde yoktur.
      cagri: q.get("devam") === "1" && q.get("cagri") === "1",
      // Rehberin hafızası: telefondaki defterden önceki okumaların kısa özeti (her bağlantıda gelir, saklanmaz).
      hafiza: kes(q.get("hafiza"), 2400),
      bitti: q.get("bitti") === "1",
      uyandi: temizEtiket(q.get("uyandi"), 40),
      zaman: temizEtiket(q.get("zaman"), 200),
      // Yalnız sunucu içi uzun deneme kullanır (_ip dışarıdan gelemez: canliBaglan her istekte kendisi yazar).
      yenile: q.has("_yenile") ? Number(q.get("_yenile")) : null,
      model: /^[\w.\/:-]{3,80}$/.test(q.get("_model") || "") ? q.get("_model") : null,
      not: q.get("_ip") === "oztest" && q.has("_not") ? q.get("_not") === "1" : null,
    }).catch((e) => {
      console.log("oturum hatasi", String((e && e.stack) || e));
      try { sunucu.send(JSON.stringify({ type: "mantia.durdu", kod: "sunucu", neden: "Something unexpected happened. Please try again." })); sunucu.close(1011, "sunucu"); } catch {}
    });
    return new Response(null, { status: 101, webSocket: istemci });
  }

  /** Aynı cihaz yeniden bağlandı: bu bağlantı kapanır, süresi yazılır (Merkez.oturumBasla çağırır). */
  async devral() {
    await this.kapat?.("devralindi", null);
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
      yanitBasi: 0, calBitis: 0, sonSoz: "", sonIleti: Date.now(), yoklayan: false,
      sembol: 0, kart: 0, cizgi: o.heksagram ? 6 : o.cizgiler.length, ozet: false });
    let yukari = null; // etkin yukarı bağlantı
    const ustBilgi = new Map(); // yukarı bağlantı -> { maliyet, hazir, kapandi } (arka plan yenilemesinde birden çok)
    let zamanlayicilar = [];
    let notDurdur = () => {}; // yönetmen kurulunca yazılmakta olan notu keser

    const bitir = async (kod, neden) => {
      if (s.bitti) return;
      s.bitti = true;
      zamanlayicilar.forEach((t) => clearTimeout(t) || clearInterval(t));
      notDurdur();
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

    this.kapat = bitir;

    // Kullanımı D1'e işler (her 30 sn ve sonda).
    const yaz = async (son, kod) => {
      // Yoklayan telefon sustuysa süre, son iletisinden 10 sn sonrasına kadar sayılır.
      const simdi = s.yoklayan ? Math.max(s.sonYazim, Math.min(Date.now(), s.sonIleti + 10000)) : Date.now();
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

    const izin = await m.oturumBasla(o.cihaz, o.ip, o.id, this.ctx.id.toString());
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
    // Bu okumanın yorumunu not modeli mi yazar (rehberin talimatı ve araçları buna göre kurulur).
    o.notlu = !!NOTLU[o.okuma] && (o.not != null ? o.not : +ayar.not_acik === 1);
    s.taban = Number.isFinite(izin.taban_kalan_sn) ? izin.taban_kalan_sn : null;
    s.ucretsiz = izin.plan === "ucretsiz";

    // İstemci kapanırsa her şeyi kapat.
    sunucu.addEventListener("close", () => bitir("istemci_kapatti"));
    sunucu.addEventListener("error", () => bitir("istemci_hata"));
    // Dinleyiciler bağlanmadan (izin beklenirken) kapanan telefonun haberi gelmez: durumuna bakılır, yoksa okuma boşa işler.
    if (sunucu.readyState > 1) return bitir("istemci_kapatti");

    // ---- Konuşma izi: bağlantı arka planda yenilenince rehbere giden kısa özet ----
    // Kullanıcının sesi yazıya dökülmez. Rehberin söyledikleri ve uygulama olayları yalnız oturum boyunca bellekte durur.
    s.gecmis = [];
    s.simdiki = "";
    const gecmisEkle = (kim, metin) => {
      const t = String(metin || "").replace(/\s+/g, " ").trim();
      if (!t) return;
      s.gecmis.push({ kim, metin: t.length > 260 ? `${t.slice(0, 110)} … ${t.slice(-150)}` : t }); // sorduğu soru sözün sonundadır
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
    let tutulan = null; // bağlantı yenilenirken modele gidecekler (yenile)
    let sonSesler = []; // modele giden son 0,8 saniyelik ses: [an, ileti]
    const yukariGonder = (x) => {
      if (tutulan) return void tutulan.push(x);
      try {
        yukari.send(typeof x === "string" ? x : JSON.stringify(x));
      } catch {}
    };
    const dilde = o.dil !== "en" ? ` Speak ${DILLER[o.dil]}${HITAP[o.dil] ? `, addressing them as ${HITAP[o.dil]}` : ""}.` : "";
    const kapi = mikrofonKapisi(ayar.ses_tut_ms, ayar.ses_kat);
    const yanitIste = (metin) => {
      s.istekT = Date.now();
      kapi.iste(s.istekT);
      yukariGonder({ type: "response.create", response: { instructions: metin + dilde } });
    };
    /** Uygulamadan gelen bir bilgi: rehber bilir, yanıt istenmez. */
    const bilgiVer = (metin) => yukariGonder({ type: "conversation.item.create", item: { type: "message", role: "user", content: [{ type: "input_text", text: `[App] ${metin}` }] } });
    const T = OKUMALAR[o.okuma];
    const R = REHBERLER[o.rehber];

    // ---- Yönetmen: not modelinin yazdığı yorumu rehbere parça parça anlattırır ----
    // Sıra: ilk söz, iki bölüm ve bir soru, iki bölüm ve bir soru, kapanış. Bölümler arasında kişi konuşursa rehber yanıtlar,
    // ortalık sakinleşince sıradaki bölüm gelir. Başka bir konu sorulursa (look_deeper) o konunun kısa yorumu araya girer,
    // sonra yarım kalan yorum sürer. Kendi destesini açan kişide her yeni kartın yorumu ayrı yazılır, son kartta hepsi birleşir.
    const yon = {
      n: 0, // bu oturumdaki yorum isteği sayısı
      not: null, // anlatılan not (notYeni)
      kalan: null, // araya giren konu bitince sürecek not
      yaziliyor: false,
      yedek: "", // rehber boşalınca verilecek tek seferlik yönerge (not gelmezse, fotoğraf net değilse)
      bekleyen: null, // istenen ama henüz başlamayan bölüm
      simdiki: null, // anlatılmakta olan bölüm
      sonParca: null, // sesi en son çalan bölüm { a, bas } (söz kesilirse nerede kalındığı buradan bulunur)
      kesilen: null, // sözü kesilen bölüm { a, oran }; ortalık sakinleşince kalanı anlatılır
      dene: null, // istenen bölümün deneme sayısı
      anlatilan: [], // anlatılan bölümler { baslik, metin }
      bosluk: 600, // rehberin sesi bitince sıradakinden önceki ara (ms)
      duraklat: false,
      kisiSes: 0, // kişinin sesinin son duyulduğu an
      taban: 0.01, // gürültü tabanı (uygulamadaki eşikle aynı hesap)
      sesT: 0,
      foto: false, // net fotoğraf (avuç, fincan) geldi
      // Uygulama net fotoğrafı kendiliğinden isteyebilir mi: avuçta hep, fincanda ancak hazır olduğu biliniyorsa.
      fotoAcik: o.okuma === "el" || o.fincan || (o.okuma === "kahve" && !!o.uyandi),
      bulgu: "", // fotoğrafta görülenler (son net fotoğraf); sorulan konular da buradan yazılır
      sekil: [], // fincandaki şekiller (bölüm hangisini anlatıyorsa uygulama fotoğrafta orayı aydınlatır)
      elYon: "", // fotoğraftaki el ("left" / "right"); uygulama çizimi ona göre çevirir
      elBolge: {}, // ana çizgilerin fotoğraftaki bölgesi (elBolgeleri)
      yakinN: 0, // kendiliğinden istenen yakın çekim sayısı
      yakinT: 0,
      kareT: 0,
      kartZ: 0, // kendi destesi: yeni kartın yorumu, kart kaydedildikten az sonra istenir (kartlar birlikte açılmış olabilir)
      okunanKart: new Set(), // kendi destesi: yorumu anlatılan kartlar
      durtN: 0, // kişi sessizken yapılan hatırlatma (kart, para, fincan)
      durtT: 0,
    };
    const okunan = NOTLU[o.okuma].okunan;
    /** Kendi destesi: masada hâlâ kapalı duran kart sayısı. */
    const kapaliKart = () => (o.okuma === "tarot" && !o.cekilen.length ? Math.max(0, (o.acilim === "tek" ? 1 : 3) - o.kartlar.length) : 0);
    const masadaki = () => (o.cekilen.length ? o.cekilen : o.kartlar);
    /** Dakika hakkının bitmesine kalan süre (sn); hak bu bağlantıdan uzunsa sınırsız sayılır. */
    const kalanSn = () => (izin.kalan_sn <= ayar.oturum_max_sn ? izin.kalan_sn - (Date.now() - s.basla) / 1000 : Infinity);
    /** Bir bölüm (~30 sn) ve kapanış artık sığmıyor: okuma yarıda kesilmesin, son sözü ve defter özetiyle bitsin. */
    const sureAz = () => kalanSn() < 45;
    /** Rehberin sesi telefonda aşağı yukarı ne zaman biter (24 kHz PCM16, base64 uzunluğundan). */
    const sesGeldi = (n) => {
      const t = Date.now();
      kapi.calar((n * 0.75) / 48, t);
      s.calBitis = Math.max(s.calBitis, t + 150) + (n * 0.75) / 48;
      if (yon.sonParca && !yon.sonParca.bas) yon.sonParca.bas = t + 150;
    };
    /** Not modeline: şimdiye dek söylenenler (yinelenmesin). Anlatılan ve sırada bekleyen bölümler, sonra konuşmanın kısa izi. */
    const soylenenYaz = () => {
      const bekleyen = [yon.not, yon.kalan].filter((N) => N && !N.bitti).flatMap((N) => [...(N.ilkSoylendi || !N.ilk ? [] : [N.ilk]), ...N.parca.slice(N.i).map((p) => p.metin)]);
      return kes([...yon.anlatilan.map((p) => p.metin), ...bekleyen, ozetYaz()].join("\n"), 6000);
    };
    /** Yenilenen bağlantıya: anlatılanlar, sırada kalanlar, sorulursa kullanılacak gözlemler. */
    const notMetni = () => {
      const N = yon.not;
      const s1 = yon.anlatilan.slice(-8).map((p) => `- ${p.baslik ? p.baslik + ": " : ""}${p.metin}`);
      const s2 = N && !N.bitti ? N.parca.slice(N.i).map((p) => p.baslik).filter(Boolean) : [];
      return [
        s1.length ? `Already told, don't repeat:\n${s1.join("\n")}` : "",
        s2.length ? `Still to come, handed to you in turn: ${s2.join("; ")}.` : "",
        yon.bulgu ? `What the photo of the ${okunan} shows: ${yon.bulgu}.` : "",
        N && N.ek.length ? `For follow-up questions: ${N.ek.join(" ")}` : "",
      ].filter(Boolean).join("\n");
    };
    /** Not gelmedi: rehber kendi okur. */
    const notYok = (N, neden) => {
      if (s.bitti) return;
      N.bitti = true;
      if (yon.kalan === N) yon.kalan = null;
      kaydet(env, "not_yok", { oturum: o.id, tur: o.okuma, konu: !!N.konu, neden });
      if (yon.not !== N) return;
      yon.not = yon.kalan;
      yon.kalan = null;
      gonder({ type: "mantia.yorum", an: "yok" });
      if (N.konu) yon.yedek = `Answer this from the ${okunan} yourself, in five or six concrete sentences with one small scene from an ordinary day: "${N.konu}".`;
      else if (NOTLU[o.okuma].foto) yon.yedek = T.yakin;
      else if (N.yeni) yon.yedek = `Read what they've just turned over yourself: ${kartListesi(N.yeni)}. What goes on in the picture, what card readers have always made of it, and one small scene from an ordinary day that it gives away, in five or six flowing sentences. ${N.kapali ? "Then ask for the next card." : "Then tell the cards as one short story."}`;
      else if (o.okuma === "tarot") yon.yedek = `Now turn their cards over and read them yourself${o.niyet ? ", with their question in mind" : ""}, one after the other and in order: name the card, say what goes on in its picture, and show in one small scene from an ordinary day what it gives away. Four or five flowing sentences a card.`;
      else yon.yedek = `Now begin reading their ${okunan} yourself${o.niyet ? ", starting with what they asked" : ""}: what is odd at its heart first, in five or six flowing sentences with one small scene from an ordinary day.`;
    };
    /** Fotoğraf okunamadı: rehber neyin değişmesi gerektiğini söyler, biraz sonra yeniden çekilir. */
    const bulanik = (N) => {
      N.bitti = true;
      if (yon.not !== N) return;
      yon.not = yon.kalan;
      yon.kalan = null;
      yon.foto = !!yon.bulgu; // önceki net fotoğraf (varsa) geçerli kalır
      gonder({ type: "mantia.yorum", an: "yok" });
      yon.yedek =
        yon.yakinN < 4
          ? `The photo of the ${okunan} can't be read yet. Say exactly this to the person, in a friendly voice, and nothing else: «${N.duzelt || (o.okuma === "el" ? "The lines aren't clear yet: a little more light, and hold the open palm so that it fills the picture." : "I can't make out the figures yet: a little more light, and hold the cup so that the camera looks right into it.")}»`
          : `The photos of the ${okunan} still can't be read. Say so kindly in one sentence, suggest moving to brighter, even light and tapping the close-up button when they're ready.`;
    };
    /** Yorumu yazdırır; satırlar geldikçe ilerle() anlatır. foto verilirse önce fotoğrafa bakılır; onceki: önceki fotoğrafta
     *  görülenler. yeni: kendi destesinden yeni açılan kartlar, kapali: masada hâlâ kapalı duran kart sayısı. */
    const notBaslat = async ({ konu = "", kisa = false, foto = "", onceki = "", soylenen = "", yeni = null, kapali = 0 } = {}) => {
      if (!o.notlu || s.bitti || yon.n >= +ayar.not_oturum) return;
      yon.n++;
      const N = Object.assign(notYeni(kisa, !!yeni), { konu, yeni, kapali, kesici: new AbortController() });
      const bos = () => !N.ilk && !N.parca.length;
      const eski = yon.not;
      // Bir konu araya girerse yarım kalan (ya da henüz yazılan) yorum sonra sürer; yeni fotoğraf ya da yeni yorum eskisinin yerine geçer.
      if (konu) yon.kalan = eski && !eski.konu && !eski.bitti ? eski : yon.kalan;
      else {
        yon.kalan?.kesici.abort();
        yon.kalan = null;
      }
      if (eski && eski !== yon.kalan) eski.kesici.abort();
      yon.not = N;
      yon.yaziliyor = true;
      yon.duraklat = false;
      yon.yedek = "";
      yon.kesilen = null;
      gonder({ type: "mantia.yorum", an: "basladi" });
      const gecerli = () => !s.bitti && (yon.not === N || yon.kalan === N);
      const t0 = Date.now();
      const olcum = { ilk_soz_ms: null, bakis_ms: undefined, maliyet: 0 };
      const sinir = setTimeout(() => {
        if (!gecerli() || !bos() || !N.net) return;
        N.kesici.abort();
        if (yon.not === N) yon.yaziliyor = false;
        notYok(N, "yavas");
      }, +ayar.not_bekle_sn * (foto ? 2 : 1) * 1000);
      zamanlayicilar.push(sinir);
      /** Bir model isteği. Model hemen hata verirse (yoğunluk, kapalı uç) bir kez yedek modelle denenir. */
      const iste = async (model, efor, iletiler, satir) => {
        const yedekModel = [ayar.metin_model, ayar.not_model].find((x) => x && x !== model);
        const t1 = Date.now();
        let geldi = 0;
        const say = (ham) => { geldi++; satir(ham); };
        let r = await notAkisi(izin.anahtar, { model, efor, iletiler, sinyal: N.kesici.signal }, say);
        if (r.maliyet != null) olcum.maliyet += r.maliyet;
        if (!r.ok && !geldi && gecerli() && !N.kesici.signal.aborted && Date.now() - t1 < 6000 && yedekModel) {
          kaydet(env, "not_hata", { oturum: o.id, model, http: r.http, hata: r.hata });
          r = await notAkisi(izin.anahtar, { model: yedekModel, efor: "low", iletiler, sinyal: N.kesici.signal }, say);
          if (r.maliyet != null) olcum.maliyet += r.maliyet;
        }
        return r;
      };
      let hata = "";
      if ((await sayacArtir(env, "not:toplam").catch(() => 0)) > +ayar.not_gunluk) hata = "gunluk_tavan";
      if (!hata && foto && gecerli()) {
        N.bakiyor = true;
        const r = await iste(ayar.not_el_model, ayar.not_el_efor, bakisIletileri(o.okuma, o.dil, foto), (ham) => notIsle(N, o.okuma, ham));
        N.bakiyor = false;
        olcum.bakis_ms = r.ms;
        if (gecerli() && N.net) {
          const bulgu = bulguYazi(N, o.okuma);
          if (bulgu) [yon.bulgu, yon.elYon, yon.elBolge, yon.sekil] = [bulgu, N.bulgu.YON || "", N.bolge, N.sekil];
          else hata = r.hata || "bakis_bos";
        }
      }
      let r = null;
      if (!hata && N.net && gecerli()) {
        const girdi = { notlar: o.baglam, bulgu: yon.bulgu, onceki, kartlar: masadaki(), yeni, kapali, altigram: o.heksagram, soru: konu || o.niyet, soylenen, kisa };
        const yaz = (asama, efor) =>
          iste(ayar.not_model, efor, notIletileri(o.okuma, o.dil, { ...girdi, asama, ilk: N.ilk }), (ham) => {
            if (!gecerli() || !String(ham).trim()) return;
            const etiket = NOT_ETIKET.exec(String(ham).trim())?.[1];
            if (asama === "ilk") {
              if (N.ilk || (etiket && etiket !== "FIRST")) return;
              if (!etiket) ham = `FIRST: ${ham}`; // tek satır istenince etiketi atlayabiliyor
            } else if (asama === "devam" && etiket === "FIRST") return;
            notIsle(N, o.okuma, ham);
            if (!bos()) olcum.ilk_soz_ms ??= Date.now() - t0;
            ilerle();
          });
        // Kendi destesinde kart açıldıkça yazılan bölümde ilk söz yok ve kişi bekliyor: tek istek.
        if (/^(minimal|low|medium|high)$/.test(ayar.not_devam_efor) && !yeni) {
          r = await yaz("ilk", ayar.not_efor);
          if (N.ilk && gecerli()) {
            olcum.devam_ms = Date.now();
            r = await yaz("devam", ayar.not_devam_efor);
            if (!N.parca.length && gecerli() && !N.kesici.signal.aborted) r = await yaz("devam", ayar.not_efor);
            olcum.devam_ms = Date.now() - olcum.devam_ms;
          }
        }
        if (bos() && gecerli()) r = await yaz("", ayar.not_efor);
        if (bos()) hata = r?.hata || "bos";
      }
      clearTimeout(sinir);
      N.tamam = true;
      if (yon.not === N) yon.yaziliyor = false;
      s.kullanim.not_n = (s.kullanim.not_n || 0) + 1;
      s.kullanim.not_maliyet = +((s.kullanim.not_maliyet || 0) + olcum.maliyet).toFixed(6);
      kaydet(env, "not", { oturum: o.id, tur: o.okuma, dil: o.dil, konu: !!konu, net: N.net, ...olcum, maliyet: +olcum.maliyet.toFixed(6), ms: Date.now() - t0, cikti: r?.cikti, parca: N.parca.length, hata: hata || r?.hata || undefined });
      if (!gecerli() || N.bitti) return;
      if (!N.net) return bulanik(N);
      if (bos()) return notYok(N, hata);
      gonder({ type: "mantia.yorum", an: "hazir", n: N.parca.length });
      ilerle();
    };
    /** Sıradaki bölüm ya da null (henüz yazılmadı / bitti). */
    const defterde = `is saved in their journal${DEFTER[o.dil] ? ` ("${DEFTER[o.dil]}" in the app)` : ""}`;
    const siradaki = () => {
      const N = yon.not;
      if (!N || N.bitti) return null;
      if (!N.ilkSoylendi) return N.ilk ? { tip: "ilk", N, metin: N.ilk, soru: "" } : null;
      if (N.tamam && sureAz()) return { tip: "son", N, metin: N.son, soru: "", az: true };
      const p = N.parca[N.i];
      if (p) {
        // Sorular bölümlerden sonra yazılır: ikinci bölümde ilk soru, son bölümde ikinci soru sorulur.
        const soru = N.i === 1 ? N.soru[0] || "" : N.tamam && N.i > 1 && N.i === N.parca.length - 1 ? N.soru[1] || "" : "";
        return { tip: "parca", N, i: N.i, metin: p.metin, soru };
      }
      return N.tamam ? { tip: "son", N, metin: N.son, soru: "", donus: !!yon.kalan } : null;
    };
    const soyle = (a) => {
      yon.bekleyen = a;
      const N = a.N;
      // Rehber sorulara bunlardan yanıt versin: gözlemler notlar tamamlanınca bir kez, model boştayken gider.
      if (N.tamam && !N.bilgi && (N.ek.length || yon.bulgu)) {
        N.bilgi = true;
        bilgiVer(`For your eyes only, for follow-up questions: ${[yon.bulgu && `the photo of the ${okunan} shows ${yon.bulgu}.`, ...N.ek].filter(Boolean).join(" ")}`);
      }
      if (a.tip === "son") {
        const kapanis = a.az
          ? `say in one short sentence that the reading ${defterde} and that the two of you can go on from there any time`
          : a.donus
            ? "say in a few words that you're going back to where you were in their reading"
            : !o.bitti && (N.kapali || (N.konu && kapaliKart()))
              ? "ask them in one short sentence to turn over the next card and show it to you"
              : N.konu || N.kapali
                ? "ask in one short sentence what else they'd like to look at"
                : `say in one short sentence that the reading ${defterde} and that they can ask you about anything in it${NOTLU[o.okuma].kapanis || ""}`;
        yanitIste(`${a.metin ? `Close this part of the reading with exactly this line: «${a.metin}» Then ${kapanis}.` : `This part of the reading is told. Now ${kapanis}.`} Don't summarize and don't call a tool.`);
        return;
      }
      const nasil = a.devami
        ? "You were cut off in the middle of this thought. Pick it up again with two or three words of your own and finish it. Stay close to these words"
        : "This is the next part of your reading. Say it now as your own thought, lively and unhurried, the way you'd tell a friend something you've just noticed about them. Stay close to these words, keep every observation, scene and joke";
      yanitIste(`${nasil}, and add no greeting, summary or comment${a.soru ? "" : ", and no question at the end"}. Don't call a tool. «${a.metin}»${a.soru ? ` Then, after a short breath, ask exactly this and wait: «${a.soru}»` : ""}`);
    };
    /** Bölümün anlattığı kart: kimliği ya da "hepsi". Model adı başka yazdıysa sırasından bulunur. */
    const anilanKart = (N, i, yer) => {
      const y = String(yer).toLowerCase();
      if (/^\W*all\b/.test(y)) return "hepsi";
      const k = masadaki().find((x) => y.includes(kartAdi(x.kart).toLowerCase().replace(/^the /, "")));
      return k ? k.kart : N.yeni ? N.yeni[i]?.kart || (N.kapali ? "" : "hepsi") : N.kisa ? "" : masadaki()[i]?.kart || "hepsi";
    };
    /** İstenen bölümü rehber söylemeye başladı: sıra ilerler, uygulama ekrana ve deftere işler. */
    const basladi = (a) => {
      const N = a.N;
      yon.simdiki = a;
      yon.dene = null;
      if (a.devami) return;
      if (a.tip === "ilk") {
        N.ilkSoylendi = true;
        yon.anlatilan.push({ baslik: "", metin: N.ilk });
        gonder({ type: "mantia.yorum", an: "bolum", tip: "ilk", konu: N.konu || undefined, metin: N.ilk });
      } else if (a.tip === "parca") {
        const p = N.parca[a.i];
        N.i = a.i + 1;
        yon.anlatilan.push({ baslik: p.baslik, metin: p.metin });
        const cizgi = o.okuma === "el" ? /\b(HEART|HEAD|LIFE|FATE)\b/.exec(p.yer)?.[1] : "";
        const kart = o.okuma === "tarot" ? anilanKart(N, a.i, p.yer) : "";
        const kutu = fincanMi(o.okuma) ? yon.sekil[(+/\d+/.exec(p.yer)?.[0] || 0) - 1]?.kutu : null;
        if (N.yeni && kart) yon.okunanKart.add(kart);
        gonder({
          type: "mantia.yorum", an: "bolum", tip: "parca", i: a.i, n: N.tamam ? N.parca.length : undefined, baslik: p.baslik, anlam: p.anlam || undefined, yer: p.yer || undefined,
          ...(yon.elYon === "left" ? { sol: true } : {}), ...(cizgi && yon.elBolge[cizgi] ? { iz: yon.elBolge[cizgi] } : {}), ...(kart ? { kart } : {}), ...(kutu ? { kutu } : {}), metin: p.metin,
        });
        // Eski uygulama sürümleri de görsün: avuçta ve fincanda bulunan deftere, bölüm başlığı ekrana.
        if (NOTLU[o.okuma].foto && p.baslik && s.sembol < 12) {
          s.sembol++;
          gonder({ type: "mantia.arac", ad: "sembol", metin: p.baslik, ...(p.anlam ? { anlam: p.anlam } : {}) });
        } else if (p.baslik) gonder({ type: "mantia.arac", ad: "yaz", metin: p.baslik });
      } else {
        N.bitti = true;
        if (N.son) gonder({ type: "mantia.yorum", an: "bolum", tip: "son", metin: N.son });
        const ozet = N.ozet || [N.ilk, N.son].filter(Boolean).join(" ");
        if (!N.konu && !N.kapali && !o.bitti && ozet) {
          s.ozet = true;
          o.bitti = true;
          gecmisEkle("uyg", "The reading was saved to the journal.");
          gonder({ type: "mantia.arac", ad: "bitti", metin: kes(ozet, 1200) });
        }
        // Araya giren konu bitti: yarım kalan yorum varsa kaldığı yerden sürer.
        if (yon.kalan) {
          yon.not = yon.kalan;
          yon.kalan = null;
          yon.yaziliyor = !yon.not.tamam;
        }
      }
    };
    /** Rehberin bir yanıtı bitti: sıradakinden önce ne kadar beklenir. */
    const aralikKur = () => {
      const a = yon.simdiki;
      yon.simdiki = null;
      if (a) yon.bosluk = a.soru ? (kalanSn() < 60 ? 5000 : 9000) : a.tip === "son" && !a.donus ? 6000 : 700;
      else if (yon.yaziliyor || (yon.not && !yon.not.bitti && (yon.not.yeni ? !yon.not.i : !yon.not.ilkSoylendi))) yon.bosluk = 500; // selam, "fotoğraf geldi", "bakıyorum": yorum hemen başlar
      else yon.bosluk = /[?？؟;]["”»'’\s]*$/.test(s.sonSoz) ? 8000 : 2600;
      // Rehber anlatmayı sürdürecekse (soru sormadı) araya televizyon girmesin; kişinin belirgin sözü yine geçer.
      if (o.notlu && yon.bosluk < 1000 && !yon.duraklat && (yon.yaziliyor || siradaki())) kapi.sursun(Math.max(s.calBitis, Date.now()) + yon.bosluk + 2500);
    };
    /** Söz kesildi: o sırada bir bölüm çalıyorsa ne kadarının duyulduğu saklanır; ortalık sakinleşince kalanı anlatılır. */
    const sozKesildi = () => {
      const t = Date.now();
      const p = yon.sonParca;
      yon.sonParca = null;
      if (!p || p.a.tip === "son" || (p.bas && !s.yanitta && t > s.calBitis - 1500)) return;
      const toplam = Math.max((s.calBitis - p.bas) / 1000, p.a.metin.length / 15); // sesin tamamı henüz gelmediyse yazının uzunluğundan
      yon.kesilen = { a: p.a, oran: p.bas ? Math.max(0, Math.min(1, (t - p.bas) / 1000 / toplam)) : 0 };
    };
    const zamanIsliyor = (t) => [...s.zamanlar.values()].some((x) => x > t);
    /** Avuç ve hazır fincan: rehber istedikten sonra net fotoğrafı uygulama kendiliğinden çeker (canlı model kendi başına istemiyor). */
    const fotoIste = (t) => {
      if (!NOTLU[o.okuma].foto || !yon.fotoAcik || yon.foto || yon.yaziliyor || o.bitti || yon.yakinN > 4) return;
      if (yon.yakinT && t - yon.yakinT < 14000) return; // istenen fotoğraf yolda
      if (zamanIsliyor(t)) return; // fincan daha soğuyor
      if (!s.yanit || t < s.calBitis + 2500) return; // önce rehberin isteği duyulsun, el ya da fincan kalksın
      if (yon.yakinN === 4) {
        yon.yakinN++;
        if (yon.yakinT) yanitIste(`No photo of their ${okunan} has reached you yet. Say so in one friendly sentence and ask them to switch the camera on, hold the ${o.okuma === "el" ? "open palm" : "cup"} in front of it and tap the close-up button.`);
        return;
      }
      yon.yakinN++;
      yon.yakinT = t;
      gonder({ type: "mantia.arac", ad: "yakin", neden: "" });
    };
    /** Canlı model ancak konuşma duyunca yanıt verir: kişi sessizce kart açtıysa, parayı attıysa ya da fincanı kaldırdıysa
     *  rehber bir süre sonra bakar. Her adımda en çok iki kez. */
    const durt = (t) => {
      const z = notZamani(o);
      if (z === "bas" || o.bitti || yon.yaziliyor || yon.fotoAcik || yon.foto || yon.duraklat || yon.durtN > 1 || !s.yanit || !s.kare) return;
      if ((z === "kart" && !kapaliKart()) || (yon.not && !yon.not.bitti) || zamanIsliyor(t)) return;
      const bekle = z === "foto" ? 25 : (z === "kart" ? o.kartlar.length : s.cizgi) ? 9 : 20;
      if (t - Math.max(s.calBitis, yon.kisiSes, s.sonYanit, yon.durtT) < bekle * (yon.durtN ? 3 : 1) * 1000) return;
      yon.durtN++;
      yon.durtT = t;
      yanitIste(
        z === "kart"
          ? "It has been quiet for a moment. Look at the newest picture: if a card lies face up that you haven't saved yet, say in a few words that you'd like to see it properly and call ask_for_closeup. If not, say at most four words, like \"take your time\"."
          : z === "altigram"
            ? "It has been quiet for a moment. Look at the newest picture: if all three coins lie still, count them and call save_line, or call ask_for_closeup when you can't be sure. If there's nothing to count yet, say at most four words, like \"take your time\"."
            : "It has been quiet for a while. Look at the newest picture: if you can see into the cup, ask them to hold it so that the inside fills the picture and call ask_for_closeup. If not, ask in one short sentence how far they are.",
      );
    };
    const ilerle = () => {
      if (!o.notlu || !hazir || s.bitti || s.yenileniyor) return;
      const t = Date.now();
      // Rehber yanıt üretiyor ya da üretmek üzere (kapanışı gelmeyen yanıt sırayı en çok 15 sn tutar).
      if (s.yanitta && !(t > s.calBitis + 10000 && t - s.yanitBasi > 15000)) return;
      if (s.istekT && t - s.istekT < 8000) return;
      if (t < s.calBitis + yon.bosluk) return; // sesi sürüyor, sonra kısa bir ara
      // Kişi konuşuyorsa ya da söylediğine rehberin yanıtı bekleniyorsa sıra onun (sürekli gürültüde en çok 20 sn beklenir).
      if (t - s.calBitis < 20000 && (t - yon.kisiSes < 1500 || (yon.kisiSes > s.yanitBasi && t - yon.kisiSes < 6000))) return;
      if (yon.yedek) {
        const m = yon.yedek;
        yon.yedek = "";
        yon.yakinT = 0;
        return yanitIste(m);
      }
      if (yon.duraklat) return;
      if (yon.kesilen) {
        // Bölümün ortasında söz kesilmişti (kişi araya girdi ya da gürültü): kişiye yanıt verildiyse şimdi kalanı anlatılır.
        const { a, oran } = yon.kesilen;
        yon.kesilen = null;
        const kalan = kalanMetin(a.metin, oran);
        if (kalan) return soyle({ ...a, metin: kalan, devami: true });
      }
      // Süre bitiyorsa araya giren konu bırakılır, asıl yorumun kapanışı söylenir.
      if (yon.kalan && yon.not?.ilkSoylendi && sureAz()) {
        yon.not.bitti = true;
        yon.not.kesici.abort();
        yon.not = yon.kalan;
        yon.kalan = null;
        yon.yaziliyor = !yon.not.tamam;
      }
      // İstenen bölüm hiç başlamadıysa bir kez daha istenir.
      const a = siradaki();
      if (a && (yon.dene?.metin !== a.metin || yon.dene.n < 2)) {
        yon.dene = { metin: a.metin, n: yon.dene?.metin === a.metin ? yon.dene.n + 1 : 1 };
        return soyle(a);
      }
      if (a) {
        // İki kez istendi, ses gelmedi: metin ekranda görünsün, sıra ilerlesin.
        yon.bekleyen = null;
        basladi(a);
        return aralikKur();
      }
      // İlk söz bitti, sonraki bölüm hâlâ yazılıyor: sessizlik uzarsa rehber bir kez tek cümleyle oyalanır.
      if (yon.yaziliyor && yon.not?.ilk && yon.not.ilkSoylendi && !yon.not.parca.length && !yon.not.oyalandi && t > s.calBitis + 5000) {
        yon.not.oyalandi = true;
        return yanitIste(`You want to look at their ${okunan} a moment longer before you go on. Say so in one short, natural sentence of at most ten words, and nothing about what it means.`);
      }
      // Fotoğrafa bakılırken sessizlik uzarsa rehber bir kez tek cümleyle bekletir.
      if (yon.not?.bakiyor && !yon.not.oyalandi && t > s.calBitis + 2500) {
        yon.not.oyalandi = true;
        return yanitIste(`You're still looking at the photo of their ${okunan}. Say one short, natural sentence while you look, the way someone does when they bend over a ${o.okuma === "el" ? "hand, for example that you're following the lines one by one" : "cup, for example that there's more going on in there than they'd think"}. Don't describe or interpret anything and don't ask a question.`);
      }
      fotoIste(t);
      durt(t);
    };
    if (o.notlu) zamanlayicilar.push(setInterval(ilerle, 300));
    notDurdur = () => [yon.not, yon.kalan].forEach((N) => N?.kesici.abort());
    /** Kendi destesi: yeni kart kaydedildi. Yorumu henüz anlatılmamış bütün kartlar birlikte yazılır (kişi üçünü birden açmış olabilir). */
    const kartGeldi = () => {
      yon.durtN = 0;
      clearTimeout(yon.kartZ);
      yon.kartZ = setTimeout(() => {
        const yeni = o.kartlar.filter((k) => !yon.okunanKart.has(k.kart));
        // Okuma bittikten sonra açılan fazladan kart da kapanışsız, tek bölüm olarak yazılır (kapali: 1).
        if (yeni.length) notBaslat({ yeni, kapali: o.bitti ? 1 : kapaliKart(), soylenen: soylenenYaz() }).catch(notHata);
      }, 1200);
      zamanlayicilar.push(yon.kartZ);
    };
    const notHata = (e) => kaydet(env, "not_hata", { oturum: o.id, hata: String((e && e.stack) || e).slice(0, 300) });

    const zamanDoldu = (etiket, bitti = "just ended") =>
      o.notlu && o.okuma === "kahve" && !yon.bulgu
        ? `The "${etiket}" timer ${bitti}. Say in one sentence that it's time, and ask them to turn the cup upright and hold it so that the camera looks right into it and the inside fills the picture; a sharp photo takes itself after a short countdown.`
        : `The "${etiket}" timer ${bitti}. Tell the person in one sentence and carry on with the reading.`;
    const hazirOl = () => {
      if (hazir) return;
      hazir = true;
      // notlu: yorum yazılı gelecek (uygulama kapalı kartları ancak anlatıldıkça çevirir).
      gonder({ type: "mantia.hazir", notlu: o.notlu, kalan_sn: izin.kalan_sn, model: ayar.model, kare_ms: ayar.kare_ms, kare_esik: ayar.kare_esik, kare_max_ms: ayar.kare_max_ms, oturum_max_sn: ayar.oturum_max_sn });
      const z = o.notlu ? notZamani(o) : "";
      if (!o.devam && (z === "bas" || (z === "foto" && yon.fotoAcik))) {
        const selam = o.hafiza
          ? `Greet the person warmly in one short sentence as ${R.ad}, their Mantia AI guide, like someone you've read for before (no long introduction).`
          : `Greet the person in one short sentence and introduce yourself as ${R.ad}, Mantia's AI guide.`;
        if (z === "foto")
          yanitIste(`${selam} Then, in one or two short sentences, ask them to hold ${o.okuma === "el" ? "the open palm of the hand they write with towards the camera so that it fills the picture" : "the cup so that the camera looks right into it and the inside fills the picture"}, in good light, and say that a sharp photo takes itself after a short countdown. Nothing else yet: don't describe the ${o.okuma === "el" ? "hand" : "cup"}.`);
        else {
          const acik =
            o.okuma === "tarot"
              ? `their ${o.cekilen.length === 1 ? "card is" : "cards are"} lying face down in front of you`
              : o.okuma === "iching"
                ? "you have the six lines they threw in front of you and the old book open next to them"
                : `you have their ${okunan} open in front of you`;
          yanitIste(`${selam} Then say in one short sentence that ${acik}${o.niyet ? ", their question in mind" : ""}, and that they can cut in whenever they like${!o.niyet && (o.okuma === "tarot" || o.okuma === "iching") ? ", with a question for example" : ""}. Don't ask anything and don't say anything about the ${okunan} yet.`);
          notBaslat().catch(notHata);
        }
      } else if (!o.devam) {
        const ilk = o.okuma === "tarot" && o.cekilen.length ? "Then say their cards are drawn and ask what question they're holding before you turn the first one." : o.okuma === "iching" && o.heksagram ? "Then ask about their question in one sentence and begin reading their hexagram." : o.niyet && o.okuma === "tarot" ? `Then ask them to shuffle with their question in mind, lay ${o.acilim === "tek" ? "one card" : "three cards"} face down and turn the first one over in front of the camera.` : o.niyet && o.okuma === "iching" ? "Then ask them to throw the three coins for the first time, with their question in mind, and to show you how they land." : T.ilk;
        if (o.hafiza) yanitIste(`Greet the person warmly in one short sentence as ${R.ad}, their Mantia AI guide, like someone you've read for before (no long introduction). If it fits, mention one small thing you remember from an earlier reading. ${ilk}`);
        else yanitIste(`Greet the person in one short sentence and introduce yourself as ${R.ad}, Mantia's AI guide. ${ilk}`);
      } else if (o.uyandi) yanitIste(zamanDoldu(o.uyandi, "has ended"));
      else if (o.dondu != null && o.dondu > 60)
        yanitIste(`The person has come back to continue a reading from ${araYazisi(o.dondu)} ago. Welcome them back warmly in one or two sentences as ${R.ad}, their Mantia AI guide, recall one concrete thing from that reading, and ask what has happened since or what they'd like to look at now.`);
      else if (o.dondu != null) yanitIste("The person has come back to continue this reading. Welcome them back in one short sentence without introducing yourself, recall in a few words where you left off, and carry on.");
      // Geri çağrılan rehberin sırada anlatacağı bölüm yoksa bir sözle karşılar.
      else if (o.cagri && (o.bitti || z !== "bas"))
        yanitIste(`The person paused this reading for a moment and has just called you back. In one short sentence, without a greeting or introducing yourself, let them know you're with them again and ${o.bitti ? "that they can ask you about anything in the reading" : "pick up exactly where you left off"}.`);
      // Yarım kalan yorum (kopan bağlantı, kısa mola; harita, sayılar, çekilmiş kartlar, tamam altıgram): söylenenleri
      // yinelemeden kısa bir yorumla sürer.
      if (o.devam && z === "bas" && !o.bitti && !o.uyandi && !(o.dondu > 60))
        notBaslat({ kisa: true, soylenen: o.ozet }).catch(notHata);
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
          sesGeldi(d.length - 160);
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
          sesGeldi(String(x.delta || "").length);
          gonder(d);
          break;
        case "response.created":
          s.yanitta = true;
          s.istekT = 0;
          s.yanitBasi = Date.now();
          s.sonSoz = "";
          gonder({ type: "response.created" });
          if (yon.bekleyen) {
            const a = yon.bekleyen;
            yon.bekleyen = null;
            yon.sonParca = { a, bas: 0 };
            basladi(a);
          } else yon.sonParca = null; // kişiye yanıt: kesilen bölüm varsa sonra kaldığı yerden sürer
          break;
        case "response.done": {
          s.yanitta = false;
          kapi.bitti();
          s.sonYanit = Date.now();
          if (s.simdiki) gecmisEkle("rehber", s.simdiki);
          s.simdiki = "";
          s.yanit++;
          aralikKur();
          const k = x.response && x.response.usage;
          if (k) topla(s.kullanim, k);
          gonder({ type: "response.done", status: x.response && x.response.status });
          break;
        }
        case "input_audio_buffer.speech_started": {
          s.konusuyor = true;
          s.sonKonusma = Date.now();
          const arkadan = kapi.arkadan(s.sonKonusma); // konuşan kişi değil, televizyon ya da odadaki başka biri
          if (!arkadan) yon.kisiSes = s.sonKonusma;
          if (yon.bekleyen && !arkadan) {
            // Kişi, istenen bölüm başlamadan konuştu: önce ona yanıt verilir, bölüm sonra yeniden istenir.
            yon.bekleyen = yon.dene = null;
            s.istekT = 0;
          }
          sozKesildi();
          s.calBitis = Math.min(s.calBitis, Date.now()); // söz kesildi: rehberin kalan sesi atılır
          kapi.kesildi();
          gonder({ type: "speech_started" });
          break;
        }
        case "input_audio_buffer.speech_stopped":
          s.konusuyor = false;
          s.sonKonusma = Date.now();
          break;
        case "response.output_audio_transcript.delta":
          // Rehberin sözleri altyazı olarak.
          if (x.delta) {
            if (s.simdiki.length < 600) s.simdiki += String(x.delta);
            s.sonSoz = (s.sonSoz + String(x.delta)).slice(-80);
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
          } else if (x.name === ARAC.yakin && o.notlu && NOTLU[o.okuma].foto && (yon.yaziliyor || (yon.not && !yon.not.bitti))) {
            cikti = { durum: "not_needed", mesaj: "You already have a sharp photo and the reading is under way. Go on." };
          } else if (x.name === ARAC.derin) {
            const konu = tekSatir(arg.topic, 200);
            const olmaz = !konu ? "Say what they want to know." : NOTLU[o.okuma].foto && !yon.bulgu ? `There's no sharp photo of the ${okunan} yet; ask them to show it first.` : notZamani(o) === "kart" && !o.kartlar.length ? "No card is on the table yet; ask them to turn one over first." : notZamani(o) === "altigram" ? "The hexagram isn't complete yet; go on with the coins first." : yon.n >= +ayar.not_oturum ? "Answer this one yourself from what you know, in four to six concrete sentences." : "";
            if (olmaz) cikti = { durum: "not_available", mesaj: olmaz };
            else {
              gecmisEkle("uyg", `The person asked about: ${konu}.`);
              notBaslat({ konu, kisa: true, soylenen: soylenenYaz() }).catch(notHata);
              cikti = { durum: "looking", mesaj: "You're looking at it now. If you haven't said so yet, say it in one short sentence; then stop. The next part arrives in a few seconds." };
            }
          } else if (x.name === ARAC.dur) {
            yon.duraklat = arg.resume !== true;
            cikti = yon.duraklat ? { durum: "paused", mesaj: "Nothing more comes until you call this with resume: true. Talk with them or simply wait." } : { durum: "resumed", mesaj: "The next part arrives in a moment; don't start it yourself." };
          } else if (x.name === ARAC.yakin) {
            yon.yakinT = Date.now();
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
              if (o.notlu && !yon.okunanKart.has(kart) && yon.n < +ayar.not_oturum) {
                cikti.mesaj = "Say the card's name and in a few words what goes on in its picture, as if you were leaning over it, and stop there. What it says comes to you in a few seconds; don't interpret it yourself.";
                kartGeldi();
              }
            }
          } else if (x.name === ARAC.cizgi) {
            const deger = Number(arg.value);
            if (![6, 7, 8, 9].includes(deger)) cikti = { durum: "invalid", mesaj: "A line is 6, 7, 8 or 9 (heads 3, tails 2)." };
            else if (o.heksagram) cikti = { durum: "not_needed", mesaj: "The hexagram is already complete; just read it." };
            else if (s.cizgi >= 6) cikti = { durum: "full", mesaj: "All six lines are saved. Wait for the app to send the hexagram; don't name it yourself." };
            else {
              s.cizgi++;
              yon.durtN = 0;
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
          kapi.iste(Date.now()); // aracın sonucundan sonra rehber sözünü sürdürür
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
    // Gemini Live her yanıtta bütün konuşma geçmişini yeniden sayar; oturum uzadıkça dakika maliyeti büyür. yenile_sn
    // saniyede bir, rehber sözünü bitirir bitirmez (ya da ortalık sessizken) yeni bir bağlantı kısa özet ve aynı okumayla
    // açılır, ses ve görüntü ona geçer, eski kapanır. Kullanıcı kopma duymaz; rehber selamlamadan devam eder.
    /** Süren ya da yanıt bekleyen söz yok. Model kişinin konuştuğunu ancak söz bitince bildirir; sürdüğünü kapı bilir. */
    const sakin = () => {
      const t = Date.now();
      if (s.yanitta || kapi.konusuyor(t)) return false;
      // Yorum anlatılırken bağlantı yenilenmez; çok uzarsa (4 dk) bölümler arasında yenilenir, notlar yeni bağlantıya gider.
      if ((yon.yaziliyor || siradaki()) && !yon.duraklat && t - s.ustBasla < (ayar.yenile_sn + 240) * 1000) return false;
      if (s.konusuyor && t - s.sonKonusma < 15000) return false;
      if (s.sonKonusma > s.yanitBasi && t - s.sonKonusma < 5000) return false;
      return t - s.sonYanit > 250 && t - s.sonArac > 4000 && !(s.istekT && t - s.istekT < 10000);
    };
    const uyu = (ms) => new Promise((c) => setTimeout(c, ms));
    /** Geçiş ~1 sn sürer. Bu sırada modele gidecekler tutulur, sonra eksiksiz iletilir: kişi tam o anda konuşmaya başlarsa sözü
     *  iki bağlantıya bölünüp yanıtsız kalmaz. Yumuşak başlayan sözü kapı geç tanır, bu yüzden geçişten önceki son ses de yeni
     *  bağlantıya gider. Yeni bağlantı yetişmezse eskisiyle sürülür, biraz sonra yeniden denenir. */
    const yenile = async () => {
      const t0 = Date.now();
      const sonraDene = (sn) => (s.ustBasla = Date.now() - Math.max(0, ayar.yenile_sn - sn) * 1000);
      const oncekiSes = sonSesler.filter(([an]) => t0 - an < 1000).map(([, ileti]) => ileti);
      tutulan = [];
      try {
        const acilan = ustAc();
        const r = (await Promise.race([acilan, uyu(4000)])) || { durum: 0, govde: "4 sn'de açılmadı" };
        const yeni = r.ws;
        if (!yeni || s.bitti) {
          acilan.then((g) => g.ws?.close(1000, "vazgecildi")).catch(() => {});
          sonraDene(60);
          if (!s.bitti) kaydet(env, "yenileme_hata", { oturum: o.id, durum: r.durum, govde: String(r.govde || "").slice(0, 200) });
          return;
        }
        const b = ustBilgi.get(yeni);
        const ozet = ozetYaz();
        yeni.send(JSON.stringify(oturumAyari(o, true, ayar, { zaman: zamanYazisi(), ozet, yenileme: true, notlar: notMetni() })));
        await Promise.race([new Promise((c) => (b.hazir = c)), uyu(2500)]); // bazı modeller session.updated göndermeyebilir
        b.hazir = null;
        // Eski bağlantı bu arada yine söze başladıysa sözü kesilmez.
        if (s.bitti || b.kapandi || s.yanitta) {
          try { yeni.close(1000, "vazgecildi"); } catch {}
          sonraDene(30);
          return;
        }
        const eski = yukari;
        yukari = yeni;
        tutulan.unshift(...oncekiSes);
        s.ustBasla = Date.now();
        s.yenileme++;
        s.kullanim.yenileme = s.yenileme;
        // Eski bağlantı son maliyet olayını gönderebilsin diye biraz sonra kapanır.
        zamanlayicilar.push(setTimeout(() => { try { eski.close(1000, "yenilendi"); } catch {} }, 4000));
        kaydet(env, "yenileme", { oturum: o.id, n: s.yenileme, sn: Math.round((Date.now() - s.basla) / 1000), hazirlik_ms: Date.now() - t0, ozet_kr: ozet.length, maliyet: s.kullanim.maliyet_son ?? null });
      } finally {
        const bekleyen = tutulan;
        tutulan = null;
        bekleyen.forEach(yukariGonder);
      }
    };

    let ilkUst = await ustAc();
    // Yoğunluk geçicidir (OpenRouter'da hesabın eşzamanlı oturum ve dakikadaki yeni bağlantı sınırı, biten okumanın henüz
    // geri verilmeyen bakiye payı, ağ hatası): 2 ve 4 sn sonra yeniden denenir.
    const gecici = (r) => !r.durum || r.durum === 429 || r.durum >= 500 || (r.durum === 402 && /in_flight/.test(r.govde || ""));
    for (const sn of [2, 4]) {
      if (ilkUst.ws || s.bitti || !gecici(ilkUst)) break;
      await uyu(sn * 1000);
      if (!s.bitti) ilkUst = await ustAc();
    }
    if (s.bitti) {
      try { ilkUst.ws && ilkUst.ws.close(1000, "bitti"); } catch {}
      return;
    }
    // Dakikalar rehber bağlanınca işlemeye başlar; bağlanamayan okuma hiç dakika saymaz.
    s.basla = s.sonYazim = Date.now();
    if (!ilkUst.ws) {
      s.hata = `yukari ${ilkUst.durum} ${ilkUst.govde}`;
      await kaydet(env, "yukari_hata", { durum: ilkUst.durum, govde: ilkUst.govde, model: ayar.model });
      // Süren okumanın yeniden bağlanmasında telefon denemeyi sürdürür; yeni okumada kişiye hemen yoğunluk söylenir.
      if (o.devam) return bitir("yukari_" + ilkUst.durum, null);
      return bitir("yogun", "Live readings are very busy right now. Please try again in a few minutes.");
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
    // Telefon kapanır ya da ağ değiştirirse bağlantının öldüğü haber verilmez; yoklayan uygulama susunca okuma kapanır.
    if (ayar.kopuk_sn > 0) zamanlayicilar.push(setInterval(() => { if (s.yoklayan && Date.now() - s.sonIleti > ayar.kopuk_sn * 1000) bitir("kopuk", null); }, 2000));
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
        }, 250)
      );

    // İstemciden gelenler: yalnız tanınan olaylar yukarı gider.
    sunucu.addEventListener("message", (e) => {
      if (typeof e.data !== "string" || e.data.length > 920000) return;
      let x;
      try { x = JSON.parse(e.data); } catch { return; }
      s.sonIleti = Date.now();
      if (!hazir && x.type !== "ping") return;
      switch (x.type) {
        case "ses":
          if (typeof x.d === "string" && x.d.length < 80000) {
            s.sesBayt += x.d.length * 0.75;
            const t = Date.now();
            const iletilen = kapi.parca(x.d, t);
            if (o.notlu) {
              // Kulaklıksız uygulama rehber konuşurken ses göndermez: ses yeniden gelmeye başladıysa rehberin sesi bitti ya da kesildi.
              if (t - yon.sesT > 700 && s.calBitis > t) s.calBitis = t;
              yon.sesT = t;
              const g = kapi.duzey();
              if (g <= Math.max(0.018, yon.taban * 3)) yon.taban = yon.taban * 0.97 + g * 0.03;
              else if (!kapi.arkadan(t)) yon.kisiSes = t; // arkada sürekli ses varken yalnız kişinin belirgin sözü sayılır
            }
            for (const ses of iletilen) {
              const ileti = { type: "input_audio_buffer.append", audio: ses };
              sonSesler = [...sonSesler, [t, ileti]].slice(-8);
              yukariGonder(ileti);
            }
          }
          break;
        case "kare":
          if (typeof x.d === "string" && x.d.length < 300000) {
            // Net fotoğraf okunduktan sonra ve uygulamanın çektiği kartlarda, attığı paralarda küçük kareler seyrek gider
            // (yorum onlardan yazılmaz; kareler boşuna maliyet).
            const t = Date.now();
            const seyrek = yon.bulgu ? !yon.yakinT : o.notlu && (o.okuma === "tarot" || o.okuma === "iching") && notZamani(o) === "bas";
            if (seyrek && t - yon.kareT < 6000) break;
            // Uygulama ses duydukça saniyede bir kare yollar; duyulan arka plansa olağan sıklığın fazlası atılır.
            if (kapi.arkadan(t) && t - yon.kareT < ayar.kare_ms - 500) break;
            yon.kareT = t;
            s.kare++;
            yukariGonder({ type: "input_video_buffer.append", video: x.d });
          }
          break;
        case "yakin":
          if (typeof x.d === "string" && x.d.length < 900000) {
            s.yakin++;
            gecmisEkle("uyg", "The person sent a sharp close-up photo.");
            yukariGonder({ type: "conversation.item.create", item: { type: "message", role: "user", content: [{ type: "input_image", image_url: "data:image/jpeg;base64," + x.d }] } });
            if (o.notlu && NOTLU[o.okuma].foto && yon.n < +ayar.not_oturum) {
              const ikinci = yon.anlatilan.length > 0; // ikinci el, fincan tabağı ya da okuma sürerken yeni fotoğraf
              yon.foto = yon.fotoAcik = true;
              yon.yakinT = 0;
              // x.devam: kopan bağlantıdan sonra uygulama aynı fotoğrafı yeniden gönderir (yorum kaldığı yerden sürer).
              if (!x.devam)
                yanitIste(`The sharp photo of their ${okunan} has just arrived. Say in one or two short natural sentences that you've got it, that they can ${o.okuma === "el" ? "lower their hand" : "put the cup down"}, and that you want to take a good look at it for a moment. Nothing else: don't describe or interpret anything yet.`);
              notBaslat({ foto: x.d, kisa: !!x.devam || ikinci, onceki: ikinci ? yon.bulgu : "", soylenen: x.devam ? o.ozet : ikinci ? soylenenYaz() : "" }).catch(notHata);
            } else
              yanitIste(
                !o.notlu || o.okuma !== "tarot"
                  ? T.yakin
                  : o.cekilen.length
                    ? OKUMALAR.harita.yakin
                    : "This is a sharp close-up photo of a tarot card. Identify it carefully from its title, number and imagery. If it's clear and not saved yet, call save_card with it, say its name and in a few words what goes on in its picture, and stop there. If you still can't tell, say so and ask them to tell you the card's name.",
              );
          }
          break;
        case "heksagram": {
          // Uygulama altı çizgiden altıgramı kurdu (rehber altıgramı kendisi adlandırmaz).
          const metin = tekSatir(x.metin, 200);
          if (o.okuma !== "iching" || !/^Hexagram \d{1,2} /.test(metin)) break;
          o.heksagram = metin;
          s.cizgi = 6;
          gecmisEkle("uyg", `The app built the hexagram: ${metin}.`);
          if (o.notlu && yon.n < +ayar.not_oturum) {
            yanitIste(`All six lines are in. The app built the hexagram: ${metin}. Say its name in their language in one short sentence, with the look of someone who has just opened a very old book at the right page. Nothing else: don't explain or interpret anything yet.`);
            notBaslat().catch(notHata);
          } else yanitIste(`All six lines are in. The app built the hexagram: ${metin}. Read it now: its name and the image of its two trigrams, the heart of its judgment in plain words, how it speaks to their question, then any changing lines and the second hexagram as the direction things are moving. Never name a different hexagram.`);
          break;
        }
        case "cizgi_sil": {
          // Kullanıcı yanlış kaydedilen son çizgiyi sildi.
          const n = Math.max(0, Math.min(6, parseInt(x.n, 10) || 0));
          s.cizgi = n;
          o.cizgiler = o.cizgiler.slice(0, n);
          o.heksagram = "";
          yon.durtN = 0;
          // Altıgram bozuldu: yazılan ya da anlatılan yorumu da bırakılır, yenisi altıncı çizgiyle yazılır.
          notDurdur();
          yon.not = yon.kalan = yon.kesilen = yon.bekleyen = null;
          yon.yaziliyor = false;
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
          if (o.okuma === "kahve") yon.fotoAcik = true;
          yanitIste(zamanDoldu(etiket));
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
        case "kesildi":
          // Kullanıcı rehberin sözünü ekrandan kesti: konuşacaksa biraz beklenir, kesilen bölüm yinelenmez.
          s.calBitis = Math.min(s.calBitis, Date.now());
          kapi.kesildi();
          yon.sonParca = yon.kesilen = null;
          yon.bosluk = 4000;
          break;
        case "ping":
          s.yoklayan = true;
          gonder({ type: "mantia.nabiz" });
          break;
        case "bitir":
          bitir("istemci_bitirdi");
          break;
      }
    });
  }
}

/** Sözü yarıda kesilen bölümün anlatılmamış kalanı: duyulan orana göre içinde kalınan cümlenin başından. */
function kalanMetin(metin, oran) {
  if (oran > 0.92) return "";
  const c = String(metin).match(/[^.!?…。！？]+[.!?…。！？]*["”»']*\s*/g) || [metin];
  let once = 0;
  for (let i = 0; i < c.length; i++) {
    once += c[i].length;
    if (once / metin.length > oran) return c.slice(i).join("").trim();
  }
  return "";
}

// ---------- Mikrofon kapısı: arkada televizyon ya da konuşma varken rehber susmasın ----------
// Gemini Live sözün bittiğine kendi karar verir ve birini konuşurken duydukça susar (OpenRouter'da eşik ayarı yok). Arkadaki
// konuşma hiç bitmeyince, kısık bile olsa (0,005 rms), selam vermiyor, bölümü iki sözcükte bırakıyor, soruyu yanıtlamıyor;
// düz uğultu bunu yapmıyor (22 Ara 2026, deneme/gurultu.mjs). Kapı yalnız arkada konuşma gibi inip çıkan ses varken araya girer:
// 1. Rehberden söz beklenirken (sunucu istedi ya da araç sonucu verildi) ses başlayana dek mikrofon bekletilir. Söz gelmezse
//    biriken ses topluca iletilir: kişinin dediği kaybolmaz.
// 2. Kişinin arka plandan belirgin yüksek sözü bitince, rehber başlayana dek modele sessizlik gider.
// 3. Rehber konuşurken (kulaklıkta mikrofon açıktır) ve bölümler arasındaki kısa sessizlikte arkadaki konuşma gitmez, kişininki gider.
// Arka planın ölçütü Atölyem'le aynı (atolyem/sunucu/worker.js): televizyonun sesi sözcük aralarında dibe indiği için
// ortancaya değil yüksek yerlerine bakılır. Mantia'nın ekleri sursun ve arkadan.
const SESSIZ_PARCA = btoa("\0".repeat(3200)); // 100 ms, 16 kHz
/** 16 bit PCM parçasının düzeyi (rms, 0-1); dört örnekten biri yeter. */
function pcmDuzeyi(b64) {
  let b = "", t = 0, n = 0;
  try { b = atob(b64); } catch {}
  for (let i = 0; i + 1 < b.length; i += 8, n++) {
    const v = ((b.charCodeAt(i) | (b.charCodeAt(i + 1) << 8)) << 16) >> 16;
    t += v * v;
  }
  return n ? Math.sqrt(t / n) / 32768 : 0;
}
const ortanca = (dizi) => [...dizi].sort((a, b) => a - b)[dizi.length >> 1];
/** tutMs: rehberden söz beklerken en uzun bekletme (0 kapalı). kat: kişinin sözü, arka planın son 20 saniyedeki en yüksek
 *  yerinin en az kaç katı olmalı (0 kapalı). */
function mikrofonKapisi(tutMs, kat) {
  const zemin = []; // arka planın düzeyleri: son 20 sn, kişinin belirgin sözü sayılmaz
  let duzey = 0; // son parçanın düzeyi
  let ust = 0, tepe = Infinity, esik = Infinity; // onda dokuzunun altında kaldığı düzey, en yükseği, sözün eşiği
  let sesli = true; // arkada konuşma gibi inip çıkan ses var mı; ilk 0,8 saniyede bilinmez, var sayılır
  let son = []; // son 0,8 saniyenin düzeyleri
  let aday = []; // eşiği aşan ama henüz söz sayılmayan parçalar: [an, düzey]
  let soz = null, sonSoz = 0; // kişinin süren (sessizlik giderken biten) sözü
  let sozT = 0; // kişinin yanıtlanmamış sözü en son bu anda sürüyordu
  let bekleT = 0; // rehberden söz isteniyor
  let susT = 0; // kişinin sözü bitti, modele sessizlik gidiyor
  let rehberSon = 0; // rehberin iletilen sesi telefonda bu ana dek çalar
  let suruyor = false; // rehberin yanıtı bitmedi: sesi çalınıp bitse de model kendini hâlâ konuşuyor sayar
  let birikim = []; // iletilmeyen son parçalar
  const arkaPlan = (d) => {
    zemin.push(...d);
    zemin.splice(0, zemin.length - 200);
    const n = zemin.length;
    if (n < 6) return;
    const sirali = [...zemin].sort((a, b) => a - b);
    ust = sirali[Math.floor(n * 0.9)];
    tepe = sirali[n - 1];
    // Düz uğultu (klima, vantilatör) rehberi susturmaz; onun düzeyi inip çıkmaz. Az dinlenmişse küçük oynama da konuşma sayılır.
    sesli = ust >= 0.002 && (n < 8 || ust > sirali[n >> 1] * (n < 30 ? 1.1 : 1.25));
    esik = kat > 0 ? Math.max(0.015, ust * 1.2) : Infinity;
  };
  // Televizyon yüksekse söz erken bitmiş sayılır; arka plan kısıksa cümlenin alçalan sonu da sözdendir.
  const sozSiniri = () => soz.sinir || Math.max(soz.esik, Math.min(soz.tepe * 0.45, soz.arka * 1.5));
  /** Kişinin sözünü izler; az önce bittiyse true. Televizyonun yükselen sesi söz sayılmasın diye söz, arka plandan
   *  belirgin bir sıçrayışla başlar ve bitince düzey eski yerine döner (ya da söz zaten çok daha yüksektir). */
  const sozBitti = (d, t) => {
    son = [...son, d].slice(-8);
    if (!soz) {
      if (d > esik) aday.push([t, d]);
      else arkaPlan([d]);
      while (aday.length && t - aday[0][0] >= 1200) arkaPlan([aday.shift()[1]]); // söze dönüşmedi: arka planın tepesi
      const enYuksek = Math.max(0, ...aday.map((a) => a[1]));
      if (d <= esik || aday.length < 3 || enYuksek < tepe * kat) return false;
      soz = { bas: aday[0][0], son: t, esik, ust, arka: tepe, tanik: zemin.length, tepe: enYuksek, d: aday.map((a) => a[1]) };
      aday = [];
      sonSoz = sozT = t;
      return false;
    }
    soz.d.push(d);
    soz.tepe = Math.max(soz.tepe, d);
    if (d > sozSiniri()) soz.son = sonSoz = t;
    // Arka plan daha tanınmadan başlayan söz: 1,2 saniyedir kendi en yüksek yerlerinin yarısını bulmuyorsa bitmiştir. Tanınan
    // arka planın iki katını aşıyorsa sürüyordur: cümlenin sonu alçalabilir.
    const yarisi = [...soz.d].sort((a, b) => b - a).slice(0, 3).reduce((a, b) => a + b, 0) / 6;
    const yakin = Math.max(...soz.d.slice(-12));
    if (soz.d.length > 12 && yakin < yarisi && (soz.tanik < 30 || yakin < soz.arka * 2)) {
      soz.sinir = yarisi;
      return true;
    }
    if (t - soz.son >= 800 && (soz.tepe >= soz.arka * 2.2 || ortanca(son) <= Math.max(0.008, soz.ust * 1.2))) return true;
    if (t - soz.son >= 800 || t - soz.bas > 20000) {
      arkaPlan(soz.d);
      soz = null;
    }
    return false;
  };
  const yeniden = () => {
    soz = null;
    aday = [];
    bekleT = susT = sozT = 0;
  };
  return {
    /** Rehberden söz bekleniyor. */
    iste(t) {
      yeniden();
      if (tutMs > 0) bekleT = t;
    },
    /** Rehberin ms uzunluğunda sesi geldi. Söz yeni başlıyorsa bekletilen ses atılır. */
    calar(ms, t) {
      if (bekleT || susT || t >= rehberSon) {
        yeniden();
        birikim = [];
      }
      rehberSon = Math.max(rehberSon, t + 300) + ms; // telefon çalmaya biraz geç başlar; önceki sözü sürüyorsa ardına eklenir
      suruyor = true;
    },
    /** Rehber şu ana dek anlatmayı sürdürecek (sırada bölüm var): aradaki sessizlik de onun sözünden sayılır. */
    sursun(an) {
      if (tutMs > 0) rehberSon = Math.max(rehberSon, an);
    },
    /** Rehberin yanıtı bitti (sesi telefonda sürüyor olabilir). */
    bitti() {
      suruyor = false;
    },
    /** Kişi rehberin sözünü kesti: kulaklıkta uygulama sesi durdurur. */
    kesildi() {
      rehberSon = 0;
      suruyor = false;
    },
    /** Kişi konuşuyor ya da az önce sustu, yanıt bekliyor. */
    konusuyor: (t) => t - sozT < 5000 || (aday.length > 1 && t - aday.at(-1)[0] < 1200),
    /** Duyulan ses arka plandan (konuşma ya da yüksek uğultu): kişi son 2,5 saniyede belirgin bir söz söylemedi. */
    arkadan: (t) => kat > 0 && zemin.length >= 8 && (sesli || ust >= 0.018) && t - sonSoz > 2500,
    /** Son parçanın düzeyi (0-1). */
    duzey: () => duzey,
    /** Telefondan gelen 100 ms'lik parça; modele iletilecek parçaları verir. */
    parca(ses, t) {
      const d = (duzey = pcmDuzeyi(ses));
      if (soz || susT) sozT = t;
      if (susT) {
        const y = d > sozSiniri();
        if (y) aday.push([t, d]);
        else arkaPlan([d]);
        if (y && aday.length > 1 && t - aday.at(-2)[0] < 1200) {
          // Kısa bir ara vermiş, sürdürüyor: aynı söz. Yutulan başı da iletilir.
          susT = 0;
          soz.son = sonSoz = t;
          soz.d.push(...aday.map((a) => a[1]));
          aday = [];
        } else if (t - susT > 5000) yeniden(); // yanıt gelmedi
        else {
          birikim = [...birikim, ses].slice(-3);
          return [SESSIZ_PARCA];
        }
      } else if (sozBitti(d, t)) {
        if (sesli) {
          // Söz, rehberden yanıt beklenirken söylendiyse bekletilmişti: önce o gider.
          const cikan = [...birikim, SESSIZ_PARCA];
          birikim = [];
          bekleT = 0;
          susT = t;
          return cikan;
        }
        soz = null;
      } else if (sesli && bekleT && t - bekleT < tutMs) {
        birikim.push(ses);
        return [];
      } else if (sesli && tutMs > 0 && !soz && t < rehberSon + (suruyor ? 2500 : 0)) {
        birikim = [...birikim, ses].slice(-12);
        return [];
      }
      const cikan = [...birikim, ses];
      birikim = [];
      bekleT = 0;
      return cikan;
    },
  };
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
    baglam: kes(istek.baglam, BAGLAM_BOYU),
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
// maliyetini ve yenilemenin etkisini ölçmek; sorular boşsa kişi hiç konuşmaz ve rehberin anlattığı yorum baştan sona dinlenir
// (dokum: sözleri ve bölümler, saniyesiyle). Cron çağrısı en çok 15 dk sürebildiği için deneme en çok 13 dk.
// {is:"uzun_test", tur, dil, rehber, niyet, baglam, dk, kareler:[adres], sorular:[adres], yakin_url, not:0|1, model, yenile_sn, soru_ms (rehber sustuktan kaç ms sonra sorulur)}
async function uzunTest(env, istek) {
  const m = merkez(env);
  const ayar = await m.ayarlar();
  const dk = Math.min(13, Math.max(0.5, Number(istek.dk) || 10));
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
  // Yakın çekim isteğine giden fotoğraf (el falında avuç); verilmezse kareler kullanılır.
  const yakinHam = izinli(istek.yakin_url) ? await al(istek.yakin_url) : null;
  const yakinKare = yakinHam ? b64(yakinHam) : null;
  const sonuc = {
    dk, aralik_sn: aralikMs / 1000, yenile_sn: istek.yenile_sn ?? ayar.yenile_sn, model: istek.model || ayar.model, okuma: okumaKodu(istek.tur), rehber: rehberKodu(istek.rehber),
    kareSayisi: kareler.length, soruSayisi: sorular.length, kare: 0, soru: 0, yakin: 0, yanit: 0, sesSn: 0, ilkSesMs: [], araclar: {}, olaylar: {}, hatalar: [], durdu: null, dokum: [],
  };
  if ((istek.kareler?.length && !kareler.length) || (istek.sorular?.length && !sorular.length) || (istek.yakin_url && !yakinKare)) return { ...sonuc, ok: false, neden: "girdi yok" };
  const once = await m.anahtarDurumu();
  const id = env.OTURUM.newUniqueId();
  const u = new URL(ALAN + "/api/canli");
  u.searchParams.set("cihaz", "oztest-" + rastgele(18).replace(/[^a-zA-Z0-9]/g, "x"));
  u.searchParams.set("tur", sonuc.okuma);
  u.searchParams.set("rehber", sonuc.rehber);
  u.searchParams.set("dil", dilKodu(istek.dil));
  if (istek.niyet) u.searchParams.set("niyet", tekSatir(istek.niyet, 240));
  if (istek.baglam) u.searchParams.set("baglam", kes(istek.baglam, BAGLAM_BOYU));
  if (istek.cekilen) u.searchParams.set("cekilen", String(istek.cekilen));
  u.searchParams.set("platform", "oztest");
  u.searchParams.set("_ip", "oztest");
  u.searchParams.set("_id", id.toString());
  if (istek.yenile_sn != null) u.searchParams.set("_yenile", String(istek.yenile_sn));
  if (istek.model) u.searchParams.set("_model", String(istek.model));
  if (istek.not != null) u.searchParams.set("_not", +istek.not ? "1" : "0");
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
  const dokumYaz = (t, x) => sonuc.dokum.length < 150 && sonuc.dokum.push({ sn: sonuc.basla ? +((t - sonuc.basla) / 1000).toFixed(1) : 0, ...x });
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
    } else if (x.type === "response.created") {
      dokumYaz(t, { soz: "" });
    } else if (x.type === "mantia.altyazi") {
      const son = sonuc.dokum.findLast((y) => "soz" in y);
      if (son && son.soz.length < 2000) son.soz += x.d;
    } else if (x.type === "mantia.yorum") {
      const { type, ...olay } = x;
      dokumYaz(t, { yorum: olay });
    } else if (x.type === "response.done") {
      sonuc.yanit++;
      sonYanitBitti = t;
      const son = sonuc.dokum.findLast((y) => "soz" in y);
      if (son) son.bitis = +((Math.max(t, calmaBitis) - (sonuc.basla || t)) / 1000).toFixed(1); // sesinin telefonda bittiği an
    } else if (x.type === "mantia.arac") {
      sonuc.araclar[x.ad] = (sonuc.araclar[x.ad] || 0) + 1;
      if (x.ad !== "yakin") dokumYaz(t, { arac: x.ad, metin: x.metin, anlam: x.anlam });
      // Uygulama gibi: yakın çekim isteğine 3 sn geri sayımdan sonra net bir kare gider.
      else if (yakinKare || kareler.length) setTimeout(() => { sonuc.yakin++; dokumYaz(Date.now(), { yakin: true }); gonder({ type: "yakin", d: yakinKare || kareler[kareNo % kareler.length] }); }, 3000);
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
      if (sonuc.durdu || !kareler.length) return;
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
      if (!soru && sorular.length && t >= sonrakiSoru && t - sonYanitBitti > (Number(istek.soru_ms) || 2000)) {
        soru = { veri: sorular[soruNo++ % sorular.length], i: 0 };
        sonuc.soru++;
      }
      if (soru) {
        gonder({ type: "ses", d: b64(soru.veri.subarray(soru.i, soru.i + 3200)) });
        soru.i += 3200;
        if (soru.i >= soru.veri.length) {
          soru = null;
          soruT = Date.now();
          dokumYaz(soruT, { soru: "bitti" });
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
const CEVIRI_TALIMAT = (dil, kod) =>
  `You localize the user interface of Mantia, an astrology and live reading app (coffee cup, tea leaves, tarot, I Ching, birth charts), from English into ${dil}. ` +
  'Input: {"metinler":[{"k":"<English source>","n":"<optional note>"}]}. Output: {"<English source exactly as given>": <translation>} for every item. ' +
  "Keep UI strings about as short as the source and keep sentence case. If a placeholder {0} is a count of things, the translation is an object with the CLDR plural categories that language needs " +
  '(English {"one":"{0} card","other":"{0} cards"}; Russian one/few/many/other; Japanese only {"other":...}); otherwise a plain string. ' +
  'A source without a placeholder is always a plain string with no placeholders, even if it starts with a number (for example "1 reading" is a plain string). ' +
  "Glossary: Mantia, Plus, Pro, Mantia Plus and Mantia Pro stay as they are; Placidus stays as it is; the guide names Selene, Orion and Nova stay. Use the established astrology terms of the target language for signs, planets, houses, aspects (conjunction, trine, square...), Ascendant, Midheaven, retrograde, transit, nakshatra, dasha, BaZi, Day Master, Nine Star Ki and Life Path; tarot card names as published in that language; I Ching hexagram names in their usual translation. " +
  `Register: the warm, calm voice of a popular consumer app in that language. Address the user as ${HITAP[kod] || "a friend"}, the same way in every string; only where two people are meant ("you both", "your charts") use the plural. The user's journal, a tab in the app, is always "${DEFTER[kod] || "Journal"}". ` +
  (dil === "Turkish" ? "A reading is 'okuma', the guide is 'rehber', the journal is 'defter', the coffee cup is 'kahve fincanı'; Palm reading is 'El falı'. " : "") +
  "Readings are for reflection and entertainment; never sound fearful or certain. " +
  `Every translation is in ${dil}, in its own script, never in another language. ` +
  "Return ONLY one JSON object. Never add, drop or merge information. Keep numbers, placeholders like {0} and line breaks exactly.";
const CEVIRI_PARCA = 120;
const CEVIRI_GRUP = 40;
const ceviriDilleri = (x) => (Array.isArray(x) && x.length ? x : Object.keys(DILLER)).filter((d) => d !== "en" && DILLER[d]);
/** Çeviri modeli arada başka alfabeden harf katıyor ("Gl знания") ya da başka dilde yazıyor (Endonezce yerine Türkçe).
 * Latin her dilde serbest (Mantia, WhatsApp), kaynakta geçen harf de; Türkçeye özgü harfler yalnız tr ve az'da.
 * Uygulamanın sözlük denemesi (test/dil.test.ts) aynı kuralı kullanır. */
const YAZI = {
  el: "Greek", bg: "Cyrillic", mk: "Cyrillic", uk: "Cyrillic", ru: "Cyrillic", kk: "Cyrillic", hy: "Armenian", ka: "Georgian",
  he: "Hebrew", hi: "Devanagari", th: "Thai", ja: "Han Hiragana Katakana", ko: "Hangul Han", "zh-Hant": "Han Bopomofo",
};
function ceviriYazisi(dil, k, x) {
  const yazi = YAZI[dil] || "";
  const izin = new RegExp(`[${["Latin", "Common", "Inherited", ...yazi.split(" ").filter(Boolean)].map((y) => `\\p{Script=${y}}`).join("")}]`, "u");
  if ([...x.matchAll(/\p{L}/gu)].some(([h]) => !izin.test(h) && !k.includes(h))) return false;
  if (dil !== "tr" && dil !== "az" && /[ığşİĞŞ]/.test(x) && !/[ığşİĞŞ]/.test(k)) return false;
  if (!/^(Greek|Cyrillic|Armenian|Georgian)$/.test(yazi)) return true;
  const harf = `(?=\\p{L})\\p{Script=${yazi}}`;
  return !new RegExp(`\\p{Script=Latin}${harf}|${harf}\\p{Script=Latin}`, "u").test(x);
}
/** Çeviri yer tutucuları kaynakla uyuşmalı: düz metinde hepsi bulunur, hiçbir biçimde fazlası olmaz; çoğul nesne yalnız
 * kaynakta {0} varsa. Uyuşmayan çeviri eksik sayılır ve sonraki turda yeniden çevrilir ("1 reading" → "{0} Lesung" olmasın). */
function ceviriGecerli(k, v, dil) {
  const yt = new Set(String(k).match(/\{\d+\}/g) || []);
  const fazlaYok = (x) => (x.match(/\{\d+\}/g) || []).every((y) => yt.has(y)) && ceviriYazisi(dil, String(k), x);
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
    { role: "system", content: CEVIRI_TALIMAT(DILLER[dil] || dil, dil) },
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
    const eksik = (kaynak.metinler || []).filter((m) => !(m.k in var_) || !ceviriGecerli(m.k, var_[m.k], dil));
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
    const sozluk = Object.fromEntries(Object.entries(await ceviriSozluk(dil)).filter(([k, v]) => ceviriGecerli(k, v, dil)));
    for (const p of [...parca.keys()].sort((a, b) => a - b))
      for (const [k, v] of Object.entries(parca.get(p) || {}))
        if (kume.has(k) && ceviriGecerli(k, v, dil)) sozluk[k] = v;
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
${alan("model", "Model")}${alan("kare_ms", "Kare aralığı (ms)")}${alan("kare_esik", "Durgun görüntüde kare atlama eşiği (0 kapalı)")}${alan("kare_max_ms", "Durgun görüntüde en uzun kare aralığı (ms)")}${alan("ucretsiz_sn", "Ücretsiz süre (sn)")}${alan("ucretsiz_donem", "Ücretsiz süre dönemi (toplam / ay / gun)")}${alan("gunluk_tavan_sn", "Ücretsiz denemeler: günlük toplam tavan (sn)")}${alan("ip_gunluk_sn", "Ücretsiz denemeler: ağ başına günlük tavan (sn)")}${alan("odemeli_tavan_sn", "Güvenlik tavanı: günün bütün canlı süresi, ödemeli dahil (sn)")}${alan("oturum_max_sn", "Tek oturum (sn)")}${alan("yenile_sn", "Model bağlantısını arka planda yenile (sn, 0 kapalı)")}${alan("kopuk_sn", "Yoklayan telefon susunca okumayı kapat (sn, 0 kapalı)")}${alan("ses", "Ses (boş: rehberin sesi, '-' sıfırla)")}
<h3>Abonelik ve mağaza</h3>
${alan("yasal_acik", "Yasal sayfalar (0 yayında değil, 1 yayında)")}${alan("satis_acik", "Abonelik ekranı (0 kapalı, 1 açık)")}${alan("plus_dk", "Mantia Plus: aylık dakika")}${alan("pro_dk", "Mantia Pro: aylık dakika")}${alan("urun_plan", "Mağaza ürünü = plan")}${alan("paket_urun", "Dakika paketi: ürün = saniye")}${alan("paket_gun", "Dakika paketi geçerliliği (gün, 0 süresiz; Apple 3.1.1)")}${alan("rc_ios", "RevenueCat iOS genel anahtarı")}${alan("rc_android", "RevenueCat Android genel anahtarı")}${alan("magaza_ios", "Tanıtım bağlantısı App Store'a gitsin (0/1)")}${alan("magaza_android", "Tanıtım bağlantısı Google Play'e gitsin (0/1)")}${alan("apple_pt", "App Store kampanya sağlayıcı kodu (pt)")}${alan("abone_katki_usd", "Abonenin net katkısı (USD, başa baş ölçütü)")}${alan("inceleme_kod", "Play inceleme kodunun SHA-256 özeti ('-' kapalı)")}${alan("inceleme_dk", "İnceleme: cihaz başına günlük dakika")}${alan("inceleme_toplam_dk", "İnceleme: bütün cihazlara günlük toplam dakika")}${alan("inceleme_bolge", "İnceleme cihazında açılan yerler (ucretli / hepsi / yok)")}
<h3>Davet</h3>
${alan("davet_sn", "Davet ödülü (sn, ikisine; 0 kapalı)")}${alan("davet_max", "Kişi başı en çok ödüllü davet")}${alan("davet_esik_sn", "Davetlinin ödülden önce okuyacağı süre (sn)")}${alan("davet_gun", "Davet kodu ilk okumadan sonra kaç gün girilebilir")}
<h3>Yazılı yorumlar</h3>
${alan("metin_model", "Yorum modeli")}${alan("gunluk_acik", "Herkese açık günlük burç (0/1)")}${alan("gunluk_toplam_gunluk", "Günlük burç üretimi: günlük istek tavanı")}${alan("yorum_acik", "Kişisel günlük yorum ve uyum, abonelere (0/1)")}${alan("yorum_cihaz_gunluk", "Kişisel yorum: cihaz başı günlük istek")}${alan("yorum_toplam_gunluk", "Kişisel yorum: tüm cihazlarda günlük istek")}
<h3>Rehberin anlattığı yorum (harita, numeroloji, el falı)</h3>
${alan("not_acik", "Yorumu ayrı model yazar (0: rehber kendi yorumlar)")}${alan("not_model", "Yazan model")}${alan("not_efor", "Yazan model: ilk sözde düşünme (minimal, low, medium, high)")}${alan("not_devam_efor", "Yazan model: sonraki bölümlerde düşünme (- : hepsi tek istekte)")}${alan("not_el_model", "Avuç ve fincan fotoğrafına bakan model")}${alan("not_el_efor", "Avuç ve fincan fotoğrafı: düşünme")}${alan("not_bekle_sn", "İlk söz için en çok bekleme (sn)")}${alan("not_oturum", "Okuma başına yorum isteği")}${alan("not_gunluk", "Tüm okumalarda günlük yorum isteği")}
<h3>Harita ekranındaki yazılı portre</h3>
${alan("portre_acik", "Açık (0/1)")}${alan("portre_model", "Model")}${alan("portre_efor", "Düşünme (minimal, low, medium, high)")}${alan("portre_cihaz_gunluk", "Cihaz başı günlük portre")}${alan("portre_ag_gunluk", "Ağ başı günlük portre (ücretsiz cihazlar)")}${alan("portre_toplam_gunluk", "Tüm cihazlarda günlük portre")}
<h3>Bölgeler ve anahtar</h3>
${alan("kapali_ulke", "Uygulamanın kapalı olduğu ülkeler (ISO kodları, virgülle)")}${alan("ucretli_kapali", "Ücretli bölümün kapalı olduğu yerler (ÜLKE-EYALET[:Şehir])")}${alan("el_kapali", "El falının kapalı olduğu yerler (ÜLKE-EYALET[:Şehir])")}${alan("anahtar_limit_usd", "OpenRouter bağlanırken anahtara yazılan sınır (USD)")}${alan("butce_pay_usd", "Anahtarda bundan az kalınca ücretsiz denemeler durur (USD, 0 kapalı)")}${alan("panel_ip", "Vardan paneli: kullanım özetini okuyan IPv4 (virgülle, '-' kapalı)")}${alan("acilis_ag", "Günlük açılış sayacı: ağ başına günde en çok (0 kapalı)")}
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
  // Canlı modelin bağlantıları ve rehberin anlattığı yorumu yazan model.
  const MALIYET = "COALESCE(json_extract(o.kullanim, '$.maliyet_son'), 0) + COALESCE(json_extract(o.kullanim, '$.not_maliyet'), 0)";
  const [baslayan, okuma, odeme, harcama, aktif, metin] = await Promise.all([
    q(`SELECT ${G("ilk")} AS g, COUNT(*) AS n FROM cihaz WHERE ilk >= ? GROUP BY g`, basMs),
    q(
      `SELECT ${G("o.basla")} AS g, COUNT(*) AS oturum, COUNT(DISTINCT o.cihaz) AS cihaz, COALESCE(SUM(o.sure_sn), 0) AS sn,
        COALESCE(SUM(${MALIYET}), 0) AS usd,
        COALESCE(SUM(CASE WHEN json_extract(o.kullanim, '$.maliyet_son') IS NOT NULL THEN o.sure_sn END), 0) AS sn_olculen,
        COALESCE(SUM(CASE WHEN COALESCE(c.plan, 'ucretsiz') = 'ucretsiz' THEN ${MALIYET} END), 0) AS usd_ucretsiz,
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
    // Yazılı yorumların (günlük burç, kişisel yorum, uyum, harita portresi) maliyeti kayıtlardan.
    q(`SELECT ${G("zaman")} AS g, COALESCE(SUM(json_extract(veri, '$.maliyet')), 0) AS usd, SUM(tur = 'yorum') AS yorum FROM kayit WHERE tur IN ('gunluk', 'yorum', 'portre') AND zaman >= ? GROUP BY g`, basMs),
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
