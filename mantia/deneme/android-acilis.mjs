// Mağaza paketinin Android'de açılış denemesi (GitHub Actions öykünücüsü: .github/workflows/mantia-android-acilis.yml).
// Play'e giden yapı küçültülür (R8); hata ayıklama APK'sı küçültülmediği için yalnız burada denenir. İki aşama:
//   A) magaza.apk: Play'e giden paketin kendisi. İnternetsiz ilk açılış, onay, doğum bilgisi formu, ikinci açılış,
//      karanlık mod, durum çubuğundaki saatin okunması, rastgele dokunuşlar.
//   B) denetim.apk: aynı kod, yalnız WebView denetimi açık. Eklentiler, dış bağlantı, doğum bilgisi ve harita, sekmeler,
//      gerçek sunucuyla kısa canlı tarot, kamera ve mikrofon izni, defter, paylaşım, bildirim, geri tuşu, arka plan.
// Günlük açılış sayacı kirlenmesin: A internetsizdir, B'de /api/acilis engellenir. Kamera görüntüsü gönderilmez.
// Kullanım: node android-acilis.mjs magaza.apk denetim.apk çıktı-klasörü
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";

const [, , MAGAZA, DENETIM, CIKTI = "cikti"] = process.argv;
const PAKET = "com.vardan.mantia";
const SUNUCU = "https://mantia.vardan.systems";
const MOD_TUR = Number(process.env.MOD_TUR) || 1; // karanlık ve açık mod değişimi kaç kez denensin
const SURUM_KODU = process.env.SURUM_KODU || "1"; // denenen paketin sürüm kodu (iş akışı dosya adından verir)
const KAPI = 9333;
mkdirSync(CIKTI, { recursive: true });

const uyu = (ms) => new Promise((c) => setTimeout(c, ms));
const adb = (...a) => execFileSync("adb", a, { encoding: "utf8", maxBuffer: 64e6, timeout: 180e3 });
const kabuk = (...a) => adb("shell", ...a);
const dene = (f, yedek = "") => { try { return f(); } catch { return yedek; } };

const satirlar = [];
let kalan = 0;
function sonuc(ad, ok, ayrinti = "") {
  if (!ok) kalan++;
  const s = `${ok ? "GEÇTİ" : "KALDI"}  ${ad}${ayrinti ? "  " + ayrinti : ""}`;
  satirlar.push(s);
  console.log(s);
}
const not = (s) => { satirlar.push(`       ${s}`); console.log(`       ${s}`); };

let kareNo = 0;
function kare(ad) {
  const png = dene(() => execFileSync("adb", ["exec-out", "screencap", "-p"], { maxBuffer: 64e6, timeout: 60e3 }), null);
  if (png) writeFileSync(`${CIKTI}/${String(++kareNo).padStart(2, "0")}-${ad}.png`, png);
}

