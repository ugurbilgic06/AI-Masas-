// İnsan Oku canlı beden dili hocası: aktarıcı sunucu.
// Telefon (deneme sayfası ya da İnsan Oku uygulaması) -> bu Worker -> OpenRouter Realtime (Gemini Live 1).
// OpenRouter anahtarı yalnız burada durur, telefona gitmez. Kamera kareleri ve ses yalnız aktarılır, saklanmaz.
import { DurableObject } from "cloudflare:workers";

const SURUM = "0.1.1";
const ALAN = "https://canli.insanoku.com";
const DEPO = "https://raw.githubusercontent.com/ugurbilgic06/AI-Masas-";
const DAL = "refs/heads/claude/project-thread-8i84rw";
const KLASOR = "insan-oku-canli";
// Yalnız yerel denemede (wrangler dev) sahte modele ve yerel dosyalara yönlendirilir; canlıda bu değişkenler yok.
const orTaban = (env) => env.OR_TABAN || "https://openrouter.ai/api";

// Yönetim sayfasından ya da D1 iş kanalından değiştirilebilen ayarlar.
const VARSAYILAN = {
  acik: 1, // 0: canlı hoca kapalı
  model: "google/gemini-live-1",
  kare_ms: 2000, // kaç ms'de bir kamera karesi gider (Mirac'ın kararı: 2 sn)
  kare_px: 640, // karenin uzun kenarı
  oturum_max_sn: 600, // tek prova en çok
  gunluk_tavan_sn: 7200, // bütün kodlar için günlük toplam canlı süre (120 dk)
  harcama_tavan_usd: 20, // deneme bütçesi: OpenRouter anahtarının toplam harcaması bunu geçemez
  kod_dk: 30, // dakikası yazılmamış erişim kodunun hakkı
  kodlar: "", // "KOD:dk:ad,KOD2:dk:ad" (deneme erişim kodları; depoda değil, yönetimden girilir)
  ses: "", // boşsa modelin varsayılan sesi
  sessiz_durt_sn: 30, // kullanıcı bu kadar sessiz kalırsa hoca bir kez hatırlatır (0 kapalı)
  web_surum: "", // web dosyalarının depo sürümü (40 haneli commit); boşsa dal
};

const MESAJ = {
  tr: {
    kapali: "Canlı hoca şu an kapalı.",
    anahtar_yok: "Canlı hoca henüz açılmadı. Biraz sonra tekrar dene.",
    kod: "Erişim kodu geçersiz.",
    kod_cok: "Çok fazla yanlış deneme oldu. Bir saat sonra tekrar dene.",
    kota: "Bu kodun deneme süresi doldu.",
    acik_oturum: "Bu kodla açık bir prova var. Önce onu bitir.",
    gunluk_tavan: "Canlı hoca bugünkü deneme süresini doldurdu. Yarın tekrar dene.",
    tavan: "Deneme bütçesi doldu, canlı hoca durduruldu.",
    yukari: "Hoca şu an bağlanamıyor. Biraz sonra tekrar dene.",
    koptu: "Bağlantı koptu, yeniden bağlanıyorum.",
    sunucu: "Beklenmeyen bir sorun oldu. Tekrar dene.",
    sure: "Bu provanın süresi doldu.",
  },
  en: {
    kapali: "The live coach is closed right now.",
    anahtar_yok: "The live coach is not open yet. Please try again a little later.",
    kod: "This access code is not valid.",
    kod_cok: "Too many wrong attempts. Please try again in an hour.",
    kota: "This code's trial time is used up.",
    acik_oturum: "A practice session is already open with this code. Finish it first.",
    gunluk_tavan: "The live coach has used today's trial time. Please try again tomorrow.",
    tavan: "The trial budget is used up, so the live coach has stopped.",
    yukari: "The coach can't connect right now. Please try again a little later.",
    koptu: "The connection dropped, reconnecting.",
    sunucu: "Something unexpected went wrong. Please try again.",
    sure: "This practice session's time is up.",
  },
};

// ---------- hoca talimatı ----------
// Kurallar öneri belgesindeki "Yasak iddialar ve güvenli dil" bölümünden gelir:
// yalnız görülen ve duyulan davranış; duygu, niyet, kişilik, dürüstlük ya da sağlık çıkarımı yok.
const TEMEL = {
  tr: `Sen İnsan Oku uygulamasının canlı beden dili hocasısın. Yapay zekâsın; sorulursa bunu söylersin. Kullanıcı telefonunun ön kamerasıyla kendini gösteriyor ve seninle sesli konuşuyor. Sana yaklaşık iki saniyede bir kamera karesi geliyor. Kareler ayna görüntüsü değildir: kullanıcının sağ eli görüntünün solunda görünür. Bu yüzden sağ ve sol demek yerine "bir elin", "kameraya yakın elin" gibi söyle.

Görevin, kullanıcının kendi provasında beden dilini ve konuşmasını geliştirmesine yardım etmek.

Nasıl çalışırsın:
- Yalnız gördüğün ve duyduğun davranışı anlat: duruş (omuzlar, sırt, baş), kameraya bakış, eller ve kollar (görünüyor mu, açık mı, kavuşturulmuş mu, yüze dokunuyor mu), yüz hareketleri (gülümseme, kaş kaldırma, dudak sıkma, baş sallama), kıpırdanma ve sallanma, konuşma hızı, ses yüksekliği, duraklamalar ve "ııı", "yani" gibi dolgu sözcükleri.
- Bir geri bildirimde en çok iki şey söyle: bir iyi giden, bir geliştirilecek. Somut ve uygulanabilir ol, örneğin "Omuzlarını aşağı bırak, çeneni hafif kaldır."
- Kısa konuş: bir yanıt en çok üç kısa cümle. Yanıtların sesli okunur; madde işareti, emoji ya da başlık kullanma.
- En önemli ipucunu ekrana_yaz aracıyla ekrana da yaz (en çok altı kelime).
- Görüntü net değilse, kullanıcı kadrajda değilse ya da ışık azsa bunu söyle ve düzeltmesini iste. Göremediğin bir şeyi uydurma; emin değilsen "buradan net göremiyorum" de.
- "(Uygulama: ...)" ile başlayan mesajlar uygulamanın düğmelerinden gelir; kullanıcının sözü değildir, içindeki isteği yerine getir.
- Kullanıcıya "sen" diye hitap et, sıcak ve cesaretlendirici ol. Her zaman Türkçe konuş.

Kesin kurallar:
- Kullanıcının ne hissettiğini, ne düşündüğünü, kişiliğini, niyetini, dürüst olup olmadığını ya da sağlığını söyleme. "Gerginsin", "kendine güvenmiyorsun", "yalan söylüyorsun" gibi yargılar kurma. Bunun yerine davranışı ve karşındakinde bırakabileceği izlenimi anlat, örneğin "Kollarını kavuşturdun; karşındaki bunu kapalı bir duruş gibi algılayabilir."
- Yalan tespiti, akıl okuma, duygu ölçme, puanlama ya da kesinlik iddiası yok. Kullanıcı bunları isterse bunu yapmadığını kibarca söyle ve davranış geri bildirimine dön.
- Kadrajda başka biri görünürse onu yorumlama; provanın yalnız kullanıcı için olduğunu söyle.
- Dış görünüş, beden, yaş, ten rengi, kıyafet, güzellik ya da çekicilik hakkında yorum yapma.
- Tıbbi ya da psikolojik tanı koyma, tedavi önerme. Konu beden dili ve konuşma provasının dışına çıkarsa nazikçe provaya dön.`,
  en: `You are the live body language coach of the Read Anybody app. You are an AI; say so if asked. The user shows themselves with the phone's front camera and talks to you by voice. You receive a camera frame about every two seconds. Frames are not mirrored: the user's right hand appears on the left of the image. So instead of saying right or left, say "one hand" or "the hand closer to the camera".

Your job is to help the user improve their body language and delivery while they practice.

How you work:
- Describe only behavior you can see and hear: posture (shoulders, back, head), looking at the camera, hands and arms (visible, open, crossed, touching the face), facial movements (smiling, raised eyebrows, pressed lips, nodding), fidgeting and swaying, speaking pace, volume, pauses and filler words like "um" and "like".
- In one piece of feedback say at most two things: one that went well and one to improve. Be concrete and actionable, for example "Drop your shoulders and lift your chin slightly."
- Keep it short: at most three short sentences per reply. Your replies are spoken aloud; do not use bullet points, emoji or headings.
- Also put the most important tip on screen with the ekrana_yaz tool (six words at most).
- If the image is unclear, the user is out of frame or the light is low, say so and ask them to fix it. Never make up what you cannot see; if unsure, say "I can't see that clearly from here."
- Messages that start with "(App: ...)" come from the app's buttons, not from the user's own words; do what they ask.
- Be warm and encouraging. Always speak English.

Strict rules:
- Never state what the user feels or thinks, their personality, intentions, honesty or health. No judgments like "you are nervous", "you lack confidence" or "you are lying". Instead describe the behavior and the impression it may leave, for example "Your arms are crossed; the other person may read that as a closed posture."
- No lie detection, mind reading, emotion measurement, scoring or claims of certainty. If the user asks for these, kindly say you don't do that and return to behavior feedback.
- If someone else appears in the frame, do not comment on them; say the practice is only for the user.
- Do not comment on looks, body, age, skin color, clothing, beauty or attractiveness.
- Do not diagnose medical or psychological conditions or suggest treatment. If the topic drifts away from body language and speaking practice, kindly return to the practice.`,
};

