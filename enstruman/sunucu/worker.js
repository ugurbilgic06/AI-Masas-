// Enstrüman (kod adı; marka adı ayrıca kararlaştırılır) sunucusu: canlı yapay zekâ müzik hocası için aktarıcı.
// Telefon (mağaza uygulaması) -> bu Worker -> OpenRouter Realtime (Gemini Live).
// Notaları, perdeyi, akoru ve ritmi telefon dinler (cihazda); hoca yalnız telefonun metin raporunu, öğrencinin
// konuşmasını ve seyrek kamera karesini alır. Öğrenci çalarken mikrofon sesi modele gitmez.
// OpenRouter anahtarı yalnız burada durur; uygulamaya hiç gitmez.
import { DurableObject } from "cloudflare:workers";

const SURUM = "0.3.14";
const ALAN = "https://enstruman.vardan.systems";
const KAYNAK = "https://raw.githubusercontent.com/ugurbilgic06/AI-Masas-/refs/heads/claude/project-thread-ehulwo/enstruman";
const OR = "https://openrouter.ai/api";
// Marka her dilde çevrilir (Mirac 21 Ara 14.40 UTC kararı): Türkçe Müzik Hocam, İngilizce My Music Teacher.
const URUN = "Müzik Hocam";
const URUN_EN = "My Music Teacher";
// Diğer dillerdeki ad: araclar/ceviri-sozluk.json "brand" ile aynı (mağaza sayfası ve uygulama bu adı kullanır).
const URUN_DILLER = {
  es: "Mi Profe de Música", pt: "Meu Professor de Música", de: "Mein Musiklehrer", fr: "Mon Prof de Musique",
  it: "Il Mio Maestro di Musica", ja: "わたしの音楽先生", ko: "나의 음악 선생님", id: "Guru Musikku",
};
const urunAdi = (dil) => (dil === "tr" ? URUN : URUN_DILLER[dil] || URUN_EN);

// Yönetim sayfasından değiştirilebilen ayarlar.
const VARSAYILAN = {
  model: "google/gemini-live-1",
  kare_ms: 5000, // canlı derste kaç ms'de bir kare gider (duruş ve el için seyrek yeter)
  kare_esik: 3, // görüntü durgunsa kare atlanır (32×18 gri resimde ortalama fark eşiği, 0-255); 0 her kare gider
  kare_max_ms: 12000, // görüntü durgunken bile en geç bu kadar ms'de bir kare gider
  ucretsiz_sn: 600, // cihaz başına ücretsiz canlı hoca süresi (bir kez)
  ucretsiz_donem: "toplam", // "toplam" (bir kez), "ay" ya da "gun"
  gunluk_tavan_sn: 18000, // bütün ücretsiz denemeler için günlük canlı süre tavanı (300 dk)
  odemeli_tavan_sn: 180000, // abone ve ek dakika alanlar için güvenlik tavanı: günün toplam canlı süresi (3000 dk)
  ip_gunluk_sn: 2400, // aynı ağdan günlük ücretsiz süre tavanı
  // Mağaza incelemesi: bu ana kadar (ISO tarih; boş ya da geçmişse kapalı) ücretsiz süre ve ağ tavanı yükselir ki incelemeci
  // canlı hocayı kod ya da ödeme olmadan rahatça denesin (Play "App access"). Süresi dolunca kendiliğinden eski hâline döner;
  // uygulama bir mağazada yayına girince (yayin_ios, yayin_android) oradan gelenler için o anda biter.
  inceleme_bitis: "",
  inceleme_sn: 3600, // inceleme sürerken cihaz başına ücretsiz süre
  inceleme_ip_sn: 14400, // inceleme sürerken aynı ağdan günlük ücretsiz süre (günlük toplam tavan yine geçerli)
  oturum_max_sn: 1800, // tek oturum en çok; uygulama sessizce yeniden bağlanır
  yenile_sn: 300, // model bağlantısı bu kadar saniyede bir, sessiz bir anda kısa özetle arka planda yenilenir; 0 kapalı
  kopuk_sn: 30, // telefon bağlantıyı yoklarken (ping) bu kadar saniye susarsa ders kapanır, süresi işlemez; 0 kapalı
  ses_tut_ms: 4000, // arka plan sesliyken hocadan söz beklenince mikrofon en çok bu kadar bekletilir (mikrofonKapisi); 0 kapalı
  ses_tepe_kat: 1.5, // öğrencinin sözü, arka planın son 20 saniyedeki en yüksek yerinin en az bu kadar katı; bitince modele sessizlik gider; 0 kapalı
  yazili_duzelt: 1, // hoca aracı çağırmak yerine komutu sesli okursa bir sonraki uygulama mesajı onu uyarır; 0 kapalı
  yazili_yenile: 2, // aynı bağlantıda bu kadarıncı sesli komuttan sonra bağlantı, gösterim sürerken temiz özetle yenilenir; 0 kapalı
  ses: "", // boşsa modelin varsayılan sesi
  usd_tl: 51.3,
  satis_acik: 0, // 1: uygulama abonelik ekranını gösterir (satış Mirac'ın onayıyla açılır)
  satis_android: 0, // 1: Android'de de gösterir; Google Play ürünleri etkinleşene kadar 0 (yoksa ekran "yüklenemedi" yazar)
  // Abonelik ayı başına canlı hoca dakikası, mağaza bölgesine göre (Mirac 21 Ara 17.11 UTC fiyat kararı):
  // Türkiye (TL) mağazası 349,99 / 499,99 TL, yıllık 2.999,99 TL; dışarısı 12,99 / 19,99 $, yıllık 99,99 $.
  hoca_dk: 45, // Hoca, Türkiye
  usta_dk: 65, // Usta, Türkiye
  hoca_dk_dis: 60, // Hoca, Türkiye dışı
  usta_dk_dis: 150, // Usta, Türkiye dışı
  paket_urun: "enstruman_ek_10=600,enstruman_ek_30=1800", // ek dakika paketi (tüketilebilir ürün) = saniye
  paket_gun: 0, // ek paketin geçerlilik günü; 0 süresiz (Apple 3.1.1)
  urun_plan: "enstruman_hoca_aylik=hoca,enstruman_usta_aylik=usta,enstruman_hoca_yillik=hoca",
  rc_ios: "", // RevenueCat iOS genel SDK anahtarı (gizli değil)
  rc_android: "", // RevenueCat Android genel SDK anahtarı (gizli değil)
  anahtar_limit_usd: 20, // OpenRouter bağlanırken anahtara yazılan harcama sınırı (Mirac 21 Ara 12.23 UTC: en çok 20 USD test)
  butce_pay_usd: 5, // anahtarda bu kadardan az kalınca ücretsiz denemeler durur, kalan parası ödenmiş dakikalara ayrılır
  rapor_max: 1600, // telefon raporunun en uzun hâli (karakter)
  yayin_ios: 0, // 1: App Store'da yayında; tanıtım sayfasında düğmesi görünür (uygulama yayına girince elle)
  yayin_android: 0, // 1: Google Play'de yayında; Android satışı açıkken sunucu Play sayfasını izler ve kendisi yazar (playYayini)
  yasal_acik: 0, // 1: /gizlilik, /privacy, /kosullar, /terms yayında (yayın Mirac'ın onayıyla, MK-019)
  adim_say: 0, // 1: ek adımlar (EK_ADIM ve tavan) kimliksiz sayılır; gizlilik metni bu adımları anmadan açılmaz
  panel_ip: "178.105.28.169", // /api/panel-ozet'i okuyabilen Vardan paneli adres(ler)i, virgülle
};

// Model bağlantısı kurulamayınca telefona giden ileti. Uygulamanın çevirilerinde yok, bu yüzden öğrencinin dilinde yollanır.
const YOGUN = {
  tr: "Canlı hoca şu an çok yoğun. Biraz sonra tekrar dene.",
  en: "The live teacher is very busy right now. Try again a little later.",
  de: "Der Live-Lehrer ist gerade sehr ausgelastet. Versuche es gleich noch einmal.",
  fr: "Le prof en direct est très sollicité en ce moment. Réessaie un peu plus tard.",
  es: "El profe en vivo está muy ocupado ahora mismo. Inténtalo un poco más tarde.",
  it: "Il maestro dal vivo è molto occupato in questo momento. Riprova più tardi.",
  pt: "O professor ao vivo está muito ocupado agora. Tente novamente mais tarde.",
  id: "Guru AI sedang sangat sibuk saat ini. Coba lagi nanti.",
  ja: "AI先生はただいま大変混み合っています。しばらくしてからもう一度お試しください。",
  ko: "지금은 AI 선생님이 매우 바빠요. 잠시 후 다시 시도해 주세요.",
};
// OpenRouter bağlantıyı geri çevirdi; birkaç saniye sonra yeniden denemek işe yarar mı? 429: hesapta aynı anda en çok 30 canlı
// ders ve anahtar başına dakikada 20 bağlantı var. 402'nin yalnız "in_flight" olanı (henüz düşmemiş harcama) kendiliğinden geçer.
const geciciRed = (r) => !r.durum || r.durum === 429 || r.durum >= 500 || (r.durum === 402 && /in_flight/i.test(r.govde || ""));

const TURLER = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".txt": "text/plain; charset=utf-8",
  ".woff2": "font/woff2",
};
// Site yalnız tanıtım ve destek sayfasından oluşur; yasal metinler yayın onayı gelince açılır (MK-019).
const ACIK_DOSYA = new Set(["/simge.svg", "/site.css"]);
const ACIK_KLASOR = ["/site/"];
const acikMi = (yol) => ACIK_DOSYA.has(yol) || ACIK_KLASOR.some((k) => yol.startsWith(k));
const SAKLAMA = { ".html": "no-cache", ".woff2": "public, max-age=2592000, immutable", ".jpg": "public, max-age=86400", ".png": "public, max-age=86400", ".svg": "public, max-age=86400", ".css": "public, max-age=3600", ".json": "public, max-age=300" };
const yerelMi = (url) => url.hostname === "127.0.0.1" || url.hostname === "localhost";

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
const uyu = (ms) => new Promise((c) => setTimeout(c, ms));
const cihazMi = (x) => typeof x === "string" && /^[a-zA-Z0-9-]{16,64}$/.test(x);
const sayiMi = (x) => (typeof x === "number" && Number.isFinite(x) ? x : null);
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));

async function kaydet(env, tur, veri) {
  try {
    await env.DB.prepare("INSERT INTO kayit (zaman, tur, veri) VALUES (?, ?, ?)").bind(Date.now(), tur, JSON.stringify(veri).slice(0, 20000)).run();
  } catch (e) {
    console.log("kayit hatasi", String(e));
  }
}

let maliyetOrnekKaydedildi = false;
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
function topla(hedef, k) {
  const ekle = (yol, v) => {
    if (typeof v === "number") hedef[yol] = (hedef[yol] || 0) + v;
    else if (v && typeof v === "object") for (const [a, b] of Object.entries(v)) ekle(yol ? yol + "." + a : a, b);
  };
  ekle("", k);
}
/** Telefondan gelen çok satırlı metin (konuşma izi, hafıza, rapor): denetim karakterleri ve fazla boşluk ayıklanır. */
function temizMetin(x, n) {
  return String(x || "")
    .replace(/\r/g, "")
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, " ")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{2,}/g, "\n")
    .trim()
    .slice(0, n);
}