/** Durum çubuğundaki saatin zeminiyle karşıtlığı (WCAG oranı): ham ekran görüntüsünde saatin durduğu sol üst köşe okunur. */
function saatKarsitligi() {
  const ham = dene(() => execFileSync("adb", ["exec-out", "screencap"], { maxBuffer: 64e6, timeout: 60e3 }), null);
  if (!ham || ham.length < 16) return 0;
  const [g, y] = [ham.readUInt32LE(0), ham.readUInt32LE(4)];
  const bas = ham.length - g * y * 4;
  if (bas < 12 || bas > 64) return 0;
  const kanal = (v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
  let [enAz, enCok] = [1, 0];
  for (let j = Math.round(y * 0.017); j < y * 0.041; j++)
    for (let i = Math.round(g * 0.05); i < g * 0.17; i++) {
      const n = bas + (j * g + i) * 4;
      const p = 0.2126 * kanal(ham[n]) + 0.7152 * kanal(ham[n + 1]) + 0.0722 * kanal(ham[n + 2]);
      enAz = Math.min(enAz, p);
      enCok = Math.max(enCok, p);
    }
  return (enCok + 0.05) / (enAz + 0.05);
}
/** Saat okunmuyorsa 8 saniye daha bakılır: geçici gecikme ile kalıcı kusur ayrılır, gecikme sonuca yazılır. */
async function saatOkunuyor(ad) {
  const ilk = saatKarsitligi();
  const bas = Date.now();
  let k = ilk;
  while (k < 3 && Date.now() - bas < 8000) {
    await uyu(1000);
    k = saatKarsitligi();
  }
  const gec = ilk < 3 ? `, ilk bakışta ${ilk.toFixed(1)}, ${((Date.now() - bas) / 1000).toFixed(0)} sn sonra` : "";
  sonuc(`${ad}: durum çubuğundaki saat okunuyor`, k >= 3, `karşıtlık ${k.toFixed(1)}${gec}`);
}

// ---------- ekrandaki öğeler (erişilebilirlik ağacı): sistemin pencereleri ve WebView içi ----------
const coz = (s = "") => s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
function agac() {
  for (let i = 0; i < 4; i++) {
    const r = spawnSync("adb", ["exec-out", "uiautomator", "dump", "/dev/tty"], { encoding: "utf8", timeout: 60e3, maxBuffer: 64e6 });
    const x = (r.stdout || "").match(/<\?xml[\s\S]*<\/hierarchy>/)?.[0];
    if (!x) continue;
    return [...x.matchAll(/<node ([^>]*?)\/?>/g)].map(([, o]) => {
      const al = (ad) => coz(o.match(new RegExp(`(?:^|\\s)${ad}="([^"]*)"`))?.[1]);
      const [x1, y1, x2, y2] = (al("bounds").match(/-?\d+/g) || [0, 0, 0, 0]).map(Number);
      return { yazi: `${al("text")} ${al("content-desc")}`.trim(), sinif: al("class"), kimlik: al("resource-id"), x1, y1, x2, y2 };
    });
  }
  return [];
}
const gorunen = (d) => d.x2 > d.x1 && d.y2 > d.y1;
async function agacta(uyar, sn = 25) {
  const kosul = typeof uyar === "function" ? uyar : (k) => uyar.test(k.yazi) || uyar.test(k.kimlik);
  const son = Date.now() + sn * 1000;
  let agacSon = [];
  do {
    agacSon = agac();
    const d = agacSon.find((k) => gorunen(k) && kosul(k));
    if (d) return d;
    await uyu(600);
  } while (Date.now() < son);
  not(`ekranda bulunamadı: ${uyar}; görünenler: ${agacSon.filter((k) => k.yazi).slice(0, 14).map((k) => k.yazi.slice(0, 40)).join(" | ") || "hiç yazı yok"}`);
  return null;
}
const dokun = (x, y) => kabuk("input", "tap", String(Math.round(x)), String(Math.round(y)));
const dokunDugum = (d) => dokun((d.x1 + d.x2) / 2, (d.y1 + d.y2) / 2);
const geriTusu = () => kabuk("input", "keyevent", "4");
/** Öndeki etkinlik: "paket/etkinlik". */
const ondeki = () => dene(() => kabuk("dumpsys", "activity", "activities")).match(/(?:topResumedActivity|mResumedActivity|ResumedActivity)[^\n]*? ([\w.]+\/[\w.$]+)/)?.[1] ?? "";
async function onde(re, sn = 12) {
  const son = Date.now() + sn * 1000;
  let o = "";
  do {
    o = ondeki();
    if (re.test(o)) return o;
    await uyu(500);
  } while (Date.now() < son);
  not(`öndeki ekran: ${o || "okunamadı"} (beklenen ${re})`);
  return "";
}

/** Uygulamanın penceresi telefonun ekranını açık tutuyor mu (FLAG_KEEP_SCREEN_ON)? */
const ekranTutuluyor = () => /SCREEN_BRIGHT_WAKE_LOCK\s+'WindowManager/.test(dene(() => kabuk("dumpsys", "power")));

// ---------- çökme ve küçültme hataları ----------
const surec = () => dene(() => kabuk("pidof", PAKET).trim().split(/\s+/)[0]);
function cokmeler() {
  const c = dene(() => adb("logcat", "-d", "-b", "crash"));
  const g = dene(() => adb("logcat", "-d", "-v", "brief"));
  const pid = surec();
  const kendi = g.split("\n").filter((l) => (pid && l.includes(`(${pid.padStart(5)})`)) || l.includes(PAKET));
  return {
    cokme: c.includes(PAKET) ? c.slice(0, 3000) : "",
    anr: g.split("\n").filter((l) => l.includes(`ANR in ${PAKET}`)).join("\n"),
    // R8'in sildiği ya da adını değiştirdiği sınıf ve yöntemler bu hatalarla görünür.
    eksik: kendi.filter((l) => /ClassNotFoundException|NoClassDefFoundError|NoSuchMethod|NoSuchField|VerifyError|AbstractMethodError|PluginLoadException|PluginInvocationException|InvalidPluginMethod/.test(l)).slice(0, 8).join("\n"),
  };
}
function cokmeDenetle(ad) {
  const c = cokmeler();
  sonuc(`${ad}: çökme yok`, !c.cokme && !c.anr, (c.cokme || c.anr).slice(0, 1500));
  sonuc(`${ad}: eksik sınıf ya da yöntem yok`, !c.eksik, c.eksik);
}
const ucak = (acik) => kabuk("cmd", "connectivity", "airplane-mode", acik ? "enable" : "disable");
const ac = () => dene(() => kabuk("am", "start", "-W", "-n", `${PAKET}/.MainActivity`), "açılamadı");


/** Öğeye parmakla kaydırarak iner; alttaki sabit düğme şeridinin arkasında kalan öğe bulunmuş sayılmaz. */
async function kaydirarak(uyar, kac = 8) {
  const boy = Number(kabuk("wm", "size").match(/x(\d+)\s*$/)?.[1] ?? 2400);
  let d = null;
  for (let i = 0; i < kac; i++) {
    d = await agacta(uyar, 2);
    if (d && d.y1 < boy * 0.75) return d;
    kabuk("input", "swipe", "500", String(Math.round(boy * 0.6)), "500", String(Math.round(boy * (d ? 0.45 : 0.3))), "500");
    await uyu(900);
  }
  return d;
}

// ==================== A) Play'e giden paketin kendisi ====================
const API = Number(kabuk("getprop", "ro.build.version.sdk").trim());
const WEBVIEW = dene(() => kabuk("dumpsys", "webviewupdate").match(/Current WebView package[^\n]*?, ([\d.]+)\)/)?.[1]) || "";
not(`Android ${kabuk("getprop", "ro.build.version.release").trim()} (API ${API}), WebView ${WEBVIEW || "okunamadı"}`);
dene(() => adb("uninstall", PAKET));
// Uygulama ekranı yalnız okumada açık tutar; uzun beklemelerde öykünücünün ekranı kapanmasın.
dene(() => kabuk("settings", "put", "system", "screen_off_timeout", "1800000"));
ucak(true);
adb("install", MAGAZA);
const bilgi = kabuk("dumpsys", "package", PAKET);
sonuc(`A: paket 1.0.0 (${SURUM_KODU}), hata ayıklama kapalı`, new RegExp(`versionCode=${SURUM_KODU}\\b`).test(bilgi) && /versionName=1\.0\.0/.test(bilgi) && !/pkgFlags=\[[^\]]*DEBUGGABLE/.test(bilgi), bilgi.match(/versionCode=[^\n]*/)?.[0]);
sonuc("A: reklam kimliği izni yok", !/com\.google\.android\.gms\.permission\.AD_ID/.test(bilgi));
adb("logcat", "-c");
function bitir() {
  writeFileSync(`${CIKTI}/logcat.txt`, dene(() => adb("logcat", "-d", "-v", "time", "*:W")).split("\n").slice(-900).join("\n"));
  satirlar.push("", kalan ? `${kalan} denetim kaldı` : "bütün denetimler geçti");
  console.log(satirlar.at(-1));
  writeFileSync(`${CIKTI}/sonuc.txt`, satirlar.join("\n") + "\n");
  dene(() => adb("uninstall", PAKET));
  process.exit(kalan ? 1 : 0);
}
// Öykünücünün WebView'ı Play'den güncellenmez: Android 11 görüntüsündeki 2020 sürümü uygulamanın kodunu açamaz.
// Böyle bir telefonda boş ekran değil, ne yapılacağını söyleyen yazı görünmeli.
if (parseInt(WEBVIEW) < 94) {
  ac();
  sonuc("eski WebView'da güncelleme yazısı görünüyor", !!(await agacta(/Update Android System WebView/, 45)));
  kare("eski-webview");
  cokmeDenetle("eski WebView");
  bitir();
}
const acilis = ac();
sonuc("A: internetsiz ilk açılış", /Status: ok/.test(acilis), `ilk ekran ${acilis.match(/TotalTime: (\d+)/)?.[1] ?? "?"} ms`);
const BASLA = /^Begin$/;
const basla = await agacta(BASLA, 45);
sonuc("A: karşılama ekranı çizildi", !!basla);
kare("magaza-karsilama");
if (basla) {
  // Android 17'de soğuk açılışın ilk anındaki dokunuş kaybolabiliyor: insan gibi 3 sn sonra dokunulur.
  await uyu(3000);
  dokunDugum(basla);
  const ONAY = /^A few honest things first$/;
  if (!(await agacta(ONAY, 10))) {
    not("ilk dokunuş işlenmedi, ikinci kez dokunuldu");
    dokunDugum((await agacta(BASLA, 5)) ?? basla);
  }
  sonuc("A: onay ekranı açıldı", !!(await agacta(ONAY)));
  kare("magaza-onay");
  // Kutunun kendisi 1 piksellik gizli öğedir: yazısına dokunulur.
  for (const re of [/18 or older/, /I understand Mantia is for entertainment/]) {
    const d = await kaydirarak(re);
    if (d) dokun(d.x1 + 40, Math.min(d.y1 + 30, (d.y1 + d.y2) / 2));
    await uyu(600);
  }
  const kabul = await agacta(/^Agree and continue$/, 10);
  if (kabul) dokunDugum(kabul);
  const FORM = /^When and where were you born\?$/;
  const form = await agacta(FORM);
  sonuc("A: iki kutu işaretlendi, doğum bilgisi formu açıldı", !!form);
  await uyu(900);
  kare("magaza-form");
  if (form) {
    // Onayını vermiş kullanıcının soğuk açılışı: açılış ekranı kapanırken sistem saatin rengini değiştirir.
    dene(() => kabuk("am", "force-stop", PAKET));
    await uyu(800);
    ac();
    sonuc("A: ikinci açılış onayı yeniden sormadı", !!(await agacta(FORM, 40)));
    await uyu(3000);
    kare("magaza-ikinci-acilis");
    await saatOkunuyor("A, ikinci açılış");
    sonuc("A: telefonun ekranı kendi süresinde kapanabilir", !ekranTutuluyor());
    const yer = (await agacta(FORM, 6))?.y1;
    // Android 13'te bir kez, tema değişince saat koyu zeminde koyu kaldı (22 Ara): o sürümde değişim yinelenir.
    const turlar = Array.from({ length: MOD_TUR }, (_, i) => (i ? ` ${i + 1}` : "")).flatMap((n) => [[`karanlık mod${n}`, "yes"], [`açık mod${n}`, "no"]]);
    for (const [ad, mod] of turlar) {
      if (!/Night mode/.test(dene(() => kabuk("cmd", "uimode", "night", mod)))) continue;
      await uyu(3500);
      if (!/\d/.test(ad)) kare(`magaza-${mod === "yes" ? "karanlik" : "acik"}-mod`);
      await saatOkunuyor(`A, ${ad}`);
      // Pencerenin zemini değişince eski WebView'da kenar payı kaybolup sayfa saatin altına kayıyordu.
      const simdi = (await agacta(FORM, 6))?.y1;
      sonuc(`A, ${ad}: sayfa yerinden oynamadı`, Math.abs(simdi - yer) < 4, `${yer} → ${simdi}`);
    }
  }
}
cokmeDenetle("A, açılış");
dene(() => kabuk("monkey", "-p", PAKET, "--pct-syskeys", "0", "--pct-majornav", "0", "--throttle", "110", "-s", "7", "-v", "450"));
await uyu(1500);
cokmeDenetle("A, 450 rastgele dokunuş");
dene(() => kabuk("am", "force-stop", PAKET));