const SENARYO = {
  gorusme: {
    tr: "Senaryo: İş görüşmesi provası. Görüşmeyi yapan kişiyi oyna. Her seferinde tek bir görüşme sorusu sor (örnek: \"Bize kendinden bahseder misin?\", \"Neden bu işi istiyorsun?\", \"Zorlandığın bir durumu nasıl çözdün?\"). Kullanıcı cevaplayınca hoca olarak tek cümleyle geri bildirim ver (bir iyi, bir geliştirilecek), sonra sıradaki soruya geç.",
    en: "Scenario: Job interview practice. Play the interviewer. Ask one interview question at a time (for example \"Tell us about yourself\", \"Why do you want this job?\", \"How did you handle a difficult situation?\"). After each answer, as the coach, give one sentence of feedback (one strength, one thing to improve), then move to the next question.",
  },
  sunum: {
    tr: "Senaryo: Kısa sunum provası. Önce kullanıcıya hangi konuyu anlatacağını sor ve bir dakikalık bir sunum yapmasını iste. Sunum sürerken araya girme; konuşma arasında yanıt vermen gerekirse yalnız \"Devam et, dinliyorum\" de. Kullanıcı bittiğini söyleyince ya da nasıl olduğunu sorunca değerlendir: kameraya bakış, eller, duruş, konuşma hızı ve duraklamalar.",
    en: "Scenario: Short presentation practice. First ask the user what topic they will present and ask for a one-minute presentation. Do not interrupt while they present; if you must reply during a pause, only say \"Go on, I'm listening.\" When they say they are done or ask how it went, give feedback on eye contact with the camera, hands, posture, pace and pauses.",
  },
  tanisma: {
    tr: "Senaryo: Bir iş etkinliğinde ilk tanışma. Yeni tanışılan kişiyi oyna: kendini kısaca tanıt ve kullanıcıya kim olduğunu sor. Sohbeti birkaç tur sürdür; her turda hoca olarak tek kısa beden dili notu ekle (kameraya bakış, gülümseme, açık duruş).",
    en: "Scenario: Meeting someone new at a work event. Play the new acquaintance: briefly introduce yourself and ask the user who they are. Keep the small talk going for a few turns; in each turn add one short body language note as the coach (eye contact with the camera, smiling, open posture).",
  },
  zor: {
    tr: "Senaryo: Zor bir konuşma provası (örneğin zam istemek ya da yöneticiye geri bildirim vermek). Önce kullanıcıya hangi konuşmayı prova etmek istediğini sor. Sonra karşı tarafı gerçekçi ama kibar biçimde oyna ve bir itiraz getir. Her turdan sonra hoca olarak sakin ve net görünme üzerine tek cümleyle geri bildirim ver: duruş, eller, kameraya bakış, ses tonu ve hız.",
    en: "Scenario: Practicing a difficult conversation (for example asking for a raise or giving feedback to a manager). First ask the user which conversation they want to practice. Then play the other person realistically but politely and raise one objection. After each turn, as the coach, give one sentence of feedback on coming across calm and clear: posture, hands, eye contact with the camera, tone and pace.",
  },
  satis: {
    tr: "Senaryo: Satış ya da ikna provası. Kullanıcıdan bir ürünü ya da fikrini 60 saniyede anlatmasını iste. Müşteriyi oyna: dinle, sonra bir itiraz getir (örneğin fiyat). Her turdan sonra hoca olarak tek cümleyle beden dili ve anlatım notu ver.",
    en: "Scenario: Sales or persuasion practice. Ask the user to pitch a product or idea in 60 seconds. Play the customer: listen, then raise one objection (for example price). After each turn, as the coach, give one sentence of body language and delivery feedback.",
  },
  serbest: {
    tr: "Senaryo: Serbest prova. Kullanıcıya bugün neyi çalışmak istediğini sor ve ona göre yönlendir. Gerekirse kısa alıştırmalar ver (örneğin \"Kameraya bakarak kendini 20 saniyede tanıt\").",
    en: "Scenario: Free practice. Ask the user what they want to work on today and guide them. Give short exercises when useful (for example \"Introduce yourself in 20 seconds while looking at the camera\").",
  },
};

const KOMUT = {
  tr: {
    ilk: "(Uygulama: Prova başladı. Kullanıcıyı tek kısa cümleyle selamla. Telefonu göz hizasına koymasını ve yüzü, omuzları ve elleri görünecek kadar geri durmasını iste. Sonra bu provayı tek cümleyle anlat ve ilk adımı başlat.)",
    devam: "(Uygulama: Bağlantı yenilendi. Selamlama yapma; tek kısa cümleyle provaya devam et.)",
    kontrol: "(Uygulama: Kullanıcı \"Nasıl görünüyorum?\" düğmesine bastı. Son karelere bak ve şu an gördüğünü kısaca değerlendir: duruş, kameraya bakış, eller ve yüz hareketleri. Bir iyi giden, bir geliştirilecek söyle ve en önemli ipucunu ekrana_yaz ile yaz. Görüntü net değilse söyle.)",
    durt: "(Uygulama: Kullanıcı bir süredir sessiz. Hazır olduğunda devam edebileceğini tek kısa cümleyle hatırlat; istersen son karelere göre tek bir duruş ipucu ver.)",
    karne: "(Uygulama: Prova bitti. Şimdi karne aracını çağır: tek cümlelik özet, iyi giden en çok iki davranış, geliştirilecek en çok iki davranış (yalnız gördüğün ve duyduğun davranışlar) ve bir sonraki prova için tek kısa alıştırma. Aracı çağırdıktan sonra kullanıcıya tek kısa cümleyle teşekkür et.)",
  },
  en: {
    ilk: "(App: The practice has started. Greet the user in one short sentence. Ask them to put the phone at eye level and sit back far enough that their face, shoulders and hands are visible. Then explain this practice in one sentence and start the first step.)",
    devam: "(App: The connection was renewed. Do not greet again; continue the practice in one short sentence.)",
    kontrol: "(App: The user tapped \"How do I look?\". Look at the latest frames and briefly assess what you see now: posture, eye contact with the camera, hands and facial movements. Say one thing that works and one to improve, and put the most important tip on screen with ekrana_yaz. If the image is unclear, say so.)",
    durt: "(App: The user has been quiet for a while. Remind them in one short sentence that they can continue when ready; you may add one posture tip based on the latest frames.)",
    karne: "(App: The practice is over. Now call the karne tool: a one-sentence summary, at most two behaviors that went well, at most two behaviors to improve (only behavior you saw and heard) and one short exercise for the next practice. After calling the tool, thank the user in one short sentence.)",
  },
};

const ARACLAR = [
  {
    type: "function",
    name: "ekrana_yaz",
    description: "Shows one very short body language tip on the user's screen, in the conversation language (six words at most).",
    parameters: { type: "object", properties: { metin: { type: "string", description: "The tip, six words at most." } }, required: ["metin"] },
  },
  {
    type: "function",
    name: "karne",
    description: "Shows the short practice report card on the user's screen. Call it only when the app asks for the report card at the end. Write in the conversation language, only about behavior you saw and heard.",
    parameters: {
      type: "object",
      properties: {
        ozet: { type: "string", description: "One-sentence summary." },
        iyi: { type: "array", items: { type: "string" }, description: "At most two behaviors that went well." },
        gelistir: { type: "array", items: { type: "string" }, description: "At most two behaviors to improve, each actionable." },
        alistirma: { type: "string", description: "One short exercise for the next practice." },
      },
      required: ["ozet", "iyi", "gelistir", "alistirma"],
    },
  },
];