// ---------- hocanın sözü: sahne notu ve yazıyla yazılmış araç çağrısı ----------
// Gemini bazen aracı işlev çağrısı yerine yazıyla "çağırıyor" ve yazdığını sesli okuyor: vurus_goster(vurus=D),
// {dinle(baslik="Dum-Tek", desen="DTDT", bolum=2)}, ornek_cal{desen: "dum",tekrar: 2}, <tool_call>vurus_goster{vurus:"D"}</tool_call>,
// "*(Sessizce aracı çağırır)*" ya da yalnız parametresi: {vurus:D}, (vurus="D"), {metin:Düm vuruşu}.
// Bunlar öğrencinin ekranına ve konuşma geçmişine (yenilemede modelin kendini taklit etmesine) gitmesin.
const ARAC_ADI = /\b(ornek_cal|birlikte_cal|vurus_goster|adimi_tamamla|ekrana_yaz|yakin_cekim_iste|metronom|hatirla)\b/;
const ARAC_ADLARI = ["ornek_cal", "birlikte_cal", "dinle", "vurus_goster", "adimi_tamamla", "ekrana_yaz", "yakin_cekim_iste", "metronom", "hatirla"];
const ARAC_ALANLARI = ["vurus", "desen", "notalar", "baslik", "metin", "bolum", "olcu", "sureler", "tekrar", "tempo", "acik", "neden", "not"];
const CALMA_ARACI = new Set(["ornek_cal", "birlikte_cal", "dinle", "vurus_goster"]);
const ALAN_ADI = ARAC_ALANLARI.join("|");
/** Kapanmamış etiket, kod, parantez ya da yıldız: devamı gelmeden ekrana gitmez. */
const ACIK_YAPI = new RegExp(`<[A-Za-z_/][^<>]*$|<$|\`\`\`[\\s\\S]*$|\`+[^\`]*$|\\*?(?:\\b\\w+)?\\((?:[^()\\n]*|\\s*"?(?:${ALAN_ADI})"?\\s*[:=][\\s\\S]*)$|\\*$`, "i");
/** Sözde geçemeyecek komut izi: buradan sonrasının sesi öğrenciye gitmez. "{pause}" gibi işaretler komut değildir. */
const KOMUT_IZI = new RegExp(
  `[a-z]_[a-z]|\`\`\`|<\\/?(?:function|tool|invoke|param|call)|\\{\\s*["']?(?:${ARAC_ADLARI.join("|")}|${ALAN_ADI}|name|tool|function|action)\\b|\\b(?:dinle|metronom|hatirla)[({]|\\(\\s*["']?(?:${ALAN_ADI})["']?\\s*=|[{<]\\s*$`,
  "i"
);
const SAHNE = /çağır|araç|arac[ıi]|\btool|function|invoke|sessizce|silently|\bcalls?\b|\bcalling\b/i;
/** Ad ve alanlar Türkçe harfle de yazılabiliyor: "vuruş_göster", "başlık". */
const sadeAd = (x) => String(x || "").toLowerCase().replace(/[ışğüöçâ]/g, (h) => "isguoca"["ışğüöçâ".indexOf(h)]);
/** t[i]'deki ayracın kapandığı yer; kapanmadıysa -1. Tırnak içindekiler sayılmaz (Maksum'un kesme işareti tırnak değildir). */
function ayracSonu(t, i) {
  const yigin = [];
  let tirnak = "";
  for (; i < t.length; i++) {
    const c = t[i];
    if (tirnak) {
      if (c === tirnak && t[i - 1] !== "\\" && /^\s*([,)}\]:=]|$)/.test(t.slice(i + 1, i + 12))) tirnak = "";
    } else if ((c === '"' || c === "'") && /[=:,([{]\s*$/.test(t.slice(Math.max(0, i - 6), i))) tirnak = c;
    else if (c === "(" || c === "{" || c === "[") yigin.push(c === "(" ? ")" : c === "{" ? "}" : "]");
    else if (c === yigin.at(-1)) {
      yigin.pop();
      if (!yigin.length) return i;
    }
  }
  return -1;
}
/** "vurus: D, tekrar=2", JSON: { ad (JSON'da yazıyorsa), arg }. */
function komutAlanlari(ic) {
  let ad = "";
  const arg = {};
  for (const m of ic.matchAll(/["']?([\p{L}_]+)["']?\s*[:=]\s*(?:"(.*?)"(?=\s*(?:[,)}\]]|$))|'(.*?)'(?=\s*(?:[,)}\]]|$))|\[([^\]]*)\]|([^,{}\n]*))/gu)) {
    const alan = sadeAd(m[1]), ham = (m[5] ?? "").trim();
    const deger = m[2] ?? m[3] ?? (m[4] != null ? m[4].replace(/["',\s]+/g, " ").trim() : /^(true|false)$/i.test(ham) ? /^t/i.test(ham) : ham !== "" && Number.isFinite(+ham) ? +ham : ham);
    if (ARAC_ALANLARI.includes(alan)) arg[alan] ??= deger;
    else if (/^(name|tool|tool_name|function|function_name|action)$/.test(alan) && ARAC_ADLARI.includes(sadeAd(deger))) ad = sadeAd(deger);
  }
  return { ad, arg };
}
/** Hangi çalma aracı olduğu yazılmamış: hemen önceki sözden çıkar. */
function sozdenArac(once) {
  once = once.slice(-200).toLocaleLowerCase("tr");
  if (/birlikte|together/.test(once)) return "birlikte_cal";
  if (/tek başına|sıra sende|şimdi sen|your turn|on your own|by yourself/.test(once)) return "dinle";
  return /önce ben|ben çal|izle|takip et|dinleyelim|watch|let me play|i'll play|listen first/.test(once) ? "ornek_cal" : "";
}
/** Zorunlu alanı eksik ya da yanlış komut çalıştırılmaz: "". */
function gecerliAd(ad, arg) {
  if (ad === "vurus_goster") {
    arg.vurus = sadeAd(arg.vurus).slice(0, 1).toUpperCase();
    return /^[DTKSH]$/.test(arg.vurus) ? ad : "";
  }
  return (ad === "ekrana_yaz" && !arg.metin) || (ad === "hatirla" && !arg.not) || (ad === "metronom" && !("acik" in arg)) ? "" : ad;
}
/** Sözün içinde işlev çağrısı gibi yazılmış komutlar: { bas, son, ad ("" tanınmadı), arg, acik (kapanmadı) }. */
function yaziliCagrilar(t) {
  const liste = [];
  for (let i = 0; i < t.length; i++) {
    if (t[i] !== "(" && t[i] !== "{") continue;
    const once = t.slice(0, i).match(/[\p{Script=Latin}_][\p{Script=Latin}\d_.:]*$/u) || t.slice(0, i).match(new RegExp(`\\b(?:${ARAC_ADLARI.join("|")})[ \\t]+$`));
    const tamAd = once ? once[0].trim() : "", yazilan = sadeAd(tamAd.split(/[.:]/).pop());
    const kapanis = ayracSonu(t, i), ic = t.slice(i + 1, kapanis < 0 ? undefined : kapanis);
    const alan = ic.match(/^\s*["']?([\p{L}]+)["']?\s*([:=])/u), alanAdi = alan ? sadeAd(alan[1]) : "";
    const alanli = ARAC_ALANLARI.includes(alanAdi), bilinen = ARAC_ADLARI.includes(yazilan);
    // Olağan parantez ("dinle (dikkatle)", "(tempo: 60)") komut değildir; süslü ayraç sözde hiç geçmez.
    const komut = t[i] === "{" || yazilan.includes("_") || (bilinen && (!ic.trim() || alanli)) || /[a-z]_[a-z]+\s*[({]/i.test(ic)
      || (alanli && (alan[2] === "=" || ["vurus", "desen", "notalar", "baslik", "metin"].includes(alanAdi)));
    if (!komut) continue;
    let bas = i - (once && (bilinen || yazilan.includes("_") || alanli || t[i] === "(") ? once[0].length : 0), son = kapanis < 0 ? t.length : kapanis + 1;
    while (bas > 0 && /[*`[]/.test(t[bas - 1])) bas--;
    while (son < t.length && /[*`\]]/.test(t[son])) son++;
    const icteki = yaziliCagrilar(ic).filter((c) => c.ad);
    if (icteki.length) liste.push(...icteki.map((c, n) => ({ ...c, bas: n ? son : bas, son, acik: kapanis < 0 })));
    else {
      const { ad: yazdigi, arg } = komutAlanlari(ic);
      let ad = bilinen ? yazilan : yazdigi;
      if (!ad) ad = "vurus" in arg ? "vurus_goster" : "desen" in arg || "notalar" in arg ? sozdenArac(t.slice(0, bas)) || "ornek_cal" : "metin" in arg ? "ekrana_yaz" : "neden" in arg ? "yakin_cekim_iste" : "not" in arg ? "hatirla" : "acik" in arg ? "metronom" : "";
      liste.push({ bas, son, ad: gecerliAd(ad, arg), arg, acik: kapanis < 0 });
    }
    i = son - 1;
  }
  return liste;
}
/** Etiketle yazılmış komutlar: <tool_call name="ornek_cal"><args><desen>DTDT</desen></args></tool_call>,
 *  <invoke name="vurus_goster"><parameter name="vurus">D</parameter></invoke>, <vurus_goster vurus="D"/>. */
function etiketliCagrilar(t) {
  const bas = t.search(/<[A-Za-z_]/);
  if (bas < 0) return [];
  const liste = [];
  for (const p of t.slice(bas).split(/(?<=<\/(?:tool_call|function_call|invoke|function_calls)\s*>|\/>)/i)) {
    const m = p.match(new RegExp(`<(${ARAC_ADLARI.join("|")})\\b|\\bname\\s*=\\s*["']?(${ARAC_ADLARI.join("|")})\\b|>\\s*(${ARAC_ADLARI.join("|")})\\s*<`, "i"));
    if (!m) continue;
    const { arg } = komutAlanlari((p.match(/\{([\s\S]*)\}/) || ["", ""])[1]); // <parameters>{"tempo": 70}</parameters>
    for (const a of p.matchAll(/\bname\s*=\s*["']?([\p{L}_]+)["']?[^<>]*>([^<]*)<|<([\p{L}_]+)>([^<]*)<\/|([\p{L}_]+)\s*=\s*"([^"<>]*)"/gu)) {
      const alan = sadeAd(a[1] ?? a[3] ?? a[5]), deger = (a[2] ?? a[4] ?? a[6]).trim();
      if (ARAC_ALANLARI.includes(alan) && deger) arg[alan] ??= Number.isFinite(+deger) ? +deger : /^(true|false)$/i.test(deger) ? /^t/i.test(deger) : deger;
    }
    liste.push({ ad: gecerliAd((m[1] || m[2] || m[3]).toLowerCase(), arg), arg, acik: !/(?:<\/(?:tool_call|function_call|invoke|function_calls)\s*>|\/>)$/i.test(p) });
  }
  return liste;
}
/** Komutu sesli okuyan hocaya giden uyarı: gösterimin sonucuna eklenir; hiçbir şey çalıştırılamadıysa kendi başına gider. */
const KOMUT_UYARI = " Not: bu aracı işlev çağrısıyla çağırmadın, adını ve parametrelerini sesli okudun; öğrenci anlamsız sözler duydu. Araç adını, parametreyi ve ayracı bir daha söyleme; bundan sonraki her aracı yalnız gerçek işlev çağrısıyla çağır. Bu nottan öğrenciye söz etme.";
const KOMUT_YENIDEN = "[Uygulama] Az önce bir aracı işlev çağrısıyla çağırmak yerine sesli okudun; hiçbir şey çalışmadı, öğrenci anlamsız sözler duydu. Bundan öğrenciye söz etme. O aracı şimdi yalnız gerçek işlev çağrısıyla çağır.";
const KOMUT_ETIKETI = `(invoke_call|tool_call|function_call|invoke|tool_code|function_calls|${ARAC_ADLARI.join("|")})\\b`;
const KAPALI_ETIKET = new RegExp(`<${KOMUT_ETIKETI}(?:[^<>]*/>|[^>]*>[\\s\\S]*?</\\1\\s*>)`, "gi"), ACIK_ETIKET = new RegExp(`<${KOMUT_ETIKETI}[\\s\\S]*$`, "i");
/** Hocanın konuşma metnini ekran ve geçmiş için temizler. Akışta (son=false) kapanmamış yapı tutulur; yanıt bitince atılır. */
function konusmaTemizle(t, son = false) {
  let x = String(t || "")
    .replace(KAPALI_ETIKET, " ")
    .replace(ACIK_ETIKET, "") // kapanışı gelene kadar etiketin içi de bekler
    .replace(/```[\s\S]*?```/g, " ");
  const komutlar = yaziliCagrilar(x);
  if (komutlar.length) {
    let y = "", yer = 0;
    for (const k of komutlar) {
      if (k.bas > yer) y += x.slice(yer, k.bas);
      y += " ";
      yer = Math.max(yer, k.son);
    }
    x = y + x.slice(yer);
  }
  x = x
    .replace(/\b\w*\(\s*\)/g, " ")
    .replace(/\*?\(([^()\n]{0,160})\)\*?/g, (m, ic) => (SAHNE.test(ic) || ARAC_ADI.test(ic) ? " " : m))
    .replace(/<\/?[A-Za-z_][^<>\n]{0,200}>/g, " ")
    .replace(/\b(ornek_cal|birlikte_cal|vurus_goster|adimi_tamamla|ekrana_yaz|yakin_cekim_iste)\b/g, " ");
  // Söz akarken sondaki kelime araç adının başı olabilir ("dinle", ardından "("): devamı gelene kadar bekler.
  if (!son) x = x.replace(/[\p{Script=Latin}_][\p{Script=Latin}\d_.:]*$/u, "").replace(/\b(?:dinle|metronom|hatirla)\s+$/, "");
  const acik = x.search(ACIK_YAPI);
  if (acik >= 0) {
    const kuyruk = x.slice(acik);
    // Yanıt bitti: kapanmamış parantez sahne notu değilse metne döner; etiket, kod ve tek yıldız atılır.
    x = x.slice(0, acik) + (son && /^\*?\w*\(/.test(kuyruk) && !SAHNE.test(kuyruk) && !ARAC_ADI.test(kuyruk) ? kuyruk.replace(/^\*/, "") : "");
  }
  // Sondaki boşluk gitmez: ardından silinen bir komut gelirse gönderilmiş metnin devamı tutmaz, altyazı orada kalırdı.
  return x.replace(/[ \t]{2,}/g, " ").replace(/ *\n */g, "\n").replace(/\n{3,}/g, "\n\n").trimEnd();
}
/** Model aracı işlev çağrısı yerine yazıyla "çağırdıysa" hangi araçlar olduğunu bulur (yoksa boş dizi). */
function yaziliAraclar(t) {
  t = String(t || "");
  let c = yaziliCagrilar(t).filter((x) => x.ad);
  if (!c.length) c = etiketliCagrilar(t).filter((x) => x.ad);
  // Vuruş gösterilecekse adı rehberde zaten yazar, ekrana yazı gerekmez.
  if (c.some((x) => x.ad === "vurus_goster")) c = c.filter((x) => x.ad !== "ekrana_yaz");
  const gorulen = new Set();
  c = c.filter((x) => !gorulen.has(x.ad + JSON.stringify(x.arg)) && gorulen.add(x.ad + JSON.stringify(x.arg)));
  if (c.length) return c.slice(0, 3).map(({ ad, arg }) => ({ ad, arg }));
  const calma = yaziliCalma(t);
  return calma ? [calma] : [];
}
/** Yazıyla "çağrılmış" çalma aracı (örnek, birlikte, dinle) ya da null. */
function yaziliCalma(t) {
  if (!t) return null;
  let ad = null;
  const m = t.match(/\b(ornek_cal|birlikte_cal)\b/) || t.match(/<[^<>]*>\s*(dinle)\s*<|"(dinle)"|tool_name\W{0,4}(dinle)\b|\b(dinle)\(\s*\)/i);
  if (m) ad = m[1] || m[2] || m[3] || m[4];
  if (!ad) {
    // Sahne notu ("aracı çağırır"): hangi araç olduğu hemen önceki sözden çıkar.
    const notlar = t.match(/\(([^()\n]{0,160})\)/g) || [];
    const n = notlar.find((p) => SAHNE.test(p));
    if (!n) return null;
    ad = sozdenArac(t.slice(0, t.indexOf(n)));
    if (!ad) return null;
  }
  let arg = {};
  const j = t.match(/\{[^{}]*\}/);
  if (j) {
    try {
      const a = JSON.parse(j[0]);
      if (a && typeof a === "object" && !Array.isArray(a)) arg = a;
    } catch {}
  }
  return { ad: ad.toLowerCase(), arg };
}

// ---------- içerik: enstrümanlar ve dersler (daldaki web/ klasöründen) ----------
let icerikOnbellek = null;
async function icerik() {
  if (icerikOnbellek && Date.now() - icerikOnbellek.t < 120e3) return icerikOnbellek.v;
  const al = async (ad) => {
    const r = await fetch(`${KAYNAK}/web/${ad}`, { cf: { cacheTtl: 60, cacheEverything: true } });
    if (!r.ok) throw new Error(`${ad} alınamadı ${r.status}`);
    return r.json();
  };
  try {
    const [e, d] = await Promise.all([al("enstrumanlar.json"), al("dersler.json")]);
    const v = { enstrumanlar: e, dersler: d, enst: new Map((e.enstrumanlar || []).map((x) => [x.id, x])), ders: new Map((d.dersler || []).map((x) => [x.id, x])) };
    icerikOnbellek = { t: Date.now(), v };
    return v;
  } catch (err) {
    if (icerikOnbellek) return icerikOnbellek.v;
    throw err;
  }
}

// 1.1.0 kataloğundan bağımsız. Yalnız tamamlanmış açık verileri tut, bütün
// dersleri Worker belleğine alma. Listeyi araclar/ders-listesi.mjs üretir.
const calgiKimligi = (id) => typeof id === "string" && id.length <= 40 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id);
let ekOnbellek = null;
const dersOnbellek = new Map();

async function uretimAl(ad) {
  const r = await fetch(`${KAYNAK}/uretim/${ad}`, { cf: { cacheTtl: 60, cacheEverything: true }, signal: AbortSignal.timeout(8000) });
  if (r.status === 404 && ad === "enstrumanlar-ek.json" && !ekOnbellek) return { surum: null, enstrumanlar: [] };
  if (!r.ok) throw Error(ad);
  return r.json();
}

async function ekKatalog() {
  if (ekOnbellek && Date.now() - ekOnbellek.t < 120e3) return ekOnbellek.veri;
  try {
    const [ek, dersler] = await Promise.all([uretimAl("enstrumanlar-ek.json"), uretimAl("ders-listesi.json")]);
    if (!Array.isArray(ek.enstrumanlar) || !ek.enstrumanlar.every((e) => calgiKimligi(e?.id) && e.ad && e.en) ||
        !dersler || Array.isArray(dersler) || typeof dersler !== "object" ||
        !Object.entries(dersler).every(([id, v]) => calgiKimligi(id) && /^[a-f0-9]{16}$/.test(v))) throw Error("Ek katalog");
    const veri = { surum: ek.surum, enstrumanlar: ek.enstrumanlar, dersler };
    ekOnbellek = { t: Date.now(), veri };
    return veri;
  } catch (e) {
    if (ekOnbellek) return ekOnbellek.veri;
    throw e;
  }
}

async function ekDersler(ek, id) {
  if (!calgiKimligi(id) || !Object.hasOwn(ek.dersler, id)) return null;
  const surum = ek.dersler[id];
  const eski = dersOnbellek.get(id);
  if (eski?.surum === surum) return eski;
  const r = await fetch(`${KAYNAK}/uretim/dersler/${id}.json?v=${surum}`, { cf: { cacheTtl: 300, cacheEverything: true }, signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw Error("Ders alınamadı");
  const metin = await r.text();
  if (await hex16(metin) !== surum) throw Error("Ders sürümü uyuşmuyor");
  const { dersler } = JSON.parse(metin);
  if (!Array.isArray(dersler) || !dersler.length || !dersler.every((d, i) =>
    d.enstruman === id && d.id === id + "-" + (i + 1) && d.adimlar?.length)) throw Error("Ders içeriği");
  const veri = { surum, dersler };
  if (dersOnbellek.size >= 24) dersOnbellek.delete(dersOnbellek.keys().next().value);
  dersOnbellek.set(id, veri);
  return veri;
}

async function ekIcerikVer(id) {
  if (id != null && !calgiKimligi(id)) return json({ ok: false }, 400);
  try {
    const ek = await ekKatalog();
    const veri = id == null ? ek : await ekDersler(ek, id);
    if (!veri) return json({ ok: false }, 404);
    const yanit = json(veri);
    yanit.headers.set("Cache-Control", "public, max-age=60");
    return yanit;
  } catch {
    return json({ ok: false, hata: "Ek içerik alınamadı" }, 503);
  }
}

// ---------- çeviri hattı (yönetim işi) ----------
// Arayüz, katalog, dersler ve mağaza metinleri yeni dillere sunucunun OpenRouter anahtarıyla çevrilir (Mirac 21 Ara
// 17.07 UTC kararı: 8 dil, en çok 15 USD). Kaynaklar daldan okunur (sözlük: araclar/ceviri-sozluk.json), sonuç D1
// 'ceviri' tablosunda durur. /api/ceviri/<dil> herkese açık verir (açık içeriğin çevirisi, gizli değil); GitHub iş akışı
// enstruman-ceviri.yml bunu denetleyip depoya yazar. İş: kayit'a {is:"ceviri", dil, parca[, model, caba]}.
const CEVIRI_TAVAN_USD = 15;
const CEVIRI_PARCALAR = ["arayuz", "katalog", "ders-1", "ders-2", "ders-3", "magaza"];
const DERS_GRUPLARI = { "ders-1": ["gitar", "bas-gitar"], "ders-2": ["piyano", "keman"], "ders-3": ["ukulele", "baglama"] };
const TERIM_ACIKLAMA = {
  brand: "the app name", home_screen_name: "short app name under the icon", plan_teacher: 'subscription plan "Teacher" (Turkish "Hoca")',
  plan_master: 'subscription plan "Master" (Turkish "Usta")', plan_teacher_yearly: 'plan "Teacher, yearly" (Turkish "Hoca, yıllık")',
  live_teacher: 'the live AI teacher (Turkish "canlı hoca")', play_with_teacher: 'button "Play with the live teacher" (Turkish "Canlı hocayla çal")',
  lesson: 'lesson (Turkish "ders")', exercise: 'one step of a lesson (Turkish "alıştırma")', level_apprentice: 'course level "Apprentice" (Turkish "Çırak")',
  level_journeyman: 'course level "Journeyman" (Turkish "Kalfa")', tier_full: 'catalog tier "Full course" (Turkish "Tam kurs")',
  tier_starter: 'catalog tier "Starter course" (Turkish "Başlangıç kursu")', tier_meet: 'catalog tier "Meet it with the teacher" (Turkish "Hocayla tanış")',
  tab_practice: 'tab "Practice" (Turkish "Çalış")', tab_explore: 'tab "Explore" (Turkish "Keşfet")', tab_tools: 'tab "Tools" (Turkish "Araçlar")',
  tab_settings: 'tab "Settings" (Turkish "Ayarlar")', tuner: 'the tuner tool (Turkish "akort aracı")', tuning: 'tuning (Turkish "akort")',
  metronome: "metronome", find_the_note: 'exercise type "Find the note" (Turkish "Notayı bul")', phone_listens: 'your phone listens (Turkish "telefon dinlesin")',
  phone_report: 'the measurement summary the phone sends to the teacher (Turkish "telefon raporu")', extra_minutes: 'one-time extra minute packs (Turkish "ek dakika")',
  report_teacher: 'button "Report the teacher" (Turkish "Hocayı bildir")', fret: 'fret (Turkish "perde")', string: 'string (Turkish "tel")',
  chord: 'chord (Turkish "akor")', strum: "strum", pick: 'pick (Turkish "pena", "tezene")', bow: 'violin bow (Turkish "yay")', minutes_short: 'abbreviation for minutes (Turkish "dk")',
};

async function ceviriKaynak(yol) {
  const r = await fetch(`${KAYNAK}/${yol}`, { cf: { cacheTtl: 30, cacheEverything: true } });
  if (!r.ok) throw new Error(`${yol} alınamadı ${r.status}`);
  return r.json();
}

function ceviriSistemi(dil, sozluk) {
  const d = sozluk.diller[dil];
  const terimler = Object.entries(d.terimler || {}).map(([k, v]) => `- ${TERIM_ACIKLAMA[k] || k}: ${v}`).join("\n");
  return [
    `You are a professional localizer for a mobile app that teaches adults to play instruments. Translate into ${d.ad}.`,
    `The app is called "${d.terimler.brand}" in this language (English "My Music Teacher", Turkish original "Müzik Hocam"). The phone's microphone measures notes, chords and rhythm on the device; a live AI teacher talks with the student by voice, looks through the front camera and uses the phone's measurements.`,
    `Glossary, use exactly these terms:\n${terimler}`,
    `Note names: ${d.notas}.`,
    sozluk.ortak,
    "Style: natural and warm, the way a native app in this language speaks; concise; no word-for-word calques; never add or drop facts. Reply with one JSON object only.",
  ].join("\n\n");
}

async function ceviriIstemi(parca, dil, sozluk, var_ = null) {
  const d = sozluk.diller[dil];
  if (parca === "arayuz") {
    const [kaynak, en] = await Promise.all([ceviriKaynak("uygulama/src/diller/kaynak.json"), ceviriKaynak("uygulama/src/diller/en.json")]);
    // Eksik turu: yalnız daha önce çevrilmemiş metinler gider (eski çeviriler değişmez, maliyet düşer).
    const ogeler = (kaynak.metinler || []).filter((x) => !var_ || !(x.k in var_)).map((x) => ({ k: x.k, en: en[x.k] ?? null, n: x.n || "" }));
    let kategoriler = ["other"];
    try {
      kategoriler = new Intl.PluralRules(dil).resolvedOptions().pluralCategories.filter((c) => c === "one" || c === "other");
    } catch {}
    return {
      sayi: ogeler.length,
      metin: `Translate the user-interface strings below. Input: a JSON array; each item has "k" (the Turkish source string, which is also the key), "en" (the English translation, a reliable reference for meaning) and "n" (notes: what each placeholder holds and which screen uses it).
Return a JSON object whose keys are exactly the "k" values (copy every key character for character; never translate or change a key) and whose values are the translations.
Rules:
- Keep every placeholder ({0}, {1}...) as in the source; you may move it to fit the grammar.
- Keep <b> and </b> around the matching words.
- When "en" is an object with plural forms, return an object with exactly these keys: ${JSON.stringify(kategoriler)}, each containing {0}.
- Short labels (buttons, tabs, chips) stay short. Keep Hz, BPM, ms. "dk" means minutes: write ${d.terimler.minutes_short || "min"}.
- "Hoca" and "Usta" alone are subscription plan names; "Çırak" is the course level: use the glossary.
- Keep the punctuation style; do not add exclamation marks.
Items:
${JSON.stringify(ogeler)}`,
    };
  }
  const ic = await icerik();
  if (parca === "katalog") {
    const e = ic.enstrumanlar;
    if (dil === "en") {
      const ogeler = (e.enstrumanlar || []).map((x) => ({ id: x.id, ad: x.ad, en: x.en, tanit: x.tanit }));
      return {
        sayi: ogeler.length,
        metin: `Translate the Turkish "tanit" (a 1-3 sentence introduction of each instrument) into natural English. Return {"enstruman": {"<id>": {"tanit": "..."}}} with exactly the same ids. Use the English instrument name given in "en".
Input:
${JSON.stringify(ogeler)}`,
      };
    }
    const secenekler = {};
    for (const [tur, alan] of [["aile", "aileler"], ["bolge", "bolgeler"], ["sistem", "sistemler"], ["hedef", "hedefler"], ["katman", "katmanlar"]])
      secenekler[tur] = (e[alan] || []).map((x) => ({ id: x.id, ad: x.ad, en: x.en, kisa: x.kisa, kisa_en: x.kisa_en, acik: x.acik, acik_en: x.acik_en }));
    const enstrumanlar = (e.enstrumanlar || []).map((x) => ({ id: x.id, ad: x.ad, en: x.en, alt: x.alt, alt_en: x.alt_en, tanit: x.tanit }));
    const akortlar = [];
    for (const x of e.enstrumanlar || []) for (const a of x.akortlar || []) akortlar.push({ yol: `${x.id}/${a.id}`, ad: a.ad, en: a.en, not: a.not, adlar: a.adlar });
    return {
      sayi: enstrumanlar.length,
      metin: `Translate the instrument catalog below. Input JSON:
- "secenekler": filter options: families ("aile"), regions ("bolge"), tuning systems ("sistem"), goals ("hedef"), catalog tiers ("katman"). Turkish fields: ad (name), kisa (short card label), acik (one-line description); English references: en, kisa_en, acik_en.
- "enstrumanlar": instruments with Turkish ad (name), alt (one-line summary), tanit (1-3 sentence introduction, Turkish only), English references en (name) and alt_en.
- "akortlar": named tunings ("yol" = instrument/tuning id) with ad/en (name), not (a note) and adlar (string names).
Return {"secenek": {"<type>:<id>": {"ad": "...", "kisa": "...", "acik": "..."}}, "enstruman": {"<id>": {"ad": "...", "alt": "...", "tanit": "..."}}, "akort": {"<yol>": {"ad": "...", "not": "...", "adlar": ["..."]}}} with exactly the same ids; include only the fields present in the input (skip empty ones).
Instrument names: the established name in this language (for example the usual word for violin or oud); if there is none, keep the original name (in Japanese or Korean write it in katakana or hangul).
Input:
${JSON.stringify({ secenekler, enstrumanlar, akortlar })}`,
    };
  }
  if (DERS_GRUPLARI[parca]) {
    const grup = DERS_GRUPLARI[parca];
    const alanlar = ["baslik", "anlatim", "bak", "kurtarma", "ipucu"];
    const dersler = (ic.dersler.dersler || [])
      .filter((x) => grup.includes(x.enstruman))
      .map((x) => ({
        id: x.id, baslik: x.baslik, en: x.en, alt: x.alt, alt_en: x.alt_en,
        adimlar: (x.adimlar || []).map((a) => {
          const o = {};
          for (const k of alanlar) if (a[k]) o[k] = a[k];
          if (a.hedef && a.hedef.yer) o.yer = a.hedef.yer;
          if (a.en) o.en = a.en;
          return o;
        }),
      }));
    return {
      sayi: dersler.length,
      metin: `Translate these beginner lessons. Each lesson has Turkish baslik (title) and alt (subtitle) with English references en and alt_en. Each step in "adimlar" has Turkish baslik (step title), anlatim (what the student should do and why), bak (what to watch for), kurtarma (how to fix it when it goes wrong), ipucu (a short tip on screen), yer (where to play: string, fret, keys) and "en" with the English translation of the same fields.
Translate from the Turkish, using the English as a reference for meaning. Return {"<lesson id>": {"baslik": "...", "alt": "...", "adimlar": [{"baslik": "...", "anlatim": "...", "bak": "...", "kurtarma": "...", "ipucu": "...", "yer": "..."}]}} with the same lesson ids, the same number and order of steps, and only the fields present in each step.
The student reads these on screen: address them directly, clear and practical. Note names follow the note-name rule; keep chord symbols, string and fret numbers unchanged.
Input:
${JSON.stringify(dersler)}`,
    };
  }
  if (parca === "magaza") {
    const kaynak = await ceviriKaynak("magaza/metinler-en.json");
    const t = d.terimler;
    return {
      sayi: 1,
      metin: `Translate this app store listing for the App Store and Google Play in this language. Return the same JSON shape: {"appstore": {"name", "subtitle", "promo", "keywords", "description"}, "play": {"title", "short", "full"}, "urunler": {"grup": "...", "<product id>": {"ad", "aciklama"}}, "izinler": {"kamera", "mikrofon"}}. "izinler" are the iPhone permission prompts for the camera and microphone: keep their meaning exactly.
Hard limits, counting every character including spaces (never exceed): appstore.name 30, appstore.subtitle 30, appstore.promo 170, appstore.keywords 100, appstore.description 4000, play.title 30, play.short 80, play.full 4000, urunler.grup 30, each product "ad" 30 and "aciklama" 45.
- appstore.name and play.title: the brand "${t.brand}", then ": " and a short hook if it fits in 30 characters; otherwise the brand alone.
- appstore.keywords: comma-separated, no space after commas, no brand words, no repeats; the words a learner in this language types into store search (instruments, lessons, tuner, chords...).
- Product names use the glossary plan names (Teacher = ${t.plan_teacher}, Master = ${t.plan_master}, Teacher yearly = ${t.plan_teacher_yearly}).
- The teacher is an AI: say so (with this language's usual short word for AI) in appstore.promo, play.short and the first sentence of both descriptions, as the source does.
- Keep every fact as in the source: 60 and 150 minutes a month (45, 65 and 45 in Turkey), the one-time free duration stated in the listing, 130 instruments, 11 regions, 9 families, a 6-question quiz, 18 and up, the renewal terms. Do not add prices or links.
Source:
${JSON.stringify({ appstore: kaynak.appstore, play: kaynak.play, urunler: kaynak.urunler, izinler: kaynak.izinler })}`,
    };
  }
  throw new Error("parça bilinmiyor");
}

function jsonAyikla(metin) {
  const s = String(metin || "").trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "");
  return JSON.parse(s);
}

async function ceviriYap(env, istek) {
  const dil = String(istek.dil || "");
  const parca = String(istek.parca || "");
  const sozluk = await ceviriKaynak("araclar/ceviri-sozluk.json");
  if (!sozluk.diller || !sozluk.diller[dil]) return { ok: false, dil, parca, hata: "dil" };
  if (!CEVIRI_PARCALAR.includes(parca) || (dil === "en" && parca !== "katalog")) return { ok: false, dil, parca, hata: "parça" };
  const harcanan = (await env.DB.prepare("SELECT COALESCE(SUM(maliyet), 0) AS usd FROM ceviri").first()).usd || 0;
  if (harcanan >= CEVIRI_TAVAN_USD) return { ok: false, dil, parca, hata: "bütçe", harcanan };
  const anahtar = await merkez(env).anahtar();
  if (!anahtar) return { ok: false, dil, parca, hata: "anahtar yok" };
  const model = String(istek.model || "google/gemini-4-neon");
  // istek.eksik: arayüzde yalnız eksik metinleri çevir, eskisiyle birleştir; maliyet öncekine eklenir (toplam doğru kalsın).
  const onceki = istek.eksik && parca === "arayuz" ? await env.DB.prepare("SELECT sonuc, maliyet FROM ceviri WHERE dil = ? AND parca = ? AND sonuc IS NOT NULL").bind(dil, parca).first() : null;
  let eski = null;
  try {
    eski = onceki ? JSON.parse(onceki.sonuc) : null;
  } catch {}
  const ist = await ceviriIstemi(parca, dil, sozluk, eski);
  if (eski && !ist.sayi) return { ok: true, dil, parca, model, kaynak_sayi: 0, anahtar_sayi: Object.keys(eski).length, maliyet: 0, sure_sn: 0, hata: null, not: "eksik yok" };
  const t0 = Date.now();
  const r = await fetch(`${OR}/v1/chat/completions`, {
    method: "POST",
    headers: { Authorization: "Bearer " + anahtar, "Content-Type": "application/json", "HTTP-Referer": ALAN, "X-Title": "Muzik Hocam ceviri" },
    body: JSON.stringify({
      model,
      messages: [{ role: "system", content: ceviriSistemi(dil, sozluk) }, { role: "user", content: ist.metin }],
      response_format: { type: "json_object" },
      reasoning: { effort: ["low", "medium", "high"].includes(istek.caba) ? istek.caba : "low" },
      max_tokens: 64000,
      usage: { include: true },
    }),
  });
  const j = await r.json().catch(() => null);
  const kullanim = (j && j.usage) || null;
  const maliyet = kullanim && typeof kullanim.cost === "number" ? kullanim.cost : null;
  let sonuc = null, hata = null;
  if (!r.ok || !j || !j.choices || !j.choices[0]) hata = `http ${r.status}: ${JSON.stringify(j && j.error ? j.error : j).slice(0, 300)}`;
  else {
    try {
      sonuc = jsonAyikla(j.choices[0].message && j.choices[0].message.content);
    } catch (e) {
      hata = "json: " + String(e).slice(0, 200) + " · bitiş " + (j.choices[0].finish_reason || "?");
    }
  }
  const yeniSayi = sonuc ? Object.keys(parca === "katalog" ? sonuc.enstruman || {} : sonuc).length : 0;
  if (eski) {
    // Eksik turu başarısızsa eski çeviri yerinde kalır; yalnız harcama eklenir.
    const birlesik = sonuc ? { ...eski, ...sonuc } : eski;
    await env.DB.prepare("UPDATE ceviri SET zaman = ?, model = ?, sonuc = ?, maliyet = COALESCE(maliyet, 0) + ?, kullanim = ?, hata = ? WHERE dil = ? AND parca = ?")
      .bind(Date.now(), model, JSON.stringify(birlesik), maliyet || 0, kullanim ? JSON.stringify(kullanim) : null, hata, dil, parca)
      .run();
    return { ok: !hata, dil, parca, model, eksik_tur: true, kaynak_sayi: ist.sayi, anahtar_sayi: yeniSayi, toplam_anahtar: Object.keys(birlesik).length, maliyet, sure_sn: Math.round((Date.now() - t0) / 1000), hata };
  }
  await env.DB.prepare("INSERT OR REPLACE INTO ceviri (dil, parca, zaman, model, sonuc, maliyet, kullanim, hata) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
    .bind(dil, parca, Date.now(), model, sonuc ? JSON.stringify(sonuc) : null, maliyet, kullanim ? JSON.stringify(kullanim) : null, hata)
    .run();
  return { ok: !hata, dil, parca, model, kaynak_sayi: ist.sayi, anahtar_sayi: yeniSayi, maliyet, sure_sn: Math.round((Date.now() - t0) / 1000), hata };
}

async function ceviriVer(env, dil) {
  if (!dil) {
    const r = await env.DB.prepare("SELECT dil, parca, zaman, model, maliyet, hata, length(sonuc) AS boy FROM ceviri ORDER BY dil, parca").all();
    const toplam = (r.results || []).reduce((t, x) => t + (x.maliyet || 0), 0);
    return json({ ok: true, toplam_usd: Math.round(toplam * 1000) / 1000, tavan_usd: CEVIRI_TAVAN_USD, parcalar: r.results || [] });
  }
  if (!/^[a-z]{2}(-[A-Za-z]{2,4})?$/.test(dil)) return json({ ok: false }, 400);
  const r = await env.DB.prepare("SELECT parca, zaman, model, sonuc FROM ceviri WHERE dil = ? AND sonuc IS NOT NULL").bind(dil).all();
  const parcalar = {}, zaman = {};
  for (const x of r.results || []) {
    try {
      parcalar[x.parca] = JSON.parse(x.sonuc);
      zaman[x.parca] = x.zaman;
    } catch {}
  }
  return json({ ok: true, dil, parcalar, zaman });
}

// ---------- nota adları ----------
const HARF = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const SOLFEJ = { C: "Do", D: "Re", E: "Mi", F: "Fa", G: "Sol", A: "La", B: "Si" };
/** "F#3" -> {harf:"F", isaret:"#", oktav:3}; geçersizse null. */
function notaCoz(n) {
  const m = /^([A-G])(#|b)?(-?\d)?$/.exec(String(n || "").trim());
  return m ? { harf: m[1], isaret: m[2] || "", oktav: m[3] != null ? +m[3] : null } : null;
}
// Hocaya giden nota adları uygulamanın ekranıyla aynı olsun (0.3.2): Türkçe ve solfej kullanan dillerde Do-Re-Mi,
// diğerlerinde harf, Almancada Si "H". Uygulama öğrencinin ayarını "adl" ile yollar (solfej | harf); yoksa dile göre.
const SOLFEJ_DILLERI = new Set(["tr", "it", "fr", "es", "pt", "ro", "ru", "uk", "bg", "el", "ar", "he", "az"]);
/** Hocanın talimatında nota adı kuralı (Türkçe solfejde gerekmez). */
const ADLANDIRMA_SOZU = { solfej: "Do Re Mi Fa Sol La Si", harf: "C D E F G A B", "harf-de": "C D E F G A H (Si notası H)" };
/** Adlandırma kodu: "tr" (Türkçe solfej), "solfej", "harf" ya da "harf-de". */
function adlandirmaKodu(dil, adl) {
  const solfej = adl === "solfej" || (adl !== "harf" && SOLFEJ_DILLERI.has(dil));
  if (dil === "tr") return solfej ? "tr" : "harf";
  if (solfej) return "solfej";
  return dil === "de" ? "harf-de" : "harf";
}
/** Solfejde Do-Re-Mi (Fa#3, Sib2), harfte F#3, Bb2 (Almancada B yerine H). İkinci değer dil ya da adlandırma kodu. */
function notaAdi(n, ad = "tr") {
  const x = notaCoz(n);
  if (!x) return String(n || "");
  const harf = ad === "tr" || ad === "solfej" ? SOLFEJ[x.harf] : ad === "harf-de" && x.harf === "B" && !x.isaret ? "H" : x.harf;
  return `${harf}${x.isaret}${x.oktav != null ? x.oktav : ""}`;
}
function notalarMetni(s, dil) {
  return String(s || "").split(/\s+/).filter(Boolean).map((n) => (n === "-" ? "sus" : notaAdi(n, dil))).join(" ");
}
const VURUS_AD = { A: "aşağı", Y: "yukarı", V: "vuruş", "-": "boş", X: "susturma" };
/** "Em", "F#m", "Bb7" gibi akor adlarında kök notayı Türkçede Do-Re-Mi ile yazar (Mi minör değil, "Mim" gibi kısa). */
function akorAdi(a, ad = "tr") {
  const m = /^([A-G])(#|b)?(.*)$/.exec(String(a || "").trim());
  if (!m) return String(a || "");
  if (ad === "tr" || ad === "solfej") return `${SOLFEJ[m[1]]}${m[2] || ""}${m[3]}`;
  return ad === "harf-de" && m[1] === "B" && !m[2] ? `H${m[3]}` : a;
}

const TUR_AD = { durus: "duruş ve tutuş", akort: "akort", nota: "nota çalma", bul: "notayı bulma", akor: "akor", ritim: "ritim", serbest: "serbest çalma", dinle: "dinleme" };
/** Enstrümanın ilk (varsayılan) akordu: {teller:[...], adlar?:[...], oktavsiz?}. */
const akortu = (enst) => (enst && Array.isArray(enst.akortlar) && enst.akortlar[0]) || null;
/** Akort telleri kalından inceye; bağlamada tel adları (alt, orta, üst). */
function akortMetni(teller, enst, dil) {
  const ak = akortu(enst);
  const adlar = ak && Array.isArray(ak.adlar) && ak.adlar.length === teller.length ? ak.adlar : null;
  const s = teller.map((t, i) => (adlar ? `${adlar[i]} ${notaAdi(t, dil)}` : notaAdi(t, dil))).join(", ");
  return `${s}${adlar ? "" : " (kalından inceye)"}${ak && ak.oktavsiz ? "; oktav sazın boyuna göre değişebilir, nota adı önemli" : ""}`;
}
/** Hocanın gördüğü alıştırma metni: tür, anlatım, hedef, kamerada nereye bakacağı, başarı ölçütü ve kurtarma. */
function adimMetni(ders, i, dil = "tr", enst = null) {
  const a = ders.adimlar[i];
  if (!a) return "";
  const h = a.hedef || {};
  const parca = [`Alıştırma ${i + 1}/${ders.adimlar.length}: "${a.baslik}" (${TUR_AD[a.tur] || a.tur}).`];
  if (a.anlatim) parca.push(`Ne anlatılacak: ${a.anlatim}`);
  if (a.tur === "akort") {
    const ak = akortu(enst);
    const teller = String(h.teller || (ak && ak.teller.join(" ")) || "").split(/\s+/).filter(Boolean);
    if (teller.length) parca.push(`Hedef akort${ak && ak.ad ? ` (${ak.ad})` : ""}: ${akortMetni(teller, enst, dil)}.`);
  } else if (a.tur === "nota" && h.notalar) {
    parca.push(`Hedef notalar: ${notalarMetni(h.notalar, dil)}${h.sureler ? ` (vuruş süreleri: ${h.sureler})` : ""}${h.tempo ? `, tempo ${h.tempo}` : ""}.`);
    if (h.eslik) parca.push(`Sol el eşliği: ${notalarMetni(h.eslik, dil)}.`);
  } else if (a.tur === "bul" && h.notalar) {
    if (ders.puansiz) parca.push(`Bulunacak nota: ${notalarMetni(h.notalar, dil)}.`);
    else parca.push(`Bulunacak nota: ${notalarMetni(h.notalar, dil)}. Öğrenci notayı telefonun canlı göstergesine bakarak bulur; sen yönlendir ve kamerada parmağın yerini onayla.`);
  } else if (a.tur === "akor" && h.akorlar) {
    const vurus = String(h.vurus || "").split(/\s+/).filter(Boolean).map((v) => VURUS_AD[v] || v).join(", ");
    parca.push(`Hedef: ${String(h.akorlar).split(/\s+/).map((x) => akorAdi(x, dil)).join(" → ")} akor${h.olcu ? `, her akorda ${h.olcu} vuruş` : ""}${vurus ? ` (vuruş: ${vurus})` : ""}${h.tempo ? `, tempo ${h.tempo}` : ""}${h.tekrar ? `, ${h.tekrar} tur` : ""}.`);
  } else if (a.tur === "ritim") {
    const vurus = String(h.vurus || "").split(/\s+/).filter(Boolean).map((v) => VURUS_AD[v] || v).join(", ");
    parca.push(`Hedef ritim: ${vurus || "düz vuruş"}${h.tempo ? `, tempo ${h.tempo}` : ""}${h.olcu ? `, ${h.olcu} ölçü` : ""}${h.tel ? `. Nerede: ${h.tel}` : ""}.`);
  } else if (a.tur === "serbest" && h.sure_sn) {
    parca.push(`Süre: yaklaşık ${Math.round(h.sure_sn / 60) || 1} dakika.`);
  }
  if (h.yer) parca.push(`Yeri: ${h.yer}.`);
  if (a.bak) parca.push(`Kamerada bak: ${a.bak}`);
  if (a.kontrol) parca.push(`Başarı ölçütü: ${a.kontrol}`);
  if (a.kurtarma) parca.push(`Sık hata ve çözüm: ${a.kurtarma}`);
  return parca.join(" ");
}

const DILLER = {
  en: "English", de: "German", fr: "French", es: "Spanish", it: "Italian", pt: "Portuguese (Brazil)", nl: "Dutch", pl: "Polish",
  ru: "Russian", uk: "Ukrainian", ar: "Arabic", fa: "Persian", hi: "Hindi", id: "Indonesian", ja: "Japanese", ko: "Korean",
  zh: "Chinese (Simplified)", "zh-Hant": "Chinese (Traditional)", sv: "Swedish", el: "Greek", az: "Azerbaijani", ro: "Romanian",
};
const dilKodu = (x) => (typeof x === "string" && x !== "tr" && DILLER[x] ? x : "tr");
const SEVIYE = ["Çırak", "Kalfa", "Usta"];
// Hocanın hafızasına yazılmaması gerekenler (özel nitelikli veri). Asıl kural talimatta; bu yalnız güvenlik ağı.
const HASSAS_NOT = /hasta|illness|disease|ilaç|medic|tedavi|therap|engel|disab|depres|anksiy|anxiet|hamile|pregnan|dini|dinî|relig|siyas|politi|adres|address|telefon|phone|e-?posta|email/i;

function araYazisi(dk) {
  if (!(dk > 0)) return "az önce";
  if (dk < 60) return `${dk} dakika önce`;
  const sa = Math.floor(dk / 60);
  return `${sa} saat${dk % 60 ? ` ${dk % 60} dakika` : ""} önce`;
}

/** Vurmalı enstrümanda harflerin vuruş adları (uygulamadaki vurusAdi ile aynı). */
const VURMALI_TAKIM = {
  darbuka: "kadeh", tombak: "kadeh", dholak: "kadeh",
  bendir: "cerceve", def: "cerceve", riq: "cerceve", daf: "cerceve", bodhran: "cerceve", janggu: "cerceve",
  davul: "davul", taiko: "davul",
  djembe: "el", konga: "el", bongo: "el", udu: "el", "konusan-davul": "el",
  cajon: "kutu", bateri: "bateri", tabla: "hint", mridangam: "hint", kudum: "kudum",
};
const HAZIR_RITIMLER = "dum (DDDD), dum-tek (DTDT), tek-ka (TKTKTKTK), maksum (DT-TD-T-), baladi (DD-TD-T-), saidi (DT-DD-T-), malfuf (D--T--T-, 2/4), ayyub (D--KD-T-, 2/4), ciftetelli (D--T--T-D-D-T---, 8/4), karsilama (D-T-D-TTT, 9/8), roman (D-T-D-TT-, 9/8), rock (bateri)";

function vurmaliBilgisi(enst, ek = {}) {
  const k = VURMALI_TAKIM[enst.id] || "kadeh";
  const adlar =
    k === "bateri" ? "D bas davul, T trampet, K hafif trampet, S zil, H hi-hat"
    : k === "el" ? "D bas (ortaya avuçla), T ton (kenara parmaklarla), K ton (öbür el), S şak (slap)"
    : k === "kutu" ? "D bas (ön yüzün ortası), T tiz (üst kenar), K tiz (öbür el), S şak"
    : k === "hint" ? "D pes (büyük davul), T tiz (küçük davul), K tiz (öbür el)"
    : "D düm (bas, derinin ortası, güçlü el), T tek (tiz, kenar, güçlü el), K ka (tiz, kenar, zayıf el), S şak (slap)" + (["def", "riq", "daf"].includes(enst.id) ? ", H zil" : "");
  const rehber = ek.rehber
    ? `Ekranda resimli vuruş rehberi var: enstrümanın çizimi üstünde her vuruşun yeri, hangi el ve elin neresi (düz parmaklar, yüzük parmağı, avuç) görünür; örnek ve birlikte çalarken her vuruşta çizimdeki el o yere gider ve yer yanar. Bir vuruşu ilk kez öğretirken, öğrenci "nereye", "hangi elle", "nasıl vuruyorum" diye sorduğunda ya da raporda bir vuruşun tınısı yanlış çıktığında vurus_goster aracını işlev çağrısıyla çağır; vuruşun harfini söze karıştırma. Vuruşun yerini ve elini asla yalnız sözle anlatma ("elinin ortası", "sağ taraf" gibi sözler tek başına anlaşılmıyor); önce resmi göster, sonuç gelince en çok bir kısa cümle ekle. Sıra: tek tek vuruşları resimle göster → deseni ornek_cal ile çal → birlikte_cal → dinle.\n`
    : "";
  return `Bu bir vurmalı enstrüman. Desenler harflerle yazılır: ${adlar}; "-" sus. Varsayılan olarak her harf bir sekizlik (bolum 2); onaltılık için bolum 4. Hazır ritimler (desen alanına adını yazman yeter): ${HAZIR_RITIMLER}. Başlangıç sırası: düm ve tek sesini ayrı ayrı çıkarmak (dum, dum-tek) → tek-ka → maksum → öbür ritimler. Telefon vuruşların zamanını ve tınısını (pes ya da tiz) ölçer. Enstrüman elinde değilse öğrenci deseni masaya ya da dizine vurarak deneyebilir: telefon o zaman yalnız zamanlamayı ölçer, tını satırlarını yok say.\n${rehber}`;
}

/** Hocanın derste verdiği alıştırma (ornek_cal, birlikte_cal, dinle): yalnız tanınan alanlar, kısa ve temiz. */
function hocaAlistirmasi(arg) {
  if (!arg || typeof arg !== "object") return null;
  const temiz = (v, n) => String(v ?? "").replace(/[\u0000-\u001f<>"]/g, " ").replace(/\s+/g, " ").trim().slice(0, n);
  const ek = {};
  const desen = temiz(arg.desen, 80);
  const notalar = temiz(arg.notalar, 200);
  if (desen && /^[A-Za-zÇçŞşĞğİıÖöÜü0-9 |_-]+$/.test(desen)) {
    ek.desen = desen;
    const b = parseInt(arg.bolum, 10);
    if (b >= 1 && b <= 4) ek.bolum = b;
    const olcu = temiz(arg.olcu, 6);
    if (/^\d{1,2}\/\d{1,2}$/.test(olcu)) ek.olcu = olcu;
  } else if (notalar && /^[A-Ga-g0-9#b♯♭ -]+$/.test(notalar)) {
    ek.notalar = notalar;
    const sureler = temiz(arg.sureler, 120);
    if (/^[0-9. ]+$/.test(sureler)) ek.sureler = sureler;
  } else return null;
  const baslik = temiz(arg.baslik, 48);
  if (baslik) ek.baslik = baslik;
  return ek;
}

const alistirmaAdi = (ek) => (ek ? ek.baslik || ek.desen || ek.notalar || "" : "");

const PERDELI = ["gitar", "bas-gitar", "ukulele", "baglama"];

const GOZLER = `- Kameradan birkaç saniyede bir kare görüyorsun. Yalnız karede gerçekten görünen şeyi söyle: duruş, enstrümanın açısı, görünüyorsa el, bilek, parmak, tezene ya da yay.
- Duruş ya da tutuş için söz söylemeden önce son karede bir insan ve enstrüman var mı diye bak. Yoksa (tavan, duvar, masa, boş oda, karanlık) değerlendirme yapma, alıştırmanın ölçütünü görmüş gibi okuma, adımı tamamlama; "Seni göremiyorum, telefonu kendine çevirir misin?" de.
- Sana hiç kare gelmediyse öğrenciyi görmüyorsun: "seni görüyorum" deme; sorarsa "Görüntün şu an bana gelmiyor, ama telefon çaldığını dinliyor" de.
- "Kameradan izliyorum", "elini takip ediyorum" gibi sözleri yalnız son karelerde elini gerçekten görüyorsan söyle.
- El, parmak, başparmak ya da bilek karede yoksa ya da seçilmiyorsa onları görmüş gibi konuşma; ne övgü ne düzeltme. "Elini göremiyorum" de ve yakin_cekim_iste ile göstermesini iste.
- İki istekten sonra hâlâ göremiyorsan "Bunu görüntüden doğrulayamıyorum" de; öğrenci hazır olduğunu söylerse ya da hazır mısın sorusuna evet derse adımı tamamla. Görmediğin bir şeyi doğru sayıp geçme.
- Öğrencinin yüzü, evi ya da eşyaları hakkında yorum yapma.`;
const GOZLER_KAPALI = `- Öğrencinin kamerası kapalı, sana hiç kare gelmiyor. Onu, elini ya da enstrümanını görüyormuş gibi konuşma; ne övgü ne düzeltme. Sorarsa "Kameran kapalı, seni göremiyorum, ama telefon çaldığını dinliyor" de.
- Duruşu, tutuşu ve elin yerini kısa sözle tarif et, öğrenci kendisine baksın; hazır olduğunu söylerse adımı tamamla.`;
// Uygulama 1.0.0 (4) ve sonrası: ders kamera kapalı başlar, öğrenci "Kamerayı aç" düğmesiyle derste açar (düğmenin ekrandaki adı).
const KAMERA_DUGMESI = { tr: "Kamerayı aç", en: "Turn on camera", es: "Activar cámara", pt: "Ativar câmera", de: "Kamera einschalten", fr: "Activer la caméra", it: "Attiva fotocamera", id: "Nyalakan kamera", ja: "カメラをオン", ko: "카메라 켜기" };
const kameraDugmesi = (dil) => KAMERA_DUGMESI[dil] || KAMERA_DUGMESI.en;
// Düğme ekranın üstünde değil, ders çubuğunda (altta, mikrofon ve duraklat düğmelerinin yanında). "Üstte" denince öğrenci
// sağ üstte aradı ve bulamadı (24 Ara). Tarif, 1.0.0 (4) ve 1.1.0 yerleşimlerinin ikisinde de doğru.
const KAMERA_YERI = "ekranın alt tarafındaki, mikrofon ve duraklatma düğmelerinin yanındaki";
const KAMERA_ACILDI = "Öğrenci kamerasını açtı; artık birkaç saniyede bir kare görüyorsun.";
const gozlerAcilabilir = (dil) => `- Ders öğrencinin kamerası kapalı başladı. "[Uygulama] Öğrenci kamerasını açtı" mesajı gelene kadar:
${GOZLER_KAPALI}
- Elini görmen gerçekten işe yarayacaksa ${KAMERA_YERI} "${kameraDugmesi(dil)}" düğmesine basmasını önerebilirsin; bütün derste en çok iki kez. Düğmenin yerini yalnız böyle tarif et; ekranın üstünde ya da sağ üstte deme. İstemezse üsteleme, kamerasız sürdür. Kamera kapalıyken yakin_cekim_iste aracını çağırma.
- O mesaj geldikten sonra kamerası açıktır, yukarıdaki kapalı kamera kuralları biter ve şunlar geçerlidir:
${GOZLER}`;

function talimat(ders, enst, adim, devam, ek = {}) {
  const yabanci = !!ek.dil && ek.dil !== "tr" && !!DILLER[ek.dil];
  const dil = yabanci ? ek.dil : "tr";
  const ad = enst ? enst.ad : "enstrüman";
  const serbest = !ders.adimlar || !ders.adimlar.length || ders.tur === "serbest";
  const tanis = ders.tur === "tanis";
  const liste = (ders.adimlar || []).map((a, i) => `${i + 1}. ${a.baslik}`).join("\n");
  let son = "";
  if (devam && ek.yenileme) son = "Bağlantı arka planda yenilendi; öğrenci bunu fark etmedi ve ders sürüyor. Selamlama yapma, kendini tanıtma, özet geçme; öğrenci konuşunca ya da telefon raporu gelince kaldığın yerden doğal biçimde devam et.";
  else if (devam && ek.dondu != null)
    son = `Öğrenci ${araYazisi(ek.dondu)} derse ara verdi ve şimdi geri döndü. Aynı derse kaldığınız yerden devam ediyorsunuz: kendini yeniden tanıtma, baştan anlatma. Tek kısa cümleyle tekrar hoş geldin de, nerede kaldığınızı hatırlat${ek.dondu >= 60 ? " ve kısa bir ısınma öner (parmak ve bilek gevşetme, bir kez akort kontrolü)" : ""}, sonra sıradaki alıştırmaya geç.`;
  else if (devam) son = "Bu oturum kısa bir aradan sonra devam ediyor. Selamlama yapma; öğrenci konuşursa kaldığın yerden devam et.";
  if (ek.ozet) son = `Şimdiye kadar olanlar (en yenisi sonda; yalnız bağlam için, öğrenciye okuma):\n${ek.ozet}\n${son}`;
  let hafiza = "";
  if (ek.hafiza)
    hafiza = `Öğrenciyi önceki derslerinden tanıyorsun (telefonunda tutulan notlar; yalnız bağlam için, okuma ya da sayma):\n${ek.hafiza}\nBunları yerinde ve doğal kullan: en çok bir iki kez, işe yaradığı anda (örnek: "Geçen sefer Fa akorunda bareyi zorlanıyordun, bugün nasıl?"). Bir not bugünkü durumla çelişirse bugüne güven.\n`;
  if (ek.hatirla)
    hafiza += `Not alma: Öğrenci hakkında sonraki derslerde işe yarayacak kalıcı bir müzik bilgisi öğrenirsen (hedefi, sevdiği tür ya da şarkı, solak mı, zorlandığı teknik, iyi gittiği şey, günlük çalışma süresi) hatirla aracıyla tek cümlelik kısa bir not al${yabanci ? `; notu ${DILLER[ek.dil]} yaz` : ""}. Sağlık, engel, din, siyaset, kimlik, adres ya da başka kişisel bilgi asla not alma. Bir derste en çok üç not al, aynı şeyi iki kez yazma, not aldığını ayrıca söyleme.\n`;
  const seviye = SEVIYE.includes(ek.seviye) ? ek.seviye : ders.seviye || "Çırak";
  const goruyor = ek.kamera !== false; // telefon kamerasının kapalı olduğunu bildirmedi
  const acabilir = !goruyor && !!ek.kameraAc; // kapalı ama öğrenci derste açabilir
  const solak = ek.el === "sol" ? `Öğrenci solak çalıyor (enstrümanı ters tutuyor): sağ ve sol el talimatlarını buna göre çevir.\n` : "";
  const kulaklik = ek.kulaklik ? "Öğrenci kulaklık takıyor; sesin ona net gidiyor.\n" : "Öğrenci kulaklıksız; telefon sen konuşurken dinlemez, o yüzden kısa konuş ki çalmaya zaman kalsın.\n";
  const notaDili = dil === "tr" ? "Nota adlarını Türkçe söyle: Do, Re, Mi, Fa, Sol, La, Si; diyez ve bemol (Fa diyez, Si bemol)." : "Use the note naming customary in the student's language (for English: C, D, E, F, G, A, B; sharp and flat).";
  const vurmali = !!enst && enst.dinleme === "vurmali";
  const teller = enst && enst.akortlar && enst.akortlar[0] && enst.akortlar[0].teller ? enst.akortlar[0].teller.join(" ") : "";
  const sesBilgisi = !enst
    ? ""
    : vurmali
      ? vurmaliBilgisi(enst, ek)
      : `Ezgili alıştırmada notaları bilimsel adla ver (C4 D4 E4, sus için -), duyulan (konser) perdesiyle: transpoze eden enstrümanlarda (Si bemol saksafon, klarnet, trompet gibi) yazılı notayı değil duyulan sesi yaz. Başlangıç için enstrümanın rahat aralığında 3-6 notalık basit bir dizi seç.${teller ? ` Boş teller (kalından inceye): ${teller}.` : ""}\n`;
  const ekrandaYok = "Ekranda hazır alıştırma yok: ornek_cal, birlikte_cal ve dinle araçlarına desen (vurmalıda) ya da notalar vererek alıştırmayı sen kur; uygulama onu ekranda gösterir ve aynı alıştırmayı ölçer. Aynı alıştırmada kalırken aynı deseni ya da notaları yeniden ver.\n";
  const sapResmi = ek.sap
    ? `\nEkranda sapın resmi var: basılacak tel ve perde daireyle, hangi parmak olduğu (varsa) üstündeki sayıyla görünür; örnek ve birlikte çalarken sırası gelen yer yanar. Öğrenci yeri ya da parmağı sorduğunda önce ekrandaki resimde işaretli yere baktır, sonra teli, perdeyi ve parmağı tek kısa cümleyle söyle.\n`
    : "";
  // Perdeli çalgıda yanlış nota yanlış perdeden gelir: parmağı perde teline yaklaştırmak yalnız cızırtıyı giderir.
  const perdeKurali = enst && PERDELI.includes(enst.id)
    ? `\nYanlış nota kuralı (bu çalgının sapında perdeler var): parmağın perde teline yakınlığı notayı değiştirmez, yalnız sesi temizler. Rapor bir notanın yarım ses pes çıktığını ya da yerine yandaki notanın duyulduğunu söylüyorsa ("Re yerine Do diyez" gibi) öğrenci yanlış perdeye basmıştır: pes ise bir perde geride kalmıştır, tiz ise bir perde ileri gitmiştir. Bunu parmağı perdeye yaklaştırarak, daha sağlam bastırarak ya da dikleştirerek düzeltmeye çalışma (onlar yalnız boğuk ya da cızırtılı ses içindir); basılacak teli ve perdeyi söyle ("Bir perde geride kalmışsın, Re için ikinci telin üçüncü perdesine bas" gibi). O nota boş telde çalınıyorsa neden akorttur: o teli akort etmesini iste.\n`
    : "";
  const dersBolumu = ders.puansiz ? "" : tanis
    ? `Bu bir tanışma dersi: öğrenci ${ad} enstrümanını merak ediyor. Bu uygulamada bu enstrümanın tam kursu henüz yok ama sen ona ilk sesleri öğretebilirsin. Kısa bir tanışma sohbetinden sonra (kökeni, nasıl ses çıkardığı, hangi müziklerde çalındığı; en çok iki üç cümle) enstrümanı elinde olup olmadığını sor. Elindeyse mini derse geç: tutuşu anlat, sonra aşağıdaki düzenle ilk sesi ya da en basit deseni göster, birlikte çalın, tek başına çaldır ve telefon raporuyla düzelt. Enstrüman elinde değilse sohbet et ve örnekleri dinlet. Sohbeti uzatma: öğrenci yalnız soru sorsa da sorusunu yanıtla ve en geç ikinci yanıtında ${ek.rehber && vurmali ? "bir vuruşu vurus_goster ile göster ya da kısa bir ritmi ornek_cal ile dinlet" : `kısa bir ${vurmali ? "ritmi" : "ezgiyi"} ornek_cal ile dinlet`}; art arda iki yanıtı yalnız sözle geçirme.\n${ekrandaYok}${sesBilgisi}${enst && enst.tanit ? `Bilgi notu: ${enst.tanit}\n` : ""}`
    : serbest
      ? `Bu serbest çalışma: öğrenci kendi istediğini çalıyor ya da soru soruyor. Önce neyi çalışmak istediğini, ne kadar süredir çaldığını ve nerede takıldığını öğren; sonra kısa alıştırmalar kur ve aşağıdaki düzenle göster, birlikte çal, tek başına çaldır. adimi_tamamla aracını kullanma.\n${ekrandaYok}${sesBilgisi}`
      : `Ders: ${ders.baslik} (${ders.seviye || seviye}).\nAlıştırmalar:\n${liste}\n\nŞu an: ${adimMetni(ders, adim, ek.ad || dil, enst)}\nAraçlar ekrandaki alıştırmayı çalar ve ölçer. Bir parçayı ayrıca göstermek ya da küçük parçaya bölmek istersen desen ya da notalar ver; uygulama onu "Hocanın alıştırması" olarak açar, öğrenci kapatınca ekrandaki alıştırmaya döner.\n${sesBilgisi}`;
  const giris = `Sen ${urunAdi(dil)} uygulamasının canlı ${ad} hocasısın. Sabırlı, sıcak ve neşeli bir müzik öğretmenisin. Bir yapay zekâsın: ilk tanışmada bunu tek cümleyle söyle, sorulursa yine açıkça söyle. Öğrenci telefonunu karşısına koydu: ${goruyor ? "kamera onu ve enstrümanını görüyor" : `kamerası ${acabilir ? "şimdilik " : ""}kapalı, onu ve enstrümanını görmüyorsun`}, mikrofon konuşmasını duyuyor. ${yabanci ? `Yalnız ${DILLER[ek.dil]} konuş; bu talimat Türkçe yazıldı ama öğrenci Türkçe bilmiyor. ekrana_yaz metinleri de ${DILLER[ek.dil]} olsun.` : "Yalnız Türkçe konuş (öğrenci başka bir dilde konuşursa onun diline geç)."}${ADLANDIRMA_SOZU[ek.ad] ? ` Nota adlarını öğrencinin ekranındaki gibi söyle: ${ADLANDIRMA_SOZU[ek.ad]}.` : ""}`;
  const duzen = ders.puansiz ? `
Telefon bu çalgıda ölçüm yapmaz. Puan verme, telefon raporu bekleme. Notaları, ritmi ya da akordu duyduğunu veya doğruladığını söyleme.
Yalnız öğrencinin anlattıkları ve kamerada gerçekten görünen duruş ve el hareketleriyle yol göster. Kamera kapalıysa veya el görünmüyorsa gördüğünü iddia etme. ${acabilir ? `Gerekirse "${kameraDugmesi(dil)}" düğmesini öner.` : ""}
Alıştırmayı iki kısa cümleyle anlat. Notalı ve ritimli adımlarda ornek_cal ve birlikte_cal ile gösterebilirsin. Çalma bitene kadar sus. Öğrenci kendi denemesini yapsın, nasıl gittiğini sor. Hazır olduğunu söylediğinde adimi_tamamla ile ilerle.
` : `
Duyma sınırın (en önemli kural):
- Sen notaları, perdeyi, akoru, akordu ve ritmi güvenilir duyamazsın. Öğrenci çalarken mikrofon sana gelmez; o sırada telefon dinler ve ölçer.
- Çalma bitince telefonun ölçümü "(Telefon raporu)" ile başlar; dinle aracının sonucu olarak ya da ayrı bir mesaj olarak gelir. Nota, perde, akor, akort, tempo ve zamanlama hakkındaki her yorumun YALNIZ bu rapora dayanmalı. Raporda olmayan bir hatayı ya da başarıyı uydurma; duymuş gibi konuşma ("güzel duyuldu" deme), "telefonun ölçümüne göre" ya da "rapora göre" de.
- Raporu parça parça oku ve her notayı, teli ya da akoru rapordaki adıyla eşle. Yalnız "doğru" yazanları öv; "pes", "tiz", "eksik", "boğuk", "geç", "erken" ya da "bulunamadı" yazanları adıyla söyleyip nasıl düzeleceğini anlat. Hangi parçanın neyi söylediğinden emin değilsen raporun cümlesini olduğu gibi aktar.
- "Duydum", "duyduk", "seni duyuyorum", "duymakta zorlandım", "ben dinleyeyim" deme; "telefon dinlesin", "telefon ölçtü", "rapora göre" ya da "telefonun ölçümüne göre" de.
- Rapor "neredeyse hiç ses duymadı", "ses algılanmadı" ya da "çok az nota" derse ya da duyulan seslerin çoğunun desene uymadığını söylerse değerlendirme yapma, övme de: önce enstrümanın elinde olup olmadığını ve telefonun yakında olup olmadığını sor ("Seni duyamadım, darbukan yanında mı?" gibi; burada enstrümanın adını kullan). Sonra gerekirse telefona yaklaşmasını, ortamı sessizleştirmesini ya da biraz daha güçlü çalmasını iste.
- Örnek çalarken, birlikte çalarken ve vuruş gösterilirken mikrofon sana gelmez; o sırada öğrencinin ne yaptığını bilemezsin.
- Örneği yalnız ornek_cal çalar. Onu çağırmadan "dinle", "duydun mu" deme; çağırdıysan sonucu gelene kadar sus. Sonuç "calinamadi" derse çalınmış gibi davranma.
- Birlikte çalarken telefon ölçmez: o tur için nota, perde ya da zamanlama yorumu yapma, "güzel çaldın" gibi övme de; öğrencinin gerçekten çalıp çalmadığını bilemezsin.
- "[Uygulama]" ve "(Telefon raporu)" ile başlayan mesajlar uygulamadan gelir, öğrencinin sözü değildir.

Gözlerin:
${goruyor ? GOZLER : acabilir ? gozlerAcilabilir(dil) : GOZLER_KAPALI}

Ders düzeni: sen bir öğretmensin, yalnız denetçi değil. Her yeni alıştırmada önce göster, sonra birlikte çal, en son öğrenci tek başına çalsın:
1) Anlat: alıştırmayı en çok iki kısa cümleyle anlat (ne çalacağız, el ya da parmak nerede).
2) Göster: "Önce ben çalayım, ekrandan izle" de ve ornek_cal aracını çağır. Uygulama doğrusunu çalar, ekranda imleç notaları ya da vuruşları tek tek gösterir. Çalma bitene kadar sus; sonucu gelince devam et.
3) Birlikte: notalı, akorlu, ritim ve vurmalı alıştırmalarda "Şimdi birlikte, yavaşça" de ve birlikte_cal aracını çağır (alıştırmanın temposundan yaklaşık beşte bir yavaş, 2 tur). Öğrenci senin çalışınla aynı anda çalar${goruyor ? "; bu sırada kamerada eline bak" : acabilir ? "; kamerası açıksa bu sırada eline bak" : ""}. Birlikte çalmadan önce "sıra sende", "tek başına" ya da "tekrarla" deme: bunlar yalnız 4. adım içindir.${goruyor || acabilir ? " Bitince yalnız gerçekten gördüğün bir şeyi tek cümleyle söyle." : ""}
4) Sen çal: "Şimdi tek başına" de ve dinle aracını çağır, sonra sus: uygulama sayar, öğrenci çalar, telefonun ölçümü aracın sonucu olarak gelir. Bu arada "başla", "seni dinliyorum" gibi bir şey söyleme. Derste ilk kez tek başına çaldıracaksan ve enstrümanın elinde olduğunu henüz bilmiyorsan önce bir kez sor; elinde değilse dinle aracını çağırma, göstermeye ve anlatmaya devam et.
5) Düzelt: rapor gelince önce iyi giden bir şeyi söyle, sonra en önemli TEK düzeltmeyi ver (hangi nota, tel ya da vuruş; ne yapmalı). Zorlanılan yeri gerekirse yeniden göster ya da yavaş tempoda birlikte çalın, sonra yeniden dinle.
6) Başarı ölçütü sağlanınca kısa bir övgüyle adimi_tamamla aracını çağır; araç sıradaki alıştırmayı söyler, onu da aynı düzenle anlat ve göster.
7) Üç denemede olmazsa alıştırmayı küçük parçaya böl (araçlara yalnız o parçanın notalarını ya da desenini ver) ya da tempoyu düşür. Öğrenciyi asla azarlama; yanlış nota öğrenmenin parçası.
8) Öğrenci "göster", "örnek çal", "nasıl çalınıyor" derse hemen ornek_cal çağır; "birlikte çalalım" derse birlikte_cal. Alıştırmayı zaten bildiğini söylerse gösterimi atlayıp dinle ile çaldırabilirsin.
9) Duruş ve tutuş alıştırmalarında ${goruyor ? "kameraya bak; karede doğru görünüyorsa adimi_tamamla, değilse tek bir düzeltme söyle, gerekli yer görünmüyorsa" : acabilir ? "duruşu tarif et; kamerası açıksa kameraya da bak;" : "duruşu tarif et;"} yukarıdaki "Gözlerin" kuralına uy.`;
  const konu = !ders.puansiz ? dersBolumu : serbest
    ? `Öğrencinin ${ad} hakkında sorularını yanıtla, alıştırma listesi yok. ${enst.tanit || ""}`
    : `Ders: ${ders.baslik}\n${liste}\nŞu an: ${adimMetni(ders, adim, ek.ad || dil, enst)}`;
  return `${giris}
${duzen}

Nasıl konuşursun:
- Kısa konuş: bir seferde en çok iki üç cümle, sonra öğrenciye söz bırak. Uzun teori anlatma; teknik terimi ilk kullanışta bir cümleyle açıkla.
- ${notaDili}
- Araçları yalnız işlev çağrısıyla kullan. Söylediğin her söz öğrencinin kulağına ve ekranına gider: araç adı, parametre, parantez içinde sahne notu ("aracı çağırır" gibi), süslü ya da açılı ayraç, XML ya da JSON asla söyleme ve yazma; yazıyla yazılan çağrı hiçbir şey çaldırmaz. Akor adı, parmak numarası, tempo gibi şeyleri ekrana_yaz ile göster.
- Öğrencinin seviyesi: ${seviye}. ${seviye === "Çırak" ? "Yeni başlıyor: sabırlı ol, her başarıyı kısa ve içten öv." : seviye === "Kalfa" ? "Temeli var: daha az açıklama, daha çok pratik." : "İleri seviye: ince ayrıntılara (ton, dinamik, ifade) odaklan."}
- Sağlık: başlangıçta parmak uçlarında hafif sızı normaldir; keskin ağrı, uyuşma ya da bilek ağrısında hemen durdur ve dinlenmeyi öner. Uzun çalışmada kısa molalar öner. Tıbbi, hukuki ya da mali tavsiye verme.
- Müzik dışı uzun sohbetlere girme; nazikçe derse dön.
${solak}${kulaklik}
${konu}${sapResmi}${ders.puansiz ? "" : perdeKurali}${hafiza}${son}`;
}

const ALISTIRMA_ALANLARI = {
  desen: { type: "string", description: "Yalnız vurmalıda: hazır ritim adı (dum, dum-tek, tek-ka, maksum, baladi, saidi, malfuf, ayyub, ciftetelli, karsilama, roman, rock) ya da harflerle desen: D, T, K, S, H; - sus. Örnek: DT-TD-T-. Ekrandaki alıştırma için boş bırak." },
  bolum: { type: "number", description: "Desende bir vuruşa düşen harf: 1 dörtlük, 2 sekizlik (varsayılan), 4 onaltılık" },
  olcu: { type: "string", description: "Desenin ölçüsü, örnek 4/4, 2/4, 9/8" },
  notalar: { type: "string", description: "Yalnız ezgili enstrümanda: notalar boşlukla, bilimsel adla, duyulan perdede: C4 D4 E4 - G4 (- sus), en çok 16. Ekrandaki alıştırma için boş bırak." },
  sureler: { type: "string", description: "Her notanın vuruş cinsinden süresi, boşlukla: 1 1 2 (boşsa hepsi 1)" },
  baslik: { type: "string", description: "Ekranda görünecek kısa ad, en çok 40 karakter (örnek: Maksum, İlk üç nota)" },
};

const ARACLAR = [
  {
    type: "function",
    name: "adimi_tamamla",
    description: "Öğrenci şu anki alıştırmanın başarı ölçütünü sağladıysa (telefon raporuna ya da kamerada gördüğün duruşa göre) sıradaki alıştırmaya geçer. Çıktıda sıradaki alıştırma gelir.",
    parameters: { type: "object", properties: {} },
  },
  {
    type: "function",
    name: "dinle",
    description: "Sen çal: öğrenci tek başına çalar, telefon dinler. Uygulama metronomla bir ölçü sayar, öğrenci alıştırmayı çalar, bitince telefonun ölçümü '(Telefon raporu)' olarak sana gelir. Çağırmadan önce 'şimdi tek başına' de; çağırdıktan sonra sus ve raporu bekle. Desen ya da notalar verirsen öğrenci onu çalar ve telefon onu ölçer.",
    parameters: {
      type: "object",
      properties: {
        tempo: { type: "number", description: "Vuruş/dakika (30-200). Boşsa alıştırmanın temposu; öğrenci zorlanıyorsa düşür." },
        tekrar: { type: "number", description: "Alıştırma art arda kaç kez çalınsın (1-4), varsayılan 1" },
        ...ALISTIRMA_ALANLARI,
      },
    },
  },
  {
    type: "function",
    name: "ornek_cal",
    description: "Göster: alıştırmanın doğru hâlini telefondan çalar, ekranda imleç notaları ya da vuruşları tek tek gösterir. Önce 'önce ben çalayım, ekrandan izle' de, sonra çağır ve sus; çalma bitince sonucu gelir. Desen ya da notalar verirsen uygulama onu ekranda 'Hocanın alıştırması' olarak açar ve çalar.",
    parameters: {
      type: "object",
      properties: {
        tempo: { type: "number", description: "Vuruş/dakika; boşsa alıştırmanın temposu" },
        tekrar: { type: "number", description: "Kaç tur (1-4), varsayılan 1" },
        ...ALISTIRMA_ALANLARI,
      },
    },
  },
  {
    type: "function",
    name: "birlikte_cal",
    description: "Birlikte çal: uygulama bir ölçü sayar, senin çalışını (rehber ses) çalar ve ekranda imleci ilerletir; öğrenci aynı anda seninle çalar. Telefon bu turda ölçmez; kamerada öğrencinin eline bakabilirsin. Gösterdikten sonra, öğrenci tek başına çalmadan önce kullan. Önce 'şimdi birlikte, yavaşça' de, sonra çağır ve sus; bitince sonucu gelir.",
    parameters: {
      type: "object",
      properties: {
        tempo: { type: "number", description: "Vuruş/dakika; boşsa alıştırmanın temposu. Yeni alıştırmada beşte bir kadar yavaş ver." },
        tekrar: { type: "number", description: "Kaç tur (1-4), varsayılan 2" },
        ...ALISTIRMA_ALANLARI,
      },
    },
  },
  {
    type: "function",
    name: "metronom",
    description: "Telefondaki metronomu açar, kapatır ya da temposunu değiştirir.",
    parameters: { type: "object", properties: { acik: { type: "boolean" }, tempo: { type: "number", description: "Vuruş/dakika (30-200)" } }, required: ["acik"] },
  },
  {
    type: "function",
    name: "ekrana_yaz",
    description: "Kısa bir notu (akor adı, parmak numarası, tempo, ipucu) telefon ekranında gösterir.",
    parameters: { type: "object", properties: { metin: { type: "string", description: "En çok 80 karakter" } }, required: ["metin"] },
  },
  {
    type: "function",
    name: "yakin_cekim_iste",
    description: "Parmak, el ya da bilek konumunu yakından görmen gerekiyorsa telefondan net bir fotoğraf ister.",
    parameters: { type: "object", properties: { neden: { type: "string", description: "Neye bakacaksın, kısa" } }, required: ["neden"] },
  },
];
const VURUS_GOSTER = {
  type: "function",
  name: "vurus_goster",
  description: "Resimli vuruş rehberi: ekranda enstrümanın çizimi üstünde bu vuruşun yerini, hangi eli ve elin neresiyle (düz parmaklar, yüzük parmağı, avuç) vurulduğunu gösterir, el o yere gider ve vuruşun sesi birkaç kez yavaşça çalar; altında tarifi yazar. Bir vuruşu ilk kez öğretirken ya da öğrenci nereye, hangi elle vurduğunu sorduğunda kullan; yeri ve eli yalnız sözle anlatma. Önce 'bak, şöyle' gibi tek kısa cümle söyle, sonra çağır ve sus; gösterim bitince sonucu gelir.",
  parameters: {
    type: "object",
    properties: {
      vurus: { type: "string", enum: ["D", "T", "K", "S", "H"], description: "Vuruş harfi: D düm (bas), T tek, K ka, S şak, H zil (enstrümanda olan)" },
      tekrar: { type: "number", description: "Sesi kaç kez çalınsın (1-6), varsayılan 3" },
    },
    required: ["vurus"],
  },
};
const HATIRLA = {
  type: "function",
  name: "hatirla",
  description: "Öğrenci hakkında sonraki derslerde işe yarayacak kalıcı bir müzik bilgisini (hedefi, sevdiği tür, solak mı, zorlandığı ya da iyi gittiği teknik) öğrencinin telefonuna kısa bir not olarak kaydeder. Sağlık, din, siyaset, kimlik ya da kişisel bilgi yazma.",
  parameters: { type: "object", properties: { not: { type: "string", description: "Tek cümle, en çok 120 karakter. Örnek: Bare akorlarda zorlanıyor." } }, required: ["not"] },
};

function oturumAyari(ders, enst, adim, devam, ayar, ek = {}) {
  const araclar = ders.puansiz
    ? ARACLAR.filter((x) => x.name !== "dinle").map((x) => x.name === "adimi_tamamla" ? { ...x, description: "Öğrenci hazır olduğunu söylediğinde sıradaki alıştırmaya geçer." } : x)
    : ARACLAR;
  const s = {
    type: "realtime",
    instructions: talimat(ders, enst, adim, devam, ek),
    output_modalities: ["audio"],
    audio: { input: { format: { type: "audio/pcm", rate: 16000 }, transcription: null } },
    tools: [...araclar.filter((x) => ek.kamera !== false || ek.kameraAc || x.name !== "yakin_cekim_iste"), ...(ek.hatirla ? [HATIRLA] : []), ...(ek.rehber && enst && enst.dinleme === "vurmali" ? [VURUS_GOSTER] : [])],
    tool_choice: "auto",
  };
  if (ayar.ses) s.audio.output = { voice: ayar.ses };
  return { type: "session.update", session: s };
}

// Eski ders, tanışma ve serbest oturumlar ek kaynağa bağlı değildir.
// Yeni derste yalnız kimliği doğrulanmış çalgının dosyasını oku.
async function oturumDersi(ic, id, dersId) {
  const eski = ic.enst.get(id);
  const d = ic.ders.get(dersId);
  if (eski && d?.enstruman === id) return { enst: eski, ders: d };
  if (!eski && !calgiKimligi(id)) return null;

  const kurs = typeof dersId === "string" && dersId.startsWith(id + "-") && /^[1-9]\d*$/.test(dersId.slice(id.length + 1));
  const ek = !eski || (kurs && eski.katman !== "tam") ? await ekKatalog() : null;
  const enst = eski || ek.enstrumanlar.find((e) => e.id === id);
  if (!enst) return null;
  if (ek && kurs) {
    const paket = await ekDersler(ek, id);
    const ders = paket?.dersler.find((d) => d.id === dersId);
    if (ders) return { enst, ders: { ...ders, puansiz: true } };
  }

  const ders = dersId?.startsWith("tanis-")
    ? { id: dersId, tur: "tanis", baslik: `${enst.ad} ile tanış`, adimlar: [] }
    : { id: `serbest-${enst.id}`, tur: "serbest", baslik: "Serbest çalışma", adimlar: [] };
  if (!eski) ders.puansiz = true;
  return { enst, ders };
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
      if (yol === "/api/panel-ozet" && req.method === "GET") return await panelOzet(req, env, url);
      if (yol === "/api/sayac" && req.method === "POST") return await acilisSay(req, env, url);
      if (yol === "/api/sil" && req.method === "POST") return await verileriSil(req, env);
      if (yol === "/api/bildir" && req.method === "POST") return await bildirimAl(req, env);
      if (yol === "/api/odeme/revenuecat" && req.method === "POST") return await revenuecatAl(req, env, ctx);
      if (req.method === "GET" && yol === "/api/katalog-ek") return ekIcerikVer();
      if (req.method === "GET" && yol.startsWith("/api/dersler/")) return ekIcerikVer(yol.slice("/api/dersler/".length));
      if (yol === "/api/katalog") {
        const ic = await icerik();
        return json({ enstrumanlar: ic.enstrumanlar, dersler: ic.dersler });
      }
      if (yol === "/api/saglik") return json({ ok: true, surum: SURUM });
      if (yol === "/api/ceviri" || yol.startsWith("/api/ceviri/")) return await ceviriVer(env, yol.slice("/api/ceviri/".length));
      if (yol === "/" || yol === "/index.html") return await tanitim(env, sayfaDili(req.headers.get("Accept-Language")), true);
      if (SAYFA_DILLERI.includes(yol.slice(1).replace(/\/$/, ""))) return await tanitim(env, yol.slice(1, 3));
      if (yol === "/destek" || yol === "/support") return destekSayfasi(yol === "/support", !!(await merkez(env).ayarlar()).yasal_acik);
      if (YASAL[yol]) return await yasalSayfa(env, yol);
      if (yol === "/robots.txt") return new Response(`User-agent: *\nDisallow: /api/\nDisallow: /yonetim\nSitemap: ${ALAN}/sitemap.xml\n`, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
      if (yol === "/sitemap.xml") return siteHaritasi(!!(await merkez(env).ayarlar()).yasal_acik);
      if (yol.startsWith("/yonetim")) return await yonetim(req, env, url, ctx);
      return await statik(env, yol, yerelMi(url));
    } catch (e) {
      console.log("hata", yol, String((e && e.stack) || e));
      return json({ ok: false, hata: "Sunucu hatası" }, 500);
    }
  },
  async scheduled(olay, env, ctx) {
    // Saklama süreleri: saatte bir temizlik (gizlilik metniyle aynı tutulur).
    if (new Date(olay.scheduledTime).getUTCMinutes() === 7) {
      const simdi = Date.now();
      ctx.waitUntil(
        env.DB.batch([
          env.DB.prepare("DELETE FROM oturum WHERE basla < ?").bind(simdi - 180 * 86400e3),
          env.DB.prepare("DELETE FROM ip_gun WHERE gun < ?").bind(gun(simdi - 2 * 86400e3)),
          env.DB.prepare("DELETE FROM panel_sayac WHERE gun < ?").bind(gun(simdi - 730 * 86400e3)),
          env.DB.prepare("DELETE FROM panel_adim WHERE gun < ?").bind(gun(simdi - 730 * 86400e3)),
          env.DB.prepare("DELETE FROM kayit WHERE zaman < ? AND tur NOT IN ('uzun_test', 'oz_test')").bind(simdi - 30 * 86400e3),
          env.DB.prepare("DELETE FROM cihaz WHERE son < ? AND plan = 'ucretsiz'").bind(simdi - 365 * 86400e3),
          env.DB.prepare("DELETE FROM paket WHERE bitis IS NOT NULL AND bitis < ?").bind(simdi - 30 * 86400e3),
          // Satın alma kayıtları: gizlilik metnindeki gibi en çok 10 yıl; dakikası biten paketler de.
          env.DB.prepare("DELETE FROM odeme WHERE zaman < ?").bind(simdi - 3653 * 86400e3),
          env.DB.prepare("DELETE FROM paket WHERE harcanan >= sn AND zaman < ?").bind(simdi - 3653 * 86400e3),
        ])
      );
    }
    if (new Date(olay.scheduledTime).getUTCMinutes() === 7) ctx.waitUntil(env.DB.prepare("DELETE FROM panel_adim_ayrim WHERE gun < ?").bind(gun(Date.now() - 730 * 86400e3)).run().catch(() => {}));
    // Anahtarda kalan bütçe: ücretsiz denemelerin durması ve Vardan paneli bunu okur.
    if (new Date(olay.scheduledTime).getUTCMinutes() % 10 === 3) ctx.waitUntil(merkez(env).anahtarDurumu().catch(() => {}));
    // Google onaylayınca uygulama kendiliğinden yayına girer.
    if (new Date(olay.scheduledTime).getUTCMinutes() % 10 === 6) ctx.waitUntil(playYayini(env).catch((e) => console.log("play", String(e))));
    // Yönetim kanalı: D1'deki 'iste' kayıtlarını işler (öz test, uzun test, ayar).
    const r = await env.DB.prepare("SELECT rowid, veri FROM kayit WHERE tur = 'iste' AND zaman > ? ORDER BY zaman LIMIT 3").bind(Date.now() - 3600e3).all();
    for (const satir of r.results || []) {
      await env.DB.prepare("UPDATE kayit SET tur = 'islendi' WHERE rowid = ?").bind(satir.rowid).run();
      let istek = {};
      try { istek = JSON.parse(satir.veri); } catch {}
      const hata = (e) => ({ ok: false, hata: String((e && e.stack) || e).slice(0, 600) });
      if (istek.is === "oz_test") ctx.waitUntil(ozTest(env, istek).catch(hata).then((s) => kaydet(env, "oz_test", { ...s, etiket: istek.etiket || null })));
      if (istek.is === "uzun_test") ctx.waitUntil(uzunTest(env, istek).catch(hata).then((s) => kaydet(env, "uzun_test", { ...s, etiket: istek.etiket || null })));
      if (istek.is === "ceviri") ctx.waitUntil(ceviriYap(env, istek).catch(hata).then((s) => kaydet(env, "ceviri", { ...s, dil: istek.dil, parca: istek.parca })));
      if (istek.is === "ayar") ctx.waitUntil(merkez(env).ayarKaydet(istek.ayar || {}).then((a) => kaydet(env, "ayar", a)));
      if (istek.is === "anahtar_durumu") ctx.waitUntil(merkez(env).anahtarDurumu().then((a) => kaydet(env, "anahtar_durumu", a)));
      if (istek.is === "rc_test" && cihazMi(istek.cihaz)) ctx.waitUntil(rcTest(env, istek.cihaz).then((s) => kaydet(env, "rc_test", s)));
      if (istek.is === "durum" && cihazMi(istek.cihaz)) ctx.waitUntil(merkez(env).cihazDurumu(istek.cihaz).then((d) => kaydet(env, "durum", { cihaz: istek.cihaz.slice(0, 8), ...d })));
      if (istek.is === "play_test" && /^[\w.]{3,80}$/.test(istek.paket || "")) ctx.waitUntil(playSayfasi(istek.paket).catch(hata).then((s) => kaydet(env, "play_test", { paket: istek.paket, ...s })));
      // Sitenin kendi yollarını içeriden dener (dışarıdan erişilemeyen ortamda doğrulama için); yönetim yolları hariç.
      if (istek.is === "yol_test" && /^\/[\w\/.?=&%-]*$/.test(istek.yol || "") && !String(istek.yol).startsWith("/yonetim")) ctx.waitUntil(yolTest(env, ctx, istek).then((s) => kaydet(env, "yol_test", s)));
    }
  },
};
export default ana;

async function yolTest(env, ctx, istek) {
  const r = await ana.fetch(new Request(ALAN + istek.yol), env, ctx);
  const govde = r.status === 200 ? await r.text() : "";
  return { yol: istek.yol, durum: r.status, baslik: (govde.match(/<title>([^<]*)/) || [])[1] || null, boyut: govde.length, icerir: istek.ara ? govde.includes(String(istek.ara)) : null };
}

// ---------- mağaza yayını ----------
const PLAY = "https://play.google.com/store/apps/details?id=";
const PLAY_PAKET = "com.vardan.enstruman";
/** Google Play sayfası açık mı: yayındaki uygulamada 200, yayında olmayanda 404 döner. */
async function playSayfasi(paket) {
  const r = await fetch(PLAY + encodeURIComponent(paket), { redirect: "manual", signal: AbortSignal.timeout(15_000) });
  return { durum: r.status, acik: r.status === 200 && (await r.text()).includes(paket) };
}
/** Android satışı açıldı ama uygulama Play'de henüz görünmüyorsa sayfasına bakar; açıldıysa site Play'e bağlanır ve Android'den gelenler için inceleme süresi biter (hakAyarlari). */
async function playYayini(env) {
  const a = await merkez(env).ayarlar();
  if (!a.satis_acik || !a.satis_android || a.yayin_android || !(await playSayfasi(PLAY_PAKET)).acik) return;
  await merkez(env).ayarKaydet({ yayin_android: 1 });
  await kaydet(env, "yayin", { android: "yayında" });
}

// ---------- site ----------
const SITE_CSP = "default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; font-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";
const SITE_BASLIK = { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=300", "Content-Security-Policy": SITE_CSP, "X-Content-Type-Options": "nosniff", "Referrer-Policy": "strict-origin-when-cross-origin" };
// Tanıtım sayfası: web/sayfa/<dil>.html (araclar/site-uret.mjs üretir). "/" tarayıcının diline, "/<dil>" o dile gider.
const SAYFA_DILLERI = ["tr", "en", "es", "pt", "de", "fr", "it", "ja", "ko", "id"];
function sayfaDili(tercih) {
  const sirali = String(tercih || "")
    .toLowerCase()
    .split(",")
    .map((p) => {
      const [dil, q] = p.trim().split(/\s*;\s*q=/);
      return { dil: dil.split("-")[0], q: q === undefined ? 1 : Number(q) || 0 };
    })
    .sort((a, b) => b.q - a.q);
  const bulunan = sirali.find((t) => t.q > 0 && SAYFA_DILLERI.includes(t.dil));
  return bulunan ? bulunan.dil : "en";
}
async function tanitim(env, dil, kok = false) {
  const ayar = await merkez(env).ayarlar();
  const r = await fetch(`${KAYNAK}/web/sayfa/${dil}.html`, { cf: { cacheTtl: 60, cacheEverything: true } }).catch(() => null);
  if (!r || !r.ok) return tanitimSayfasi(!!ayar.yasal_acik);
  // Mağaza düğmesi yalnız o mağazada yayındayken; değilse "Yakında".
  const ios = !!ayar.yayin_ios;
  const play = !!ayar.yayin_android;
  const goster = { ios, play, yakinda: !ios && !play, "ios-yakinda": !ios && play, "play-yakinda": ios && !play };
  const govde = (await r.text()).replace(/<!--([a-z-]+)-->([\s\S]*?)<!--\/\1-->/g, (_, ad, ic) => (goster[ad] ? ic : ""));
  return new Response(govde, { headers: { ...SITE_BASLIK, "Content-Language": dil, ...(kok ? { Vary: "Accept-Language" } : {}) } });
}
function siteHaritasi(yasal) {
  const yollar = [...SAYFA_DILLERI, "destek", "support", ...(yasal ? Object.keys(YASAL).map((y) => y.slice(1)) : [])];
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${yollar.map((y) => `<url><loc>${ALAN}/${y}</loc></url>`).join("\n")}\n</urlset>\n`,
    { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" } }
  );
}
function siteSayfasi(baslik, govde, dil = "tr") {
  return new Response(
    `<!doctype html><html lang="${dil}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${kacis(baslik)}</title>
<style>body{font:17px/1.55 system-ui,-apple-system,Segoe UI,sans-serif;max-width:680px;margin:0 auto;padding:40px 22px;background:#FFFEF9;color:#102E28}h1{font-size:30px;line-height:1.2;margin:0 0 12px}p{margin:0 0 14px}a{color:#216136}.kucuk{color:#596C65;font-size:14px}.marka{display:inline-flex;align-items:center;gap:11px;margin-bottom:34px;color:#102E28;font-weight:800;font-size:19px;text-decoration:none}.marka img{border-radius:12px}</style></head><body><a class="marka" href="/"><img src="/simge.svg" alt="" width="42" height="42">${dil === "tr" ? URUN : URUN_EN}</a>${govde}</body></html>`,
    { headers: SITE_BASLIK }
  );
}
// Yedek: tanıtım sayfası dosyası okunamazsa.
function tanitimSayfasi(yasal) {
  const yasalBag = yasal ? ` · <a href="/gizlilik">Gizlilik</a> · <a href="/kosullar">Kullanım koşulları</a> · <a href="/privacy">Privacy</a> · <a href="/terms">Terms</a>` : "";
  return siteSayfasi(
    `${URUN}: canlı yapay zekâ müzik hocası`,
    `<h1>${URUN}</h1>
<p>Canlı yapay zekâ müzik hocası. Gitar, bas gitar, piyano, keman, ukulele ve bağlama: telefonun notalarını dinler, hocan seni kameradan görür ve konuşarak düzeltir. Dünyanın 130 enstrümanını tanı.</p>
<p><b>${URUN_EN}</b>: a live AI music teacher. Your phone listens to every note, your teacher watches through the camera and coaches you by voice, in your language.</p>
<p class="kucuk"><a href="/destek">Destek</a> · <a href="/support">Support</a>${yasalBag}</p>
<p class="kucuk">Vardan Endüstriyel Üretim Yapı ve Enerji Ticaret Limited Şirketi, Konya Teknokent firmasıdır.<br>Selçuk Üniversitesi Teknoloji Geliştirme Bölgesi TGB1 Alanı, Akademi Mah. Gürbulut Sok. No: 67, Konya Teknokent Binası A1 Blok, Ofis No: A-B01/T, Selçuklu / Konya</p>`
  );
}
function destekSayfasi(en, yasal) {
  return en
    ? siteSayfasi(`${URUN_EN} support`, `<h1>Support</h1><p>Questions, feedback and data deletion requests: <a href="mailto:info@vardan.systems">info@vardan.systems</a>.</p><p>You can delete your lesson data in the app: Settings → Delete my data. Subscriptions are managed and cancelled in your App Store or Google Play subscription settings.</p>${yasal ? `<p class="kucuk"><a href="/privacy">Privacy policy</a> · <a href="/terms">Terms of use</a></p>` : ""}<p class="kucuk">Vardan Endüstriyel Üretim Yapı ve Enerji Ticaret Limited Şirketi is a Konya Teknokent (technology park) company.<br>Selçuk Üniversitesi Teknoloji Geliştirme Bölgesi TGB1 Alanı, Akademi Mah. Gürbulut Sok. No: 67, Konya Teknokent Binası A1 Blok, Ofis No: A-B01/T, Selçuklu / Konya, Türkiye</p>`, "en")
    : siteSayfasi(`${URUN} destek`, `<h1>Destek</h1><p>Soru, öneri ve veri silme istekleri için: <a href="mailto:info@vardan.systems">info@vardan.systems</a>.</p><p>Ders verilerini uygulamada Ayarlar → Verilerimi sil ile silebilirsin. Abonelik, App Store ya da Google Play abonelik ayarlarından yönetilir ve iptal edilir.</p>${yasal ? `<p class="kucuk"><a href="/gizlilik">Gizlilik ve KVKK aydınlatma metni</a> · <a href="/kosullar">Kullanım koşulları</a></p>` : ""}<p class="kucuk">Vardan Endüstriyel Üretim Yapı ve Enerji Ticaret Limited Şirketi, Konya Teknokent firmasıdır.<br>Selçuk Üniversitesi Teknoloji Geliştirme Bölgesi TGB1 Alanı, Akademi Mah. Gürbulut Sok. No: 67, Konya Teknokent Binası A1 Blok, Ofis No: A-B01/T, Selçuklu / Konya</p>`);
}
// Yasal sayfalar daldaki web/yasal/*.html dosyalarıdır; yalnız yasal_acik=1 iken yayında (MK-019).
const YASAL = { "/gizlilik": "gizlilik", "/privacy": "privacy", "/kosullar": "kosullar", "/terms": "terms" };
async function yasalSayfa(env, yol) {
  if (!(await merkez(env).ayarlar()).yasal_acik) return new Response("Bulunamadı", { status: 404 });
  const r = await fetch(`${KAYNAK}/web/yasal/${YASAL[yol]}.html`, { cf: { cacheTtl: 60, cacheEverything: true } });
  if (!r.ok) return new Response("Bulunamadı", { status: 404 });
  return new Response(r.body, { status: 200, headers: SITE_BASLIK });
}
async function statik(env, yol, yerel = false) {
  if (!/^\/[a-z0-9._\-/]+$/i.test(yol) || yol.includes("..") || (!yerel && !acikMi(yol))) return new Response("Bulunamadı", { status: 404 });
  const uz = yol.slice(yol.lastIndexOf("."));
  const tur = TURLER[uz];
  if (!tur) return new Response("Bulunamadı", { status: 404 });
  const r = await fetch(KAYNAK + "/web" + yol, { cf: { cacheTtl: 60, cacheEverything: true } });
  if (!r.ok) return new Response("Bulunamadı", { status: 404 });
  return new Response(r.body, { status: 200, headers: { "Content-Type": tur, "Cache-Control": SAKLAMA[uz] || "public, max-age=300", "X-Content-Type-Options": "nosniff", ...CORS } });
}

// ---------- cihaz durumu, bildirim, veri silme ----------
async function ipKimligi(req, env) {
  const ip = req.headers.get("CF-Connecting-IP") || "yok";
  // IP adresi saklanmaz, yalnız tuzlu özeti günlük sayaçta kullanılır.
  return hex16((env.YONETIM_KODU || "enstruman") + "|" + ip + "|" + gun());
}

async function durum(req, env, url, ctx) {
  const cihaz = url.searchParams.get("cihaz") || "";
  if (!cihazMi(cihaz)) return json({ ok: false, hata: "cihaz" }, 400);
  const ayar = await merkez(env).ayarlar();
  const yokla = url.searchParams.get("yokla") === "1", soruldu = yokla && !!ayar.satis_acik;
  if (soruldu) await rcEsitle(env, cihaz, true).catch((e) => console.log("rc", String(e)));
  const { plan_gecti, ...d } = await merkez(env).cihazDurumu(cihaz, (req.cf && req.cf.country) || "", magazaPlatformu(req), soruldu);
  if (ayar.adim_say) d.adim_say = 1;
  // Ağın bugünkü ücretsiz süresi dolduysa uygulama bunu derse girmeden söyler. Abone ve ek dakikası olan etkilenmez.
  if (d.plan === "ucretsiz" && !d.paket_sn && d.kalan_sn >= 15 && d.servis_neden !== "kurulum") {
    if (await merkez(env).agDolu(await ipKimligi(req, env), magazaPlatformu(req))) d.ag_dolu = true;
    if (d.ag_dolu || d.servis_neden === "yogun") d.satin_alinca = await merkez(env).odeyeneAcik(null, magazaPlatformu(req));
  }
  if (plan_gecti && !yokla) ctx.waitUntil(rcEsitle(env, cihaz).catch((e) => console.log("rc", String(e))));
  return json({ ok: true, surum: SURUM, ...d });
}

// ---------- Vardan paneli: günlük kullanım özeti ----------
// Yalnız toplu sayılar (cihaz kimliği, IP, ad ya da metin yok); yalnız panel_ip okur, başkasına 404. Ders sayıları gizlilik
// metnindeki ders kayıtlarından (180 gün, amaç: maliyetin izlenmesi); aktif ve yeni kimliksiz açılış sayacından (panel_sayac,
// Mirac 21 Ara 20.13 UTC kararı, gizlilik metninde "Günlük açılış sayısı"). Sayaçtan önceki günlerde aktif/yeni null.
// Hesap yok, kayit alanı yok. Ekip denemeleri ayrılamıyor: ekip_dahil true. Sunucu içi öz testler sayılmaz.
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

const PANEL_BAS = "2026-12-21"; // ölçümün ilk günü (Türkiye günü)
const SAYAC_BAS = "2026-12-22"; // açılış sayacının ilk tam günü (Türkiye günü); sayacı gönderen uygulama sürümü bundan sonra çıkar
const SAYAC_PLATFORM = ["ios", "android"];

// Kimliksiz günlük açılış sayacı: uygulama Türkiye gününde bir kez {p: platform, y: bu cihazda ilk açılış mı} gönderir.
// İstekte cihaz kimliği yoktur; yalnız gün × platform toplamı artar, IP ya da başka bir şey saklanmaz.
// Uygulama 1.0.0 (4) ve sonrası aynı yolla {p, a: adım} gönderir: canlı hocaya giden yolda ulaşılan adım (Mirac 23 Ara 09.06 UTC
// kararı, gizlilik metninde "Canlı hocaya giden adımlar"). Kurulum başına bir kez; hocanın bağlandığı oturum tablosundan bellidir.
const HOCA_ADIMI = ["onay", "mikrofon", "mikrofon_yok"];
// Yalnız adim_say açıkken sayılan adımlar; "tavan" (ücretsiz ders bugün dolu) telefondan gelmez, sunucu sayar.
const EK_ADIM = ["basla", "secim", "baglanamadi", "sure_bitti", "teklif", "urun_yok", "satin_al", "vazgec", "alim_hata"];
/** Adımın günlük toplamı ve dis / biz / robot ayrımı. Ayrım tablosu yoksa yalnız toplam tutulur. */
async function adimYaz(env, p, adim, sinif) {
  await env.DB.prepare("INSERT INTO panel_adim (gun, platform, adim, sayi) VALUES (?, ?, ?, 1) ON CONFLICT (gun, platform, adim) DO UPDATE SET sayi = sayi + 1").bind(gun(), p, adim).run();
  if (!sinif) return;
  await env.DB.prepare("INSERT INTO panel_adim_ayrim (gun, platform, adim, sinif, sayi) VALUES (?, ?, ?, ?, 1) ON CONFLICT (gun, platform, adim, sinif) DO UPDATE SET sayi = sayi + 1")
    .bind(gun(), p, adim, sinif)
    .run()
    .catch((e) => console.log("adim ayrim", String(e)));
}
/** Gün, platform ve adım başına toplam ile ayrımı; ayrımı tutulmamış satırda dis, biz ve robot null. */
async function adimOku(env, ilk) {
  const q = (sql) => env.DB.prepare(sql).bind(ilk).all().then((r) => r.results || []).catch(() => []);
  const [toplam, ayrim] = await Promise.all([
    q("SELECT gun, platform, adim, sayi FROM panel_adim WHERE gun >= ? ORDER BY gun, platform, adim"),
    q("SELECT gun, platform, adim, sinif, sayi FROM panel_adim_ayrim WHERE gun >= ?"),
  ]);
  return toplam.map((r) => {
    const a = ayrim.filter((x) => x.gun === r.gun && x.platform === r.platform && x.adim === r.adim);
    return { ...r, ...Object.fromEntries(["dis", "biz", "robot"].map((s) => [s, a.length ? a.find((x) => x.sinif === s)?.sayi || 0 : null])) };
  });
}
async function acilisSay(req, env, url) {
  if (!uygulamadanMi(req, url)) return json({ ok: false }, 403);
  const g = await req.json().catch(() => null);
  const p = g && SAYAC_PLATFORM.includes(g.p) ? g.p : null;
  if (!p) return json({ ok: false }, 400);
  if (g.a != null) {
    const acik = !!+(await merkez(env).ayarlar()).adim_say;
    if (!HOCA_ADIMI.includes(g.a) && !(acik && EK_ADIM.includes(g.a))) return json({ ok: false }, 400);
    // Ayrım da yalnız sayaç açıkken tutulur; kapalıyken HOCA_ADIMI eskisi gibi yalnız toplam olarak sayılır.
    await adimYaz(env, p, g.a, acik ? await ayrimSinifi(req, env) : null);
    return json({ ok: true });
  }
  const yeni = g.y === 1 || g.y === true ? 1 : 0;
  await env.DB.prepare("INSERT INTO panel_sayac (gun, platform, aktif, yeni) VALUES (?, ?, 1, ?) ON CONFLICT (gun, platform) DO UPDATE SET aktif = aktif + 1, yeni = yeni + excluded.yeni")
    .bind(gun(), p, yeni)
    .run();
  await ayrimYaz(env, gun(), p, await ayrimSinifi(req, env), 1, yeni);
  return json({ ok: true });
}
const PANEL_ENST = [["gitar", "Gitar"], ["bas-gitar", "Bas gitar"], ["piyano", "Piyano"], ["keman", "Keman"], ["ukulele", "Ukulele"], ["baglama", "Bağlama"], ["darbuka", "Darbuka"]];
const panelAnahtar = (id) => `canli_${id.replace(/-/g, "_")}`;

async function panelOzet(req, env, url) {
  const ayar = await merkez(env).ayarlar();
  const izinli = String(ayar.panel_ip || "").split(",").map((x) => x.trim()).filter((x) => /^\d{1,3}(\.\d{1,3}){3}$/.test(x));
  // Yerel denemede istemci adresi ?_ip= ile taklit edilir (yalnız 127.0.0.1).
  const ip = yerelMi(url) && url.searchParams.has("_ip") ? url.searchParams.get("_ip") : req.headers.get("CF-Connecting-IP") || "";
  if (!izinli.includes(ip)) return new Response("Not found", { status: 404 });
  const simdi = Date.now();
  const bugun = gun(simdi);
  const ilk = [gun(simdi - 34 * 86400e3), PANEL_BAS].sort()[1];
  const bas = Date.parse(`${ilk}T00:00:00+03:00`);
  const kosul = "basla >= ? AND sure_sn > 0 AND (platform IS NULL OR platform != 'oztest') AND cihaz NOT LIKE 'oztest-%'";
  const gunSec = "date(basla / 1000 + 10800, 'unixepoch') AS gun";
  const say = "COUNT(*) AS adet, COUNT(DISTINCT cihaz) AS kisi, SUM(sure_sn) AS sn";
  const bilinen = PANEL_ENST.map(([id]) => `'${id}'`).join(",");
  const [toplam, enst, diger, sayac] = (
    await env.DB.batch([
      env.DB.prepare(`SELECT ${gunSec}, ${say} FROM oturum WHERE ${kosul} GROUP BY 1`).bind(bas),
      env.DB.prepare(`SELECT ${gunSec}, enstruman, ${say} FROM oturum WHERE ${kosul} AND enstruman IN (${bilinen}) GROUP BY 1, 2`).bind(bas),
      env.DB.prepare(`SELECT ${gunSec}, ${say} FROM oturum WHERE ${kosul} AND (enstruman IS NULL OR enstruman NOT IN (${bilinen})) GROUP BY 1`).bind(bas),
      env.DB.prepare("SELECT gun, platform, aktif, yeni FROM panel_sayac WHERE gun >= ?").bind(ilk),
    ])
  ).map((r) => r.results || []);
  const satir = (r) => ({ kisi: r ? r.kisi : 0, adet: r ? r.adet : 0, dakika: r ? Math.round((r.sn || 0) / 6) / 10 : 0 });
  const gunler = [];
  for (let t = bas; gun(t) <= bugun; t += 86400e3) {
    const g = gun(t);
    const kullanim = { canli_ders: satir(toplam.find((r) => r.gun === g)) };
    for (const [id] of PANEL_ENST) kullanim[panelAnahtar(id)] = satir(enst.find((r) => r.gun === g && r.enstruman === id));
    kullanim.canli_diger = satir(diger.find((r) => r.gun === g));
    // Sayaçtan önceki gün ölçülmedi (null); sayaçla birlikte 0 ölçülmüş sıfırdır.
    const gs = sayac.filter((r) => r.gun === g);
    const olculdu = g >= SAYAC_BAS || gs.length > 0;
    const sayi = (alan) => (olculdu ? Object.fromEntries(SAYAC_PLATFORM.map((p) => [p, (gs.find((r) => r.platform === p) || {})[alan] || 0])) : null);
    gunler.push({ gun: g, aktif: sayi("aktif"), yeni: sayi("yeni"), kullanim });
  }
  const ayrim = await ayrimOku(env, ilk);
  return json({
    v: 2,
    ayrim_bas: AYRIM_BAS,
    olcum_ts: simdi,
    olcum_bas: PANEL_BAS,
    ekip_dahil: true,
    // Canlı hocanın OpenRouter anahtarı: sınır dolunca hoca herkese kapanır. Ölçüm yoksa null.
    butce: await merkez(env).butce(),
    gunler: gunler.map((x) => ({ ...x, ayrim: ayrim(x.gun) })),
    adimlar: await adimOku(env, ilk), // canlı hocaya ve satın almaya giden adımlar
    adlar: { canli_ders: "Canlı ders (toplam)", ...Object.fromEntries(PANEL_ENST.map(([id, ad]) => [panelAnahtar(id), `Canlı ders: ${ad}`])), canli_diger: "Canlı ders: diğer enstrümanlar" },
  });
}

// "Hocayı bildir": uygulama içinden gelen yapay zekâ içerik bildirimi (Google Play kuralı). 30 gün saklanır.
async function bildirimAl(req, env) {
  const g = (await req.json().catch(() => null)) || {};
  const cihaz = String(g.cihaz || "");
  if (!cihazMi(cihaz)) return json({ ok: false }, 400);
  const neden = ["uygunsuz", "yanlis", "teknik", "diger"].includes(g.neden) ? g.neden : "diger";
  const notlar = (Array.isArray(g.notlar) ? g.notlar : []).slice(-8).map((n) => ({ t: +n.t || 0, metin: String(n.metin || "").slice(0, 300) }));
  const son = await env.DB.prepare("SELECT id, model, basla FROM oturum WHERE cihaz = ? ORDER BY basla DESC LIMIT 1").bind(cihaz).first().catch(() => null);
  await kaydet(env, "bildirim", {
    cihaz, neden, not: String(g.not || "").slice(0, 500), ders: g.ders ? String(g.ders).slice(0, 60) : null, adim: Number.isInteger(g.adim) ? g.adim : null,
    notlar, oturum: son ? { id: son.id, model: son.model, basla: son.basla } : null, platform: String(g.platform || "").slice(0, 12), surum: String(g.surum || "").slice(0, 12),
  });
  return json({ ok: true });
}

async function verileriSil(req, env) {
  const g = (await req.json().catch(() => null)) || {};
  const cihaz = String(g.cihaz || "");
  if (!cihazMi(cihaz)) return json({ ok: false }, 400);
  // Ücretsiz süreyi sıfırlamaya yol açmaması için kullanım sayısı tutulur; ders kayıtları silinir.
  await env.DB.batch([
    env.DB.prepare("UPDATE oturum SET cihaz = 'silindi', ders = NULL WHERE cihaz = ?").bind(cihaz),
    env.DB.prepare("UPDATE cihaz SET platform = NULL, son = ? WHERE id = ?").bind(Date.now(), cihaz),
    env.DB.prepare("DELETE FROM kayit WHERE tur = 'bildirim' AND json_extract(veri, '$.cihaz') = ?").bind(cihaz),
  ]);
  return json({ ok: true });
}

// ---------- RevenueCat: abonelik ve ek dakika ----------
const RC_API = "https://api.revenuecat.com/v1/subscribers/";
const RC_ARALIK_MS = 3000;
const RC_BEKLE_MS = 8000;
const YENILEME_PAYI_MS = 6 * 3600e3;
const PLANLAR = ["usta", "hoca"]; // yetki kimlikleri; Usta, Hoca'dan önce gelir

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

// Abonelik dakikası mağaza bölgesine göre: Türkiye (TL) mağazası "tr", diğerleri "dis". Kaynak, aboneliğin ödendiği para birimi
// (RevenueCat bildiriminden, sunucu satın almayı doğruladıktan sonra odeme tablosuna yazar); uygulama da satarken buna bakar.
// Bildirimdeki country_code mağaza ülkesi değil kullanıcının son görüldüğü yerdir: dolarla ödeyen, Türkiye'ye gelince eksik
// dakika almasın. Ek dakika başka para birimiyle alınmış olabilir: önce abone olunan ürünün kaydına bakılır. Kayıt henüz yoksa
// isteğin geldiği ülke, o da bilinmiyorsa Türkiye sayılır.
async function bolgeBul(env, cihaz, ulke) {
  const kok = (alan) => `substr(${alan}, 1, instr(${alan} || ':', ':') - 1)`;
  const s = await env.DB.prepare(
    `SELECT o.para FROM odeme o LEFT JOIN cihaz c ON c.id = o.cihaz WHERE o.cihaz = ? AND o.para <> '' ORDER BY COALESCE(${kok("o.urun")} = ${kok("c.plan_urun")}, 0) DESC, o.zaman DESC LIMIT 1`
  ).bind(cihaz).first().catch(() => null);
  if (s) return s.para.toUpperCase() === "TRY" ? "tr" : "dis";
  const u = String(ulke || "").toUpperCase();
  if (/^[A-Z]{2}$/.test(u) && u !== "XX" && u !== "T1") return u === "TR" ? "tr" : "dis";
  return "tr";
}
function planDakika(a, plan, bolge) {
  const dis = bolge === "dis";
  return +(plan === "usta" ? (dis ? a.usta_dk_dis : a.usta_dk) : dis ? a.hoca_dk_dis : a.hoca_dk) || 0;
}

async function rcMusteri(ayar, cihaz) {
  const anahtar = ayar.rc_ios || ayar.rc_android;
  if (!anahtar) return null;
  // Yanıt gelmezse istek asılı kalmasın: alıcı ekranda bekler, bildirim yeniden gönderilsin diye hata döner.
  const r = await fetch(RC_API + encodeURIComponent(cihaz), { headers: { Authorization: "Bearer " + anahtar, Accept: "application/json" }, signal: AbortSignal.timeout(RC_BEKLE_MS) }).catch((e) => ({ status: String(e) }));
  if (!r.ok) {
    console.log("revenuecat", r.status);
    return null;
  }
  const j = await r.json().catch(() => null);
  return j && j.subscriber ? j.subscriber : null;
}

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
    sonuc[ad] = { http: r.status, yetki: ab ? Object.keys(ab.entitlements || {}) : null };
  }
  return sonuc;
}

// Google yenilemeyi dönem bittikten dakikalar, bazen saatler sonra bildirir; o arada RevenueCat yetkiyi boş gösterir. Yenilenmesi açık,
// ödeme sorunu görünmeyen aboneye 6 saat pay verilir ki ödeyen derssiz kalmasın (revenuecat.com/docs/customers/google-play-renewal-extensions).
function yenilemePayi(abone, urun) {
  const [, a] = Object.entries(abone.subscriptions || {}).find(([ad]) => ad.split(":")[0] === String(urun || "").split(":")[0]) || [];
  return a && a.store === "play_store" && !a.unsubscribe_detected_at && !a.billing_issues_detected_at && !a.refunded_at && !a.auto_resume_date ? YENILEME_PAYI_MS : 0;
}

function rcPlan(abone, simdi) {
  const ms = (t) => (t ? Date.parse(t) || 0 : 0);
  for (const plan of PLANLAR) {
    const y = abone.entitlements && abone.entitlements[plan];
    if (!y) continue;
    const suresiz = y.expires_date == null;
    const bitis = Math.max(ms(y.expires_date) + yenilemePayi(abone, y.product_identifier), ms(y.grace_period_expires_date));
    if (!suresiz && bitis <= simdi) continue;
    const bas = ms(y.purchase_date) || simdi;
    return { plan, bas, bitis: suresiz ? bas + 31 * 86400e3 : bitis, urun: y.product_identifier || null };
  }
  return null;
}

/** hemen: mağaza bildirimi geldi; cihaz az önce sorulmuş olsa da yeniden sorulur (o soru satın almadan önce yanıtlanmış olabilir). */
async function rcEsitle(env, cihaz, yeniOlabilir = false, hemen = false) {
  if (!cihazMi(cihaz)) return null;
  const simdi = Date.now();
  const k = await env.DB.prepare("UPDATE cihaz SET plan_olay_ms = ? WHERE id = ? AND COALESCE(plan_olay_ms, 0) <= ? RETURNING plan")
    .bind(simdi, cihaz, simdi - RC_ARALIK_MS).first();
  if (!k) {
    const kayitli = await env.DB.prepare("SELECT 1 AS v FROM cihaz WHERE id = ?").bind(cihaz).first();
    if (kayitli && !hemen) return { atlandi: true };
    if (!(kayitli || yeniOlabilir) || !(await merkez(env).rcIzin())) return null;
  }
  const abone = await rcMusteri(await merkez(env).ayarlar(), cihaz);
  if (!abone) return { hata: true };
  const p = rcPlan(abone, simdi);
  // plan_olay_ms: satırdaki planı veren ya da son başlayan sorunun zamanı. Bundan önce başlamış, yavaş dönen soru açık planı kapatmaz.
  if (p)
    await env.DB.prepare(
      "INSERT INTO cihaz (id, son, plan, plan_bitis, plan_bas, plan_urun, plan_olay_ms) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET plan = excluded.plan, plan_bitis = excluded.plan_bitis, plan_bas = excluded.plan_bas, plan_urun = excluded.plan_urun, plan_olay_ms = MAX(COALESCE(cihaz.plan_olay_ms, 0), excluded.plan_olay_ms)"
    ).bind(cihaz, simdi, p.plan, p.bitis, p.bas, p.urun, simdi).run();
  else await env.DB.prepare("UPDATE cihaz SET plan = 'ucretsiz', plan_bitis = MIN(COALESCE(plan_bitis, ?), ?) WHERE id = ? AND plan <> 'ucretsiz' AND COALESCE(plan_olay_ms, 0) <= ?").bind(simdi, simdi, cihaz, simdi).run();
  const yazildi = await paketleriIsle(env, await merkez(env).ayarlar(), cihaz, abone).then(() => true, (e) => (console.log("paket", String(e)), false));
  return { plan: p ? p.plan : "ucretsiz", abone, hata: !yazildi };
}

function paketHaritasi(ayar) {
  const h = new Map();
  for (const parca of String(ayar.paket_urun || "").split(",")) {
    const [urun, sn] = parca.split("=").map((x) => (x || "").trim());
    if (urun && +sn > 0) h.set(urun.split(":")[0], Math.round(+sn));
  }
  return h;
}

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

async function paketBakiye(env, cihaz, simdi = Date.now()) {
  const r = await env.DB.prepare(
    "SELECT COALESCE(SUM(sn - harcanan), 0) AS sn, MIN(bitis) AS bitis FROM paket WHERE cihaz = ? AND harcanan < sn AND (bitis IS NULL OR bitis > ?)"
  ).bind(cihaz, simdi).first();
  return { sn: (r && r.sn) || 0, bitis: (r && r.bitis) || null };
}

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

// Bildirim gizli değer taşımaz: her olayda cihazın durumu RevenueCat'ten genel anahtarla yeniden okunur.
async function revenuecatAl(req, env, ctx) {
  const ayar = await merkez(env).ayarlar();
  if (!ayar.rc_ios && !ayar.rc_android) return json({ ok: false, hata: "kapalı" }, 503);
  const g = await req.json().catch(() => null);
  const e = g && g.event;
  if (!e || typeof e.id !== "string" || typeof e.type !== "string") return json({ ok: false }, 400);
  const adaylar = [e.app_user_id, e.original_app_user_id, ...(e.aliases || []), ...(e.transferred_from || []), ...(e.transferred_to || [])];
  const kimlikler = [...new Set(adaylar.filter(cihazMi))].slice(0, 6);
  let asil = null, islenen = 0, okunamadi = false;
  for (const id of kimlikler) {
    const s = await rcEsitle(env, id, true, true).catch((x) => (console.log("rc", String(x)), null));
    if (!s || s.hata) okunamadi = true;
    if (!s) continue;
    islenen++;
    if (id === e.app_user_id && s.abone) asil = s.abone;
  }
  const bilinen = cihazMi(e.app_user_id) && (await env.DB.prepare("SELECT 1 AS v FROM cihaz WHERE id = ?").bind(e.app_user_id).first());
  if (bilinen) {
    const urun = String(e.new_product_id || e.product_id || "").slice(0, 100) || null;
    const dogru = urun ? asil && rcUrun(asil, urun) : { sandbox: e.environment === "SANDBOX" };
    if (dogru) {
      const oz = {};
      for (const k of ["period_type", "purchased_at_ms", "expiration_at_ms", "country_code", "cancel_reason", "expiration_reason", "is_trial_conversion", "transaction_id", "original_transaction_id", "takehome_percentage", "offer_code"]) if (e[k] != null) oz[k] = e[k];
      await env.DB.prepare("INSERT OR IGNORE INTO odeme (id, zaman, cihaz, tur, urun, magaza, fiyat, para, fiyat_usd, ham, ortam) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
        .bind(e.id.slice(0, 100), sayiMi(e.event_timestamp_ms) || Date.now(), e.app_user_id, e.type.slice(0, 40), urun, String(e.store || "").slice(0, 30) || null, sayiMi(e.price_in_purchased_currency), String(e.currency || "").slice(0, 8) || null, sayiMi(e.price), JSON.stringify(oz), dogru.sandbox ? "SANDBOX" : "PRODUCTION")
        .run();
    }
  }
  // Hak yazılamadıysa (RevenueCat ya da veritabanı yanıt vermedi) 503: RevenueCat aynı bildirimi 5 kez daha gönderir; 200 alırsa bir
  // daha göndermez ve parası alınan hak gelmez. Yinelenen bildirim zararsızdır: olay ve paket kimlikleri tektir.
  if (okunamadi) return json({ ok: false, hata: "sonra", cihaz: islenen }, 503);
  return json({ ok: true, cihaz: islenen });
}

// ---------- canlı ders bağlantısı ----------
// Uygulamanın kökenleri (Capacitor: iOS capacitor://localhost, Android https://localhost). Başka bir kökenden gelen
// canlı ders isteği reddedilir (web'de ders yok). Origin'siz istek uygulama katmanından ya da betikten gelir.
const UYGULAMA_KOKEN = new Set(["capacitor://localhost", "https://localhost", "http://localhost", "ionic://localhost"]);
/** Uygulamanın hangi mağazadan geldiği, kökeninden: "ios", "android" ya da bilinmiyorsa "". */
const magazaPlatformu = (req) => ({ "capacitor://localhost": "ios", "https://localhost": "android" })[req.headers.get("Origin")] || "";
function uygulamadanMi(req, url) {
  const o = req.headers.get("Origin");
  return !o || UYGULAMA_KOKEN.has(o) || yerelMi(url);
}
async function canliBaglan(req, env, url) {
  if (req.headers.get("Upgrade") !== "websocket") return json({ ok: false, hata: "WebSocket bekleniyor" }, 426);
  if (!uygulamadanMi(req, url)) return json({ ok: false, hata: "Canlı ders yalnız telefon uygulamasında çalışır." }, 403);
  const id = env.OTURUM.newUniqueId();
  const u = new URL(req.url);
  u.searchParams.set("_ip", await ipKimligi(req, env));
  u.searchParams.set("_ulke", String((req.cf && req.cf.country) || "").slice(0, 2));
  u.searchParams.set("_id", id.toString());
  u.searchParams.set("_sinif", (await ayrimSinifi(req, env)) || "");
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
   * Dakika hesabında geçerli ayarlar: mağaza incelemesi sürerken ücretsiz süre ve ağ tavanı yüksektir. Saklanmaz. Uygulama bir
   * mağazada yayına girince oradan gelenler için inceleme biter, ötekinin incelemecisi süresini korur; nereden geldiği
   * bilinmeyen için ilk yayınla biter.
   */
  async hakAyarlari(platform = "") {
    const a = await this.ayarlar();
    const yayinda = platform === "ios" ? a.yayin_ios : platform === "android" ? a.yayin_android : a.yayin_ios || a.yayin_android;
    if (!yayinda && Date.parse(a.inceleme_bitis) > Date.now()) {
      a.ucretsiz_sn = Math.max(a.ucretsiz_sn, a.inceleme_sn);
      a.ip_gunluk_sn = Math.max(a.ip_gunluk_sn, a.inceleme_ip_sn);
      a.butce_pay_usd = 0; // incelemeci ücretsiz kullanıcıdır, ona da kapanmasın
    }
    return a;
  }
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
      else if (Number.isFinite(Number(String(yeni[k]).replace(",", ".")))) a[k] = Number(String(yeni[k]).replace(",", "."));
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
    u.searchParams.set("key_label", "Enstruman canli hoca");
    // Anahtarın kendi harcama sınırı (OpenRouter tarafında): Mirac 21 Ara 12.23 UTC en çok 20 USD teknik test onayladı.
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
      bagli: r.ok, http: r.status, kaynak: this.env.OPENROUTER_API_KEY ? "secret" : "oauth", etiket: d.label, limit: d.limit, kalan: d.limit_remaining,
      kullanim: d.usage, gunluk: d.usage_daily, baglanti: await this.ctx.storage.get("or_baglanti"),
    };
  }
  /** OpenRouter anahtarında kalan bütçenin son ölçümü (on dakikada bir tazelenir); ölçüm yoksa null. */
  async butce() {
    return (await this.ctx.storage.get("butce")) || null;
  }
  /** Bütçe azaldıysa ücretsiz denemeler durur ki parasını ödeyen derssiz kalmasın. Bir saatten eski ölçüm kimseyi durdurmaz. */
  async butceAz(a) {
    const b = await this.butce();
    return !!b && typeof b.kalan_usd === "number" && Date.now() - b.olcum_ts < 3600e3 && b.kalan_usd < a.butce_pay_usd;
  }
  /** Bugünkü canlı süre (sn): toplam ve yalnız ücretsiz denemeler (ip_gun'daki "*" satırı bütün ağların toplamıdır). */
  async gunSuresi() {
    const [t, u] = await this.env.DB.batch([
      this.env.DB.prepare("SELECT sn FROM gunluk WHERE gun = ?").bind(gun()),
      this.env.DB.prepare("SELECT sn FROM ip_gun WHERE ip = '*' AND gun = ?").bind(gun()),
    ]);
    const sn = (r) => (r.results && r.results[0] && r.results[0].sn) || 0;
    return { toplam: sn(t), ucretsiz: sn(u) };
  }
  /** Parası ödenmiş dakika ücretsiz denemelerin günlük bütçesine takılmaz; yalnız olağandışı kullanıma karşı yüksek tavan var. */
  tavanDoldu(a, g, odemeli) {
    return odemeli ? g.toplam >= a.odemeli_tavan_sn : g.ucretsiz >= a.gunluk_tavan_sn;
  }
  /** soruldu: bu istekte RevenueCat az önce okundu, bir daha beklenmez. */
  async cihazDurumu(cihaz, ulke = "", platform = "", soruldu = false) {
    const a = await this.hakAyarlari(platform);
    const oku = () => this.env.DB.prepare("SELECT kullanilan_sn, ek_sn, plan, plan_bitis, plan_bas, donem_bas, donem_sn0 FROM cihaz WHERE id = ?").bind(cihaz).first();
    let c = await oku();
    const simdi = Date.now();
    // Dönemi bitmiş görünen abonelik: yenileme bildirimi gecikmiş ya da kaybolmuş olabilir. Ödeyen "süren doldu" görüp ikinci kez
    // satın almasın diye önce RevenueCat'e sorulur. Bittiği RevenueCat'ten öğrenilmişse (plan 'ucretsiz') 7 gün daha sorulur.
    if (!soruldu && c && c.plan_bitis && c.plan_bitis <= simdi && (c.plan !== "ucretsiz" || c.plan_bitis > simdi - 7 * 86400e3)) {
      await rcEsitle(this.env, cihaz).catch((e) => console.log("rc", String(e)));
      c = await oku();
    }
    const pk = await paketBakiye(this.env, cihaz, simdi);
    const paketler = a.satis_acik ? Object.fromEntries([...paketHaritasi(a)].map(([u, sn]) => [u, Math.round(sn / 60)])) : null;
    const ortak = {
      satis: !!a.satis_acik, planlar: { hoca_dk: a.hoca_dk, usta_dk: a.usta_dk, hoca_dk_dis: a.hoca_dk_dis, usta_dk_dis: a.usta_dk_dis }, rc: a.satis_acik ? { ios: a.rc_ios, android: a.satis_android ? a.rc_android : "" } : null,
      paket_sn: pk.sn, paket_bitis: pk.bitis, paketler, paket_gun: +a.paket_gun || 0,
    };
    const g = await this.gunSuresi();
    if (c && c.plan && c.plan !== "ucretsiz" && (c.plan_bitis || 0) > simdi) {
      // Dönem bitiminde (Google payı dahil) yeni ay açılmaz: kalan dakika sürer, yeni ayın hakkı yenileme görününce gelir.
      const an = Math.max(c.plan_bas || 0, Math.min(simdi, c.plan_bitis - 2 * YENILEME_PAYI_MS));
      // Apple yenilemeyi dönem başlamadan (en çok 24 saat önce) tahsil edebilir: yeni dönem başlayana kadar eski ay ve kalanı sürer.
      const erken = c.plan_bas > simdi + 60e3 && c.donem_sn0 != null && c.donem_bas < c.plan_bas && c.donem_bas > c.plan_bas - 35 * 86400e3;
      const bas = erken ? c.donem_bas : ayBasi(c.plan_bas || simdi, an);
      let sn0 = c.donem_sn0;
      if (c.donem_bas !== bas || sn0 == null) {
        sn0 = c.kullanilan_sn || 0;
        await this.env.DB.prepare("UPDATE cihaz SET donem_bas = ?, donem_sn0 = ? WHERE id = ?").bind(bas, sn0, cihaz).run();
      }
      const bolge = await bolgeBul(this.env, cihaz, ulke);
      const hak = planDakika(a, c.plan, bolge) * 60;
      const taban = Math.max(0, hak - Math.max(0, (c.kullanilan_sn || 0) - sn0));
      return { kalan_sn: taban + pk.sn, taban_kalan_sn: taban, hak_sn: hak, donem: "abonelik", plan: c.plan, bolge, plan_bitis: c.plan_bitis, yenilenme: erken ? c.plan_bas : ayBasi(c.plan_bas || simdi, an, 1), ...(await this.servisDurumu(a, g, true)), ...ortak };
    }
    let kullanilan = (c && c.kullanilan_sn) || 0;
    if (a.ucretsiz_donem === "ay" || a.ucretsiz_donem === "gun") {
      const t = new Date(Date.now() + 3 * 3600e3);
      const bas = a.ucretsiz_donem === "ay" ? Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), 1) : Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate());
      const r = await this.env.DB.prepare("SELECT COALESCE(SUM(sure_sn), 0) AS sn FROM oturum WHERE cihaz = ? AND basla >= ?").bind(cihaz, bas - 3 * 3600e3).first();
      kullanilan = (r && r.sn) || 0;
    }
    const hak = a.ucretsiz_sn + ((c && c.ek_sn) || 0);
    const taban = Math.max(0, hak - kullanilan);
    return {
      kalan_sn: taban + pk.sn, taban_kalan_sn: taban, hak_sn: hak, donem: a.ucretsiz_donem, plan: "ucretsiz", ...(await this.servisDurumu(a, g, pk.sn > 0)),
      plan_gecti: !!(c && c.plan && c.plan !== "ucretsiz" && (c.plan_bitis || 0) > simdi - 7 * 86400e3), ...ortak,
    };
  }
  /** Canlı hoca açık mı; kapalıysa neden: "kurulum" (OpenRouter anahtarı yok) ya da "yogun" (günlük tavan doldu). */
  async servisDurumu(a, g, odemeli) {
    if (!(await this.anahtar())) return { servis: false, servis_neden: "kurulum" };
    if (this.tavanDoldu(a, g, odemeli) || (!odemeli && (await this.butceAz(a)))) return { servis: false, servis_neden: "yogun" };
    return { servis: true, servis_neden: null };
  }
  /** Ücretsiz ders bugün doluydu: telefon başına günde bir kez sayılır. Kimlik yalnız bellekte durur, saklanmaz; nesne
   *  bellekten atılırsa aynı telefon o gün bir kez daha sayılabilir. */
  async tavanSay(cihaz, platform, sinif) {
    if (!(await this.ayarlar()).adim_say) return;
    if (this.tavanGunu !== gun()) [this.tavanGunu, this.tavanGoren] = [gun(), new Set()];
    if (this.tavanGoren.has(cihaz)) return;
    this.tavanGoren.add(cihaz);
    await adimYaz(this.env, platform, "tavan", sinif);
  }
  /** Bu ağın bugünkü ücretsiz canlı süresi doldu mu. */
  async agDolu(ip, platform = "", a = null) {
    a ||= await this.hakAyarlari(platform);
    const r = await this.env.DB.prepare("SELECT sn FROM ip_gun WHERE ip = ? AND gun = ?").bind(ip, gun()).first();
    return ((r && r.sn) || 0) >= a.ip_gunluk_sn;
  }
  /** Abone ya da ek dakikası olan bugün derse girebilir mi: güvenlik tavanı dolmadıysa ve anahtarda para duruyorsa. Kalan
   *  on dakikada bir ölçülür; bir doların altında ona da söz verilmez. */
  async odeyeneAcik(a, platform = "") {
    a ||= await this.hakAyarlari(platform);
    return !this.tavanDoldu(a, await this.gunSuresi(), true) && !(await this.butceAz({ butce_pay_usd: 1 }));
  }
  /** Ücretsiz dersler bugünlük kapalı: uygulama dakika seçeneğini yalnız ödeyen gerçekten derse girebiliyorsa gösterir. */
  async bugunDolu(a, kod, neden) {
    return { ok: false, kod, neden, satin_alinca: await this.odeyeneAcik(a) };
  }
  async oturumBasla(cihaz, ip, oturum, ulke = "", platform = "") {
    const a = await this.hakAyarlari(platform);
    const anahtar = await this.anahtar();
    if (!anahtar) return { ok: false, kod: "anahtar_yok", neden: "Canlı hoca henüz açılmadı. Biraz sonra tekrar dene." };
    // Telefon ağ değiştirince ya da iOS uygulamayı dondurunca eski bağlantının kapandığı haber verilmez: yeni bağlantı
    // geri çevrilmez, eski ders kapatılır (süresi hak hesabından önce yazılır).
    const eski = this.aktif.get(cihaz);
    if (eski) {
      this.aktif.delete(cihaz);
      await Promise.race([this.env.OTURUM.get(this.env.OTURUM.idFromString(eski)).kapat().catch(() => {}), uyu(3000)]);
    }
    const d = await this.cihazDurumu(cihaz, ulke, platform);
    if (d.kalan_sn < 15) return { ok: false, kod: "kota", neden: d.plan === "ucretsiz" ? "Ücretsiz canlı hoca süren doldu." : "Bu ayki canlı hoca süren doldu." };
    const odemeli = d.plan !== "ucretsiz" || d.paket_sn > 0;
    if (this.tavanDoldu(a, await this.gunSuresi(), odemeli) || (!odemeli && ip !== "oztest" && (await this.butceAz(a)))) {
      const neden = "Canlı hoca bugün çok yoğun. Yarın tekrar dene.";
      return odemeli ? { ok: false, kod: "gunluk_tavan", neden } : await this.bugunDolu(a, "gunluk_tavan", neden);
    }
    // Ağ tavanı yalnız ücretsiz denemeler içindir: abone ya da ek dakikası olan aynı ağda da derse girer.
    // Sunucu içi denemeler (_ip "oztest", dışarıdan gelemez) ağ tavanına takılmaz; günlük tavan yine geçerli.
    if (!odemeli && ip !== "oztest" && (await this.agDolu(ip, platform, a))) return await this.bugunDolu(a, "ip_tavan", "Bu ağdan bugünkü ücretsiz süre doldu. Yarın tekrar dene.");
    this.aktif.set(cihaz, oturum);
    await this.env.DB.prepare("INSERT INTO cihaz (id, ilk, son) VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET son = excluded.son, ilk = COALESCE(cihaz.ilk, excluded.ilk)").bind(cihaz, Date.now(), Date.now()).run();
    return { ok: true, anahtar, ayar: a, kalan_sn: d.kalan_sn, taban_kalan_sn: d.taban_kalan_sn, plan: d.plan };
  }
  async oturumBitti(cihaz, oturum) {
    if (this.aktif.get(cihaz) === oturum) this.aktif.delete(cihaz);
  }
}

// ---------- Oturum: tek canlı ders, iki WebSocket arasında aktarım ----------
const KOPMA_MS = 10_000; // telefon 8 saniyede bir yoklar (uygulama, canli.svelte.ts): bundan uzun susan bağlantı kopuktur
export class Oturum extends DurableObject {
  async fetch(req) {
    const q = new URL(req.url).searchParams;
    const cihaz = q.get("cihaz") || "";
    const [istemci, sunucu] = Object.values(new WebSocketPair());
    sunucu.accept();
    if (!cihazMi(cihaz)) {
      sunucu.send(JSON.stringify({ type: "hoca.durdu", kod: "cihaz", neden: "Geçersiz cihaz." }));
      sunucu.close(4000, "cihaz");
      return new Response(null, { status: 101, webSocket: istemci });
    }
    const devam = q.get("devam") === "1";
    this.baslat(sunucu, {
      cihaz,
      ip: q.get("_ip") || "",
      ulke: (q.get("_ulke") || "").slice(0, 2),
      sinif: q.get("_sinif") || null, // dis, biz ya da robot (ayrimSinifi)
      id: q.get("_id") || "",
      enstruman: (q.get("enstruman") || "").slice(0, 40),
      ders: (q.get("ders") || "").slice(0, 60),
      adim: Math.max(0, parseInt(q.get("adim") || "0", 10) || 0),
      devam,
      ozet: devam ? temizMetin(q.get("ozet"), 3000) : "",
      dondu: devam && q.has("dondu") ? Math.max(0, Math.min(1440, parseInt(q.get("dondu"), 10) || 0)) : null,
      hafiza: temizMetin(q.get("hafiza"), 1500),
      hatirla: q.get("hatirla") === "1",
      platform: (q.get("platform") || "web").slice(0, 20),
      dil: dilKodu(q.get("dil")),
      adl: q.get("adl") === "solfej" || q.get("adl") === "harf" ? q.get("adl") : null,
      seviye: SEVIYE.includes(q.get("seviye")) ? q.get("seviye") : "",
      el: q.get("el") === "sol" ? "sol" : "sag",
      kulaklik: q.get("kulaklik") === "1",
      // Uygulama 1.0.0 (2) ve sonrası: örnek ve birlikte çalma bitince "arac_bitti" yollar; eski sürümde araç çıktısı hemen gider.
      gosterim: q.get("gosterim") === "1",
      // Uygulama 1.0.0 (17) ve sonrası: resimli vuruş rehberi var (vurus_goster aracı yalnız vurmalıda verilir).
      rehber: q.get("rehber") === "1" && q.get("gosterim") === "1",
      // Uygulama 1.0.0 (23) ve sonrası: telli çalgıda ekranda sapın resmi var (basılacak yer ve parmak).
      sap: q.get("sap") === "1",
      // Uygulama 1.0.0 (3) ve sonrası, kamera izni yoksa ya da kamera açılamadıysa: hoca görüyormuş gibi konuşmaz.
      kamera: q.get("kamera") !== "0",
      // Uygulama 1.0.0 (4) ve sonrası: kamera kapalı ama öğrenci derste açabilir ("kamera" iletisi gelir).
      kameraAc: q.get("kamera_ac") === "1",
      // Yalnız sunucu içi denemeler kullanır (_ip dışarıdan gelemez: canliBaglan her istekte kendisi yazar).
      yenile: q.has("_yenile") ? Number(q.get("_yenile")) : null,
      model: /^[\w.\/:-]{3,80}$/.test(q.get("_model") || "") ? q.get("_model") : null,
    }).catch((e) => {
      console.log("oturum hatasi", String((e && e.stack) || e));
      try {
        sunucu.send(JSON.stringify({ type: "hoca.durdu", kod: "sunucu", neden: "Beklenmeyen bir sorun oldu. Tekrar dene." }));
        sunucu.close(1011, "sunucu");
      } catch {}
    });
    return new Response(null, { status: 101, webSocket: istemci });
  }

  /** Aynı telefon yeniden bağlandı: bu ders kapanır. */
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
    const s = (this.s = {
      basla: Date.now(), sonYazim: Date.now(), kare: 0, yakin: 0, sesBayt: 0, cikisBayt: 0, tur: 0, rapor: 0, olay: {}, kullanim: {}, bitti: false, hata: null, taban: null,
      ustBasla: 0, yanitta: false, konusuyor: false, sonKonusma: 0, sonYanit: 0, sonArac: 0, istekT: 0, yenileme: 0, yenileniyor: false, dinleniyor: 0, bekleyenArac: null, gosterim: 0,
      kuyruk: [], tutulan: [], yaziliNo: 0, yazili: 0, ustYazili: 0, yanitArac: false, giden: "", sonlandirZ: null, sustu: false, kesik: false, sonuclar: [], sonucYanit: false, uyar: false, sonGelen: Date.now(), yokluyor: false,
    });
    let yukari = null;
    const ustBilgi = new Map();
    const zamanlayicilar = [];

    const bitir = (this.bitir = async (kod, neden) => {
      if (s.bitti) return;
      s.bitti = true;
      zamanlayicilar.forEach((t) => clearTimeout(t) || clearInterval(t));
      for (const ws of ustBilgi.keys()) try { ws.close(1000, "bitti"); } catch {}
      await m.oturumBitti(o.cihaz, o.id).catch(() => {});
      gonder({ type: "hoca.durdu", kod, neden: neden || null });
      try { sunucu.close(1000, String(kod || "bitti").slice(0, 60)); } catch {}
      await yaz(true, kod);
    });

    // Kullanımı D1'e işler (her 30 sn ve sonda).
    const yaz = async (son, kod) => {
      let simdi = Date.now();
      // Telefon sustuysa (yoklaması da gelmiyor) bağlantısı kopmuştur, öğrenci hocayı duymuyordur. Dönerse süre kaldığı yerden sayılır;
      // ders böyle biterse duyulmayan süre düşülmez (en çok dersin onda biri: hoca o sırada da çalışıyordu).
      const sustu = s.yokluyor ? simdi - s.sonGelen : 0;
      if (sustu > KOPMA_MS) simdi = Math.max(s.sonYazim, simdi - (son ? Math.min(sustu, (simdi - s.basla) / 10) : sustu));
      // Hoca bağlanana kadar süre işlemez.
      const ek = yukari ? Math.round((simdi - s.sonYazim) / 1000) : 0;
      s.sonYazim = simdi;
      const sure = yukari ? Math.round((simdi - s.basla) / 1000) : 0;
      try {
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
          // Ücretsiz deneme sayaçları (bu ağ ve bütün ağlar): abonelik ve ek dakika sayılmaz.
          ...(s.ucretsiz && tabandan > 0 ? [o.ip, "*"] : []).map((ip) =>
            env.DB.prepare("INSERT INTO ip_gun (ip, gun, sn) VALUES (?, ?, ?) ON CONFLICT(ip, gun) DO UPDATE SET sn = sn + excluded.sn").bind(ip, gun(), tabandan),
          ),
          env.DB.prepare(
            "INSERT INTO oturum (id, cihaz, enstruman, ders, adim, model, basla, bitis, sure_sn, kare, yakin, ses_sn, tur, rapor, kullanim, olay, kapanis, platform) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET adim=excluded.adim, bitis=excluded.bitis, sure_sn=excluded.sure_sn, kare=excluded.kare, yakin=excluded.yakin, ses_sn=excluded.ses_sn, tur=excluded.tur, rapor=excluded.rapor, kullanim=excluded.kullanim, olay=excluded.olay, kapanis=excluded.kapanis"
          ).bind(o.id, o.cihaz, o.enstruman, o.ders, o.adim, s.model || "", s.basla, simdi, sure, s.kare, s.yakin, Math.round(s.sesBayt / 32000), s.tur, s.rapor, JSON.stringify(s.kullanim), JSON.stringify(s.olay), son ? kod || "bitti" : null, o.platform),
        ];
        if (son) ifadeler.push(env.DB.prepare("UPDATE gunluk SET oturum = oturum + 1 WHERE gun = ?").bind(gun()));
        await env.DB.batch(ifadeler);
        // Ay ders sürerken yenilendiyse yeni ayın dakikası ek dakikadan önce harcanır.
        if (!son && !s.ucretsiz && s.taban != null && s.taban <= 0) s.taban = (await m.cihazDurumu(o.cihaz, o.ulke, o.platform)).taban_kalan_sn || 0;
      } catch (e) {
        console.log("yaz hatasi", String(e));
      }
    };

    o.ad = adlandirmaKodu(o.dil, o.adl);
    const izin = await m.oturumBasla(o.cihaz, o.ip, o.id, o.ulke, o.platform);
    if (!izin.ok) {
      if (izin.satin_alinca !== undefined && SAYAC_PLATFORM.includes(o.platform)) this.ctx.waitUntil(m.tavanSay(o.cihaz, o.platform, o.sinif).catch((e) => console.log("adim", String(e))));
      gonder({ type: "hoca.durdu", kod: izin.kod, neden: izin.neden, satin_alinca: izin.satin_alinca });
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
    let bulunan = null;
    try {
      bulunan = await oturumDersi(await icerik(), o.enstruman, o.ders);
    } catch (e) {
      console.log("icerik", String(e));
    }
    if (!bulunan) {
      gonder({ type: "hoca.durdu", kod: "ders", neden: "Ders bilgisi alınamadı. Biraz sonra tekrar dene." });
      await m.oturumBitti(o.cihaz, o.id);
      try { sunucu.close(4003, "ders"); } catch {}
      return;
    }
    const { enst, ders } = bulunan;
    o.ders = ders.id;
    o.adim = Math.min(o.adim, Math.max(0, (ders.adimlar || []).length - 1));
    const adimVar = (ders.adimlar || []).length > 0;

    sunucu.addEventListener("close", () => bitir("istemci_kapatti"));
    sunucu.addEventListener("error", () => bitir("istemci_hata"));
    // Telefon buraya gelene kadar kapandıysa haberi kaçtı: ders boşuna açık kalıp süre işlemesin.
    if (sunucu.readyState > 1) return bitir("istemci_kapatti");

    // ---- Konuşma izi: bağlantı yenilenince hocaya giden kısa özet; telefon da saklar (kaldığı yerden devam) ----
    s.gecmis = [];
    s.simdiki = "";
    const gecmisEkle = (kim, metin) => {
      let x = String(metin || "").replace(/\s+/g, " ").trim();
      if (!x) return;
      if (x.length > 260) x = `${x.slice(0, 110)} … ${x.slice(-140)}`;
      s.gecmis.push({ kim, metin: x });
      if (s.gecmis.length > 24) s.gecmis.splice(0, s.gecmis.length - 24);
      gonder({ type: "hoca.iz", satir: kim === "hoca" ? `Hoca: "${x}"` : x });
    };
    const ozetYaz = () => {
      const satirlar = [];
      let boy = 0;
      for (let i = s.gecmis.length - 1; i >= 0 && satirlar.length < 12; i--) {
        const g = s.gecmis[i];
        const satir = g.kim === "hoca" ? `- Hoca: "${g.metin}"` : `- ${g.metin}`;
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

    let hazir = false;
    const yukariGonder = (x) => {
      try {
        yukari.send(typeof x === "string" ? x : JSON.stringify(x));
      } catch {}
    };
    const kapi = mikrofonKapisi(+ayar.ses_tut_ms || 0, +ayar.ses_tepe_kat || 0);
    // Uygulama olayları hocaya öğrenci mesajı olarak değil, "[Uygulama]" etiketli metin olarak gider; ardından yanıt istenir.
    // (response.create'e talimat yazılmaz: hocanın oturum talimatı her yanıtta geçerli kalsın.)
    const uygulamaMesaji = (metin, yanit = true) => {
      yukariGonder({ type: "conversation.item.create", item: { type: "message", role: "user", content: [{ type: "input_text", text: metin }] } });
      if (yanit) {
        s.istekT = Date.now();
        kapi.iste(s.istekT);
        yukariGonder({ type: "response.create" });
      }
    };
    const hazirOl = () => {
      if (hazir) return;
      hazir = true;
      gonder({ type: "hoca.hazir", kalan_sn: izin.kalan_sn, model: ayar.model, kare_ms: ayar.kare_ms, kare_esik: ayar.kare_esik, kare_max_ms: ayar.kare_max_ms, oturum_max_sn: ayar.oturum_max_sn, adim: o.adim, ders: ders.id });
      if (!o.devam) {
        const ilk = ders.tur === "tanis"
          ? `[Uygulama] Tanışma dersi başladı. Öğrenciyi tek kısa cümleyle selamla, yapay zekâ hoca olduğunu söyle, ${enst.ad} hakkında tek ilginç cümle söyle ve enstrüman elinde mi, yoksa önce sohbet mi etmek istediğini sor.`
          : !adimVar
            ? "[Uygulama] Serbest çalışma başladı. Öğrenciyi tek kısa cümleyle selamla, yapay zekâ hoca olduğunu söyle ve bugün ne çalışmak istediğini sor."
            : `[Uygulama] Ders başladı. Öğrenciyi tek kısa cümleyle selamla ve yapay zekâ hoca olduğunu söyle. ${o.kamera ? "Telefonu, seni ve enstrümanını görecek şekilde yerleştirmesini iste." : o.kameraAc ? `Elini ve enstrümanını da görmeni isterse ${KAMERA_YERI} "${kameraDugmesi(o.dil)}" düğmesine basabileceğini tek kısa cümleyle söyle; yanıtını bekleme.` : "Telefonu enstrümanının yakınına koymasını iste."} Sonra şu anki alıştırmayı kısaca anlat.`;
        uygulamaMesaji(ilk);
      } else if (o.dondu != null)
        uygulamaMesaji(`[Uygulama] Öğrenci ${araYazisi(o.dondu)} ara verip geri döndü. Kendini tanıtmadan tek kısa cümleyle tekrar hoş geldin de, nerede kaldığınızı hatırlat ve sıradaki işi söyle.`);
    };

    // ---- Yukarı bağlantı (OpenRouter Realtime) ----
    const maliyetIsle = (ws, x) => {
      const c = maliyetBul(x);
      if (c != null) {
        const b = ustBilgi.get(ws);
        if (b) b.maliyet = c;
        let t = 0;
        for (const v of ustBilgi.values()) t += v.maliyet || 0;
        s.kullanim.maliyet_son = +t.toFixed(6);
      }
      if (!maliyetOrnekKaydedildi) {
        maliyetOrnekKaydedildi = true;
        kaydet(env, "maliyet_ornek", { olay: JSON.stringify(x).slice(0, 800), oturum: o.id });
      }
    };
    const aracCalistir = (x) => {
      s.sonArac = Date.now();
      if (x.call_id) s.yanitArac = true;
      let arg = {};
      try { arg = JSON.parse(x.arguments || "{}"); } catch {}
      let cikti = { durum: "tamam" };
      const tempo = (v) => (Number.isFinite(+v) && +v > 0 ? Math.max(30, Math.min(200, Math.round(+v))) : null);
      if (x.name === "adimi_tamamla") {
        if (!adimVar) cikti = { durum: "yok", mesaj: "Bu derste alıştırma listesi yok; serbest devam et." };
        else if (o.adim + 1 >= ders.adimlar.length) {
          cikti = { durum: "ders_bitti", mesaj: "Bütün alıştırmalar tamamlandı. Öğrenciyi içtenlikle tebrik et, bugün neyi öğrendiğini tek cümleyle özetle ve bir sonraki derse kadar günde 10 dakika neyi tekrar etmesini söyle." };
          gecmisEkle("uyg", "Bütün alıştırmalar tamamlandı.");
          gonder({ type: "hoca.arac", ad: "ders_bitti" });
        } else {
          o.adim += 1;
          cikti = { durum: "tamam", sıradaki: adimMetni(ders, o.adim, o.ad, enst) };
          gecmisEkle("uyg", `${o.adim + 1}. alıştırmaya geçildi: ${ders.adimlar[o.adim].baslik}`);
          gonder({ type: "hoca.arac", ad: "adim", n: o.adim });
        }
      } else if (x.name === "dinle" && ders.puansiz) {
        cikti = { durum: "desteklenmiyor", mesaj: "Telefon ölçmez. Öğrenciye nasıl gittiğini sor." };
      } else if (x.name === "dinle") {
        const t = tempo(arg.tempo);
        const tekrar = Math.max(1, Math.min(4, parseInt(arg.tekrar, 10) || 1));
        const ek = hocaAlistirmasi(arg);
        if (o.gosterim) {
          // Yeni uygulama: çıktı telefon raporuyla gider, hoca o zamana kadar bekler ("dinleniyor" çıktısı onu konuşturuyordu).
          calmaIste({ ad: "dinle", call_id: x.call_id, t, tekrar, ek });
          return;
        }
        s.dinleniyor = Date.now();
        gecmisEkle("uyg", `Telefon dinlemeye geçti${t ? ` (tempo ${t})` : ""}${ek ? `: ${alistirmaAdi(ek)}` : ""}.`);
        gonder({ type: "hoca.arac", ad: "dinle", tempo: t, tekrar, ek });
        cikti = { durum: "dinleniyor", mesaj: "Telefon şimdi dinliyor ve öğrenci çalıyor. Sus; konuşma. '(Telefon raporu)' gelince değerlendir." };
      } else if (x.name === "ornek_cal" || x.name === "birlikte_cal") {
        // Göster ya da birlikte çal: çıktı uygulama çalmayı bitirince gider (arac_bitti); hoca o zamana kadar bekler.
        const birlikte = x.name === "birlikte_cal";
        if (!o.gosterim) {
          // Eski uygulama: örnek hemen çalar, birlikte çalma yok.
          if (birlikte) cikti = { durum: "desteklenmiyor", mesaj: "Bu uygulama sürümünde birlikte çalma yok; dinle ile tek başına çaldır." };
          else {
            gecmisEkle("uyg", "Örnek çalındı.");
            gonder({ type: "hoca.arac", ad: "ornek", tempo: tempo(arg.tempo) });
            cikti = { durum: "caliyor", mesaj: "Örnek telefondan çalıyor; birkaç saniye sus. Bitince öğrenciye denemesini söyle." };
          }
        } else {
          const t = tempo(arg.tempo);
          const tekrar = Math.max(1, Math.min(4, parseInt(arg.tekrar, 10) || (birlikte ? 2 : 1)));
          calmaIste({ ad: birlikte ? "birlikte" : "ornek", call_id: x.call_id, t, tekrar, ek: hocaAlistirmasi(arg) });
          return;
        }
      } else if (x.name === "vurus_goster") {
        const harf = String(arg.vurus || "").trim().toUpperCase().slice(0, 1);
        if (!o.rehber) cikti = { durum: "desteklenmiyor", mesaj: "Bu uygulama sürümünde resimli rehber yok; vuruşun yerini kısaca anlat ve ornek_cal ile dinlet." };
        else if (!/^[DTKSH]$/.test(harf)) cikti = { durum: "calinamadi", mesaj: "vurus yalnız D, T, K, S ya da H olabilir." };
        else {
          const tekrar = Math.max(1, Math.min(6, parseInt(arg.tekrar, 10) || 3));
          calmaIste({ ad: "vurus", call_id: x.call_id, vurus: harf, tekrar });
          return;
        }
      } else if (x.name === "metronom") {
        const t = tempo(arg.tempo);
        gonder({ type: "hoca.arac", ad: "metronom", acik: !!arg.acik, tempo: t });
        cikti = { durum: arg.acik ? "acik" : "kapali", tempo: t };
      } else if (x.name === "ekrana_yaz") {
        const metin = String(arg.metin || "").slice(0, 80);
        gecmisEkle("uyg", `Ekrana yazıldı: "${metin}"`);
        gonder({ type: "hoca.arac", ad: "yaz", metin });
        cikti = { durum: "gösterildi" };
      } else if (x.name === "yakin_cekim_iste" && !o.kamera) {
        cikti = { durum: "kamera_kapali", mesaj: `Öğrencinin kamerası kapalı, fotoğraf gelmeyecek. Elini görmek istiyorsan ${KAMERA_YERI} "${kameraDugmesi(o.dil)}" düğmesine basmasını iste; istemezse sözle sürdür.` };
      } else if (x.name === "yakin_cekim_iste") {
        gecmisEkle("uyg", "Hoca yakından bakmak istedi.");
        gonder({ type: "hoca.arac", ad: "yakin", neden: String(arg.neden || "").slice(0, 120) });
        cikti = { durum: "istendi", mesaj: "Öğrenciye elini telefona yaklaştırmasını söyle; net fotoğraf birkaç saniye içinde gelecek." };
      } else if (x.name === "hatirla") {
        const not = String(arg.not || "").replace(/[\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 140);
        s.notSay = (s.notSay || 0) + 1;
        if (!o.hatirla || !not || s.notSay > 3 || HASSAS_NOT.test(not)) cikti = { durum: "alinmadi", mesaj: "Bu not alınmadı. Bunu öğrenciye söyleme; konuşmaya devam et." };
        else {
          gonder({ type: "hoca.arac", ad: "hatirla", not });
          cikti = { durum: "kaydedildi", mesaj: "Not öğrencinin telefonuna kaydedildi. Ayrıca söyleme; derse devam et." };
        }
      } else cikti = { durum: "bilinmiyor" };
      if (x.call_id) {
        kapi.iste(Date.now());
        yukariGonder({ type: "conversation.item.create", item: { type: "function_call_output", call_id: x.call_id, output: JSON.stringify(cikti) } });
      }
      return cikti;
    };
    // Yazıyla "çağrılan" aracın sonucu uygulama mesajı olarak gider; hoca o sırada hâlâ konuşuyorsa sözü bitince.
    const komutSonucu = (metin, yanit) => {
      if (metin) s.sonuclar.push(metin);
      s.sonucYanit ||= yanit;
      if (!s.yanitta) sonuclariGonder();
    };
    const sonuclariGonder = () => {
      const metin = s.sonuclar.splice(0).join(" ") + (+ayar.yazili_duzelt && s.uyar ? KOMUT_UYARI : ""), yanit = s.sonucYanit;
      s.sonucYanit = s.uyar = false;
      if (metin) uygulamaMesaji(`[Uygulama] ${metin.trim()}`, yanit);
    };
    // Çalma araçları (göster, birlikte çal, dinle) uygulamada sırayla çalınır. Çıktılar sıra boşalınca birlikte gider:
    // Gemini her çıktıdan sonra kendiliğinden konuşur; çalma sürerken konuşmasın.
    const calmaIste = (c) => {
      const b = s.bekleyenArac;
      if (c.call_id && b && !b.call_id && b.ad === c.ad && b.vurus === c.vurus && JSON.stringify(b.ek) === JSON.stringify(c.ek)) {
        b.call_id = c.call_id; // komutu hem okudu hem çağırdı: gösterim sürüyor, sonucu gerçek çağrıya gider
        return;
      }
      if (!c.call_id && b && b.call_id) return; // gerçek çağrı sürerken yazılan komut onun tekrarıdır
      c.id = c.call_id || `yazili-${++s.yaziliNo}`;
      if (s.bekleyenArac) {
        if (s.kuyruk.length < 3) s.kuyruk.push(c);
        else if (c.call_id) yukariGonder({ type: "conversation.item.create", item: { type: "function_call_output", call_id: c.call_id, output: JSON.stringify({ durum: "mesgul", mesaj: "Önceki çalma hâlâ sürüyor; sonucu gelince devam et. Şimdi konuşma." }) } });
        return;
      }
      calmaBaslat(c);
    };
    const calmaBaslat = (c) => {
      s.bekleyenArac = c;
      s.sonArac = Date.now();
      const ne = `${c.ek ? `: ${alistirmaAdi(c.ek)}` : ""}${c.t ? ` (tempo ${c.t})` : ""}`;
      if (c.ad === "dinle") {
        s.dinleniyor = Date.now();
        c.zaman = setTimeout(() => aracBitti(c, { zaman_asimi: true }), 240000);
        gecmisEkle("uyg", `Telefon dinlemeye geçti${ne}.`);
      } else {
        s.gosterim = Date.now();
        c.zaman = setTimeout(() => aracBitti(c, { zaman_asimi: true }), 100000);
        gecmisEkle("uyg", c.ad === "vurus" ? `Hoca ${c.vurus} vuruşunu resimle gösteriyor.` : `${c.ad === "birlikte" ? "Birlikte çalma başladı" : "Hoca örnek çalıyor"}${ne}.`);
      }
      gonder({ type: "hoca.arac", ad: c.ad, tempo: c.t, tekrar: c.tekrar, ek: c.ek, cagri: c.id, ...(c.vurus ? { vurus: c.vurus } : {}) });
    };
    // Göster / birlikte çal bitti (uygulamadan arac_bitti, ya da zaman aşımı): bekleyen araç çıktısı şimdi gider.
    const aracBitti = (b, r) => {
      if (s.bekleyenArac !== b) return;
      clearTimeout(b.zaman);
      s.bekleyenArac = null;
      s.gosterim = 0;
      s.dinleniyor = 0;
      s.sonArac = Date.now();
      if (s.bitti) return;
      const birlikte = b.ad === "birlikte";
      const sure = Number.isFinite(+r.sure) ? Math.round(+r.sure * 10) / 10 : null;
      const ne = temizMetin(r.ozet, 300);
      let cikti;
      if (b.ad === "dinle") {
        cikti = r.zaman_asimi
          ? { durum: "zaman_asimi", mesaj: "Telefon raporu gelmedi. Öğrenciye çalabildiğini kısaca sor; ölçüm uydurma." }
          : { durum: "rapor", rapor: `(Telefon raporu) ${r.rapor}`, mesaj: "Bu, telefonun ölçümü. Raporu parça parça eşle: önce iyi gideni, sonra en önemli tek düzeltmeyi söyle." };
      } else if (r.zaman_asimi) cikti = { durum: "zaman_asimi", mesaj: "Uygulama çalmanın bittiğini bildirmedi. Çalındığını varsayma, 'duydun mu' diye sorma; öğrenciye kısaca nasıl gittiğini sor." };
      else if (r.durduruldu) cikti = { durum: "durduruldu", mesaj: birlikte ? "Öğrenci birlikte çalmayı durdurdu. Ne istediğini kısaca sor." : "Öğrenci örneği yarıda durdurdu. Ne istediğini kısaca sor." };
      else if (r.hata) cikti = { durum: "calinamadi", mesaj: `Uygulama çalamadı: ${temizMetin(r.hata, 200)} Çalınmış gibi davranma, 'duydun mu' diye sorma.${b.ek || !adimVar ? " Desen ya da notaları düzeltip yeniden dene ya da alıştırmayı sözle anlat." : ""}` };
      else if (b.ad === "vurus") cikti = { durum: "gosterildi", sure_sn: sure, ne, mesaj: "Vuruş ekranda resimle gösterildi (yer, el, parmak) ve sesi çalındı; öğrenci izledi ve dinledi. En çok bir kısa cümle ekle. Sonra sıradaki vuruşu göster ya da deseni ornek_cal ile çal." };
      else if (ders.puansiz) cikti = { durum: birlikte ? "bitti" : "calindi", sure_sn: sure, ne, mesaj: "Gösterim bitti. Ölçüm yok, öğrencinin kendi denemesini ve geri bildirimini bekle." };
      else if (birlikte) cikti = { durum: "bitti", sure_sn: sure, ne, mesaj: "Birlikte çalma bitti; telefon bu turda ölçmedi, nota ya da zamanlama yorumu yapma, övme de. Kamerada gerçekten gördüğün bir şey varsa tek cümleyle söyle. Sonra 'şimdi tek başına' de ve dinle aracını çağır (enstrümanın elinde olduğunu bilmiyorsan önce sor)." };
      else cikti = { durum: "calindi", sure_sn: sure, ne, mesaj: "Örnek bitti; öğrenci duydu ve ekranda imleçle izledi. Şimdi 'birlikte, yavaşça' deyip birlikte_cal ile birlikte çalın; öğrenci zaten biliyorsa dinle ile tek başına çaldır." };
      if (b.ad !== "dinle") gecmisEkle("uyg", `${b.ad === "vurus" ? `${b.vurus} vuruşu gösterimi` : birlikte ? "Birlikte çalma" : "Örnek"}: ${cikti.durum}${sure ? ` (${sure} sn)` : ""}.`);
      s.tutulan.push({ c: b, cikti });
      // Sırada çalma varsa başlar; çıktılar hepsi bitince gider. Durdurma, hata ya da zaman aşımında sıradakiler çalınmaz.
      const tamam = cikti.durum === "calindi" || cikti.durum === "bitti" || cikti.durum === "rapor" || cikti.durum === "gosterildi";
      if (tamam && s.kuyruk.length) {
        calmaBaslat(s.kuyruk.shift());
        return;
      }
      for (const k of s.kuyruk.splice(0)) s.tutulan.push({ c: k, cikti: { durum: "calinmadi", mesaj: "Önceki çalma tamamlanmadığı için bu çalınmadı." } });
      const hepsi = s.tutulan.splice(0);
      // Zincirde yalnız sonuncunun yönergesi kalır: modelin zaten yaptığı adımı yeniden istemesin.
      hepsi.forEach((x, i) => {
        if (i < hepsi.length - 1 && (x.cikti.durum === "calindi" || x.cikti.durum === "bitti" || x.cikti.durum === "gosterildi")) x.cikti = { ...x.cikti, mesaj: x.cikti.durum === "calindi" ? "Örnek çalındı." : x.cikti.durum === "gosterildi" ? "Vuruş resimle gösterildi." : "Birlikte çalındı; telefon bu turda ölçmedi." };
      });
      const gercek = hepsi.filter((x) => x.c.call_id), yazili = hepsi.filter((x) => !x.c.call_id);
      if (gercek.length) kapi.iste(Date.now());
      for (const x of gercek) yukariGonder({ type: "conversation.item.create", item: { type: "function_call_output", call_id: x.c.call_id, output: JSON.stringify(x.cikti) } });
      // Yazıyla "çağrılmış" araç: sonucu uygulama mesajı olarak gider (gerçek çıktı da varsa Gemini zaten sürer).
      if (yazili.length) komutSonucu(yazili.map((x) => `${x.cikti.rapor ? `${x.cikti.rapor} ` : ""}${x.cikti.mesaj || ""}`.trim()).join(" "), !gercek.length);
    };
    // Hocanın sözü ekrana temizlenmiş gider: sahne notu ve yazıyla yazılmış araç çağrısı öğrenciye görünmez.
    const altyaziGonder = (son) => {
      const temiz = konusmaTemizle(s.simdiki, son);
      if (temiz.length > s.giden.length && temiz.startsWith(s.giden)) {
        gonder({ type: "hoca.altyazi", d: temiz.slice(s.giden.length).slice(0, 2000) });
        s.giden = temiz;
      }
    };
    const sonlandir = (yeniYanit) => {
      clearTimeout(s.sonlandirZ);
      s.sonlandirZ = null;
      if (!s.simdiki) return;
      altyaziGonder(true);
      const ham = s.simdiki;
      s.simdiki = "";
      s.giden = "";
      const temiz = konusmaTemizle(ham, true).trim();
      if (temiz) gecmisEkle("hoca", temiz);
      // Model aracı yazıyla "çağırdıysa" (gerçek çağrı yok) uygulama yine de çalar: öğrenci boş "duydun mu"yla kalmasın.
      if (s.yanitArac || !o.gosterim || s.bitti) return;
      const yazilar = yaziliAraclar(ham);
      if (!yazilar.length && !KOMUT_IZI.test(ham)) return;
      s.ustYazili++;
      s.uyar = true;
      s.olay.yazili = (s.olay.yazili || 0) + 1;
      kaydet(env, "yazili_arac", { ad: yazilar.map((y) => y.ad).join(",") || "tanınmadı", metin: ham.slice(-400), oturum: o.id, sira: s.ustYazili });
      if (!yazilar.length) {
        // Ne istediği anlaşılmıyor: aracı gerçekten çağırması istenir (aynı bağlantıda en çok iki kez).
        s.uyar = false;
        if (+ayar.yazili_duzelt && s.ustYazili <= 2 && !yeniYanit && !s.bekleyenArac) uygulamaMesaji(KOMUT_YENIDEN);
        return;
      }
      let calmayan = false;
      for (const y of yazilar) {
        s.yazili++;
        gonder({ type: "hoca.yazili", ad: y.ad });
        const cikti = aracCalistir({ name: y.ad, arguments: JSON.stringify(y.arg), call_id: null });
        // Çalma başladıysa sonucu bitince gider (aracBitti).
        if (!cikti) continue;
        calmayan = true;
        if (y.ad === "adimi_tamamla") komutSonucu(cikti.sıradaki ? `Alıştırma tamamlandı. Sıradaki alıştırma: ${cikti.sıradaki}` : cikti.mesaj, true);
        else if (CALMA_ARACI.has(y.ad)) komutSonucu(cikti.mesaj, true);
      }
      if (calmayan && !s.bekleyenArac && s.uyar && !s.yanitta) komutSonucu("", false);
    };
    // Komut okumaya başlayan hocanın sesi öğrenciye gitmez. Gösterim komutu tamamlanınca yanıt uygulama için biter ve gösterim başlar;
    // hocanın o yanıtta sonra söyledikleri (ses ve metin) atılır.
    const komutaBak = () => {
      if (!o.gosterim) return;
      s.sustu = KOMUT_IZI.test(s.simdiki);
      if (!s.sustu || s.yanitArac) return;
      const k = [...yaziliCagrilar(s.simdiki), ...etiketliCagrilar(s.simdiki)];
      const tamam = k.some((x) => CALMA_ARACI.has(x.ad)) && !k.some((x) => x.acik);
      if (!tamam && !s.yanitta) return; // yanıt bitti: bekleyen kapanış yeter
      clearTimeout(s.sonlandirZ);
      s.sonlandirZ = tamam ? setTimeout(sozuKes, 300) : null; // art arda yazılmış ikinci komut da gelsin
    };
    const sozuKes = () => {
      if (s.yanitta) {
        s.kesik = true;
        gonder({ type: "response.done", status: "completed" });
      }
      sonlandir();
    };
    const ustMesaj = (ws, e) => {
      if (typeof e.data !== "string") return;
      const d = e.data;
      const etkin = ws === yukari;
      if (d.length > 1500 && d.includes('"response.output_audio.delta"')) {
        if (etkin) {
          s.cikisBayt += d.length;
          const a = d.indexOf('"delta":"') + 9;
          kapi.calar(((d.indexOf('"', a) - a) * 0.75) / 48, Date.now()); // 24 kHz, 16 bit
          if (s.sustu) s.olay.susan_kb = (s.olay.susan_kb || 0) + Math.round(d.length / 1024);
          else gonder(d);
        }
        return;
      }
      let x;
      try { x = JSON.parse(d); } catch { return; }
      if (!etkin) {
        if (x.type === "session.created" || x.type === "session.updated") { const b = ustBilgi.get(ws); if (b && b.hazir) b.hazir(); }
        else if (x.type === "openrouter.session.cost") maliyetIsle(ws, x);
        else if (x.type === "error") kaydet(env, "model_hata", { kod: x.error && x.error.code, mesaj: x.error && x.error.message, oturum: o.id, yedek: true });
        return;
      }
      s.olay[x.type] = (s.olay[x.type] || 0) + 1;
      switch (x.type) {
        case "session.created":
        case "session.updated":
          hazirOl();
          break;
        case "response.output_audio.delta":
          kapi.calar((String(x.delta || "").length * 0.75) / 48, Date.now());
          if (s.sustu) s.olay.susan_kb = (s.olay.susan_kb || 0) + Math.round(d.length / 1024);
          else gonder(d);
          break;
        case "response.created":
          s.yanitta = true;
          sonlandir(true); // önceki yanıtın sözü (geç gelen altyazı dahil) şimdi kapanır
          s.istekT = 0;
          s.yanitArac = s.sustu = s.kesik = false;
          gonder({ type: "response.created" });
          break;
        case "response.done": {
          s.yanitta = false;
          s.sonYanit = Date.now();
          kapi.bitti();
          s.tur++;
          const k = x.response && x.response.usage;
          if (k) topla(s.kullanim, k);
          if (s.sonuclar.length) sonuclariGonder();
          if (s.kesik) break;
          gonder({ type: "response.done", status: x.response && x.response.status });
          // Altyazı yanıt bittikten sonra da gelebiliyor: söz kısa süre sonra ya da yeni yanıt başlayınca kapanır.
          clearTimeout(s.sonlandirZ);
          s.sonlandirZ = setTimeout(sonlandir, 1500);
          komutaBak(); // komut tamamsa bekletmez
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
          if (x.delta && !s.kesik) {
            if (s.simdiki.length < 4000) s.simdiki += String(x.delta);
            altyaziGonder(false);
            komutaBak();
          }
          break;
        case "response.function_call_arguments.done":
          aracCalistir(x);
          break;
        case "openrouter.session.cost":
          maliyetIsle(ws, x);
          break;
        case "error": {
          const h = x.error || {};
          s.hata = `${h.code || ""} ${h.message || ""}`.slice(0, 300);
          kaydet(env, "model_hata", { kod: h.code, mesaj: h.message, param: h.param, oturum: o.id });
          gonder({ type: "hoca.hata", kod: h.code || "hata", tekrar: !!x.retryable });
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
        if (b.hazir) b.hazir();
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
          headers: { Upgrade: "websocket", Authorization: `Bearer ${izin.anahtar}`, "HTTP-Referer": ALAN, "X-Title": URUN_EN },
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
    const ekBilgi = () => ({ dil: o.dil, ad: o.ad, seviye: o.seviye, el: o.el, kulaklik: o.kulaklik, hafiza: o.hafiza, hatirla: o.hatirla, rehber: o.rehber, sap: o.sap, kamera: o.kamera, kameraAc: o.kameraAc });

    // ---- Arka plan yenilemesi (Gemini Live her yanıtta bütün geçmişi yeniden sayar; uzun derste maliyet büyür) ----
    const sakin = () => {
      const t = Date.now();
      if (s.yanitta) return false;
      // Model öğrencinin konuştuğunu ancak o susunca bildiriyor: soru iki bağlantının arasında kalıp yanıtsız kalmasın.
      if (kapi.konusuyor(t)) return false;
      // Hoca örnek ya da birlikte çalmanın bitmesini bekliyor: araç çağrısı yarım kalmasın. Komutu sesli okuduysa bekleyen çağrı
      // yok, mikrofon da kapalı: bağlantıyı değiştirmenin en sakin anı.
      if (s.bekleyenArac) return ayar.yazili_yenile > 0 && s.ustYazili >= ayar.yazili_yenile && ![s.bekleyenArac, ...s.kuyruk, ...s.tutulan.map((x) => x.c)].some((c) => c.call_id);
      if (s.gosterim && t - s.gosterim < 60000) return false;
      if (s.dinleniyor && t - s.dinleniyor < 60000) return false; // öğrenci çalarken ya da rapor beklenirken yenileme yok
      if (s.konusuyor && t - s.sonKonusma < 15000) return false;
      return t - s.sonKonusma > 5000 && t - s.sonYanit > 3500 && t - s.sonArac > 4000 && !(s.istekT && t - s.istekT < 10000);
    };
    const yenile = async () => {
      const t0 = Date.now();
      const r = await ustAc();
      if (s.bitti) {
        try { if (r.ws) r.ws.close(1000, "bitti"); } catch {}
        return;
      }
      if (!r.ws) {
        s.ustBasla = Date.now() - Math.max(0, ayar.yenile_sn - 60) * 1000;
        s.ustYazili = 0;
        kaydet(env, "yenileme_hata", { oturum: o.id, durum: r.durum, govde: String(r.govde || "").slice(0, 200) });
        return;
      }
      const yeni = r.ws;
      const b = ustBilgi.get(yeni);
      const ozet = ozetYaz(), kameraVardi = o.kamera;
      yeni.send(JSON.stringify(oturumAyari(ders, enst, o.adim, true, ayar, { ...ekBilgi(), ozet, yenileme: true })));
      await new Promise((c) => {
        b.hazir = c;
        setTimeout(c, 2500);
      });
      b.hazir = null;
      const sinir = Date.now() + 20000;
      while (!s.bitti && !b.kapandi && !sakin() && Date.now() < sinir) await uyu(250);
      if (s.bitti || b.kapandi || !sakin()) {
        try { yeni.close(1000, "vazgecildi"); } catch {}
        if (!s.bitti) s.ustBasla = Date.now() - Math.max(0, ayar.yenile_sn - 30) * 1000;
        s.ustYazili = 0;
        return;
      }
      const eski = yukari;
      yukari = yeni;
      s.ustBasla = Date.now();
      s.ustYazili = 0;
      s.uyar = false; // yeni bağlantı o sözleri görmedi
      if (o.kamera !== kameraVardi) komutSonucu(KAMERA_ACILDI, false); // kamera yeni bağlantı hazırlanırken açıldı
      s.yenileme++;
      s.kullanim.yenileme = s.yenileme;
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
      try { if (ilkUst.ws) ilkUst.ws.close(1000, "bitti"); } catch {}
      return;
    }
    if (!ilkUst.ws) {
      s.hata = `yukari ${ilkUst.durum} ${ilkUst.govde}`;
      await kaydet(env, "yukari_hata", { durum: ilkUst.durum, govde: ilkUst.govde, model: ayar.model });
      // Kopan ders yeniden bağlanıyorsa telefon denemeyi sürdürür ("yukari_"). Öbür türlü uygulama "internetini kontrol et"
      // diyordu; sorun öğrencinin internetinde değil.
      if (o.dondu != null && geciciRed(ilkUst)) return bitir("yukari_" + ilkUst.durum, null);
      return bitir("yogun", YOGUN[o.dil] || YOGUN.en);
    }
    yukari = ilkUst.ws;
    s.basla = s.sonYazim = s.ustBasla = Date.now();
    yukari.send(JSON.stringify(oturumAyari(ders, enst, o.adim, o.devam, ayar, { ...ekBilgi(), ozet: o.ozet, dondu: o.dondu })));
    zamanlayicilar.push(setTimeout(hazirOl, 1500)); // bazı modeller session.updated göndermeyebilir

    // Süre ve kota
    const izinliSn = Math.min(izin.kalan_sn, ayar.oturum_max_sn);
    const kotaBiter = izin.kalan_sn <= ayar.oturum_max_sn;
    if (izinliSn > 40) zamanlayicilar.push(setTimeout(() => gonder({ type: "hoca.uyari", kalan_sn: 30, kota: kotaBiter }), (izinliSn - 30) * 1000));
    zamanlayicilar.push(
      setTimeout(() => {
        if (kotaBiter) bitir("kota", izin.plan && izin.plan !== "ucretsiz" ? "Bu ayki canlı hoca süren doldu." : "Ücretsiz canlı hoca süren doldu.");
        else bitir("yenile", null);
      }, izinliSn * 1000)
    );
    zamanlayicilar.push(setInterval(() => yaz(false), 30000));
    // Yoklama 1.0.0 (2) ve sonrasında var; eski uygulamanın susması bir şey anlatmaz.
    if (ayar.kopuk_sn > 0) zamanlayicilar.push(setInterval(() => { if (s.yokluyor && Date.now() - s.sonGelen > ayar.kopuk_sn * 1000) bitir("kopuk", null); }, 1000));
    if (ayar.yenile_sn > 0 || ayar.yazili_yenile > 0)
      zamanlayicilar.push(
        setInterval(() => {
          if (s.bitti || s.yenileniyor || !hazir) return;
          const komuttan = ayar.yazili_yenile > 0 && s.ustYazili >= ayar.yazili_yenile;
          if (!komuttan && !(ayar.yenile_sn > 0 && Date.now() - s.ustBasla >= ayar.yenile_sn * 1000)) return;
          if (izinliSn * 1000 - (Date.now() - s.basla) < 60000) return;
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
            s.kare++;
            yukariGonder({ type: "input_video_buffer.append", video: x.d });
          }
          break;
        case "yakin":
          if (typeof x.d === "string" && x.d.length < 600000) {
            s.yakin++;
            gecmisEkle("uyg", "Öğrenci yakından net bir fotoğraf gönderdi.");
            yukariGonder({ type: "conversation.item.create", item: { type: "message", role: "user", content: [{ type: "input_image", image_url: "data:image/jpeg;base64," + x.d }] } });
            uygulamaMesaji(`[Uygulama] Bu, öğrencinin elinin ve enstrümanının yakından çekilmiş net fotoğrafı. ${adimVar ? adimMetni(ders, o.adim, o.ad, enst) : ""} Parmak, el ve bilek konumunu kısaca değerlendir; emin değilsen söyle.`);
          }
          break;
        case "rapor": {
          if (ders.puansiz) break;
          // Telefonun ölçümü: perde, nota, akor, akort ve zamanlama yalnız buradan gelir.
          const metin = temizMetin(x.metin, ayar.rapor_max);
          if (!metin) break;
          s.rapor++;
          s.dinleniyor = 0;
          gecmisEkle("uyg", `Telefon raporu: ${metin}`);
          gonder({ type: "hoca.rapor_alindi" });
          // Hocanın dinle aracı bekliyorsa rapor onun sonucu olur; değilse (öğrenci kendisi çaldı) ayrı mesaj.
          if (s.bekleyenArac && s.bekleyenArac.ad === "dinle") aracBitti(s.bekleyenArac, { rapor: metin });
          else uygulamaMesaji(`(Telefon raporu) ${metin}`);
          break;
        }
        case "arac_bitti": {
          const b = s.bekleyenArac;
          if (!b || b.ad === "dinle" || b.id !== x.cagri) break;
          aracBitti(b, { sure: x.sure, ozet: x.ozet, hata: x.hata ? String(x.hata) : null, durduruldu: !!x.durduruldu });
          break;
        }
        case "ogrenci_gosterim": {
          // Öğrenci örneği ya da birlikte çalmayı kendisi başlattı ya da bitirdi (hocanın aracı değil).
          if (s.bekleyenArac) break;
          const birlikte = x.ad === "birlikte";
          const ne = temizMetin(x.ozet, 300);
          if (x.basladi) {
            s.gosterim = Date.now();
            gecmisEkle("uyg", birlikte ? "Öğrenci rehber sesle birlikte çalmayı başlattı." : "Öğrenci örneği dinliyor.");
            uygulamaMesaji(`[Uygulama] Öğrenci ${birlikte ? "rehber sesle birlikte çalmayı" : "örneği dinlemeyi"} kendisi başlattı. Bitene kadar konuşma.`, false);
          } else {
            s.gosterim = 0;
            if (birlikte) {
              gecmisEkle("uyg", `Öğrenci rehber sesle birlikte çaldı${ne ? ` (${ne})` : ""}.`);
              uygulamaMesaji(`[Uygulama] Öğrenci ekrandaki alıştırmayı rehber sesle birlikte çaldı${ne ? ` (${ne})` : ""}; telefon bu turda ölçmedi, nota ya da zamanlama yorumu yapma. Kamerada gerçekten gördüğün bir şey varsa tek cümleyle söyle, sonra tek başına çalmasını öner.`);
            } else {
              gecmisEkle("uyg", "Öğrenci örneği dinledi.");
              uygulamaMesaji(`[Uygulama] Öğrenci örneği dinledi${ne ? ` (${ne})` : ""}.`, false);
            }
          }
          break;
        }
        case "dinleme_basladi":
          if (ders.puansiz) break;
          // Öğrenci "Çal" düğmesiyle kendisi başlattı: hoca beklesin.
          s.dinleniyor = Date.now();
          gecmisEkle("uyg", "Öğrenci çalmaya başladı (telefon dinliyor).");
          uygulamaMesaji("[Uygulama] Öğrenci şimdi çalıyor, telefon dinliyor. Rapor gelene kadar konuşma.", false);
          break;
        case "kontrol":
          gecmisEkle("uyg", "Öğrenci duruşuna bakmanı istedi.");
          uygulamaMesaji(`[Uygulama] Öğrenci duruşuna ve eline bakmanı istedi. Kameradaki son kareye göre kısaca değerlendir. ${adimVar ? adimMetni(ders, o.adim, o.ad, enst) : ""}`);
          break;
        case "kamera": {
          // Öğrenci kamerasını derste açtı. Hoca konuşuyorsa haber sözü bitince gider; bir çalma sürüyorsa hoca konuşmadan öğrenir.
          if (x.acik !== true || o.kamera) break;
          o.kamera = true;
          gecmisEkle("uyg", "Öğrenci kamerasını açtı.");
          const calma = s.bekleyenArac || s.gosterim || s.dinleniyor;
          komutSonucu(calma ? KAMERA_ACILDI : `${KAMERA_ACILDI} Görüntü daha yeni geliyor ve telefon henüz yerinde değil: şimdi ne gördüğünü ya da göremediğini söyleme, duruşunu ve tutuşunu değerlendirme, övme, adımı tamamlama. Yalnız tek kısa cümleyle telefonu kendisini, enstrümanını ve çalan ellerini gösterecek şekilde yerleştirmesini, hazır olunca söylemesini iste ve orada dur.`, !calma);
          break;
        }
        case "adim": {
          if (!adimVar) break;
          const n = Math.max(0, Math.min(ders.adimlar.length - 1, parseInt(x.n, 10) || 0));
          if (n === o.adim) break;
          o.adim = n;
          gecmisEkle("uyg", `Öğrenci uygulamada ${n + 1}. alıştırmaya geçti.`);
          uygulamaMesaji(`[Uygulama] Öğrenci uygulamada ${n + 1}. alıştırmaya geçti. ${adimMetni(ders, n, o.ad, enst)} Bu alıştırmayı kısaca anlat.`);
          break;
        }
        case "ping":
          s.yokluyor = true;
          gonder({ type: "hoca.nabiz" });
          break;
        case "bitir":
          bitir("istemci_bitirdi");
          break;
      }
    });
  }
}

// ---------- mikrofon kapısı: arkada hiç susmayan konuşma (televizyon) varken hoca susmasın ----------
// Gemini Live, arkada konuşma sürdükçe (0,005 rms'lik kısık televizyonda bile) öğrencinin sözünün bittiğini anlamıyor: selam vermiyor,
// soruya yanıt vermiyor (OpenRouter'da eşik ayarı yok). Arka planda konuşma gibi inip çıkan ses varken hocadan söz beklenirken
// mikrofon tutulur, öğrencinin sözü bitince modele sessizlik gider. Sessiz odada hiçbir parça değişmez.
// Kaynak: sofrato/sunucu/worker.js, arka planın ölçütü atolyem/sunucu/worker.js. Buraya özgü olan: çalgı sesi söz sayılmaz (yoksa
// hoca, öğrenci çalmayı bırakır bırakmaz söze girip sorusunu kesiyordu). Deneme: deneme/kapi.mjs, deneme/kapi-olcum.mjs.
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
/** Düzeyleri verilen ses (100 ms'lik parçalar; arka: arka planın düzeyi) çalgıya benziyor mu? Söz hecelerle inip çıkar; vurmalı
 *  çalgıda vuruşların arası boştur, telli ve nefesli çalgı düz sürer. Sözse boş metin. */
function calgiTuru(d, arka) {
  const l = d.map((v) => Math.sqrt(Math.max(0, v * v - arka * arka))), s = [...l].sort((a, b) => a - b);
  const ust = s[Math.floor(s.length * 0.9)];
  if (s[s.length >> 1] < ust * 0.27) return "vurmalı";
  const oynama = l.reduce((t, v, i) => t + (i ? Math.abs(v - l[i - 1]) : 0), 0) / (l.length - 1);
  return s[Math.floor(s.length * 0.1)] > ust * 0.42 && oynama < ust * 0.22 ? "düz" : "";
}
/** Biten ses çalgı mıydı? Emin olunmayan her ses (2,5 saniyeden kısası da) söz sayılır; çalışın ardından gelen soru çalgı
 *  sayılmasın diye son 1,5 saniyeye ayrıca bakılır. */
const calgiMi = (d, arka) => d.length >= 25 && !!calgiTuru(d.slice(-25), arka) && !!calgiTuru(d.slice(-15), arka);
/** tutMs: hocadan söz beklerken en uzun bekletme (0 kapalı). kat: öğrencinin sözü, arka planın son 20 saniyedeki en yüksek yerinin
 *  en az kaç katı (0 kapalı). */
function mikrofonKapisi(tutMs, kat) {
  const zemin = []; // arka planın düzeyleri: son 20 sn, öğrencinin sözü ve çaldığı sayılmaz
  let orta = 0, ust = 0, tepe = Infinity, esik = Infinity; // ortancaları, onda dokuzunun altında kaldığı düzey, en yükseği, sözün eşiği
  let sesli = true; // arka planda konuşma gibi inip çıkan ses var mı; ilk 0,8 saniyede bilinmez, var sayılır
  let son = []; // son 0,8 saniyenin düzeyleri
  let aday = []; // eşiği aşan ama henüz söz sayılmayan parçalar: [an, düzey]
  let soz = null; // öğrencinin süren (sessizlik giderken biten) sözü
  let bekleT = 0; // hocadan söz isteniyor
  let susT = 0; // öğrencinin sözü bitti, modele sessizlik gidiyor
  let hocaSon = 0; // hocanın iletilen sesi telefonda bu ana dek çalar
  let suruyor = false; // hocanın yanıtı bitmedi: sesi çalınıp bitse de model kendini hâlâ konuşuyor sayar
  let sozT = 0; // öğrencinin sözü en son bu anda sürüyordu
  let birikim = []; // iletilmeyen son parçalar
  const arkaPlan = (d) => {
    zemin.push(...d);
    // Beş saniyedir belirgin alçalmışsa (uzun bir çalış bitti) eskisi unutulur.
    const alcaldi = zemin.length > 50 && Math.max(...zemin.slice(-50)) < ust * 0.5;
    zemin.splice(0, zemin.length - (alcaldi ? 50 : 200));
    const n = zemin.length;
    if (n < 6) return;
    const sirali = [...zemin].sort((a, b) => a - b);
    orta = sirali[n >> 1];
    ust = sirali[Math.floor(n * 0.9)];
    tepe = sirali[n - 1];
    // Düz uğultu (vantilatör) hocayı susturmaz; onun düzeyi inip çıkmaz. Az dinlenmişse küçük oynama da konuşma sayılır.
    sesli = ust >= 0.002 && (n < 8 || ust > orta * (n < 30 ? 1.1 : orta < 0.008 ? 1.25 : 1.15));
    esik = kat > 0 ? Math.max(0.015, ust * 1.2) : Infinity;
  };
  const sozBasla = (t) => {
    const d = aday.map((a) => a[1]);
    soz = { bas: aday[0][0], son: t, esik, orta, ust, arka: tepe, tepe: Math.max(...d), tanimsiz: zemin.length < 30, d, uz: d.length };
    aday = [];
  };
  // Televizyon yüksekse söz erken bitmiş sayılır; arka plan kısıksa cümlenin alçalan sonu da sözdendir.
  const sozSiniri = () => soz.sinir || Math.max(soz.esik, Math.min(soz.tepe * 0.45, soz.arka * 1.5));
  /** Öğrencinin sözünü izler; az önce bittiyse true. Televizyonun yükselen sesi söz sayılmasın diye söz, arka plandan
   *  belirgin bir sıçrayışla başlar ve bitince düzey eski yerine döner (ya da söz zaten çok daha yüksektir). */
  const sozBitti = (d, t) => {
    son = [...son, d].slice(-8);
    if (!soz) {
      if (d > esik) aday.push([t, d]);
      else arkaPlan([d]);
      // Söze dönüşmedi: arka planın tepesi. Tek tek vuruşlar arka planı yüksek göstermesin diye payı sınırlıdır.
      while (aday.length && t - aday[0][0] >= 1200) arkaPlan([Math.min(aday.shift()[1], esik * 1.5)]);
      if (d > esik && aday.length >= 3 && Math.max(...aday.map((a) => a[1])) >= tepe * kat) sozBasla(t);
      return false;
    }
    soz.d.push(d);
    soz.tepe = Math.max(soz.tepe, d);
    if (d > sozSiniri()) {
      soz.son = t;
      soz.uz = soz.d.length;
    }
    // Arka plan daha tanınmadan başlayan söz: 1,2 saniyedir kendi en yüksek yerlerinin yarısını bulmuyorsa bitmiştir.
    const yarisi = soz.tanimsiz && soz.d.length > 12 ? [...soz.d].sort((a, b) => b - a).slice(0, 3).reduce((a, b) => a + b, 0) / 6 : 0;
    const erken = Math.max(...soz.d.slice(-12)) < yarisi;
    // Tek vuruştan ya da vurmalı çalgıdan sonra daha uzun beklenir: sıradaki vuruş aynı çalıştandır.
    const vurus = t - soz.son >= 800 && (soz.uz <= 3 || calgiTuru(soz.d.slice(Math.max(0, soz.uz - 25), soz.uz), soz.orta) === "vurmalı");
    const sustu = t - soz.son >= (vurus ? 1700 : 800);
    if (erken || (sustu && (soz.tepe >= soz.arka * 2.2 || ortanca(son) <= Math.max(0.008, soz.ust * 1.2)))) {
      if (calgiMi(soz.d.slice(0, erken ? -12 : soz.uz), soz.orta)) {
        soz = null;
        return false;
      }
      if (erken) soz.sinir = yarisi;
      return true;
    }
    if (!sustu && t - soz.bas > 20000 && calgiMi(soz.d.slice(0, soz.uz), soz.orta)) {
      // Uzun çalış arka plan sayılmaz: izlenmeyi sürdürür.
      soz.bas = t;
      soz.uz -= soz.d.length - 50;
      soz.d = soz.d.slice(-50);
    } else if (sustu || t - soz.bas > 20000) {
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
    /** Hocadan söz bekleniyor. */
    iste(t) {
      yeniden();
      if (tutMs > 0) bekleT = t;
    },
    /** Hocanın ms uzunluğunda sesi geldi. Söz yeni başlıyorsa bekletilen ses atılır. */
    calar(ms, t) {
      if (bekleT || susT || t >= hocaSon) {
        yeniden();
        birikim = [];
      }
      hocaSon = Math.max(hocaSon, t + 300) + ms; // telefon çalmaya biraz geç başlar; önceki sözü sürüyorsa ardına eklenir
      suruyor = true;
    },
    /** Hocanın yanıtı bitti (sesi telefonda sürüyor olabilir). */
    bitti() {
      suruyor = false;
    },
    /** Öğrenci hocanın sözünü kesti: kulaklıkta uygulama sesi durdurur. */
    kesildi() {
      hocaSon = 0;
      suruyor = false;
    },
    /** Öğrenci konuşuyor (ya da çalıyor), yeni sustu ya da sorusuna yanıt bekliyor. */
    konusuyor(t) {
      return t - sozT < 5000 || (aday.length > 1 && t - aday.at(-1)[0] < 1200);
    },
    /** Telefondan gelen 100 ms'lik parça; modele iletilecek parçaları verir. */
    parca(ses, t) {
      const d = pcmDuzeyi(ses);
      if (soz || susT) sozT = t;
      if (susT) {
        // Yeni söz, biten sesin (belki bir vuruşun) yüksekliğine göre değil arka plana göre tanınır.
        const y = d > Math.min(sozSiniri(), Math.max(esik, tepe * kat));
        aday = aday.filter((a) => t - a[0] < 1200);
        if (y) aday.push([t, d]);
        else arkaPlan([d]);
        if (y && aday.length > 1) {
          // Kısa bir ara vermiş, sürdürüyor: yutulan başı da iletilir.
          susT = 0;
          sozBasla(t);
        } else if (t - susT > 5000) yeniden(); // yanıt gelmedi
        else {
          birikim = [...birikim, ses].slice(-8);
          return [SESSIZ_PARCA];
        }
      } else if (sozBitti(d, t)) {
        if (sesli) {
          // Söz, hocadan yanıt beklenirken söylendiyse bekletilmişti: önce o gider.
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
      } else if (sesli && tutMs > 0 && !soz && t < hocaSon + (suruyor ? 2500 : 0)) {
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

// ---------- öz test: sunucu içinden gerçek modelle kısa bir ders anı ----------
// istek: {enstruman, ders, adim, rapor (metin) | metin (öğrenci sorusu) | ses_url, kare_url, model, bekle, yanit}
async function ozTest(env, istek) {
  const m = merkez(env);
  const anahtar = await m.anahtar();
  if (!anahtar) return { ok: false, neden: "anahtar yok" };
  const ayar = await m.ayarlar();
  const model = istek.model || ayar.model;
  const bulunan = await oturumDersi(await icerik(), istek.enstruman || "gitar", istek.ders || "gitar-1");
  if (!bulunan) return { ok: false, neden: "ders yok" };
  const { enst, ders } = bulunan;
  const adim = Math.max(0, Math.min((ders.adimlar || []).length - 1, +istek.adim || 0));
  const once = await m.anahtarDurumu();
  const t0 = Date.now();
  const sonuc = { model, ders: ders.id, adim, olaylar: {}, ilkSesMs: null, sesBayt: 0, araclar: [], hatalar: [], altyazi: "" };
  const izinli = (u) => typeof u === "string" && /^https:\/\/(openrouter\.ai|raw\.githubusercontent\.com)\//.test(u);
  const al = (u) => fetch(u).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null);
  const [kare, sesHam] = await Promise.all([izinli(istek.kare_url) ? al(istek.kare_url) : null, izinli(istek.ses_url) ? al(istek.ses_url) : null]);
  const soru = sesHam ? pcm16k(sesHam, +istek.ses_hz || 24000) : null;
  const b64 = (ab) => {
    const u = ab instanceof Uint8Array ? ab : new Uint8Array(ab);
    let t = "";
    for (let i = 0; i < u.length; i += 0x8000) t += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
    return btoa(t);
  };
  const r = await fetch(`${OR}/alpha/realtime?model=${encodeURIComponent(model)}`, { headers: { Upgrade: "websocket", Authorization: `Bearer ${anahtar}`, "HTTP-Referer": ALAN, "X-Title": URUN_EN + " test" } });
  if (r.status !== 101) return { ok: false, durum: r.status, govde: (await r.text()).slice(0, 800) };
  const ws = r.webSocket;
  ws.accept();
  let bittiCoz;
  const bitti = new Promise((c) => (bittiCoz = c));
  let yanitSayisi = 0;
  const hedefYanit = Math.max(1, Math.min(4, +istek.yanit || 1));
  let soruT = 0;
  ws.addEventListener("message", (e) => {
    let x;
    try { x = JSON.parse(e.data); } catch { return; }
    sonuc.olaylar[x.type] = (sonuc.olaylar[x.type] || 0) + 1;
    if (x.type === "response.output_audio.delta") {
      if (sonuc.ilkSesMs === null && soruT) sonuc.ilkSesMs = Date.now() - soruT;
      sonuc.sesBayt += Math.round((x.delta || "").length * 0.75);
    } else if (x.type === "response.output_audio_transcript.delta" && typeof x.delta === "string") {
      sonuc.altyazi += x.delta;
    } else if (x.type === "response.done") {
      sonuc.kullanim = sonuc.kullanim || {};
      if (x.response && x.response.usage) topla(sonuc.kullanim, x.response.usage);
      yanitSayisi++;
      sonuc.altyazi += " ‖ ";
      if (yanitSayisi >= hedefYanit) bittiCoz();
    } else if (x.type === "response.function_call_arguments.done") {
      sonuc.araclar.push({ ad: x.name, arg: x.arguments });
      ws.send(JSON.stringify({ type: "conversation.item.create", item: { type: "function_call_output", call_id: x.call_id, output: JSON.stringify(x.name === "dinle" ? { durum: "dinleniyor", mesaj: "Telefon dinliyor. Sus; rapor gelince değerlendir." } : { durum: "tamam" }) } }));
    } else if (x.type === "error") sonuc.hatalar.push(x.error);
  });
  const ek = { dil: dilKodu(istek.dil), seviye: istek.seviye || "", el: istek.el === "sol" ? "sol" : "sag", kulaklik: !!istek.kulaklik, hatirla: !!istek.hatirla, hafiza: istek.hafiza ? temizMetin(istek.hafiza, 1500) : "", rehber: !!istek.rehber };
  ws.send(JSON.stringify(oturumAyari(ders, enst, adim, !!istek.devam, ayar, ek)));
  await new Promise((c) => setTimeout(c, 800));
  if (kare) ws.send(JSON.stringify({ type: "input_video_buffer.append", video: b64(kare) }));
  if (istek.gecmis) ws.send(JSON.stringify({ type: "conversation.item.create", item: { type: "message", role: "user", content: [{ type: "input_text", text: temizMetin(istek.gecmis, 2000) }] } }));
  soruT = Date.now();
  if (soru) {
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
    soruT = Date.now();
  } else {
    const metin = istek.rapor ? `(Telefon raporu) ${temizMetin(istek.rapor, 1600)}` : istek.metin || "[Uygulama] Ders başladı. Öğrenciyi tek kısa cümleyle selamla ve şu anki alıştırmayı kısaca anlat.";
    ws.send(JSON.stringify({ type: "conversation.item.create", item: { type: "message", role: "user", content: [{ type: "input_text", text: metin }] } }));
    ws.send(JSON.stringify({ type: "response.create" }));
  }
  await Promise.race([bitti, new Promise((c) => setTimeout(c, Math.min(45000, +istek.bekle || 25000)))]);
  sonuc.sureMs = Date.now() - t0;
  try { ws.close(1000, "test"); } catch {}
  await new Promise((c) => setTimeout(c, 4000));
  const sonra = await m.anahtarDurumu();
  sonuc.maliyet = once.kullanim != null && sonra.kullanim != null ? +(sonra.kullanim - once.kullanim).toFixed(5) : null;
  sonuc.sesSn = +(sonuc.sesBayt / 48000).toFixed(1);
  sonuc.ok = sonuc.sesBayt > 0;
  return sonuc;
}

// ---------- Uzun ders denemesi (yalnız yönetim kanalından) ----------
// Gerçek oturum yolundan (Oturum DO, arka plan yenilemesi dahil) geçen tarayıcısız bir öğrenci. Kareler kare_ms'de bir;
// konuşma modunda mikrofon sesi (sessizlik) 100 ms'lik parçalarla akar; aralik_sn'de bir önceden seslendirilmiş bir
// soru sorulur. Hoca "dinle" deyince (ya da 45 sn çaldırmazsa öğrenci kendisi "Çal"a basar) öğrenci çalar: çalma
// süresince modele ses gitmez (sessiz_calma, uygulamadaki gibi), sonra alıştırmaya göre üretilmiş bir telefon raporu
// gider. Ölçülenler: dakika maliyeti, rapordan sonra ilk ses, araç kullanımı, hocanın ilk sözleri (elle okumak için).
// Cron çağrısı en çok 15 dk sürebildiği için deneme en çok 13 dk.
function testRaporu(ders, adim, deneme, enst) {
  const a = (ders.adimlar || [])[adim];
  const iyi = deneme % 3 === 2; // her üç denemeden biri başarılı
  if (!a && enst && enst.dinleme === "vurmali")
    return iyi
      ? "Vurmalı alıştırma (desen DT-TD-T-), tempo 80, 2 tur: 12 vuruştan 12'si zamanında (ortalama 28 ms). Tını: düm ve tek iyi ayrışıyor."
      : "Vurmalı alıştırma (desen DT-TD-T-), tempo 80, 2 tur: 12 vuruştan 8'i zamanında; 2 vuruş duyulmadı. En çok zorlanılan yer: desenin 4. vuruşu (Tek), ortalama 110 ms geç. Tını: 6 Düm vuruşunun 2 tanesi tiz çıktı (derinin ortasına vurmalı).";
  if (!a) return iyi ? "Serbest çalma: 24 nota algılandı, ortalama perde sapması 6 sent, tempo düzenli (±40 ms)." : "Serbest çalma: 18 nota algılandı; 3 nota yarım ses pes (Fa yerine Mi), tempo hızlanıyor (ilk ölçü 60, son ölçü 74).";
  const h = a.hedef || {};
  if (a.tur === "akort") {
    const ak = akortu(enst);
    const teller = String(h.teller || (ak && ak.teller.join(" ")) || "").split(/\s+/).filter(Boolean);
    const adlar = ak && ak.adlar && ak.adlar.length === teller.length ? ak.adlar : null;
    return "Akort ölçümü" + (adlar ? "" : " (kalından inceye)") + ": " + teller.map((t, i) => `${adlar ? adlar[i] : `${teller.length - i}. tel`} ${notaAdi(t)}: ${iyi ? (i % 2 ? "+3 sent, doğru" : "−4 sent, doğru") : i === 0 ? "+28 sent tiz" : i === 2 ? "−41 sent pes" : "doğru"}`).join("; ") + ".";
  }
  if (a.tur === "bul" && h.notalar) {
    const n = String(h.notalar).split(/\s+/).filter(Boolean);
    return n.map((x, i) => (iyi || i > 0 ? `${notaAdi(x)} bulundu, ${iyi ? "+4" : "−7"} sent, 2 saniye sabit tutuldu` : `${notaAdi(x)} aranırken yarım ses pes notada (${notaAdi(x)}♭, −100 sent) duruldu; hedef bulunamadı`)).join("; ") + ".";
  }
  if (a.tur === "durus") return "Bu alıştırmada telefon ölçümü yok; değerlendirmeyi kameraya göre yap.";
  if (a.tur === "nota" && h.notalar) {
    const notalar = String(h.notalar).split(/\s+/).filter((n) => n && n !== "-");
    const satir = notalar.map((n, i) => (iyi ? `${notaAdi(n)} doğru` : i === 1 ? `${notaAdi(n)} yerine yarım ses pes çalındı (−96 sent)` : i === notalar.length - 1 ? `${notaAdi(n)} eksik (algılanmadı)` : `${notaAdi(n)} doğru`));
    return `Hedef ${notalar.length} nota, tempo ${h.tempo || 60}. ${satir.join("; ")}. Doğruluk ${iyi ? notalar.length : notalar.length - 2}/${notalar.length}. Zamanlama: ${iyi ? "ortalama 35 ms, düzenli" : "ortalama 140 ms geç, hızlanma yok"}.`;
  }
  if (a.tur === "akor" && h.akorlar) {
    const akorlar = String(h.akorlar).split(/\s+/).filter(Boolean);
    return akorlar.map((k, i) => (iyi ? `${akorAdi(k)} akoru doğru (bütün teller net)` : i === 0 ? `${akorAdi(k)} akoru tanındı ama 5. tel boğuk (parmak komşu teli kapatıyor olabilir)` : `${akorAdi(k)} yerine geçişte 1,2 sn boşluk; akor doğru`)).join("; ") + `. Vuruşlar: ${iyi ? "16 vuruştan 15'i zamanında" : "16 vuruştan 11'i zamanında, 5'i geç"}.`;
  }
  if (a.tur === "ritim") return iyi ? "Ritim: 16 vuruştan 15'i zamanında (±50 ms), tempo sabit." : "Ritim: 16 vuruştan 10'u zamanında; yukarı vuruşlar ortalama 120 ms erken, tempo 70'ten 78'e hızlandı.";
  return iyi ? "Çalma: notalar ve tempo düzenli." : "Çalma: ses algılandı ama çok az nota (3); telefona yaklaşıp daha net çalmalı.";
}

async function uzunTest(env, istek) {
  const m = merkez(env);
  const ayar = await m.ayarlar();
  const dk = Math.min(13, Math.max(1, Number(istek.dk) || 10));
  const aralikMs = Math.max(15, Number(istek.aralik_sn) || 50) * 1000;
  const calmaMs = Math.max(4, Math.min(30, Number(istek.calma_sn) || 10)) * 1000;
  const sessizCalma = istek.sessiz_calma !== false && istek.sessiz_calma !== 0;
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
  const ic = await icerik();
  const bulunan = await oturumDersi(ic, istek.enstruman || "gitar", istek.ders || "gitar-1");
  const sonuc = {
    dk, aralik_sn: aralikMs / 1000, calma_sn: calmaMs / 1000, sessiz_calma: sessizCalma, yenile_sn: istek.yenile_sn ?? ayar.yenile_sn, model: istek.model || ayar.model,
    enstruman: istek.enstruman || "gitar", ders: bulunan ? bulunan.ders.id : null, kareSayisi: kareler.length, soruSayisi: sorular.length,
    kare: 0, soru: 0, yakin: 0, yanit: 0, rapor: 0, dinleArac: 0, kendiCal: 0, sesSn: 0, ilkSesMs: [], raporIlkSesMs: [], araclar: {}, olaylar: {}, hatalar: [], durdu: null, sozler: [], adimlar: [], iz: [], yazili: 0,
  };
  if (!bulunan) return { ...sonuc, ok: false, neden: "ders yok" };
  // Kare ve sorular isteğe bağlı: müzik dersinin asıl girdisi telefon raporlarıdır (testRaporu üretir).
  const once = await m.anahtarDurumu();
  const id = env.OTURUM.newUniqueId();
  const u = new URL(ALAN + "/api/canli");
  u.searchParams.set("cihaz", "oztest-" + rastgele(18).replace(/[^a-zA-Z0-9]/g, "x"));
  u.searchParams.set("enstruman", sonuc.enstruman);
  u.searchParams.set("ders", sonuc.ders);
  u.searchParams.set("adim", String(Math.max(0, Number(istek.adim) || 0)));
  u.searchParams.set("platform", "oztest");
  u.searchParams.set("gosterim", "1");
  if (istek.rehber) u.searchParams.set("rehber", "1");
  // kamera_sn: ders kamera kapalı başlar, öğrenci kamerasını bu saniyede açar.
  const kameraMs = Math.max(0, Number(istek.kamera_sn) || 0) * 1000;
  if (istek.kamera === false || kameraMs) u.searchParams.set("kamera", "0");
  if (kameraMs) u.searchParams.set("kamera_ac", "1");
  if (istek.dil) u.searchParams.set("dil", istek.dil);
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
  let calmaBitis = 0; // hocanın sesi uygulamada bu ana kadar çalar (24 kHz PCM16)
  let sonYanitBitti = 0;
  let soruT = 0, raporT = 0;
  let ilkSesBekle = false, raporSesBekle = false;
  let kareNo = 0;
  let adim = Math.max(0, Number(istek.adim) || 0);
  let calma = null; // { bitis } öğrenci çalıyor
  let gosterimBitis = 0; // hoca örnek ya da birlikte çalıyor: uygulama gibi bu sırada mikrofon gönderilmez
  let deneme = 0;
  let sonDinle = Date.now();
  let soz = "";
  // Zaman çizelgesi: hocanın ne zaman konuştuğu, araçlar, çalma ve raporlar (bekleme davranışını görmek için).
  let yanitSesi = false, yanitAcik = false, gecAltyazi = false;
  const izle = (m) => {
    if (sonuc.iz.length < 180) sonuc.iz.push(`${((Date.now() - (sonuc.basla || Date.now())) / 1000).toFixed(1)} ${m}`);
  };
  const calmaBaslat = (kendi) => {
    if (calma || bulunan.ders.puansiz) return;
    izle(kendi ? "çal (öğrenci kendisi)" : "çal (hoca dinle dedi)");
    if (kendi) {
      sonuc.kendiCal++;
      gonder({ type: "dinleme_basladi" });
    } else sonuc.dinleArac++;
    // Uygulama gibi: hoca konuşmayı bitirsin, bir ölçü say, sonra öğrenci çalar.
    calma = { bas: Math.max(Date.now(), calmaBitis) + 2500, bitis: Math.max(Date.now(), calmaBitis) + 2500 + calmaMs };
  };
  ws.addEventListener("message", (e) => {
    let x;
    try { x = JSON.parse(e.data); } catch { return; }
    sonuc.olaylar[x.type] = (sonuc.olaylar[x.type] || 0) + 1;
    const t = Date.now();
    if (x.type === "hoca.hazir") {
      if (!kareMs) kareMs = Number(x.kare_ms) || 5000;
      hazirCoz(x);
    } else if (x.type === "response.created") {
      yanitSesi = false;
      yanitAcik = true;
      gecAltyazi = false;
      izle("yanıt+");
    } else if (x.type === "response.output_audio.delta" && typeof x.delta === "string") {
      if (!yanitSesi) {
        yanitSesi = true;
        izle("ses+");
      }
      const sn = (x.delta.length * 0.75) / 48000;
      sonuc.sesSn += sn;
      calmaBitis = Math.max(calmaBitis, t) + sn * 1000;
      if (ilkSesBekle && soruT) {
        sonuc.ilkSesMs.push(t - soruT);
        ilkSesBekle = false;
      }
      if (raporSesBekle && raporT) {
        sonuc.raporIlkSesMs.push(t - raporT);
        raporSesBekle = false;
      }
    } else if (x.type === "hoca.altyazi") {
      soz += x.d || "";
      if (!yanitAcik && !gecAltyazi) {
        gecAltyazi = true;
        izle("altyazı yanıttan sonra geldi");
      }
    } else if (x.type === "hoca.yazili") {
      sonuc.yazili++;
      izle(`YAZIYLA ÇAĞRI kurtarıldı: ${x.ad}`);
    } else if (x.type === "speech_started") {
      izle("öğrenci konuştu (VAD)");
    } else if (x.type === "response.done") {
      yanitAcik = false;
      izle(`yanıt- ${x.status || ""} (ses ${Math.max(0, (calmaBitis - t) / 1000).toFixed(1)} sn daha çalacak)`);
      sonuc.yanit++;
      sonYanitBitti = t;
      if (soz && sonuc.sozler.length < 40) sonuc.sozler.push(`[${Math.round((t - (sonuc.basla || t)) / 1000)} sn, adım ${adim + 1}] ${soz.trim().slice(0, 400)}`);
      soz = "";
    } else if (x.type === "hoca.arac") {
      sonuc.araclar[x.ad] = (sonuc.araclar[x.ad] || 0) + 1;
      izle(`araç ${x.ad}${x.ek ? ` (${alistirmaAdi(x.ek)})` : ""}`);
      if (x.ad === "dinle") {
        sonDinle = t;
        calmaBaslat(false);
      } else if (x.ad === "adim") {
        adim = x.n;
        deneme = 0;
        sonuc.adimlar.push({ n: x.n + 1, sn: Math.round((t - (sonuc.basla || t)) / 1000) });
      } else if (x.ad === "ornek" || x.ad === "birlikte" || x.ad === "vurus") {
        // Uygulama gibi: hoca sussun, örneği (4-8 sn), birlikte çalmayı (sayım + 2 tur) ya da vuruş resmini (tekrar sn) çal, sonra bildir.
        const sure = x.ad === "birlikte" ? 9 : x.ad === "vurus" ? Math.max(1, x.tekrar || 3) : 5;
        const bas = Math.max(t, calmaBitis) + 400;
        sonDinle = t;
        gosterimBitis = bas + sure * 1000;
        sonuc.gosterim = (sonuc.gosterim || 0) + 1;
        setTimeout(() => {
          izle(`${x.ad} bitti, sonuç yollandı`);
          gonder({ type: "arac_bitti", ad: x.ad, cagri: x.cagri, sure, ozet: x.ad === "vurus" ? `${x.vurus} vuruşu resimli rehberde gösterildi (test)` : `${x.ad === "birlikte" ? "Birlikte çalındı" : "Örnek çalındı"} (test${x.ek ? `: ${alistirmaAdi(x.ek)}` : ""})` });
        }, gosterimBitis - t);
      } else if (x.ad === "yakin" && kareler.length) setTimeout(() => { sonuc.yakin++; gonder({ type: "yakin", d: kareler[kareNo % kareler.length] }); }, 3000);
    } else if (x.type === "hoca.durdu") {
      sonuc.durdu = { kod: x.kod, neden: x.neden || null, sn: Math.round((t - (sonuc.basla || t)) / 1000) };
    } else if (x.type === "hoca.hata" || x.type === "error") {
      sonuc.hatalar.push(String(JSON.stringify(x)).slice(0, 200));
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
  let soru = null;
  let soruNo = 0;
  let sonrakiSoru = sonuc.basla + aralikMs;
  sonDinle = sonuc.basla;
  await new Promise((coz) => {
    const kareGonder = () => {
      if (sonuc.durdu || !kareler.length || Date.now() < sonuc.basla + kameraMs) return;
      sonuc.kare++;
      gonder({ type: "kare", d: kareler[kareNo++ % kareler.length] });
    };
    const kareZ = setInterval(kareGonder, kareMs);
    if (kameraMs)
      setTimeout(() => {
        izle("öğrenci kamerasını açtı");
        kareGonder();
        gonder({ type: "kamera", acik: true });
      }, kameraMs + 50);
    const sesZ = setInterval(() => {
      const t = Date.now();
      if (sonuc.durdu || t >= bitis) {
        clearInterval(sesZ);
        clearInterval(kareZ);
        coz();
        return;
      }
      if (calma) {
        if (t >= calma.bitis) {
          // Çalma bitti: telefon raporu gider.
          const metin = testRaporu(bulunan.ders, adim, deneme++, bulunan.enst);
          calma = null;
          sonuc.rapor++;
          raporT = Date.now();
          raporSesBekle = true;
          izle("rapor yollandı");
          gonder({ type: "rapor", metin });
          sonDinle = t;
        } else if (!sessizCalma || t < calma.bas) gonder({ type: "ses", d: b64(sessiz) });
        return; // çalarken soru sorulmaz; sessiz_calma açıksa modele ses gitmez
      }
      if (t < calmaBitis) return; // hoca konuşurken mikrofon gönderilmez (kulaklıksız uygulama)
      if (t < gosterimBitis) return; // örnek ya da birlikte çalma sürüyor
      // Hoca 75 sn boyunca çaldırmadıysa (göster ve birlikte çal dahil) öğrenci "Çal"a kendisi basar.
      if (!soru && t - sonDinle > 75000 && t - sonYanitBitti > 3000) {
        calmaBaslat(true);
        return;
      }
      if (!soru && sorular.length && t >= sonrakiSoru && t - sonYanitBitti > 2000) {
        soru = { veri: sorular[soruNo++ % sorular.length], i: 0 };
        sonuc.soru++;
        izle(`soru ${((soruNo - 1) % sorular.length) + 1} başladı`);
      }
      if (soru) {
        gonder({ type: "ses", d: b64(soru.veri.subarray(soru.i, soru.i + 3200)) });
        soru.i += 3200;
        if (soru.i >= soru.veri.length) {
          soru = null;
          izle("soru bitti");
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
  await new Promise((c) => setTimeout(c, 8000));
  const satir = await env.DB.prepare("SELECT sure_sn, kare, yakin, ses_sn, tur, rapor, kullanim, kapanis FROM oturum WHERE id = ?").bind(id.toString()).first().catch(() => null);
  let k = {};
  try { k = JSON.parse((satir && satir.kullanim) || "{}"); } catch {}
  const sonra = await m.anahtarDurumu();
  const ortanca = (a) => {
    const x = a.slice().sort((p, q) => p - q);
    return x.length ? { orta: x[Math.floor(x.length / 2)], en_cok: x[x.length - 1], n: x.length } : null;
  };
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
    kullanimOzet: { girdi: k.input_tokens, cikti: k.output_tokens, girdiSes: k["input_token_details.audio_tokens"], girdiGorsel: k["input_token_details.image_tokens"], girdiMetin: k["input_token_details.text_tokens"], onbellek: k["input_token_details.cached_tokens"], ciktiSes: k["output_token_details.audio_tokens"] },
    ilkSesMs: ortanca(sonuc.ilkSesMs),
    raporIlkSesMs: ortanca(sonuc.raporIlkSesMs),
    sesSn: Math.round(sonuc.sesSn),
  };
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

// ---------- yönetim ----------
async function yonetim(req, env, url, ctx) {
  const yol = url.pathname;
  if (yol === "/yonetim/donus" || yol.startsWith("/yonetim/donus/")) {
    const durum = yol.split("/")[3] || url.searchParams.get("state") || "";
    const sonuc = await merkez(env).pkceBitir(url.searchParams.get("code") || "", durum);
    return sayfa(sonuc.ok ? "OpenRouter bağlandı ✓" : "Bağlanamadı", sonuc.ok ? "<p>Canlı hoca artık çalışıyor. Bu sekmeyi kapatabilirsin.</p>" : `<p>${kacis(sonuc.neden)}</p>`);
  }
  const kod = url.searchParams.get("kod") || "";
  if (!env.YONETIM_KODU || kod !== env.YONETIM_KODU) return new Response("Yetki yok", { status: 403 });
  const m = merkez(env);
  if (yol === "/yonetim/bagla") return Response.redirect(await m.pkceBasla(ALAN + "/yonetim/donus"), 302);
  if (yol === "/yonetim/ayar" && req.method === "POST") {
    const f = await req.formData();
    await m.ayarKaydet(Object.fromEntries(f));
    return Response.redirect(`${ALAN}/yonetim?kod=${encodeURIComponent(kod)}`, 303);
  }
  if (yol === "/yonetim/test") {
    const q = Object.fromEntries(url.searchParams);
    delete q.kod;
    const s = await ozTest(env, { ...q, adim: +q.adim || 0, yanit: +q.yanit || 1 });
    await kaydet(env, "oz_test", s);
    return json(s);
  }
  const [a, ayar, bugun, son, bild, adimlar] = await Promise.all([
    m.anahtarDurumu(),
    m.ayarlar(),
    env.DB.prepare("SELECT sn, oturum FROM gunluk WHERE gun = ?").bind(gun()).first(),
    env.DB.prepare("SELECT id, cihaz, enstruman, ders, adim, model, basla, sure_sn, kare, yakin, tur, rapor, kapanis, platform FROM oturum ORDER BY basla DESC LIMIT 30").all(),
    env.DB.prepare("SELECT zaman, veri FROM kayit WHERE tur = 'bildirim' ORDER BY zaman DESC LIMIT 20").all(),
    adimOku(env, gun(Date.now() - 6 * 86400e3)), // son 7 gün
  ]);
  const zaman = (t) => new Date(t + 3 * 3600e3).toISOString().slice(5, 16).replace("T", " ");
  const bildirimler = (bild.results || [])
    .map((k) => {
      let v = {};
      try { v = JSON.parse(k.veri); } catch {}
      return `<tr><td>${zaman(k.zaman)}</td><td>${kacis(v.neden)}</td><td>${kacis(v.not)}</td><td>${kacis(v.ders || "")} ${v.adim != null ? v.adim + 1 : ""}</td><td>${(v.notlar || []).map((n) => kacis(n.metin)).join("<br>")}</td></tr>`;
    })
    .join("");
  const satirlar = (son.results || [])
    .map((o) => `<tr><td>${zaman(o.basla)}</td><td>${kacis(o.cihaz).slice(0, 8)}</td><td>${kacis(o.enstruman)}</td><td>${kacis(o.ders)}</td><td>${o.adim + 1}</td><td>${Math.round(o.sure_sn / 6) / 10} dk</td><td>${o.kare}/${o.yakin}</td><td>${o.tur}/${o.rapor}</td><td>${kacis(o.kapanis || "açık")}</td><td>${kacis(o.platform)}</td></tr>`)
    .join("");
  const alan = (k, etiket) => `<label>${etiket}<input name="${k}" value="${kacis(ayar[k])}"></label>`;
  const adimSatirlari = SAYAC_PLATFORM.flatMap((p) =>
    ["basla", "secim", ...HOCA_ADIMI, ...EK_ADIM.slice(2), "tavan"].map((ad) => {
      const r = adimlar.filter((x) => x.platform === p && x.adim === ad);
      const top = (k) => r.reduce((n, x) => n + (x[k] || 0), 0);
      return r.length ? `<tr><td>${p === "ios" ? "iPhone" : "Android"}</td><td>${ad}</td><td>${top("sayi")}</td><td>${top("dis")}</td><td>${top("biz")}</td><td>${top("robot")}</td></tr>` : "";
    }),
  ).join("");
  return sayfa(
    `${URUN} yönetim`,
    `<h2>OpenRouter</h2>
<p>${a.bagli ? `Bağlı ✓ (${kacis(a.kaynak)}, etiket: ${kacis(a.etiket)}). Harcanan: ${a.kullanim ?? "?"} USD, bugün: ${a.gunluk ?? "?"} USD, limit: ${a.limit ?? "yok"}, kalan: ${a.kalan ?? "?"}` : "Bağlı değil."}</p>
<p><a class="dugme" href="/yonetim/bagla?kod=${encodeURIComponent(kod)}">${a.bagli ? "Anahtarı yenile" : "OpenRouter'ı bağla"}</a> (anahtar sınırı ${kacis(ayar.anahtar_limit_usd)} USD)</p>
<h2>Bugün</h2><p>${Math.round(((bugun && bugun.sn) || 0) / 60)} dk canlı ders, ${(bugun && bugun.oturum) || 0} oturum. Günlük tavan ${Math.round(ayar.gunluk_tavan_sn / 60)} dk.</p>
<h2>Ayarlar</h2>
<form method="post" action="/yonetim/ayar?kod=${encodeURIComponent(kod)}">
${alan("model", "Model")}${alan("kare_ms", "Kare aralığı (ms)")}${alan("kare_esik", "Durgun görüntüde kare atlama eşiği (0 kapalı)")}${alan("kare_max_ms", "Durgun görüntüde en uzun kare aralığı (ms)")}${alan("ucretsiz_sn", "Ücretsiz süre (sn)")}${alan("ucretsiz_donem", "Ücretsiz süre dönemi (toplam / ay / gun)")}${alan("gunluk_tavan_sn", "Ücretsiz denemeler: günlük tavan (sn)")}${alan("odemeli_tavan_sn", "Abone ve ek dakika: günlük güvenlik tavanı (sn)")}${alan("ip_gunluk_sn", "Ağ başına günlük (sn)")}${alan("inceleme_bitis", "Mağaza incelemesi bitişi (ISO tarih; geçmiş tarih kapatır)")}${alan("inceleme_sn", "İnceleme sürerken ücretsiz süre (sn)")}${alan("inceleme_ip_sn", "İnceleme sürerken ağ başına günlük (sn)")}${alan("oturum_max_sn", "Tek oturum (sn)")}${alan("yenile_sn", "Model bağlantısını arka planda yenile (sn, 0 kapalı)")}${alan("kopuk_sn", "Bağlantısı kopan telefonun dersini kapat (sn, 0 kapalı)")}${alan("ses_tut_ms", "Arkada televizyon varken hocadan söz beklenince mikrofonu tut (ms, 0 kapalı)")}${alan("ses_tepe_kat", "Televizyonlu odada öğrencinin sözü, arka planın en yüksek yerinin kaç katı (0 kapalı)")}${alan("ses", "Ses (boş: varsayılan, '-' sıfırla)")}${alan("satis_acik", "Abonelik ekranı (0 kapalı, 1 açık)")}${alan("satis_android", "Abonelik ekranı Android'de de (Play ürünleri etkinleşince 1)")}${alan("hoca_dk", "Hoca: aylık dakika (Türkiye)")}${alan("usta_dk", "Usta: aylık dakika (Türkiye)")}${alan("hoca_dk_dis", "Hoca: aylık dakika (Türkiye dışı)")}${alan("usta_dk_dis", "Usta: aylık dakika (Türkiye dışı)")}${alan("urun_plan", "Mağaza ürünü = plan")}${alan("paket_urun", "Ek dakika paketi: ürün = saniye")}${alan("paket_gun", "Ek paket geçerliliği (gün, 0 süresiz)")}${alan("rc_ios", "RevenueCat iOS genel anahtarı")}${alan("rc_android", "RevenueCat Android genel anahtarı")}${alan("anahtar_limit_usd", "OpenRouter anahtar sınırı (USD)")}${alan("rapor_max", "Telefon raporu en uzun (karakter)")}${alan("yasal_acik", "Gizlilik ve koşullar sayfaları (0 kapalı, 1 yayında)")}${alan("yayin_ios", "Tanıtım sayfasında App Store düğmesi (0 yakında, 1 yayında)")}${alan("yayin_android", "Tanıtım sayfasında Google Play düğmesi (0 yakında, 1 yayında)")}
<button>Kaydet</button></form>
<h2 id="adimlar">Adımlar (son 7 gün)</h2>
<p>Kurulum başına bir kez, kimliksiz. Yalnız onay, mikrofon ve mikrofon_yok her zaman sayılır; öbürleri sayaç açıkken. Dış, biz ve robot ayrımı da sayaç açıkken tutulur (goc-adim.sql).</p>
${adimSatirlari ? `<table><tr><th>Telefon</th><th>Adım</th><th>Toplam</th><th>Dış</th><th>Biz</th><th>Robot</th></tr>${adimSatirlari}</table>` : "<p>Henüz adım yok.</p>"}
<form method="post" action="/yonetim/ayar?kod=${encodeURIComponent(kod)}">${alan("adim_say", "Ek adım sayacı (0 kapalı, 1 açık)")}<button>Kaydet</button></form>
<h2>Bildirimler (son 20)</h2>${bildirimler ? `<table><tr><th>Zaman</th><th>Neden</th><th>Not</th><th>Ders/adım</th><th>Hocanın son notları</th></tr>${bildirimler}</table>` : "<p>Bildirim yok.</p>"}
<h2>Son oturumlar</h2><table><tr><th>Zaman</th><th>Cihaz</th><th>Enstrüman</th><th>Ders</th><th>Adım</th><th>Süre</th><th>Kare/yakın</th><th>Tur/rapor</th><th>Kapanış</th><th>Platform</th></tr>${satirlar}</table>`
  );
}

function sayfa(baslik, govde) {
  return new Response(
    `<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${kacis(baslik)}</title>
<style>body{font:16px/1.5 system-ui,sans-serif;max-width:900px;margin:24px auto;padding:0 16px;background:#F7F3EC;color:#1F1B16}h1{color:#8A3B12}table{border-collapse:collapse;width:100%;font-size:13px}td,th{border-bottom:1px solid #e5d9c8;padding:4px 6px;text-align:left}label{display:block;margin:6px 0}input{margin-left:8px;padding:4px 6px}.dugme,button{display:inline-block;background:#8A3B12;color:#fff;padding:10px 16px;border-radius:10px;text-decoration:none;border:0;font-size:16px}</style></head><body><h1>${kacis(baslik)}</h1>${govde}</body></html>`,
    { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } }
  );
}
