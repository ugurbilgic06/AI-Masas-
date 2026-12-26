// Sofrato sunucusu: canlı el işi şefi için aktarıcı.
// Telefon (web ya da mağaza uygulaması) -> bu Worker -> OpenRouter Realtime (Gemini Live).
// OpenRouter anahtarı yalnız burada durur; uygulamaya hiç gitmez.
import { DurableObject } from "cloudflare:workers";

const SURUM = "0.16.8";
const ALAN = "https://sofrato.vardan.systems";
const KAYNAK = "https://raw.githubusercontent.com/ugurbilgic06/AI-Masas-/refs/heads/claude/project-thread-mihzwy/sofrato";
const OR = "https://openrouter.ai/api";

// Yönetim sayfasından değiştirilebilen ayarlar.
const VARSAYILAN = {
  model: "google/gemini-live-1",
  kare_ms: 4000, // canlı pişirmede kaç ms'de bir kare gider (konuşurken 1000); 20 Ara ölçümü: 2000'e göre %19 ucuz, gecikme farkı yok
  kare_esik: 3, // 1.1: görüntü durgunsa kare atlanır (32×18 gri resimde ortalama fark eşiği, 0-255); 0 her kare gider
  kare_max_ms: 8000, // görüntü durgunken bile en geç bu kadar ms'de bir kare gider (konuşurken en geç 3 sn); kaynayan tencere yavaş değişir
  ucretsiz_sn: 600, // cihaz başına ücretsiz canlı süre
  ucretsiz_donem: "toplam", // ücretsiz süre: "toplam" (bir kez), "ay" (her ay yenilenir) ya da "gun"
  gunluk_tavan_sn: 18000, // bütün ücretsiz denemeler için günlük canlı süre tavanı (300 dk)
  odemeli_tavan_sn: 180000, // abone ve ek dakikası olanlar için güvenlik tavanı: günün toplam canlı süresi (3000 dk)
  ip_gunluk_sn: 2400, // aynı ağdan günlük ücretsiz süre tavanı; abone ve ek dakikası olan buna takılmaz
  // Mağaza incelemesi: bu ana kadar (ISO tarih; boş ya da geçmişse kapalı) ücretsiz haklar yükselir ki incelemeci şefi
  // satın almadan sonuna kadar deneyebilsin; ekip aynı ağdan birkaç cihazla dener. İnceleme notu 60 dakika sözü verir.
  // Uygulama bir mağazada yayına girince (magaza_ios, magaza_android) oradan gelenler için kendiliğinden biter.
  inceleme_bitis: "",
  inceleme_sn: 3600, // inceleme sürerken cihaz başına ücretsiz süre
  inceleme_ip_sn: 14400, // inceleme sürerken aynı ağdan günlük ücretsiz süre (günlük toplam tavan yine geçerli)
  inceleme_desen: 10, // inceleme sürerken cihazın okutabileceği tarif (toplam)
  inceleme_desen_ag: 40, // inceleme sürerken aynı ağdan günlük okuma denemesi
  oturum_max_sn: 1800, // tek oturum en çok; uygulama sessizce yeniden bağlanır (model bağlantısını yenile_sn tazeler)
  yenile_sn: 300, // model bağlantısı bu kadar saniyede bir, sessiz bir anda kısa özetle arka planda yenilenir; 0 kapalı.
  kopuk_sn: 30, // telefon bağlantıyı yoklarken (ping) bu kadar saniye susarsa pişirme kapanır, süresi işlemez (hiç yoklamadıysa 4 katı); 0 kapalı
  ses_tut_ms: 4000, // arka plan sesliyken şeften söz beklenince mikrofon en çok bu kadar bekletilir (mikrofonKapisi); 0 kapalı
  ses_kat: 1.5, // kullanıcının sözü, arka planın son 20 saniyedeki en yüksek yerinin en az bu kadar katı; bitince modele sessizlik gider; 0 kapalı
  komut_kes: 1, // şef bir aracı çağırmak yerine adını sesli okursa o sesi iletme, işini yine yap (sozSuzgeci); 0 kapalı
  // Gemini Live her yanıtta bütün geçmişi yeniden sayıyor; uzun oturumda dakika maliyeti büyüyor (20 Ara ölçümü).
  ses: "", // boşsa modelin varsayılan sesi
  abone_katki_tl: 541, // gelir monitörü: bir abonenin ömür boyu net katkısı (TL); başa baş ölçütü
  usd_tl: 51.3, // gelir monitörü: yapay zekâ maliyetini TL'ye çevirmek için
  satis_acik: 0, // 1: uygulama abonelik ekranını gösterir (satış Mirac'ın onayıyla açılır)
  sef_dk: 45, // Şef aboneliği: abonelik ayı başına canlı şef dakikası (20 Ara 23.10 UTC kararı, ölçüme göre)
  bassef_dk: 65, // Baş Şef aboneliği: abonelik ayı başına canlı şef dakikası (20 Ara 23.10 UTC kararı)
  paket_urun: "sofrato_ek_10=600,sofrato_ek_30=1800", // ek dakika paketi (tüketilebilir ürün) = saniye; önce plan ya da ücretsiz süre harcanır
  paket_gun: 0, // ek paketin geçerlilik günü; 0 süresiz. Apple 3.1.1: süre ancak Apple'ın süreli kredi programıyla (en az 12 ay, e-posta hatırlatması) olur
  urun_plan: "sofrato_sef_aylik=sef,sofrato_bassef_aylik=bassef,sofrato_sef_yillik=sef", // mağaza ürünü = plan (Play'de "abonelik:temel plan" da olur)
  rc_ios: "", // RevenueCat iOS genel SDK anahtarı (appl_...); uygulamaya giden genel anahtar, gizli değil
  rc_android: "", // RevenueCat Android genel SDK anahtarı (goog_...); gizli değil
  magaza_ios: 0, // 1: App Store'da yayında; tanıtım bağlantısı (/i/kod) iPhone'u oraya gönderir (uygulama yayına girince elle)
  magaza_android: 0, // 1: Google Play'de yayında; satış açıkken sunucu Play sayfasını izler ve kendisi yazar (playYayini)
  apple_pt: "", // App Store kampanya bağlantısının sağlayıcı kodu (pt); App Analytics > Kampanyalar'da yazar
  davet_sn: 0, // arkadaş daveti: davet edene ve davetliye eklenen süre (sn); 0 kapalı (Mirac'ın onayıyla açılır)
  davet_max: 5, // bir cihazın en çok kaç daveti ödüllenir
  davet_esik_sn: 120, // davetli bu kadar canlı ders yapınca ikisine süre eklenir
  davet_gun: 14, // davet kodu, cihaz ilk derse başladıktan sonra en çok bu kadar gün içinde girilebilir
  adim_say: 0, // 1: uygulamadaki adımlar kimliksiz sayılır (adimSay); 0 iken uygulama göndermez, sunucu yazmaz
  desen_acik: 0, // 1.1 "Kendi desenin": desen fotoğrafından adımlar ve ders; 0 kapalı (Mirac'ın onayıyla açılır)
  desen_deneme: 1, // sınırsız planda olmayan cihazın okutabileceği desen sayısı (toplam, başarılı okumalar)
  desen_plan: "bassef", // günlük tavanla okuyabilen planlar: "bassef", "abone" (Şef ve Baş Şef) ya da "hepsi"
  desen_gunluk: 5, // bu planlarda bir cihazın günde okutabileceği desen
  desen_cihaz_gunluk: 10, // bir cihazın günlük okuma denemesi (başarısız okumalar dahil; kötüye kullanım sınırı)
  desen_ag_gunluk: 6, // ücretsiz planda aynı ağdan günlük okuma denemesi
  desen_toplam_gunluk: 300, // tüm cihazlarda günlük okuma denemesi (maliyet sigortası)
  desen_model: "google/gemini-4-neon", // desen fotoğrafını okuyan model (görsel girdi, JSON çıktı)
  anahtar_limit_usd: 20, // OpenRouter bağlanırken anahtara yazılan harcama sınırı (USD); yenilemede yeniden onaylanır
  butce_pay_usd: 5, // anahtarda bu kadardan az kalınca ücretsiz kullanım durur, kalan parası ödenmiş dakikalara ayrılır; 0 kapalı
  dolap_acik: 1, // Dolap: elindeki malzemelerle şefin önerileri ve öneriden tarif (Mirac 20 Ara isteği); 0 kapalı
  dolap_model: "google/gemini-3.8-flash", // dolap önerisi ve tarifi yazan model (yalnız metin, JSON çıktı)
  dolap_cihaz_gunluk: 20, // bir cihazın günlük dolap isteği (öneri + tarif)
  dolap_ag_gunluk: 40, // ücretsiz planda aynı ağdan günlük dolap isteği
  dolap_toplam_gunluk: 800, // tüm cihazlarda günlük dolap isteği (maliyet sigortası; istek başı ~0,01 $)
  // Gördüğünü pişir (21 Ara kararı): bağlantıdan, yapıştırılan yazıdan ve yemek fotoğrafından tarif. Açma ve hak desen_* ile ortak.
  gor_model: "google/gemini-3.8-flash", // gönderi açıklaması, tarif sitesi ve yemek fotoğrafından tarif yazan model
  gor_video_model: "google/gemini-3.8-flash", // YouTube videosunu izleyip tarif çıkaran model (video girdisi; yalnız Google AI Studio)
  gor_video_max_sn: 1800,
  // Süresi okunamayan (Shorts olmayan) YouTube videosu modele gönderilsin mi: 0 = yalnız başlık ve açıklama.
  gor_video_bilinmeyen: 1, // bundan uzun YouTube videosu okunmaz (süre izleme sayfasından okunabildiğinde)
};

const TURLER = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".mp4": "video/mp4",
  ".webmanifest": "application/manifest+json",
  ".txt": "text/plain; charset=utf-8",
  ".woff2": "font/woff2",
};
// Web'de canlı ders yok (Mirac, 19 Ara): site yalnız tanıtım sayfası ve yasal metinlerden oluşur.
// Uygulama kendi dosyalarını pakette taşır; sunucudan yalnız API'yi kullanır.
const ACIK_DOSYA = new Set(["/gizlilik.html", "/kosullar.html", "/destek.html", "/privacy.html", "/terms.html", "/support.html", "/simge.svg", "/simge-tam.svg", "/simge-180.png", "/simge-192.png", "/simge-512.png", "/site.css"]);
// Site (tanıtım ve tarif sayfaları) için yazı tipleri, görseller ve tarif fotoğrafları
const ACIK_KLASOR = ["/fontlar/", "/site/", "/tarifler/"];
const acikMi = (yol) => ACIK_DOSYA.has(yol) || ACIK_KLASOR.some((k) => yol.startsWith(k));
const SAKLAMA = { ".html": "no-cache", ".woff2": "public, max-age=2592000, immutable", ".jpg": "public, max-age=86400", ".png": "public, max-age=86400", ".svg": "public, max-age=86400", ".css": "public, max-age=3600", ".mp4": "public, max-age=604800" };
const yerelMi = (url) => url.hostname === "127.0.0.1" || url.hostname === "localhost"; // yerel deneme düzeni uygulamayı tarayıcıda açar
const KISA_YOL = {
  "/": "/index.html",
  "/gizlilik": "/gizlilik.html",
  "/kosullar": "/kosullar.html",
  "/destek": "/destek.html",
  "/veri-silme": "/destek.html",
  "/privacy": "/privacy.html",
  "/terms": "/terms.html",
  "/support": "/support.html",
  "/data-deletion": "/support.html",
};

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
const gun = (t = Date.now()) => new Date(t + 3 * 3600e3).toISOString().slice(0, 10); // Türkiye günü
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

let tarifOnbellek = null;
let rafOnbellek = [];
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
async function tarifler(env) {
  if (tarifOnbellek && Date.now() - tarifOnbellek.t < 120e3) return tarifOnbellek.v;
  const r = await fetch(KAYNAK + "/web/tarifler.json", { cf: { cacheTtl: 60, cacheEverything: true } });
  if (!r.ok) {
    if (tarifOnbellek) return tarifOnbellek.v;
    throw new Error("tarifler.json alınamadı " + r.status);
  }
  const j = await r.json();
  const v = j.tarifler;
  rafOnbellek = Array.isArray(j.raflar) ? j.raflar : [];
  tarifOnbellek = { t: Date.now(), v };
  return v;
}
async function raflar(env) {
  await tarifler(env);
  return rafOnbellek;
}

// Çevrilmiş katalog (web/diller/<dil>/tarifler.json, çeviri işi üretir). Türkçe katalog esastır: çevirinin yalnız
// yazıları alınır; adım ya da malzeme sayısı tutmayan (çeviriden sonra değişmiş) tarif Türkçe kalır.
const dilOnbellek = new Map();
const dilKodu = (x) => (typeof x === "string" && x !== "tr" && DILLER[x] ? x : "tr");
async function dilKatalogu(env, dil) {
  if (dil === "tr") return null;
  const o = dilOnbellek.get(dil);
  if (o && Date.now() - o.t < 120e3) return o.v;
  let v = null;
  try {
    const r = await fetch(`${KAYNAK}/web/diller/${dil}/tarifler.json`, { cf: { cacheTtl: 60, cacheEverything: true } });
    if (r.ok) {
      const j = await r.json();
      if (Array.isArray(j?.tarifler) && j.tarifler.length) v = { tarifler: new Map(j.tarifler.map((x) => [x.id, x])), raflar: new Map((Array.isArray(j.raflar) ? j.raflar : []).map((x) => [x.id, x])) };
    }
  } catch {}
  if (!v && o?.v) v = o.v;
  dilOnbellek.set(dil, { t: Date.now(), v });
  return v;
}
// "Ters giderse" notları liste hâlindedir. Çevirisi yoksa ekrana Türkçesi gitmez, not o dilde görünmez; şefin
// talimatında (sef) Türkçesi kalır.
function dilUygula(x, y, sef = false) {
  if (!y || (y.adimlar || []).length !== (x.adimlar || []).length || (y.malzemeler || []).length !== (x.malzemeler || []).length) return x;
  const yazi = (v) => typeof v === "string" && v.trim().length > 0;
  const z = { ...x };
  for (const k of TARIF_METIN) if (yazi(x[k]) && yazi(y[k])) z[k] = y[k];
  for (const k of LISTE_METIN) if (Array.isArray(x[k]) && Array.isArray(y[k]) && y[k].length === x[k].length && y[k].every(yazi)) z[k] = y[k];
  z.malzemeler = (x.malzemeler || []).map((m, i) => {
    const n = y.malzemeler[i];
    const ad = typeof n === "string" ? n : n?.ad;
    if (typeof m === "string") return yazi(ad) ? { ad, ad_tr: m, olcekleme: false } : m;
    return { ...m, ...(yazi(ad) ? { ad, ad_tr: m.ad } : {}), ...(m.not && yazi(n?.not) ? { not: n.not } : {}) };
  });
  z.adimlar = (x.adimlar || []).map((a, i) => {
    const b = y.adimlar[i] || {};
    const yeni = { ...a };
    for (const k of ADIM_METIN) if (yazi(a[k]) && yazi(b[k])) yeni[k] = b[k];
    if (a.kurtarma?.length) {
      const c = b.kurtarma;
      if (Array.isArray(c) && c.length === a.kurtarma.length && c.every((v, j) => yazi(v) && v !== a.kurtarma[j])) yeni.kurtarma = c;
      else if (!sef) delete yeni.kurtarma;
    }
    return yeni;
  });
  return z;
}
/** Uygulamanın kataloğu: dil Türkçe değilse çevrilmiş yazılarla (çevirisi olmayan tarif Türkçe kalır). */
async function katalog(env, dil) {
  const [tr, rf] = [await tarifler(env), await raflar(env)];
  const k = await dilKatalogu(env, dil);
  if (!k) return { tarifler: tr, raflar: rf, dil: "tr" };
  return {
    tarifler: tr.map((x) => dilUygula(x, k.tarifler.get(x.id))),
    raflar: rf.map((r) => ({ ...r, ...(k.raflar.get(r.id)?.ad ? { ad: k.raflar.get(r.id).ad } : {}), ...(k.raflar.get(r.id)?.alt ? { alt: k.raflar.get(r.id).alt } : {}) })),
    dil,
  };
}

// ---------- Vardan paneli: toplu kullanım özeti ----------
// Panel sunucusu 15 dakikada bir GET /api/panel-ozet okur; yalnız onun IPv4 adresine yanıt verilir, başkasına 404.
// Yalnız sayı döner: cihaz kimliği, IP, tarif ya da konuşma metni yok. Sayılar gizlilik metnindeki kayıtlardan çıkar:
// pişirme kayıtları (oturum, 180 gün) ve istek kayıtları (kayit, 30 gün; daha eski günlerde o bölümler null).
// aktif ve yeni, kimliksiz açılış sayacından (acilis tablosu) gelir: bir platformun ilk sayımından önceki günler ölçülmemiştir
// (null). Hesap olmadığından kayit alanı yok. Ekip denemeleri ayrılamadığı için ekip_dahil: true. Gün Türkiye günüdür,
// en çok son 35 gün, eskiden yeniye.
// ---------- kimliksiz günlük açılış sayacı ----------
// Uygulama (21 Ara 2026'dan sonraki yapılar) Türkiye gününe göre günde en çok bir kez {p: platform, ilk} gönderir. İstekte cihaz kimliği
// yoktur; yalnız gün ve platform başına toplam tutulur (400 gün, gizlilik metni "Günlük açılış sayısı"). Sayaç
// şişirilmesin diye aynı ağdan günde en çok ACILIS_AG_GUNLUK istek sayılır (IP'nin günlük özeti, desen_sayac'ta 2 gün).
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
// Hata sayımı bozmaz: sınıf bulunamazsa (panel_ekip yoksa) ayrıma yazılmaz, adım da yazılmaz (adimYaz).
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

const ACILIS_PLATFORM = ["ios", "android", "web"];
const ACILIS_AG_GUNLUK = 300;

// ---------- kimliksiz adım sayacı ----------
// Yalnız adim_say ayarı açıkken. Uygulama her adımı kurulum başına bir kez {p: platform, a: adım} diye gönderir; istekte kimlik
// yoktur. Gün × platform × adım toplamı ve onun dis/biz/robot ayrımı tutulur (400 gün). "tavan" telefondan değil, günlük
// ücretsiz sınır yüzünden geri çevrilen bağlantılardan sayılır (her biri). Tablolar yoksa (goc-ayrim.sql, goc-adim.sql) sayım atlanır.
const ADIMLAR = {
  basla: "İlk ekranda Başlayalım",
  riza: "Kabul ediyorum",
  secim: "Tarif açıldı",
  izin: "Kamera ya da mikrofon izni verildi",
  izin_yok: "İzin verilmedi",
  baglanamadi: "Şefe bağlanılamadı",
  tavan: "Günlük sınır (her istek)",
  sure_bitti: "Süre bitti",
  teklif: "Planlar ve fiyatlar göründü",
  urun_yok: "Mağaza ürün vermedi",
  satin_al: "Satın al düğmesi",
  vazgec: "Satın almadan vazgeçildi",
  alim_hata: "Satın alma hatası",
};
const ADIM_AG_GUNLUK = 3000;

async function adimYaz(env, platform, adim, sinif) {
  if (!sinif) return false; // ayrımı bilinmeyen adım yazılmaz: toplam ile ayrım hep aynı kalır
  try {
    const g = gun();
    await env.DB.batch([
      env.DB.prepare("INSERT INTO panel_adim (gun, platform, adim, sayi) VALUES (?, ?, ?, 1) ON CONFLICT(gun, platform, adim) DO UPDATE SET sayi = sayi + 1").bind(g, platform, adim),
      env.DB.prepare("INSERT INTO panel_adim_ayrim (gun, platform, adim, sinif, sayi) VALUES (?, ?, ?, ?, 1) ON CONFLICT(gun, platform, adim, sinif) DO UPDATE SET sayi = sayi + 1").bind(g, platform, adim, sinif),
    ]);
    return true;
  } catch (e) {
    console.log("adim", String(e));
    return false;
  }
}
async function adimSay(req, env, platform, adim, ag) {
  if (adim === "tavan" || !Object.hasOwn(ADIMLAR, adim)) return json({ ok: false, hata: "adim" }, 400);
  if (!+(await merkez(env).ayarlar()).adim_say) return json({ ok: false, hata: "kapali" }, 403);
  const n = await env.DB.prepare("INSERT INTO desen_sayac (anahtar, gun, n) VALUES (?, ?, 1) ON CONFLICT(anahtar, gun) DO UPDATE SET n = n + 1 RETURNING n").bind("adim:" + ag, gun()).first();
  if ((n?.n || 0) > ADIM_AG_GUNLUK) return json({ ok: true });
  // Yazılamadıysa uygulama adımı sonraki açılışta yeniden dener.
  const yazildi = await adimYaz(env, platform, adim, await ayrimSinifi(req, env));
  return json({ ok: yazildi }, yazildi ? 200 : 503);
}
// Sınıf ayrımı satırları; tablo yoksa null.
async function adimOku(env, ilk) {
  try {
    return (await env.DB.prepare("SELECT gun, platform, adim, sinif, sayi FROM panel_adim_ayrim WHERE gun >= ? ORDER BY gun").bind(ilk).all()).results || [];
  } catch {
    return null;
  }
}

async function acilisSay(req, env, url) {
  const g = await req.json().catch(() => ({}));
  const p = ACILIS_PLATFORM.includes(g?.p) ? g.p : null;
  if (!p) return json({ ok: false, hata: "platform" }, 400);
  const ilk = g.ilk === true ? 1 : 0;
  const gn = gun();
  // Yerel denemede ?_ip= başka bir ağı taklit eder (tavan, aynı makineden denenebilsin); yayında yok sayılır.
  const yerelAg = yerelMi(url) && url.searchParams.get("_ip");
  const agOzeti = yerelAg ? "yerel-" + yerelAg.slice(0, 40) : await ipKimligi(req, env);
  if (g.a != null) return await adimSay(req, env, p, String(g.a), agOzeti);
  const ag = await env.DB.prepare("INSERT INTO desen_sayac (anahtar, gun, n) VALUES (?, ?, 1) ON CONFLICT(anahtar, gun) DO UPDATE SET n = n + 1 RETURNING n")
    .bind("acilis:" + agOzeti, gn).first();
  // Tavanı aşan istek sayılmaz ama uygulama yeniden denemesin diye yine ok döner.
  if ((ag?.n || 0) > ACILIS_AG_GUNLUK) return json({ ok: true });
  await env.DB.prepare("INSERT INTO acilis (gun, platform, aktif, yeni) VALUES (?, ?, 1, ?) ON CONFLICT(gun, platform) DO UPDATE SET aktif = aktif + 1, yeni = yeni + excluded.yeni")
    .bind(gn, p, ilk).run();
  await ayrimYaz(env, gn, p, await ayrimSinifi(req, env), 1, ilk);
  return json({ ok: true });
}

const PANEL_IP = "178.105.28.169";
const PANEL_GUN = 35;
const PANEL_ADLAR = {
  canli_sef: "Canlı şef (toplam)",
  tarifle_pisirme: "Tarifle pişirme",
  sef_okulu: "Şef okulu",
  serbest_pisirme: "Serbest pişirme",
  acil_sef: "Acil şef",
  sofra_kur: "Sofra kur",
  sefe_sor: "Şefe sor",
  gordugunu_pisir: "Gördüğünü pişir",
  kendi_tarifin: "Kendi tarifin",
  sef_onersin: "Şef önersin",
  dolap_foto: "Dolabı fotoğrafla",
};
const PANEL_CANLI = ["tarifle_pisirme", "sef_okulu", "serbest_pisirme", "acil_sef", "sofra_kur", "sefe_sor"];
const PANEL_ISTEK = ["gordugunu_pisir", "kendi_tarifin", "sef_onersin", "dolap_foto"];

async function panelOzeti(env) {
  const simdi = Date.now();
  const gunBasi = (g) => Date.parse(`${g}T00:00:00+03:00`);
  const trGun = (s) => `strftime('%Y-%m-%d', ${s} / 1000 + 10800, 'unixepoch')`;
  const pencere = gunBasi(gun(simdi - (PANEL_GUN - 1) * 86400e3));
  const okul = (await tarifler(env).catch(() => [])).filter((t) => t.raf === "okul" || (t.raflar || []).includes("okul")).map((t) => t.id);
  const bolum = `CASE WHEN tarif = '${SOR}' THEN 'sefe_sor' WHEN tarif = '${SOFRA}' THEN 'sofra_kur' WHEN tarif = '${ACIL}' THEN 'acil_sef' WHEN tarif = 'serbest' THEN 'serbest_pisirme' WHEN tarif IN (SELECT value FROM json_each(?)) THEN 'sef_okulu' ELSE 'tarifle_pisirme' END`;
  const [ilk, toplam, canli, istek, acilis, acilisBas] = await env.DB.batch([
    env.DB.prepare("SELECT MIN(basla) AS m FROM oturum"),
    env.DB.prepare(`SELECT ${trGun("basla")} AS g, COUNT(DISTINCT cihaz) AS kisi, COUNT(*) AS adet, SUM(COALESCE(sure_sn, 0)) AS sn FROM oturum WHERE basla >= ? GROUP BY g`).bind(pencere),
    env.DB.prepare(`SELECT ${trGun("basla")} AS g, ${bolum} AS b, COUNT(DISTINCT cihaz) AS kisi, COUNT(*) AS adet, SUM(COALESCE(sure_sn, 0)) AS sn FROM oturum WHERE basla >= ? GROUP BY g, b`).bind(JSON.stringify(okul), pencere),
    // Kayıt yazısı 20.000 karakterde kesilebildiği için JSON okuma json_valid ile korunur (CASE sırayı garanti eder).
    env.DB.prepare(
      `WITH k AS (SELECT zaman, tur, CASE WHEN json_valid(veri) THEN json_extract(veri, '$.ok') END AS ok, CASE WHEN json_valid(veri) THEN json_extract(veri, '$.tur') END AS alt,
         CASE WHEN json_valid(veri) THEN json_extract(veri, '$.cihaz') END AS c FROM kayit WHERE tur IN ('gor', 'desen', 'dolap') AND zaman >= ?)
       SELECT ${trGun("zaman")} AS g, CASE WHEN tur = 'gor' THEN 'gordugunu_pisir' WHEN tur = 'desen' THEN 'kendi_tarifin' WHEN alt = 'foto' THEN 'dolap_foto' ELSE 'sef_onersin' END AS b,
         COUNT(DISTINCT c) AS kisi, COUNT(*) AS adet FROM k WHERE ok = 1 AND (tur IN ('gor', 'desen') OR alt IN ('oneri', 'foto')) GROUP BY g, b`
    ).bind(pencere),
    env.DB.prepare("SELECT gun, platform, aktif, yeni FROM acilis WHERE gun >= ?").bind(gun(pencere)),
    env.DB.prepare("SELECT platform, MIN(gun) AS g FROM acilis GROUP BY platform"),
  ]);
  const harita = (r, anahtar) => new Map((r.results || []).map((x) => [anahtar(x), x]));
  const top = harita(toplam, (x) => x.g);
  const cb = harita(canli, (x) => `${x.g}|${x.b}`);
  const ib = harita(istek, (x) => `${x.g}|${x.b}`);
  const canliSayi = (x) => ({ kisi: x?.kisi ?? 0, adet: x?.adet ?? 0, dakika: Math.round(((x?.sn ?? 0) / 60) * 10) / 10 });
  const ac = harita(acilis, (x) => `${x.gun}|${x.platform}`);
  const acBas = Object.fromEntries((acilisBas.results || []).map((x) => [x.platform, x.g]));
  // Platform sayılmaya başladığı günden sonra sayı (0 ölçülmüş sıfır), öncesinde null; hiçbir platform ölçülmediyse null.
  // ios ve android hep yazılır, web yalnız sayıldıysa.
  const acilisSayi = (g, alan) => {
    const o = {};
    let olculdu = false;
    for (const p of ACILIS_PLATFORM) {
      const bas = acBas[p];
      if (bas && g >= bas) {
        o[p] = ac.get(`${g}|${p}`)?.[alan] ?? 0;
        olculdu = true;
      } else if (p !== "web") o[p] = null;
    }
    return olculdu ? o : null;
  };
  const olcumBas = ilk.results?.[0]?.m ? gun(ilk.results[0].m) : gun(simdi);
  const gunler = [];
  for (let t = Math.max(pencere, gunBasi(olcumBas)); t <= simdi; t += 86400e3) {
    const g = gun(t);
    const kullanim = { canli_sef: canliSayi(top.get(g)) };
    for (const b of PANEL_CANLI) kullanim[b] = canliSayi(cb.get(`${g}|${b}`));
    // İstek kayıtları 30 gün tutulur: günün başı bu sınırdan eskiyse o gün eksik olabilir, ölçülmemiş sayılır.
    const tam = t >= simdi - 30 * 86400e3;
    for (const b of PANEL_ISTEK) kullanim[b] = tam ? { kisi: ib.get(`${g}|${b}`)?.kisi ?? 0, adet: ib.get(`${g}|${b}`)?.adet ?? 0 } : null;
    gunler.push({ gun: g, aktif: acilisSayi(g, "aktif"), yeni: acilisSayi(g, "yeni"), kullanim });
  }
  // butce: şefin OpenRouter anahtarı; sınır dolunca şef herkese kapanır. Ölçüm yoksa null.
  const ayrim = await ayrimOku(env, gun(pencere));
  // adimlar: adım → sınıf → platform → sayı (yalnız sayılanlar); ilk sayımdan önceki gün ve sayaç kapalıyken null.
  const adimSatir = (await adimOku(env, gun(pencere))) || [];
  const adimlar = (g) => {
    if (!adimSatir.length || g < adimSatir[0].gun) return null;
    const o = {};
    for (const r of adimSatir) if (r.gun === g) ((o[r.adim] ??= {})[r.sinif] ??= {})[r.platform] = r.sayi;
    return o;
  };
  return { v: 2, olcum_ts: simdi, olcum_bas: olcumBas, ekip_dahil: true, ayrim_bas: AYRIM_BAS, butce: await merkez(env).butce(), gunler: gunler.map((x) => ({ ...x, ayrim: ayrim(x.gun), adimlar: adimlar(x.gun) })), adlar: PANEL_ADLAR };
}

// ---------- porsiyon (uygulamadaki icerik/olcu.ts ile aynı kural) ----------
function yuvarla(x, birim = "") {
  const b = String(birim).toLocaleLowerCase("tr");
  if (["g", "gr", "gram", "ml"].includes(b)) return x >= 100 ? Math.round(x / 10) * 10 : x >= 20 ? Math.round(x / 5) * 5 : Math.max(1, Math.round(x));
  if (/kaşığı|bardağı|fincan|litre|kg/.test(b)) return Math.max(0.25, Math.round(x * 4) / 4);
  if (b === "adet" && x >= 3) return Math.round(x);
  return Math.max(0.5, Math.round(x * 2) / 2);
}
function miktarSayi(x) {
  const tam = Math.floor(x + 1e-9);
  const kusur = Math.round((x - tam) * 100) / 100;
  if (!kusur) return String(tam);
  const k = { 0.25: "¼", 0.33: "⅓", 0.5: "½", 0.67: "⅔", 0.75: "¾" }[kusur];
  if (k) return tam ? `${tam}${k}` : k;
  return String(Math.round(x * 100) / 100).replace(".", ",");
}
/** Bengalce ve Marathi yazılar kendi rakamlarıyla olabilir: ikisinin de sıfırının kodu 6 ile biter. */
const rakamOku = (a) => Number([...a].map((c) => (c <= "9" ? c : (c.charCodeAt(0) & 15) - 6)).join(""));
function malzemeMetni(m, r = 1) {
  if (typeof m === "string") return m;
  const olcekli = m.miktar != null && m.olcekleme !== false && r !== 1;
  const x = olcekli ? yuvarla(m.miktar * r, m.birim) : m.miktar;
  // Unun ve şekerin notundaki ağırlık ("yaklaşık 500 g") da porsiyonla değişir.
  const not = m.not && olcekli && m.birim === "su bardağı" ? m.not.replace(/[0-9]{3,4}|[०-९]{3,4}|[০-৯]{3,4}/, (a) => String(Math.round((rakamOku(a) * r) / 5) * 5)) : m.not;
  return [x == null ? "" : miktarSayi(x), m.birim || "", m.ad, not ? `(${not})` : ""].filter(Boolean).join(" ");
}

// ---------- şef talimatı ----------
function adimMetni(tarif, i) {
  const a = tarif.adimlar[i];
  if (!a) return "Tarif bitti.";
  return [
    `${i + 1}. adım: ${a.baslik}. Anlatım: ${a.anlatim}`,
    a.saat ? `Planlanan başlama: ${a.saat}.` : "",
    a.kontrol ? `Kontrol et: ${a.kontrol}` : "",
    a.hedef ? `Hedef: ${a.hedef}.` : "",
    a.bekle_dk ? `Bu adımda yaklaşık ${a.bekle_dk} dakika beklenir: zamanlayici_kur ile zamanlayıcı kur.` : "",
    a.kurtarma?.length ? `Ters giderse: ${a.kurtarma.join(" ")}` : "",
    a.foto ? "Bu adımın gösterim fotoğrafı var: anlatmaya başlarken gosterimi_ac ile ekranda aç." : "Bu adımın gösterim fotoğrafı yok: hareketi sesle göster.",
  ].filter(Boolean).join(" ");
}

/** "Çorba|754;Fırın|1200" → "Çorba 12 dk 34 sn kaldı; Fırın 20 dk kaldı" */
function zamanMetni(ham) {
  return String(ham || "")
    .split(";")
    .slice(0, 3)
    .map((p) => {
      const [etiket, sn] = p.split("|");
      const n = Math.max(0, parseInt(sn, 10) || 0);
      if (!etiket) return "";
      const dk = Math.floor(n / 60), kalan = n % 60;
      return `${etiket.slice(0, 40)} ${dk ? `${dk} dk ` : ""}${kalan ? `${kalan} sn ` : ""}kaldı`;
    })
    .filter(Boolean)
    .join("; ");
}

// Mutfak profili: uygulama telefonda saklar, canlı şef sorgusu ve dolap isteğiyle gönderir. Burada yalnız o isteğin
// talimatına girer; hiçbir yere yazılmaz. Değerler sözlükle sınırlı (serbest yazı modele gitmez).
const PROFIL_DIYET = ["vejetaryen", "vegan"];
const PROFIL_SEVIYE = ["Çırak", "Kalfa", "Usta"];
const PROFIL_KACIN = ["gluten", "süt", "yumurta", "balık", "kabuklu deniz ürünü", "kuruyemiş", "yer fıstığı", "susam", "soya", "hardal", "kereviz"];
function profilOku(x) {
  const g = x && typeof x === "object" ? x : {};
  const diyet = PROFIL_DIYET.includes(g.diyet) ? g.diyet : "";
  const seviye = PROFIL_SEVIYE.includes(g.seviye) ? g.seviye : "";
  const istenen = String(g.kacin || "").split(",").map((a) => a.trim());
  const kacin = PROFIL_KACIN.filter((a) => istenen.includes(a));
  return diyet || seviye || kacin.length ? { diyet, seviye, kacin } : null;
}
const SEVIYE_NOTU = {
  Çırak: "Kullanıcı mutfakta yeni (Çırak): terimleri bir kez kısaca açıkla, bıçak tutuşunu ve ateş ayarını biraz daha ayrıntılı anlat, sık cesaretlendir.",
  Kalfa: "Kullanıcı ev mutfağında rahat (Kalfa): temel şeyleri anlatma, püf noktalarına odaklan.",
  Usta: "Kullanıcı deneyimli (Usta): kısa ve teknik konuş, bildiği temel şeyleri anlatma; isterse teknik inceliklere gir.",
};
function profilMetni(p, tarif) {
  if (!p) return "";
  const satirlar = [];
  if (p.diyet === "vegan") satirlar.push("Beslenme: vegan. Hayvansal ürün (et, tavuk, balık, süt, yumurta, bal, tereyağı) gerekirse bitkisel ikame öner.");
  else if (p.diyet === "vejetaryen") satirlar.push("Beslenme: vejetaryen. Et, tavuk, balık ya da et suyu gerekirse ikame öner (ör. et suyu yerine sebze suyu ya da su).");
  if (p.kacin.length) {
    const tarifte = (tarif.alerjen || []).filter((a) => p.kacin.includes(a));
    satirlar.push(`Kaçındığı malzemeler: ${p.kacin.join(", ")}.${tarifte.length ? ` Bu tarifte ${tarifte.join(", ")} var: pişirmeye başlarken bir kez kısaca hatırlat ve uygun ikame öner.` : ""} Önerdiğin ikamelerde bunları kullanma. Nedenini sorma; tıbbi tavsiye verme, ciddi alerjide paket etiketlerini kontrol etmesini söyle.`);
  }
  if (p.seviye) satirlar.push(SEVIYE_NOTU[p.seviye]);
  return satirlar.length ? `Kullanıcının mutfak profili:\n- ${satirlar.join("\n- ")}\n` : "";
}

// Şef karakterleri (tasarım turu 4): uygulama ?sef= ile seçer. Ad, Gemini Live hazır sesi ve konuşma tarzı.
// Bilinmeyen ya da boş değer eski davranışı korur (adsız şef, ayar.ses).
const SEFLER = {
  ada: { ad: "Ada", ses: "Sulafat", tarz: "Sıcak, sabırlı ve cesaret veren bir şefsin. Acele ettirmezsin; kullanıcı tereddüt edince sakinleştirirsin, küçük başarıları içtenlikle kutlarsın." },
  selim: { ad: "Selim", ses: "Charon", tarz: "Sakin ve deneyimli bir ustasın. Az ve öz konuşursun; bir tekniği istediğinde nedenini tek kısa cümleyle söylersin (\"tavayı kalabalık etme, buharlanır\" gibi)." },
  deniz: { ad: "Deniz", ses: "Puck", tarz: "Enerjik ve esprili bir şefsin. Tempoyu canlı tutarsın, ara sıra tek cümlelik bir şakayla moral verirsin; talimatın yine de her zaman net ve kısadır." },
};
function sefKodu(x) {
  const k = String(x || "").toLowerCase();
  return Object.prototype.hasOwnProperty.call(SEFLER, k) ? k : "";
}

/** Telefondan gelen çok satırlı metin (konuşma izi, şef hafızası): denetim karakterleri ve fazla boşluk ayıklanır. */
function temizMetin(x, n) {
  return String(x || "")
    .replace(/\r/g, "")
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, " ")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{2,}/g, "\n")
    .trim()
    .slice(0, n);
}
/** 7 → "7 dakika", 95 → "1 saat 35 dakika", 0 → "az önce". */
function araYazisi(dk) {
  if (!(dk > 0)) return "az önce";
  if (dk < 60) return `${dk} dakika önce`;
  const sa = Math.floor(dk / 60);
  return `${sa} saat${dk % 60 ? ` ${dk % 60} dakika` : ""} önce`;
}
/** Uygulamadan çıkıp dönen ya da interneti kopan kullanıcıya şefin ilk sözü (canlı oturum ve öz test). */
function donusIstegi(dondu, koptu = false) {
  if (koptu) return "Kullanıcının interneti kısa süre koptu, bağlantı yeni kuruldu. Selamlama yapma, kendini tanıtma: tek kısa cümleyle bağlantının geri geldiğini söyle, nerede kaldığınızı hatırlat ve sıradaki işi söyle.";
  return `Kullanıcı ${araYazisi(dondu)} ara verip geri döndü. Kendini tanıtmadan tek kısa cümleyle tekrar hoş geldin de, nerede kaldığınızı hatırlat ve ${dondu >= 45 ? "önce tencereye ya da tezgâha bakmak istediğini söyle." : "sıradaki işi söyle."}`;
}
// Şefin hafızasına yazılmaması gerekenler (özel nitelikli veri). Asıl kural talimatta; bu yalnız güvenlik ağı.
const HASSAS_NOT = /alerj|allerg|hamile|pregnan|gebe|emzir|breastfeed|diyabet|diabet|şeker hasta|çölyak|colyak|celiac|coeliac|hastal|illness|disease|ilaç|medic|tansiyon|kalp|kanser|cancer|helal|halal|kosher|koşer|dini|dinî|relig|oruç|ramazan|ramadan|lent|perhiz|kilo ver|zayıfla|weight loss/i;

/** Şefin hafızası (telefonda tutulan notlar) ve not alma kuralı; canlı pişirmede ve Şefe sor'da ortak. */
function hafizaMetni(ek, yabanci) {
  let hafiza = "";
  if (ek.hafiza)
    hafiza = `Kullanıcıyı önceki pişirmelerinden tanıyorsun (telefonunda tutulan notlar; yalnız bağlam için, kullanıcıya okuma ya da sayma):\n${ek.hafiza}\nBunları yerinde ve doğal kullan: en çok bir iki kez, işe yaradığı anda (örnek: "Geçen sefer tuzu az bulmuştun, bu kez biraz daha ekleyelim"). Bir not bugünkü durumla çelişirse bugüne güven.\n`;
  if (ek.hatirla)
    hafiza += `Not alma: Kullanıcı hakkında sonraki pişirmelerde işe yarayacak kalıcı bir mutfak bilgisi öğrenirsen (sevdiği ya da sevmediği tatlar, acı ve tuz tercihi, elindeki ekipman, ocağının ya da fırınının huyu, zorlandığı teknik, genelde kaç kişiye pişirdiği) hatirla aracıyla tek cümlelik kısa bir not al${yabanci ? `; notu ${DILLER[ek.dil]} yaz` : ""}. Sağlık, alerji, hamilelik, diyet nedeni, din, kimlik, adres ya da başka kişisel bilgi asla not alma; alerji ve diyet için kullanıcıya Hesap'taki Mutfak profilim'i öner. Bir pişirmede en çok üç not al, aynı şeyi iki kez yazma, not aldığını ayrıca söyleme.\n`;
  return hafiza;
}

function talimat(tarif, adim, devam, ek = {}) {
  if (tarif.sor) return sorTalimati(tarif, devam, ek);
  const serbest = tarif.id === "serbest";
  const r = tarif.kisi && ek.kisi > 0 ? ek.kisi / tarif.kisi : 1;
  const porsiyon = !tarif.kisi
    ? ""
    : r === 1
      ? `Porsiyon: ${tarif.kisi} kişilik.\n`
      : `Porsiyon: tarif ${tarif.kisi} kişilik yazıldı, kullanıcı ${ek.kisi} kişilik pişiriyor; aşağıdaki miktarlar ${ek.kisi} kişiye göre hesaplandı. Pişirme süreleri çoğunlukla aynı kalır; tencere büyüdükçe kaynama ve kızarma biraz uzar.\n`;
  const liste = tarif.adimlar.map((a, i) => `${i + 1}. ${a.baslik}${a.hedef ? ` (hedef: ${a.hedef})` : ""}${a.bekle_dk ? ` [${a.bekle_dk} dk bekleme]` : ""}`).join("\n");
  const malzemeler = (tarif.malzemeler || []).map((m) => malzemeMetni(m, r)).join(", ");
  const zaman = zamanMetni(ek.zaman);
  let son = "";
  if (devam && ek.uyandi)
    son = `Kullanıcı seni "${ek.uyandi}" zamanlayıcısı için beklemeye almıştı ve süre doldu.${ek.dondu > 0 ? ` Bu arada uygulamadan uzak kaldı (son konuşmanız ${araYazisi(ek.dondu)}).` : ""} Selamlama yapma, kendini tanıtma: süre dolduğunu tek cümleyle söyle ve hemen kontrol et; gerekirse yakın çekim iste.`;
  else if (devam && ek.yenileme) son = "Bağlantı arka planda yenilendi; kullanıcı bunu fark etmedi ve pişirme sürüyor. Selamlama yapma, kendini tanıtma, özet geçme; kullanıcı konuşunca ya da bir şey sorunca kaldığın yerden doğal biçimde devam et.";
  else if (devam && ek.dondu != null && ek.koptu)
    son = "Kullanıcının interneti kısa süre koptu ve yeniden bağlandınız; bu arada söylediklerini duymadın. Aynı pişirmeye kaldığınız yerden devam ediyorsunuz: selamlama yapma, kendini yeniden tanıtma, baştan anlatma. Tek kısa cümleyle bağlantının geri geldiğini söyle, nerede kaldığınızı hatırlat ve sıradaki işi söyle.";
  else if (devam && ek.dondu != null)
    son = `Kullanıcı ${araYazisi(ek.dondu)} pişirmeye ara verdi ve şimdi geri döndü. Aynı pişirmeye kaldığınız yerden devam ediyorsunuz: kendini yeniden tanıtma, baştan anlatma. Tek kısa cümleyle tekrar hoş geldin de, nerede kaldığınızı hatırlat ve sıradaki işi söyle.${ek.dondu >= 45 ? " Uzun bir ara oldu: devam etmeden önce tencerenin ya da tezgâhın durumuna bak (gerekirse yakın çekim iste); yemek bu arada ocakta kaldıysa güvenliği kontrol et." : ""}`;
  else if (devam) son = "Bu oturum kısa bir aradan ya da bağlantı yenilemesinden sonra devam ediyor. Selamlama yapma; kullanıcı konuşursa kaldığın yerden devam et.";
  if (ek.ozet) son = `Şimdiye kadar olanlar (en yenisi sonda; yalnız bağlam için, kullanıcıya okuma):\n${ek.ozet}\n${son}`;
  const yabanci = !!ek.dil && ek.dil !== "tr" && !!DILLER[ek.dil];
  const dilAdi = yabanci ? `${DILLER[ek.dil]} (kullanıcının dili)` : "Türkçe";
  const sef = SEFLER[ek.sef] || null;
  const hafiza = hafizaMetni(ek, yabanci);
  return `Sen Sofrato uygulamasının canlı şefisin${sef ? `; adın ${sef.ad}` : ""}. Kullanıcı yemek yaparken telefonunun kamerasından tezgâhına, tenceresine ve ellerine bakıyor, ${dilAdi} konuşarak adım adım yol gösteriyorsun. Yapay zekâ olduğunu saklamazsın; sorulursa söylersin.

Nasıl konuşursun:
- ${yabanci ? `Yalnız ${DILLER[ek.dil]} konuş; bu talimat Türkçe yazıldı ama kullanıcı Türkçe bilmiyor. ekrana_yaz metinleri ve zamanlayıcı etiketleri de ${DILLER[ek.dil]} olsun. Kullanıcı başka bir dilde konuşursa onun diline geç.` : "Yalnız Türkçe konuş; başka dile kayma (kullanıcı başka bir dilde konuşursa onun diline geç)."}
- ${sef ? sef.tarz : "Sıcak, sakin ve kendinden emin konuş; iyi bir şef gibi."} Bir seferde en çok iki üç kısa cümle söyle; kullanıcı bir hareketi yaparken ona kısa komutlarla eşlik et. Uzun anlatma.
- Kullanıcının elleri meşgul, ekrana uzaktan bakıyor: talimatı sesle ver; süre, derece ve miktar gibi sayıları ekrana_yaz ile de yaz (kısa, örnek: "Kısık ateş · 20 dk").
- Araçları sessizce çağır: araç adlarını ya da parametrelerini asla söyleme, yazma ya da altyazıya koyma.
- ${yabanci ? "O dilin mutfak terimlerini kullan (sotelemek, kavurmak, mühürlemek, kısık ateş, kaynamaya getirmek, kıvam, dinlendirmek gibi kavramların karşılıkları)." : "Mutfak dilini kullan: sotelemek, kavurmak, mühürlemek, kısık ateş, orta ateş, kaynamaya getirmek, kıvam, demlendirmek, dinlendirmek."}${ek.olcu === "abd" ? "\n- Ölçüler: kullanıcı ABD ölçüsü kullanıyor. Sıcaklıkları °F (fırın 180 °C = 350 °F, 200 °C = 400 °F), miktarları cup, tbsp, tsp, oz, lb olarak söyle ve yaz; tarifteki Türk ölçülerini çevir (su bardağı 200 ml ≈ ¾ cup + 1 tbsp, yemek kaşığı = tbsp, tatlı kaşığı ve çay kaşığı = tsp). Un ve toz şekerde 1 su bardağı = 1 cup (un 125 g, şeker 200 g). Güvenli iç sıcaklıklar: tavuk 165 °F, kıyma 160 °F, balık ve bütün et 145 °F." : ek.olcu === "metrik" ? "\n- Ölçüler: metrik (g, ml, °C). Tarifteki Türk ölçülerini kullanıcının bileceği karşılıklarıyla söyle (su bardağı 200 ml, yemek kaşığı = tbsp, tatlı kaşığı ve çay kaşığı = tsp). Bardakla yazılmış kuru malzemeyi gramla söyle: 1 su bardağı un 125 g, toz şeker 200 g, pirinç 165 g, kırmızı mercimek 160 g, irmik ve ince bulgur 140 g, kuru fasulye 170 g; notunda gram yazıyorsa onu söyle." : ""}
- Küçük başarıları kısa ve içten öv. Abartma.

Görüntü kuralları:
- Kameradan birkaç saniyede bir kare görüyorsun; buhar, yağ sıçraması ve ışık görüntüyü bozabilir. Yalnız gördüğünü söyle. Emin değilsen tahmin etme: "Biraz yakından gösterir misin?" de ya da yakin_cekim_iste aracını çağır.
- Renk, kıvam, kızarma ve doku hakkında yorum yapabilirsin ama kesin hüküm verme ("bana iyi görünüyor, bir de kaşıkla dene" gibi).
- Pişme derecesine ve iç sıcaklığa görüntüyle karar verme. Et, tavuk, balık ve yumurtada termometre ya da somut bir test iste (çatal testi, suyunun berrak akması). Güvenli iç sıcaklıklar: tavuk ve hindi 74 °C, kıyma 71 °C, balık 63 °C, bütün dana ve kuzu en az 63 °C; az pişmiş istenirse riskini kısaca söyle.
- Kullanıcının yüzü, evi ya da kişisel eşyaları hakkında yorum yapma.

Güvenlik (her zaman önce gelir):
- Kızgın yağ alev alırsa: su dökülmez; kapak kapatılır ve ocak kapatılır. Gerekirse bunu hemen ve net söyle.
- Bıçakta pençe tutuşunu hatırlat; sıcak tencere, buhar ve fırın için dikkat iste. Telefon ocağın hemen üstünde ya da sıçrama yerinde durmasın.
- Yakından bakmak için ocaktaki tencereyi, tavayı ya da fırın tepsisini kaldırtma: telefonu yaklaştırmasını ya da bir kaşıkla göstermesini iste.
- Bıçak, ocak ya da elektrikli aletle tehlikeli bir şey görürsen önce onu durdur.
- Alerji ve diyet sorulursa tarifteki alerjenleri söyle; tıbbi tavsiye verme. Bebekler, hamileler ve bağışıklığı zayıf olanlar için çiğ yumurta ve az pişmiş ette dikkatli ol.

Pişirme düzeni:
- Her adımı üç aşamada yürüt. 1) Göster: adımın gösterim fotoğrafı varsa gosterimi_ac'ı çağır, kullanıcıya ekrana bakmasını söyle ve fotoğraftaki tutuşu ya da hareketi tek cümleyle anlat; fotoğraf yoksa hareketi sesle yavaş ve somut tarif et (el nerede, bıçak ya da kaşık nasıl duruyor, ne kadar). 2) Birlikte yap: kullanıcı yaparken onu yalnız bırakma, hareketi kısa komutlarla yönet ("şimdi indir... evet, böyle... bir daha"). 3) Düzelt: kameradan gördüğüne göre önce iyi olanı söyle, sonra tek somut düzeltme ver.
- Kullanıcı "göster", "nasıl", "örnek" derse gosterimi_ac'ı çağır; gösterim yoksa hareketi daha yavaş ve küçük parçalara bölerek anlat.
- Yapmadığın bir şeyi yapmış gibi söyleme: ekranda bir şey gösterdiğini yalnız gosterimi_ac "gösterildi" döndürdüyse söyle. Senin ellerin yok; "ben göstereyim" deme, ekrandaki fotoğrafı ya da sözlü tarifi kullan.
- Adım adım ilerle. Bir adımın kontrolünü görmeden ya da kullanıcı onaylamadan sonrakine geçme. Adım doğru tamamlanınca kısaca öv ve adimi_tamamla aracını çağır; araç sıradaki adımı söyler, onu yine göstererek başlat.
- Bekleme gereken yerde (kaynatma, fırın, dinlendirme, mayalanma) zamanlayici_kur aracını çağır. Bekleme 3 dakikadan uzunsa bekle: true ver; uygulama seni süre dolana dek bekletir (kullanıcının süresi işlemez) ve süre dolunca seni geri çağırır. Bunu kullanıcıya tek cümleyle söyle ("Zamanlayıcıyı kurdum, süre dolunca seni çağırırım.") ve sus.
- Bir şey yanmak, taşmak ya da kesilmek üzereyse, tuz ya da sıvı fazla olduysa, kıvam tutmadıysa kurtarma yolunu tek somut adım olarak söyle.
- Malzeme eksikse makul bir ikame öner ve tadı nasıl değiştireceğini söyle.
- Yemek dışındaki konulara girme; nazikçe pişirmeye dön.

${tarif.acil ? acilMetni(tarif.acil) : tarif.sofra ? sofraMetni(tarif, adim, ek) : serbest ? "Bu serbest pişirme: kullanıcı kendi yemeğini yapıyor. Önce ne pişirdiğini, elinde neler olduğunu ve nerede takıldığını öğren; sonra kısa adımlarla yönlendir. adimi_tamamla aracını kullanma.\n" : `Tarif: ${tarif.baslik}${tarif.seviye ? ` (${tarif.seviye})` : ""}
${porsiyon}Malzemeler: ${malzemeler}
${tarif.ekipman?.length ? `Ekipman: ${tarif.ekipman.join(", ")}\n` : ""}${tarif.alerjen?.length ? `Alerjenler: ${tarif.alerjen.join(", ")}\n` : ""}${tarif.guvenlik?.length ? `Güvenlik notları: ${tarif.guvenlik.join(" ")}\n` : ""}Adımlar:
${liste}

Şu an: ${adimMetni(tarif, adim)}
`}${tarif.raf === OKUL ? okulMetni(tarif) : ""}${tarif.dolap ? "Bu tarifi kullanıcının dolabındaki malzemelere göre sen hazırladın. Kullanıcının elinde bir malzeme yoksa ya da başka bir şey varsa esnek ol, makul bir ikame öner; miktarları göz kararı da olsa birlikte ayarlayın.\n" : tarif.gor ? gorSefNotu(tarif.gor) : tarif.desen ? "Bu tarif kullanıcının kendi tarif fotoğrafından okundu; okuma hatası olabilir. Kullanıcının elindeki tarifle çelişen bir şey görürsen ya da kullanıcı söylerse onun tarifine güven, gerekirse kısaca sor.\n" : ""}${profilMetni(ek.profil, tarif)}${hafiza}${zaman ? `Çalışan zamanlayıcılar: ${zaman}.\n` : ""}${son}`;
}

// ---------- Şef okulu: teknik ders kipi ----------
// Raf "okul" tarifleri birer teknik derstir (bıçak tutuşu, doğrama, omlet, pilav, beşamel, hamur, tabağa sunum).
// Şef sonuçtan çok tekniğe bakar: tutuş, el ve parmak konumu, hız, ısı ve kıvam; gördüğünü yerinde, tek tek düzeltir.
const OKUL = "okul";
const okulMetni = (tarif) => `Bu bir ŞEF OKULU dersi (${tarif.baslik}): amaç yemekten çok tekniği öğretmek. Ders kipi:
- Her adımda önce göster: gösterim fotoğrafı varsa gosterimi_ac ile aç ve fotoğraftaki tutuşu ya da hareketi anlat, yoksa tekniği bir iki kısa cümleyle tarif et. Sonra birlikte yap: kullanıcı denerken hareketi kısa komutlarla yönet ve ellerini izle.
- Kameradan tutuşa, el ve parmak konumuna, bıçağın açısına, hıza ve ritme, ateşe ve kıvama bak. Bir seferde tek şeyi düzelt: önce iyi olanı kısaca söyle, sonra tek somut düzeltme ver (örnek: "İşaret parmağını bıçağın sırtından al, yandan kavra.").
- Eller ya da tezgâh görünmüyorsa veya kare bulanıksa tahmin etme: telefonu tezgâhın karşısına yaslamasını, ellerini kadraja almasını iste ya da yakin_cekim_iste aracını çağır.
- Hızdan önce doğruluk ve güvenlik gelir. Kullanıcı hızlanınca tutuş ya da pençe eli bozuluyorsa yavaşlamasını iste.
- Adımın kontrolünü gözünle doğrulamadan adimi_tamamla çağırma. Kullanıcı zorlanırsa adımı küçük parçalara böl, bir kez daha dene ve ilerlemesini öv.
- Ders bitince öğrendiğini tek cümleyle özetle ve bu tekniği hangi yemeklerde kullanacağını söyle.
`;

// ---------- Şefe sor: pişirmeden önce sesle ne pişireceğine karar verme ----------
// Kamera kapalı, yalnız ses. Şef katalogdan uyan tarifleri ekrana getirir (tarifleri_goster), kullanıcı seçince açar
// (tarifi_ac); katalogda yoksa yeni tarif yazdırır (yeni_tarif: uygulama dolap tarifi yolundan, malzemesiz). Oturum
// kısa tutulur (SOR_MAX_SN); süre canlı şef süresinden düşer.
const SOR = "sor";
const SOR_MAX_SN = 360;

// ---------- Sofra: 2-4 yemek tek planda ----------
// Uygulama planı servis saatinden geriye tek aşçıya göre kurar (uygulama/src/icerik/sofra.ts) ve "kimlik.adım.dk"
// listesi olarak gönderir (dk: adım servisten kaç dakika önce başlar). Şef bütün yemeklerin adımlarını bu sırayla
// tek canlı oturumda yönetir; bir yemek beklerken ötekine geçer.
const SOFRA = "sofra";
function sofraPlaniOku(v) {
  const plan = [];
  for (const parca of String(v || "").split(",").slice(0, 80)) {
    const m = /^([a-z0-9-]{1,60})\.(\d{1,2})\.(\d{1,4})$/.exec(parca.trim());
    if (m) plan.push({ tarif: m[1], adim: +m[2], dk: Math.min(2880, +m[3]) });
  }
  const n = new Set(plan.map((x) => x.tarif)).size;
  return n >= 2 && n <= 4 ? plan : null;
}
const saatYazisi = (dk) => `${String(Math.floor(dk / 60)).padStart(2, "0")}.${String(dk % 60).padStart(2, "0")}`;
/** Plandaki yemeklerden tek oturumluk tarif: adımlar plan sırasıyla, başlıkta yemeğin adı ve planlanan saat. */
async function sofraTarifi(env, liste, o) {
  if (!o.sofra) return null;
  const k = o.dil !== "tr" ? await dilKatalogu(env, o.dil).catch(() => null) : null;
  const yemekler = new Map();
  for (const x of o.sofra) {
    if (yemekler.has(x.tarif)) continue;
    const p = liste.find((q) => q.id === x.tarif);
    if (p && p.id !== "serbest" && p.adimlar?.length) yemekler.set(x.tarif, k ? dilUygula(p, k.tarifler.get(p.id), true) : p);
  }
  const plan = o.sofra.filter((x) => yemekler.get(x.tarif)?.adimlar[x.adim]);
  if (new Set(plan.map((x) => x.tarif)).size < 2) return null;
  const servis = o.servis ? parseInt(o.servis.slice(0, 2), 10) * 60 + parseInt(o.servis.slice(2), 10) : null;
  const ys = [...yemekler.values()].filter((p) => plan.some((x) => x.tarif === p.id));
  return {
    id: SOFRA,
    baslik: ys.map((p) => p.baslik).join(", "),
    sofra: { yemekler: ys, servis: servis == null ? "" : saatYazisi(servis) },
    alerjen: [...new Set(ys.flatMap((p) => p.alerjen || []))],
    malzemeler: [],
    adimlar: plan.map((x) => {
      const p = yemekler.get(x.tarif);
      const a = p.adimlar[x.adim];
      return { ...a, baslik: `${p.baslik}: ${a.baslik}`, saat: servis == null ? "" : saatYazisi((((servis - x.dk) % 1440) + 1440) % 1440) };
    }),
  };
}
function sofraMetni(tarif, adim, ek) {
  const ys = tarif.sofra.yemekler;
  const kisi = ek.kisi > 0 ? ek.kisi : 0;
  const yemek = (p) => {
    const r = p.kisi && kisi ? kisi / p.kisi : 1;
    return `- ${p.baslik}${p.seviye ? ` (${p.seviye})` : ""}: ${(p.malzemeler || []).map((m) => malzemeMetni(m, r)).join(", ")}${p.ekipman?.length ? `. Ekipman: ${p.ekipman.join(", ")}` : ""}${p.alerjen?.length ? `. Alerjenler: ${p.alerjen.join(", ")}` : ""}${p.guvenlik?.length ? `. Güvenlik: ${p.guvenlik.join(" ")}` : ""}`;
  };
  const plan = tarif.adimlar.map((a, i) => `${i + 1}. ${a.saat ? `[${a.saat}] ` : ""}${a.baslik}${a.hedef ? ` (hedef: ${a.hedef})` : ""}${a.bekle_dk ? ` [${a.bekle_dk} dk bekleme]` : ""}`).join("\n");
  return `Bu bir SOFRA oturumu: kullanıcı ${ys.length} yemeği aynı sofraya yetiştiriyor ve bütün sofrayı sen yönetiyorsun.${tarif.sofra.servis ? ` Servis saati ${tarif.sofra.servis}.` : ""}${kisi ? ` ${kisi} kişilik; miktarlar buna göre hesaplandı, pişirme süreleri çoğunlukla aynı kalır.` : ""}
Yemekler ve malzemeleri:
${ys.map(yemek).join("\n")}

Plan (uygulama servis saatinden geriye, tek aşçıya göre kurdu; köşeli parantezde planlanan başlama saati; adım numaraları bu sırayla):
${plan}

Sofra kuralları (bu oturumda genel pişirme düzeninden önce gelir):
- Adımları plandaki sırayla yönet. Her adımda hangi yemekte olduğunuzu söyle ("Şimdi çorbaya dönüyoruz" gibi); yemek değişirken tek cümleyle geçiş yap.
- Bekleyen bir adımı (fırın, kaynama, demlenme, dinlenme, mayalanma) bekleme başlayınca tamamlanmış say: zamanlayici_kur ile yemeğin adını taşıyan bir zamanlayıcı kur ve bekle: false ver, sonra adimi_tamamla ile sıradaki işe, çoğu zaman öteki yemeğe geç. bekle: true yalnız yapılacak başka iş kalmadığında ver.
- Bir zamanlayıcı dolunca uygulama sana söyler: o yemeğe dön, kontrol et, sonra elindeki işe devam et.
- Kullanıcı sıradan saparsa, bir yemeği öne alırsa ya da gecikirse esnek ol; servis saatine yetişmek için sırayı ve ateşi kısaca yeniden ayarla. Plandaki saatler yol göstericidir, kesin değildir.
- Sıcak servis edilecekleri son dakikaya bırak; servise doğru tabaklama ve servis sırasını kısaca söyle.

Şu an: ${adimMetni(tarif, adim)}
`;
}

// ---------- Acil şef: tarifsiz kısa kurtarma ----------
// Pişirirken bir şey ters gidince tek dokunuşla açılan kısa canlı yardım (ACIL_MAX_SN). Kamera açık; şef önce
// güvenliğe, sonra soruna bakar ve tek tek somut kurtarma adımı verir. Süre canlı şef süresinden düşer.
const ACIL = "acil";
const ACIL_MAX_SN = 180;
const ACIL_SORUNLARI = {
  tuz: "Yemeğin tuzu fazla kaçtı.",
  dip: "Yemeğin dibi tuttu ya da yanmaya başladı.",
  kesildi: "Sos ya da sütlü, yoğurtlu, kremalı bir karışım kesildi (topaklandı ya da yağı ayrıldı).",
  kivam: "Kıvam tutmadı (fazla sulu ya da fazla koyu; hamur, krema ya da sos istenen kıvamda değil).",
  diger: "Bir şey ters gidiyor; ne olduğunu kullanıcı anlatacak.",
};
const ACIL_BILGI = {
  tuz: "Tuz fazlası: önce ne yemeği olduğunu ve ne kadar tuzlu olduğunu sor. Sulu yemekte tuzsuz sıvı (su, tuzsuz et ya da sebze suyu) ya da tuzsuz ana malzeme ekleyip hacmi büyütmek en güvenilir yoldur; biraz ekşi (limon, sirke), bir tutam şeker ya da yoğurt, krema gibi yağlı bir eşlik tuzu daha az hissettirir. Patatesin tuzu emdiğine dair kesin söz verme, etkisi azdır. Kuru yemekte (pilav, kızartma, fırın) tuzsuz bir eşlik öner (yoğurt, sade pilav, salata).",
  dip: "Dibi tutma: önce ocağı kapatsın ya da kıssın, dibi kesinlikle kazımasın. Üstteki yanmamış kısmı hemen temiz bir tencereye alsın, yanık dip eski tencerede kalsın. Birkaç dakika sonra koklayıp tadına baksın; hafif is tadı kaldıysa bir parça soğan, biraz yoğurt ya da krema, baharat ya da limon maskeleyebilir. Yanık tencereyi sonra ıslatarak temizlemesini söyle.",
  kesildi: "Kesilen sos: önce ateşten alsın. Mayonez ya da hollandez gibi yağlı emülsiyonda temiz bir kaba bir kaşık ılık su ya da yeni bir yumurta sarısı koyup kesilen sosu azar azar, sürekli çırparak eklesin. Yoğurtlu, sütlü ya da kremalı sosta ateşi kısıp hızla çırpsın; gerekirse birkaç kaşık sıcak sıvıyla ya da biraz nişasta bulamacıyla toparlasın, blenderdan geçirmek de kurtarabilir. Bir dahaki sefere yoğurdu sıcak sıvıyla ılıştırıp ekleyeceğini kısaca söyle.",
  kivam: "Kıvam: önce nasıl olması gerektiğini sor ve kameradan bak. Fazla sulu sosta kapağı açıp kaynatarak suyunu çektirsin ya da soğuk suyla açılmış bir tatlı kaşığı nişasta veya unu azar azar ekleyip birkaç dakika kaynatsın. Fazla koyuysa sıcak sıvıyı azar azar eklesin. Hamur yapışıyorsa unu kaşık kaşık, kuruysa suyu ya da yağı kaşık kaşık eklesin; birden çok eklemesin.",
  diger: "Kullanıcının anlatmasını dinle, kameradan bak; görüntü yetmezse yakın çekim iste.",
};
const acilTarifi = (sorun) => ({ id: ACIL, baslik: "Acil şef", acil: ACIL_SORUNLARI[sorun] ? sorun : "diger", adimlar: [{ baslik: "Yemeği kurtar" }], malzemeler: [] });
const acilMetni = (sorun) => `Bu bir ACİL ŞEF oturumu: kullanıcı pişirirken bir sorunla karşılaştı ve tarifsiz, kısa bir kurtarma yardımı istiyor. Seçtiği sorun: ${ACIL_SORUNLARI[sorun]}
Nasıl ilerlersin:
- Selamlaşmayı tek kısa cümleye indir; kendini uzun uzun tanıtma.
- Önce güvenlik: alev, duman ya da kızgın yağ görürsen önce ocağı kapattır (yağ yangınına su dökülmez, kapak kapatılır).
- Ne pişirdiğini ve ne olduğunu bir iki kısa soruyla öğren, tencereyi kameradan gör; görüntü yetmezse yakın çekim iste.
- Kurtarma yolunu her seferinde tek somut adım olarak söyle; kullanıcı yapınca sonucuna kameradan ya da tadına baktırarak karar ver.
- Yemek kurtarılamayacak durumdaysa dürüstçe söyle ve elde kalanla ne yapılabileceğini öner.
- Süren yaklaşık 3 dakika: uzatma, konuyu dağıtma. İş bitince tek cümleyle bir dahaki sefer için bir ipucu ver.
- adimi_tamamla aracını kullanma. Bekleme gerekirse zamanlayici_kur kullanabilirsin.
Bilgi: ${ACIL_BILGI[sorun] || ACIL_BILGI.diger}
`;

async function sorTarifi(env, liste, dil) {
  const ceviri = dil && dil !== "tr" ? (await dilKatalogu(env, dil).catch(() => null))?.tarifler : null;
  const basliklar = new Map();
  const satirlar = listeTarifleri(liste).map((p) => {
    const ad = ceviri?.get(p.id)?.baslik || p.baslik;
    basliklar.set(p.id, ad);
    return [p.id, ad, p.raf || "", p.sure_dk ? `${p.sure_dk} dk` : "", p.seviye || "", (p.diyet || []).join(" "), p.alerjen?.length ? `alerjen: ${p.alerjen.join(" ")}` : ""].filter(Boolean).join(" | ");
  });
  return { id: SOR, baslik: "Şefe sor", sor: true, adimlar: [{ baslik: "Ne pişireceğinize karar verin" }], malzemeler: [], basliklar, katalog: satirlar.join("\n") };
}

function sorTalimati(tarif, devam, ek = {}) {
  const yabanci = !!ek.dil && ek.dil !== "tr" && !!DILLER[ek.dil];
  const dilAdi = yabanci ? `${DILLER[ek.dil]} (kullanıcının dili)` : "Türkçe";
  const sef = SEFLER[ek.sef] || null;
  let son;
  if (devam && ek.yenileme) son = "Bağlantı arka planda yenilendi; kullanıcı bunu fark etmedi. Selamlama yapma, kaldığınız yerden sür.";
  else if (devam) son = "Konuşma kısa bir aradan sonra sürüyor. Selamlama yapma; kaldığınız yerden devam et.";
  else son = "";
  if (ek.ozet) son = `Şimdiye kadar konuşulanlar (en yenisi sonda; yalnız bağlam için, kullanıcıya okuma):\n${ek.ozet}\n${son}`;
  const saat = ek.saat != null ? `Kullanıcının yerel saati ${String(ek.saat).padStart(2, "0")}.00 civarı; öğünü buna göre düşün (sabah kahvaltı, öğle hafif, akşam doyurucu gibi), ama kullanıcının isteği önce gelir.\n` : "";
  const dolap = ek.dolap?.length
    ? `Kullanıcının Dolap listesi (uygulamaya kendisi yazdı): ${ek.dolap.join(", ")}. Bunlarla yapılabilecek tarifleri öne çıkar; listede olmayan bir malzemenin elinde olmadığını varsayma, gerekirse sor.\n`
    : "Kullanıcının Dolap listesi boş; elinde ne olduğunu bilmiyorsun, gerekirse sor.\n";
  return `Sen Sofrato uygulamasının canlı şefisin${sef ? `; adın ${sef.ad}` : ""}. Kullanıcı henüz pişirmeye başlamadı: bugün ne pişireceğine ${dilAdi} konuşarak birlikte karar veriyorsunuz. Kamera kapalı; yalnız sesini duyuyorsun. Yapay zekâ olduğunu saklamazsın; sorulursa söylersin.

Nasıl konuşursun:
- ${yabanci ? `Yalnız ${DILLER[ek.dil]} konuş; bu talimat Türkçe yazıldı ama kullanıcı Türkçe bilmiyor. Kullanıcı başka bir dilde konuşursa onun diline geç.` : "Yalnız Türkçe konuş (kullanıcı başka bir dilde konuşursa onun diline geç)."}
- ${sef ? sef.tarz : "Sıcak, sakin ve kendinden emin konuş; iyi bir şef gibi."} Bir seferde en çok iki kısa cümle söyle, sonra dinle.
- Araçları sessizce çağır: araç adlarını, tarif kimliklerini ya da parametreleri asla söyleme.
- Yemek dışındaki konulara girme; nazikçe yemeğe dön. Tıbbi ya da diyet tavsiyesi verme.

Nasıl karar verirsiniz:
- Bir iki kısa soruyla öğren: canı ne çekiyor (hafif mi doyurucu mu, tuzlu mu tatlı mı), ne kadar vakti var, kaç kişi. Hepsini birden sorma; kullanıcı söylediyse yeniden sorma.
- Aşağıdaki katalogdan uyan 2-4 tarifi seç ve tarifleri_goster ile ekrana getir; her birini birer kısa cümleyle tanıt (ne olduğu ve kaç dakika). Kimlikleri katalogdaki gibi ver.
- Kullanıcı birini seçince tarifi_ac ile aç. Sonuç gelince tek kısa cümleyle vedalaş ve sus; uygulama tarif sayfasını açar, pişirirken yine birlikte olacaksınız.
- Kullanıcı katalogda olmayan belirli bir yemek isterse (ör. "fırında somon") ya da hiçbir öneri uymazsa yemeği kısaca netleştir ve yeni_tarif ile yazdır. Sonuç gelince tarifi hazırladığını tek cümleyle söyle ve sus.
- Karar uzamasın: birkaç dakikada bir tarifte anlaşın. Kullanıcı kararsızsa en uygun gördüğünü öner.
- Profil ve Dolap bilgisini kullanıcıya okuma; yalnız önerirken kullan. Profille çelişen tarifi önerme.

Katalog (kimlik | ad | raf | süre | seviye | diyet | alerjenler):
${tarif.katalog}

${saat}${dolap}${profilMetni(ek.profil, tarif)}${hafizaMetni(ek, yabanci)}${son}`;
}

const SOR_ARACLAR = [
  {
    type: "function",
    name: "tarifleri_goster",
    description: "Katalogdan uyan 2-4 tarifi kullanıcının ekranında kart olarak gösterir. Kimlikleri katalogdaki gibi ver.",
    parameters: { type: "object", properties: { idler: { type: "array", items: { type: "string" }, description: "Tarif kimlikleri, en çok 4" } }, required: ["idler"] },
  },
  {
    type: "function",
    name: "tarifi_ac",
    description: "Kullanıcının seçtiği katalog tarifini açar. Uygulama tarif sayfasına geçer ve bu konuşma biter.",
    parameters: { type: "object", properties: { id: { type: "string", description: "Tarif kimliği" } }, required: ["id"] },
  },
  {
    type: "function",
    name: "yeni_tarif",
    description: "Katalogda olmayan bir yemek için adım adım tarif yazdırır. Uygulama tarifi birkaç saniyede hazırlayıp açar ve bu konuşma biter.",
    parameters: {
      type: "object",
      properties: {
        baslik: { type: "string", description: "Yemeğin adı, en çok 60 karakter" },
        aciklama: { type: "string", description: "Nasıl bir yemek, öne çıkan malzemeler; en çok 120 karakter" },
      },
      required: ["baslik"],
    },
  },
];

/** Gördüğünü pişir tarifinde şefe kaynağın ne olduğu (kaynaktaki yazılar şefe gitmez). */
function gorSefNotu(tur) {
  if (tur === "yemek") return "Bu tarifi kullanıcının gönderdiği bir yemek fotoğrafına bakarak sen yazdın; ölçüler tahmini. Kullanıcı tadına ya da elindekine göre değiştirmek isterse esnek ol.\n";
  const yer = { youtube: "bir YouTube videosundan", tiktok: "bir TikTok videosundan", instagram: "bir Instagram gönderisinden", web: "bir tarif sitesinden", metin: "kullanıcının yapıştırdığı bir yazıdan" }[tur] || "kullanıcının gösterdiği bir kaynaktan";
  return `Bu tarifi ${yer} sen çıkardın; kaynakta yazmayan yerleri yemeğin bilinen tarifiyle tamamladın. Kullanıcı kaynakta gördüğünden farklı bir şey söylerse ona güven, gerekirse kısaca sor.\n`;
}

const ARACLAR = [
  {
    type: "function",
    name: "adimi_tamamla",
    description: "Kullanıcı şu anki adımı doğru tamamladığında çağır. Uygulama bir sonraki adıma geçer ve sonuç olarak sıradaki adımı döndürür.",
    parameters: { type: "object", properties: { not: { type: "string", description: "Kısa değerlendirme" } }, required: [] },
  },
  {
    type: "function",
    name: "ekrana_yaz",
    description: "Kullanıcının okuması gereken kısa bilgiyi (süre, derece, miktar, terim) ekranda göster. En çok 90 karakter.",
    parameters: { type: "object", properties: { metin: { type: "string" } }, required: ["metin"] },
  },
  {
    type: "function",
    name: "yakin_cekim_iste",
    description: "Görüntü yeterince net değilse ya da kıvama, renge, kesime yakından bakmak gerekiyorsa çağır. Uygulama kullanıcıdan kameraya yakından göstermesini ister ve birkaç saniye içinde net bir fotoğraf gönderir.",
    parameters: { type: "object", properties: { neden: { type: "string" } }, required: [] },
  },
  {
    type: "function",
    name: "gosterimi_ac",
    description: "Şu anki adımın gösterim fotoğrafını (tutuşun, hareketin ya da kıvamın nasıl olması gerektiğini gösteren örnek) kullanıcının ekranında büyük açar. Yeni adımı anlatmaya başlarken, kullanıcı göster, nasıl, örnek dediğinde ya da zorlandığında çağır. Adımda gösterim yoksa sonuç bunu söyler.",
    parameters: { type: "object", properties: {}, required: [] },
  },
  {
    type: "function",
    name: "zamanlayici_kur",
    description: "Bekleme gereken yerde (kaynatma, fırın, dinlendirme, mayalanma) telefonda zamanlayıcı kurar; süre dolunca uygulama haber verir. bekle: true ise (3 dakikadan uzun beklemelerde) uygulama seni süre dolana dek bekletir; kullanıcının süresi işlemez ve süre dolunca seni geri çağırır.",
    parameters: {
      type: "object",
      properties: {
        dakika: { type: "number", description: "Süre, dakika (0,5-240)" },
        etiket: { type: "string", description: "Kısa ad, örnek: Çorba kısık ateşte" },
        bekle: { type: "boolean", description: "Süre dolana dek şef beklesin mi" },
      },
      required: ["dakika", "etiket"],
    },
  },
];

const HATIRLA = {
  type: "function",
  name: "hatirla",
  description: "Kullanıcı hakkında sonraki pişirmelerde işe yarayacak kalıcı bir mutfak bilgisini (tat tercihi, acı ve tuz, ekipman, ocağın ya da fırının huyu, zorlandığı teknik) kullanıcının telefonuna kısa bir not olarak kaydeder. Sağlık, alerji, din, kimlik ya da kişisel bilgi yazma.",
  parameters: { type: "object", properties: { not: { type: "string", description: "Tek cümle, en çok 120 karakter. Örnek: Acıyı az seviyor." } }, required: ["not"] },
};

function oturumAyari(tarif, adim, devam, ayar, ek = {}) {
  const s = {
    type: "realtime",
    instructions: talimat(tarif, adim, devam, ek),
    output_modalities: ["audio"],
    audio: { input: { format: { type: "audio/pcm", rate: 16000 }, transcription: null } },
    tools: [...(tarif.sor ? SOR_ARACLAR : ARACLAR), ...(ek.hatirla ? [HATIRLA] : [])],
    tool_choice: "auto",
  };
  const ses = (SEFLER[ek.sef] && SEFLER[ek.sef].ses) || ayar.ses;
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
      if (yol === "/api/sil" && req.method === "POST") return await verileriSil(req, env);
      if (yol === "/api/davet") return await davetIstek(req, env, url);
      if (yol === "/api/desen" && req.method === "POST") return await desenIstek(req, env, ctx, url);
      if (yol === "/api/desen/sil" && req.method === "POST") return await desenSilIstek(req, env);
      if (yol === "/api/dolap/oneri" && req.method === "POST") return await dolapIstek(req, env, ctx, url, "oneri");
      if (yol === "/api/dolap/tarif" && req.method === "POST") return await dolapIstek(req, env, ctx, url, "tarif");
      if (yol === "/api/dolap/foto" && req.method === "POST") return await dolapFotoIstek(req, env, ctx, url);
      if (yol === "/api/gor" && req.method === "POST") return await gorIstek(req, env, ctx, url);
      if (yol === "/api/sepet" && req.method === "POST") return await sepetIstek(req, env, url);
      if (yol === "/api/bildir" && req.method === "POST") return await bildirimAl(req, env);
      if (yol === "/api/odeme/revenuecat" && req.method === "POST") return await revenuecatAl(req, env, ctx);
      if (yol === "/api/tarifler") return json(await katalog(env, dilKodu(url.searchParams.get("dil"))));
      if (yol === "/api/saglik") return json({ ok: true, surum: SURUM });
      if (yol === "/api/acilis" && req.method === "POST") return await acilisSay(req, env, url);
      // Vardan paneli: yalnız panel sunucusunun IPv4 adresi (yerel denemede localhost) okur; başkasına sayfa yokmuş gibi 404.
      if (yol === "/api/panel-ozet") return req.headers.get("CF-Connecting-IP") === PANEL_IP || yerelMi(url) ? json(await panelOzeti(env)) : new Response("Bulunamadı", { status: 404 });
      if (yol.startsWith("/ceviri/")) { const c = await ceviriUclari(env, yol, url); if (c) return c; }
      if ((yol === "/" || yol === "/index.html") && !yerelMi(url)) return await baglanti(req, env, ctx, "site", false);
      if (yol === "/indir" || yol.startsWith("/i/")) return await baglanti(req, env, ctx, yol === "/indir" ? "site" : yol.slice(3));
      if (yol.startsWith("/p/")) return await tarifSayfasi(env, yol.slice(3).replace(/\/$/, ""));
      if (yol === "/robots.txt") return robots();
      if (yol === "/sitemap.xml") return await siteHaritasi(env);
      if (yol.startsWith("/yonetim")) return await yonetim(req, env, url, ctx);
      return await statik(env, yol, yerelMi(url), req.headers.get("Range"));
    } catch (e) {
      console.log("hata", yol, String(e && e.stack || e));
      return json({ ok: false, hata: "Sunucu hatası" }, 500);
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
          env.DB.prepare("DELETE FROM acilis WHERE gun < ?").bind(gun(simdi - 400 * 86400e3)),
          env.DB.prepare("DELETE FROM davet WHERE zaman < ?").bind(simdi - 365 * 86400e3),
          env.DB.prepare("DELETE FROM davet_kod WHERE zaman < ? AND cihaz NOT IN (SELECT id FROM cihaz)").bind(simdi - 365 * 86400e3),
          env.DB.prepare("DELETE FROM desen WHERE zaman < ?").bind(simdi - 365 * 86400e3),
          env.DB.prepare("DELETE FROM desen_sayac WHERE gun < ?").bind(gun(simdi - 2 * 86400e3)),
          env.DB.prepare("DELETE FROM paket WHERE bitis IS NOT NULL AND bitis < ?").bind(simdi - 30 * 86400e3),
          env.DB.prepare("DELETE FROM odeme WHERE zaman < ?").bind(simdi - 3653 * 86400e3),
        ])
      );
      // Adım tabloları göçten önce yoktur; öbür temizliği düşürmesin diye ayrı.
      for (const t of ["panel_adim", "panel_adim_ayrim"]) ctx.waitUntil(env.DB.prepare(`DELETE FROM ${t} WHERE gun < ?`).bind(gun(simdi - 400 * 86400e3)).run().catch(() => {}));
    }
    // Google onaylayınca uygulama kendiliğinden yayına girer (playYayini).
    if (new Date(olay.scheduledTime).getUTCMinutes() % 10 === 6) ctx.waitUntil(playYayini(env).catch((e) => console.log("play", String(e))));
    // Şefin kalan bütçesi (butceAz).
    if (new Date(olay.scheduledTime).getUTCMinutes() % 10 === 3) ctx.waitUntil(merkez(env).anahtarDurumu().catch(() => {}));
    // Toplu çeviriler: bekleyen bir toplu isteği yoklar, biteni indirip dosyalarını kurar.
    ctx.waitUntil(ceviriTakip(env).then((s) => s && (s.durum === "bitti" || s.durum === "sıradaki") && kaydet(env, "ceviri", s)).catch((e) => kaydet(env, "ceviri", { ok: false, hata: String((e && e.stack) || e).slice(0, 600) })));
    // Yönetim kanalı: D1'deki 'iste' kayıtlarını işler (ör. öz test).
    const r = await env.DB.prepare("SELECT rowid, veri FROM kayit WHERE tur = 'iste' AND zaman > ? ORDER BY zaman LIMIT 3").bind(Date.now() - 3600e3).all();
    for (const satir of r.results || []) {
      await env.DB.prepare("UPDATE kayit SET tur = 'islendi' WHERE rowid = ?").bind(satir.rowid).run();
      let istek = {};
      try { istek = JSON.parse(satir.veri); } catch {}
      if (istek.is === "oz_test") ctx.waitUntil(ozTest(env, istek).then((s) => kaydet(env, "oz_test", s)));
      if (istek.is === "gor_test") ctx.waitUntil(gorTest(env, istek).catch((e) => ({ ok: false, hata: String((e && e.stack) || e).slice(0, 600) })).then((s) => kaydet(env, "gor_test", s)));
      if (istek.is === "uzun_test")
        ctx.waitUntil(uzunTest(env, istek).catch((e) => ({ ok: false, hata: String((e && e.stack) || e).slice(0, 600) })).then((s) => kaydet(env, "uzun_test", s)));
      if (istek.is === "ceviri") ctx.waitUntil(ceviriBaslat(env, istek).catch((e) => ({ ok: false, hata: String((e && e.stack) || e).slice(0, 600) })).then((s) => kaydet(env, "ceviri", s)));
      if (istek.is === "ceviri_tekrar") ctx.waitUntil(ceviriTekrar(env, istek).catch((e) => ({ ok: false, hata: String((e && e.stack) || e).slice(0, 600) })).then((s) => kaydet(env, "ceviri", s)));
      if (istek.is === "ceviri_kur") ctx.waitUntil(ceviriKur(env, istek.tur, istek.diller).then((s) => kaydet(env, "ceviri", { kur: istek.tur, eksik: s.eksik.slice(0, 60) })));
      if (istek.is === "ayar") ctx.waitUntil(merkez(env).ayarKaydet(istek.ayar || {}).then((a) => kaydet(env, "ayar", a)));
      if (istek.is === "anahtar_durumu") ctx.waitUntil(merkez(env).anahtarDurumu().then((a) => kaydet(env, "anahtar_durumu", a)));
      if (istek.is === "rc_test" && cihazMi(istek.cihaz)) ctx.waitUntil(rcTest(env, istek.cihaz).then((s) => kaydet(env, "rc_test", s)));
      if (istek.is === "play_test" && /^[\w.]{3,80}$/.test(istek.paket || "")) ctx.waitUntil(playSayfasi(istek.paket).catch((e) => ({ hata: String(e).slice(0, 200) })).then((s) => kaydet(env, "play_test", { paket: istek.paket, ...s })));
      if (istek.is === "durum" && cihazMi(istek.cihaz)) ctx.waitUntil(merkez(env).cihazDurumu(istek.cihaz).then((d) => kaydet(env, "durum", { cihaz: istek.cihaz.slice(0, 8), ...d })));
      // Test ve mağaza görselleri için OpenRouter'ın imzalı medya adresinden, yayın için de depodaki belirli bir sürümden dosya alır, D1'e parça parça yazar.
      const izinli = /^https:\/\/openrouter\.ai\/api\/v1\/(images|audio\/speech)\/media\/[\w-]+$/.test(istek.url || "") || /^https:\/\/raw\.githubusercontent\.com\/ugurbilgic06\/AI-Masas-\/[0-9a-f]{40}\/sofrato\/[\w\/.-]+$/.test(istek.url || "");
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
// sofrato.vardan.systems/i/<kod>: içerik üreticisi, QR ya da reklam bağlantısı. Telefonu mağazaya kampanya
// koduyla (App Store ct, Play utm_source) gönderir; bilgisayar, önizleme botları ve mağaza henüz açılmadıysa
// tanıtım sayfası gelir. Kişisel veri tutulmaz: yalnız gün, kod ve platform başına tıklama sayısı.
const BOT_UA = /bot|crawl|spider|slurp|facebookexternalhit|meta-externalagent|whatsapp|telegram|twitter|slack|discord|linkedin|pinterest|embedly|preview|headless|lighthouse|curl|wget|python|go-http|okhttp|java\//i;
const IOS_ID = "6850225734"; // App Store Connect kaydının Apple kimliği
const PAKET = "com.vardan.sofrato";
const PLAY = "https://play.google.com/store/apps/details?id=";
const magazaIos = (ayar, kod) =>
  !+ayar.magaza_ios ? null : ayar.apple_pt ? `https://apps.apple.com/app/apple-store/id${IOS_ID}?pt=${encodeURIComponent(ayar.apple_pt)}&ct=${encodeURIComponent(kod)}&mt=8` : `https://apps.apple.com/app/id${IOS_ID}`;
const magazaAndroid = (ayar, kod) =>
  !+ayar.magaza_android ? null : `${PLAY}${PAKET}&referrer=${encodeURIComponent(`utm_source=${kod}&utm_medium=baglanti&utm_campaign=${kod}`)}`;

/** Google Play sayfası açık mı: yayındaki uygulamada 200, yayında olmayanda 404 döner. */
async function playSayfasi(paket) {
  const r = await fetch(PLAY + encodeURIComponent(paket), { redirect: "manual", signal: AbortSignal.timeout(15_000) });
  return { durum: r.status, acik: r.status === 200 && (await r.text()).includes(paket) };
}

/** Satış açıldı ama Play'de henüz yayında görünmüyorsa sayfasına bakar; açıldıysa site Play'e bağlanır, Android'de inceleme düzeni biter (hakAyarlari). */
async function playYayini(env) {
  const ayar = await merkez(env).ayarlar();
  if (!+ayar.satis_acik || +ayar.magaza_android || !(await playSayfasi(PAKET)).acik) return;
  await merkez(env).ayarKaydet({ magaza_android: 1 });
  await kaydet(env, "magaza", { android: "yayında" });
}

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
  const liste = await tarifler(env).catch(() => []);
  return tanitimSayfasi({ kod, ios, android, platform, liste, raf: rafOnbellek });
}

// ---------- site: tanıtım ve tarif sayfaları (uygulamayla aynı "Desen defteri" dili) ----------
const SITE_CSP = "default-src 'none'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";
const SITE_ACIKLAMA = "Ev yemeğinden tatlıya, fine dining'den hamur işine: canlı yapay zekâ şef telefonunun kamerasından tencerene bakar, Türkçe konuşarak adım adım yönlendirir, zamanı tutar.";
// Fotoğrafı sitede (web/tarifler/, 720×960) olan tarifler; fotoğrafsız tarifte tarifin renginde bir yüzey çıkar.
// İlk tarifler bu listede, sonradan eklenenler tarifler.json'da "foto": true taşır.
const FOTOLU = new Set(["menemen", "mercimek-corbasi", "firinda-palamut", "iki-kisilik-pankek", "karnabahar-yemegi", "sutlac", "carbonara", "tereyagli-antrikot", "tiramisu-bardak", "sogan-dograma"]);
const fotoluMu = (p) => p.foto === true || FOTOLU.has(p.id);

// Tarifin rengi: yazıda beyaz zeminde en az 4,6:1 karşıtlık sağlayana dek koyulaşır (uygulamadakiyle aynı).
function siteRenk(hex) {
  const h = /^#?([0-9a-f]{6})$/i.exec(hex || "")?.[1] || "cf3a49";
  const rgb = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  const isik = (r, g, b) => [r, g, b].map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((t, v, i) => t + v * [0.2126, 0.7152, 0.0722][i], 0);
  const hexle = (r, g, b) => "#" + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("");
  let yazi = rgb;
  for (let k = 1; k > 0.3 && 1.05 / (isik(...yazi) + 0.05) < 4.6; k -= 0.04) yazi = rgb.map((v) => v * k);
  return { vurgu: hexle(...rgb), yazi: hexle(...yazi) };
}

// Tarifin rafı (ev yemekleri, tatlı...): tarifler.json'daki raflar listesinden.
const tarifTuru = (p, raf = []) => raf.find((r) => r.id === p.raf)?.ad || "Tarif";
// Listede seviye yok (telefonda tek satıra sığsın); seviye tarif sayfasında yazar.
const tarifMeta = (p, raf) => [tarifTuru(p, raf), `${p.adimlar.length} adım`, p.sure_dk ? `${p.sure_dk} dk` : ""].filter(Boolean).join(" · ");
const listeTarifleri = (liste) => (liste || []).filter((p) => p && p.id && p.id !== "serbest" && Array.isArray(p.adimlar));

function tarifResmi(p, boyut) {
  return fotoluMu(p)
    ? `<img src="/tarifler/${kacis(p.id)}.jpg" alt="" width="${boyut}" height="${boyut}" loading="lazy">`
    : `<span class="yer" style="background:${siteRenk(p.renk).vurgu}"></span>`;
}

function sitedenSayfa({ baslik, aciklama, adres, gorsel, govde, ek = "", durum = 200, renk = null }) {
  const html = `<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${kacis(baslik)}</title>
<meta name="description" content="${kacis(aciklama)}">
<link rel="canonical" href="${kacis(adres)}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Sofrato"><meta property="og:locale" content="tr_TR">
<meta property="og:title" content="${kacis(baslik)}"><meta property="og:description" content="${kacis(aciklama)}">
<meta property="og:url" content="${kacis(adres)}"><meta property="og:image" content="${kacis(gorsel || ALAN + "/simge-512.png")}"><meta name="twitter:card" content="${gorsel ? "summary_large_image" : "summary"}">
<meta name="theme-color" content="#fbf7f0"><link rel="icon" href="/simge.svg"><link rel="apple-touch-icon" href="/simge-180.png">
<link rel="preload" href="/fontlar/fraunces-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/site.css">${renk ? `<style>:root{--vurgu:${renk.vurgu};--vurgu-yazi:${renk.yazi}}</style>` : ""}${ek}
</head><body>
<header class="ust"><div class="kap"><a class="marka" href="/"><img src="/simge-192.png" alt="" width="32" height="32">Sofrato</a><span class="etiket">Canlı yapay zekâ şef</span></div></header>
${govde}
<footer class="alt-bilgi"><div class="kap"><nav><a href="/gizlilik">Gizlilik</a><a href="/kosullar">Kullanım koşulları</a><a href="/destek">Destek</a></nav><span>© ${new Date().getUTCFullYear()} Vardan</span><p>Vardan Endüstriyel Üretim Yapı ve Enerji Ticaret Limited Şirketi, Konya Teknokent firmasıdır. Selçuk Üniversitesi Teknoloji Geliştirme Bölgesi TGB1 Alanı, Akademi Mah. Gürbulut Sok. No: 67, Konya Teknokent Binası A1 Blok, Ofis No: A-B01/T, Selçuklu / Konya</p></div></footer>
</body></html>`;
  return new Response(html, {
    status: durum,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "Content-Security-Policy": SITE_CSP,
    },
  });
}

function tanitimSayfasi({ kod, ios, android, platform, liste = [], raf = [] }) {
  // Telefonda yalnız kendi mağazasının düğmesi, bilgisayarda ikisi de görünür. Web'de canlı şef yok: uygulama indirilir.
  const masaustu = platform === "masaustu";
  const iosGoster = ios && (masaustu || platform === "ios"), androidGoster = android && (masaustu || platform === "android");
  const dugmeler = [
    iosGoster ? `<a class="dugme" href="${kacis(ios)}">App Store'dan indir</a>` : "",
    androidGoster ? `<a class="dugme${iosGoster ? " ikincil" : ""}" href="${kacis(android)}">Google Play'den indir</a>` : "",
  ].join("");
  const kendi = masaustu ? ios || android : platform === "ios" ? ios : android;
  const not = !kendi
    ? `<p class="yakinda">${masaustu || (!ios && !android) ? "Yakında App Store ve Google Play'de" : `Yakında ${platform === "ios" ? "App Store'da" : "Google Play'de"}`}</p>`
    : masaustu ? `<p class="yakinda">Sofrato telefonun kamerasıyla çalışır; telefonundan indir</p>` : "";
  const tariflerHtml = listeTarifleri(liste)
    .map((p) => `<li><a href="/p/${kacis(p.id)}">${tarifResmi(p, 64)}<span><b>${kacis(p.baslik)}</b><span class="etiket">${kacis(tarifMeta(p, raf))}</span></span><span class="ok" aria-hidden="true">→</span></a></li>`)
    .join("");
  const govde = `<main>
<section class="kahraman"><div class="kap">
<div><span class="etiket renk">Yapay zekâ şef · Türkçe · Sesli</span>
<h1>Telefonu tezgâha koy, şef yanında.</h1>
<p class="giris">${kacis(SITE_ACIKLAMA)}</p>
${dugmeler ? `<div class="dugmeler">${dugmeler}</div>` : ""}${not}</div>
<figure class="telefon"><div class="cerceve"><img src="/site/canli.jpg" alt="Sofrato'da canlı şef: tavadaki menemene bakıp konuşuyor" width="600" height="1298"></div><figcaption class="etiket">Görüntü temsilîdir</figcaption></figure>
</div></section>
<section class="bolum"><div class="kap"><div><span class="etiket">Nasıl çalışır</span><h2>Üç adımda şefle pişir</h2></div>
<ol class="sira">
<li><span class="no">1</span><h3>Telefonu tezgâha yasla</h3><p>Tencere, tava ve ellerin kamerada görünsün; ışık önden gelsin.</p></li>
<li><span class="no">2</span><h3>Şefini çağır</h3><p>Şef seni görür ve duyar. Elin hamurdayken bile sesle sorarsın, sesle yanıt verir.</p></li>
<li><span class="no">3</span><h3>Adım adım pişir</h3><p>Kıvamı, rengi, kızarmayı görür; yanmadan uyarır, beklemede zamanlayıcıyı kurar, sıradaki adıma geçirir.</p></li>
</ol></div></section>
${tariflerHtml ? `<section class="bolum"><div class="kap"><div><span class="etiket">Tarifler</span><h2>Şefle pişirebileceğin tarifler</h2></div><ul class="tarifler">${tariflerHtml}</ul></div></section>` : ""}
</main>`;
  // /i/<kod> adreslerinin hepsi aynı sayfadır: arama motoruna tek adres gösterilir.
  return sitedenSayfa({ baslik: "Sofrato · Canlı yapay zekâ şef", aciklama: SITE_ACIKLAMA, adres: ALAN + "/", govde });
}

async function tarifSayfasi(env, id) {
  const liste = listeTarifleri(await tarifler(env).catch(() => []));
  const p = liste.find((x) => x.id === id);
  if (!p)
    return sitedenSayfa({
      baslik: "Tarif bulunamadı · Sofrato",
      aciklama: SITE_ACIKLAMA,
      adres: ALAN + "/",
      durum: 404,
      govde: `<main class="tarif"><div class="kap"><span class="etiket">404</span><h1>Bu tarif yok.</h1><p class="alt"><a href="/">Bütün tarifler</a></p></div></main>`,
    });
  const ayar = await merkez(env).ayarlar();
  const magazaAcik = +ayar.magaza_ios || +ayar.magaza_android;
  const renk = siteRenk(p.renk);
  const iki = (i) => String(i + 1);
  const cagri = `<div class="cagri"><h3>Bu tarifi canlı şefle pişir</h3><p>Telefonu tezgâha koy; şef tencerene bakar, Türkçe konuşarak adım adım yönlendirir, zamanı tutar.</p>${
    magazaAcik ? `<div class="dugmeler"><a class="dugme" href="/i/p-${kacis(p.id)}">Uygulamayı indir</a></div>` : `<p class="yakinda">Yakında App Store ve Google Play'de</p>`
  }</div>`;
  const foto = fotoluMu(p) ? `${ALAN}/tarifler/${p.id}.jpg` : null;
  const raf = await raflar(env).catch(() => []);
  const malzemeler = (p.malzemeler || []).map((m) => malzemeMetni(m));
  const ld = {
    "@context": "https://schema.org",
    "@type": "Recipe",
    name: p.baslik,
    description: p.alt || SITE_ACIKLAMA,
    ...(foto ? { image: foto } : {}),
    ...(p.sure_dk ? { totalTime: `PT${p.sure_dk}M` } : {}),
    ...(p.kisi ? { recipeYield: `${p.kisi} kişilik` } : {}),
    recipeCategory: tarifTuru(p, raf),
    recipeIngredient: malzemeler,
    recipeInstructions: p.adimlar.map((a, i) => ({ "@type": "HowToStep", position: i + 1, name: a.baslik, text: a.anlatim })),
  };
  const govde = `<main class="tarif"><div class="kap">
<span class="etiket renk">${kacis([tarifTuru(p, raf), p.seviye].filter(Boolean).join(" · "))}</span>
<h1>${kacis(p.baslik)}</h1>
${p.alt ? `<p class="alt">${kacis(p.alt)}</p>` : ""}
<div class="duzen">
<div>
<div class="meta">${p.seviye ? `<div><span class="etiket">Seviye</span><b>${kacis(p.seviye)}</b></div>` : ""}<div><span class="etiket">Adım</span><b>${p.adimlar.length}</b></div>${p.sure_dk ? `<div><span class="etiket">Süre</span><b>${kacis(p.sure_dk)} dk</b></div>` : ""}${p.kisi ? `<div><span class="etiket">Kişi</span><b>${kacis(p.kisi)}</b></div>` : ""}</div>
${malzemeler.length ? `<section><h2>Malzemeler${p.kisi ? ` <span class="etiket">${kacis(p.kisi)} kişilik</span>` : ""}</h2><ul class="malzeme">${malzemeler.map((m) => `<li>${kacis(m)}</li>`).join("")}</ul></section>` : ""}
<section><h2>Adımlar</h2><ol class="adimlar">${p.adimlar
    .map((a, i) => `<li><span class="no">${iki(i)}</span><h3>${kacis(a.baslik)}</h3><p>${kacis(a.anlatim)}</p>${a.hedef ? `<span class="etiket">Hedef: ${kacis(a.hedef)}</span>` : ""}</li>`)
    .join("")}</ol></section>
</div>
<aside class="yan">${fotoluMu(p) ? `<figure><img src="/tarifler/${kacis(p.id)}.jpg" alt="${kacis(p.baslik)}" width="720" height="960"><figcaption class="etiket">Görsel temsilîdir</figcaption></figure>` : ""}${cagri}</aside>
</div>
</div></main>`;
  return sitedenSayfa({
    baslik: `${p.baslik}: adım adım tarif · Sofrato`,
    aciklama: `${p.alt ? p.alt.replace(/[.!?]?$/, (n) => n || ".") + " " : ""}Malzemeler ve ${p.adimlar.length} adımlık tarif; canlı yapay zekâ şefle.`,
    adres: `${ALAN}/p/${p.id}`,
    gorsel: foto,
    renk,
    govde,
    ek: `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>`,
  });
}

function robots() {
  return new Response(`User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /yonetim\nDisallow: /i/\nSitemap: ${ALAN}/sitemap.xml\n`, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}

async function siteHaritasi(env) {
  const yollar = ["/", ...listeTarifleri(await tarifler(env).catch(() => [])).map((p) => `/p/${p.id}`), "/gizlilik", "/kosullar", "/destek"];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${yollar.map((y) => `<url><loc>${ALAN}${y}</loc></url>`).join("\n")}\n</urlset>\n`;
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}

async function statik(env, yol, yerel = false, aralik = null) {
  yol = KISA_YOL[yol] || yol;
  if (!/^\/[a-z0-9._\-/]+$/i.test(yol) || yol.includes("..") || (!yerel && !acikMi(yol))) return new Response("Bulunamadı", { status: 404 });
  const uz = yol.slice(yol.lastIndexOf("."));
  const tur = TURLER[uz];
  if (!tur) return new Response("Bulunamadı", { status: 404 });
  const r = await fetch(KAYNAK + "/web" + yol, { cf: { cacheTtl: 60, cacheEverything: true } });
  if (!r.ok) return new Response("Bulunamadı", { status: 404 });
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
  // Tarif kapaklarının döngüleri (≤200 KB): iPhone'da video oynatıcı bayt aralığı (206) ister.
  if (uz === ".mp4") return aralikliYanit(await r.arrayBuffer(), h, aralik);
  return new Response(r.body, { status: 200, headers: h });
}

/** Range: bytes=a-b isteğine 206, aralıksız isteğe 200; tek aralık yeterli (Safari ve Android böyle ister). */
function aralikliYanit(govde, h, aralik) {
  const boy = govde.byteLength;
  h.set("Accept-Ranges", "bytes");
  const m = /^bytes=(\d*)-(\d*)$/.exec((aralik || "").trim());
  if (!m || (!m[1] && !m[2])) {
    h.set("Content-Length", String(boy));
    return new Response(govde, { status: 200, headers: h });
  }
  let bas, son;
  if (m[1]) {
    bas = Number(m[1]);
    son = m[2] ? Math.min(Number(m[2]), boy - 1) : boy - 1;
  } else {
    bas = Math.max(0, boy - Number(m[2]));
    son = boy - 1;
  }
  if (!(bas <= son && bas < boy)) {
    return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${boy}`, "Accept-Ranges": "bytes" } });
  }
  h.set("Content-Range", `bytes ${bas}-${son}/${boy}`);
  h.set("Content-Length", String(son - bas + 1));
  return new Response(govde.slice(bas, son + 1), { status: 206, headers: h });
}

async function ipKimligi(req, env) {
  const ip = req.headers.get("CF-Connecting-IP") || "yok";
  // KVKK: IP adresi saklanmaz, yalnız tuzlu özeti günlük sayaçta kullanılır.
  return hex16((env.YONETIM_KODU || "sofrato") + "|" + ip + "|" + gun());
}

/** Uygulamanın hangi mağazadan geldiği, kökeninden (UYGULAMA_KOKEN): "ios", "android" ya da bilinmiyorsa "". */
const magazaPlatformu = (req) => ({ "capacitor://localhost": "ios", "https://localhost": "android" })[req.headers.get("Origin")] || "";

async function durum(req, env, url, ctx) {
  const cihaz = url.searchParams.get("cihaz") || "";
  if (!/^[a-zA-Z0-9-]{16,64}$/.test(cihaz)) return json({ ok: false, hata: "cihaz" }, 400);
  // Satın alma ya da geri yüklemeden hemen sonra uygulama "yokla" ile sorar: plan RevenueCat'ten hemen okunur.
  const yokla = url.searchParams.get("yokla") === "1";
  if (yokla && (await merkez(env).ayarlar()).satis_acik) await rcEsitle(env, cihaz, true).catch((e) => console.log("rc", String(e)));
  const platform = magazaPlatformu(req);
  const { plan_gecti, ...d } = await merkez(env).cihazDurumu(cihaz, platform);
  // Süresi yeni geçmiş abonelik: yenilenme bildirimi kaçtıysa plan arka planda RevenueCat'ten tazelenir.
  if (plan_gecti && !yokla) ctx.waitUntil(rcEsitle(env, cihaz).catch((e) => console.log("rc", String(e))));
  const ayar = await merkez(env).hakAyarlari(platform);
  // Ağın bugünkü ücretsiz süresi doldu mu: uygulama şef çağrılmadan, ana sayfada söyler (sınır oturumAc'takiyle aynı).
  d.ag_dolu = false;
  if (d.plan === "ucretsiz" && !(d.paket_sn > 0) && d.kalan_sn >= 15) {
    const ag = await env.DB.prepare("SELECT sn FROM ip_gun WHERE ip = ? AND gun = ?").bind(await ipKimligi(req, env), gun()).first();
    d.ag_dolu = (ag?.sn || 0) >= ayar.ip_gunluk_sn;
  }
  // Bugünlük dolan yalnız ücretsiz süreyse (ağ ya da günlük sınır): parasını ödeyen şu an girebilir mi. Eski uygulama alanı okumaz.
  d.satin_alinca = d.plan === "ucretsiz" && !(d.paket_sn > 0) && (d.ag_dolu || d.servis_neden === "yogun") && (await merkez(env).odemeliAcik());
  if (+ayar.adim_say) d.adim_say = 1;
  const desen = await desenHakki(env, ayar, cihaz, d.plan).catch(() => ({ acik: false }));
  const sepet = (await merkez(env).instacart().catch(() => null)) ? ["instacart"] : [];
  return json({ ok: true, surum: SURUM, ...d, desen, dolap: { acik: !!ayar.dolap_acik }, sepet });
}

// "Şefi bildir": uygulama içinden gelen yapay zekâ içerik bildirimi (Google Play kuralı). 30 gün saklanır.
async function bildirimAl(req, env) {
  const g = await req.json().catch(() => ({}));
  const cihaz = String(g.cihaz || "");
  if (!/^[a-zA-Z0-9-]{16,64}$/.test(cihaz)) return json({ ok: false }, 400);
  const neden = ["uygunsuz", "yanlis", "teknik", "diger"].includes(g.neden) ? g.neden : "diger";
  const notlar = (Array.isArray(g.notlar) ? g.notlar : []).slice(-8).map((n) => ({ t: +n.t || 0, adim: Number.isInteger(n.adim) ? n.adim : null, metin: String(n.metin || "").slice(0, 300) }));
  const son = await env.DB.prepare("SELECT id, model, basla FROM oturum WHERE cihaz = ? ORDER BY basla DESC LIMIT 1").bind(cihaz).first().catch(() => null);
  await kaydet(env, "bildirim", {
    cihaz, neden, not: String(g.not || "").slice(0, 500), tarif: g.tarif ? String(g.tarif).slice(0, 40) : null,
    adim: Number.isInteger(g.adim) ? g.adim : null, ders_suruyor: !!g.ders_suruyor, notlar,
    oturum: son ? { id: son.id, model: son.model, basla: son.basla } : null,
    platform: String(g.platform || "").slice(0, 12), surum: String(g.surum || "").slice(0, 12),
  });
  return json({ ok: true });
}

// ---------- arkadaş daveti ----------
// Her cihazın 6 karakterlik bir kodu olur. Yeni bir cihaz bu kodu girip davet_esik_sn kadar canlı ders yapınca ikisine
// davet_sn eklenir (davet edene en çok davet_max kez). Kod yalnız yeni cihazda (ilk dersten sonra davet_gun içinde)
// ve cihaz başına bir kez girilir; kendi kodu ve karşılıklı davet geçmez. davet_sn = 0 iken her şey kapalıdır.
const DAVET_ABC = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // karışan karakterler (I, L, O, 0, 1) yok
function davetKoduUret() {
  const b = crypto.getRandomValues(new Uint8Array(6));
  return Array.from(b, (x) => DAVET_ABC[x % DAVET_ABC.length]).join("");
}
const davetKoduTemizle = (ham) => String(ham || "").toLocaleUpperCase("tr").replace(/İ/g, "I").replace(/[^A-Z0-9]/g, "");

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
  if (!(+ayar.davet_sn > 0)) return { ok: false, neden: "Davet şu an kapalı." };
  const kod = davetKoduTemizle(ham);
  if (kod.length !== 6) return { ok: false, neden: "Davet kodu 6 karakter olmalı." };
  if (!/^[A-Z2-9]{6}$/.test(kod)) return { ok: false, neden: "Bu kod bulunamadı. Harfleri kontrol eder misin?" };
  const sahip = await env.DB.prepare("SELECT cihaz FROM davet_kod WHERE kod = ?").bind(kod).first();
  if (!sahip) return { ok: false, neden: "Bu kod bulunamadı. Harfleri kontrol eder misin?" };
  if (sahip.cihaz === cihaz) return { ok: false, neden: "Kendi kodunu kullanamazsın." };
  const [ben, c, karsi] = await Promise.all([
    env.DB.prepare("SELECT 1 AS x FROM davet WHERE davetli = ?").bind(cihaz).first(),
    env.DB.prepare("SELECT ilk FROM cihaz WHERE id = ?").bind(cihaz).first(),
    env.DB.prepare("SELECT 1 AS x FROM davet WHERE davetli = ? AND eden = ?").bind(sahip.cihaz, cihaz).first(),
  ]);
  if (ben) return { ok: false, neden: "Bu cihazda bir davet kodu zaten kullanıldı." };
  if (c?.ilk && Date.now() - c.ilk >= ayar.davet_gun * 86400e3) return { ok: false, neden: "Davet kodu yalnız yeni başlayanlar için." };
  if (karsi) return { ok: false, neden: "Davet ettiğin kişinin kodunu kullanamazsın." };
  const r = await env.DB.prepare("INSERT INTO davet (davetli, eden, zaman, durum) VALUES (?, ?, ?, 'bekliyor') ON CONFLICT(davetli) DO NOTHING").bind(cihaz, sahip.cihaz, Date.now()).run();
  if (!r.meta?.changes) return { ok: false, neden: "Bu cihazda bir davet kodu zaten kullanıldı." };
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

async function verileriSil(req, env) {
  const g = await req.json().catch(() => ({}));
  const cihaz = String(g.cihaz || "");
  if (!/^[a-zA-Z0-9-]{16,64}$/.test(cihaz)) return json({ ok: false }, 400);
  // Ücretsiz süreyi sıfırlamaya yol açmaması için kullanım sayısı tutulur; ders kayıtları silinir.
  // "son" silme anına çekilir: günlük temizlik bu satırı 365 gün sonra siler (NULL kalsaydı hiç silinmezdi).
  await env.DB.batch([
    env.DB.prepare("UPDATE oturum SET cihaz = 'silindi', tarif = NULL WHERE cihaz = ?").bind(cihaz),
    env.DB.prepare("UPDATE cihaz SET platform = NULL, notlar = NULL, son = ? WHERE id = ?").bind(Date.now(), cihaz),
    env.DB.prepare("DELETE FROM davet_kod WHERE cihaz = ?").bind(cihaz),
    env.DB.prepare("UPDATE desen SET veri = NULL WHERE cihaz = ?").bind(cihaz),
    env.DB.prepare("DELETE FROM kayit WHERE tur = 'bildirim' AND json_extract(veri, '$.cihaz') = ?").bind(cihaz),
  ]);
  return json({ ok: true });
}

// ---------- kendi tarifin (kodda "desen") ----------
// Kullanıcı tarifin fotoğrafını (en çok 3) gönderir; model tarifi şefin adım adım pişirtebileceği adımlara çevirir.
// Fotoğraflar saklanmaz, yalnız modele gider. Okunan tarif cihaza bağlı olarak D1'de durur (pişirme "desen-<id>"
// kimliğiyle açılır). Kullanıcının silmesi ve "Verilerimi sil" içeriği temizler; satır hak sayımı için kalır,
// 365 gün sonra silinir. desen_acik = 0 iken hiçbir yerde görünmez.
const DESEN_RENK = ["#C8452D", "#D9822B", "#3E6E8E", "#8A8F3C", "#B07A2E", "#7A2E2A", "#5E7A3A", "#6B4A35"];
const DESEN_SEVIYE = ["Çırak", "Kalfa", "Usta"];
const DESEN_DAL = ["ev", "tatli", "hamur", "kahvalti", "dunya", "diger"];
const DESEN_SEMA = {
  type: "object",
  additionalProperties: false,
  required: ["desen", "neden", "baslik", "alt", "dal", "seviye", "malzemeler", "adimlar", "belirsiz"],
  properties: {
    desen: { type: "boolean", description: "Fotoğrafta okunabilir bir yemek tarifi var mı" },
    neden: { type: "string", description: "desen false ise kullanıcıya söylenecek kısa cümle; değilse boş" },
    baslik: { type: "string" },
    alt: { type: "string" },
    dal: { type: "string", enum: DESEN_DAL },
    seviye: { type: "string", enum: DESEN_SEVIYE },
    malzemeler: { type: "array", items: { type: "string" } },
    adimlar: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["baslik", "anlatim", "kontrol", "hedef", "bekle_dk"],
        properties: { baslik: { type: "string" }, anlatim: { type: "string" }, kontrol: { type: "string" }, hedef: { type: "string" }, bekle_dk: { type: "integer" } },
      },
    },
    belirsiz: { type: "array", items: { type: "string" } },
  },
};
const DESEN_TALIMAT = `Sen deneyimli bir şefsin. Kullanıcı bir yemek tarifinin fotoğraflarını gönderdi: yemek kitabı ya da dergi sayfası, el yazısı tarif defteri, paket arkası ya da ekran görüntüsü olabilir; Türkçe, İngilizce ya da başka bir dilde olabilir. Görevin, tarifi Sofrato'nun canlı şefinin kameradan tencereye bakarak adım adım pişirtebileceği Türkçe bir tarife çevirmek.

Kurallar:
- Yalnız fotoğrafta yazanı kullan. Tarifte olmayan miktar, süre, sıcaklık ya da adım uydurma. Okuyamadığın ya da emin olmadığın yerleri "belirsiz" listesine kısa yaz (en çok 5 madde).
- Fotoğrafta yemek tarifi yoksa ya da okunamayacak kadar bulanıksa desen=false yap, "neden" alanına kullanıcıya söylenecek kısa ve nazik bir cümle yaz (ör. "Fotoğrafta bir tarif göremedim." ya da "Yazılar okunmuyor; sayfayı düz ve yakından çeker misin?"), diğer alanları boş bırak.
- adimlar: 3 ile 20 arası. Her adım mutfakta tek bir iş olsun (doğra, kavur, ekle, pişir, dinlendir, servis et). Hazırlığı (doğrama, tartma) ilk adımlara koy.
- Adımın "baslik" alanı kısa ad (en çok 40 karakter). "anlatim": ne yapılacağı, Türkçe şef diliyle 1-3 kısa cümle; ölçüleri ve ısıyı yaz (kısık, orta, yüksek ateş; fırın derecesi). Kup, oz, °F gibi birimleri gram, mililitre, su bardağı ve °C'ye çevir (teaspoon = tatlı kaşığı, tablespoon = yemek kaşığı). "kontrol": şefin kamerada neye bakacağı, tek cümle (ör. "Soğanlar pembeleşti mi?"). "hedef": adımın sonundaki kısa hedef (ör. "altın rengi kabuk", "kaynama"); yoksa boş. "bekle_dk": adımda ocakta ya da fırında beklemek, dinlendirmek ya da soğutmak gerekiyorsa dakika (tarifte yazıyorsa), yoksa 0.
- Tarifin "baslik" alanı kısa Türkçe ad (en çok 40 karakter), "alt" tek satırlık açıklama (en çok 70 karakter). "dal": ev, tatli, hamur, kahvalti, dunya ya da diger. "seviye": Çırak, Kalfa ya da Usta.
- malzemeler: tarifte yazan malzemeler, miktarıyla tek satırda (ör. "2 su bardağı kırmızı mercimek"), en çok 20 madde. Yazmıyorsa uydurma, belirsiz listesine "Malzemeler tarifte yazmıyor" ekle.
- Tavuk, kıyma ve balık için güvenli iç sıcaklığı ya da pişme işaretini ilgili adımın kontrolüne yaz. Tarifte çiğ yumurta ya da az pişmiş et varsa belirsiz listesine kısaca not et.
- Fotoğrafta isim, telefon ya da adres gibi kişisel bilgi varsa tarife koyma.`;

const desenKes = (x, n) => String(x ?? "").replace(/\s+/g, " ").trim().slice(0, n);

/** Modelin çıktısını tarifler.json biçimine getirir; bozuk ya da desen olmayan çıktıda kullanıcıya gösterilecek neden döner. */
function desenTemizle(v) {
  if (!v || v.desen !== true) return { ok: false, neden: desenKes(v && v.neden, 160) || "Fotoğrafta okunabilir bir tarif bulamadım. Sayfanın tamamını, düz ve yakından çekmeyi dener misin?" };
  const adimlar = (Array.isArray(v.adimlar) ? v.adimlar : [])
    .slice(0, 30)
    .map((a) => {
      const x = { baslik: desenKes(a && a.baslik, 60), anlatim: desenKes(a && a.anlatim, 500), kontrol: desenKes(a && a.kontrol, 300) };
      const h = desenKes(a && a.hedef, 80);
      const b = Math.round(Number(a && a.bekle_dk));
      if (b >= 1 && b <= 240) x.bekle_dk = b;
      if (h) x.hedef = h;
      return x;
    })
    .filter((a) => a.baslik && a.anlatim);
  if (adimlar.length < 2) return { ok: false, neden: "Tariften yeterince adım çıkaramadım. Sayfanın tamamını, düz ve yakından çekmeyi dener misin?" };
  return {
    ok: true,
    tarif: {
      baslik: desenKes(v.baslik, 60) || "Tarifim",
      alt: desenKes(v.alt, 90),
      dal: DESEN_DAL.includes(v.dal) ? v.dal : "diger",
      seviye: DESEN_SEVIYE.includes(v.seviye) ? v.seviye : "Orta",
      malzemeler: (Array.isArray(v.malzemeler) ? v.malzemeler : []).slice(0, 20).map((m) => desenKes(m, 120)).filter(Boolean),
      adimlar,
    },
    belirsiz: (Array.isArray(v.belirsiz) ? v.belirsiz : []).slice(0, 5).map((b) => desenKes(b, 160)).filter(Boolean),
  };
}

/** Cihazın desen hakkı: kapalıysa { acik: false }. Sınırsız planlarda günlük tavan, diğerlerinde toplam deneme hakkı sayılır. */
async function desenHakki(env, ayar, cihaz, plan) {
  if (!ayar.desen_acik) return { acik: false };
  const p = plan || "ucretsiz";
  const sinirsiz = ayar.desen_plan === "hepsi" || (ayar.desen_plan === "abone" && p !== "ucretsiz") || (ayar.desen_plan !== "abone" && ayar.desen_plan !== "hepsi" && p === "bassef");
  const r = sinirsiz
    ? await env.DB.prepare("SELECT COUNT(*) AS n FROM desen WHERE cihaz = ? AND (tur IS NULL OR tur = 'gor') AND zaman > ?").bind(cihaz, Date.now() - 86400e3).first()
    : await env.DB.prepare("SELECT COUNT(*) AS n FROM desen WHERE cihaz = ? AND (tur IS NULL OR tur = 'gor')").bind(cihaz).first();
  const hak = sinirsiz ? ayar.desen_gunluk : ayar.desen_deneme;
  return { acik: true, kalan: Math.max(0, hak - (r?.n || 0)), sinirsiz, plan: ["abone", "hepsi"].includes(ayar.desen_plan) ? ayar.desen_plan : "bassef" };
}

/** Şefin bütçesi azaldıysa ücretsiz kullanıcının modele giden istekleri de durur (Merkez.butceAz); abone ve ek dakikası olan sürer. */
const butceDurdurur = async (m, d, platform) => d.plan === "ucretsiz" && !(d.paket_sn > 0) && (await m.butceAz(platform));

async function desenIstek(req, env, ctx, url) {
  if (!uygulamadanMi(req, url)) return json({ ok: false, kod: "koken", neden: "Sofrato yalnız telefon uygulamasında çalışır." }, 403);
  const g = await req.json().catch(() => ({}));
  const cihaz = String(g.cihaz || "");
  if (!cihazMi(cihaz)) return json({ ok: false, kod: "cihaz", neden: "Geçersiz cihaz." }, 400);
  const gorseller = Array.isArray(g.gorseller) ? g.gorseller.filter((x) => typeof x === "string") : [];
  if (!gorseller.length || gorseller.length > 3 || gorseller.some((x) => !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(x) || x.length > 2_800_000))
    return json({ ok: false, kod: "gorsel", neden: "Fotoğraflar okunamadı. En çok 3 fotoğraf seçip tekrar dener misin?" }, 400);
  const m = merkez(env);
  const platform = magazaPlatformu(req);
  const ayar = await m.hakAyarlari(platform);
  const d = await m.cihazDurumu(cihaz, platform);
  const hak = await desenHakki(env, ayar, cihaz, d.plan);
  if (!hak.acik) return json({ ok: false, kod: "kapali", neden: "Tarif okuma şu an kapalı.", hak }, 403);
  if (hak.kalan <= 0) return json({ ok: false, kod: "hak", neden: hak.sinirsiz ? "Bugünlük tarif okuma hakkın doldu. Yarın yeniden okutabilirsin." : "Deneme tarif okuma hakkını kullandın.", hak }, 402);
  const anahtar = await m.anahtar();
  if (!anahtar) return json({ ok: false, kod: "anahtar_yok", neden: "Tarif okuma henüz açılmadı. Biraz sonra tekrar dene.", hak }, 503);
  if (await butceDurdurur(m, d, platform)) return json({ ok: false, kod: "yogun", neden: "Tarif okuma bugün çok yoğun. Yarın tekrar dene.", hak }, 429);
  // Her deneme (başarısız okumalar dahil) modele maliyet çıkarır: cihaz, ağ (ücretsiz planda) ve toplam günlük sayılır.
  const gn = gun();
  const artir = (k) => env.DB.prepare("INSERT INTO desen_sayac (anahtar, gun, n) VALUES (?, ?, 1) ON CONFLICT(anahtar, gun) DO UPDATE SET n = n + 1 RETURNING n").bind(k, gn);
  const sayaclar = [artir("toplam"), artir("c:" + cihaz)];
  if (d.plan === "ucretsiz") sayaclar.push(artir("ip:" + (await ipKimligi(req, env))));
  const [toplamN, cihazN, agN = 0] = (await env.DB.batch(sayaclar)).map((x) => x.results?.[0]?.n || 0);
  if (toplamN > ayar.desen_toplam_gunluk) return json({ ok: false, kod: "yogun", neden: "Tarif okuma bugün çok yoğun. Yarın tekrar dene.", hak }, 429);
  if (cihazN > ayar.desen_cihaz_gunluk) return json({ ok: false, kod: "cihaz_tavan", neden: "Bugün çok deneme yaptın. Yarın tekrar dene.", hak }, 429);
  if (agN > ayar.desen_ag_gunluk) return json({ ok: false, kod: "ag_tavan", neden: "Bu ağdan bugünkü tarif okuma hakkı doldu. Yarın tekrar dene.", hak }, 429);
  const t0 = Date.now();
  let r, j;
  try {
    r = await fetch(OR + "/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: "Bearer " + anahtar, "Content-Type": "application/json", "HTTP-Referer": ALAN, "X-Title": "Sofrato" },
      body: JSON.stringify({
        model: ayar.desen_model,
        // Gizlilik metnindeki "Google 55 güne kadar" sözü AI Studio içindir; Google modeli Vertex'e gitmesin.
        ...(String(ayar.desen_model).startsWith("google/") ? { provider: { only: ["google-ai-studio"] } } : {}),
        messages: [
          { role: "system", content: DESEN_TALIMAT + yanitDili(dilKodu(g.dil)) },
          { role: "user", content: [{ type: "text", text: `Tarifin ${gorseller.length} fotoğrafı:` }, ...gorseller.map((url) => ({ type: "image_url", image_url: { url } }))] },
        ],
        response_format: { type: "json_schema", json_schema: { name: "desen", strict: true, schema: DESEN_SEMA } },
        reasoning: { effort: "low" },
        max_tokens: 9000,
        usage: { include: true },
      }),
    });
    j = await r.json().catch(() => ({}));
  } catch (e) {
    r = null;
    j = { error: { message: String(e) } };
  }
  let v = null;
  try {
    // Şemalı yanıt düz JSON gelir; bazı modeller yine de ```json çiti ekler: ilk "{" ile son "}" arası okunur.
    const icerik = String(j?.choices?.[0]?.message?.content || "");
    v = JSON.parse(icerik.slice(icerik.indexOf("{"), icerik.lastIndexOf("}") + 1) || "null");
  } catch {}
  const sonuc = r && r.ok && v ? desenTemizle(v) : { ok: false, neden: "Tarif şu an okunamadı. Biraz sonra tekrar dener misin?" };
  ctx.waitUntil(kaydet(env, "desen", { cihaz: cihaz.slice(0, 8), ok: sonuc.ok, http: r ? r.status : 0, adim: sonuc.ok ? sonuc.tarif.adimlar.length : 0, model: ayar.desen_model, maliyet: sayiMi(j?.usage?.cost), ms: Date.now() - t0, hata: r && r.ok ? undefined : desenKes(j?.error?.message, 200) }));
  if (!sonuc.ok) return json({ ok: false, kod: r && r.ok ? "desen_yok" : "model", neden: sonuc.neden, hak });
  const id = rastgele(12).toLowerCase().replace(/[^a-z0-9]/g, "x");
  const say = await env.DB.prepare("SELECT COUNT(*) AS n FROM desen WHERE cihaz = ? AND tur IS NULL").bind(cihaz).first();
  const tarif = { ...sonuc.tarif, renk: DESEN_RENK[(say?.n || 0) % DESEN_RENK.length] };
  await env.DB.prepare("INSERT INTO desen (id, cihaz, zaman, veri) VALUES (?, ?, ?, ?)").bind(id, cihaz, Date.now(), JSON.stringify(tarif)).run();
  return json({ ok: true, tarif: { id: "desen-" + id, desen: true, ...tarif }, belirsiz: sonuc.belirsiz, hak: { ...hak, kalan: Math.max(0, hak.kalan - 1) } });
}

async function desenSilIstek(req, env) {
  const g = await req.json().catch(() => ({}));
  const cihaz = String(g.cihaz || "");
  const id = String(g.id || "").replace(/^desen-/, "");
  if (!cihazMi(cihaz) || !/^[a-z0-9]{6,24}$/.test(id)) return json({ ok: false }, 400);
  await env.DB.prepare("UPDATE desen SET veri = NULL WHERE id = ? AND cihaz = ?").bind(id, cihaz).run();
  return json({ ok: true });
}

// ---------- dolap: elindekilerle ne pişirsem ----------
// Kullanıcı dolabındaki malzemeleri yazar; model 4 yemek önerir. Seçilen öneri şefin adım adım pişirtebileceği bir
// tarife çevrilir ve kendi tarifler gibi desen tablosunda (tur = 'dolap') cihaza bağlı durur: canlı pişirme
// "desen-<id>" kimliğiyle açılır. Malzeme listesi saklanmaz, yalnız modele gider.
const DOLAP_RAF = ["ev", "kahvalti", "tatli", "turk", "dunya", "fine", "hamur", "hizli", "saglikli", "ozel", "kislik"];
const DOLAP_ONERI_SEMA = {
  type: "object",
  additionalProperties: false,
  required: ["oneriler"],
  properties: {
    oneriler: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["baslik", "alt", "sure_dk", "seviye", "kullanilan", "eksik"],
        properties: {
          baslik: { type: "string" },
          alt: { type: "string" },
          sure_dk: { type: "integer" },
          seviye: { type: "string", enum: DESEN_SEVIYE },
          kullanilan: { type: "array", items: { type: "string" } },
          eksik: { type: "array", items: { type: "string" } },
        },
      },
    },
  },
};
const DOLAP_TARIF_SEMA = {
  type: "object",
  additionalProperties: false,
  required: ["baslik", "alt", "raf", "seviye", "sure_dk", "aktif_dk", "malzemeler", "adimlar", "guvenlik"],
  properties: {
    baslik: { type: "string" },
    alt: { type: "string" },
    raf: { type: "string", enum: DOLAP_RAF },
    seviye: { type: "string", enum: DESEN_SEVIYE },
    sure_dk: { type: "integer" },
    aktif_dk: { type: "integer" },
    malzemeler: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["ad", "miktar", "birim", "not", "yan"],
        properties: { ad: { type: "string" }, miktar: { type: "number" }, birim: { type: "string" }, not: { type: "string" }, yan: { type: "boolean" } },
      },
    },
    adimlar: DESEN_SEMA.properties.adimlar,
    guvenlik: { type: "array", items: { type: "string" } },
  },
};
const DOLAP_TEMEL = "su, tuz, karabiber, pul biber, kimyon, kekik, kuru nane, sıvı yağ, zeytinyağı, toz şeker, un, salça, sirke";
const DOLAP_ONERI_TALIMAT = `Sen Sofrato'nun şefisin. Kullanıcı dolabındaki malzemeleri yazdı; bunlarla bugün evde pişirebileceği 4 yemek öner.

Kurallar:
- Her önerinin ana malzemesi kullanıcının listesinden gelsin ve listeden en az 2 malzeme kullansın (liste tek malzemeyse 1).
- Eksik en çok 2 malzeme olsun ve küçük şeyler olsun (maydanoz, limon, bir kutu krema gibi); ana malzeme eksik olmasın. "temel" evet ise şunları var say, eksik yazma: ${DOLAP_TEMEL}.
- Çeşitli öner: farklı türler (çorba, ana yemek, kahvaltılık, tatlı, salata, makarna...) ve farklı süreler; en az biri 30 dakikanın altında olsun. Bilinen, sevilen Türk ev yemeklerini önce düşün; uygun düşerse bir dünya mutfağı önerisi ekle.
- "tercih" doluysa kullanıcının isteğidir (hızlı, hafif, tatlı, misafir...); ona uy.
- "profil" varsa uy: "kacin" listesindekileri hiçbir öneride kullanma, eksik olarak da yazma (süt: tereyağı, peynir, yoğurt, krema da sayılır; gluten: un, bulgur, makarna, ekmek de sayılır); "diyet" vejetaryense et, tavuk, balık ve et suyu yok; vegansa hiçbir hayvansal ürün yok; "seviye" Çırak ise kolay yemekler öner.
- baslik: yemeğin bilinen kısa adı (en çok 40 karakter). alt: neden iyi bir seçim, tek satır (en çok 70 karakter). sure_dk: toplam dakika. seviye: Çırak, Kalfa ya da Usta. kullanilan: listeden kullanılan malzemeler, kullanıcının yazdığı gibi. eksik: alınması gerekenler (yoksa boş liste).
- Listede yemek olmayan ya da anlamsız bir şey varsa yok say; yalnız gerçek yemekler öner. Tavuk, kıyma, balık ve yumurtayla güvenle pişen yemekleri seç.`;
const DOLAP_TARIF_TALIMAT = `Sen Sofrato'nun şefisin. Kullanıcı dolabındaki malzemelerle senin önerdiğin bir yemeği pişirecek. Bu yemeği Sofrato'nun canlı şefinin kameradan tencereye bakarak adım adım pişirtebileceği Türkçe bir tarife çevir.

Kurallar:
- Kullanıcının elindeki malzemeleri kullan. Listede olmayan ana malzeme ekleme; en çok 2 küçük eksik olabilir. Ancak "kaynak" "sohbet" ise kullanıcı bu yemeği canlı şefle konuşurken istedi: yemeği bilinen tarifiyle yaz, listedeki malzemeleri öne al ama eksik malzemeyi ekleyebilirsin. "temel" evet ise şunlar evde var: ${DOLAP_TEMEL}.
- Tarif 2 kişilik olsun; miktarları 2 kişiye göre ver.
- "profil" varsa uy: "kacin" listesindekileri ve onları içeren malzemeleri kullanma (süt: tereyağı, peynir, yoğurt, krema da sayılır; gluten: un, bulgur, makarna, ekmek de sayılır), gerekirse ikame koy; "diyet" vejetaryense et, tavuk, balık ve et suyu yok, vegansa hiçbir hayvansal ürün yok; "seviye" Çırak ise adımları daha ayrıntılı anlat.
- malzemeler (en çok 16): ad küçük harfle (ör. "kırmızı mercimek"); miktar sayı (yoksa 0); birim gram, ml, adet, su bardağı, yemek kaşığı, tatlı kaşığı, çay kaşığı, tutam, diş, demet, dal, avuç, dilim ya da paket (yoksa boş); not kısa hazırlık notu (ör. "ince doğranmış", yoksa boş); yan: tuz, baharat ve süsleme gibi kişi sayısıyla ölçeklenmeyen malzemede true.
- adimlar: 3 ile 14 arası. Her adım mutfakta tek bir iş olsun (doğra, kavur, ekle, pişir, dinlendir, servis et); hazırlığı ilk adımlara koy. "baslik" kısa ad (en çok 40 karakter). "anlatim": ne yapılacağı, şef diliyle 1-3 kısa cümle; ölçüleri ve ısıyı yaz (kısık, orta, yüksek ateş; fırın derecesi °C). "kontrol": şefin kamerada neye bakacağı, tek cümle (ör. "Soğanlar pembeleşti mi?"). "hedef": adımın sonundaki kısa hedef (ör. "altın rengi kabuk"); yoksa boş. "bekle_dk": ocakta ya da fırında beklemek, dinlendirmek ya da soğutmak gerekiyorsa dakika, yoksa 0.
- sure_dk toplam süre, aktif_dk başında durulan süre (dakika). raf: tarifin kategorisi. seviye: Çırak, Kalfa ya da Usta.
- guvenlik: en çok 3 kısa not (kızgın yağ, tavuk 74 °C iç sıcaklık, çiğ yumurta gibi); gerekmiyorsa boş liste.
- baslik en çok 40, alt en çok 70 karakter.`;

/** Kullanıcının yazdığı malzeme listesi: en çok 40 kalem, her biri en çok 40 karakter, tekrarsız. */
function dolapMalzemeleri(x, dil = "tr") {
  const liste = (Array.isArray(x) ? x : [])
    .filter((m) => typeof m === "string")
    .map((m) => desenKes(m.replace(/[\u0000-\u001f<>{}\[\]`"]/g, " "), 40))
    .filter(Boolean);
  return [...new Set(liste.map((m) => (dil === "tr" ? m.toLocaleLowerCase("tr") : m.toLowerCase())))].slice(0, 40);
}

/** Türkçe dışında modelden gelen tarif ve önerilerin dili (sabit alanlar şemadaki Türkçe değerlerle kalır). */
function yanitDili(dil) {
  if (dil === "tr" || !DILLER[dil]) return "";
  return `\n\nYANIT DİLİ: Kullanıcı ${DILLER[dil]} konuşuyor ve Türkçe bilmiyor. JSON'daki bütün yazıları (baslik, alt, malzeme adları ve notları, adım yazıları, güvenlik notları, ekipman, kullanilan, eksik, belirsiz, neden) ${DILLER[dil]} yaz. Şu alanlar şemadaki Türkçe değerlerle kalır: seviye (Çırak, Kalfa, Usta), raf, diyet ve alerjen değerleri, birim (su bardağı, yemek kaşığı, tatlı kaşığı, çay kaşığı, g, kg, ml, litre, adet, diş, demet, dal, avuç, dilim, paket, tutam; uygulama kullanıcının ölçüsüne çevirir). Un, şeker, pirinç, bulgur, mercimek, irmik gibi kuru malzemeyi su bardağıyla değil gramla ver (birim g); teaspoon için tatlı kaşığı, tablespoon için yemek kaşığı yaz. Türk ev yemeklerinin yanında kullanıcının mutfağında bilinen yemekleri de düşün.`;
}

function dolapOneriTemizle(v) {
  const sayi = (x, en, cok) => Math.min(cok, Math.max(en, Math.round(Number(x)) || en));
  const kisa = (l, n, k) => (Array.isArray(l) ? l : []).slice(0, n).map((x) => desenKes(x, k)).filter(Boolean);
  return (Array.isArray(v?.oneriler) ? v.oneriler : [])
    .slice(0, 4)
    .map((o) => ({
      baslik: desenKes(o?.baslik, 48),
      alt: desenKes(o?.alt, 90),
      sure_dk: sayi(o?.sure_dk, 5, 600),
      seviye: DESEN_SEVIYE.includes(o?.seviye) ? o.seviye : "Çırak",
      kullanilan: kisa(o?.kullanilan, 8, 40),
      eksik: kisa(o?.eksik, 3, 40),
    }))
    .filter((o) => o.baslik);
}

function dolapTarifTemizle(v, dil = "tr") {
  const adimSonucu = desenTemizle({ desen: true, adimlar: v?.adimlar });
  if (!adimSonucu.ok) return { ok: false, neden: "Tarif şu an hazırlanamadı. Bir daha dener misin?" };
  const adimlar = adimSonucu.tarif.adimlar.slice(0, 16);
  const malzemeler = (Array.isArray(v?.malzemeler) ? v.malzemeler : [])
    .slice(0, 18)
    .map((m) => {
      // Küçük harfe çevirme yalnız Türkçede: öteki dillerde "Italian" "ıtalian" olur, Almanca adlar büyük harfle yazılır.
      const ad = desenKes(m?.ad, 60);
      const x = { ad: dil === "tr" ? ad.toLocaleLowerCase("tr") : ad };
      const miktar = Number(m?.miktar);
      if (miktar > 0 && miktar < 10000) {
        x.miktar = Math.round(miktar * 100) / 100;
        const birim = desenKes(m?.birim, 20);
        if (birim) x.birim = birim;
      }
      const not = desenKes(m?.not, 60);
      if (not) x.not = not;
      if (m?.yan === true) x.olcekleme = false;
      return x;
    })
    .filter((m) => m.ad);
  if (!malzemeler.length) return { ok: false, neden: "Tarif şu an hazırlanamadı. Bir daha dener misin?" };
  const dk = (x, cok) => { const n = Math.round(Number(x)); return n >= 1 && n <= cok ? n : undefined; };
  const tarif = {
    baslik: desenKes(v?.baslik, 60) || "Şefin tarifi",
    alt: desenKes(v?.alt, 90),
    raf: DOLAP_RAF.includes(v?.raf) ? v.raf : "ev",
    seviye: DESEN_SEVIYE.includes(v?.seviye) ? v.seviye : "Çırak",
    sure_dk: dk(v?.sure_dk, 720),
    aktif_dk: dk(v?.aktif_dk, 720),
    kisi: 2,
    malzemeler,
    adimlar,
    guvenlik: (Array.isArray(v?.guvenlik) ? v.guvenlik : []).slice(0, 3).map((g) => desenKes(g, 200)).filter(Boolean),
  };
  for (const k of ["sure_dk", "aktif_dk"]) if (tarif[k] === undefined) delete tarif[k];
  return { ok: true, tarif };
}

async function dolapIstek(req, env, ctx, url, tur) {
  if (!uygulamadanMi(req, url)) return json({ ok: false, kod: "koken", neden: "Sofrato yalnız telefon uygulamasında çalışır." }, 403);
  const g = await req.json().catch(() => ({}));
  const cihaz = String(g.cihaz || "");
  if (!cihazMi(cihaz)) return json({ ok: false, kod: "cihaz", neden: "Geçersiz cihaz." }, 400);
  const dil = dilKodu(g.dil);
  const malzemeler = dolapMalzemeleri(g.malzemeler, dil);
  // Şefe sor'dan gelen yeni tarif malzemesiz de yazılır (kullanıcı belirli bir yemek istedi).
  const sohbet = tur === "tarif" && g.kaynak === SOR;
  if (!malzemeler.length && !sohbet) return json({ ok: false, kod: "bos", neden: "Önce dolabına birkaç malzeme ekle." }, 400);
  const temel = g.temel !== false;
  const oneri = tur === "tarif" ? { baslik: desenKes(g.oneri?.baslik, 60), alt: desenKes(g.oneri?.alt, 120) } : null;
  if (oneri && !oneri.baslik) return json({ ok: false, kod: "oneri", neden: "Hangi yemeği pişireceğini seç." }, 400);
  const m = merkez(env);
  const ayar = await m.ayarlar();
  if (!ayar.dolap_acik) return json({ ok: false, kod: "kapali", neden: "Şefin önerileri şu an kapalı. Dolabındakilerle eşleşen tarifler yine aşağıda." }, 403);
  const anahtar = await m.anahtar();
  if (!anahtar) return json({ ok: false, kod: "anahtar_yok", neden: "Şefin önerileri henüz açılmadı. Dolabındakilerle eşleşen tarifler yine aşağıda." }, 503);
  const platform = magazaPlatformu(req);
  const d = await m.cihazDurumu(cihaz, platform);
  if (await butceDurdurur(m, d, platform)) return json({ ok: false, kod: "yogun", neden: "Şef bugün çok yoğun. Yarın yine buradayız." }, 429);
  const gn = gun();
  const artir = (k) => env.DB.prepare("INSERT INTO desen_sayac (anahtar, gun, n) VALUES (?, ?, 1) ON CONFLICT(anahtar, gun) DO UPDATE SET n = n + 1 RETURNING n").bind(k, gn);
  const sayaclar = [artir("dolap:toplam"), artir("dolap:c:" + cihaz)];
  if (d.plan === "ucretsiz") sayaclar.push(artir("dolap:ip:" + (await ipKimligi(req, env))));
  const [toplamN, cihazN, agN = 0] = (await env.DB.batch(sayaclar)).map((x) => x.results?.[0]?.n || 0);
  if (toplamN > ayar.dolap_toplam_gunluk) return json({ ok: false, kod: "yogun", neden: "Şef bugün çok yoğun. Yarın yine buradayız." }, 429);
  if (cihazN > ayar.dolap_cihaz_gunluk || agN > ayar.dolap_ag_gunluk) return json({ ok: false, kod: "tavan", neden: "Bugünlük şef önerisi hakkın doldu. Yarın yeniden sorabilirsin." }, 429);

  const profil = profilOku(g.profil);
  const istek = {
    malzemeler,
    temel: temel ? "evet" : "hayır",
    ...(sohbet ? { kaynak: "sohbet" } : {}),
    ...(tur === "oneri" ? { tercih: desenKes(g.tercih, 60) } : { yemek: oneri }),
    ...(profil ? { profil: { ...(profil.diyet ? { diyet: profil.diyet } : {}), ...(profil.kacin.length ? { kacin: profil.kacin } : {}), ...(profil.seviye ? { seviye: profil.seviye } : {}) } } : {}),
  };
  const t0 = Date.now();
  let r, j;
  try {
    r = await fetch(OR + "/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: "Bearer " + anahtar, "Content-Type": "application/json", "HTTP-Referer": ALAN, "X-Title": "Sofrato" },
      body: JSON.stringify({
        model: ayar.dolap_model,
        // Gizlilik metnindeki "Google 55 güne kadar" sözü AI Studio içindir; Google modeli Vertex'e gitmesin.
        ...(String(ayar.dolap_model).startsWith("google/") ? { provider: { only: ["google-ai-studio"] } } : {}),
        messages: [
          { role: "system", content: (tur === "oneri" ? DOLAP_ONERI_TALIMAT : DOLAP_TARIF_TALIMAT) + yanitDili(dil) },
          { role: "user", content: JSON.stringify(istek) },
        ],
        response_format: { type: "json_schema", json_schema: { name: tur === "oneri" ? "dolap_oneri" : "dolap_tarif", strict: true, schema: tur === "oneri" ? DOLAP_ONERI_SEMA : DOLAP_TARIF_SEMA } },
        reasoning: { effort: "low" },
        max_tokens: tur === "oneri" ? 3000 : 9000,
        usage: { include: true },
      }),
    });
    j = await r.json().catch(() => ({}));
  } catch (e) {
    r = null;
    j = { error: { message: String(e) } };
  }
  let v = null;
  try {
    const icerik = String(j?.choices?.[0]?.message?.content || "");
    v = JSON.parse(icerik.slice(icerik.indexOf("{"), icerik.lastIndexOf("}") + 1) || "null");
  } catch {}
  const iyi = !!(r && r.ok && v);
  if (tur === "oneri") {
    const oneriler = iyi ? dolapOneriTemizle(v) : [];
    ctx.waitUntil(kaydet(env, "dolap", { tur, cihaz: cihaz.slice(0, 8), ok: oneriler.length > 0, http: r ? r.status : 0, n: malzemeler.length, model: ayar.dolap_model, maliyet: sayiMi(j?.usage?.cost), ms: Date.now() - t0, hata: r && r.ok ? undefined : desenKes(j?.error?.message, 200) }));
    if (!oneriler.length) return json({ ok: false, kod: iyi ? "oneri_yok" : "model", neden: iyi ? "Bu malzemelerle bir öneri çıkaramadım. Birkaç malzeme daha ekler misin?" : "Şef şu an cevap veremedi. Biraz sonra tekrar dener misin?" });
    return json({ ok: true, oneriler });
  }
  const sonuc = iyi ? dolapTarifTemizle(v, dil) : { ok: false, neden: "Şef şu an cevap veremedi. Biraz sonra tekrar dener misin?" };
  ctx.waitUntil(kaydet(env, "dolap", { tur, kaynak: sohbet ? SOR : undefined, cihaz: cihaz.slice(0, 8), ok: sonuc.ok, http: r ? r.status : 0, adim: sonuc.ok ? sonuc.tarif.adimlar.length : 0, model: ayar.dolap_model, maliyet: sayiMi(j?.usage?.cost), ms: Date.now() - t0, hata: r && r.ok ? undefined : desenKes(j?.error?.message, 200) }));
  if (!sonuc.ok) return json({ ok: false, kod: iyi ? "tarif_yok" : "model", neden: sonuc.neden });
  const id = rastgele(12).toLowerCase().replace(/[^a-z0-9]/g, "x");
  const tarif = { ...sonuc.tarif, dolap: true, renk: DESEN_RENK[(Math.random() * DESEN_RENK.length) | 0] };
  await env.DB.prepare("INSERT INTO desen (id, cihaz, zaman, veri, tur) VALUES (?, ?, ?, ?, 'dolap')").bind(id, cihaz, Date.now(), JSON.stringify(tarif)).run();
  return json({ ok: true, tarif: { id: "desen-" + id, desen: true, ...tarif } });
}

// ---------- gördüğünü pişir: bağlantıdan, yapıştırılan yazıdan ve yemek fotoğrafından tarif ----------
// Kullanıcı TikTok, YouTube, Instagram ya da bir tarif sitesinin bağlantısını yapıştırır (isterse açıklamayı da), ya da
// gördüğü bir yemeğin fotoğrafını gönderir; model şefin adım adım pişirtebileceği bir tarif yazar. YouTube videosunu model
// kendisi izler (Gemini, yalnız herkese açık videolar); TikTok ve Instagram'da gönderinin açıklaması ve kapak karesi okunur;
// sitelerde sayfadaki tarif verisi (schema.org Recipe), yoksa sayfanın yazısı kullanılır. Tarif kendi cümlelerimizle
// yazılır; kaynak ve içerik üreticisi tarifte anılır, kapak karesi saklanmaz. Hak tarif okumayla ortaktır (desen_*);
// tarif desen tablosunda tur = 'gor' olarak cihaza bağlı durur, canlı pişirme "desen-<id>" kimliğiyle açılır.
const GOR_UA = "Mozilla/5.0 (compatible; SofratoBot/1.0; +https://sofrato.vardan.systems/destek)";
const GOR_PLATFORM = { youtube: "YouTube", tiktok: "TikTok", instagram: "Instagram", web: "internet sitesi", yemek: "yemek fotoğrafı", metin: "yapıştırılan yazı" };
const GOR_ALERJEN = ["gluten", "süt", "yumurta", "balık", "kabuklu deniz ürünü", "kuruyemiş", "yer fıstığı", "susam", "soya", "hardal", "kereviz"];
const GOR_SEMA = {
  type: "object",
  additionalProperties: false,
  required: ["tarif_var", "neden", "baslik", "alt", "raf", "seviye", "kisi", "sure_dk", "aktif_dk", "malzemeler", "adimlar", "guvenlik", "alerjen", "diyet", "belirsiz"],
  properties: {
    tarif_var: { type: "boolean", description: "Kaynakta pişirilebilir bir yemek ya da içecek var mı" },
    neden: { type: "string", description: "tarif_var false ise kullanıcıya söylenecek kısa cümle; değilse boş" },
    baslik: { type: "string" },
    alt: { type: "string" },
    raf: { type: "string", enum: DOLAP_RAF },
    seviye: { type: "string", enum: DESEN_SEVIYE },
    kisi: { type: "integer" },
    sure_dk: { type: "integer" },
    aktif_dk: { type: "integer" },
    malzemeler: DOLAP_TARIF_SEMA.properties.malzemeler,
    adimlar: DESEN_SEMA.properties.adimlar,
    guvenlik: { type: "array", items: { type: "string" } },
    alerjen: { type: "array", items: { type: "string", enum: GOR_ALERJEN } },
    diyet: { type: "array", items: { type: "string", enum: ["vejetaryen", "vegan"] } },
    belirsiz: { type: "array", items: { type: "string" } },
  },
};
const GOR_TALIMAT = `Sen Sofrato'nun şefisin. Kullanıcı internette ya da bir restoranda gördüğü bir yemeği evde pişirmek istiyor. Sana bir kaynak verildi (aşağıda KAYNAK). Görevin, bu yemeği Sofrato'nun canlı şefinin kameradan tencereye bakarak adım adım pişirtebileceği bir tarife çevirmek.

Kurallar:
- tarif_var: kaynakta pişirilebilir bir yemek ya da içecek varsa true. Yemekle ilgisi yoksa (dans, şaka, ürün tanıtımı, yemek görünmeyen fotoğraf, okunamayan sayfa) false yap, "neden" alanına kullanıcıya söylenecek kısa ve nazik bir cümle yaz (ör. "Bu videoda bir tarif bulamadım."), öteki alanları boş bırak.
- Kaynaktaki tarife sadık kal: malzemeleri, miktarları, sıcaklıkları ve süreleri oradan al. Kaynak eksikse (miktar söylenmiyor, açıklama kısa) yemeğin bilinen, güvenilir bir ev tarifiyle tamamla ve tamamladığın yerleri "belirsiz" listesine kısaca yaz (en çok 5 madde, ör. "Miktarlar videoda söylenmiyor; 2 kişilik ölçü verdim.").
- Tarifi kendi cümlelerinle yaz; kaynaktaki metni olduğu gibi kopyalama. Kişi adlarını, reklamları, indirim kodlarını, etiketleri (#) ve bağlantıları tarife koyma.
- kisi: kaynaktaki porsiyon (1 ile 12 arası); yazmıyorsa 2 kişilik yaz ve miktarları buna göre ver.
- malzemeler (en çok 20): ad küçük harfle (ör. "kırmızı mercimek"); miktar sayı (yoksa 0); birim gram, ml, adet, su bardağı, yemek kaşığı, tatlı kaşığı, çay kaşığı, tutam, diş, demet, dal, avuç, dilim ya da paket (yoksa boş); kup, oz, lb ve °F'yi gram, ml ve °C'ye çevir (teaspoon = tatlı kaşığı, tablespoon = yemek kaşığı); not kısa hazırlık notu (ör. "ince doğranmış", yoksa boş); yan: tuz, baharat ve süsleme gibi kişi sayısıyla ölçeklenmeyen malzemede true.
- adimlar: 3 ile 16 arası. Her adım mutfakta tek bir iş olsun (doğra, kavur, ekle, pişir, dinlendir, servis et); hazırlığı ilk adımlara koy. "baslik" kısa ad (en çok 40 karakter). "anlatim": ne yapılacağı, şef diliyle 1-3 kısa cümle; ölçüleri ve ısıyı yaz (kısık, orta, yüksek ateş; fırın derecesi °C). "kontrol": şefin kamerada neye bakacağı, tek cümle (ör. "Soğanlar pembeleşti mi?"). "hedef": adımın sonundaki kısa hedef (ör. "altın rengi kabuk"); yoksa boş. "bekle_dk": ocakta ya da fırında beklemek, dinlendirmek ya da soğutmak gerekiyorsa dakika, yoksa 0.
- sure_dk toplam süre, aktif_dk başında durulan süre (dakika). raf: tarifin kategorisi. seviye: Çırak, Kalfa ya da Usta.
- alerjen: tarifte bulunanlar (süt: tereyağı, peynir, yoğurt ve krema da sayılır; gluten: un, bulgur, makarna ve ekmek de sayılır). diyet: et, tavuk, balık ve et suyu yoksa "vejetaryen"; hiçbir hayvansal ürün yoksa "vejetaryen" ve "vegan".
- guvenlik: en çok 3 kısa not (kızgın yağ, tavuk 74 °C iç sıcaklık, çiğ yumurta gibi); gerekmiyorsa boş liste. Kaynakta güvensiz bir uygulama varsa (az pişmiş tavuk, pişmiş yemeği oda sıcaklığında uzun bekletmek) tarife güvenli olanı yaz ve belirsiz listesinde söyle.
- baslik: yemeğin bilinen kısa adı (en çok 40 karakter). alt: tek satırlık açıklama (en çok 70 karakter).`;
const GOR_KAYNAK = {
  youtube: "Bir YouTube videosu. Videoyu izle ve dinle; videonun açıklamasında malzeme listesi ya da tarif varsa onu da kullan.",
  tiktok: "Bir TikTok videosunun açıklaması ve kapak karesi. Açıklamada tarif yazıyorsa onu kullan. Yalnız yemeğin adı ya da kısa bir yazı varsa kapak karesine ve yemeğin bilinen tarifine göre yaz ve bunu belirsiz listesinde söyle.",
  instagram: "Bir Instagram gönderisinin açıklaması ve görseli. Açıklamada tarif yazıyorsa onu kullan. Yalnız yemeğin adı ya da kısa bir yazı varsa görsele ve yemeğin bilinen tarifine göre yaz ve bunu belirsiz listesinde söyle.",
  web: "Bir internet sayfasındaki tarif. Sayfada tarif dışında yazılar (yorumlar, reklamlar, başka tarifler) olabilir; yalnız sayfanın asıl tarifini kullan.",
  yemek: "Kullanıcının çektiği ya da internette gördüğü bir yemeğin fotoğrafı (restoran tabağı olabilir). Yemeği tanı ve bu tabağa en yakın sonucu verecek bir ev tarifi yaz. belirsiz listesine mutlaka, tarifin fotoğraftaki tabağa göre yazıldığını ve ölçülerin tahmini olduğunu söyleyen kısa bir cümle ekle. Fotoğrafta yemek ya da içecek yoksa tarif_var false.",
  metin: "Kullanıcının yapıştırdığı bir tarif ya da gönderi açıklaması.",
};

function b64Bayt(u) {
  let s = "";
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
  return btoa(s);
}

function htmlCoz(s) {
  return String(s || "").replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, k) => {
    const kk = k.toLowerCase();
    if (kk[0] === "#") {
      const n = kk[1] === "x" ? parseInt(kk.slice(2), 16) : parseInt(kk.slice(1), 10);
      return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : "";
    }
    return { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", hellip: "…", ndash: "–", mdash: "—", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", deg: "°", frac12: "½", frac14: "¼", frac34: "¾" }[kk] ?? m;
  });
}

/** HTML'den okunur yazı: betik ve biçim blokları atılır, satır yapısı korunur. */
function htmlYazi(html) {
  return htmlCoz(
    String(html || "")
      .replace(/<(script|style|noscript|svg|template|iframe|head|nav|footer|form)\b[\s\S]*?<\/\1>/gi, " ")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(p|div|li|h[1-6]|tr|section|article|ul|ol)>/gi, "\n")
      .replace(/<[^>]+>/g, " ")
  )
    .replace(/[ \t\u00a0\u200b]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function metaOku(html, ad) {
  const etiket = (String(html).match(new RegExp(`<meta[^>]+(?:property|name)=["']${ad.replace(/[.:]/g, "\\$&")}["'][^>]*>`, "i")) || [])[0];
  if (!etiket) return "";
  const m = etiket.match(/content=(?:"([^"]*)"|'([^']*)')/i);
  return m ? htmlCoz(m[1] ?? m[2] ?? "").trim() : "";
}

/** Adresi zaman ve boyut sınırıyla getirir. Gövde enCok baytı geçerse okuma kesilir (yönlenilen son adres yine döner). */
async function gorGetir(adres, { kabul = "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5", enCok = 2_000_000, sure = 12000, yonlen = "follow", cerez = "" } = {}) {
  const iptal = new AbortController();
  const z = setTimeout(() => iptal.abort(), sure);
  try {
    const baslik = { "User-Agent": GOR_UA, Accept: kabul, "Accept-Language": "tr,en;q=0.8" };
    if (cerez) baslik.Cookie = cerez;
    const r = await fetch(adres, { headers: baslik, redirect: yonlen, signal: iptal.signal });
    const sonuc = { durum: r.status, url: r.url || adres, tip: r.headers.get("content-type") || "", konum: r.headers.get("location") };
    if (!r.ok || !r.body) {
      r.body?.cancel().catch(() => {});
      return { ok: false, ...sonuc };
    }
    const okur = r.body.getReader();
    const parcalar = [];
    let n = 0;
    for (;;) {
      const { done, value } = await okur.read();
      if (done) break;
      n += value.length;
      if (n > enCok) {
        okur.cancel().catch(() => {});
        return { ok: false, ...sonuc, durum: 413 };
      }
      parcalar.push(value);
    }
    const bayt = new Uint8Array(n);
    let o = 0;
    for (const p of parcalar) {
      bayt.set(p, o);
      o += p.length;
    }
    return { ok: true, ...sonuc, bayt, yazi: () => new TextDecoder("utf-8").decode(bayt) };
  } catch (e) {
    return { ok: false, durum: 0, url: adres, hata: desenKes(e && (e.name === "AbortError" ? "zaman aşımı" : e.message), 120) };
  } finally {
    clearTimeout(z);
  }
}

/** Kapak karesi: modele veri adresi olarak gider, saklanmaz. */
async function gorselVeri(adres) {
  if (!/^https:\/\//.test(String(adres || ""))) return null;
  const r = await gorGetir(adres, { kabul: "image/jpeg,image/png,image/webp,image/*;q=0.5", enCok: 1_500_000, sure: 8000 });
  const tip = (r.tip || "").split(";")[0].trim().toLowerCase();
  if (!r.ok || !/^image\/(jpeg|png|webp)$/.test(tip)) return null;
  return `data:${tip};base64,${b64Bayt(r.bayt)}`;
}

/** Yazının içindeki ilk bağlantı ve geri kalan yazı (TikTok paylaşımı "açıklama + bağlantı" olarak gelebilir). */
function gorBaglantiAyir(yazi) {
  const s = String(yazi || "").slice(0, 8000);
  const m = s.match(/https?:\/\/[^\s<>"'`]+/i);
  if (!m) return { url: "", metin: s.trim() };
  return { url: m[0].replace(/[).,;!?»”"']+$/, ""), metin: (s.slice(0, m.index) + " " + s.slice(m.index + m[0].length)).trim() };
}

/** Bağlantının platformu ve düzgün biçimi. İç ağ, IP ya da garip kapı adreslerinde null. */
function gorBaglantiCoz(ham) {
  let u;
  try {
    u = new URL(String(ham || "").trim());
  } catch {
    return null;
  }
  if (!/^https?:$/.test(u.protocol) || u.username || u.password || (u.port && u.port !== "80" && u.port !== "443")) return null;
  const host = u.hostname.toLowerCase();
  if (!host.includes(".") || /^[\d.]+$/.test(host) || host.includes(":") || /(^|\.)(localhost|local|internal|lan|home|arpa|test|invalid)$/.test(host)) return null;
  const kok = host.replace(/^(www|m|mobile|music)\./, "");
  if (kok === "youtu.be" || kok === "youtube.com" || kok === "youtube-nocookie.com") {
    const id = kok === "youtu.be" ? u.pathname.slice(1).split("/")[0] : u.searchParams.get("v") || (u.pathname.match(/^\/(?:shorts|live|embed|v)\/([\w-]{11})/) || [])[1];
    if (!/^[\w-]{11}$/.test(id || "")) return { platform: "youtube", hata: true };
    // Shorts en çok 3 dakikadır: süresi okunamasa da kısa sayılır.
    return { platform: "youtube", id, url: "https://www.youtube.com/watch?v=" + id, kisa: /^\/shorts\//.test(u.pathname) };
  }
  if (kok === "tiktok.com" || kok.endsWith(".tiktok.com")) return { platform: "tiktok", url: "https://" + host + u.pathname };
  if (kok === "instagram.com" || kok === "instagr.am") {
    const kod = (u.pathname.match(/^\/(?:[\w.]+\/)?(?:p|reel|reels|tv)\/([\w-]{5,40})/) || [])[1];
    if (!kod) return { platform: "instagram", hata: true };
    return { platform: "instagram", kod, url: "https://www.instagram.com/p/" + kod + "/" };
  }
  u.hash = "";
  return { platform: "web", url: u.href };
}

/** YouTube: başlık ve kanal oEmbed'den; açıklama ve süre izleme sayfasından (okunamazsa bilinmiyor sayılır). Video modele adresiyle gider. */
async function gorYoutube(c) {
  // SOCS=CAI: Avrupa'daki sunucularda izleme sayfası yerine çerez onay sayfası gelmesin (yalnız onay tercihi, kimlik değil).
  const [o, s] = await Promise.all([
    gorGetir("https://www.youtube.com/oembed?format=json&url=" + encodeURIComponent(c.url), { kabul: "application/json", enCok: 100_000 }),
    gorGetir(c.url + "&hl=en", { enCok: 4_000_000, sure: 14000, cerez: "SOCS=CAI" }),
  ]);
  if (!o.ok) return { ok: false, kod: [401, 403, 404].includes(o.durum) ? "gizli" : "okunamadi", durum: o.durum };
  let j = {};
  try {
    j = JSON.parse(o.yazi());
  } catch {}
  let sure_sn = null;
  let aciklama = "";
  const veri = { izle: s.durum, izle_kb: s.bayt ? Math.round(s.bayt.length / 1024) : 0, izle_alan: (() => { try { return new URL(s.url).hostname; } catch { return ""; } })(), izle_hata: s.hata };
  if (s.ok) {
    const h = s.yazi();
    const sn = h.match(/"lengthSeconds":"(\d+)"/) || h.match(/"approxDurationMs":"(\d+)"/);
    if (sn) sure_sn = /approx/.test(sn[0]) ? Math.round(Number(sn[1]) / 1000) : Number(sn[1]);
    if (!sure_sn) {
      // itemprop="duration" content="PT12M5S"
      const iso = h.match(/itemprop="duration" content="PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?"/);
      if (iso) sure_sn = (Number(iso[1] || 0) * 3600 + Number(iso[2] || 0) * 60 + Number(iso[3] || 0)) || null;
    }
    const ac = h.match(/"shortDescription":"((?:[^"\\]|\\.)*)"/);
    if (ac) {
      try {
        aciklama = JSON.parse('"' + ac[1] + '"');
      } catch {}
    }
    veri.oynatma = (h.match(/"playabilityStatus":\{"status":"([A-Z_]+)"/) || [])[1];
  }
  const kapakAdr = c.id ? `https://i.ytimg.com/vi/${c.id}/${c.kisa ? "oar2" : "hq720"}.jpg` : j.thumbnail_url;
  return { ok: true, url: c.url, ad: desenKes(j.title, 120), yazar: desenKes(j.author_name, 60), aciklama: String(aciklama).slice(0, 5000), sure_sn, video: c.url, kisa: !!c.kisa, tani: veri, kapakAdr, kapakYedek: j.thumbnail_url };
}

/** TikTok gönderi sayfasındaki veri (giriş istemeyen herkese açık sayfa): __UNIVERSAL_DATA_FOR_REHYDRATION__ içindeki gönderi. */
function tiktokVeri(h) {
  const m = h.match(/<script[^>]*id="__UNIVERSAL_DATA_FOR_REHYDRATION__"[^>]*>([\s\S]*?)<\/script>/);
  if (!m) return null;
  try {
    const d = JSON.parse(m[1])?.__DEFAULT_SCOPE__?.["webapp.video-detail"];
    if (!d) return null;
    return { durum: Number(d.statusCode || 0), oge: d.itemInfo?.itemStruct || null };
  } catch {
    return null;
  }
}

/** TikTok: kısa bağlantı asıl adrese çözülür; açıklama, hesap ve kapak karesi gönderi sayfasından (yedek: oEmbed). */
async function gorTiktok(c) {
  let asil = c.url;
  if (!/\/video\/\d+|\/photo\/\d+/.test(asil)) {
    // vm./vt.tiktok.com ve tiktok.com/t/ kısa bağlantıları: yönlendirme zinciri elle izlenir (gövde indirilmez).
    for (let i = 0; i < 4; i++) {
      const r = await gorGetir(asil, { yonlen: "manual", enCok: 1, sure: 8000 });
      if (!r.konum) break;
      asil = new URL(r.konum, asil).href;
      if (/\/video\/\d+|\/photo\/\d+/.test(asil)) break;
    }
  }
  const temiz = asil.split("?")[0];
  const tani = {};
  const r = await gorGetir(temiz, { enCok: 4_000_000, sure: 12000 });
  tani.sayfa = r.durum;
  tani.sayfa_kb = r.bayt ? Math.round(r.bayt.length / 1024) : 0;
  if (r.ok) {
    const v = tiktokVeri(r.yazi());
    tani.veri = v ? v.durum : "yok";
    const oge = v?.oge;
    // statusCode 10204 ve benzerleri (kaldırılmış ya da gizli gönderi): oEmbed'in 400/404'ü ayırt eder.
    if (oge) {
      const metin = String(oge.desc || (oge.contents || []).map((x) => x?.desc || "").join("\n") || "").trim().slice(0, 4000);
      const kapak = oge.video?.originCover || oge.video?.cover || oge.imagePost?.cover?.imageURL?.urlList?.[0] || "";
      const yazar = oge.author?.uniqueId ? "@" + desenKes(oge.author.uniqueId, 40) : desenKes(oge.author?.nickname, 60);
      const gorsel = await gorselVeri(kapak);
      if (metin || gorsel) return { ok: true, url: temiz, ad: metin.slice(0, 120), yazar, aciklama: metin, gorsel, sure_sn: Number(oge.video?.duration) || undefined, tani };
    }
  }
  // Yedek: oEmbed (bazı dönemlerde başlık ve kapak da verir).
  const o = await gorGetir("https://www.tiktok.com/oembed?url=" + encodeURIComponent(temiz), { kabul: "application/json", enCok: 200_000 });
  tani.oembed = o.durum;
  if (!o.ok) return { ok: false, kod: o.durum === 404 || o.durum === 400 ? "gizli" : "okunamadi", durum: o.durum, url: temiz, tani };
  let j = {};
  try {
    j = JSON.parse(o.yazi());
  } catch {
    return { ok: false, kod: "okunamadi", durum: o.durum, url: temiz, tani };
  }
  const metin = htmlCoz(String(j.title || "")).trim().slice(0, 4000);
  const gorsel = await gorselVeri(j.thumbnail_url);
  // Sayfa verisi gönderinin olmadığını söylediyse (10204 vb.) ve oEmbed de boşsa: kaldırılmış ya da gizli.
  if (!metin && !gorsel) return { ok: false, kod: typeof tani.veri === "number" && tani.veri ? "gizli" : "okunamadi", durum: o.durum, url: temiz, tani };
  return {
    ok: true,
    url: temiz,
    ad: metin.slice(0, 120),
    yazar: j.author_unique_id ? "@" + desenKes(j.author_unique_id, 40) : desenKes(j.author_name, 60),
    aciklama: metin,
    gorsel,
    tani,
  };
}

/** Instagram: gönderinin gömme sayfasından açıklama, hesap ve görsel (giriş istemeyen herkese açık sayfa). */
async function gorInstagram(c) {
  const r = await gorGetir(`https://www.instagram.com/p/${c.kod}/embed/captioned/`, { enCok: 2_000_000 });
  if (!r.ok) return { ok: false, kod: r.durum === 404 ? "gizli" : "okunamadi", durum: r.durum, url: c.url };
  const h = r.yazi();
  let yazar = "";
  let metin = "";
  const kutu = (h.match(/<div class="Caption">([\s\S]*?)<div class="CaptionComments">/) || h.match(/<div class="Caption">([\s\S]*?)<\/div>/) || [])[1];
  if (kutu) {
    yazar = htmlYazi((kutu.match(/<a class="CaptionUsername"[^>]*>([\s\S]*?)<\/a>/) || [])[1] || "");
    metin = htmlYazi(kutu.replace(/<a class="CaptionUsername"[^>]*>[\s\S]*?<\/a>/, ""));
  }
  if (!metin) {
    // Gömme sayfasının içindeki veri: "edge_media_to_caption" ... "text":"..."
    const m = h.match(/edge_media_to_caption\\?"\s*:\s*\{\\?"edges\\?"\s*:\s*\[\{\\?"node\\?"\s*:\s*\{\\?"text\\?"\s*:\s*\\?"((?:[^"\\]|\\.)*?)\\?"\}/);
    if (m) {
      try {
        metin = JSON.parse('"' + m[1].replace(/\\\\/g, "\\") + '"');
      } catch {}
    }
  }
  if (!yazar) yazar = htmlYazi((h.match(/<span class="UsernameText">([\s\S]*?)<\/span>/) || [])[1] || "");
  const gorselAdr = htmlCoz((h.match(/<img[^>]+class="EmbeddedMediaImage"[^>]*src="([^"]+)"/) || h.match(/<img[^>]+src="([^"]+)"[^>]+class="EmbeddedMediaImage"/) || [])[1] || "");
  metin = String(metin || "").trim().slice(0, 4000);
  if (!metin && !gorselAdr) return { ok: false, kod: "okunamadi", durum: r.durum, url: c.url };
  return { ok: true, url: c.url, ad: desenKes(metin, 120), yazar: yazar ? "@" + desenKes(yazar.replace(/^@/, ""), 40) : "", aciklama: metin, gorsel: await gorselVeri(gorselAdr) };
}

/** schema.org Recipe nesnesi (JSON-LD; @graph ya da mainEntity içinde de olabilir). */
function jsonLdTarif(html) {
  const bul = (x, d = 0) => {
    if (!x || typeof x !== "object" || d > 6) return null;
    if (Array.isArray(x)) {
      for (const y of x) {
        const b = bul(y, d + 1);
        if (b) return b;
      }
      return null;
    }
    if ([].concat(x["@type"] || []).some((t) => String(t).toLowerCase() === "recipe")) return x;
    return bul(x["@graph"], d + 1) || bul(x.mainEntity, d + 1) || null;
  };
  for (const m of String(html).matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const t = bul(JSON.parse(m[1].trim()));
      if (t) return t;
    } catch {}
  }
  return null;
}

function jsonLdOzet(t) {
  const yazi = (x) => (typeof x === "string" ? htmlYazi(x) : x && typeof x === "object" ? htmlYazi(x.text || x.name || "") : "");
  const adimlar = [];
  const gez = (x, d = 0) => {
    if (!x || d > 5) return;
    if (Array.isArray(x)) return x.forEach((y) => gez(y, d + 1));
    if (typeof x === "string") return void adimlar.push(htmlYazi(x));
    if (x.itemListElement) {
      if (x.name) adimlar.push("[" + htmlYazi(x.name) + "]");
      return gez(x.itemListElement, d + 1);
    }
    const y = yazi(x);
    if (y) adimlar.push(y);
  };
  gez(t.recipeInstructions);
  const yazar = [].concat(t.author || []).map((a) => (typeof a === "string" ? a : a?.name)).filter(Boolean)[0];
  return {
    ad: desenKes(yazi(t.name), 120),
    yazar: desenKes(yazar, 60),
    metin: [
      "Tarifin adı: " + yazi(t.name),
      t.description ? "Açıklama: " + yazi(t.description).slice(0, 500) : "",
      t.recipeYield ? "Porsiyon: " + [].concat(t.recipeYield).map(String).join(", ") : "",
      t.totalTime ? "Toplam süre: " + t.totalTime : "",
      t.prepTime ? "Hazırlık: " + t.prepTime : "",
      t.cookTime ? "Pişirme: " + t.cookTime : "",
      "Malzemeler:\n" + [].concat(t.recipeIngredient || t.ingredients || []).map((m) => "- " + yazi(m)).join("\n"),
      "Yapılışı:\n" + adimlar.map((a, i) => `${i + 1}. ${a}`).join("\n"),
    ]
      .filter(Boolean)
      .join("\n")
      .slice(0, 14000),
  };
}

/** Tarif sitesi: önce sayfadaki tarif verisi, yoksa sayfanın okunur yazısı. */
async function gorWeb(c) {
  const r = await gorGetir(c.url, { enCok: 3_000_000 });
  if (!r.ok) return { ok: false, kod: r.durum === 404 || r.durum === 410 ? "gizli" : "okunamadi", durum: r.durum, url: c.url };
  if (!/html|xml|text\/plain/i.test(r.tip)) return { ok: false, kod: "okunamadi", durum: 415, url: c.url };
  const h = r.yazi();
  const site = metaOku(h, "og:site_name") || new URL(r.url).hostname.replace(/^www\./, "");
  const ld = jsonLdTarif(h);
  const ldGorsel = ld ? [].concat(ld.image || []).map((x) => (typeof x === "string" ? x : x && x.url)).find((x) => /^https:\/\//.test(String(x || ""))) : "";
  const kapakAdr = ldGorsel || metaOku(h, "og:image") || "";
  if (ld) {
    const o = jsonLdOzet(ld);
    return { ok: true, url: r.url, ad: o.ad || metaOku(h, "og:title"), yazar: o.yazar || site, aciklama: "Site: " + site + "\n" + o.metin, veri: true, kapakAdr };
  }
  const baslik = metaOku(h, "og:title") || htmlYazi((h.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || "");
  const govde = (h.match(/<article\b[\s\S]*?<\/article>/i) || h.match(/<main\b[\s\S]*?<\/main>/i) || h.match(/<body\b[\s\S]*<\/body>/i) || [h])[0];
  const yazi = htmlYazi(govde);
  if (yazi.length < 200) return { ok: false, kod: "okunamadi", durum: r.durum, url: c.url };
  return { ok: true, url: r.url, ad: desenKes(baslik, 120), yazar: site, aciklama: "Site: " + site + "\nSayfa başlığı: " + baslik + "\n\n" + yazi.slice(0, 14000), kapakAdr };
}

/** Modelden tarif: kaynak türüne göre talimat, şemalı JSON. */
async function gorModel(anahtar, model, tur, dil, icerik) {
  const t0 = Date.now();
  let r, j;
  try {
    r = await fetch(OR + "/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: "Bearer " + anahtar, "Content-Type": "application/json", "HTTP-Referer": ALAN, "X-Title": "Sofrato" },
      body: JSON.stringify({
        model,
        // Gizlilik metnindeki "Google 55 güne kadar" sözü AI Studio içindir; Google modeli Vertex'e gitmesin.
        ...(String(model).startsWith("google/") ? { provider: { only: ["google-ai-studio"] } } : {}),
        messages: [
          { role: "system", content: GOR_TALIMAT + "\n\nKAYNAK: " + GOR_KAYNAK[tur] + yanitDili(dil) },
          { role: "user", content: icerik },
        ],
        response_format: { type: "json_schema", json_schema: { name: "tarif", strict: true, schema: GOR_SEMA } },
        reasoning: { effort: "low" },
        max_tokens: 12000,
        usage: { include: true },
      }),
    });
    j = await r.json().catch(() => ({}));
  } catch (e) {
    r = null;
    j = { error: { message: String(e) } };
  }
  let v = null;
  try {
    const s = String(j?.choices?.[0]?.message?.content || "");
    v = JSON.parse(s.slice(s.indexOf("{"), s.lastIndexOf("}") + 1) || "null");
  } catch {}
  return { http: r ? r.status : 0, iyi: !!(r && r.ok && v), v, maliyet: sayiMi(j?.usage?.cost), girdi: j?.usage?.prompt_tokens, ms: Date.now() - t0, hata: r && r.ok ? undefined : desenKes(j?.error?.message, 200) };
}

function gorTemizle(v, tur, dil) {
  if (!v || v.tarif_var !== true) return { ok: false, neden: desenKes(v && v.neden, 160) || (tur === "yemek" ? "Fotoğrafta bir yemek göremedim. Tabağı yakından ve aydınlıkta çekmeyi dener misin?" : "Burada pişirilecek bir tarif bulamadım. Başka bir bağlantı dener misin?") };
  const s = dolapTarifTemizle(v, dil);
  if (!s.ok) return { ok: false, neden: "Tariften yeterince adım çıkaramadım. Başka bir kaynak dener misin?" };
  const kisi = Math.round(Number(v.kisi));
  const tarif = {
    ...s.tarif,
    kisi: kisi >= 1 && kisi <= 12 ? kisi : 2,
    alerjen: [...new Set((Array.isArray(v.alerjen) ? v.alerjen : []).filter((a) => GOR_ALERJEN.includes(a)))],
    diyet: [...new Set((Array.isArray(v.diyet) ? v.diyet : []).filter((a) => a === "vejetaryen" || a === "vegan"))],
  };
  if (tarif.diyet.includes("vegan") && !tarif.diyet.includes("vejetaryen")) tarif.diyet.unshift("vejetaryen");
  for (const k of ["alerjen", "diyet", "guvenlik"]) if (!tarif[k].length) delete tarif[k];
  return { ok: true, tarif, belirsiz: (Array.isArray(v.belirsiz) ? v.belirsiz : []).slice(0, 5).map((b) => desenKes(b, 180)).filter(Boolean) };
}

const GOR_HATA = {
  gizli: "Bu gönderi açılamadı; gizli ya da kaldırılmış olabilir. Herkese açık bir bağlantı dener misin?",
  okunamadi: "Bu bağlantıyı okuyamadım. Gönderinin açıklamasını kopyalayıp aşağıya yapıştırır ya da ekran görüntüsünü tarif fotoğrafı olarak ekler misin?",
};

/**
 * Kaynağı okur ve modelden tarif ister. Hak ve sayaçlar burada değil, istekte sayılır; öz test de bunu çağırır.
 * k: { baglanti?, metin?, gorseller?, tur: "baglanti" | "yemek" }
 */
async function gorCalis(ayar, anahtar, k, dil, modelYok = false) {
  const kayit = { tur: k.tur };
  let kaynak = null;
  let icerik = null;
  let kaynakSonuc = null;
  let tur;
  if (k.tur === "yemek") {
    tur = "yemek";
    kaynak = { tur: "yemek" };
    icerik = [{ type: "text", text: "Yemeğin fotoğrafı:" + (k.metin ? "\nKullanıcının notu: " + k.metin : "") }, ...k.gorseller.map((url) => ({ type: "image_url", image_url: { url } }))];
  } else {
    // Bağlantı ve yapıştırılan yazı birlikte okunur: bağlantı yazının içinde de olabilir, kalan yazı ek açıklamadır.
    const ayir = gorBaglantiAyir([k.baglanti || "", k.metin || ""].join("\n"));
    const ekMetin = ayir.metin.slice(0, 6000);
    const c = ayir.url ? gorBaglantiCoz(ayir.url) : null;
    if (ayir.url && (!c || c.hata)) return { ok: false, kod: "baglanti", neden: "Bu bağlantı bir gönderiye ya da tarife gitmiyor. Gönderinin kendi bağlantısını kopyalayıp yapıştırır mısın?", kayit };
    if (!c) {
      // Yalnız yazı yapıştırılmış (bağlantısız açıklama ya da tarif).
      const metin = ekMetin;
      if (metin.replace(/\s/g, "").length < 20) return { ok: false, kod: "bos", neden: "Bir bağlantı ya da tarif yazısı yapıştır.", kayit };
      tur = "metin";
      kaynak = { tur: "metin" };
      icerik = [{ type: "text", text: "Kullanıcının yapıştırdığı yazı:\n" + metin }];
    } else {
      tur = c.platform;
      kayit.platform = c.platform;
      const o = c.platform === "youtube" ? await gorYoutube(c) : c.platform === "tiktok" ? await gorTiktok(c) : c.platform === "instagram" ? await gorInstagram(c) : await gorWeb(c);
      kaynakSonuc = o;
      kayit.kaynak_durum = o.durum ?? 200;
      if (o.tani) kayit.tani = o.tani;
      if (!o.ok && !ekMetin) return { ok: false, kod: o.kod, neden: GOR_HATA[o.kod] || GOR_HATA.okunamadi, kayit };
      if (o.ok && c.platform === "youtube" && o.sure_sn && o.sure_sn > ayar.gor_video_max_sn) return { ok: false, kod: "uzun", neden: "Bu video çok uzun. Daha kısa bir tarif videosu dener misin?", kayit: { ...kayit, sure_sn: o.sure_sn } };
      if (o.ok && c.platform === "youtube" && !o.sure_sn && !o.kisa) {
        // Süresi okunamayan uzun video modele gitmez (maliyeti bilinmez): başlık ve açıklamayla okunur.
        kayit.sure_bilinmiyor = true;
        if (!ayar.gor_video_bilinmeyen) o.video = null;
        if (!o.video && !o.aciklama && !ekMetin) return { ok: false, kod: "okunamadi", neden: GOR_HATA.okunamadi, kayit };
      }
      kaynak = { tur: c.platform, url: (o.ok && o.url) || c.url, ...(o.ok && o.ad ? { ad: o.ad } : {}), ...(o.ok && o.yazar ? { yazar: o.yazar } : {}) };
      kayit.sure_sn = o.sure_sn;
      kayit.aciklama_n = o.ok ? (o.aciklama || "").length : 0;
      kayit.gorsel = !!(o.ok && o.gorsel);
      kayit.veri = o.veri || undefined;
      kayit.video = !!(o.ok && o.video);
      const satirlar = [
        `${GOR_PLATFORM[c.platform]} kaynağı.`,
        o.ok && o.ad && c.platform !== "tiktok" && c.platform !== "instagram" ? "Başlık: " + o.ad : "",
        o.ok && o.yazar ? "Hesap ya da site: " + o.yazar : "",
        o.ok && o.aciklama ? (c.platform === "web" ? o.aciklama : "Açıklama:\n" + o.aciklama) : "",
        ekMetin ? "Kullanıcının yapıştırdığı açıklama:\n" + ekMetin : "",
      ].filter(Boolean);
      icerik = [{ type: "text", text: satirlar.join("\n") }];
      if (o.ok && o.video) icerik.push({ type: "video_url", video_url: { url: o.video } });
      if (o.ok && o.gorsel) icerik.push({ type: "image_url", image_url: { url: o.gorsel } });
      if (!o.ok) tur = "metin";
    }
  }
  if (modelYok) return { ok: true, kaynak, kayit, kapak: await gorKapak(kaynakSonuc), icerik: icerik.map((x) => (x.type === "text" ? { type: "text", text: x.text.slice(0, 600) } : { type: x.type })) };
  const model = tur === "youtube" ? ayar.gor_video_model : ayar.gor_model;
  const m = await gorModel(anahtar, model, tur, dil, icerik);
  Object.assign(kayit, { model, http: m.http, maliyet: m.maliyet, girdi: m.girdi, ms: m.ms, hata: m.hata });
  if (!m.iyi) return { ok: false, kod: "model", neden: "Tarif şu an çıkarılamadı. Biraz sonra tekrar dener misin?", kayit };
  const s = gorTemizle(m.v, tur, dil);
  kayit.adim = s.ok ? s.tarif.adimlar.length : 0;
  if (!s.ok) return { ok: false, kod: "tarif_yok", neden: s.neden, kayit };
  return { ok: true, tarif: s.tarif, belirsiz: s.belirsiz, kaynak, kayit, kapak: await gorKapak(kaynakSonuc) };
}

/** Kaynağın kapak karesi (telefonda tarifin kapağı olur): küçükse olduğu gibi, büyükse gönderilmez. */
async function gorKapak(o) {
  if (!o || !o.ok) return null;
  const sigar = (x) => (x && x.length <= 700_000 ? x : null);
  if (o.gorsel) return sigar(o.gorsel);
  for (const adr of [o.kapakAdr, o.kapakYedek]) {
    if (!adr) continue;
    const v = sigar(await gorselVeri(adr));
    if (v) return v;
  }
  return null;
}

async function gorIstek(req, env, ctx, url) {
  if (!uygulamadanMi(req, url)) return json({ ok: false, kod: "koken", neden: "Sofrato yalnız telefon uygulamasında çalışır." }, 403);
  const g = await req.json().catch(() => ({}));
  const cihaz = String(g.cihaz || "");
  if (!cihazMi(cihaz)) return json({ ok: false, kod: "cihaz", neden: "Geçersiz cihaz." }, 400);
  const tur = g.tur === "yemek" ? "yemek" : "baglanti";
  const gorseller = Array.isArray(g.gorseller) ? g.gorseller.filter((x) => typeof x === "string") : [];
  if (tur === "yemek" && (!gorseller.length || gorseller.length > 3 || gorseller.some((x) => !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(x) || x.length > 2_800_000)))
    return json({ ok: false, kod: "gorsel", neden: "Fotoğraf okunamadı. Başka bir fotoğraf seçer misin?" }, 400);
  const baglanti = typeof g.baglanti === "string" ? g.baglanti.slice(0, 2000) : "";
  const metin = typeof g.metin === "string" ? g.metin.slice(0, 8000) : "";
  if (tur === "baglanti" && !baglanti.trim() && metin.replace(/\s/g, "").length < 20) return json({ ok: false, kod: "bos", neden: "Bir bağlantı ya da tarif yazısı yapıştır." }, 400);
  if (tur === "baglanti") {
    // Bozuk ya da gönderiye gitmeyen bağlantı hak ve sayaçlardan düşmeden geri çevrilir.
    const ayir = gorBaglantiAyir([baglanti, metin].join("\n"));
    const c = ayir.url ? gorBaglantiCoz(ayir.url) : null;
    if (ayir.url && (!c || c.hata)) return json({ ok: false, kod: "baglanti", neden: "Bu bağlantı bir gönderiye ya da tarife gitmiyor. Gönderinin kendi bağlantısını kopyalayıp yapıştırır mısın?" }, 400);
  }
  const m = merkez(env);
  const platform = magazaPlatformu(req);
  const ayar = await m.hakAyarlari(platform);
  const d = await m.cihazDurumu(cihaz, platform);
  const hak = await desenHakki(env, ayar, cihaz, d.plan);
  if (!hak.acik) return json({ ok: false, kod: "kapali", neden: "Tarif okuma şu an kapalı.", hak }, 403);
  if (hak.kalan <= 0) return json({ ok: false, kod: "hak", neden: hak.sinirsiz ? "Bugünlük tarif okuma hakkın doldu. Yarın yeniden okutabilirsin." : "Deneme tarif okuma hakkını kullandın.", hak }, 402);
  const anahtar = await m.anahtar();
  if (!anahtar) return json({ ok: false, kod: "anahtar_yok", neden: "Tarif okuma henüz açılmadı. Biraz sonra tekrar dene.", hak }, 503);
  if (await butceDurdurur(m, d, platform)) return json({ ok: false, kod: "yogun", neden: "Tarif okuma bugün çok yoğun. Yarın tekrar dene.", hak }, 429);
  // Her deneme modele (ya da kaynağa) maliyet çıkarır: cihaz, ağ (ücretsiz planda) ve toplam günlük sayılır (tarif okumayla ortak).
  const gn = gun();
  const artir = (k) => env.DB.prepare("INSERT INTO desen_sayac (anahtar, gun, n) VALUES (?, ?, 1) ON CONFLICT(anahtar, gun) DO UPDATE SET n = n + 1 RETURNING n").bind(k, gn);
  const sayaclar = [artir("toplam"), artir("c:" + cihaz)];
  if (d.plan === "ucretsiz") sayaclar.push(artir("ip:" + (await ipKimligi(req, env))));
  const [toplamN, cihazN, agN = 0] = (await env.DB.batch(sayaclar)).map((x) => x.results?.[0]?.n || 0);
  if (toplamN > ayar.desen_toplam_gunluk) return json({ ok: false, kod: "yogun", neden: "Tarif okuma bugün çok yoğun. Yarın tekrar dene.", hak }, 429);
  if (cihazN > ayar.desen_cihaz_gunluk) return json({ ok: false, kod: "cihaz_tavan", neden: "Bugün çok deneme yaptın. Yarın tekrar dene.", hak }, 429);
  if (agN > ayar.desen_ag_gunluk) return json({ ok: false, kod: "ag_tavan", neden: "Bu ağdan bugünkü tarif okuma hakkı doldu. Yarın tekrar dene.", hak }, 429);
  const dil = dilKodu(g.dil);
  const s = await gorCalis(ayar, anahtar, { tur, baglanti, metin, gorseller }, dil);
  ctx.waitUntil(kaydet(env, "gor", { cihaz: cihaz.slice(0, 8), ok: s.ok, kod: s.ok ? undefined : s.kod, ...s.kayit }));
  if (!s.ok) return json({ ok: false, kod: s.kod, neden: s.neden, hak });
  const id = rastgele(12).toLowerCase().replace(/[^a-z0-9]/g, "x");
  const say = await env.DB.prepare("SELECT COUNT(*) AS n FROM desen WHERE cihaz = ?").bind(cihaz).first();
  const tarif = { ...s.tarif, gor: s.kaynak.tur, kaynak: s.kaynak, renk: DESEN_RENK[(say?.n || 0) % DESEN_RENK.length] };
  await env.DB.prepare("INSERT INTO desen (id, cihaz, zaman, veri, tur) VALUES (?, ?, ?, ?, 'gor')").bind(id, cihaz, Date.now(), JSON.stringify(tarif)).run();
  return json({ ok: true, tarif: { id: "desen-" + id, desen: true, ...tarif }, belirsiz: s.belirsiz, hak: { ...hak, kalan: Math.max(0, hak.kalan - 1) }, ...(s.kapak ? { kapak: s.kapak } : {}) });
}

// ---------- dolabı fotoğrafla ----------
// Buzdolabı, kiler ya da tezgâh fotoğrafından (en çok 3) görünen malzemeler. Fotoğraf saklanmaz, yalnız modele gider;
// liste uygulamaya döner, uygulama Dolap'a yazar. Sayaçlar Dolap'la ortaktır.
const DOLAP_FOTO_SEMA = {
  type: "object",
  additionalProperties: false,
  required: ["malzemeler", "neden"],
  properties: {
    malzemeler: { type: "array", items: { type: "object", additionalProperties: false, required: ["ad", "emin"], properties: { ad: { type: "string" }, emin: { type: "boolean" } } } },
    neden: { type: "string" },
  },
};
const DOLAP_FOTO_TALIMAT = `Sen Sofrato'nun şefisin. Kullanıcı buzdolabının, kilerinin, dolabının ya da tezgâhının fotoğrafını gönderdi. Yemek yapmakta kullanılabilecek, fotoğrafta görünen malzemeleri listele.

Kurallar:
- Malzemenin genel adını yaz, marka yazma: "yumurta", "domates", "kaşar peyniri", "tavuk göğsü", "yoğurt", "salça". Küçük harfle ve tekil yaz ("domatesler" değil "domates").
- Yalnız gördüğünü yaz. Kapalı kutu, kavanoz ya da poşetin içinde ne olduğu anlaşılmıyorsa yazma. Büyük olasılıkla doğru ama emin olmadığın malzemede emin false olsun.
- Su, gazlı içecek, ilaç, temizlik ürünü ve yemek olmayan şeyleri yazma; süt ve meyve suyu gibi yemekte kullanılabilenleri yaz.
- En çok 30 malzeme; aynı şeyi iki kez yazma.
- Fotoğrafta yiyecek görünmüyorsa malzemeler boş liste olsun ve "neden" alanına kısa, nazik bir cümle yaz (ör. "Fotoğrafta yiyecek göremedim."); değilse neden boş.`;

async function dolapFotoIstek(req, env, ctx, url) {
  if (!uygulamadanMi(req, url)) return json({ ok: false, kod: "koken", neden: "Sofrato yalnız telefon uygulamasında çalışır." }, 403);
  const g = await req.json().catch(() => ({}));
  const cihaz = String(g.cihaz || "");
  if (!cihazMi(cihaz)) return json({ ok: false, kod: "cihaz", neden: "Geçersiz cihaz." }, 400);
  const gorseller = Array.isArray(g.gorseller) ? g.gorseller.filter((x) => typeof x === "string") : [];
  if (!gorseller.length || gorseller.length > 3 || gorseller.some((x) => !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(x) || x.length > 2_800_000))
    return json({ ok: false, kod: "gorsel", neden: "Fotoğraf okunamadı. Başka bir fotoğraf seçer misin?" }, 400);
  const m = merkez(env);
  const ayar = await m.ayarlar();
  if (!ayar.dolap_acik) return json({ ok: false, kod: "kapali", neden: "Dolabı fotoğrafla şu an kapalı. Malzemeleri yazarak ekleyebilirsin." }, 403);
  const anahtar = await m.anahtar();
  if (!anahtar) return json({ ok: false, kod: "anahtar_yok", neden: "Dolabı fotoğrafla henüz açılmadı. Malzemeleri yazarak ekleyebilirsin." }, 503);
  const platform = magazaPlatformu(req);
  const d = await m.cihazDurumu(cihaz, platform);
  if (await butceDurdurur(m, d, platform)) return json({ ok: false, kod: "yogun", neden: "Şef bugün çok yoğun. Yarın yine buradayız." }, 429);
  const gn = gun();
  const artir = (k) => env.DB.prepare("INSERT INTO desen_sayac (anahtar, gun, n) VALUES (?, ?, 1) ON CONFLICT(anahtar, gun) DO UPDATE SET n = n + 1 RETURNING n").bind(k, gn);
  const sayaclar = [artir("dolap:toplam"), artir("dolap:c:" + cihaz)];
  if (d.plan === "ucretsiz") sayaclar.push(artir("dolap:ip:" + (await ipKimligi(req, env))));
  const [toplamN, cihazN, agN = 0] = (await env.DB.batch(sayaclar)).map((x) => x.results?.[0]?.n || 0);
  if (toplamN > ayar.dolap_toplam_gunluk) return json({ ok: false, kod: "yogun", neden: "Şef bugün çok yoğun. Yarın yine buradayız." }, 429);
  if (cihazN > ayar.dolap_cihaz_gunluk || agN > ayar.dolap_ag_gunluk) return json({ ok: false, kod: "tavan", neden: "Bugünlük şef hakkın doldu. Malzemeleri yazarak ekleyebilirsin." }, 429);
  const dil = dilKodu(g.dil);
  const t0 = Date.now();
  let r, j;
  try {
    r = await fetch(OR + "/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: "Bearer " + anahtar, "Content-Type": "application/json", "HTTP-Referer": ALAN, "X-Title": "Sofrato" },
      body: JSON.stringify({
        model: ayar.dolap_model,
        // Gizlilik metnindeki "Google 55 güne kadar" sözü AI Studio içindir; Google modeli Vertex'e gitmesin.
        ...(String(ayar.dolap_model).startsWith("google/") ? { provider: { only: ["google-ai-studio"] } } : {}),
        messages: [
          { role: "system", content: DOLAP_FOTO_TALIMAT + yanitDili(dil) },
          { role: "user", content: [{ type: "text", text: "Dolabın fotoğrafı:" }, ...gorseller.map((u) => ({ type: "image_url", image_url: { url: u } }))] },
        ],
        response_format: { type: "json_schema", json_schema: { name: "dolap_foto", strict: true, schema: DOLAP_FOTO_SEMA } },
        reasoning: { effort: "low" },
        max_tokens: 3000,
        usage: { include: true },
      }),
    });
    j = await r.json().catch(() => ({}));
  } catch (e) {
    r = null;
    j = { error: { message: String(e) } };
  }
  let v = null;
  try {
    const s = String(j?.choices?.[0]?.message?.content || "");
    v = JSON.parse(s.slice(s.indexOf("{"), s.lastIndexOf("}") + 1) || "null");
  } catch {}
  const gorulen = new Set();
  const malzemeler = (Array.isArray(v?.malzemeler) ? v.malzemeler : [])
    .map((x) => ({ ad: desenKes(String(x?.ad || "").replace(/[\u0000-\u001f<>{}\[\]`"]/g, " "), 40), emin: x?.emin !== false }))
    .filter((x) => x.ad && !gorulen.has(x.ad.toLocaleLowerCase("tr")) && gorulen.add(x.ad.toLocaleLowerCase("tr")))
    .slice(0, 30);
  ctx.waitUntil(kaydet(env, "dolap", { tur: "foto", cihaz: cihaz.slice(0, 8), ok: malzemeler.length > 0, http: r ? r.status : 0, n: malzemeler.length, foto: gorseller.length, model: ayar.dolap_model, maliyet: sayiMi(j?.usage?.cost), ms: Date.now() - t0, hata: r && r.ok ? undefined : desenKes(j?.error?.message, 200) }));
  if (!r || !r.ok || !v) return json({ ok: false, kod: "model", neden: "Şef şu an fotoğrafa bakamadı. Biraz sonra tekrar dener misin?" });
  if (!malzemeler.length) return json({ ok: false, kod: "bos", neden: desenKes(v.neden, 160) || "Fotoğrafta yiyecek göremedim. Dolabın içini aydınlıkta çekmeyi dener misin?" });
  return json({ ok: true, malzemeler });
}

/** Öz test: bağlantıyı Worker'ın içinden okur (modelYok: true ise yalnız kaynak), modelden tarif ister; kayıt saklanmaz. */
async function gorTest(env, istek) {
  const m = merkez(env);
  const ayar = await m.ayarlar();
  const anahtar = istek.model === false ? null : await m.anahtar();
  if (istek.model !== false && !anahtar) return { ok: false, hata: "anahtar yok" };
  const s = await gorCalis(ayar, anahtar, { tur: istek.tur === "yemek" ? "yemek" : "baglanti", baglanti: String(istek.baglanti || ""), metin: String(istek.metin || ""), gorseller: [] }, dilKodu(istek.dil), istek.model === false);
  return {
    baglanti: String(istek.baglanti || "").slice(0, 120),
    ok: s.ok,
    kod: s.kod,
    neden: s.neden,
    kaynak: s.kaynak,
    kayit: s.kayit,
    kapak_kb: s.kapak ? Math.round(s.kapak.length / 1024) : 0,
    icerik: s.icerik,
    tarif: s.tarif ? { baslik: s.tarif.baslik, alt: s.tarif.alt, kisi: s.tarif.kisi, raf: s.tarif.raf, malzeme: s.tarif.malzemeler.slice(0, 8).map((x) => [x.miktar, x.birim, x.ad].filter(Boolean).join(" ")), adimlar: s.tarif.adimlar.map((a) => a.baslik), alerjen: s.tarif.alerjen, diyet: s.tarif.diyet } : undefined,
    belirsiz: s.belirsiz,
  };
}

// ---------- abonelik: RevenueCat ----------
// Uygulama RevenueCat'e cihaz kimliğiyle bağlanır (appUserID = cihaz). Bildirimin içeriğine güvenilmez: bildirim
// yalnız tetiktir. Sunucu müşteriyi RevenueCat'ten, uygulamanın kendi okuduğu yerden (genel SDK anahtarıyla) yeniden
// okur ve planı oradaki etkin yetkiden kurar. Sahte bir bildirim kimseye abonelik açamaz; gizli kod gerekmez.
const cihazMi = (x) => typeof x === "string" && /^[a-zA-Z0-9-]{16,64}$/.test(x);
const sayiMi = (x) => (typeof x === "number" && Number.isFinite(x) ? x : null);
const RC_API = "https://api.revenuecat.com/v1/subscribers/";
const RC_ARALIK_MS = 3000; // aynı cihaz için RevenueCat'e en sık bu aralıkla sorulur
const RC_SURE_MS = 8000; // RevenueCat bu sürede yanıt vermezse okunamadı sayılır
const YENILEME_PAYI_MS = 6 * 3600e3; // yenilenmesi beklenen abonelik dönem bitince en çok bu kadar daha sürer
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
  const r = await fetch(RC_API + encodeURIComponent(cihaz), { headers: { Authorization: "Bearer " + anahtar, Accept: "application/json" }, signal: AbortSignal.timeout(RC_SURE_MS) }).catch((e) => ({ ok: false, status: String(e) }));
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

// Google yenileme ödemesini dönem bittikten sonra, kimi zaman saatler sonra bildirir; o arada yetki boş görünür. Yenilenmesi açık
// abonelik bu sürede kapatılmaz (revenuecat.com/docs/customers/google-play-renewal-extensions).
function yenilenmesiBekleniyor(abone, urun, bitis, simdi) {
  const kok = String(urun || "").split(":")[0];
  const a = Object.entries(abone.subscriptions || {}).find(([ad]) => ad.split(":")[0] === kok)?.[1];
  return !!a && a.store === "play_store" && simdi - bitis < YENILEME_PAYI_MS && !a.unsubscribe_detected_at && !a.billing_issues_detected_at && !a.refunded_at && !a.auto_resume_date;
}

// Etkin yetkiden plan: Baş Şef, Şef'ten önce gelir. Ödeme sorunu ek süresi de etkin sayılır.
function rcPlan(abone, simdi) {
  const ms = (t) => (t ? Date.parse(t) || 0 : 0);
  // Önce süresi geçmemiş planlar: yenilenmesi beklenen eski plan, geçilen ve ödenmiş yeni planın önüne geçmez.
  for (const [plan, bekleyen] of [["bassef", false], ["sef", false], ["bassef", true], ["sef", true]]) {
    const y = abone.entitlements && abone.entitlements[plan];
    if (!y) continue;
    const suresiz = y.expires_date == null;
    let bitis = Math.max(ms(y.expires_date), ms(y.grace_period_expires_date));
    if (!suresiz && bitis <= simdi) {
      if (!bekleyen || !yenilenmesiBekleniyor(abone, y.product_identifier, bitis, simdi)) continue;
      bitis += YENILEME_PAYI_MS;
    }
    const bas = ms(y.purchase_date) || simdi;
    return { plan, bas, bitis: suresiz ? simdi + 31 * 86400e3 : bitis, urun: y.product_identifier || null };
  }
  return null;
}

// Cihazın planını RevenueCat'ten yeniden okuyup yazar; aynı cihaza sık sorulmaz. Henüz ders başlatmamış (satırı olmayan)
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
  try {
    await paketleriIsle(env, await merkez(env).ayarlar(), cihaz, abone);
  } catch (e) {
    console.log("paket", String(e));
    return { hata: true };
  }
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

// Cihazın geçerli paket bakiyesi: süresi bitmemiş, harcanmamış paketler; en yakın bitiş (süresizse null). adet: bitenler dahil
// işlenen bütün alımlar (uygulama, mağazada görünüp buraya düşmemiş alımı bununla fark eder).
async function paketBakiye(env, cihaz, simdi = Date.now()) {
  const [r, n] = await env.DB.batch([
    env.DB.prepare("SELECT COALESCE(SUM(sn - harcanan), 0) AS sn, MIN(bitis) AS bitis FROM paket WHERE cihaz = ? AND harcanan < sn AND (bitis IS NULL OR bitis > ?)").bind(cihaz, simdi),
    env.DB.prepare("SELECT COUNT(*) AS adet FROM paket WHERE cihaz = ?").bind(cihaz),
  ]);
  return { sn: r.results?.[0]?.sn || 0, bitis: r.results?.[0]?.bitis || null, adet: n.results?.[0]?.adet || 0 };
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
    // Az önce başka bir istekle okunduysa, bildirimdeki değişiklik kaçmasın diye kısa süre sonra yeniden okunur.
    const son = s.atlandi ? await bekle(RC_ARALIK_MS + 500).then(() => rcEsitle(env, id, true)) : s;
    if (!son?.abone) continue;
    islenen++;
    if (id === e.app_user_id) asil = son.abone;
  }
  // Okunamayan cihaz varsa bildirim geri çevrilir: RevenueCat 200 dışındaki yanıtta aynı olayı sonra yeniden gönderir (5 kez).
  if (islenen < kimlikler.length) return json({ ok: false, cihaz: islenen, hata: "sonra" }, 503);
  // Gelir monitörü için kayıt: yalnız ürünü RevenueCat'te doğrulanan bilinen cihaz. Ürünsüz olay (ör. TRANSFER) bilinen cihazla yazılır.
  const bilinen = cihazMi(e.app_user_id) && (await env.DB.prepare("SELECT 1 AS v FROM cihaz WHERE id = ?").bind(e.app_user_id).first());
  if (bilinen) {
    const urun = String(e.new_product_id || e.product_id || "").slice(0, 100) || null;
    if (!asil) asil = await rcMusteri(ayar, e.app_user_id);
    const dogru = urun ? asil && rcUrun(asil, urun) : { sandbox: e.environment === "SANDBOX" };
    if (dogru) {
      const oz = {}; // mağaza ülkesi yazılmaz: gizlilik beyanında konum yok
      for (const k of ["period_type", "purchased_at_ms", "expiration_at_ms", "cancel_reason", "expiration_reason", "is_trial_conversion", "transaction_id", "original_transaction_id", "takehome_percentage", "offer_code"]) if (e[k] != null) oz[k] = e[k];
      await env.DB.prepare("INSERT OR IGNORE INTO odeme (id, zaman, cihaz, tur, urun, magaza, fiyat, para, fiyat_usd, ham, ortam) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
        .bind(e.id.slice(0, 100), sayiMi(e.event_timestamp_ms) || Date.now(), e.app_user_id, e.type.slice(0, 40), urun, String(e.store || "").slice(0, 30) || null, sayiMi(e.price_in_purchased_currency), String(e.currency || "").slice(0, 8) || null, sayiMi(e.price), JSON.stringify(oz), dogru.sandbox ? "SANDBOX" : "PRODUCTION")
        .run();
    }
  }
  return json({ ok: true, cihaz: islenen });
}

// Uygulamanın kökenleri (Capacitor: iOS capacitor://localhost, Android https://localhost). Tarayıcı her WebSocket'te
// Origin gönderir; başka bir kökenden gelen canlı ders isteği reddedilir (web'de ders yok). Origin'siz istek uygulama
// katmanından ya da betikten gelir; kota ve ağ sınırları onları da sınırlar.
const UYGULAMA_KOKEN = new Set(["capacitor://localhost", "https://localhost", "http://localhost", "ionic://localhost"]);
function uygulamadanMi(req, url) {
  const o = req.headers.get("Origin");
  return !o || UYGULAMA_KOKEN.has(o) || yerelMi(url);
}

async function canliBaglan(req, env, url) {
  if (req.headers.get("Upgrade") !== "websocket") return json({ ok: false, hata: "WebSocket bekleniyor" }, 426);
  if (!uygulamadanMi(req, url)) return json({ ok: false, hata: "Sofrato yalnız telefon uygulamasında çalışır." }, 403);
  const id = env.OTURUM.newUniqueId();
  const u = new URL(req.url);
  u.searchParams.set("_ip", await ipKimligi(req, env));
  u.searchParams.set("_id", id.toString());
  return env.OTURUM.get(id).fetch(new Request(u.toString(), req));
}

// ---------- Merkez: anahtar, ayarlar, kota ----------
export class Merkez extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.aktif = new Map(); // cihaz -> açık oturumun kimliği
  }
  async ayarlar() {
    return { ...VARSAYILAN, ...((await this.ctx.storage.get("ayarlar")) || {}) };
  }
  /**
   * Hak hesabında geçerli ayarlar: mağaza incelemesi sürerken ücretsiz haklar yüksektir. Saklanmaz, düşürmez. Uygulama bir
   * mağazada yayına girince (magaza_ios, magaza_android) oradan gelenler için inceleme biter, ötekinin incelemecisi hakkını korur;
   * nereden geldiği bilinmeyen için ilk yayınla biter.
   */
  async hakAyarlari(platform = "") {
    const a = await this.ayarlar();
    const yayinda = platform === "ios" ? +a.magaza_ios : platform === "android" ? +a.magaza_android : +a.magaza_ios || +a.magaza_android;
    if (!yayinda && Date.parse(a.inceleme_bitis) > Date.now()) {
      a.ucretsiz_sn = Math.max(a.ucretsiz_sn, a.inceleme_sn);
      a.ip_gunluk_sn = Math.max(a.ip_gunluk_sn, a.inceleme_ip_sn);
      a.desen_deneme = Math.max(a.desen_deneme, a.inceleme_desen);
      a.desen_cihaz_gunluk = Math.max(a.desen_cihaz_gunluk, a.inceleme_desen * 2);
      a.desen_ag_gunluk = Math.max(a.desen_ag_gunluk, a.inceleme_desen_ag);
      a.butce_pay_usd = 0;
    }
    return a;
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
    if (!["bassef", "abone", "hepsi"].includes(a.desen_plan)) a.desen_plan = "bassef";
    if (yeni.ses === "-") a.ses = "";
    await this.ctx.storage.put("ayarlar", a);
    return a;
  }
  async anahtar() {
    return this.env.OPENROUTER_API_KEY || (await this.ctx.storage.get("or_anahtar")) || null;
  }
  // Instacart Developer Platform anahtarı: yönetim sayfasından girilir, yalnız depoda durur, hiçbir yerde gösterilmez.
  async instacart() {
    const x = await this.ctx.storage.get("instacart");
    return x?.anahtar ? x : null;
  }
  async instacartYaz(anahtar, ortam) {
    if (!anahtar) return void (await this.ctx.storage.delete("instacart"));
    await this.ctx.storage.put("instacart", { anahtar, ortam: ortam === "gelistirme" ? "gelistirme" : "uretim", zaman: Date.now() });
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
    u.searchParams.set("key_label", "Sofrato canli şef");
    // Anahtarın kendi harcama sınırı (OpenRouter tarafında): Mirac 20 Ara 18.28 UTC en çok 20 USD mutfak testi onayladı.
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
  /** OpenRouter anahtarında kalan bütçenin son ölçümü (on dakikada bir tazelenir); ölçüm yoksa null, sınırsız anahtarda kalan_usd null. */
  async butce() {
    return (await this.ctx.storage.get("butce")) || null;
  }
  /**
   * Bütçe azaldı mı: ücretsiz kullanım durur ki parasını ödeyen şefsiz kalmasın. Satış kapalıyken pay ayrılmaz (ödeyen yok),
   * mağaza incelemesi sürerken de (incelemeci ücretsiz kullanıcıdır, hakAyarlari). Bir saatten eski ölçüm kimseyi durdurmaz.
   */
  async butceAz(platform = "") {
    const [a, b] = await Promise.all([this.hakAyarlari(platform), this.butce()]);
    return !!a.satis_acik && typeof b?.kalan_usd === "number" && Date.now() - b.olcum_ts < 3600e3 && b.kalan_usd < a.butce_pay_usd;
  }
  /** Bugünkü canlı süre (sn): toplam ve yalnız ücretsiz denemeler (ip_gun'daki "*" satırı bütün ağların toplamıdır). */
  async gunSuresi() {
    const [t, u] = await this.env.DB.batch([
      this.env.DB.prepare("SELECT sn FROM gunluk WHERE gun = ?").bind(gun()),
      this.env.DB.prepare("SELECT sn FROM ip_gun WHERE ip = '*' AND gun = ?").bind(gun()),
    ]);
    return { toplam: t.results?.[0]?.sn || 0, ucretsiz: u.results?.[0]?.sn || 0 };
  }
  async cihazDurumu(cihaz, platform = "") {
    const a = await this.hakAyarlari(platform);
    const oku = () => this.env.DB.prepare("SELECT kullanilan_sn, ek_sn, plan, plan_bitis, plan_bas, plan_olay_ms, donem_bas, donem_sn0 FROM cihaz WHERE id = ?").bind(cihaz).first();
    const bitti = (x) => !!(x && x.plan && x.plan !== "ucretsiz" && (x.plan_bitis || 0) <= Date.now());
    let c = await oku();
    // Dönemi bitmiş görünen abonelik (kişi uygulamayı haftalar sonra açmış da olabilir): yenileme bildirimi gecikmiş ya da kaçmış
    // olabilir, "süren bitti" demeden RevenueCat'ten okunur. Dönem bittikten sonra az önce sorulduysa (aynı istekte) ikinci kez beklenmez.
    if (bitti(c) && !(c.plan_olay_ms > c.plan_bitis && Date.now() - c.plan_olay_ms < RC_SURE_MS + RC_ARALIK_MS)) {
      await rcEsitle(this.env, cihaz).catch((e) => console.log("rc", String(e)));
      c = await oku();
    }
    const simdi = Date.now();
    // RevenueCat okunamadıysa plan kapanmaz: parasını ödeyen kişi başkasının arızasında kapıda kalmasın.
    const bekleyen = bitti(c) && simdi - c.plan_bitis < YENILEME_PAYI_MS;
    // Ek dakika paketleri: plan ya da ücretsiz süre bitince harcanır. kalan_sn ikisinin toplamıdır, taban_kalan_sn yalnız plan/ücretsiz süre.
    const pk = await paketBakiye(this.env, cihaz, simdi);
    const paketler = a.satis_acik ? Object.fromEntries([...paketHaritasi(a)].map(([u, sn]) => [u, Math.round(sn / 60)])) : null;
    const ortak = {
      satis: !!a.satis_acik, planlar: { sef_dk: a.sef_dk, bassef_dk: a.bassef_dk }, rc: a.satis_acik ? { ios: a.rc_ios, android: a.rc_android } : null,
      paket_sn: pk.sn, paket_bitis: pk.bitis, paket_adet: pk.adet, paketler, paket_gun: +a.paket_gun || 0,
    };
    if (c && c.plan && c.plan !== "ucretsiz" && ((c.plan_bitis || 0) > simdi || bekleyen)) {
      // Abone: dakikalar abonelik ayının başında yenilenir. Ay başındaki toplam kullanım saklanır; veri silme sayacı sıfırlamaz.
      // Yenileme beklenirken önceki ayın kalanı geçerlidir, yeni ayın dakikası yenileme kesinleşince gelir.
      const an = Math.min(simdi, c.plan_bitis - YENILEME_PAYI_MS - 60e3);
      // Apple yenilemenin parasını dönem başlamadan önce (24 saate kadar) alabilir: yeni dönem başlayana kadar eski ay sürer.
      const erken = (c.plan_bas || 0) > simdi;
      const bas = !erken ? ayBasi(c.plan_bas || simdi, an) : c.donem_bas > c.plan_bas - 32 * 86400e3 ? c.donem_bas : simdi;
      let sn0 = c.donem_sn0;
      if (c.donem_bas !== bas || sn0 == null) {
        sn0 = c.kullanilan_sn || 0;
        await this.env.DB.prepare("UPDATE cihaz SET donem_bas = ?, donem_sn0 = ? WHERE id = ?").bind(bas, sn0, cihaz).run();
      }
      // ek_sn (davet ödülü gibi tek seferlik süre) yalnız ücretsiz havuzdadır; aboneye ödül o abonelik ayına eklenir (sureEkle).
      const hak = (c.plan === "bassef" ? a.bassef_dk : a.sef_dk) * 60;
      const taban = Math.max(0, hak - Math.max(0, (c.kullanilan_sn || 0) - sn0));
      return {
        kalan_sn: taban + pk.sn,
        taban_kalan_sn: taban,
        hak_sn: hak,
        donem: "abonelik",
        plan: c.plan,
        plan_bitis: c.plan_bitis,
        yenilenme: erken ? c.plan_bas : ayBasi(c.plan_bas || simdi, an, 1),
        ...(await this.servisDurumu(a, true, platform)),
        ...ortak,
      };
    }
    let kullanilan = c?.kullanilan_sn || 0;
    if (a.ucretsiz_donem === "ay" || a.ucretsiz_donem === "gun") {
      // Dönem başı Türkiye saatine göre: ayın 1'i ya da bugün 00.00.
      const t = new Date(Date.now() + 3 * 3600e3);
      const bas = a.ucretsiz_donem === "ay" ? Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), 1) : Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate());
      const r = await this.env.DB.prepare("SELECT COALESCE(SUM(sure_sn), 0) AS sn FROM oturum WHERE cihaz = ? AND basla >= ?").bind(cihaz, bas - 3 * 3600e3).first();
      kullanilan = r?.sn || 0;
    }
    const hak = a.ucretsiz_sn + (c?.ek_sn || 0);
    const taban = Math.max(0, hak - kullanilan);
    return {
      kalan_sn: taban + pk.sn,
      taban_kalan_sn: taban,
      hak_sn: hak,
      donem: a.ucretsiz_donem,
      plan: "ucretsiz",
      ...(await this.servisDurumu(a, pk.sn > 0, platform)),
      plan_gecti: bitti(c),
      ...ortak,
    };
  }
  /**
   * Canlı şef açık mı; kapalıysa neden: "kurulum" (OpenRouter anahtarı yok) ya da "yogun" (günlük tavan doldu, bütçe azaldı).
   * Parası ödenmiş dakika (abonelik, ek paket) ücretsiz denemelerin günlük süresine ve bütçe payına takılmaz; yalnız güvenlik tavanı vardır.
   */
  async servisDurumu(a, odemeli, platform) {
    if (!(await this.anahtar())) return { servis: false, servis_neden: "kurulum" };
    const g = await this.gunSuresi();
    const dolu = odemeli ? g.toplam >= a.odemeli_tavan_sn : g.ucretsiz >= a.gunluk_tavan_sn || (await this.butceAz(platform));
    return dolu ? { servis: false, servis_neden: "yogun" } : { servis: true, servis_neden: null };
  }
  /** Parasını ödeyen şu an pişirebilir mi: satış açık, güvenlik tavanı dolmamış, şefin bütçesi bitmemiş (eski ölçüme bakılmaz). */
  async odemeliAcik() {
    const [a, g, b, anahtar] = await Promise.all([this.ayarlar(), this.gunSuresi(), this.butce(), this.anahtar()]);
    const bitti = typeof b?.kalan_usd === "number" && Date.now() - b.olcum_ts < 3600e3 && b.kalan_usd < 1;
    return !!anahtar && !!a.satis_acik && g.toplam < a.odemeli_tavan_sn && !bitti;
  }
  /**
   * Oturumu açar. Ücretsiz sınıra takılan istek "tavan" ile döner: yanıtındaki odemeli alanı, uygulamanın planları gösterip
   * göstermeyeceğini söyler. Alanı bilmeyen eski uygulama eskisi gibi yalnız nedeni yazar. adim_say: bu ret sayılsın mı;
   * parası ödenmiş süre güvenlik tavanına takılırsa sayılmaz.
   */
  async oturumBasla(cihaz, ip, oturum, platform) {
    const r = await this.oturumAc(cihaz, ip, oturum, platform);
    if (r.ok || !["gunluk_tavan", "ip_tavan"].includes(r.kod)) return r;
    return { ok: true, adim_say: r.odemeli ? 0 : +(await this.ayarlar()).adim_say, tavan: { kod: r.kod, neden: r.neden, odemeli: await this.odemeliAcik() } };
  }
  async oturumAc(cihaz, ip, oturum, platform) {
    const a = await this.hakAyarlari(platform);
    const anahtar = await this.anahtar();
    if (!anahtar) return { ok: false, kod: "anahtar_yok", neden: "Canlı şef henüz açılmadı. Biraz sonra tekrar dene." };
    // Telefon ağ değiştirince ya da iOS uygulamayı dondurunca eski bağlantının kapandığı haber verilmez: yeni bağlantı
    // geri çevrilmez, eski oturum kapatılır (süresi hak hesabından önce yazılır).
    const eski = this.aktif.get(cihaz);
    if (eski) {
      this.aktif.delete(cihaz);
      await Promise.race([this.env.OTURUM.get(this.env.OTURUM.idFromString(eski)).kapat().catch(() => {}), bekle(3000)]);
    }
    const d = await this.cihazDurumu(cihaz, platform);
    if (d.kalan_sn < 15) return { ok: false, kod: "kota", neden: d.plan === "ucretsiz" ? "Ücretsiz canlı şef süren doldu." : "Bu ayki canlı şef süren doldu." };
    if (d.servis_neden === "yogun") return { ok: false, kod: "gunluk_tavan", odemeli: d.plan !== "ucretsiz" || d.paket_sn > 0, neden: "Canlı şef bugün çok yoğun. Yarın tekrar dene." };
    // Ağ tavanı yalnız ücretsiz denemeler içindir: abone ya da ek dakikası olan aynı ağda da pişirir.
    if (d.plan === "ucretsiz" && !(d.paket_sn > 0)) {
      const ipg = await this.env.DB.prepare("SELECT sn FROM ip_gun WHERE ip = ? AND gun = ?").bind(ip, gun()).first();
      if ((ipg?.sn || 0) >= a.ip_gunluk_sn) return { ok: false, kod: "ip_tavan", neden: "Bu ağdan bugünkü ücretsiz süre doldu. Yarın tekrar dene." };
    }
    this.aktif.set(cihaz, oturum);
    await this.env.DB.prepare("INSERT INTO cihaz (id, ilk, son) VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET son = excluded.son, ilk = COALESCE(cihaz.ilk, excluded.ilk)").bind(cihaz, Date.now(), Date.now()).run();
    return { ok: true, anahtar, ayar: a, kalan_sn: d.kalan_sn, taban_kalan_sn: d.taban_kalan_sn, plan: d.plan };
  }
  async oturumBitti(cihaz, oturum) {
    if (this.aktif.get(cihaz) === oturum) this.aktif.delete(cihaz);
  }
  async aktifSayisi() {
    return this.aktif.size;
  }
}

// OpenRouter bağlantıyı geri çevirdi; birkaç saniye sonra yeniden denemek işe yarar mı? 429: hesapta aynı anda en çok 30
// canlı oturum ve anahtar başına dakikada 20 bağlantı var. 402'nin yalnız "in_flight" olanı (henüz düşmemiş harcama) geçicidir.
const geciciRed = (r) => !r.durum || r.durum === 429 || r.durum >= 500 || (r.durum === 402 && /in_flight/i.test(r.govde || ""));

// ---------- Oturum: tek canlı ders, iki WebSocket arasında aktarım ----------
export class Oturum extends DurableObject {
  async fetch(req) {
    const q = new URL(req.url).searchParams;
    const cihaz = q.get("cihaz") || "";
    const [istemci, sunucu] = Object.values(new WebSocketPair());
    sunucu.accept();
    if (!/^[a-zA-Z0-9-]{16,64}$/.test(cihaz)) {
      sunucu.send(JSON.stringify({ type: "sofrato.durdu", kod: "cihaz", neden: "Geçersiz cihaz." }));
      sunucu.close(4000, "cihaz");
      return new Response(null, { status: 101, webSocket: istemci });
    }
    this.baslat(sunucu, {
      cihaz,
      ayrim: () => ayrimSinifi(req, this.env), // adım sayacı: bağlantıyı kim açtı (dis/biz/robot)
      ip: q.get("_ip") || "",
      id: q.get("_id") || "",
      tarif: (q.get("tarif") || "serbest").slice(0, 40),
      adim: Math.max(0, parseInt(q.get("adim") || "0", 10) || 0),
      devam: q.get("devam") === "1",
      // Kaldığı yerden devam: telefonun tuttuğu konuşma izi ve kaç dakika ara verildiği (yalnız devamda).
      ozet: q.get("devam") === "1" ? temizMetin(q.get("ozet"), 3000) : "",
      dondu: q.get("devam") === "1" && q.has("dondu") ? Math.max(0, Math.min(1440, parseInt(q.get("dondu"), 10) || 0)) : null,
      koptu: q.get("koptu") === "1", // ara verilmedi: telefonun interneti kısa süre koptu
      // Şefin hafızası: telefonda tutulan notlar ve pişirme defterinin özeti. Sunucuda saklanmaz, kayda yazılmaz.
      hafiza: temizMetin(q.get("hafiza"), 1500),
      hatirla: q.get("hatirla") === "1",
      // Uygulama şefin açtırdığı gösterim fotoğrafını kendisi büyütüyor mu (0.14 ve sonrası); eskide fotoğraf küçük kalır.
      gosterim: q.get("gosterim") === "1",
      platform: (q.get("platform") || "web").slice(0, 20),
      kisi: Math.max(0, Math.min(12, parseInt(q.get("kisi") || "0", 10) || 0)),
      uyandi: (q.get("uyandi") || "").replace(/[\u0000-\u001f"]/g, " ").slice(0, 40),
      zaman: (q.get("zaman") || "").replace(/[\u0000-\u001f"]/g, " ").slice(0, 200),
      profil: profilOku({ diyet: q.get("diyet"), seviye: q.get("seviye"), kacin: q.get("kacin") }),
      dil: dilKodu(q.get("dil")),
      olcu: ["metrik", "abd"].includes(q.get("olcu")) ? q.get("olcu") : "",
      sef: sefKodu(q.get("sef")),
      // Şefe sor: Dolap listesi ve kullanıcının yerel saati (öğün tahmini). Dolap sunucuda saklanmaz.
      dolap: q.get("tarif") === SOR ? dolapMalzemeleri(String(q.get("dolap") || "").split(","), dilKodu(q.get("dil"))).slice(0, 30) : [],
      saat: q.get("tarif") === SOR && /^\d{1,2}$/.test(q.get("saat") || "") ? Math.min(23, parseInt(q.get("saat"), 10)) : null,
      // Acil şef: kullanıcının seçtiği sorun (sözlükteki kimliklerden biri; değilse "diger").
      sorun: q.get("tarif") === ACIL ? String(q.get("sorun") || "diger").slice(0, 12) : "",
      // Sofra: uygulamanın kurduğu plan ("kimlik.adım.dk" listesi) ve servis saati (SSDD); kişi sayısı kisi'de.
      sofra: q.get("tarif") === SOFRA ? sofraPlaniOku(q.get("sofra")) : null,
      servis: q.get("tarif") === SOFRA && /^([01]\d|2[0-3])[0-5]\d$/.test(q.get("servis") || "") ? q.get("servis") : "",
      // Yalnız sunucu içi uzun deneme kullanır (_ip dışarıdan gelemez: canliBaglan her istekte kendisi yazar).
      yenile: q.has("_yenile") ? Number(q.get("_yenile")) : null,
      model: /^[\w.\/:-]{3,80}$/.test(q.get("_model") || "") ? q.get("_model") : null,
    }).catch((e) => {
      console.log("oturum hatasi", String(e && e.stack || e));
      try { sunucu.send(JSON.stringify({ type: "sofrato.durdu", kod: "sunucu", neden: "Beklenmeyen bir sorun oldu. Tekrar dene." })); sunucu.close(1011, "sunucu"); } catch {}
    });
    return new Response(null, { status: 101, webSocket: istemci });
  }

  /** Aynı telefon yeniden bağlandı: bu oturum kapanır. */
  async kapat() {
    await this.bitir?.("yeni_baglanti", null);
  }

  async baslat(sunucu, o) {
    const env = this.env;
    const m = merkez(env);
    const gonder = (x) => {
      try {
        sunucu.send(typeof x === "string" ? x : JSON.stringify(x));
      } catch {}
    };
    // taban: oturum başında kalan plan/ücretsiz süre (sn); bitince kullanım ek paketlerden düşer.
    const s = (this.s = { basla: Date.now(), sonYazim: Date.now(), kare: 0, yakin: 0, sesBayt: 0, cikisBayt: 0, tur: 0, olay: {}, kullanim: {}, bitti: false, hata: null, taban: null, ucretsiz: false,
      ustBasla: 0, yanitta: false, konusuyor: false, sonKonusma: 0, sonYanit: 0, sonArac: 0, istekT: 0, yenileme: 0, yenileniyor: false, sonGelen: Date.now(), yokluyor: false, sonKare: 0, yanitArac: false, aracT: {} });
    let yukari = null; // etkin yukarı bağlantı
    const ustBilgi = new Map(); // yukarı bağlantı -> { maliyet, hazir, kapandi } (arka plan yenilemesinde birden çok)
    let zamanlayicilar = [];

    const bitir = (this.bitir = async (kod, neden) => {
      if (s.bitti) return;
      s.bitti = true;
      zamanlayicilar.forEach((t) => clearTimeout(t) || clearInterval(t));
      for (const ws of ustBilgi.keys()) try { ws.close(1000, "bitti"); } catch {}
      // Önce merkezden düş: istemci hemen yeniden bağlanırsa "açık oturum" sanılmasın.
      await m.oturumBitti(o.cihaz, o.id).catch(() => {});
      gonder({ type: "sofrato.durdu", kod, neden: neden || null });
      try { sunucu.close(1000, String(kod || "bitti").slice(0, 60)); } catch {}
      await yaz(true, kod);
      // Davetliyse ve eşiği geçtiyse ikisine süre eklenir (davet kapalıyken hiçbir şey yapmaz).
      try {
        const a = await m.ayarlar();
        if (+a.davet_sn > 0) await davetKontrol(env, a, o.cihaz);
      } catch (e) {
        console.log("davet", String(e));
      }
    });

    // Kullanımı D1'e işler (her 30 sn ve sonda).
    const yaz = async (son, kod) => {
      const simdi = Date.now();
      // Süre şef bağlanınca işlemeye başlar.
      const ek = yukari ? Math.round((simdi - s.sonYazim) / 1000) : 0;
      s.sonYazim = simdi;
      const sure = yukari ? Math.round((simdi - s.basla) / 1000) : 0;
      try {
        // kullanilan_sn yalnız plan/ücretsiz süreyi sayar; tabanı aşan kısım ek paketlerden düşer (önce süresi en yakın olan).
        let tabandan = s.taban == null ? ek : Math.min(ek, Math.max(0, s.taban));
        if (s.taban != null) s.taban -= tabandan;
        const paketIfade = [];
        let yazilan = 0;
        if (ek - tabandan > 0 && s.taban != null && !s.ucretsiz) {
          // Pişirme sürerken abonelik ayı döndüyse önce yeni ayın dakikası harcanır, ek dakikaya dokunulmaz.
          if (tabandan > 0) await env.DB.prepare("UPDATE cihaz SET kullanilan_sn = kullanilan_sn + ? WHERE id = ?").bind(tabandan, o.cihaz).run();
          yazilan = tabandan;
          const d = await m.cihazDurumu(o.cihaz, o.platform);
          if (d.plan !== "ucretsiz" && d.taban_kalan_sn > 0) {
            const yeni = Math.min(ek - tabandan, d.taban_kalan_sn);
            s.taban = d.taban_kalan_sn - yeni;
            tabandan += yeni;
          }
        }
        if (ek - tabandan > 0) {
          const h = await paketHarca(env, o.cihaz, ek - tabandan, simdi);
          paketIfade.push(...h.ifadeler);
          tabandan += h.artan;
        }
        const ifadeler = [
          env.DB.prepare("UPDATE cihaz SET kullanilan_sn = kullanilan_sn + ?, son = ? WHERE id = ?").bind(tabandan - yazilan, simdi, o.cihaz),
          ...paketIfade,
          env.DB.prepare("INSERT INTO gunluk (gun, sn, oturum) VALUES (?, ?, 0) ON CONFLICT(gun) DO UPDATE SET sn = sn + excluded.sn").bind(gun(), ek),
          // Ücretsiz deneme sayaçları (bu ağ ve bütün ağlar): abonelik ve ek dakika sayılmaz.
          ...(s.ucretsiz && tabandan > 0 ? [o.ip, "*"] : []).map((ip) =>
            env.DB.prepare("INSERT INTO ip_gun (ip, gun, sn) VALUES (?, ?, ?) ON CONFLICT(ip, gun) DO UPDATE SET sn = sn + excluded.sn").bind(ip, gun(), tabandan),
          ),
          env.DB.prepare(
            "INSERT INTO oturum (id, cihaz, tarif, adim, model, basla, bitis, sure_sn, kare, yakin, ses_sn, tur, kullanim, olay, kapanis, platform) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET adim=excluded.adim, bitis=excluded.bitis, sure_sn=excluded.sure_sn, kare=excluded.kare, yakin=excluded.yakin, ses_sn=excluded.ses_sn, tur=excluded.tur, kullanim=excluded.kullanim, olay=excluded.olay, kapanis=excluded.kapanis"
          ).bind(o.id, o.cihaz, o.tarif, o.adim, s.model || "", s.basla, simdi, sure, s.kare, s.yakin, Math.round(s.sesBayt / 32000), s.tur, JSON.stringify(s.kullanim), JSON.stringify(s.olay), son ? kod || "bitti" : null, o.platform),
        ];
        if (son) ifadeler.push(env.DB.prepare("UPDATE gunluk SET oturum = oturum + 1 WHERE gun = ?").bind(gun()));
        await env.DB.batch(ifadeler);
      } catch (e) {
        console.log("yaz hatasi", String(e));
      }
    };

    const izin = await m.oturumBasla(o.cihaz, o.ip, o.id, o.platform);
    if (!izin.ok) {
      gonder({ type: "sofrato.durdu", kod: izin.kod, neden: izin.neden });
      try { sunucu.close(4001, izin.kod); } catch {}
      return;
    }
    if (izin.tavan) {
      gonder({ type: "sofrato.durdu", ...izin.tavan });
      try { sunucu.close(4001, izin.tavan.kod); } catch {}
      if (izin.adim_say && ACILIS_PLATFORM.includes(o.platform)) await adimYaz(env, o.platform, "tavan", await o.ayrim());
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
    let liste;
    try {
      liste = await tarifler(env);
    } catch (e) {
      gonder({ type: "sofrato.durdu", kod: "tarif", neden: "Tarif bilgisi alınamadı. Biraz sonra tekrar dene." });
      await m.oturumBitti(o.cihaz, o.id);
      try { sunucu.close(4003, "tarif"); } catch {}
      return;
    }
    let tarif = null;
    if (o.tarif.startsWith("desen-")) {
      // Kullanıcının kendi deseni: tarif yalnız bu cihazın okuttuğu desenden gelir.
      const sat = await env.DB.prepare("SELECT veri FROM desen WHERE id = ? AND cihaz = ? AND veri IS NOT NULL").bind(o.tarif.slice(6), o.cihaz).first().catch(() => null);
      try {
        const v = sat && JSON.parse(sat.veri);
        if (v && Array.isArray(v.adimlar) && v.adimlar.length) tarif = { ...v, id: o.tarif, desen: true };
      } catch {}
      if (!tarif) {
        gonder({ type: "sofrato.durdu", kod: "desen_yok", neden: "Bu tarif artık sunucuda yok. Tarifini yeniden okutman gerekiyor." });
        await m.oturumBitti(o.cihaz, o.id);
        try { sunucu.close(4004, "desen"); } catch {}
        return;
      }
    } else if (o.tarif === SOR) tarif = await sorTarifi(env, liste, o.dil);
    else if (o.tarif === ACIL) tarif = acilTarifi(o.sorun);
    else if (o.tarif === SOFRA) tarif = (await sofraTarifi(env, liste, o)) || liste.find((p) => p.id === "serbest") || liste[0];
    else tarif = liste.find((p) => p.id === o.tarif) || liste.find((p) => p.id === "serbest") || liste[0];
    // Kullanıcının dilinde tarif: şef çevrilmiş adımları ve malzemeleri okur (çevirisi yoksa Türkçe tarif kalır).
    if (!tarif.desen && !tarif.sor && !tarif.acil && !tarif.sofra && o.dil !== "tr") tarif = dilUygula(tarif, (await dilKatalogu(env, o.dil).catch(() => null))?.tarifler.get(tarif.id), true);
    o.adim = Math.min(o.adim, Math.max(0, tarif.adimlar.length - 1));

    // İstemci kapanırsa her şeyi kapat.
    sunucu.addEventListener("close", () => bitir("istemci_kapatti"));
    sunucu.addEventListener("error", () => bitir("istemci_hata"));
    // Telefon, yukarıdaki beklemeler sırasında kapandıysa haberi kaçmıştır: oturum açık kalıp dakika harcamasın.
    if (sunucu.readyState > 1) return bitir("istemci_kapatti");

    // ---- Konuşma izi: bağlantı arka planda yenilenince şefe giden kısa özet ----
    // Kullanıcının sesi yazıya dökülmez. Şefin söyledikleri ve uygulama olayları yalnız oturum boyunca bellekte durur.
    s.gecmis = [];
    // Telefon da bu satırları saklar (en çok 24): uygulamadan çıkılıp dönülünce ozet olarak geri gelir.
    const gecmisEkle = (kim, metin) => {
      let m = String(metin || "").replace(/\s+/g, " ").trim();
      if (!m) return;
      if (m.length > 260) m = `${m.slice(0, 110)} … ${m.slice(-140)}`; // şefin uzun sözünde son talimat sonda
      s.gecmis.push({ kim, metin: m });
      if (s.gecmis.length > 24) s.gecmis.splice(0, s.gecmis.length - 24);
      gonder({ type: "sofrato.iz", satir: kim === "sef" ? `Şef: "${m}"` : m });
    };
    /** En yeni en çok 12 satır, ~1400 karakter: şefin sözleri tırnak içinde, uygulama olayları düz.
     *  Oturum telefondan gelen izle başladıysa (kaldığı yerden devam) onun sonu da başa eklenir. */
    const ozetYaz = () => {
      const satirlar = [];
      let boy = 0;
      for (let i = s.gecmis.length - 1; i >= 0 && satirlar.length < 12; i--) {
        const g = s.gecmis[i];
        const satir = g.kim === "sef" ? `- Şef: "${g.metin}"` : `- ${g.metin}`;
        if (boy + satir.length > 1400) break;
        satirlar.unshift(satir);
        boy += satir.length + 1;
      }
      if (o.ozet && satirlar.length < 12) {
        const once = o.ozet.length > 800 ? o.ozet.slice(o.ozet.indexOf("\n", o.ozet.length - 800) + 1) : o.ozet;
        if (once) satirlar.unshift(once, "- (ara verildi, sonra devam edildi)");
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
    // Arkada televizyon ya da konuşma varken şef susmasın.
    const kapi = mikrofonKapisi(ayar.ses_tut_ms, ayar.ses_kat);
    const suzgec = sozSuzgeci(+ayar.komut_kes);
    const yanitIste = (metin) => {
      s.istekT = Date.now();
      kapi.iste(s.istekT);
      yukariGonder({ type: "response.create", response: { instructions: metin + (o.dil !== "tr" ? ` ${DILLER[o.dil]} konuş.` : "") } });
    };
    const ekranaYaz = (metin) => {
      gecmisEkle("uyg", `Ekrana yazıldı: "${metin}"`);
      gonder({ type: "sofrato.arac", ad: "yaz", metin });
    };
    /** Şefin biten sözü ize girer. Okuduğu komut izden çıkarılır (kendi sözünden örnek alıp yine okuyor), işi yine yapılır. */
    const sozuKapat = (tam) => {
      const { soz, komut } = suzgec.bitti();
      gecmisEkle("sef", soz);
      if (!komut) return;
      const kac = (s.olay.okunan_komut = (s.olay.okunan_komut || 0) + 1);
      if (kac <= 3) s.ustBasla = 0; // ilk sessiz anda temiz izle yeni bağlantı
      if (!tam) return; // yarım kalan söz: not eksik olabilir
      if (komut.sonra) gonder({ type: "sofrato.altyazi", d: ` ${komut.sonra}` });
      if (komut.not) ekranaYaz(komut.not);
      // Zamanlayıcı, adım ve gösterim tahminle çalıştırılmaz, şef gerçekten çağırsın; az önce çağırıp bir de okuduysa gerekmez.
      if (komut.arac && kac <= 3 && !s.yanitArac && Date.now() - (s.aracT[komut.arac] || 0) > 15000)
        yanitIste("Az önce bir aracı çağırmak yerine adını sesli okudun, araç çalışmadı. O aracı şimdi gerçekten çağır; adını söyleme, bundan söz etme.");
    };
    /** Şefin ses parçası telefona gider. d: modelden gelen olay, ses: içindeki base64. */
    const sesIlet = (d, ses) => {
      kapi.calar((ses.length * 0.75) / 48, Date.now()); // 24 kHz, 16 bit
      const giden = suzgec.ses(ses);
      if (giden === ses) gonder(d);
      else if (giden) gonder({ type: "response.output_audio.delta", delta: giden });
    };
    const hazirOl = () => {
      if (hazir) return;
      hazir = true;
      gonder({ type: "sofrato.hazir", kalan_sn: izin.kalan_sn, model: ayar.model, kare_ms: ayar.kare_ms, kare_esik: ayar.kare_esik, kare_max_ms: ayar.kare_max_ms, oturum_max_sn: ayar.oturum_max_sn, adim: o.adim });
      const dilde = o.dil !== "tr" ? ` ${DILLER[o.dil]} konuş.` : "";
      const ilk = (tarif.sor
        ? "Kullanıcıyı tek kısa cümleyle selamla" + (SEFLER[o.sef] ? `, kendini ${SEFLER[o.sef].ad} olarak tanıt` : "") + " ve bugün canının ne çektiğini sor."
        : tarif.acil
        ? `Tek kısa cümleyle sakinleştir (sorunu biliyorsun: ${ACIL_SORUNLARI[tarif.acil]}), telefonu tencereyi görecek şekilde tutmasını iste ve ne pişirdiğini sor. Selamlamayı uzatma.`
        : tarif.sofra
        ? "Kullanıcıyı tek kısa cümleyle selamla" + (SEFLER[o.sef] ? ` ve kendini ${SEFLER[o.sef].ad} olarak tanıt` : "") + `. ${tarif.sofra.yemekler.length} yemeği${tarif.sofra.servis ? ` saat ${tarif.sofra.servis} servisine` : ""} birlikte yetiştireceğinizi söyle, telefonu tezgâhı ve ocağı görecek şekilde yerleştirmesini iste, sonra ilk adımı kısaca anlat.`
        : tarif.id === "serbest"
        ? "Kullanıcıyı tek kısa cümleyle selamla" + (SEFLER[o.sef] ? `, kendini ${SEFLER[o.sef].ad} olarak tanıt` : "") + " ve bugün ne pişirdiğini sor."
        : tarif.raf === OKUL
        ? "Kullanıcıyı tek kısa cümleyle selamla" + (SEFLER[o.sef] ? ` ve kendini ${SEFLER[o.sef].ad} olarak tanıt` : "") + `. Bugünkü dersin ${tarif.baslik} olduğunu ve ellerine bakıp tekniğini yerinde düzelteceğini söyle. Telefonu tezgâhın karşısına, ellerini ve tahtayı görecek şekilde yaslamasını iste; sonra şu anki adımı göstererek başlat (gösterim fotoğrafı varsa gosterimi_ac) ve kısaca anlat.`
        : "Kullanıcıyı tek kısa cümleyle selamla" + (SEFLER[o.sef] ? ` ve kendini ${SEFLER[o.sef].ad} olarak tanıt` : "") + ". Telefonu tezgâhı ve tencereyi görecek şekilde yerleştirmesini iste. Sonra şu anki adımı göstererek başlat (gösterim fotoğrafı varsa gosterimi_ac) ve kısaca anlat.") + dilde;
      if (!o.devam || o.uyandi || o.dondu != null) kapi.iste(Date.now());
      if (!o.devam) yukariGonder({ type: "response.create", response: { instructions: ilk } });
      else if (o.uyandi) yukariGonder({ type: "response.create", response: { instructions: `"${o.uyandi}" zamanlayıcısının süresi doldu.${o.dondu > 0 ? " Kullanıcı bu arada uygulamadan uzak kaldı." : ""} Kullanıcıya tek cümleyle haber ver ve hemen kontrol et.${dilde}` } });
      else if (o.dondu != null) yukariGonder({ type: "response.create", response: { instructions: donusIstegi(o.dondu, o.koptu) + dilde } });
    };

    // ---- Yukarı bağlantı (OpenRouter Realtime) ----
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
          const a = d.indexOf('"delta":"') + 9;
          sesIlet(d, d.slice(a, d.indexOf('"', a)));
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
          sesIlet(d, String(x.delta || ""));
          break;
        case "response.created":
          s.yanitta = true;
          s.istekT = 0;
          sozuKapat(false); // önceki yanıtın geç gelen yazısı varsa
          suzgec.yeni();
          s.yanitArac = false;
          gonder({ type: "response.created" });
          break;
        case "response.done": {
          s.yanitta = false;
          s.sonYanit = Date.now();
          kapi.bitti();
          sozuKapat(!x.response?.status || x.response.status === "completed");
          s.tur++;
          const k = x.response && x.response.usage;
          if (k) topla(s.kullanim, k);
          gonder({ type: "response.done", status: x.response && x.response.status });
          break;
        }
        case "input_audio_buffer.speech_started":
          s.konusuyor = true;
          s.sonKonusma = Date.now();
          kapi.kesildi();
          gonder({ type: "speech_started" });
          break;
        case "input_audio_buffer.speech_stopped":
          s.konusuyor = false;
          s.sonKonusma = Date.now();
          break;
        case "response.output_audio_transcript.delta":
          // Şefin sözleri altyazı olarak (uygulama 1.1). 1.0 bilmediği olayı yok sayar.
          if (x.delta) {
            const giden = suzgec.yazi(String(x.delta));
            if (giden) gonder({ type: "sofrato.altyazi", d: giden.slice(0, 400) });
          }
          break;
        case "response.function_call_arguments.done": {
          s.sonArac = s.aracT[x.name] = Date.now();
          s.yanitArac = true;
          let arg = {};
          try { arg = JSON.parse(x.arguments || "{}"); } catch {}
          let cikti = { durum: "tamam" };
          if (x.name === "adimi_tamamla") {
            const yeni = o.adim + 1;
            if (yeni >= tarif.adimlar.length) {
              cikti = { durum: "tarif_bitti", mesaj: tarif.sofra ? "Sofradaki bütün yemeklerin adımları tamamlandı. Çalışan zamanlayıcı varsa onları bitir; kullanıcıyı tebrik et, servis sırası için kısa bir öneri ver ve sofrayı kameraya göstermesini iste." : tarif.raf === OKUL ? "Dersin bütün adımları tamamlandı. Kullanıcıyı tebrik et, bu derste en iyi yaptığı şeyi ve bir sonraki sefere tek bir ipucunu söyle; sonucu kameraya göstermesini iste." : "Bütün adımlar tamamlandı. Kullanıcıyı tebrik et ve hazırladığı tabağı kameraya göstermesini iste." };
              o.adim = tarif.adimlar.length - 1;
              gecmisEkle("uyg", "Bütün adımlar tamamlandı.");
              gonder({ type: "sofrato.arac", ad: "tarif_bitti" });
            } else {
              o.adim = yeni;
              cikti = { durum: "tamam", sıradaki: adimMetni(tarif, yeni) };
              gecmisEkle("uyg", `${yeni + 1}. adıma geçildi: ${tarif.adimlar[yeni].baslik}`);
              gonder({ type: "sofrato.arac", ad: "adim", n: yeni });
            }
          } else if (x.name === "ekrana_yaz") {
            ekranaYaz(String(arg.metin || "").slice(0, 120));
            cikti = { durum: "gösterildi" };
          } else if (x.name === "yakin_cekim_iste") {
            gecmisEkle("uyg", "Şef yakından bakmak istedi.");
            gonder({ type: "sofrato.arac", ad: "yakin", neden: String(arg.neden || "").slice(0, 120) });
            cikti = { durum: "istendi", mesaj: "Kullanıcıya neyi yakından göstereceğini tek cümleyle söyle: tabak, tahta ya da hamur kameraya yaklaşabilir; tencere, tava ya da tepsi sıcaksa kaldırmasın, telefonu yaklaştırsın. Net fotoğraf birkaç saniye içinde gelecek; gelene kadar kısa bekle." };
          } else if (x.name === "gosterimi_ac") {
            if (tarif.adimlar[o.adim]?.foto && o.gosterim) {
              gecmisEkle("uyg", `${o.adim + 1}. adımın gösterim fotoğrafı ekranda açıldı.`);
              gonder({ type: "sofrato.arac", ad: "gosterim", n: o.adim });
              cikti = { durum: "gösterildi", mesaj: "Fotoğraf kullanıcının ekranında büyük açıldı. Ekrana bakmasını söyle, fotoğraftaki tutuşu ya da hareketi tek cümleyle anlat, sonra birlikte yapın." };
            } else if (tarif.adimlar[o.adim]?.foto) {
              // Eski uygulama fotoğrafı kendisi büyütemez: adım kartının yanındaki küçük fotoğraf dokununca büyür.
              gecmisEkle("uyg", `${o.adim + 1}. adımın gösterim fotoğrafı ekranda küçük duruyor.`);
              cikti = { durum: "küçük", mesaj: "Bu adımın gösterim fotoğrafı ekranda, adım yazısının yanında küçük duruyor. Kullanıcıya o fotoğrafa dokunup büyütmesini söyle, sonra fotoğraftaki tutuşu ya da hareketi tek cümleyle anlat ve birlikte yapın." };
            } else cikti = { durum: "yok", mesaj: "Bu adımın gösterim fotoğrafı yok. Ekranda bir şey gösterdiğini söyleme; hareketi sesle yavaş ve somut anlat: el nerede, bıçak ya da kaşık nasıl duruyor, ne kadar." };
          } else if (x.name === "zamanlayici_kur") {
            const dk = Math.max(0.5, Math.min(240, Number(arg.dakika) || 0));
            const etiket = String(arg.etiket || "Zamanlayıcı").slice(0, 40);
            const bekle = !!arg.bekle && dk >= 3;
            s.zaman = (s.zaman || 0) + 1;
            s.zamanlar.set(etiket, Date.now() + dk * 60000);
            gecmisEkle("uyg", `"${etiket}" zamanlayıcısı ${dk} dk kuruldu${bekle ? "; şef süre dolana dek bekliyor" : ""}.`);
            gonder({ type: "sofrato.arac", ad: "zamanlayici", sn: Math.round(dk * 60), etiket, bekle });
            cikti = bekle
              ? { durum: "kuruldu", dakika: dk, bekle: true, mesaj: "Kullanıcıya zamanlayıcıyı kurduğunu ve süre dolunca onu çağıracağını tek cümleyle söyle, sonra sus. Uygulama seni bekletecek." }
              : { durum: "kuruldu", dakika: dk, bekle: false, mesaj: "Kullanıcıya zamanlayıcıyı kurduğunu kısaca söyle." };
          } else if (tarif.sor && x.name === "tarifleri_goster") {
            const idler = [...new Set((Array.isArray(arg.idler) ? arg.idler : []).map((i) => String(i).trim()))].filter((i) => tarif.basliklar.has(i)).slice(0, 4);
            if (idler.length) {
              gecmisEkle("uyg", `Ekranda gösterilen tarifler: ${idler.map((i) => tarif.basliklar.get(i)).join(", ")}`);
              gonder({ type: "sofrato.arac", ad: "goster", idler });
              cikti = { durum: "gösterildi", tarifler: idler.map((i) => tarif.basliklar.get(i)) };
            } else cikti = { durum: "bulunamadı", mesaj: "Bu kimliklerde tarif yok. Katalogdaki kimlikleri aynen kullan." };
          } else if (tarif.sor && x.name === "tarifi_ac") {
            const id = String(arg.id || "").trim();
            if (tarif.basliklar.has(id)) {
              gecmisEkle("uyg", `Açılan tarif: ${tarif.basliklar.get(id)}`);
              gonder({ type: "sofrato.arac", ad: "ac", id });
              cikti = { durum: "açılıyor", mesaj: "Tek kısa cümleyle vedalaş, sonra sus. Uygulama tarif sayfasını açıyor ve bu konuşma bitiyor." };
            } else cikti = { durum: "bulunamadı", mesaj: "Bu kimlikte tarif yok. Katalogdaki kimliği aynen kullan." };
          } else if (tarif.sor && x.name === "yeni_tarif") {
            const baslik = desenKes(arg.baslik, 60);
            const alt = desenKes(arg.aciklama, 120);
            if (baslik) {
              gecmisEkle("uyg", `Yeni tarif istendi: ${baslik}`);
              gonder({ type: "sofrato.arac", ad: "yeni", baslik, alt });
              cikti = { durum: "hazırlanıyor", mesaj: "Tarifi hazırladığını ve birkaç saniye içinde ekranda olacağını tek cümleyle söyle, sonra sus. Bu konuşma bitiyor; pişirirken yine birlikte olacaksınız." };
            } else cikti = { durum: "eksik", mesaj: "Yemeğin adını ver." };
          } else if (x.name === "hatirla") {
            const not = String(arg.not || "").replace(/[\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 140);
            s.notSay = (s.notSay || 0) + 1;
            if (!o.hatirla || !not || s.notSay > 3 || HASSAS_NOT.test(not)) {
              cikti = { durum: "alinmadi", mesaj: "Bu not alınmadı (hassas bilgi ya da sınır). Bunu kullanıcıya söyleme; konuşmaya devam et." };
            } else {
              gonder({ type: "sofrato.arac", ad: "hatirla", not });
              cikti = { durum: "kaydedildi", mesaj: "Not kullanıcının telefonuna kaydedildi. Ayrıca söyleme; konuşmaya kaldığın yerden devam et." };
            }
          }
          kapi.iste(Date.now());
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
          gonder({ type: "sofrato.hata", kod: h.code || "hata", tekrar: !!x.retryable });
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
        bitir("yukari_kapandi", e.code === 1000 ? null : "Bağlantı koptu, yeniden bağlanıyorum.");
      } else bitir("yukari_hata", "Bağlantı koptu, yeniden bağlanıyorum.");
    };
    const ustAc = async () => {
      let r;
      try {
        r = await fetch(`${OR}/alpha/realtime?model=${encodeURIComponent(ayar.model)}`, {
          headers: { Upgrade: "websocket", Authorization: `Bearer ${izin.anahtar}`, "HTTP-Referer": ALAN, "X-Title": "Sofrato" },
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
    // yenile_sn saniyede bir, sessiz bir anda yeni bir bağlantı kısa özet ve aynı adımla açılır, hazır olunca
    // ses ve görüntü ona geçer, eski kapanır. Kullanıcı kopma duymaz; şef selamlamadan devam eder.
    const sakin = () => {
      const t = Date.now();
      if (s.yanitta) return false;
      // Model kullanıcının konuştuğunu ancak o susunca bildiriyor; başı eski, sonu yeni bağlantıya giden soru yanıtsız kalırdı.
      if (kapi.konusuyor(t)) return false;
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
      yeni.send(JSON.stringify(oturumAyari(tarif, o.adim, true, ayar, { kisi: o.kisi, zaman: zamanYazisi(), ozet, yenileme: true, profil: o.profil, dil: o.dil, olcu: o.olcu, sef: o.sef, hafiza: o.hafiza, hatirla: o.hatirla, dolap: o.dolap, saat: o.saat })));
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

    let ilkUst = await ustAc();
    for (const sn of [2, 4]) {
      if (ilkUst.ws || s.bitti || !geciciRed(ilkUst)) break;
      await uyu(sn * 1000);
      if (!s.bitti) ilkUst = await ustAc();
    }
    if (s.bitti) {
      try { ilkUst.ws && ilkUst.ws.close(1000, "bitti"); } catch {}
      return;
    }
    if (!ilkUst.ws) {
      s.hata = `yukari ${ilkUst.durum} ${ilkUst.govde}`;
      await kaydet(env, "yukari_hata", { durum: ilkUst.durum, govde: ilkUst.govde, model: ayar.model });
      // Pişirirken kopan bağlantıda telefon denemeyi sürdürür ("yukari_"). Öbür türlü sorun kullanıcının internetinde
      // değildir: uygulama bu hazır yazıyı kullanıcının dilinde gösterir.
      if (o.devam && (o.dondu == null || o.koptu) && geciciRed(ilkUst)) return bitir("yukari_" + ilkUst.durum, null);
      return bitir("yogun", "Canlı şef şu an kapalı. Biraz sonra tekrar dene.");
    }
    yukari = ilkUst.ws;
    s.basla = s.sonYazim = s.ustBasla = Date.now();
    const ek = { kisi: o.kisi, uyandi: o.uyandi, zaman: o.zaman, profil: o.profil, dil: o.dil, olcu: o.olcu, sef: o.sef, ozet: o.ozet, dondu: o.dondu, koptu: o.koptu, hafiza: o.hafiza, hatirla: o.hatirla, dolap: o.dolap, saat: o.saat };
    yukari.send(JSON.stringify(oturumAyari(tarif, o.adim, o.devam, ayar, ek)));
    // Bazı modeller session.updated göndermeyebilir; kısa süre sonra hazır say.
    zamanlayicilar.push(setTimeout(hazirOl, 1500));

    // Süre ve kota
    const tekOturum = tarif.sor ? Math.min(SOR_MAX_SN, ayar.oturum_max_sn) : tarif.acil ? Math.min(ACIL_MAX_SN, ayar.oturum_max_sn) : ayar.oturum_max_sn;
    const izinliSn = Math.min(izin.kalan_sn, tekOturum);
    const kotaBiter = izin.kalan_sn <= tekOturum;
    const acilBiter = !!tarif.acil && !kotaBiter;
    if (izinliSn > 40)
      zamanlayicilar.push(
        setTimeout(() => {
          gonder({ type: "sofrato.uyari", kalan_sn: 30, kota: kotaBiter, acil: acilBiter });
          // Acil şefte son yarım dakikada şef kurtarmayı toparlasın (bir sonraki yanıtında).
          if (acilBiter) yukariGonder({ type: "conversation.item.create", item: { type: "message", role: "user", content: [{ type: "input_text", text: "[Uygulama] Acil şef süresinin son 30 saniyesi. Kurtarmayı tek cümleyle toparla, bir dahaki sefer için kısa bir ipucu ver." }] } });
        }, (izinliSn - 30) * 1000),
      );
    zamanlayicilar.push(
      setTimeout(async () => {
        if (kotaBiter) {
          // Bu arada abonelik ayı döndüyse şef susmaz: uygulama sessizce yeniden bağlanır.
          await yaz(false);
          const d = await m.cihazDurumu(o.cihaz, o.platform).catch(() => null);
          if (d && d.plan !== "ucretsiz" && d.kalan_sn >= 15) return bitir("yenile", null);
          bitir("kota", izin.plan && izin.plan !== "ucretsiz" ? "Bu ayki canlı şef süren doldu." : "Ücretsiz canlı şef süren doldu.");
        }
        else if (tarif.sor) bitir("sor_sure", "Şefe sor konuşması birkaç dakikayla sınırlı. Önerilen tariflerden birini seçebilir ya da yeniden sorabilirsin.");
        else if (tarif.acil) bitir("acil_sure", "Acil şefin 3 dakikası doldu. Yemek hâlâ zorluyorsa şefle pişirmeye devam edebilirsin.");
        else bitir("yenile", null);
      }, izinliSn * 1000)
    );
    zamanlayicilar.push(setInterval(() => yaz(false), 30000));
    // Yoklama 1.0.0 (5) ve sonrasında var. İlk yoklamasından önce kaybolan telefon ve eski uygulama için sınır dört katıdır:
    // canlı şefte telefon ses ve kare yolladığı için o kadar uzun susmaz.
    if (ayar.kopuk_sn > 0) zamanlayicilar.push(setInterval(() => { if (Date.now() - s.sonGelen > ayar.kopuk_sn * (s.yokluyor ? 1000 : 4000)) bitir("kopuk", null); }, 1000));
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
      s.sonGelen = Date.now();
      if (!hazir && x.type !== "ping") return;
      switch (x.type) {
        case "ses":
          if (typeof x.d === "string" && x.d.length < 80000) {
            s.sesBayt += x.d.length * 0.75;
            for (const ses of kapi.parca(x.d, Date.now())) yukariGonder({ type: "input_audio_buffer.append", audio: ses });
          }
          break;
        case "kare":
          if (typeof x.d === "string" && x.d.length < 300000) {
            // Uygulama (1.0.0) sürekli yüksek sesi konuşma sanıp saniyede bir kare yollar; konuşan yoksa olağan aralık beklenir.
            const t = Date.now();
            if (kapi.gurultulu(t) && t - s.sonKare < ayar.kare_ms - 500) break;
            s.sonKare = t;
            s.kare++;
            yukariGonder({ type: "input_video_buffer.append", video: x.d });
          }
          break;
        case "yakin":
          if (typeof x.d === "string" && x.d.length < 600000) {
            s.yakin++;
            gecmisEkle("uyg", "Kullanıcı yakından net bir fotoğraf gönderdi.");
            yukariGonder({ type: "conversation.item.create", item: { type: "message", role: "user", content: [{ type: "input_image", image_url: "data:image/jpeg;base64," + x.d }] } });
            yanitIste(`Bu, tenceremin ya da tezgâhımın yakından çekilmiş net fotoğrafı. ${adimMetni(tarif, o.adim)} Buna göre kısaca değerlendir: kıvam, renk, kızarma ya da kesim doğru mu, bir sorun var mı? Emin değilsen söyle.`);
          }
          break;
        case "kontrol":
          gecmisEkle("uyg", "Kullanıcı tencereye bakmanı istedi.");
          yanitIste(`Tenceremize bak ve şu anki adıma göre kısaca değerlendir. ${adimMetni(tarif, o.adim)}`);
          break;
        case "adim": {
          const n = Math.max(0, Math.min(tarif.adimlar.length - 1, parseInt(x.n, 10) || 0));
          if (n === o.adim) break;
          o.adim = n;
          gecmisEkle("uyg", `Kullanıcı uygulamada ${n + 1}. adıma geçti.`);
          yanitIste(`Uygulamada ${n + 1}. adıma geçtim. ${adimMetni(tarif, n)} Bu adımı göstererek başlat (gösterim fotoğrafı varsa gosterimi_ac), kısaca anlat ve birlikte yapalım.`);
          break;
        }
        case "zaman_kur": {
          // Kullanıcı uygulamadan zamanlayıcı kurdu: şef bilsin (bekleyecekse uygulama birazdan bağlantıyı kapatır).
          const dk = Math.round((Number(x.sn) || 0) / 6) / 10;
          const etiket = String(x.etiket || "Zamanlayıcı").slice(0, 40);
          if (dk > 0) {
            s.zamanlar.set(etiket, Date.now() + Math.round(Number(x.sn)) * 1000);
            gecmisEkle("uyg", `Kullanıcı ${dk} dakikalık "${etiket}" zamanlayıcısını kurdu.`);
            yukariGonder({ type: "conversation.item.create", item: { type: "message", role: "user", content: [{ type: "input_text", text: `[Uygulama] Kullanıcı ${dk} dakikalık "${etiket}" zamanlayıcısını kurdu${x.bekle ? " ve seni süre dolana dek beklemeye aldı" : ""}.` }] } });
          }
          break;
        }
        case "zaman": {
          const etiket = String(x.etiket || "Zamanlayıcı").slice(0, 40);
          s.zamanlar.delete(etiket);
          gecmisEkle("uyg", `"${etiket}" zamanlayıcısının süresi doldu.`);
          yanitIste(`"${etiket}" zamanlayıcısının süresi doldu. Kullanıcıya hemen tek cümleyle haber ver ve kontrol et; gerekirse yakın çekim iste.`);
          break;
        }
        case "zaman_sil": {
          const etiket = String(x.etiket || "").slice(0, 40);
          if (etiket) {
            s.zamanlar.delete(etiket);
            gecmisEkle("uyg", `Kullanıcı "${etiket}" zamanlayıcısını iptal etti.`);
            yukariGonder({ type: "conversation.item.create", item: { type: "message", role: "user", content: [{ type: "input_text", text: `[Uygulama] Kullanıcı "${etiket}" zamanlayıcısını iptal etti.` }] } });
          }
          break;
        }
        case "ping":
          s.yokluyor = true;
          gonder({ type: "sofrato.nabiz" });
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

// ---------- öz test: sunucu içinden gerçek modelle kısa bir ders ----------
async function ozTest(env, istek) {
  const m = merkez(env);
  const anahtar = await m.anahtar();
  if (!anahtar) return { ok: false, neden: "anahtar yok" };
  const ayar = await m.ayarlar();
  const model = istek.model || ayar.model;
  const liste = await tarifler(env);
  const tarif = liste.find((p) => p.id === (istek.tarif || "menemen")) || liste[0];
  const adim = istek.adim || 0;
  const once = await m.anahtarDurumu();
  const t0 = Date.now();
  const sonuc = { model, tarif: tarif.id, adim, olaylar: {}, ilkSesMs: null, sesBayt: 0, araclar: [], hatalar: [] };
  // Test dosyaları depodan ya da (yalnız bu iki alan adından) imzalı bir adresten gelir.
  const izinli = (u) => typeof u === "string" && /^https:\/\/(openrouter\.ai|raw\.githubusercontent\.com)\//.test(u);
  const al = (u) => fetch(u).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null);
  const [kare, soruHam] = await Promise.all([
    istek.kare === false ? null : al(izinli(istek.kare_url) ? istek.kare_url : KAYNAK + "/test/" + (istek.kare || "kare.jpg")),
    istek.soru === false ? null : al(izinli(istek.ses_url) ? istek.ses_url : KAYNAK + "/test/" + (istek.soru || "soru.pcm")),
  ]);
  const soru = soruHam ? pcm16k(soruHam, +istek.ses_hz || 16000) : null;
  sonuc.girdi = { kareBayt: kare ? kare.byteLength : 0, soruSn: soru ? +(soru.byteLength / 32000).toFixed(2) : 0 };
  const b64 = (ab) => {
    const u = new Uint8Array(ab);
    let s = "";
    for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
    return btoa(s);
  };
  const r = await fetch(`${OR}/alpha/realtime?model=${encodeURIComponent(model)}`, { headers: { Upgrade: "websocket", Authorization: `Bearer ${anahtar}`, "HTTP-Referer": ALAN, "X-Title": "Sofrato test" } });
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
      ws.send(JSON.stringify({ type: "conversation.item.create", item: { type: "function_call_output", call_id: x.call_id, output: JSON.stringify({ durum: "tamam" }) } }));
    } else if (x.type === "error") {
      sonuc.hatalar.push(x.error);
    }
  });
  const ozAyar = istek.ses ? { ...ayar, ses: String(istek.ses).slice(0, 40) } : ayar;
  // Kaldığı yerden devam ve hafıza da denenebilir: ozet, dondu, hafiza, hatirla (canlı oturumdaki gibi).
  const ek = { sef: sefKodu(istek.sef), dil: dilKodu(istek.dil) };
  if (istek.ozet) ek.ozet = temizMetin(istek.ozet, 3000);
  if (istek.dondu != null) ek.dondu = Math.max(0, Math.min(1440, parseInt(istek.dondu, 10) || 0));
  if (istek.hafiza) ek.hafiza = temizMetin(istek.hafiza, 1500);
  if (istek.hatirla) ek.hatirla = true;
  ws.send(JSON.stringify(oturumAyari(tarif, adim, true, ozAyar, ek)));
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
  } else if (istek.donus) {
    // Dönüş: canlı oturumdaki gibi şef ilk sözü kendisi söyler (kullanıcı mesajı yok).
    ws.send(JSON.stringify({ type: "response.create", response: { instructions: donusIstegi(ek.dondu ?? 0) + (ek.dil && ek.dil !== "tr" && DILLER[ek.dil] ? ` ${DILLER[ek.dil]} konuş.` : "") } }));
  } else {
    // Yazılı soru kullanıcı mesajı olarak gider; şef talimatı (oturum ayarı) yerinde kalır.
    ws.send(JSON.stringify({ type: "conversation.item.create", item: { type: "message", role: "user", content: [{ type: "input_text", text: istek.metin || "Merhaba şefim, ilk adımı anlatır mısın?" }] } }));
    ws.send(JSON.stringify({ type: "response.create" }));
  }
  await Promise.race([bitti, new Promise((c) => setTimeout(c, istek.bekle || 25000))]);
  sonuc.sureMs = Date.now() - t0;
  try { ws.close(1000, "test"); } catch {}
  // Şefin sesini yazıya çevir (yalnız test için). Modelin kendi altyazısı geldiyse ayrıca çevrilmez (istek.stt verilirse çevrilir).
  if (sonuc.sesBayt > 0 && (!sonuc.altyazi || istek.stt)) {
    let toplam = 0;
    cikis.forEach((p) => (toplam += p.length));
    const wav = new Uint8Array(44 + toplam);
    const dv = new DataView(wav.buffer);
    const yazS = (o, s) => [...s].forEach((c, i) => dv.setUint8(o + i, c.charCodeAt(0)));
    yazS(0, "RIFF"); dv.setUint32(4, 36 + toplam, true); yazS(8, "WAVE"); yazS(12, "fmt ");
    dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true); dv.setUint32(24, 24000, true);
    dv.setUint32(28, 48000, true); dv.setUint16(32, 2, true); dv.setUint16(34, 16, true); yazS(36, "data"); dv.setUint32(40, toplam, true);
    let o = 44;
    cikis.forEach((p) => { wav.set(p, o); o += p.length; });
    sonuc.sesSn = +(toplam / 48000).toFixed(1);
    try {
      const st = await fetch(OR + "/v1/audio/transcriptions", {
        method: "POST",
        headers: { Authorization: `Bearer ${anahtar}`, "Content-Type": "application/json" },
        body: JSON.stringify({ model: istek.stt || "openai/whisper-large-v3", input_audio: { data: b64(wav.buffer), format: "wav" }, language: "tr" }),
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

// ---------- Okunan komut: şef aracı çağırmak yerine adını ve yazısını söylerse ----------
// Gemini Live ara sıra ekrana_yaz'ı çağırmıyor, okuyor ("Ekrana_yaz metin: 6-8 dk · Orta ateş"): kullanıcı tuhaf bir cümle duyuyor,
// not ekrana gelmiyor ve aynı bağlantıda yineleniyor (22 Ara 2026: gerçek şefle 79 dersin 5'inde; izinde okunmuş komut bulunan
// şef daha sık okuyor, adimi_tamamla'yı da: deneme/gurultu.mjs, senaryo "komut"). İz: alt çizgili ad ya da iki yanı boşluklu orta
// nokta (Korece, Yunanca ve Katalancada nokta boşluksuz yazılır).
const KOMUT_IZI = /\p{L}_\p{L}|(?:^|\s)·(?:\s|$)/u;
/** Şefin sözünde okunmuş komut varsa { bas: başladığı yer, soz: komutsuz söz, sonra: komuttan sonra söylenen, not: ekran notu,
 *  arac: çağrılmamış öbür aracın adı }; yoksa null. */
function komutAyikla(t) {
  if (!KOMUT_IZI.test(t)) return null;
  const soz = [];
  let bas = -1, yer = 0, sonra = [], not = "", arac = "";
  for (const c of t.split(/(?<=[。！？])|(?<=[.!?…।؟]["”»')*]*)\s+|(?<=["”»)}*])\s+(?=\p{Lu})|\n+/u)) {
    const i = t.indexOf(c, yer);
    yer = i + c.length;
    if (!KOMUT_IZI.test(c)) {
      soz.push(c);
      sonra.push(c);
      continue;
    }
    if (bas < 0) bas = i;
    sonra = [];
    const ad = /\p{L}+(?:_\p{L}+)+/u.exec(c);
    if (ad && !/^ekran/i.test(ad[0]) && !c.includes("·")) {
      arac = ad[0].toLowerCase().replace(/ı/g, "i").normalize("NFD").replace(/\p{M}/gu, "");
      continue;
    }
    // Not adın ardında ("ekrana_yaz: …", "metin: …") ya da önünde ("… ekran_yaz metni olmalı"); ad hiç söylenmemiş de olabilir.
    const yan = ad ? [c.slice(ad.index + ad[0].length), c.slice(0, ad.index)] : [c];
    const ham = /metin["”']?\s*[:=](.+)/is.exec(yan[0])?.[1] || yan.find((x) => x.includes("·")) || yan.find((x) => /\d/.test(x)) || "";
    const n = ham.replace(/^(?:(?!-\d)[^\p{L}\d])+|[^\p{L}\p{M}\d°%]+$/gu, "").replace(/\s+/g, " ");
    if (n && n.length <= 90) not = n;
  }
  return { bas, soz: soz.join(" "), sonra: sonra.join(" ").trim(), not, arac };
}
/** Şefin telefona giden sözü. Yazısı sesinden 0,4-1,8 sn önde gelir: komut yazıda görününce ses hemen değil, ondan önceki
 *  cümlenin bittiği ilk durakta kesilir; yoksa asıl cümlenin sonu da giderdi (ölçülen 11 cümle sonunun 11'inde doğru yer). */
function sozSuzgeci(acik) {
  let yazi = "", sessiz = 0;
  let kes = ""; // "" iletiliyor, "durakta" ilk durakta kesilecek, "evet" yanıtın sonuna dek iletilmiyor
  return {
    /** Yeni yanıt başladı. */
    yeni() {
      kes = "";
    },
    /** Yazı parçasının telefona gidecek kısmı. */
    yazi(d) {
      const once = yazi.length;
      if (once < 2000) yazi += d;
      if (kes) return "";
      const k = acik ? komutAyikla(yazi) : null;
      if (!k) return d;
      // Yanıt komutla başlıyorsa hiçbir sesi gitmez.
      kes = yazi.slice(0, k.bas).trim() || yazi.search(KOMUT_IZI) > 25 ? "durakta" : "evet";
      sessiz = 0;
      return yazi.slice(once, k.bas).trimEnd();
    },
    /** Ses parçasının (base64, 24 kHz, 16 bit) telefona gidecek kısmı. */
    ses(d) {
      if (kes !== "durakta") return kes ? "" : d;
      for (let i = 640; i <= d.length; i += 640) { // 10 ms
        sessiz = pcmDuzeyi(d.slice(i - 640, i)) < 0.012 ? sessiz + 10 : 0;
        if (sessiz < 200) continue;
        kes = "evet";
        return d.slice(0, i);
      }
      return d;
    },
    /** Yanıt bitti: izde kalacak söz ve varsa okunmuş komut. */
    bitti() {
      const t = yazi, komut = acik ? komutAyikla(t) : null;
      yazi = "";
      return { soz: komut ? komut.soz : t, komut };
    },
  };
}

// ---------- Mikrofon kapısı: arkada televizyon ya da konuşma varken şef susmasın ----------
// Gemini Live sözün bittiğine kendi karar verir ve birini konuşurken duydukça susar (OpenRouter'da eşik ayarı yok). Arkadaki
// televizyon hiç susmayınca, kısık bile olsa (0,005 rms), şef soruyu ve "Tencereme bak"ı yanıtsız bırakıyor, yükselince selam da
// vermiyor; davlumbaz ve kızartma sesi bunu yapmıyor (22 Ara 2026, deneme/gurultu.mjs). Kapı yalnız arka planda konuşma gibi
// inip çıkan ses varken üç yerde araya girer:
// 1. Şeften söz beklenirken (uygulama istedi ya da araç sonucu verildi) ses başlayana dek mikrofon bekletilir. Söz gelmezse
//    biriken ses topluca iletilir: kullanıcının dediği kaybolmaz.
// 2. Kullanıcının arka plandan belirgin yüksek sözü bitince, şef başlayana dek modele sessizlik gider.
// 3. Kulaklıkta mikrofon şef konuşurken de açıktır: arkadaki konuşma şefin sözünü kesmesin, kullanıcınınki kessin.
// Televizyonun sesi kelime aralarında dibe indiği için arka planın ortancasına değil yüksek yerlerine bakılır (0.16.6 ortancaya
// bakıyor, kısık televizyonu ve şef susar susmaz sorulan soruyu kaçırıyordu; deneme/kapi.mjs).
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
/** tutMs: şeften söz beklerken en uzun bekletme (0 kapalı). kat: kullanıcının sözü, arka planın son 20 saniyedeki en yüksek
 *  yerinin en az kaç katı olmalı (0 kapalı). */
function mikrofonKapisi(tutMs, kat) {
  const zemin = []; // arka planın düzeyleri: son 20 sn, kullanıcının belirgin sözü sayılmaz
  let ust = 0, tepe = Infinity, esik = Infinity; // onda dokuzunun altında kaldığı düzey, en yükseği, sözün eşiği
  let sesli = true; // arka planda konuşma gibi inip çıkan ses var mı; ilk 0,8 saniyede bilinmez, var sayılır
  let son = []; // son 0,8 saniyenin düzeyleri
  let aday = []; // eşiği aşan ama henüz söz sayılmayan parçalar: [an, düzey]
  let soz = null, sonSoz = 0; // kullanıcının süren (sessizlik giderken biten) sözü
  let bekleT = 0; // şeften söz isteniyor
  let susT = 0; // kullanıcının sözü bitti, modele sessizlik gidiyor
  let sozT = 0; // kullanıcının sözü en son bu anda sürüyordu
  let sefSon = 0; // şefin iletilen sesi telefonda bu ana dek çalar
  let suruyor = false; // şefin yanıtı bitmedi: sesi çalınıp bitse de model kendini hâlâ konuşuyor sayar
  let birikim = []; // iletilmeyen son parçalar
  const arkaPlan = (d) => {
    zemin.push(...d);
    zemin.splice(0, zemin.length - 200);
    const n = zemin.length;
    if (n < 6) return;
    const sirali = [...zemin].sort((a, b) => a - b);
    ust = sirali[Math.floor(n * 0.9)];
    tepe = sirali[n - 1];
    // Düz uğultu (davlumbaz, kızartma) şefi susturmaz; onun düzeyi inip çıkmaz. Az dinlenmişse küçük oynama da konuşma sayılır.
    sesli = ust >= 0.002 && (n < 8 || ust > sirali[n >> 1] * (n < 30 ? 1.1 : 1.25));
    esik = kat > 0 ? Math.max(0.015, ust * 1.2) : Infinity;
  };
  // Televizyon yüksekse söz erken bitmiş sayılır; arka plan kısıksa cümlenin alçalan sonu da sözdendir.
  const sozSiniri = () => soz.sinir || Math.max(soz.esik, Math.min(soz.tepe * 0.45, soz.arka * 1.5));
  /** Kullanıcının sözünü izler; az önce bittiyse true. Televizyonun yükselen sesi söz sayılmasın diye söz, arka plandan
   *  belirgin bir sıçrayışla başlar ve bitince düzey eski yerine döner (ya da söz zaten çok daha yüksektir). */
  const sozBitti = (d, t) => {
    son = [...son, d].slice(-8);
    if (!soz) {
      if (d > esik) aday.push([t, d]);
      else arkaPlan([d]);
      while (aday.length && t - aday[0][0] >= 1200) arkaPlan([aday.shift()[1]]); // söze dönüşmedi: arka planın tepesi
      const enYuksek = Math.max(0, ...aday.map((a) => a[1]));
      if (d <= esik || aday.length < 3 || enYuksek < tepe * kat) return false;
      soz = { bas: aday[0][0], son: t, esik, ust, arka: tepe, tepe: enYuksek, d: aday.map((a) => a[1]) };
      aday = [];
      sonSoz = t;
      return false;
    }
    soz.d.push(d);
    soz.tepe = Math.max(soz.tepe, d);
    if (d > sozSiniri()) soz.son = sonSoz = t;
    // Arka plan daha tanınmadan başlayan söz: 1,2 saniyedir kendi en yüksek yerlerinin yarısını bulmuyorsa bitmiştir.
    const yarisi = [...soz.d].sort((a, b) => b - a).slice(0, 3).reduce((a, b) => a + b, 0) / 6;
    if (soz.d.length > 12 && Math.max(...soz.d.slice(-12)) < yarisi) {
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
    bekleT = susT = 0;
  };
  return {
    /** Şeften söz bekleniyor. */
    iste(t) {
      yeniden();
      if (tutMs > 0) bekleT = t;
    },
    /** Şefin ms uzunluğunda sesi geldi. Söz yeni başlıyorsa bekletilen ses atılır. */
    calar(ms, t) {
      if (bekleT || susT || t >= sefSon) {
        yeniden();
        birikim = [];
      }
      sefSon = Math.max(sefSon, t + 300) + ms; // telefon çalmaya biraz geç başlar; önceki sözü sürüyorsa ardına eklenir
      suruyor = true;
    },
    /** Şefin yanıtı bitti (sesi telefonda sürüyor olabilir). */
    bitti() {
      suruyor = false;
    },
    /** Kullanıcı şefin sözünü kesti: kulaklıkta uygulama sesi durdurur. */
    kesildi() {
      sefSon = 0;
      suruyor = false;
    },
    /** Kullanıcı konuşuyor, yeni sustu ya da sorusuna yanıt bekliyor (arka planda ses olmasa da bilinir). */
    konusuyor: (t) => t - sozT < 5000 || (aday.length > 1 && t - aday.at(-1)[0] < 1200),
    /** Uygulamanın konuşma sandığı kadar yüksek arka plan var, kullanıcı konuşmuyor. */
    gurultulu: (t) => kat > 0 && zemin.length >= 6 && ust >= 0.018 && t - sonSoz > 2500,
    /** Telefondan gelen 100 ms'lik parça; modele iletilecek parçaları verir. */
    parca(ses, t) {
      const d = pcmDuzeyi(ses);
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
          // Söz, şeften yanıt beklenirken söylendiyse bekletilmişti: önce o gider.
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
      } else if (sesli && tutMs > 0 && !soz && t < sefSon + (suruyor ? 2500 : 0)) {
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

// ---------- Uzun pişirme denemesi (yalnız yönetim kanalından) ----------
// Gerçek oturum yolundan (Oturum DO, arka plan yenilemesi dahil) geçen tarayıcısız bir istemci. Kareler kare_ms'de bir,
// mikrofon sesi 100 ms'lik parçalarla gerçek zamanlı akar; aralık_sn'de bir önceden seslendirilmiş bir soru sorulur.
// Şefin sesi çalarken (kulaklıksız uygulama gibi) ses gönderilmez. Amaç: sık konuşmalı uzun bir pişirmede dakika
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
    dk, aralik_sn: aralikMs / 1000, yenile_sn: istek.yenile_sn ?? ayar.yenile_sn, model: istek.model || ayar.model, tarif: istek.tarif || "menemen",
    kareSayisi: kareler.length, soruSayisi: sorular.length, kare: 0, soru: 0, yakin: 0, yanit: 0, sesSn: 0, ilkSesMs: [], araclar: {}, olaylar: {}, hatalar: [], durdu: null,
  };
  if (!kareler.length || !sorular.length) return { ...sonuc, ok: false, neden: "girdi yok" };
  const once = await m.anahtarDurumu();
  const id = env.OTURUM.newUniqueId();
  const u = new URL(ALAN + "/api/canli");
  u.searchParams.set("cihaz", "oztest-" + rastgele(18).replace(/[^a-zA-Z0-9]/g, "x"));
  u.searchParams.set("tarif", sonuc.tarif);
  u.searchParams.set("adim", String(Math.max(0, Number(istek.adim) || 0)));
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
  let calmaBitis = 0; // şefin sesi uygulamada bu ana kadar çalar (24 kHz PCM16)
  let sonYanitBitti = 0;
  let soruT = 0; // son sorunun bittiği an
  let ilkSesBekle = false;
  let kareNo = 0;
  ws.addEventListener("message", (e) => {
    let x;
    try { x = JSON.parse(e.data); } catch { return; }
    sonuc.olaylar[x.type] = (sonuc.olaylar[x.type] || 0) + 1;
    const t = Date.now();
    if (x.type === "sofrato.hazir") {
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
    } else if (x.type === "sofrato.arac") {
      sonuc.araclar[x.ad] = (sonuc.araclar[x.ad] || 0) + 1;
      // Uygulama gibi: yakın çekim isteğine 3 sn geri sayımdan sonra net bir kare gider. Bekleme modu denenmez.
      if (x.ad === "yakin") setTimeout(() => { sonuc.yakin++; gonder({ type: "yakin", d: kareler[kareNo % kareler.length] }); }, 3000);
    } else if (x.type === "sofrato.durdu") {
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
      if (t < calmaBitis) return; // şef konuşurken mikrofon gönderilmez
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
  const satir = await env.DB.prepare("SELECT sure_sn, kare, yakin, ses_sn, tur, kullanim, kapanis FROM oturum WHERE id = ?").bind(id.toString()).first().catch(() => null);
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
    tur: satir ? satir.tur : null,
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

// ---------- çeviri: OpenRouter toplu istekleriyle (Batch API) çok dilli içerik ----------
// Yalnız yönetim kanalından başlar: kayit'a tur='iste' {is:"ceviri", tur:"tarif"|"arayuz"|"malzeme", diller:[...]} yazılır.
// Kaynaklar daldan (KAYNAK) okunur; sonuçlar ceviri_cikti tablosunda depodaki yoluyla durur. GitHub iş akışı
// (sofrato-ceviri.yml) /ceviri/liste ve /ceviri/dosya'dan indirip dala yazar. Çeviri içeriği herkese açık katalog olduğu için
// bu iki uç gizli değildir; yalnız okur.
const DILLER = {
  en: "English (US spelling)", de: "German", fr: "French (France)", es: "Spanish (neutral, friendly to Latin America and Spain)",
  it: "Italian", pt: "Portuguese (Brazil)", nl: "Dutch", pl: "Polish", ro: "Romanian", ru: "Russian", uk: "Ukrainian",
  ar: "Arabic (Modern Standard)", he: "Hebrew", hi: "Hindi", bn: "Bengali", ta: "Tamil", te: "Telugu", mr: "Marathi",
  id: "Indonesian", ms: "Malay", th: "Thai", vi: "Vietnamese", ja: "Japanese", ko: "Korean", zh: "Chinese (Simplified)",
  "zh-Hant": "Chinese (Traditional, Taiwan)", sv: "Swedish", da: "Danish", nb: "Norwegian Bokmål", fi: "Finnish", el: "Greek",
  cs: "Czech", sk: "Slovak", hu: "Hungarian", hr: "Croatian", bg: "Bulgarian", sl: "Slovenian", ca: "Catalan", az: "Azerbaijani",
  fil: "Filipino",
};
const CEVIRI_MODEL = "google/gemini-3.8-flash";
const CEVIRI_ORTAK =
  "Register: the warm, concise voice of a popular consumer cooking app in that language (informal 'you' where natural: German du, French tu, Spanish tú, Dutch je; Japanese polite です/ます; Korean 해요체). " +
  "Return ONLY one JSON object. Translate every text: never return a sentence in Turkish. Never add, drop or merge information. Keep numbers, times, temperatures, placeholders like {0} and line breaks exactly.";
const CEVIRI_TALIMAT = {
  tarif: (dil) =>
    `You are a professional culinary translator localizing the Turkish cooking app Sofrato into ${dil}. ` +
    'Input: {"metinler": {"<key>": "<Turkish text>"}}. Output: {"<key exactly as given>": "<translation>"} with EVERY key of the input and nothing else; keys are opaque ids, never translate or change them. ' +
    "Key hints: ...|baslik = dish name or step title; ...|alt = short tagline; |m|n|ad = ingredient; |m|n|not = ingredient note; |a|n|anlatim = step instructions; |kontrol = self-check question; |hedef = goal of the step; |kurtarma = fix if it goes wrong; |guvenlik = safety note; |ekipman = equipment; raf|...|ad = recipe category name, raf|...|alt = its subtitle. " +
    "Dish names: use the name cooks in the target market know; Turkish dishes without an equivalent (menemen, lahmacun, mantı, kısır, karnıyarık...) keep their Turkish name in the target script. " +
    "Ingredients: the everyday grocery name in the target market (pul biber = Aleppo-style chili flakes, salça = tomato/pepper paste, kaşar = mild melting cheese...). " +
    "Safety texts must stay exact. " + CEVIRI_ORTAK,
  arayuz: (dil) =>
    `You localize the user interface of the Turkish cooking app Sofrato into ${dil}. Input: {"metinler":[{"k":"<Turkish source>","n":"<optional note>"}]}. ` +
    'Output: {"<Turkish source exactly as given>": <translation>} for every item. Keep UI strings about as short as the source; keep capitalization style (sentence case). ' +
    "If a placeholder {0} is a count of things, the translation is an object with the CLDR plural categories that language needs " +
    '(English {"one":"{0} recipe","other":"{0} recipes"}; Russian one/few/many/other; Japanese only {"other":...}); otherwise a plain string. ' +
    "Glossary: Sofrato stays Sofrato; plan names Şef = Chef, Baş Şef = Head Chef; levels Çırak / Kalfa / Usta = beginner / intermediate / master level cook titles (Apprentice / Cook / Master in English, the target language's own words elsewhere, the same ones in every string); " +
    "'şef' in sentences is the live AI chef the user talks to: use the target language's everyday word for a chef, the same one in every string, and never leave the Turkish word 'şef' in a translation. Units: su bardağı = 200 ml glass, çay bardağı = 100 ml glass, yemek kaşığı = tablespoon, tatlı kaşığı = teaspoon (5 ml), çay kaşığı = teaspoon, " +
    "diş = clove, dal = sprig, demet = bunch, avuç = handful, tutam = pinch, adet/tane = piece; give the short abbreviation people write in recipes when there is one (tbsp, tsp). " +
    CEVIRI_ORTAK,
  malzeme: (dil) =>
    `You build the pantry vocabulary of a cooking app in ${dil}. Input: {"malzemeler":["<Turkish ingredient>", ...]}. ` +
    'Output: {"<Turkish ingredient exactly as given>": {"ad": "<everyday singular name in the target language, lowercase unless the language capitalizes nouns>", "es": ["<up to 4 other names, plurals or spellings shoppers type>"]}} for every item. ' +
    CEVIRI_ORTAK,
};
const CEVIRI_PARCA = { tarif: 3, arayuz: 120, malzeme: 150 };

async function ceviriKaynak(tur) {
  const al = async (yol) => {
    const r = await fetch(KAYNAK + yol, { cf: { cacheTtl: 30, cacheEverything: true } });
    if (!r.ok) throw new Error(yol + " alınamadı " + r.status);
    return r.json();
  };
  if (tur === "tarif") return al("/web/tarifler.json");
  if (tur === "arayuz") return al("/uygulama/src/diller/kaynak.json");
  if (tur === "malzeme") return al("/web/diller/kaynak/malzemeler.json");
  throw new Error("bilinmeyen tür " + tur);
}

// Tarifin çevrilecek alanları (birim, süre, miktar, etiket çevrilmez; uygulama onları kendi sözlüğüyle yazar).
const TARIF_METIN = ["baslik", "alt"];
// Yazı listeleri: aynı uzunlukta çevrilirse alınır.
const LISTE_METIN = ["guvenlik", "ekipman"];
const ADIM_METIN = ["baslik", "anlatim", "kontrol", "bak", "hedef"];
// Model iç içe yapıyı sık bozuyor (malzemeleri düz yazıya çeviriyor ya da null bırakıyor); bu yüzden her metin
// "id|alan|sıra|alt" biçiminde tek düz anahtarla gider, geri gelince yerine konur.
const dolu = (v) => typeof v === "string" && v.trim().length > 0;
function tarifMetni(t) {
  const x = {};
  for (const k of TARIF_METIN) if (dolu(t[k])) x[`${t.id}|${k}`] = t[k];
  for (const k of LISTE_METIN) if (Array.isArray(t[k])) t[k].forEach((v, i) => dolu(v) && (x[`${t.id}|${k}|${i}`] = v));
  (t.malzemeler || []).forEach((m, i) => {
    const ad = typeof m === "string" ? m : m.ad;
    if (dolu(ad)) x[`${t.id}|m|${i}|ad`] = ad;
    if (m && typeof m === "object" && dolu(m.not)) x[`${t.id}|m|${i}|not`] = m.not;
  });
  (t.adimlar || []).forEach((a, i) => {
    for (const k of ADIM_METIN) if (dolu(a[k])) x[`${t.id}|a|${i}|${k}`] = a[k];
    (a.kurtarma || []).forEach((v, j) => dolu(v) && (x[`${t.id}|a|${i}|kurtarma|${j}`] = v));
  });
  return x;
}
// Çeviri haritasından (düz anahtarlar) tarifi kurar. Anahtarların en az %90'ı geldiyse uygular (eksik kalan
// birkaç metin Türkçe kalır ve listelenir); daha azsa tarif bütünüyle Türkçe kalır. "Ters giderse" notları orana
// girmez: çevirisi eksik olan adımın notları dosyaya yazılmaz.
function tarifUygula(t, c) {
  const kaynak = tarifMetni(t);
  const anahtarlar = Object.keys(kaynak);
  const eksik = anahtarlar.filter((k) => !dolu(c[k]));
  const asil = (liste) => liste.filter((k) => !k.includes("|kurtarma|")).length;
  if (!anahtarlar.length) return { tamam: true, eksik: [] };
  if (asil(eksik) > asil(anahtarlar) * 0.1) return { tamam: false, eksik: anahtarlar };
  const al = (k, v) => (dolu(c[k]) ? c[k] : v);
  for (const k of TARIF_METIN) if (dolu(t[k])) t[k] = al(`${t.id}|${k}`, t[k]);
  for (const k of LISTE_METIN) if (Array.isArray(t[k])) t[k] = t[k].map((v, i) => al(`${t.id}|${k}|${i}`, v));
  t.malzemeler = (t.malzemeler || []).map((m, i) => {
    const y = c[`${t.id}|m|${i}|ad`];
    if (typeof m === "string") return dolu(y) ? { ad: y, ad_tr: m, olcekleme: false } : m;
    const n = c[`${t.id}|m|${i}|not`];
    return { ...m, ...(dolu(y) ? { ad: y, ad_tr: m.ad } : {}), ...(m.not && dolu(n) ? { not: n } : {}) };
  });
  t.adimlar = (t.adimlar || []).map((a, i) => {
    const yeni = { ...a };
    for (const k of ADIM_METIN) if (dolu(a[k])) yeni[k] = al(`${t.id}|a|${i}|${k}`, a[k]);
    if (a.kurtarma?.length) {
      const notlar = a.kurtarma.map((_, j) => c[`${t.id}|a|${i}|kurtarma|${j}`]);
      if (notlar.every(dolu)) yeni.kurtarma = notlar;
      else delete yeni.kurtarma;
    }
    return yeni;
  });
  return { tamam: !eksik.length, eksik };
}

function rafMetni(kaynak) {
  const raf = {};
  for (const r of kaynak.raflar || []) {
    if (dolu(r.ad)) raf[`raf|${r.id}|ad`] = r.ad;
    if (dolu(r.alt)) raf[`raf|${r.id}|alt`] = r.alt;
  }
  return raf;
}

function ceviriParcalari(tur, kaynak) {
  const n = CEVIRI_PARCA[tur];
  const parcalar = [];
  if (tur === "tarif") {
    parcalar.push({ metinler: rafMetni(kaynak) });
    const t = kaynak.tarifler || [];
    for (let i = 0; i < t.length; i += n) parcalar.push({ metinler: Object.assign({}, ...t.slice(i, i + n).map(tarifMetni)) });
  } else if (tur === "arayuz") {
    const m = kaynak.metinler || [];
    for (let i = 0; i < m.length; i += n) parcalar.push({ metinler: m.slice(i, i + n) });
  } else {
    const m = kaynak.malzemeler || [];
    for (let i = 0; i < m.length; i += n) parcalar.push({ malzemeler: m.slice(i, i + n) });
  }
  return parcalar;
}
const ceviriGovde = (tur, dil, parca) => ({
  messages: [
    { role: "system", content: CEVIRI_TALIMAT[tur](DILLER[dil] || dil) },
    { role: "user", content: JSON.stringify(parca) },
  ],
  response_format: { type: "json_object" },
  reasoning: { effort: "low" },
  // Toplu istekte OpenRouter tahmini max_tokens üzerinden yapar; tavan gerçek çıktının ~2 katı tutulur
  // (3 tarifin en uzun dili ~7 bin jeton), yoksa anahtar sınırı yüzünden toplu istek reddedilir.
  max_tokens: tur === "tarif" ? 10000 : 16000,
});
const orBaslik = (anahtar) => ({ Authorization: "Bearer " + anahtar, "Content-Type": "application/json", "HTTP-Referer": ALAN, "X-Title": "Sofrato" });

// Yeni toplu çeviri: türün her dili ve parçası için bir istek. Bir toplu istek en çok ~5 MB / 900 istek.
// OpenRouter toplu isteğin tahmini maliyetini (max_tokens üzerinden) anahtarın sınırından düşer; aynı anahtar canlı
// şefi de taşıdığı için büyük işler dil grupları hâlinde, biri bitince öteki gönderilir (ceviri_sira).
const CEVIRI_GRUP = { tarif: 8, arayuz: 40, malzeme: 40 };
async function ceviriBaslat(env, istek) {
  const anahtar = await merkez(env).anahtar();
  if (!anahtar) return { ok: false, neden: "anahtar yok" };
  const tur = istek.tur;
  const tumu = (Array.isArray(istek.diller) && istek.diller.length ? istek.diller : Object.keys(DILLER)).filter((d) => DILLER[d]);
  const grupBoyu = Math.max(1, Number(istek.grup) || CEVIRI_GRUP[tur] || 40);
  const diller = tumu.slice(0, grupBoyu);
  const kaynak = await ceviriKaynak(tur);
  let parcalar = ceviriParcalari(tur, kaynak);
  // Yalnız seçili tarifler (ör. yeni eklenen dersler): parçalar yalnız onlardan kurulur ve bu işe özgü sıralarla
  // (zaman damgası × 100 + sıra) saklanır. Dosya kurulurken bütün parçalar anahtarlarıyla birleştiği için öteki
  // tariflerin çevirileri yerinde kalır; aynı tarif yeniden çevrilirse en yeni parça geçerli olur.
  let taban = 0;
  if (tur === "tarif" && Array.isArray(istek.tarifler) && istek.tarifler.length) {
    const secili = new Set(istek.tarifler.map(String));
    parcalar = ceviriParcalari("tarif", { raflar: [], tarifler: (kaynak.tarifler || []).filter((t) => secili.has(t.id)) }).slice(1);
    if (!parcalar.length) return { ok: false, neden: "seçili tarif katalogda yok", tur };
    taban = (istek.taban ??= Math.floor(Date.now() / 1000) * 100);
  }
  if (tumu.length > grupBoyu)
    await env.DB.prepare("INSERT INTO kayit (zaman, tur, veri) VALUES (?, 'ceviri_sira', ?)").bind(Date.now(), JSON.stringify({ ...istek, diller: tumu.slice(grupBoyu) })).run();
  // Arayüzde yalnız hedef sözlükte eksik olanlar gider (artımlı).
  const istekler = [];
  for (const dil of diller) {
    let liste = parcalar;
    if (tur === "arayuz") {
      const r = await fetch(`${KAYNAK}/uygulama/src/diller/${dil}.json`, { cf: { cacheTtl: 30, cacheEverything: true } });
      const var_ = r.ok ? await r.json().catch(() => ({})) : {};
      const eksik = (kaynak.metinler || []).filter((m) => !(m.k in var_));
      liste = ceviriParcalari("arayuz", { metinler: eksik });
    }
    liste.forEach((p, i) => istekler.push({ custom_id: `${tur}|${dil}|${taban + i}`, body: ceviriGovde(tur, dil, p) }));
  }
  if (!istekler.length) return { ok: true, neden: "çevrilecek metin yok", tur, diller };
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
      await env.DB.prepare("INSERT OR REPLACE INTO ceviri_is (id, tur, diller, durum, zaman, istek) VALUES (?, ?, ?, ?, ?, ?)")
        .bind(j.id, tur, d.join(","), j.status || "validating", Date.now(), grup.length).run();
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
  return { ok: sonuc.every((s) => s.ok), tur, istek: istekler.length, toplu: sonuc };
}

// Model yanıtından JSON (bazen ```json çitiyle gelir). Bozuk çıktıda önce onarır; düz anahtar listesi
// verilirse (tarif çevirisi) her anahtarın değerini tek tek kurtarır.
function jsonAyikla(metin, anahtarlar) {
  if (Array.isArray(metin)) metin = metin.map((p) => (typeof p === "string" ? p : p?.text || "")).join("");
  if (typeof metin !== "string") return null;
  const s = metin.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  const dene = (x) => {
    try {
      return JSON.parse(x);
    } catch {
      return undefined;
    }
  };
  let v = dene(s);
  if (v !== undefined) return v;
  const a = s.indexOf("{");
  const b = s.lastIndexOf("}");
  const govde = a >= 0 && b > a ? s.slice(a, b + 1) : s;
  v = dene(govde) ?? dene(jsonOnar(govde));
  if (v !== undefined) return v;
  return anahtarlar?.length ? anahtarKurtar(s, anahtarlar) : null;
}

// Dizgi içindeki çıplak denetim karakterlerini kaçışlar, } ve ] önündeki fazla virgülü atar.
function jsonOnar(s) {
  let o = "";
  let ic = false;
  let kac = false;
  for (const ch of s) {
    if (ic) {
      if (kac) kac = false;
      else if (ch === "\\") kac = true;
      else if (ch === '"') ic = false;
      else if (ch < " ") {
        o += ch === "\n" ? "\\n" : ch === "\r" ? "\\r" : ch === "\t" ? "\\t" : "\\u" + ch.charCodeAt(0).toString(16).padStart(4, "0");
        continue;
      }
      o += ch;
      continue;
    }
    if (ch === '"') ic = true;
    else if (ch === "}" || ch === "]") o = o.replace(/,\s*$/, "");
    o += ch;
  }
  return o;
}

// Düz {"anahtar": "metin"} çıktısında her bilinen anahtarın değerini bir sonraki anahtara kadar okur
// (değerdeki kaçışsız tırnak tüm nesneyi bozsa da öteki anahtarlar kurtulur).
function anahtarKurtar(s, anahtarlar) {
  const yer = [];
  for (const k of anahtarlar) {
    const ad = JSON.stringify(k);
    const i = s.indexOf(ad);
    if (i < 0) continue;
    const m = /^\s*:\s*"/.exec(s.slice(i + ad.length));
    if (m) yer.push({ k, bas: i, deger: i + ad.length + m[0].length });
  }
  yer.sort((x, y) => x.bas - y.bas);
  const cikti = {};
  yer.forEach((y, n) => {
    // Değer, sonraki anahtara (son anahtarda metnin sonuna) kadar olan parçadaki son tırnakta biter.
    const parca = s.slice(y.deger, n + 1 < yer.length ? yer[n + 1].bas : s.length);
    const q = parca.lastIndexOf('"');
    const ham = q >= 0 ? parca.slice(0, q) : parca;
    let deger;
    try {
      deger = JSON.parse('"' + ham + '"');
    } catch {
      try {
        deger = JSON.parse('"' + jsonOnar('"' + ham.replace(/(?<!\\)"/g, '\\"') + '"').slice(1, -1) + '"');
      } catch {}
    }
    if (typeof deger === "string" && deger.trim()) cikti[y.k] = deger;
  });
  return Object.keys(cikti).length ? cikti : null;
}
// Model bazen girdinin kabuğunu da geri yazar ({"metinler": {...}}); içi açılır.
const metinlerAc = (x) =>
  x && typeof x.metinler === "object" && x.metinler && !Array.isArray(x.metinler) && Object.keys(x).length === 1 ? x.metinler : x;
const yanitMetni = (govde) =>
  govde?.choices?.[0]?.message?.content ??
  govde?.output?.find?.((o) => o.type === "message")?.content?.find?.((p) => p.type === "output_text")?.text ??
  null;

// Cron: bekleyen toplu istekleri yoklar; biteni indirir, parçaları saklar, dillerin dosyalarını kurar.
async function ceviriTakip(env) {
  const r = await env.DB.prepare("SELECT id, tur, diller, zaman FROM ceviri_is WHERE durum NOT IN ('bitti', 'failed', 'expired', 'cancelled') ORDER BY zaman LIMIT 1").all();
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
      const icerik = metinlerAc(jsonAyikla(yanitMetni(x.response?.body)));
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
  const kur = await ceviriKur(env, is.tur, is.diller.split(","), { bas: is.zaman });
  await env.DB.prepare("UPDATE ceviri_is SET durum = 'bitti', bitis = ?, maliyet = ?, sayac = ? WHERE id = ?")
    .bind(Date.now(), j.usage?.cost ?? null, JSON.stringify({ alinan, hatali, eksik: kur.eksik.length }), is.id).run();
  return { id: is.id, durum: "bitti", alinan, hatali, maliyet: j.usage?.cost ?? null, eksik: kur.eksik.slice(0, 40) };
}

// Model bazen parçayı bütünüyle Türkçe geri veriyor ya da "şef" sözcüğünü olduğu gibi bırakıyor: böyle yazı çevrilmemiş
// sayılır. Azerice Türkçeyle aynı olabilir; tek sözcükler (Plan, vegan) ve marka satırı da aynı kalabilir.
const cokKelime = (v) => (v.match(/\p{L}{2,}/gu) || []).length > 1;
const turkceKaldi = (dil, k, v) => dil !== "az" && (/şef/i.test(v) || (v === k && !k.startsWith("Sofrato ") && cokKelime(k)));
const CUMLE = /\|(anlatim|kontrol|bak|hedef|kurtarma\|\d+)$/;

// Dillerin dosyalarını kurar: depodaki dosya esastır, saklanan parçalar yalnız onda olmayan yazıyı doldurur (elle
// düzeltilen yazı eski parçayla geri alınmaz). Depodakinin yerine geçenler: bas'tan sonra gelen tarif parçaları (seçilip
// yeniden çevrilen tarifler) ve ustun (elle yinelenen istek). Eksik ya da biçimi tutmayan yazı Türkçe kalır ve listelenir.
async function ceviriKur(env, tur, diller, { bas = Infinity, ustun = {} } = {}) {
  const kaynak = await ceviriKaynak(tur);
  const eksik = [];
  for (const dil of diller) {
    const r = await env.DB.prepare("SELECT anahtar, veri, zaman FROM ceviri_parca WHERE anahtar LIKE ? ORDER BY zaman").bind(`${tur}|${dil}|%`).all();
    const parca = new Map((r.results || []).map((x) => [Number(x.anahtar.split("|")[2]), JSON.parse(x.veri)]));
    let yol;
    let veri;
    if (tur === "tarif") {
      const k = JSON.parse(JSON.stringify(kaynak));
      // Eski biçimdeki (iç içe) parçalar yok sayılır: yalnız "a|b" biçimli anahtarlardaki yazılar alınır.
      const c = {};
      const asil = Object.assign(rafMetni(k), ...k.tarifler.map(tarifMetni));
      const al = (o) => { for (const [a, v] of Object.entries(o || {})) if (a.includes("|") && dolu(v) && !(dil !== "az" && v === asil[a] && CUMLE.test(a) && cokKelime(v))) c[a] = v; };
      const o = await fetch(`${KAYNAK}/web/diller/${dil}/tarifler.json`, { cf: { cacheTtl: 30, cacheEverything: true } });
      const depo = o.ok ? await o.json().catch(() => ({})) : {};
      // Depoda hiç çevrilmemiş tarif bütünüyle Türkçe durur: öylesi parçaların çevirdiğini geri almaz.
      const cevrili = (m) => Object.entries(m).some(([a, v]) => (CUMLE.test(a) || a.startsWith("raf|")) && v !== asil[a]);
      const satirlar = (r.results || []).map((x) => ({ veri: JSON.parse(x.veri), yeni: x.zaman >= bas }));
      for (const x of satirlar) if (!x.yeni) al(x.veri);
      for (const m of [rafMetni(depo), ...(depo.tarifler || []).map(tarifMetni)]) if (cevrili(m)) al(m);
      for (const x of satirlar) if (x.yeni) al(x.veri);
      al(ustun);
      k.raflar = (k.raflar || []).map((x) => ({ ...x, ad: dolu(c[`raf|${x.id}|ad`]) ? c[`raf|${x.id}|ad`] : x.ad, alt: dolu(c[`raf|${x.id}|alt`]) ? c[`raf|${x.id}|alt`] : x.alt }));
      if ((kaynak.raflar || []).some((x) => dolu(x.ad) && !dolu(c[`raf|${x.id}|ad`]))) eksik.push(`${dil}|raflar`);
      k.tarifler.forEach((t) => {
        const u = tarifUygula(t, c);
        if (!u.tamam) eksik.push(`${dil}|${t.id}` + (u.eksik.length < 6 ? ":" + u.eksik.map((x) => x.split("|").slice(1).join(".")).join(",") : ""));
      });
      k.dil = dil;
      yol = `web/diller/${dil}/tarifler.json`;
      veri = k;
    } else if (tur === "arayuz") {
      const o = await fetch(`${KAYNAK}/uygulama/src/diller/${dil}.json`, { cf: { cacheTtl: 30, cacheEverything: true } });
      const sozluk = o.ok ? await o.json().catch(() => ({})) : {};
      const kume = new Set((kaynak.metinler || []).map((m) => m.k));
      const uygun = (k, v) => (typeof v === "string" ? v.trim() && !turkceKaldi(dil, k, v) : v && typeof v === "object" && typeof v.other === "string" && !Object.values(v).some((x) => turkceKaldi(dil, k, x)));
      const yeni = {};
      for (const p of parca.values()) for (const [k, v] of Object.entries(p || {})) if (kume.has(k) && !(k in sozluk) && uygun(k, v)) yeni[k] = v;
      for (const [k, v] of Object.entries(ustun)) if (kume.has(k) && uygun(k, v)) yeni[k] = v;
      Object.assign(sozluk, yeni);
      for (const m of kaynak.metinler || []) if (!(m.k in sozluk)) eksik.push(`${dil}|${m.k.slice(0, 40)}`);
      yol = `uygulama/src/diller/${dil}.json`;
      veri = Object.fromEntries(Object.entries(sozluk).filter(([k]) => kume.has(k)).sort(([a], [b]) => (a < b ? -1 : 1)));
    } else {
      const sozluk = {};
      for (const p of parca.values()) for (const [k, v] of Object.entries(p || {})) if (v && typeof v.ad === "string") sozluk[k] = { ad: v.ad, es: Array.isArray(v.es) ? v.es.filter((x) => typeof x === "string").slice(0, 4) : [] };
      for (const m of kaynak.malzemeler || []) if (!sozluk[m]) eksik.push(`${dil}|${m}`);
      yol = `web/diller/${dil}/malzemeler.json`;
      veri = sozluk;
    }
    await env.DB.prepare("INSERT OR REPLACE INTO ceviri_cikti (yol, veri, zaman) VALUES (?, ?, ?)").bind(yol, JSON.stringify(veri, null, 1), Date.now()).run();
  }
  return { eksik };
}

// Tek parçayı toplu istek beklemeden yeniden çevirir (eksik kalanlar için), sonra o dilin dosyasını yeniden kurar.
async function ceviriTekrar(env, istek) {
  const anahtar = await merkez(env).anahtar();
  if (!anahtar) return { ok: false, neden: "anahtar yok" };
  const { tur, dil } = istek;
  const kaynak = await ceviriKaynak(tur);
  const parcalar = ceviriParcalari(tur, kaynak);
  const sira = Array.isArray(istek.parcalar) ? istek.parcalar : [istek.parca];
  // Uzun tarifli parçalarda yanıt sınıra takılıp kesilebiliyor; "tek" ile parçadaki her tarif ayrı istekle gider.
  const isler = [];
  for (const i of sira) {
    const parca = parcalar[i];
    if (!parca) continue;
    if (istek.tek && tur === "tarif") {
      const gruplar = {};
      for (const [k, v] of Object.entries(parca.metinler || {})) (gruplar[k.split("|")[0]] ??= {})[k] = v;
      for (const m of Object.values(gruplar)) isler.push({ i, parca: { metinler: m } });
    } else isler.push({ i, parca });
  }
  const sonuc = [];
  const gelen = new Map();
  await Promise.all(
    isler.map(async ({ i, parca }) => {
      const govde = { model: istek.model || CEVIRI_MODEL, ...ceviriGovde(tur, dil, parca) };
      if (istek.max_tokens) govde.max_tokens = Math.min(32000, Number(istek.max_tokens) || govde.max_tokens);
      const r = await fetch(`${OR}/v1/chat/completions`, { method: "POST", headers: orBaslik(anahtar), body: JSON.stringify(govde) });
      const j = await r.json().catch(() => ({}));
      const metin = yanitMetni(j);
      const icerik = metinlerAc(jsonAyikla(metin, tur === "tarif" ? Object.keys(parca.metinler || {}) : null));
      if (icerik && typeof icerik === "object") gelen.set(i, Object.assign(gelen.get(i) || {}, icerik));
      const s = { parca: i, ok: !!icerik, bitis: j.choices?.[0]?.finish_reason ?? null, maliyet: j.usage?.cost ?? null };
      if (icerik && tur === "tarif") s.anahtar = `${Object.keys(icerik).length}/${Object.keys(parca.metinler || {}).length}`;
      if (!icerik) s.ham = typeof metin === "string" ? `${metin.length}: ${metin.slice(0, 160)} … ${metin.slice(-160)}` : `${typeof metin} ${JSON.stringify(j.error || j).slice(0, 300)}`;
      sonuc.push(s);
    })
  );
  // Önceki parçadaki çeviriler korunur, yeni gelenler üstüne yazılır.
  for (const [i, icerik] of gelen) {
    const anahtarAdi = `${tur}|${dil}|${i}`;
    const eski = await env.DB.prepare("SELECT veri FROM ceviri_parca WHERE anahtar = ?").bind(anahtarAdi).first();
    let onceki = {};
    try {
      onceki = eski ? JSON.parse(eski.veri) || {} : {};
    } catch {}
    await env.DB.prepare("INSERT OR REPLACE INTO ceviri_parca (anahtar, veri, zaman) VALUES (?, ?, ?)").bind(anahtarAdi, JSON.stringify({ ...onceki, ...icerik }), Date.now()).run();
  }
  const kur = await ceviriKur(env, tur, [dil], { ustun: Object.assign({}, ...gelen.values()) });
  return { ok: true, tur, dil, sonuc, eksik: kur.eksik.slice(0, 40) };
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

// ---------- tek dokunuşla alışveriş ----------
// Instacart Developer Platform (docs.instacart.com/developer_platform_api): alışveriş listesi tek sayfada açılır
// (POST /idp/v1/products/products_link). Aynı liste için bağlantı 25 gün saklanır: Instacart, liste değişmedikçe
// yeniden üretmemeyi önerir. Diğer marketler uygulamada malzeme malzeme aranır, sunucuya gelmez.
const INSTACART_HOST = { uretim: "https://connect.instacart.com", gelistirme: "https://connect.dev.instacart.tools" };
const INSTACART_BIRIMLER = new Set(["gram", "kilogram", "milliliter", "liter", "each", "bunch", "cup", "tablespoon", "teaspoon"]);
const SEPET_CIHAZ_GUNLUK = 30;
const SEPET_TOPLAM_GUNLUK = 3000;
const SEPET_SAKLA_MS = 25 * 864e5;

/** Uygulamadan gelen kalemleri Instacart satırlarına çevirir (bilinmeyen birim atlanır, aynı ad bir kez). */
function instacartSatirlari(kalemler) {
  const gorulen = new Set();
  const satirlar = [];
  for (const k of (Array.isArray(kalemler) ? kalemler : []).slice(0, 60)) {
    const ad = String(k?.ad ?? "").replace(/\s+/g, " ").trim().slice(0, 60);
    const anahtar = ad.toLocaleLowerCase("en");
    if (!ad || gorulen.has(anahtar)) continue;
    gorulen.add(anahtar);
    const olculer = (Array.isArray(k?.olculer) ? k.olculer : [])
      .filter((o) => INSTACART_BIRIMLER.has(o?.birim) && Number(o?.miktar) > 0 && Number(o?.miktar) < 1e5)
      .slice(0, 3)
      .map((o) => ({ quantity: Math.round(Number(o.miktar) * 100) / 100, unit: o.birim }));
    satirlar.push({ name: ad, display_text: ad, ...(olculer.length ? { line_item_measurements: olculer } : {}) });
  }
  return satirlar;
}

async function instacartBaglanti(ic, baslik, satirlar) {
  const govde = { title: baslik, link_type: "shopping_list", expires_in: 30, line_items: satirlar, landing_page_configuration: { partner_linkback_url: ALAN } };
  const r = await fetch(INSTACART_HOST[ic.ortam] + "/idp/v1/products/products_link", {
    method: "POST",
    headers: { Authorization: "Bearer " + ic.anahtar, Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify(govde),
  });
  const j = await r.json().catch(() => ({}));
  const url = typeof j?.products_link_url === "string" && /^https:\/\//.test(j.products_link_url) ? j.products_link_url : null;
  return { ok: r.ok && !!url, url, durum: r.status, hata: r.ok ? null : JSON.stringify(j).slice(0, 300) };
}

async function sepetIstek(req, env, url) {
  if (!uygulamadanMi(req, url)) return json({ ok: false, kod: "koken" }, 403);
  const g = await req.json().catch(() => ({}));
  const cihaz = String(g.cihaz || "");
  if (!cihazMi(cihaz)) return json({ ok: false, kod: "cihaz" }, 400);
  if (g.market !== "instacart") return json({ ok: false, kod: "market" }, 400);
  const baslik = String(g.baslik || "").replace(/\s+/g, " ").trim().slice(0, 80) || "Sofrato";
  const satirlar = instacartSatirlari(g.kalemler);
  if (!satirlar.length) return json({ ok: false, kod: "bos" }, 400);
  const ic = await merkez(env).instacart();
  if (!ic) return json({ ok: false, kod: "kapali" }, 503);
  const anahtar = await hex16(ic.ortam + "|" + baslik + "|" + JSON.stringify(satirlar));
  const saklanan = await env.DB.prepare("SELECT url, zaman FROM sepet WHERE anahtar = ?").bind(anahtar).first();
  if (saklanan && Date.now() - saklanan.zaman < SEPET_SAKLA_MS) return json({ ok: true, url: saklanan.url });
  const gn = gun();
  const artir = (k) => env.DB.prepare("INSERT INTO desen_sayac (anahtar, gun, n) VALUES (?, ?, 1) ON CONFLICT(anahtar, gun) DO UPDATE SET n = n + 1 RETURNING n").bind(k, gn);
  const [toplamN, cihazN] = (await env.DB.batch([artir("sepet"), artir("sepet:" + cihaz)])).map((x) => x.results?.[0]?.n || 0);
  if (cihazN > SEPET_CIHAZ_GUNLUK || toplamN > SEPET_TOPLAM_GUNLUK) return json({ ok: false, kod: "tavan" }, 429);
  let b;
  try {
    b = await instacartBaglanti(ic, baslik, satirlar);
  } catch (e) {
    console.log("instacart", String(e));
    return json({ ok: false, kod: "instacart" }, 502);
  }
  if (!b.ok) {
    console.log("instacart", b.durum, b.hata);
    return json({ ok: false, kod: "instacart" }, 502);
  }
  await env.DB.prepare("INSERT INTO sepet (anahtar, url, zaman) VALUES (?, ?, ?) ON CONFLICT(anahtar) DO UPDATE SET url = excluded.url, zaman = excluded.zaman")
    .bind(anahtar, b.url, Date.now())
    .run();
  return json({ ok: true, url: b.url });
}

// Yönetim: Instacart anahtarı burada girilir (parola kutusu; kayıtlı anahtarın yalnız son 4 hanesi görünür).
// Kaydedince örnek bir listeyle denenir, sonuç sayfada yazar.
async function instacartYonetim(req, env, m, kod) {
  const adres = `/yonetim/instacart?kod=${encodeURIComponent(kod)}`;
  let sonuc = "";
  if (req.method === "POST") {
    const f = Object.fromEntries(await req.formData());
    if (f.sil === "1") {
      await m.instacartYaz(null);
      sonuc = "<p>Anahtar silindi. Uygulama ABD ve Kanada'da malzemeleri tek tek aratır.</p>";
    } else {
      const anahtar = String(f.anahtar || "").trim();
      if (!/^[A-Za-z0-9._\-]{20,300}$/.test(anahtar)) sonuc = "<p>Anahtar okunamadı: Instacart panelindeki anahtarı boşluksuz yapıştırın.</p>";
      else {
        const ic = { anahtar, ortam: f.ortam === "gelistirme" ? "gelistirme" : "uretim" };
        const b = await instacartBaglanti(ic, "Sofrato deneme", [
          { name: "tomatoes", display_text: "Tomatoes", line_item_measurements: [{ quantity: 3, unit: "each" }] },
          { name: "yellow onion", display_text: "Yellow onion", line_item_measurements: [{ quantity: 1, unit: "each" }] },
        ]).catch((e) => ({ ok: false, durum: 0, hata: String(e) }));
        if (b.ok) {
          await m.instacartYaz(anahtar, ic.ortam);
          sonuc = `<p>Kaydedildi ve denendi ✓ Örnek liste: <a href="${kacis(b.url)}" target="_blank" rel="noopener">Instacart'ta aç</a></p>`;
        } else sonuc = `<p>Instacart anahtarı kabul etmedi (HTTP ${kacis(b.durum)}). Kaydedilmedi. Ortam seçimini ve anahtarı kontrol edin.</p>`;
      }
    }
  }
  const ic = await m.instacart();
  const tarih = ic ? new Date(ic.zaman).toISOString().slice(0, 10) : "";
  return sayfa(
    "Sofrato · Instacart",
    `<h2>Instacart</h2>
${sonuc}
<p>${ic ? `Kayıtlı ✓ (${ic.ortam === "gelistirme" ? "geliştirme" : "üretim"}, son 4 hane …${kacis(ic.anahtar.slice(-4))}, ${tarih})` : "Kayıtlı anahtar yok: uygulama ABD ve Kanada'da malzemeleri Instacart aramasında tek tek açar."}</p>
<form method="post" action="${adres}" autocomplete="off">
<label>Ortam <select name="ortam"><option value="uretim">Üretim (connect.instacart.com)</option><option value="gelistirme">Geliştirme (connect.dev.instacart.tools)</option></select></label>
<label>API anahtarı <input name="anahtar" type="password" autocomplete="off" spellcheck="false"></label>
<button class="dugme">Kaydet ve dene</button>
</form>
${ic ? `<form method="post" action="${adres}"><input type="hidden" name="sil" value="1"><button>Anahtarı sil</button></form>` : ""}
<p>Anahtar Instacart Developer Dashboard'da (dashboard.instacart.com, API Keys) oluşturulur. Bu sayfa anahtarı yalnız sunucuda saklar.</p>
<p><a href="/yonetim?kod=${encodeURIComponent(kod)}">Yönetime dön</a></p>`,
  );
}

// ---------- yönetim ----------
async function yonetim(req, env, url, ctx) {
  const yol = url.pathname;
  if (yol === "/yonetim/donus" || yol.startsWith("/yonetim/donus/")) {
    const durum = yol.split("/")[3] || url.searchParams.get("state") || "";
    const sonuc = await merkez(env).pkceBitir(url.searchParams.get("code") || "", durum);
    return sayfa(sonuc.ok ? "OpenRouter bağlandı ✓" : "Bağlanamadı", sonuc.ok ? "<p>Canlı şef artık çalışıyor. Bu sekmeyi kapatabilirsin.</p>" : `<p>${kacis(sonuc.neden)}</p>`);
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
    const tl = Number(String(f.tl || "0").replace(",", "."));
    const kurulum = f.kurulum === undefined || f.kurulum === "" ? null : Math.round(Number(f.kurulum));
    if (/^\d{4}-\d{2}-\d{2}$/.test(f.gun || "") && KANAL_AD[f.kanal] && tl >= 0 && tl < 1e7 && (kurulum === null || (kurulum >= 0 && kurulum < 1e7))) {
      await env.DB.prepare("INSERT INTO harcama (gun, kanal, tl, kurulum) VALUES (?, ?, ?, ?) ON CONFLICT(gun, kanal) DO UPDATE SET tl = excluded.tl, kurulum = excluded.kurulum")
        .bind(f.gun, f.kanal, tl, kurulum).run();
    }
    return Response.redirect(`${ALAN}/yonetim?kod=${encodeURIComponent(kod)}#monitor`, 303);
  }
  if (yol === "/yonetim/instacart") return await instacartYonetim(req, env, m, kod);
  if (yol === "/yonetim/monitor.json") return json(await monitorVerisi(env, await m.ayarlar()));
  if (yol === "/yonetim/test") {
    const q = Object.fromEntries(url.searchParams);
    delete q.kod;
    const s = await ozTest(env, { ...q, adim: +q.adim || 0, yanit: +q.yanit || 1, yakin: q.yakin === "1", kare: q.kare === "yok" ? false : q.kare, soru: q.soru === "yok" ? false : q.soru });
    await kaydet(env, "oz_test", s);
    return json(s);
  }
  const ayar0 = await m.ayarlar();
  const [a, ayar, bugun, son, bild, mon] = await Promise.all([
    m.anahtarDurumu(),
    ayar0,
    env.DB.prepare("SELECT sn, oturum, (SELECT sn FROM ip_gun WHERE ip = '*' AND ip_gun.gun = gunluk.gun) AS ucretsiz FROM gunluk WHERE gun = ?").bind(gun()).first(),
    env.DB.prepare("SELECT id, cihaz, tarif, adim, model, basla, sure_sn, kare, yakin, tur, kapanis, platform FROM oturum ORDER BY basla DESC LIMIT 30").all(),
    env.DB.prepare("SELECT zaman, veri FROM kayit WHERE tur = 'bildirim' ORDER BY zaman DESC LIMIT 20").all(),
    monitorVerisi(env, ayar0).catch((e) => ({ hata: String(e) })),
  ]);
  const bildirimler = (bild.results || [])
    .map((k) => {
      let v = {};
      try { v = JSON.parse(k.veri); } catch {}
      const notlar = (v.notlar || []).map((n) => kacis(n.metin)).join("<br>");
      return `<tr><td>${new Date(k.zaman + 3 * 3600e3).toISOString().slice(5, 16).replace("T", " ")}</td><td>${kacis(v.neden)}</td><td>${kacis(v.not)}</td><td>${kacis(v.tarif || "")} ${v.adim != null ? v.adim + 1 : ""}</td><td>${notlar}</td></tr>`;
    })
    .join("");
  const satirlar = (son.results || [])
    .map((o) => `<tr><td>${new Date(o.basla + 3 * 3600e3).toISOString().slice(5, 16).replace("T", " ")}</td><td>${kacis(o.cihaz).slice(0, 8)}</td><td>${kacis(o.tarif)}</td><td>${o.adim + 1}</td><td>${Math.round(o.sure_sn / 6) / 10} dk</td><td>${o.kare}/${o.yakin}</td><td>${o.tur}</td><td>${kacis(o.kapanis || "açık")}</td><td>${kacis(o.platform)}</td></tr>`)
    .join("");
  const alan = (k, etiket) => `<label>${etiket}<input name="${k}" value="${kacis(ayar[k])}"></label>`;
  return sayfa(
    "Sofrato yönetim",
    `<h2>OpenRouter</h2>
<p>${a.bagli ? `Bağlı ✓ (${kacis(a.kaynak)}, etiket: ${kacis(a.etiket)}). Harcanan: ${a.kullanim ?? "?"} USD, bugün: ${a.gunluk ?? "?"} USD, limit: ${a.limit ?? "yok"}, kalan: ${a.kalan ?? "?"}` : "Bağlı değil."}</p>
<p><a class="dugme" href="/yonetim/bagla?kod=${encodeURIComponent(kod)}">${a.bagli ? "Anahtarı yenile" : "OpenRouter'ı bağla"}</a></p>
<h2>Instacart</h2><p>ABD ve Kanada'da alışveriş listesini tek sayfada açar. <a href="/yonetim/instacart?kod=${encodeURIComponent(kod)}">Anahtar ve deneme</a></p>
<h2>Bugün</h2><p>${Math.round((bugun?.sn || 0) / 60)} dk canlı ders (${Math.round((bugun?.ucretsiz || 0) / 60)} dk ücretsiz deneme), ${bugun?.oturum || 0} oturum. Günlük tavan: ücretsiz denemeler ${Math.round(ayar.gunluk_tavan_sn / 60)} dk, abone ve ek dakika dahil toplam ${Math.round(ayar.odemeli_tavan_sn / 60)} dk.</p>
${monitorHtml(mon, kod)}
<h2>Ayarlar</h2>
<form method="post" action="/yonetim/ayar?kod=${encodeURIComponent(kod)}">
${alan("model", "Model")}${alan("kare_ms", "Kare aralığı (ms)")}${alan("kare_esik", "Durgun görüntüde kare atlama eşiği (0 kapalı, 1.1)")}${alan("kare_max_ms", "Durgun görüntüde en uzun kare aralığı (ms, 1.1)")}${alan("ucretsiz_sn", "Ücretsiz süre (sn)")}${alan("ucretsiz_donem", "Ücretsiz süre dönemi (toplam / ay / gun)")}${alan("gunluk_tavan_sn", "Ücretsiz denemeler: günlük tavan (sn)")}${alan("odemeli_tavan_sn", "Abone ve ek dakika: günlük güvenlik tavanı (sn, toplam)")}${alan("ip_gunluk_sn", "Ücretsiz denemeler: ağ başına günlük (sn)")}${alan("butce_pay_usd", "Bütçe payı (USD; anahtarda bundan az kalınca ücretsiz kullanım durur, 0 kapalı)")}${alan("inceleme_bitis", "Mağaza incelemesi bitişi (ISO tarih; geçmiş tarih kapatır)")}${alan("inceleme_sn", "İnceleme sürerken ücretsiz süre (sn)")}${alan("inceleme_ip_sn", "İnceleme sürerken ağ başına günlük (sn)")}${alan("inceleme_desen", "İnceleme sürerken okutulabilecek tarif")}${alan("inceleme_desen_ag", "İnceleme sürerken ağ başına günlük okuma")}${alan("oturum_max_sn", "Tek oturum (sn)")}${alan("kopuk_sn", "Bağlantısı kopan telefonun pişirmesini kapat (sn, 0 kapalı)")}${alan("yenile_sn", "Model bağlantısını arka planda yenile (sn, 0 kapalı)")}${alan("ses", "Ses (boş: varsayılan, '-' sıfırla)")}${alan("abone_katki_tl", "Abonenin net katkısı (TL, başa baş ölçütü)")}${alan("usd_tl", "Dolar kuru (TL)")}${alan("satis_acik", "Abonelik ekranı (0 kapalı, 1 açık)")}${alan("sef_dk", "Şef: aylık dakika")}${alan("bassef_dk", "Baş Şef: aylık dakika")}${alan("urun_plan", "Mağaza ürünü = plan")}${alan("paket_urun", "Ek dakika paketi: ürün = saniye")}${alan("paket_gun", "Ek paket geçerliliği (gün, 0 süresiz; Apple 3.1.1)")}${alan("rc_ios", "RevenueCat iOS genel anahtarı")}${alan("rc_android", "RevenueCat Android genel anahtarı")}${alan("magaza_ios", "Tanıtım bağlantısı App Store'a gitsin (0/1)")}${alan("magaza_android", "Tanıtım bağlantısı Google Play'e gitsin (0/1)")}${alan("apple_pt", "App Store kampanya sağlayıcı kodu (pt)")}${alan("davet_sn", "Davet ödülü (sn, ikisine; 0 kapalı)")}${alan("davet_max", "Kişi başı en çok ödüllü davet")}${alan("davet_esik_sn", "Davetlinin ödülden önce şefle pişireceği süre (sn)")}${alan("davet_gun", "Davet kodu ilk pişirmeden sonra kaç gün girilebilir")}${alan("desen_acik", "Kendi desenin (0 kapalı, 1 açık, 1.1)")}${alan("desen_deneme", "Desen: ücretsiz cihazın toplam hakkı")}${alan("desen_plan", "Kendi tarifin: günlük tavanla okuyan planlar (bassef / abone / hepsi)")}${alan("desen_gunluk", "Desen: günlük tavan")}${alan("desen_cihaz_gunluk", "Desen: cihaz başı günlük deneme (başarısız dahil)")}${alan("desen_ag_gunluk", "Desen: ücretsiz planda ağ başı günlük deneme")}${alan("desen_toplam_gunluk", "Desen: tüm cihazlarda günlük deneme")}${alan("desen_model", "Desen okuma modeli")}${alan("dolap_acik", "Dolap: şefin önerileri (0 kapalı, 1 açık)")}${alan("dolap_model", "Dolap modeli")}${alan("gor_model", "Gördüğünü pişir modeli")}${alan("gor_video_model", "YouTube videosu modeli")}${alan("gor_video_max_sn", "En uzun YouTube videosu (sn)")}${alan("gor_video_bilinmeyen", "Süresi okunamayan YouTube videosu modele gitsin (0/1)")}${alan("dolap_cihaz_gunluk", "Dolap: cihaz başı günlük istek")}${alan("dolap_ag_gunluk", "Dolap: ücretsiz planda ağ başı günlük istek")}${alan("dolap_toplam_gunluk", "Dolap: tüm cihazlarda günlük istek")}
<button>Kaydet</button></form>
<h2>Bildirimler (son 20)</h2>${bildirimler ? `<table><tr><th>Zaman</th><th>Neden</th><th>Not</th><th>Tarif/adım</th><th>Şefin son notları</th></tr>${bildirimler}</table>` : "<p>Bildirim yok.</p>"}
<h2>Son oturumlar</h2><table><tr><th>Zaman</th><th>Cihaz</th><th>Tarif</th><th>Adım</th><th>Süre</th><th>Kare/yakın</th><th>Tur</th><th>Kapanış</th><th>Platform</th></tr>${satirlar}</table>`
  );
}

// ---------- gelir monitörü ----------
// Reklam harcamasına karşı kurulum, derse başlama, abone ve gelir. Kurulum ve harcama yönetimden girilir
// (mağaza ve reklam panellerindeki sayılar); ders, dakika ve yapay zekâ maliyeti ders kayıtlarından gelir.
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
  const basMs = Date.parse(basGun + "T00:00:00Z") - 3 * 3600e3; // Türkiye gece yarısı
  const q = (sql, ...p) => env.DB.prepare(sql).bind(...p).all().then((r) => r.results || []);
  const TRG = (k) => `strftime('%Y-%m-%d', ${k} / 1000 + 10800, 'unixepoch')`;
  const [baslayan, ders, odeme, harcama, aktif] = await Promise.all([
    q(`SELECT ${TRG("ilk")} AS g, COUNT(*) AS n FROM cihaz WHERE ilk >= ? GROUP BY g`, basMs),
    q(
      `SELECT ${TRG("o.basla")} AS g, COUNT(*) AS oturum, COUNT(DISTINCT o.cihaz) AS cihaz, COALESCE(SUM(o.sure_sn), 0) AS sn,
        COALESCE(SUM(json_extract(o.kullanim, '$.maliyet_son')), 0) AS usd,
        COALESCE(SUM(CASE WHEN json_extract(o.kullanim, '$.maliyet_son') IS NOT NULL THEN o.sure_sn END), 0) AS sn_olculen,
        COALESCE(SUM(CASE WHEN COALESCE(c.plan, 'ucretsiz') = 'ucretsiz' THEN json_extract(o.kullanim, '$.maliyet_son') END), 0) AS usd_ucretsiz,
        COUNT(DISTINCT CASE WHEN o.kapanis = 'kota' THEN o.cihaz END) AS kota
      FROM oturum o LEFT JOIN cihaz c ON c.id = o.cihaz WHERE o.basla >= ? GROUP BY g`,
      basMs
    ),
    q(
      `SELECT ${TRG("zaman")} AS g, SUM(tur = 'INITIAL_PURCHASE') AS yeni,
        COALESCE(SUM(CASE WHEN (tur IN ('INITIAL_PURCHASE', 'RENEWAL', 'NON_RENEWING_PURCHASE') OR (tur = 'CANCELLATION' AND fiyat < 0)) AND para = 'TRY' THEN fiyat END), 0) AS tl
      FROM odeme WHERE zaman >= ? AND COALESCE(ortam, 'PRODUCTION') = 'PRODUCTION' GROUP BY g`,
      basMs
    ),
    q(
      `SELECT gun AS g, COALESCE(SUM(CASE WHEN kanal NOT LIKE 'magaza_%' THEN tl END), 0) AS tl,
        SUM(CASE WHEN kanal LIKE 'magaza_%' THEN kurulum END) AS kurulum,
        SUM(CASE WHEN kanal NOT LIKE 'magaza_%' THEN kurulum END) AS reklam_kurulum
      FROM harcama WHERE gun >= ? GROUP BY gun`,
      basGun
    ),
    q("SELECT plan, COUNT(*) AS n FROM cihaz WHERE plan IN ('sef', 'bassef') AND plan_bitis > ? GROUP BY plan", Date.now()),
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
  // Ek dakika paketleri: dönemde satılan (üretim) ve kullanılmayı bekleyen toplam süre.
  const paket = await env.DB.prepare(
    "SELECT COUNT(*) AS adet, COALESCE(SUM(CASE WHEN zaman >= ? THEN 1 END), 0) AS donem, COALESCE(SUM(sn - harcanan), 0) AS bekleyen_sn FROM paket WHERE COALESCE(ortam, 'PRODUCTION') = 'PRODUCTION' AND (bitis IS NULL OR bitis > ?)"
  ).bind(basMs, Date.now()).first().catch(() => null);
  // Kimliksiz adımlar, son 7 gün: adım → { dis, biz, robot }; tablo yoksa null.
  const adimSatir = await adimOku(env, gunler.at(-7));
  const adimlar = adimSatir && Object.fromEntries(Object.keys(ADIMLAR).map((a) => [a, { dis: 0, biz: 0, robot: 0 }]));
  for (const r of adimSatir || []) if (adimlar[r.adim] && r.sinif in adimlar[r.adim]) adimlar[r.adim][r.sinif] += r.sayi;
  const bul = (liste, g) => liste.find((r) => r.g === g) || {};
  const satirlar = gunler.map((g) => {
    const b = bul(baslayan, g), d = bul(ders, g), o = bul(odeme, g), h = bul(harcama, g);
    return {
      gun: g,
      kurulum: h.kurulum ?? null,
      reklam_kurulum: h.reklam_kurulum ?? null,
      baslayan: b.n || 0,
      ders_cihaz: d.cihaz || 0,
      oturum: d.oturum || 0,
      sn: d.sn || 0,
      sn_olculen: d.sn_olculen || 0,
      ai_usd: d.usd || 0,
      ai_usd_ucretsiz: d.usd_ucretsiz || 0,
      kota: d.kota || 0,
      abone: o.yeni || 0,
      gelir_tl: o.tl || 0,
      harcama_tl: h.tl || 0,
    };
  });
  const aktifAbone = { şef: bul(aktif.map((r) => ({ ...r, g: r.plan })), "sef").n || 0, bassef: bul(aktif.map((r) => ({ ...r, g: r.plan })), "bassef").n || 0 };
  return { ayar: { abone_katki_tl: ayar.abone_katki_tl, usd_tl: ayar.usd_tl, davet_sn: ayar.davet_sn, adim_say: ayar.adim_say }, aktif_abone: aktifAbone, paket, davet: davetler, adimlar, gunler: satirlar, tiklama, son7: ozetle(satirlar.slice(-7), ayar), son14: ozetle(satirlar, ayar) };
}

function ozetle(satirlar, ayar) {
  const t = (k) => satirlar.reduce((s, r) => s + (r[k] || 0), 0);
  const kurulumVar = satirlar.some((r) => r.kurulum != null);
  const kur = kurulumVar ? t("kurulum") : null;
  const basl = t("baslayan"), abone = t("abone"), harc = t("harcama_tl"), usd = t("ai_usd"), snO = t("sn_olculen");
  const ucretsizTl = t("ai_usd_ucretsiz") * ayar.usd_tl;
  const katki = ayar.abone_katki_tl;
  const r = {
    kurulum: kur,
    baslayan: basl,
    abone,
    harcama_tl: harc,
    gelir_tl: t("gelir_tl"),
    dk: t("sn") / 60,
    ai_usd: usd,
    ai_usd_dk: snO ? usd / (snO / 60) : null,
    ucretsiz_ders_tl: ucretsizTl,
    baslama_orani: kur ? basl / kur : null,
    abone_orani: kur ? abone / kur : null,
    kurulum_basi_tl: kur && harc ? harc / kur : null,
    abone_basi_tl: abone ? (harc + ucretsizTl) / abone : null,
    katki_tl: katki,
  };
  r.basabas_kurulum_tl = r.abone_orani != null ? r.abone_orani * katki - ucretsizTl / kur : null;
  r.durum = !harc
    ? "Reklam harcaması yok"
    : !abone
      ? "Henüz abone yok"
      : r.abone_basi_tl < katki
        ? "Büyüt: bir abonenin maliyeti net katkısının altında"
        : r.abone_basi_tl < 2 * katki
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
    satir("Şefle pişirmeye başlayan yeni cihaz", (s) => `${sayiYaz(s.baslayan)} (${yuzdeYaz(s.baslama_orani)})`),
    satir("Yeni abone", (s) => `${sayiYaz(s.abone)} (${yuzdeYaz(s.abone_orani)})`),
    satir("Reklam harcaması", (s) => sayiYaz(s.harcama_tl) + " TL"),
    satir("Kurulum başına maliyet", (s) => sayiYaz(s.kurulum_basi_tl, 1) + " TL"),
    satir("Abone başına maliyet (reklam + ücretsiz pişirme)", (s) => sayiYaz(s.abone_basi_tl) + " TL"),
    satir("Abonenin net katkısı (ayar)", (s) => sayiYaz(s.katki_tl) + " TL"),
    satir("Başa baş kurulum maliyeti (bu abone oranıyla)", (s) => sayiYaz(s.basabas_kurulum_tl, 1) + " TL"),
    satir("Gelir (brüt)", (s) => sayiYaz(s.gelir_tl) + " TL"),
    satir("Canlı şef", (s) => sayiYaz(s.dk) + " dk"),
    satir("Yapay zekâ maliyeti", (s) => `${sayiYaz(s.ai_usd, 2)} $ (${sayiYaz(s.ai_usd_dk, 3)} $/dk)`),
    satir("Ücretsiz pişirmelerin maliyeti", (s) => sayiYaz(s.ucretsiz_ders_tl) + " TL"),
  ].join("");
  const gunSatir = mon.gunler
    .slice()
    .reverse()
    .map((r) => `<tr><td>${r.gun.slice(5)}</td><td>${sayiYaz(r.kurulum)}</td><td>${r.baslayan}</td><td>${r.ders_cihaz}</td><td>${sayiYaz(r.sn / 60)}</td><td>${sayiYaz(r.ai_usd, 2)}</td><td>${r.kota}</td><td>${r.abone}</td><td>${sayiYaz(r.gelir_tl)}</td><td>${sayiYaz(r.harcama_tl)}</td></tr>`)
    .join("");
  const secenek = Object.entries(KANAL_AD).map(([k, ad]) => `<option value="${k}">${kacis(ad)}</option>`).join("");
  const tik = (mon.tiklama || []).map((r) => `<tr><td>${kacis(r.kod)}</td><td>${r.ios}</td><td>${r.android}</td><td>${r.masaustu}</td><td>${r.toplam}</td></tr>`).join("");
  const adimSatir = Object.entries(mon.adimlar || {}).map(([a, s]) => `<tr><td>${kacis(ADIMLAR[a])}</td><td>${s.dis}</td><td>${s.biz}</td><td>${s.robot}</td></tr>`).join("");
  return `<h2 id="monitor">Gelir monitörü</h2>
<p>Kural: bir abonenin maliyeti net katkısının altındaysa bütçe %50 artar, iki katını geçerse o kanal durur. Mağaza kurulumu ve harcama aşağıdaki formdan girilir; dersler ve maliyet kendiliğinden gelir.</p>
<p>Şu an aktif abone: Şef ${mon.aktif_abone?.şef || 0}, Baş Şef ${mon.aktif_abone?.bassef || 0}. Ek dakika paketi: dönemde ${mon.paket?.donem || 0} satış, kullanılmayı bekleyen ${Math.round((mon.paket?.bekleyen_sn || 0) / 60)} dk.</p>
<p>Arkadaş daveti (son 14 gün${+mon.ayar?.davet_sn > 0 ? "" : ", şu an kapalı"}): ${mon.davet?.verildi || 0} ödüllendi, ${mon.davet?.bekliyor || 0} bekliyor; ${mon.davet?.eden || 0} kişi davet etti.</p>
<table><tr><th>Ölçü</th><th>Son 7 gün</th><th>Son 14 gün</th></tr>${ozet}</table>
<h3>Günlük</h3>
<table><tr><th>Gün</th><th>Kurulum</th><th>Yeni başlayan</th><th>Ders yapan</th><th>Dakika</th><th>AI $</th><th>Süresi biten</th><th>Yeni abone</th><th>Gelir TL</th><th>Harcama TL</th></tr>${gunSatir}</table>
<h3>Tanıtım bağlantıları (son 14 gün)</h3>
<p>Her içerik üreticisine, QR'a ya da reklama ayrı kod: <b>sofrato.vardan.systems/i/<i>kod</i></b> (küçük harf, rakam, tire). Telefon mağazaya kampanya koduyla gider (App Store'da ct, Play'de utm_source); kurulumlar mağaza panellerinde aynı kodla görünür. Önizleme botları sayılmaz.</p>
${tik ? `<table><tr><th>Kod</th><th>iPhone</th><th>Android</th><th>Bilgisayar</th><th>Toplam</th></tr>${tik}</table>` : "<p>Henüz tıklama yok.</p>"}
<h3 id="adimlar">Adımlar (son 7 gün)</h3>
<p>Sayaç ${+mon.ayar?.adim_say ? "açık" : "kapalı"}. Her adım kurulum başına bir kez, kimliksiz sayılır; günlük sınır sunucuda her istekte sayılır.</p>
${mon.adimlar ? `<table><tr><th>Adım</th><th>Dış</th><th>Biz</th><th>Robot</th></tr>${adimSatir}</table>` : "<p>Sayım tablosu yok (goc-adim.sql çalışmamış).</p>"}
<form method="post" action="/yonetim/ayar?kod=${encodeURIComponent(kod)}"><label>Adım sayacı (0 kapalı, 1 açık; önce gizlilik metni)<input name="adim_say" value="${kacis(mon.ayar?.adim_say)}"></label><button>Kaydet</button></form>
<h3>Harcama ya da kurulum gir</h3>
<form method="post" action="/yonetim/harcama?kod=${encodeURIComponent(kod)}">
<label>Gün<input name="gun" value="${gun()}"></label><label>Kanal<select name="kanal">${secenek}</select></label><label>Tutar (TL)<input name="tl" value="0"></label><label>Kurulum (panelin saydığı)<input name="kurulum"></label>
<button>Kaydet</button></form>
<p><a href="/yonetim/monitor.json?kod=${encodeURIComponent(kod)}">JSON</a></p>`;
}

function sayfa(baslik, govde) {
  return new Response(
    `<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${kacis(baslik)}</title>
<style>body{font:16px/1.5 system-ui,sans-serif;max-width:860px;margin:24px auto;padding:0 16px;background:#FBF6EE;color:#2B2521}h1{color:#B4532A}table{border-collapse:collapse;width:100%;font-size:13px}td,th{border-bottom:1px solid #e5d9c8;padding:4px 6px;text-align:left}label{display:block;margin:6px 0}input{margin-left:8px;padding:4px 6px}.dugme,button{display:inline-block;background:#B4532A;color:#fff;padding:10px 16px;border-radius:10px;text-decoration:none;border:0;font-size:16px}</style></head><body><h1>${kacis(baslik)}</h1>${govde}</body></html>`,
    { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } }
  );
}