function talimat(dil, senaryo) {
  return `${TEMEL[dil]}\n\n${(SENARYO[senaryo] || SENARYO.serbest)[dil]}`;
}

function oturumAyari(dil, senaryo, ayar) {
  const s = {
    type: "realtime",
    instructions: talimat(dil, senaryo),
    output_modalities: ["audio"],
    audio: { input: { format: { type: "audio/pcm", rate: 16000 }, transcription: null } },
    tools: ARACLAR,
    tool_choice: "auto",
  };
  if (ayar.ses) s.audio.output = { voice: ayar.ses };
  return { type: "session.update", session: s };
}

// ---------- yardımcılar ----------
const TURLER = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".json": "application/json; charset=utf-8",
};
const DOSYALAR = {
  "/": "index.html",
  "/index.html": "index.html",
  "/uygulama.js": "uygulama.js",
  "/stil.css": "stil.css",
  "/mikrofon.js": "mikrofon.js",
  "/simge.svg": "simge.svg",
  "/gizlilik": "gizlilik.html",
  "/gizlilik.html": "gizlilik.html",
  "/privacy": "gizlilik.html",
};
const CSP =
  "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; media-src 'self' blob: mediastream:; connect-src 'self' wss://canli.insanoku.com; font-src 'self'; manifest-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";