// ==================== B) Aynı kod, WebView denetimi açık ====================
adb("install", "-r", DENETIM);
kabuk("pm", "clear", PAKET);
adb("logcat", "-c");
ac();

class Denetim {
  no = 0;
  bekleyen = new Map();
  hatalar = [];
  constructor(ws) {
    this.dinle(ws);
  }
  dinle(ws) {
    this.ws = ws;
    ws.addEventListener("message", (e) => {
      const x = JSON.parse(e.data);
      if (x.id) {
        const b = this.bekleyen.get(x.id);
        this.bekleyen.delete(x.id);
        x.error ? b?.kotu(new Error(x.error.message)) : b?.iyi(x.result);
      } else if (x.method === "Runtime.exceptionThrown") {
        const d = x.params.exceptionDetails;
        this.hatalar.push((d.exception?.description || d.text || "").slice(0, 300));
      }
    });
  }
  gonder(method, params = {}) {
    return new Promise((iyi, kotu) => {
      const id = ++this.no;
      this.bekleyen.set(id, { iyi, kotu });
      setTimeout(() => this.bekleyen.delete(id) && kotu(new Error(`${method}: zaman aşımı`)), 60e3);
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async deger(ifade) {
    const r = await this.gonder("Runtime.evaluate", { expression: ifade, awaitPromise: true, returnByValue: true, userGesture: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  }
  async hazirla() {
    await this.gonder("Runtime.enable");
    await this.gonder("Page.enable");
    await this.gonder("Network.enable");
    await this.gonder("Network.setBlockedURLs", { urls: ["*/api/acilis*"] }).catch(() => this.gonder("Network.setBlockedURLs", { urlPatterns: [{ urlPattern: "*://*:*/api/acilis*", block: true }] }));
    await this.gonder("Page.addScriptToEvaluateOnNewDocument", { source: KANCA });
  }
  /** Denetim bağlıyken WebView telefonun ekranını kendisi açık tutar (DevTools'un uyanıklık kilidi): uygulamanın kendi
   *  isteği, denetim kısa süre bırakılınca görülür. Sayfa yeniden yüklenmez, okuma sürer. */
  async ekranTutuluyor() {
    this.ws.close();
    // Yavaş öykünücüde Chromium kendi kilidini birkaç saniye sonra bırakıyor (Android 12): bir kez boş görülmesi yeter.
    let tutuluyor = true;
    for (let i = 0; i < 7 && tutuluyor; i++) {
      await uyu(1000);
      tutuluyor = ekranTutuluyor();
    }
    this.dinle((await baglan()).ws);
    await this.hazirla();
    return tutuluyor;
  }
}
async function baglan() {
  for (let i = 0; i < 120; i++) {
    // Yavaş öykünücüde açılış isteği ana ekranın takılmasıyla kaybolabiliyor: uygulama yeniden öne alınır.
    if (i && i % 40 === 0) ac();
    const pid = surec();
    if (pid) {
      dene(() => adb("forward", `tcp:${KAPI}`, `localabstract:webview_devtools_remote_${pid}`));
      const sayfalar = await fetch(`http://127.0.0.1:${KAPI}/json`).then((r) => r.json()).catch(() => []);
      const s = sayfalar.find((p) => p.type === "page" && /localhost/.test(p.url));
      if (s) {
        const ws = new WebSocket(s.webSocketDebuggerUrl);
        await new Promise((c, h) => { ws.addEventListener("open", c, { once: true }); ws.addEventListener("error", () => h(new Error("denetim bağlantısı açılmadı")), { once: true }); });
        return new Denetim(ws);
      }
    }
    await uyu(500);
  }
  throw new Error("WebView denetimine bağlanılamadı");
}

// Sayfa yüklenmeden: canlı okumanın iletileri ve hoparlöre giden sesler sayılır.
const KANCA = `(() => {
  const w = window; w.__ws = []; w.__calinan = 0;
  const A = w.WebSocket;
  w.WebSocket = class extends A {
    constructor(u, p) {
      super(u, p); w.__ws.push({ y: "ac", t: performance.now() });
      this.addEventListener("message", (e) => { try { const x = JSON.parse(e.data); w.__ws.push({ y: "al", t: performance.now(), tip: x.type, kod: x.kod }); } catch {} });
      this.addEventListener("close", (e) => w.__ws.push({ y: "kapandi", t: performance.now(), kod: e.code }));
    }
    send(d) { try { const x = JSON.parse(d); w.__ws.push({ y: "gon", t: performance.now(), tip: x.type }); } catch {} return super.send(d); }
  };
  const b = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (...a) { w.__calinan++; return b.apply(this, a); };
})()`;

try {
  const s = await baglan();
  await s.hazirla();
  ucak(false);
  let sunucu = null;
  for (let i = 0; i < 40 && !sunucu; i++) {
    sunucu = await s.deger(`fetch("${SUNUCU}/api/saglik", { mode: "no-cors", signal: AbortSignal.timeout(4000) }).then(() => 1).catch(() => null)`).catch(() => null);
    if (!sunucu) await uyu(1000);
  }
  sonuc("B: sunucuya ulaşıldı", !!sunucu);
  sonuc("B: açılış sayacı engelli", (await s.deger(`fetch("${SUNUCU}/api/acilis", { mode: "no-cors" }).then(() => "gitti", () => "engellendi")`)) === "engellendi");
  await s.gonder("Page.reload");
  await uyu(2500);

  const bekle = async (ifade, sn = 20) => {
    const son = Date.now() + sn * 1000;
    let v = null;
    while (Date.now() < son) {
      v = await s.deger(ifade).catch(() => null);
      if (v) return v;
      await uyu(250);
    }
    return v;
  };
  // WebView'in ekrandaki yeri: dokunuşlar gerçek parmak gibi sistemden gider.
  let yer = null;
  const DUGME = (re) => `[...document.querySelectorAll("button,a,[role=button]")].find((e) => ${re}.test((e.getAttribute("aria-label") || e.innerText).replace(/\\s+/g, " ").trim()) && e.getBoundingClientRect().width)`;
  // Öğe ortaya kaydırılır; yeri iki bakışta aynıysa ve üstünü sabit düğme şeridi gibi başka bir öğe örtmüyorsa dokunulur
  // (yazı tipi yüklenince sayfa uzayabiliyor).
  const bas = async (ifade, ad, kay = 0) => {
    const olc = `(() => { const e = ${ifade}; if (!e) return null; e.scrollIntoView({ block: "center", behavior: "instant" }); const r = e.getBoundingClientRect(); const x = ${kay} ? r.left + ${kay} : r.left + r.width / 2, y = ${kay} ? r.top + ${kay} : r.top + r.height / 2; const u = document.elementFromPoint(x, y); return { x, y, o: devicePixelRatio, acik: !!u && (e.contains(u) || u.contains(e)) }; })()`;
    let k = await bekle(olc, 15);
    if (!k) { sonuc(`B: "${ad}" düğmesi bulundu`, false); return false; }
    for (let i = 0; i < 12; i++) {
      await uyu(250);
      const y = await s.deger(olc).catch(() => null);
      const durdu = y && y.acik && Math.abs(y.x - k.x) < 1 && Math.abs(y.y - k.y) < 1;
      k = y ?? k;
      if (durdu) break;
    }
    yer ??= agac().find((d) => d.sinif === "android.webkit.WebView" && gorunen(d)) ?? { x1: 0, y1: 0 };
    dokun(yer.x1 + k.x * k.o, yer.y1 + k.y * k.o);
    return true;
  };
  const basYazi = (re, ad) => bas(DUGME(re), ad);
  const uygulamayaDon = async () => {
    if (ondeki().startsWith(PAKET)) return true;
    geriTusu();
    if (await onde(new RegExp(`^${PAKET}/`), 4)) return true;
    ac();
    return !!(await onde(new RegExp(`^${PAKET}/`), 6));
  };
  // Sistemin izin pencereleri: "Uygulamayı kullanırken" ile verilir. Art arda birden çok pencere gelebilir.
  const izinVer = async (ad, enCok = 1) => {
    const sorulan = [];
    for (let i = 0; i < enCok; i++) {
      const d = await agacta(/permission_allow_foreground_only_button|permission_allow_button/, i ? 5 : 12);
      if (!d) break;
      sorulan.push(agac().find((k) => /permission_message/.test(k.kimlik))?.yazi ?? "?");
      kare(`izin-${ad}${i ? i + 1 : ""}`);
      dokunDugum(d);
      await uyu(900);
    }
    sonuc(`B: ${ad} izni sistem penceresiyle soruldu`, !!sorulan.length, sorulan.join(" / "));
  };
  const ws = (kosul) => `(window.__ws || []).some((k) => ${kosul})`;

  const klavyeKapat = async () => {
    if (!/mInputShown=true/.test(dene(() => kabuk("dumpsys", "input_method")))) return;
    geriTusu();
    await uyu(900);
  };

  // ---------- eklentiler: yayın yapısında adları ve yöntemleri duruyor mu ----------
  const eklentiler = await bekle(`(() => { const h = window.Capacitor?.PluginHeaders; return h ? Object.fromEntries(h.map((p) => [p.name, p.methods.map((m) => m.name)])) : null; })()`);
  const GEREK = {
    App: ["addListener", "getInfo", "minimizeApp"], Haptics: ["impact", "notification"], SplashScreen: ["hide"], StatusBar: ["setStyle", "setBackgroundColor"], CubukZemini: ["boya"], HedefliPaylasim: ["paylas"],
    Filesystem: ["writeFile"], Share: ["share"], LocalNotifications: ["checkPermissions", "requestPermissions", "schedule", "cancel", "addListener"],
    Purchases: ["configure", "getOfferings", "purchasePackage", "restorePurchases", "getCustomerInfo"], YasSinyali: ["kontrol"],
  };
  const eksik = Object.entries(GEREK).flatMap(([p, y]) => y.filter((m) => !eklentiler?.[p]?.includes(m)).map((m) => `${p}.${m}`));
  sonuc("B: bütün eklentiler ve yöntemleri yerinde", !!eklentiler && !eksik.length, eksik.join(", ") || Object.keys(eklentiler ?? {}).join(", "));
  const cagri = (ad, ifade) => s.deger(`(async () => { const t = performance.now(); const ek = () => " (" + Math.round(performance.now() - t) + " ms)"; return Promise.race([${ifade}, new Promise((_, h) => setTimeout(() => h(new Error("zaman aşımı")), 25000))]).then((r) => "tamam " + JSON.stringify(r ?? null).slice(0, 220) + ek(), (e) => "hata " + (e?.code ?? "") + " " + String(e?.message ?? e).slice(0, 220) + ek()); })()`).catch((e) => `köprü hatası ${e.message.slice(0, 200)}`).then((r) => (not(`${ad}: ${r}`), r));
  const P = "window.Capacitor.Plugins";
  sonuc("B: App.getInfo", new RegExp(`"build":"${SURUM_KODU}"`).test(await cagri("App.getInfo", `${P}.App.getInfo()`)));
  sonuc("B: titreşim ve durum çubuğu", [await cagri("Haptics.impact", `${P}.Haptics.impact({ style: "LIGHT" })`), await cagri("StatusBar.setBackgroundColor", `${P}.StatusBar.setBackgroundColor({ color: "#F6F0E5" })`)].every((r) => r.startsWith("tamam")));

  // Öykünücüde Play Store'un yaş hizmeti yok: eklenti takılmadan "zorunlu değil" demeli, uygulama açık kalmalı.
  sonuc("B: mağazanın yaş sinyali yanıt verdi", /^tamam .*"uygulanir":false/.test(await cagri("YasSinyali.kontrol", `${P}.YasSinyali.kontrol()`)));

  // ---------- karşılama, onay (dış bağlantı) ----------
  // Çubukların rengi ekrana göre değişir; sayfanın boyu o sırada değişmemeli (sayfa zıplar, dokunuş yanlış yere gider).
  await s.deger("(window.__boylar = [innerHeight], addEventListener('resize', () => window.__boylar.push(innerHeight)), 1)");
  await basYazi("/^Begin$/", "Begin");
  await bekle(`document.querySelectorAll(".riza input[type=checkbox]").length === 2`);
  // Dokunuş mu ulaşmadı, uygulama mı açmadı: sayfanın gördüğü olaylar kaldığında yazılır.
  await s.deger(`(() => { const g = (window.__dokunus = []); for (const o of ["pointerdown", "pointercancel", "click"]) addEventListener(o, (e) => g.push(o + ":" + (e.target?.innerText ?? "").trim().slice(0, 24)), true); const ac = window.open; window.open = (...a) => { g.push("open:" + a[0]); return ac.apply(window, a); }; return 1; })()`);
  const TARAYICI = new RegExp(`^(?!${PAKET.replace(/\./g, "\\.")}/)[\\w.]+/`);
  await basYazi("/^Privacy Policy$/", "Privacy Policy");
  let dis = await onde(TARAYICI, 12);
  if (!dis) {
    const gorulen = await s.deger("JSON.stringify(window.__dokunus)").catch(String);
    not(`bağlantıya dokunuşta sayfanın gördükleri: ${gorulen}`);
    // Dokunuş sayfaya hiç ulaşmadıysa (öykünücü) bir kez daha denenir; ulaştıysa kusur uygulamadadır.
    if (!/click|open/.test(gorulen)) {
      await basYazi("/^Privacy Policy$/", "Privacy Policy");
      dis = await onde(TARAYICI, 12);
    }
  }
  await uyu(2500);
  kare("dis-baglanti");
  sonuc("B: gizlilik metni tarayıcıda açıldı, uygulama açık kaldı", !!dis && !!surec(), dis);
  sonuc("B: tarayıcıdan uygulamaya dönüldü", await uygulamayaDon());
  await uyu(1200);
  for (const i of [0, 1]) await bas(`document.querySelectorAll(".riza .kare")[${i}]`, `${i + 1}. onay kutusu`);
  sonuc("B: iki kutu işaretlendi", !!(await bekle(`[...document.querySelectorAll(".riza input")].every((k) => k.checked)`, 5)));
  await basYazi("/^Agree and continue$/", "Agree and continue");

  // ---------- doğum bilgisi: klavye, telefonun takvimi, şehir araması, harita ----------
  sonuc("B: doğum bilgisi formu açıldı", !!(await bekle(`document.querySelector(".form-ekrani") ? 1 : 0`)));
  const boylar = JSON.parse(await s.deger("JSON.stringify(window.__boylar)"));
  sonuc("B: ekran değişirken sayfa zıplamadı", new Set(boylar).size === 1, boylar.slice(0, 8).join(" → "));
  await bas(`document.querySelector("#kurulum-ad")`, "ad alanı");
  await uyu(1200);
  kabuk("input", "text", "Ava");
  sonuc("B: ad klavyeyle yazıldı", !!(await bekle(`document.querySelector("#kurulum-ad").value === "Ava"`, 6)));
  await klavyeKapat();
  await bas(`document.querySelector("input[type=date]")`, "doğum tarihi");
  const takvim = await agacta(/^(SET|Set|OK)$/, 8);
  kare("takvim");
  sonuc("B: tarih alanı telefonun takvimini açtı", !!takvim);
  if (takvim) geriTusu();
  await uyu(800);
  // Takvimde 1994'e gitmek uzun sürer: değer doğrudan yazılır, uygulama olayı yine alır.
  for (const [alan, deger] of [["date", "1994-08-21"], ["time", "07:45"]])
    await s.deger(`(() => { const e = document.querySelector("input[type=${alan}]"); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(e, "${deger}"); e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })); })()`);
  await bas(`document.querySelector(".arama input")`, "doğum yeri");
  await uyu(1000);
  kabuk("input", "text", "London");
  sonuc("B: şehir araması sonuç verdi", !!(await bekle(`document.querySelector(".sonuclar button") ? 1 : 0`, 12)));
  await uyu(600);
  kare("sehir");
  const [sehirler, boy] = JSON.parse(await s.deger(`JSON.stringify([[...document.querySelectorAll(".sonuclar button")].filter((e) => { const k = e.getBoundingClientRect(); return [k.top + 3, k.bottom - 3].every((y) => e.contains(document.elementFromPoint(k.left + k.width / 2, y))); }).length, innerHeight])`));
  sonuc("B: klavye açıkken şehir sonuçları görünüyor", sehirler >= 2, `${sehirler} sonuç, pencere ${boy}`);
  await klavyeKapat();
  await bas(`document.querySelector(".sonuclar button")`, "London");
  sonuc("B: şehir seçildi", /Europe\/London/.test(String(await bekle(`document.querySelector(".secili")?.innerText`, 6))));
  await basYazi("/^See my chart$/", "See my chart");
  const uclu = String(await bekle(`document.querySelector(".uclu")?.innerText.replace(/\\s+/g, " ")`, 10));
  sonuc("B: harita hesaplandı (21 Ağustos 1994, Londra)", /Leo/.test(uclu) && /Virgo/.test(uclu), uclu);
  await uyu(900);
  kare("harita-acilis");
  await basYazi("/^Enter Mantia/", "Enter Mantia");
  sonuc("B: ana ekran açıldı", !!(await bekle(`document.querySelectorAll(".masa li button").length >= 6 ? 1 : 0`)));
  sonuc("B: ana ekranda telefonun ekranı kendi süresinde kapanabilir", !(await s.ekranTutuluyor()));
  await uyu(1500);
  kare("oku");
  for (const ad of ["Today", "Chart", "Journal", "You", "Read"]) {
    await bas(`[...document.querySelectorAll(".alt-menu .sekme")].find((e) => e.innerText.trim() === "${ad}")`, ad);
    await uyu(1600);
    if (ad !== "Read") kare(`sekme-${ad.toLowerCase()}`);
    const etkin = await s.deger(`document.querySelector(".alt-menu .etkin")?.innerText.trim()`);
    sonuc(`B: ${ad} sekmesi açıldı`, etkin === ad, etkin === ad ? "" : String(etkin));
  }

  // ---------- gerçek sunucuyla kısa canlı tarot (Mantia kartları çeker, yalnız ses) ----------
  const TUR = (ad) => `[...document.querySelectorAll(".masa li button")].find((e) => e.querySelector(".ad b")?.innerText.trim().startsWith("${ad}"))`;
  await bas(TUR("Tarot"), "Tarot");
  await basYazi("/^Draw for me$/", "Draw for me");
  await uyu(500);
  kare("tarot-hazirlik");
  await basYazi("/^Start (live reading|conversation)$/", "Start live reading");
  await izinVer("mikrofon", 2);
  await bekle(`document.querySelector(".canli .ana-dugme:not([disabled])") ? 1 : 0`);
  await uyu(1500);
  kare("canli-hazirlik");
  await bas(`document.querySelector(".canli .ana-dugme")`, "Call Selene");
  sonuc("B: canlı rehber bağlandı", !!(await bekle(ws(`k.tip === "mantia.hazir"`), 40)), await s.deger(`(document.querySelector(".canli")?.innerText || document.body.innerText).replace(/\\s+/g, " ").slice(0, 160)`));
  sonuc("B: rehberin sesi geldi ve hoparlöre verildi", !!(await bekle(`(window.__ws || []).filter((k) => k.tip === "response.output_audio.delta").length > 8 && window.__calinan > 4`, 30)), `${await s.deger("window.__calinan")} parça`);
  await uyu(2500);
  kare("canli-tarot");
  sonuc("B: okuma sürerken ekran açık tutuluyor", await s.ekranTutuluyor());
  await saatOkunuyor("B, canlı okuma");
  const kart = await bekle(`(() => { const i = [...document.querySelectorAll(".canli .kart:not(.kapali) img")].find((i) => i.complete && i.naturalWidth > 300); return i ? i.naturalWidth + "x" + i.naturalHeight : 0; })()`, 90); // ilk bakış kartlar kapalıyken anlatılır (45 sn sürebiliyor)
  await uyu(1500);
  kare("canli-kart");
  sonuc("B: rehber kartı çevirdi, resmi çizildi", !!kart, String(kart || ""));
  not(`canlı ekran: ${await s.deger(`(document.querySelector(".canli")?.innerText || "").replace(/\\s+/g, " ").slice(0, 300)`)}`);

  // İnternet kesilir (uçak kipi): okuma bitmez, ağ gelince rehber kendiliğinden bağlanıp sözünü sürdürür.
  const sayi = (tip, bas = 0) => `(window.__ws || []).slice(${bas}).filter((k) => k.tip === "${tip}").length`;
  const hazirOnce = await s.deger(sayi("mantia.hazir"));
  const kesik = Date.now();
  ucak(true);
  await uyu(8000);
  kare("canli-internetsiz");
  ucak(false);
  const donus = await bekle(`${sayi("mantia.hazir")} > ${hazirOnce}`, 60);
  sonuc("B: internet 8 saniye kesilince okuma bitmedi, rehber yeniden bağlandı", !!donus, `${Math.round((Date.now() - kesik) / 1000)} sn`);
  if (donus) {
    const yer2 = await s.deger(`window.__ws.map((k) => k.tip).lastIndexOf("mantia.hazir")`);
    sonuc("B: internet gelince rehberin sesi geldi", !!(await bekle(`${sayi("response.output_audio.delta", yer2)} > 8`, 40)));
    kare("canli-ag");
  }
  await basYazi("/^End reading$/", "End reading");
  sonuc("B: okuma kapandı, son ekranı geldi", !!(await bekle(`${ws(`k.y === "kapandi"`)} && !document.querySelector(".canli") ? 1 : 0`, 12)));
  await uyu(1200);
  kare("son");
  sonuc("B: okuma bitince ekran bırakıldı", !(await s.ekranTutuluyor()));
  not(`iletiler: ${JSON.stringify(await s.deger(`(window.__ws || []).reduce((o, k) => { const a = k.y + ":" + (k.tip ?? k.kod ?? ""); o[a] = (o[a] || 0) + 1; return o; }, {})`))}`);
  geriTusu();
  sonuc("B: geri tuşu ana ekrana döndü", !!(await bekle(`document.querySelector(".masa") ? 1 : 0`, 8)));
  await bas(`[...document.querySelectorAll(".alt-menu .sekme")].find((e) => e.innerText.trim() === "Journal")`, "Journal");
  await uyu(1500);
  kare("defter");
  sonuc("B: okuma deftere yazıldı", /Tarot/.test(String(await s.deger(`document.querySelector(".ekran").innerText`))));
  await bas(`[...document.querySelectorAll(".alt-menu .sekme")].find((e) => e.innerText.trim() === "Read")`, "Read");

  // ---------- kameralı okumanın hazırlığı (rehber çağrılmaz, görüntü gönderilmez) ----------
  await bas(TUR("Coffee"), "Coffee");
  await basYazi("/^Start live reading$/", "Start live reading");
  await izinVer("kamera");
  sonuc("B: kamera görüntüsü açık", !!(await bekle(`document.querySelector(".canli video")?.videoWidth > 0`, 20)));
  await uyu(1500);
  kare("kahve-kamera");
  geriTusu();
  await uyu(1500);
  sonuc("B: geri tuşu kameradan çıktı", !!(await bekle(`document.querySelector(".canli") ? 0 : 1`, 8)));

  // ---------- paylaşım, bildirim ----------
  const RESIM = `(() => { const c = document.createElement("canvas"); c.width = 300; c.height = 300; const g = c.getContext("2d"); g.fillStyle = "#101421"; g.fillRect(0, 0, 300, 300); return c.toDataURL("image/jpeg").split(",")[1]; })()`;
  const yaz = await cagri("Filesystem.writeFile", `${P}.Filesystem.writeFile({ path: "mantia-deneme.jpg", data: ${RESIM}, directory: "CACHE" })`);
  await s.deger(`(async () => { window.__paylas = ""; const { uri } = await ${P}.Filesystem.writeFile({ path: "mantia-deneme.jpg", data: ${RESIM}, directory: "CACHE" }); void ${P}.Share.share({ text: "Mantia", files: [uri], dialogTitle: "Share" }).then((r) => (window.__paylas = "tamam " + JSON.stringify(r ?? null)), (e) => (window.__paylas = "hata " + (e?.message ?? e))); })()`).catch((e) => not(`paylaşım: ${e.message.slice(0, 200)}`));
  const paylas = await onde(/chooser|resolver|intentresolver/i, 12);
  await uyu(1500);
  kare("paylas");
  await uygulamayaDon();
  const paylasYanit = await bekle("window.__paylas", 8);
  sonuc("B: görsel paylaşım menüsü açıldı ve vazgeçilebildi", yaz.startsWith("tamam {") && !!paylas && /cancel/i.test(String(paylasYanit)), `${paylas} ${paylasYanit}`);
  sonuc("B: yüklü olmayan uygulamaya paylaşım düzgün reddedildi", /^hata .*yok/.test(await cagri("HedefliPaylasim.paylas", `${P}.HedefliPaylasim.paylas({ paket: "com.whatsapp", metin: "Mantia" })`)));
  await s.deger(`(() => { window.__bildirim = ""; void ${P}.LocalNotifications.requestPermissions().then((r) => (window.__bildirim = JSON.stringify(r)), (e) => (window.__bildirim = "hata " + (e?.message ?? e))); })()`);
  if (API >= 33) await izinVer("bildirim");
  not(`bildirim izni: ${await bekle("window.__bildirim", 8)}`);
  await cagri("LocalNotifications.schedule", `${P}.LocalNotifications.schedule({ notifications: [{ id: 4999, title: "Mantia deneme", body: "Süre doldu", schedule: { at: new Date(Date.now() + 5000), allowWhileIdle: true }, isExactNotification: false }] })`);
  let bildirim = "";
  for (let i = 0; i < 30 && !bildirim; i++) {
    await uyu(1000);
    bildirim = dene(() => kabuk("dumpsys", "notification", "--noredact")).match(/android\.title=String \(Mantia deneme\)/)?.[0] ?? "";
  }
  dene(() => kabuk("cmd", "statusbar", "expand-notifications"));
  await uyu(1500);
  kare("bildirim");
  dene(() => kabuk("cmd", "statusbar", "collapse"));
  sonuc("B: bildirim telefona düştü", !!bildirim);
  await uyu(800);

  // ---------- satın alma eklentisi (sahte anahtar): hata döner, uygulama kapanmaz ----------
  const rc = [await cagri("Purchases.configure", `${P}.Purchases.configure({ apiKey: "goog_DenemeAnahtariGecersiz", appUserID: "deneme-ci" })`), await cagri("Purchases.getOfferings", `${P}.Purchases.getOfferings()`), await cagri("Purchases.getCustomerInfo", `${P}.Purchases.getCustomerInfo()`)];
  sonuc("B: satın alma eklentisi kuruluyor, geçersiz anahtarda hata dönüyor", rc[0].startsWith("tamam") && rc[1].startsWith("hata") && !rc.some((r) => /zaman aşımı|köprü/.test(r)));

  // ---------- geri tuşu, arka plan ----------
  const pid = surec();
  if (!(await s.deger(`!!document.querySelector(".masa")`))) geriTusu();
  await bekle(`document.querySelector(".masa") ? 1 : 0`, 6);
  geriTusu();
  await uyu(1500);
  sonuc("B: geri tuşu ana ekranda uygulamayı küçülttü, kapatmadı", !ondeki().startsWith(PAKET) && surec() === pid);
  ac();
  await uyu(1500);
  sonuc("B: geri dönünce kaldığı yerde", surec() === pid && !!(await bekle(`document.querySelector(".masa") ? 1 : 0`, 8)));
  kare("donus");
  await saatOkunuyor("B, geri dönüş");
  sonuc("B: sayfada hata yok", !s.hatalar.length, s.hatalar.slice(0, 4).join(" || "));
} catch (e) {
  sonuc("B: deneme sonuna kadar sürdü", false, String(e?.stack || e).slice(0, 600));
  kare("hata-ani");
}
cokmeDenetle("B");

bitir();