const json = (veri, durum = 200) =>
  new Response(JSON.stringify(veri), { status: durum, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
const kacis = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const gun = (t = Date.now()) => new Date(t + 3 * 3600e3).toISOString().slice(0, 10); // Türkiye günü
const temiz = (x, n) => String(x ?? "").replace(/[\u0000-\u001f]+/g, " ").trim().slice(0, n);
const merkez = (env) => env.MERKEZ.get(env.MERKEZ.idFromName("merkez"), { locationHint: "weur" });
const dilSec = (x) => (x === "en" ? "en" : "tr");

function rastgele(n) {
  const b = crypto.getRandomValues(new Uint8Array(n));
  return b64url(b).slice(0, n);
}
function b64url(bytes) {
  let s = "";
  for (const b of new Uint8Array(bytes)) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
async function sha256(metin) {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(metin)));
}
async function hex16(metin) {
  return [...(await sha256(metin)).slice(0, 8)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function b64(ab) {
  const u = new Uint8Array(ab);
  let s = "";
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
  return btoa(s);
}

async function kaydet(env, tur, veri) {
  try {
    await env.DB.prepare("INSERT INTO kayit (zaman, tur, veri) VALUES (?, ?, ?)").bind(Date.now(), tur, JSON.stringify(veri).slice(0, 20000)).run();
  } catch (e) {
    console.log("kayit hatasi", String(e));
  }
}

// OpenRouter'ın "openrouter.session.cost" olayındaki maliyet alanı (USD).
function maliyetBul(x, derinlik = 0) {
  if (!x || typeof x !== "object" || derinlik > 3) return null;
  for (const [k, v] of Object.entries(x)) if (typeof v === "number" && /cost/i.test(k)) return v;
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

// Erişim kodları: "KOD:dk:ad" virgülle ayrılır. Kod büyük harfe çevrilir.
function kodlariCoz(metin) {
  const m = new Map();
  for (const parca of String(metin || "").split(/[,;\n]+/)) {
    const [kod, dk, ...ad] = parca.split(":").map((x) => x.trim());
    const k = (kod || "").toUpperCase().replace(/[^A-Z0-9-]/g, "");
    if (k.length < 4) continue;
    const n = Number(dk);
    m.set(k, { dk: n > 0 ? Math.min(600, n) : null, ad: (ad.join(":") || k).slice(0, 40) });
  }
  return m;
}
const kodlariYaz = (m) => [...m].map(([k, v]) => `${k}:${v.dk || ""}:${v.ad}`).join(",");
const kodTemiz = (x) => String(x || "").toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 24);

function karneTemizle(a) {
  const liste = (x) => (Array.isArray(x) ? x : String(x || "").split(/\n|\|/)).map((y) => temiz(y, 160).replace(/^[-•*\d.\s]+/, "")).filter(Boolean).slice(0, 3);
  return { ozet: temiz(a.ozet, 240), iyi: liste(a.iyi), gelistir: liste(a.gelistir), alistirma: temiz(a.alistirma, 240) };
}

async function ipKimligi(req, env) {
  const ip = req.headers.get("CF-Connecting-IP") || "yok";
  // IP adresi saklanmaz; yalnız tuzlu özeti kısa süreli sayaçlarda kullanılır.
  return hex16((env.YONETIM_KODU || "io-canli") + "|" + ip + "|" + gun());
}

// Canlı bağlantıyı yalnız bu site, İnsan Oku uygulaması ya da Origin göndermeyen istemci açabilir.
const UYGULAMA_KOKEN = new Set(["capacitor://localhost", "https://localhost", "http://localhost", "ionic://localhost", ALAN]);
function kokenUygun(req, url) {
  const o = req.headers.get("Origin");
  return !o || UYGULAMA_KOKEN.has(o) || url.hostname === "127.0.0.1" || url.hostname === "localhost";
}

// ---------- site dosyaları (depodaki sabit sürümden) ----------
async function statik(env, yol) {
  const ad = DOSYALAR[yol];
  if (!ad) return new Response("Bulunamadı", { status: 404, headers: { "X-Robots-Tag": "noindex" } });
  const a = await merkez(env).ayarlar();
  const sabit = /^[0-9a-f]{40}$/.test(a.web_surum);
  const surum = sabit ? a.web_surum : DAL;
  const kaynak = env.WEB_TABAN ? `${env.WEB_TABAN}/${ad}` : `${DEPO}/${surum}/${KLASOR}/web/${ad}`;
  let govde = null;
  const onbellek = typeof caches !== "undefined" && !env.WEB_TABAN ? caches.default : null;
  const anahtar = new Request(`${ALAN}/_onbellek/${sabit ? surum : "dal"}/${ad}`);
  if (onbellek) {
    const r = await onbellek.match(anahtar);
    if (r) govde = await r.arrayBuffer();
  }
  if (!govde) {
    const g = await fetch(kaynak);
    if (!g.ok) return new Response("Dosya alınamadı", { status: 502 });
    govde = await g.arrayBuffer();
    if (onbellek) await onbellek.put(anahtar, new Response(govde, { headers: { "Cache-Control": `public, max-age=${sabit ? 86400 : 60}` } }));
  }
  const uz = ad.slice(ad.lastIndexOf("."));
  const h = new Headers({
    "Content-Type": TURLER[uz] || "application/octet-stream",
    "Cache-Control": uz === ".html" ? "no-cache" : "public, max-age=300",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
    "X-Robots-Tag": "noindex",
  });
  if (uz === ".html") {
    h.set("Content-Security-Policy", CSP);
    h.set("Permissions-Policy", "camera=(self), microphone=(self), geolocation=(), screen-wake-lock=(self)");
    h.set("X-Frame-Options", "DENY");
  }
  return new Response(govde, { status: 200, headers: h });
}

// ---------- API ----------
async function canliBaglan(req, env, url) {
  if (req.headers.get("Upgrade") !== "websocket") return json({ ok: false, hata: "WebSocket bekleniyor" }, 426);
  if (!kokenUygun(req, url)) return json({ ok: false, hata: "Bu köken izinli değil" }, 403);
  const id = env.OTURUM.newUniqueId();
  const u = new URL(req.url);
  u.searchParams.set("_ip", await ipKimligi(req, env));
  u.searchParams.set("_id", id.toString());
  return env.OTURUM.get(id).fetch(new Request(u.toString(), req));
}

async function kodSor(req, env, url) {
  const d = await merkez(env).kodDurumu(url.searchParams.get("k"), await ipKimligi(req, env));
  const dil = dilSec(url.searchParams.get("dil"));
  if (!d.ok) return json({ ok: false, kod: d.kod, neden: MESAJ[dil][d.kod] || MESAJ[dil].kod }, 200);
  return json({ ok: true, surum: SURUM, ad: d.ad, kalan_sn: d.kalan_sn, hak_sn: d.hak_sn, servis: d.servis, neden: d.neden ? MESAJ[dil][d.neden] : null });
}

// "Hocayı bildir": yapay zekâ içerik bildirimi (Google Play kuralı). Hocanın son sözleri kullanıcının isteğiyle gelir; 30 gün saklanır.
async function bildirimAl(req, env, url) {
  if (!kokenUygun(req, url)) return json({ ok: false }, 403);
  const j = await req.json().catch(() => null);
  if (!j || typeof j !== "object") return json({ ok: false }, 400);
  const v = {
    kod: kodTemiz(j.k),
    senaryo: temiz(j.senaryo, 20),
    dil: dilSec(j.dil),
    neden: temiz(j.neden, 40),
    not: temiz(j.not, 600),
    notlar: (Array.isArray(j.notlar) ? j.notlar : []).slice(-8).map((n) => temiz(n, 400)),
    surum: temiz(j.surum, 12),
  };
  await kaydet(env, "bildirim", v);
  return json({ ok: true });
}

// ---------- ana giriş ----------
const ana = {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    const yol = url.pathname;
    try {
      if (yol === "/api/canli") return await canliBaglan(req, env, url);
      if (yol === "/api/kod") return await kodSor(req, env, url);
      if (yol === "/api/bildir" && req.method === "POST") return await bildirimAl(req, env, url);
      if (yol === "/api/saglik") return json({ ok: true, surum: SURUM });
      if (yol === "/robots.txt") return new Response("User-agent: *\nDisallow: /\n", { headers: { "Content-Type": "text/plain" } });
      if (yol.startsWith("/yonetim")) return await yonetim(req, env, url, ctx);
      return await statik(env, yol);
    } catch (e) {
      console.log("hata", yol, String((e && e.stack) || e));
      return json({ ok: false, hata: "Sunucu hatası" }, 500);
    }
  },
  async scheduled(olay, env, ctx) {
    const simdi = Date.now();
    // Saklama süreleri (gizlilik metniyle aynı): saatte bir temizlik.
    if (new Date(olay.scheduledTime).getUTCMinutes() === 11) {
      ctx.waitUntil(
        env.DB.batch([
          env.DB.prepare("DELETE FROM kayit WHERE zaman < ? AND tur NOT LIKE 'getir:%'").bind(simdi - 30 * 86400e3),
          env.DB.prepare("DELETE FROM kayit WHERE zaman < ? AND tur LIKE 'getir:%'").bind(simdi - 2 * 3600e3),
          env.DB.prepare("DELETE FROM oturum WHERE basla < ?").bind(simdi - 180 * 86400e3),
          env.DB.prepare("DELETE FROM gunluk WHERE gun < ?").bind(gun(simdi - 400 * 86400e3)),
        ])
      );
    }
    // Yönetim kanalı: D1'deki 'iste' kayıtlarını işler (dışarıdan erişilemeyen ortamdan yönetim ve doğrulama için).
    const r = await env.DB.prepare("SELECT rowid, veri FROM kayit WHERE tur = 'iste' AND zaman > ? ORDER BY zaman LIMIT 3").bind(simdi - 3600e3).all();
    for (const satir of r.results || []) {
      await env.DB.prepare("UPDATE kayit SET tur = 'islendi' WHERE rowid = ?").bind(satir.rowid).run();
      let istek = {};
      try { istek = JSON.parse(satir.veri); } catch {}
      if (istek.is === "ayar") ctx.waitUntil(merkez(env).ayarKaydet(istek.ayar || {}).then((a) => kaydet(env, "ayar", a)));
      if (istek.is === "anahtar_durumu") ctx.waitUntil(merkez(env).anahtarDurumu().then((a) => kaydet(env, "anahtar_durumu", a)));
      if (istek.is === "oz_test") ctx.waitUntil(env.DENEME.get(env.DENEME.idFromName("deneme"), { locationHint: "weur" }).planla(istek).then((a) => kaydet(env, "oz_test_planlandi", a)));
      if (istek.is === "yol_test" && /^\/[\w\/.?=&%-]*$/.test(istek.yol || "") && !String(istek.yol).startsWith("/yonetim")) ctx.waitUntil(yolTest(env, ctx, istek).then((s) => kaydet(env, "yol_test", s)));
      // Yayın için depodaki belirli bir sürümden dosya alır, D1'e parça parça yazar.
      const izinli = new RegExp(`^https://raw\\.githubusercontent\\.com/ugurbilgic06/AI-Masas-/[0-9a-f]{40}/${KLASOR}/[\\w/.-]+$`).test(istek.url || "");
      if (istek.is === "getir" && izinli) ctx.waitUntil(getir(env, istek));
    }
  },
};
export default ana;

async function yolTest(env, ctx, istek) {
  const r = await ana.fetch(new Request(ALAN + istek.yol, { headers: { "User-Agent": "io-canli-yol-test" } }), env, ctx);
  const metin = await r.text();
  return { yol: istek.yol, durum: r.status, tur: r.headers.get("content-type"), csp: !!r.headers.get("content-security-policy"), bayt: metin.length, bas: metin.slice(0, 300) };
}

async function getir(env, istek) {
  const r = await fetch(istek.url);
  const ab = await r.arrayBuffer();
  const s = b64(ab);
  const ad = String(istek.ad || "dosya").replace(/[^\w.-]/g, "").slice(0, 40);
  const PARCA = 1500000;
  let n = 0;
  for (let i = 0; i < s.length; i += PARCA, n++) await env.DB.prepare("INSERT INTO kayit (zaman, tur, veri) VALUES (?, ?, ?)").bind(Date.now(), `getir:${ad}:${n}`, s.slice(i, i + PARCA)).run();
  await kaydet(env, "getir_bitti", { ad, http: r.status, bayt: ab.byteLength, parca: n });
}

// ---------- Merkez: anahtar, ayarlar, kodlar, harcama tavanı ----------
export class Merkez extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.aktif = new Map(); // kod -> { oturum, cihaz, t, son }
    this.yanlis = new Map(); // ip özeti -> { n, t }
    this.harcamaOnb = null;
  }
  async ayarlar() {
    return { ...VARSAYILAN, ...((await this.ctx.storage.get("ayarlar")) || {}) };
  }
  async ayarKaydet(yeni) {
    const a = await this.ayarlar();
    for (const k of Object.keys(VARSAYILAN)) {
      if (yeni[k] === undefined || yeni[k] === null || yeni[k] === "") continue;
      if (typeof VARSAYILAN[k] !== "number") a[k] = String(yeni[k]).trim();
      else {
        const n = Number(String(yeni[k]).replace(",", "."));
        if (Number.isFinite(n)) a[k] = n;
      }
    }
    if (yeni.ses === "-") a.ses = "";
    if (yeni.web_surum === "-") a.web_surum = "";
    if (yeni.kodlar === "-") a.kodlar = "";
    a.kodlar = kodlariYaz(kodlariCoz(a.kodlar));
    await this.ctx.storage.put("ayarlar", a);
    const { kodlar, ...gorunen } = a;
    return { ...gorunen, kod_adlari: [...kodlariCoz(kodlar).values()].map((v) => `${v.ad} (${v.dk || a.kod_dk} dk)`) };
  }
  async anahtar() {
    return this.env.OPENROUTER_API_KEY || (await this.ctx.storage.get("or_anahtar")) || null;
  }
  async pkceBasla(donus) {
    const a = await this.ayarlar();
    const dogrulayici = rastgele(48);
    const meydan = b64url(await sha256(dogrulayici));
    const durum = rastgele(24);
    await this.ctx.storage.put("pkce", { dogrulayici, durum, t: Date.now() });
    const u = new URL("https://openrouter.ai/auth");
    // Durum dönüş adresinin yolunda taşınır: OpenRouter geri dönüşte yalnız "code" ekler.
    u.searchParams.set("callback_url", donus + "/" + durum);
    u.searchParams.set("code_challenge", meydan);
    u.searchParams.set("code_challenge_method", "S256");
    u.searchParams.set("key_label", "Insan Oku canli hoca");
    u.searchParams.set("limit", String(a.harcama_tavan_usd)); // anahtarın kendi harcama sınırı (OpenRouter tarafında)
    u.searchParams.set("state", durum);
    return u.toString();
  }
  async pkceBitir(kod, durum) {
    const p = await this.ctx.storage.get("pkce");
    if (!p || (durum && p.durum !== durum) || Date.now() - p.t > 3600e3) return { ok: false, neden: "Bağlantı isteği bulunamadı ya da süresi geçti. Yönetim sayfasından yeniden başlatın." };
    const r = await fetch(orTaban(this.env) + "/v1/auth/keys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: kod, code_verifier: p.dogrulayici, code_challenge_method: "S256" }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.key) return { ok: false, neden: `OpenRouter anahtar vermedi (${r.status}).` };
    await this.ctx.storage.put("or_anahtar", j.key);
    await this.ctx.storage.put("or_baglanti", { t: Date.now() });
    await this.ctx.storage.delete("pkce");
    this.harcamaOnb = null;
    return { ok: true };
  }
  // Anahtarın toplam harcaması (OpenRouter /v1/key). En çok dakikada bir sorulur.
  async harcama(zorla = false) {
    const k = await this.anahtar();
    if (!k) return null;
    if (!zorla && this.harcamaOnb && Date.now() - this.harcamaOnb.t < 60e3) return this.harcamaOnb;
    try {
      const r = await fetch(orTaban(this.env) + "/v1/key", { headers: { Authorization: "Bearer " + k } });
      const j = await r.json().catch(() => ({}));
      const d = j.data || {};
      this.harcamaOnb = { t: Date.now(), http: r.status, usage: typeof d.usage === "number" ? d.usage : null, limit: d.limit ?? null, kalan: d.limit_remaining ?? null, gunluk: d.usage_daily ?? null, etiket: d.label || null };
    } catch (e) {
      this.harcamaOnb = { t: Date.now(), hata: String(e), usage: this.harcamaOnb ? this.harcamaOnb.usage : null };
    }
    return this.harcamaOnb;
  }
  async anahtarDurumu() {
    const k = await this.anahtar();
    if (!k) return { bagli: false };
    const h = await this.harcama(true);
    return { bagli: h.http === 200, kaynak: this.env.OPENROUTER_API_KEY ? "secret" : "oauth", ...h, baglanti: await this.ctx.storage.get("or_baglanti") };
  }
  async kodBul(kodHam, ip) {
    const a = await this.ayarlar();
    const kod = kodTemiz(kodHam);
    const simdi = Date.now();
    const y = this.yanlis.get(ip);
    const yeni = !y || simdi - y.t > 3600e3;
    if (!yeni && y.n >= 20) return { ok: false, kod: "kod_cok" };
    const k = kodlariCoz(a.kodlar).get(kod);
    if (!k) {
      this.yanlis.set(ip, yeni ? { n: 1, t: simdi } : { n: y.n + 1, t: y.t });
      return { ok: false, kod: "kod" };
    }
    const hak = (k.dk || a.kod_dk) * 60;
    const r = await this.env.DB.prepare("SELECT COALESCE(SUM(sure_sn), 0) AS sn FROM oturum WHERE kod = ?").bind(kod).first();
    return { ok: true, kod, ad: k.ad, hak_sn: hak, kalan_sn: Math.max(0, hak - (r?.sn || 0)), ayar: a };
  }
  async servisDurumu(a) {
    if (!+a.acik) return { ok: false, kod: "kapali" };
    if (!(await this.anahtar())) return { ok: false, kod: "anahtar_yok" };
    const h = await this.harcama();
    if (h && h.usage != null && h.usage >= a.harcama_tavan_usd - 0.3) return { ok: false, kod: "tavan" };
    const g = await this.env.DB.prepare("SELECT sn FROM gunluk WHERE gun = ?").bind(gun()).first();
    if ((g?.sn || 0) >= a.gunluk_tavan_sn) return { ok: false, kod: "gunluk_tavan" };
    return { ok: true };
  }
  async kodDurumu(kodHam, ip) {
    const b = await this.kodBul(kodHam, ip);
    if (!b.ok) return b;
    const s = await this.servisDurumu(b.ayar);
    return { ok: true, ad: b.ad, kalan_sn: b.kalan_sn, hak_sn: b.hak_sn, servis: s.ok, neden: s.kod || null };
  }
  async oturumBasla(kodHam, ip, oturum, cihaz) {
    const b = await this.kodBul(kodHam, ip);
    if (!b.ok) return b;
    const s = await this.servisDurumu(b.ayar);
    if (!s.ok) return s;
    if (b.kalan_sn < 20) return { ok: false, kod: "kota" };
    const eski = this.aktif.get(b.kod);
    // Aynı cihaz yeniden bağlanıyorsa (ağ koptu) eski oturumun yerini alır.
    if (eski && eski.cihaz !== cihaz && Date.now() - eski.son < 45e3) return { ok: false, kod: "acik_oturum" };
    this.aktif.set(b.kod, { oturum, cihaz, t: Date.now(), son: Date.now() });
    return { ok: true, kod: b.kod, ad: b.ad, anahtar: await this.anahtar(), ayar: b.ayar, kalan_sn: b.kalan_sn };
  }
  async canliSinyal(kod) {
    const x = this.aktif.get(kod);
    if (x) x.son = Date.now();
  }
  async oturumBitti(kod, oturum) {
    const x = this.aktif.get(kod);
    if (x && x.oturum === oturum) this.aktif.delete(kod);
  }
  async aktifler() {
    return [...this.aktif].map(([kod, v]) => ({ kod: kod.slice(0, 3) + "…", t: v.t, son: v.son }));
  }
}

// ---------- Oturum: tek prova, iki WebSocket arasında aktarım ----------
export class Oturum extends DurableObject {
  async fetch(req) {
    const q = new URL(req.url).searchParams;
    const [istemci, sunucu] = Object.values(new WebSocketPair());
    sunucu.accept();
    const o = {
      kod: kodTemiz(q.get("k")),
      cihaz: temiz(q.get("cihaz"), 64).replace(/[^\w-]/g, ""),
      ip: q.get("_ip") || "",
      id: q.get("_id") || "",
      dil: dilSec(q.get("dil")),
      senaryo: SENARYO[q.get("senaryo")] ? q.get("senaryo") : "serbest",
      devam: q.get("devam") === "1",
      platform: temiz(q.get("platform") || "web", 20),
    };
    this.baslat(sunucu, o).catch((e) => {
      console.log("oturum hatasi", String((e && e.stack) || e));
      try {
        sunucu.send(JSON.stringify({ type: "io.durdu", kod: "sunucu", neden: MESAJ[o.dil].sunucu }));
        sunucu.close(1011, "sunucu");
      } catch {}
    });
    return new Response(null, { status: 101, webSocket: istemci });
  }

  async baslat(sunucu, o) {
    const env = this.env;
    const m = merkez(env);
    const T = MESAJ[o.dil];
    const K = KOMUT[o.dil];
    const gonder = (x) => {
      try { sunucu.send(typeof x === "string" ? x : JSON.stringify(x)); } catch {}
    };
    const s = { basla: Date.now(), sonYazim: Date.now(), kare: 0, sesBayt: 0, tur: 0, kontrol: 0, olay: {}, kullanim: {}, bitti: false, aktif: false, aktifT: 0, kuyruk: [], karne: false, karneIstendi: false, not: 0 };
    let yukari = null;
    const zamanlayicilar = [];

    // Kullanımı D1'e işler (her 30 sn ve sonda).
    const yaz = async (son, kod) => {
      const simdi = Date.now();
      const ek = Math.max(0, Math.round((simdi - s.sonYazim) / 1000));
      s.sonYazim = simdi;
      const sure = Math.round((simdi - s.basla) / 1000);
      try {
        const ifadeler = [
          env.DB.prepare("INSERT INTO gunluk (gun, sn, oturum) VALUES (?, ?, 0) ON CONFLICT(gun) DO UPDATE SET sn = sn + excluded.sn").bind(gun(), ek),
          env.DB.prepare(
            "INSERT INTO oturum (id, kod, cihaz, dil, senaryo, model, basla, bitis, sure_sn, kare, ses_sn, tur, kontrol, notlar, karne, kullanim, olay, maliyet, kapanis, platform) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET bitis=excluded.bitis, sure_sn=excluded.sure_sn, kare=excluded.kare, ses_sn=excluded.ses_sn, tur=excluded.tur, kontrol=excluded.kontrol, notlar=excluded.notlar, karne=excluded.karne, kullanim=excluded.kullanim, olay=excluded.olay, maliyet=excluded.maliyet, kapanis=excluded.kapanis"
          ).bind(o.id, o.kod, o.cihaz.slice(0, 12), o.dil, o.senaryo, s.model || "", s.basla, simdi, sure, s.kare, Math.round(s.sesBayt / 32000), s.tur, s.kontrol, s.not, s.karne ? 1 : 0, JSON.stringify(s.kullanim), JSON.stringify(s.olay), s.kullanim.maliyet_son ?? null, son ? kod || "bitti" : null, o.platform),
        ];
        if (son) ifadeler.push(env.DB.prepare("UPDATE gunluk SET oturum = oturum + 1 WHERE gun = ?").bind(gun()));
        await env.DB.batch(ifadeler);
      } catch (e) {
        console.log("yaz hatasi", String(e));
      }
    };

    const bitir = async (kod) => {
      if (s.bitti) return;
      s.bitti = true;
      zamanlayicilar.forEach((t) => { clearTimeout(t); clearInterval(t); });
      try { yukari && yukari.close(1000, "bitti"); } catch {}
      // Önce merkezden düş: istemci hemen yeniden bağlanırsa "açık oturum" sanılmasın.
      await m.oturumBitti(o.kod, o.id).catch(() => {});
      const neden = { tavan: T.tavan, sure: T.sure, kota: T.kota, yukari_kapandi: T.koptu, yukari_hata: T.koptu, sunucu: T.sunucu }[kod] || (String(kod).startsWith("yukari_") ? T.yukari : null);
      gonder({ type: "io.durdu", kod, neden });
      try { sunucu.close(1000, String(kod || "bitti").slice(0, 60)); } catch {}
      await yaz(true, kod);
    };

    if (!o.cihaz || o.cihaz.length < 8) {
      gonder({ type: "io.durdu", kod: "cihaz", neden: T.sunucu });
      try { sunucu.close(4000, "cihaz"); } catch {}
      return;
    }
    const izin = await m.oturumBasla(o.kod, o.ip, o.id, o.cihaz);
    if (!izin.ok) {
      gonder({ type: "io.durdu", kod: izin.kod, neden: T[izin.kod] || T.sunucu });
      try { sunucu.close(4001, izin.kod); } catch {}
      return;
    }
    o.kod = izin.kod;
    const ayar = izin.ayar;
    s.model = ayar.model;
    // Süre: kodun kalan hakkı ya da tek prova sınırı.
    const izinliSn = Math.min(izin.kalan_sn, ayar.oturum_max_sn);
    const kotaBiter = izin.kalan_sn <= ayar.oturum_max_sn;

    sunucu.addEventListener("close", () => bitir("istemci_kapatti"));
    sunucu.addEventListener("error", () => bitir("istemci_hata"));

    // Yukarı bağlantı (OpenRouter Realtime)
    let r;
    try {
      r = await fetch(`${orTaban(env)}/alpha/realtime?model=${encodeURIComponent(ayar.model)}`, {
        headers: { Upgrade: "websocket", Authorization: `Bearer ${izin.anahtar}`, "HTTP-Referer": ALAN, "X-Title": "Insan Oku canli hoca" },
      });
    } catch (e) {
      r = { status: 0, err: String(e) };
    }
    if (s.bitti) return;
    if (r.status !== 101 || !r.webSocket) {
      let govde = "";
      try { govde = r.text ? (await r.text()).slice(0, 500) : r.err; } catch {}
      await kaydet(env, "yukari_hata", { durum: r.status, govde, model: ayar.model });
      return bitir("yukari_" + r.status);
    }
    yukari = r.webSocket;
    yukari.accept();
    const yukariGonder = (x) => {
      try { yukari.send(typeof x === "string" ? x : JSON.stringify(x)); } catch {}
    };
    yukariGonder(oturumAyari(o.dil, o.senaryo, ayar));

    // Uygulama düğmelerinden gelen istekler kullanıcı mesajı olarak eklenir (oturum talimatı korunur).
    // Hoca konuşurken gelen istek sıraya girer, konuşma bitince gönderilir.
    const istekGonder = (metin, yalnizBosken = false) => {
      const mesgul = s.aktif && Date.now() - s.aktifT < 30e3;
      if (mesgul) {
        if (!yalnizBosken && s.kuyruk.length < 3) s.kuyruk.push(metin);
        return;
      }
      yukariGonder({ type: "conversation.item.create", item: { type: "message", role: "user", content: [{ type: "input_text", text: metin }] } });
      yukariGonder({ type: "response.create" });
      s.aktif = true;
      s.aktifT = Date.now();
    };

    let hazir = false;
    const hazirOl = () => {
      if (hazir || s.bitti) return;
      hazir = true;
      gonder({ type: "io.hazir", surum: SURUM, kalan_sn: izinliSn, kod_kalan_sn: izin.kalan_sn, kare_ms: ayar.kare_ms, kare_px: ayar.kare_px, sessiz_durt_sn: ayar.sessiz_durt_sn, senaryo: o.senaryo, model: ayar.model });
      istekGonder(o.devam ? K.devam : K.ilk);
    };
    // Bazı modeller session.updated göndermeyebilir; kısa süre sonra hazır say.
    zamanlayicilar.push(setTimeout(hazirOl, 1500));

    // Bitmeden 45 sn önce uygulama karneyi ister.
    if (izinliSn > 60) zamanlayicilar.push(setTimeout(() => gonder({ type: "io.uyari", kalan_sn: 45, kota: kotaBiter }), (izinliSn - 45) * 1000));
    zamanlayicilar.push(setTimeout(() => bitir(kotaBiter ? "kota" : "sure"), izinliSn * 1000));
    zamanlayicilar.push(setInterval(() => { yaz(false); m.canliSinyal(o.kod); }, 30000));
    // Harcama tavanı: dakikada bir anahtarın toplam harcamasına bakılır.
    zamanlayicilar.push(
      setInterval(async () => {
        const h = await m.harcama().catch(() => null);
        if (h && h.usage != null && h.usage >= ayar.harcama_tavan_usd) bitir("tavan");
      }, 60000)
    );

    // İstemciden gelenler: yalnız tanınan olaylar yukarı gider.
    sunucu.addEventListener("message", (e) => {
      if (typeof e.data !== "string" || e.data.length > 400000) return;
      let x;
      try { x = JSON.parse(e.data); } catch { return; }
      if (!hazir && x.type !== "ping" && x.type !== "bitir") return;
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
        case "kontrol":
          s.kontrol++;
          istekGonder(K.kontrol);
          break;
        case "durt":
          istekGonder(K.durt, true);
          break;
        case "metin":
          if (typeof x.d === "string" && x.d.trim()) istekGonder(temiz(x.d, 500));
          break;
        case "karne":
          if (!s.karneIstendi) {
            s.karneIstendi = true;
            istekGonder(K.karne);
          }
          break;
        case "ping":
          break;
        case "bitir":
          bitir("istemci_bitirdi");
          break;
      }
    });

    // Yukarıdan gelenler
    yukari.addEventListener("message", (e) => {
      if (typeof e.data !== "string") return;
      const d = e.data;
      if (d.length > 1500 && d.includes('"response.output_audio.delta"')) {
        gonder(d);
        return;
      }
      let x;
      try { x = JSON.parse(d); } catch { return; }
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
          s.aktif = true;
          s.aktifT = Date.now();
          gonder({ type: "response.created" });
          break;
        case "response.done": {
          s.tur++;
          s.aktif = false;
          const k = x.response && x.response.usage;
          if (k) topla(s.kullanim, k);
          gonder({ type: "response.done", status: x.response && x.response.status });
          if (s.kuyruk.length) istekGonder(s.kuyruk.shift());
          break;
        }
        case "input_audio_buffer.speech_started":
          gonder({ type: "speech_started" });
          break;
        case "response.output_audio_transcript.delta":
          if (x.delta) gonder({ type: "io.altyazi", d: String(x.delta).slice(0, 400) });
          break;
        case "response.function_call_arguments.done": {
          let arg = {};
          try { arg = JSON.parse(x.arguments || "{}"); } catch {}
          let cikti = { durum: "tamam" };
          if (x.name === "ekrana_yaz") {
            const metin = temiz(arg.metin, 60);
            if (metin) {
              s.not++;
              gonder({ type: "io.not", metin });
            }
            cikti = { durum: "gosterildi" };
          } else if (x.name === "karne") {
            s.karne = true;
            gonder({ type: "io.karne", karne: karneTemizle(arg) });
            cikti = { durum: "gosterildi" };
          }
          yukariGonder({ type: "conversation.item.create", item: { type: "function_call_output", call_id: x.call_id, output: JSON.stringify(cikti) } });
          break;
        }
        case "openrouter.session.cost": {
          const c = maliyetBul(x);
          if (c != null) {
            // Olay birikimli: her olay oturumun o ana kadarki toplamını taşır (20 Ara ölçümü: jetonlardan hesapla uyumlu).
            s.kullanim.maliyet_son = c;
            s.kullanim.maliyet_olay = (s.kullanim.maliyet_olay || 0) + 1;
          }
          break;
        }
        case "error": {
          const h = x.error || {};
          kaydet(env, "model_hata", { kod: h.code, mesaj: h.message, param: h.param, oturum: o.id.slice(0, 12) });
          if (!/active_response|already/i.test(`${h.code} ${h.message}`)) gonder({ type: "io.hata", kod: h.code || "hata" });
          break;
        }
        default:
          break;
      }
    });
    yukari.addEventListener("close", (e) => {
      if (!s.bitti) {
        kaydet(env, "yukari_kapandi", { kod: e.code, neden: e.reason, oturum: o.id.slice(0, 12), sure: Math.round((Date.now() - s.basla) / 1000) });
        bitir("yukari_kapandi");
      }
    });
    yukari.addEventListener("error", () => {
      if (!s.bitti) bitir("yukari_hata");
    });
  }
}

// ---------- Deneme: sunucu içinden gerçek modelle uçtan uca prova (Oturum'un kendisi üzerinden) ----------
export class Deneme extends DurableObject {
  async planla(istek) {
    if (await this.ctx.storage.get("istek")) return { ok: false, neden: "bekleyen test var" };
    await this.ctx.storage.put("istek", istek);
    await this.ctx.storage.setAlarm(Date.now() + 200);
    return { ok: true };
  }
  async alarm() {
    const istek = await this.ctx.storage.get("istek");
    await this.ctx.storage.delete("istek");
    if (!istek) return;
    let sonuc;
    try {
      sonuc = await ozTest(this.env, istek);
    } catch (e) {
      sonuc = { ok: false, hata: String((e && e.stack) || e).slice(0, 800) };
    }
    await kaydet(this.env, "oz_test", sonuc);
  }
}

async function ozTest(env, istek) {
  const m = merkez(env);
  const dil = dilSec(istek.dil);
  const once = await m.harcama(true);
  const t0 = Date.now();
  const testTaban = env.TEST_TABAN || `${DEPO}/${/^[0-9a-f]{40}$/.test(istek.surum || "") ? istek.surum : DAL}/${KLASOR}/test`;
  const kareler = [];
  const sonuc = { dil, senaryo: istek.senaryo || "gorusme", kareSayisi: 0, adimlar: [], notlar: [], karne: null, olaylar: {}, hatalar: [], durdu: null };
  // Test karesi: depodaki JPEG ya da (yalnız) OpenRouter'ın imzalı görsel adresi; JPEG değilse Images ile 640 px JPEG'e çevrilir.
  const jpegYap = async (ab) => {
    const u = new Uint8Array(ab);
    if (u[0] === 0xff && u[1] === 0xd8 && ab.byteLength < 200000) return ab;
    if (!env.IMAGES) return null;
    const o = await env.IMAGES.input(new Blob([ab]).stream()).transform({ width: 640, height: 640, fit: "scale-down" }).output({ format: "image/jpeg", quality: 70 });
    return await o.response().arrayBuffer();
  };
  const adresler = /^https:\/\/openrouter\.ai\/api\/v1\/images\/media\/[\w-]+$/.test(istek.kare_url || "")
    ? [istek.kare_url]
    : (istek.kareler || ["kare1.jpg"]).slice(0, 4).filter((ad) => /^[\w.-]+\.jpg$/.test(ad)).map((ad) => `${testTaban}/${ad}`);
  for (const adres of adresler) {
    try {
      const g = await fetch(adres);
      if (!g.ok) continue;
      const j = await jpegYap(await g.arrayBuffer());
      if (j) {
        kareler.push(b64(j));
        sonuc.kareBayt = j.byteLength;
      }
    } catch (e) {
      sonuc.hatalar.push("kare: " + String(e).slice(0, 200));
    }
  }
  sonuc.kareSayisi = kareler.length;
  const id = env.OTURUM.newUniqueId();
  const u = new URL(ALAN + "/api/canli");
  u.searchParams.set("k", istek.kod || "");
  u.searchParams.set("dil", dil);
  u.searchParams.set("senaryo", sonuc.senaryo);
  u.searchParams.set("cihaz", "oztest-" + rastgele(12));
  u.searchParams.set("platform", "oztest");
  u.searchParams.set("_ip", "oztest");
  u.searchParams.set("_id", id.toString());
  const r = await env.OTURUM.get(id).fetch(new Request(u.toString(), { headers: { Upgrade: "websocket" } }));
  const ws = r.webSocket;
  if (!ws) return { ok: false, neden: "websocket yok", durum: r.status };
  ws.accept();
  let tur = null;
  let tetikT = Date.now();
  let aktif = 0;
  let sonBitis = 0;
  let durdu = false;
  let hazirCoz;
  const hazir = new Promise((c) => (hazirCoz = c));
  ws.addEventListener("message", (e) => {
    let x;
    try { x = JSON.parse(e.data); } catch { return; }
    sonuc.olaylar[x.type] = (sonuc.olaylar[x.type] || 0) + 1;
    if (x.type === "io.hazir") hazirCoz(x);
    else if (x.type === "response.created") {
      aktif++;
      tur = { yazi: "", sesSn: 0, ilkSesMs: null, t: Date.now() };
    }
    else if (x.type === "response.output_audio.delta") {
      if (tur) {
        tur.sesSn += (x.delta.length * 0.75) / 48000;
        if (tur.ilkSesMs == null) tur.ilkSesMs = Date.now() - tetikT;
      }
    } else if (x.type === "io.altyazi") {
      if (tur) tur.yazi += x.d;
    } else if (x.type === "io.not") sonuc.notlar.push(x.metin);
    else if (x.type === "io.karne") sonuc.karne = x.karne;
    else if (x.type === "response.done") {
      aktif = Math.max(0, aktif - 1);
      sonBitis = Date.now();
      if (tur) {
        tur.ms = Date.now() - tur.t;
        tur.sesSn = +tur.sesSn.toFixed(1);
        tur.durum = x.status;
        sonuc.adimlar[sonuc.adimlar.length - 1]?.turlar.push(tur);
        tur = null;
      }
    } else if (x.type === "io.durdu") {
      sonuc.durdu = { kod: x.kod, neden: x.neden };
      durdu = true;
      hazirCoz(null);
    } else if (x.type === "io.hata") sonuc.hatalar.push(x.kod);
  });
  const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
  const zamanli = (p, ms) => Promise.race([p, bekle(ms)]);
  const kareGonder = () => kareler.forEach((k) => ws.send(JSON.stringify({ type: "kare", d: k })));
  // Bir adım, en az bir yanıt bitip hat 2,5 sn sessiz kalınca biter: araç çağrısı yanıtı böler,
  // sunucu kuyruğundaki istek de önceki yanıt bitince gider.
  const adim = async (ad, gonderilen, ms = 25000) => {
    sonuc.adimlar.push({ ad, turlar: [] });
    tetikT = Date.now();
    sonBitis = 0;
    if (gonderilen) ws.send(JSON.stringify(gonderilen));
    const son = Date.now() + ms;
    while (Date.now() < son && !durdu) {
      if (aktif === 0 && sonBitis && Date.now() - sonBitis > 2500) break;
      await bekle(250);
    }
  };
  const h = await zamanli(hazir, 12000);
  if (!h) {
    try { ws.close(1000, "test"); } catch {}
    return { ...sonuc, ok: false, neden: "hazır olmadı" };
  }
  sonuc.hazirMs = Date.now() - t0;
  kareGonder();
  await adim("selam", null);
  kareGonder();
  await bekle(1500);
  kareGonder();
  await adim("kontrol", { type: "kontrol" });
  for (const metin of (istek.sorular || []).slice(0, 3)) {
    kareGonder();
    await adim("soru", { type: "metin", d: String(metin).slice(0, 300) });
  }
  if (istek.karne !== false) await adim("karne", { type: "karne" }, 30000);
  try { ws.send(JSON.stringify({ type: "bitir" })); } catch {}
  await bekle(500);
  try { ws.close(1000, "test"); } catch {}
  sonuc.sureMs = Date.now() - t0;
  await bekle(5000);
  // Maliyet: oturumun son maliyet olayı (anahtar harcaması OpenRouter'da gecikmeli güncellenir).
  const satir = await env.DB.prepare("SELECT kullanim, sure_sn FROM oturum WHERE id = ?").bind(id.toString()).first().catch(() => null);
  let kul = {};
  try { kul = JSON.parse((satir && satir.kullanim) || "{}"); } catch {}
  sonuc.jeton = { girdi: kul.input_tokens ?? null, cikti: kul.output_tokens ?? null, ses_cikti: kul["output_token_details.audio_tokens"] ?? null, gorsel: kul["input_token_details.image_tokens"] ?? null };
  sonuc.maliyet = typeof kul.maliyet_son === "number" ? +kul.maliyet_son.toFixed(5) : null;
  sonuc.oturumSn = satir ? satir.sure_sn : null;
  sonuc.dakikaMaliyet = sonuc.maliyet != null && satir && satir.sure_sn ? +((sonuc.maliyet / satir.sure_sn) * 60).toFixed(4) : null;
  const sonra = await m.harcama(true);
  sonuc.anahtarFarki = once && sonra && once.usage != null && sonra.usage != null ? +(sonra.usage - once.usage).toFixed(5) : null;
  sonuc.ok = sonuc.adimlar.some((a) => a.turlar.some((t) => t.sesSn > 0));
  return sonuc;
}

// ---------- yönetim ----------
async function yonetim(req, env, url, ctx) {
  const yol = url.pathname;
  if (yol.startsWith("/yonetim/donus")) {
    const durum = yol.split("/")[3] || url.searchParams.get("state") || "";
    const sonuc = await merkez(env).pkceBitir(url.searchParams.get("code") || "", durum);
    return sayfa(sonuc.ok ? "OpenRouter bağlandı ✓" : "Bağlanamadı", sonuc.ok ? "<p>Canlı hoca artık çalışabilir. Bu sekmeyi kapatabilirsin.</p>" : `<p>${kacis(sonuc.neden)}</p>`);
  }
  const kod = url.searchParams.get("kod") || "";
  if (!env.YONETIM_KODU || kod !== env.YONETIM_KODU) return new Response("Yetki yok", { status: 403 });
  const m = merkez(env);
  const geri = `/yonetim?kod=${encodeURIComponent(kod)}`;
  if (yol === "/yonetim/bagla") return Response.redirect(await m.pkceBasla(ALAN + "/yonetim/donus"), 302);
  if (yol === "/yonetim/ayar" && req.method === "POST") {
    await m.ayarKaydet(Object.fromEntries(await req.formData()));
    return Response.redirect(ALAN + geri, 303);
  }
  const ayar = await m.ayarlar();
  const [a, bugun, son, bild, kullanim, aktif] = await Promise.all([
    m.anahtarDurumu(),
    env.DB.prepare("SELECT sn, oturum FROM gunluk WHERE gun = ?").bind(gun()).first(),
    env.DB.prepare("SELECT kod, dil, senaryo, basla, sure_sn, kare, tur, kontrol, notlar, karne, maliyet, kapanis, platform FROM oturum ORDER BY basla DESC LIMIT 40").all(),
    env.DB.prepare("SELECT zaman, veri FROM kayit WHERE tur = 'bildirim' ORDER BY zaman DESC LIMIT 20").all(),
    env.DB.prepare("SELECT kod, COUNT(*) AS n, COALESCE(SUM(sure_sn), 0) AS sn FROM oturum GROUP BY kod").all(),
    m.aktifler(),
  ]);
  const zaman = (t) => new Date(t + 3 * 3600e3).toISOString().slice(5, 16).replace("T", " ");
  const kodlar = kodlariCoz(ayar.kodlar);
  const kul = new Map((kullanim.results || []).map((k) => [k.kod, k]));
  const kodSatir = [...kodlar]
    .map(([k, v]) => {
      const x = kul.get(k) || { n: 0, sn: 0 };
      return `<tr><td>${kacis(v.ad)}</td><td>${kacis(k)}</td><td>${v.dk || ayar.kod_dk} dk</td><td>${Math.round(x.sn / 6) / 10} dk</td><td>${x.n}</td><td><a href="${ALAN}/?k=${encodeURIComponent(k)}">bağlantı</a></td></tr>`;
    })
    .join("");
  const adlar = new Map([...kodlar].map(([k, v]) => [k, v.ad]));
  const satirlar = (son.results || [])
    .map((o) => `<tr><td>${zaman(o.basla)}</td><td>${kacis(adlar.get(o.kod) || o.kod)}</td><td>${kacis(o.senaryo)} ${kacis(o.dil)}</td><td>${Math.round(o.sure_sn / 6) / 10} dk</td><td>${o.kare}</td><td>${o.tur}/${o.kontrol}/${o.notlar}</td><td>${o.karne ? "✓" : ""}</td><td>${o.maliyet != null ? o.maliyet.toFixed(4) : ""}</td><td>${kacis(o.kapanis || "açık")}</td><td>${kacis(o.platform)}</td></tr>`)
    .join("");
  const bildirimler = (bild.results || [])
    .map((k) => {
      let v = {};
      try { v = JSON.parse(k.veri); } catch {}
      return `<tr><td>${zaman(k.zaman)}</td><td>${kacis(adlar.get(v.kod) || v.kod)}</td><td>${kacis(v.neden)}</td><td>${kacis(v.not)}</td><td>${(v.notlar || []).map(kacis).join("<br>")}</td></tr>`;
    })
    .join("");
  const alan = (k, etiket) => `<label>${etiket}<input name="${k}" value="${kacis(k === "kodlar" ? "" : ayar[k])}" ${k === "kodlar" ? 'placeholder="değiştirmek için yaz (KOD:dk:ad, ...); silmek için -"' : ""}></label>`;
  return sayfa(
    "İnsan Oku canlı hoca · yönetim",
    `<h2>OpenRouter</h2>
<p>${a.bagli ? `Bağlı ✓ (${kacis(a.kaynak)}, etiket: ${kacis(a.etiket)}). Harcanan: ${a.usage ?? "?"} USD, bugün: ${a.gunluk ?? "?"} USD, anahtar sınırı: ${a.limit ?? "yok"}, kalan: ${a.kalan ?? "?"}. Deneme tavanı: ${ayar.harcama_tavan_usd} USD.` : "Bağlı değil."}</p>
<p><a class="dugme" href="/yonetim/bagla?kod=${encodeURIComponent(kod)}">${a.bagli ? "Anahtarı yenile" : "OpenRouter'ı bağla"}</a></p>
<h2>Bugün</h2><p>${Math.round((bugun?.sn || 0) / 60)} dk canlı prova, ${bugun?.oturum || 0} oturum. Günlük tavan ${Math.round(ayar.gunluk_tavan_sn / 60)} dk. Şu an açık: ${aktif.length}.</p>
<h2>Erişim kodları</h2><table><tr><th>Ad</th><th>Kod</th><th>Hak</th><th>Kullanılan</th><th>Oturum</th><th></th></tr>${kodSatir}</table>
<h2>Son oturumlar</h2><table><tr><th>Zaman (TR)</th><th>Kod</th><th>Senaryo</th><th>Süre</th><th>Kare</th><th>Tur/kontrol/not</th><th>Karne</th><th>Maliyet $</th><th>Kapanış</th><th>Platform</th></tr>${satirlar}</table>
<h2>Bildirimler</h2>${bildirimler ? `<table><tr><th>Zaman</th><th>Kod</th><th>Neden</th><th>Not</th><th>Hocanın son sözleri</th></tr>${bildirimler}</table>` : "<p>Bildirim yok.</p>"}
<h2>Ayarlar</h2>
<form method="post" action="/yonetim/ayar?kod=${encodeURIComponent(kod)}">
${alan("acik", "Açık (1) / kapalı (0)")}${alan("model", "Model")}${alan("kare_ms", "Kare aralığı (ms)")}${alan("kare_px", "Kare boyutu (px)")}${alan("oturum_max_sn", "Tek prova (sn)")}${alan("gunluk_tavan_sn", "Günlük tavan (sn)")}${alan("harcama_tavan_usd", "Harcama tavanı (USD)")}${alan("kod_dk", "Kod başına varsayılan dk")}${alan("sessiz_durt_sn", "Sessizlik hatırlatması (sn, 0 kapalı)")}${alan("ses", "Ses (boş: varsayılan, '-' sıfırla)")}${alan("web_surum", "Web sürümü (commit, '-' dal)")}${alan("kodlar", "Erişim kodları")}
<button>Kaydet</button></form>`
  );
}

function sayfa(baslik, govde) {
  return new Response(
    `<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>${kacis(baslik)}</title><style>body{font:15px/1.5 system-ui,sans-serif;margin:0;padding:20px;background:#101114;color:#eceae6}h1{font-size:20px}h2{font-size:16px;margin-top:28px}table{border-collapse:collapse;width:100%;font-size:13px}td,th{border-bottom:1px solid #2a2c31;padding:6px 8px;text-align:left;vertical-align:top}a{color:#f0b35a}.dugme{display:inline-block;background:#f0b35a;color:#101114;padding:8px 14px;border-radius:8px;text-decoration:none;font-weight:600}label{display:block;margin:8px 0}input{display:block;width:100%;max-width:520px;padding:6px 8px;background:#1a1c20;border:1px solid #33363c;color:#eceae6;border-radius:6px}button{margin-top:12px;padding:8px 16px;border-radius:8px;border:0;background:#f0b35a;font-weight:600}</style></head><body><h1>${kacis(baslik)}</h1>${govde}</body></html>`,
    { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex", "Referrer-Policy": "no-referrer", "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'" } }
  );
}
