// Mağaza paketinin Android'de açılış denemesi (GitHub Actions öykünücüsü: .github/workflows/enstruman-android-acilis.yml).
// Play'e giden yapı küçültülür (R8); hata ayıklama APK'sı küçültülmediği için yalnız burada denenir. İki aşama:
//   A) magaza.apk: Play'e giden paketin kendisi. İnternetsiz ilk açılış, karşılama, ilk ders, ikinci açılış, telefonun
//      gece modu, durum çubuğundaki saatin okunması, ekranın yalnız derste açık tutulması, rastgele dokunuşlar.
//   B) denetim.apk: aynı kod, yalnız WebView denetimi açık. Eklentiler, mikrofon ve kamera izni, örnek çalma, dinleme,
//      gerçek sunucuyla kısa canlı ders (arada arka plana gidip dönme), geri tuşu, uygulamanın koyu görünümü.
// Günlük açılış sayacı kirlenmesin: A internetsizdir, B'de /api/sayac engellenir.
// Kullanım: node android-acilis.mjs magaza.apk denetim.apk çıktı-klasörü. WEBVIEW: varsa içindeki güncel WebView kurulur
// (eski Android görüntüleri; webview-al.sh). UYARI=1: WebView'u hiç güncellenmemiş, uygulamayı açamayan telefon; yalnız
// ekranda ne yapılacağının yazdığına bakılır. KISA=1: A'dan sonra biter.
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";

const [, , MAGAZA, DENETIM, CIKTI = "cikti"] = process.argv;
const PAKET = "com.vardan.enstruman";
const SURUM_KODU = process.env.SURUM_KODU || "1"; // denenen paketin sürüm kodu (iş akışı dosya adından verir)
const CANLI = process.env.CANLI !== "0"; // canlı ders gerçek modelle konuşur (kısa ama ücretli): bazı sürümlerde atlanır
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

/** Durum çubuğundaki saat zemininden ayrılıyor mu (WCAG karşıtlığı): ham ekran görüntüsünün sol üst köşesi okunur. */
function saatOkunuyor(ad) {
  const ham = dene(() => execFileSync("adb", ["exec-out", "screencap"], { maxBuffer: 64e6, timeout: 60e3 }), null);
  const [g, y] = ham?.length > 16 ? [ham.readUInt32LE(0), ham.readUInt32LE(4)] : [0, 0];
  const bas = (ham?.length ?? 0) - g * y * 4; // Android sürümüne göre 12 ya da 16 baytlık başlık
  if (!g || bas < 12 || bas > 64) return sonuc(`${ad}: durum çubuğundaki saat okunuyor`, false, "ekran okunamadı");
  const kanal = (v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
  let [enAz, enCok] = [1, 0];
  for (let j = Math.round(y * 0.017); j < y * 0.041; j++)
    for (let i = 0; i < g * 0.17; i++) {
      const n = bas + (j * g + i) * 4;
      const p = 0.2126 * kanal(ham[n]) + 0.7152 * kanal(ham[n + 1]) + 0.0722 * kanal(ham[n + 2]);
      enAz = Math.min(enAz, p);
      enCok = Math.max(enCok, p);
    }
  const k = (enCok + 0.05) / (enAz + 0.05);
  sonuc(`${ad}: durum çubuğundaki saat okunuyor`, k >= 3, `karşıtlık ${k.toFixed(1)}`);
}

// ---------- ekrandaki öğeler (erişilebilirlik ağacı): sistemin izin pencereleri ve WebView içi ----------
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
/** Yavaş öykünücüde sistemin ana ekranı takılıp uyarısını uygulamanın üstüne açabiliyor: "Bekle" denir ve yazılır. */
function uyariKapat(a) {
  const takilan = a.find((k) => /^(?!Music Teacher|Müzik Hocam).+ isn't responding$/.test(k.yazi));
  if (!takilan) return;
  not(`sistem uyarısı kapatıldı: ${takilan.yazi}`);
  const bekle = a.find((k) => k.yazi === "Wait");
  if (bekle) dokunDugum(bekle);
}
async function agacta(re, sn = 25) {
  const son = Date.now() + sn * 1000;
  let agacSon = [];
  do {
    agacSon = agac();
    const d = agacSon.find((k) => gorunen(k) && (re.test(k.yazi) || re.test(k.kimlik)));
    if (d) return d;
    uyariKapat(agacSon);
    await uyu(600);
  } while (Date.now() < son);
  not(`ekranda bulunamadı: ${re}; görünenler: ${agacSon.filter((k) => k.yazi).slice(0, 14).map((k) => k.yazi.slice(0, 40)).join(" | ") || "hiç yazı yok"}`);
  return null;
}
const dokun = (x, y) => kabuk("input", "tap", String(Math.round(x)), String(Math.round(y)));
const dokunDugum = (d) => dokun((d.x1 + d.x2) / 2, (d.y1 + d.y2) / 2);

// ---------- çökme ve küçültme hataları ----------
/** Günlük ve sonuç dosyaları yazılır, uygulama kaldırılır. */
function bitir() {
  // Öykünücüde Android'in kendisi çökerse (system_server) uygulama da kapanır: denetimler uygulamanın kusurunu göstermez.
  if (SISTEM !== sistemSureci()) {
    const neden = dene(() => kabuk("dumpsys dropbox --print 2>/dev/null | grep -A40 -m1 -E 'system_server_(crash|watchdog|native_crash)'"));
    writeFileSync(`${CIKTI}/sistem.txt`, neden);
    not(`ANDROID DENEME SIRASINDA YENİDEN BAŞLADI: ${neden.split("\n").filter((l) => /Exception|Subject|Error|Watchdog|signal/.test(l)).slice(0, 3).map((l) => l.trim().slice(0, 200)).join(" | ") || "neden yazmıyor"}`);
  }
  writeFileSync(`${CIKTI}/logcat.txt`, dene(() => adb("logcat", "-d", "-v", "time", "*:W")).split("\n").slice(-900).join("\n"));
  satirlar.push("", kalan ? `${kalan} denetim kaldı` : "bütün denetimler geçti");
  console.log(satirlar.at(-1));
  writeFileSync(`${CIKTI}/sonuc.txt`, satirlar.join("\n") + "\n");
  dene(() => adb("uninstall", PAKET));
  process.exit(kalan ? 1 : 0);
}

const surec = () => dene(() => kabuk("pidof", PAKET).trim().split(/\s+/)[0]);
/** Öndeki pencere ekranı açık tutuyor mu (WindowManager'ın ekran kilidi)? İstenen durum için en çok 5 saniye beklenir. Yalnız
 *  mağaza paketinde bakılır: WebView denetimine bağlanılınca Chromium ekranı kendisi açık tutar (RenderFrameDevToolsAgentHost). */
async function ekranDenetle(ad, istenen) {
  for (let i = 0; i < 10; i++) {
    const g = dene(() => kabuk("dumpsys", "power"));
    if (/Wake Locks/.test(g) && /SCREEN_BRIGHT_WAKE_LOCK\s+'WindowManager/.test(g) === istenen) return sonuc(ad, true);
    await uyu(500);
  }
  sonuc(ad, false, dene(() => kabuk("dumpsys window | grep -iE 'holdscreen|mCurrentFocus'")).trim().replace(/\s+/g, " ").slice(0, 300));
}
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
/** Uygulama yanıt vermeyi kesmişse (ANR) nedeni saklanır: o sıradaki işlemci yükü ve ana iş parçacığının yığını. */
function anrYaz() {
  if (existsSync(`${CIKTI}/anr.txt`)) return;
  const yuk = dene(() => adb("logcat", "-d", "-v", "time", "ActivityManager:E", "WindowManager:I", "Choreographer:I", "OpenGLRenderer:I", "cr_WebViewChromium:V", "WebViewFactory:V", "*:S"));
  dene(() => { adb("root"); adb("wait-for-device"); });
  const yigin = dene(() => kabuk("cat $(ls -t /data/anr/* | head -1)"), "yığın okunamadı");
  writeFileSync(`${CIKTI}/anr.txt`, `${yuk.slice(-60_000)}\n\n==== yığın ====\n${yigin.slice(0, 200_000)}`);
  not(`yük: ${(yuk.match(/Load: [^\n]*/)?.[0] ?? "yazmıyor").trim()}`);
  not(`neden: ${(yigin.match(/^Subject: [^\n]*/m)?.[0] ?? "yazmıyor").slice(0, 300)}`);
  const ana = yigin.match(/^"main" [\s\S]*?\n\n/m)?.[0] ?? "";
  not(`ana iş parçacığı: ${ana.split("\n").filter((l) => /^\s+(at|native:)/.test(l)).slice(0, 14).map((l) => l.trim().slice(0, 110)).join(" < ") || "yok"}`);
}
function cokmeDenetle(ad) {
  const c = cokmeler();
  if (c.anr) anrYaz();
  sonuc(`${ad}: çökme yok`, !c.cokme && !c.anr, (c.cokme || c.anr).slice(0, 1500));
  sonuc(`${ad}: eksik sınıf ya da yöntem yok`, !c.eksik, c.eksik);
}
function ucak(acik) {
  if (API >= 30) return kabuk("cmd", "connectivity", "airplane-mode", acik ? "enable" : "disable");
  for (const ag of ["wifi", "data"]) kabuk("svc", ag, acik ? "disable" : "enable");
}
const ac = () => dene(() => kabuk("am", "start", "-W", "-n", `${PAKET}/.MainActivity`), "açılamadı");

const API = +kabuk("getprop", "ro.build.version.sdk").trim();
const sistemSureci = () => dene(() => kabuk("pidof", "system_server").trim());
const SISTEM = sistemSureci();
const webview = () => dene(() => kabuk("dumpsys", "webviewupdate").match(/Current WebView package[^\n]*/)?.[0]);
if (process.env.WEBVIEW) {
  const once = webview();
  for (const a of readdirSync(process.env.WEBVIEW).sort()) console.log(`${a}: ${dene(() => adb("install", "-r", "-d", `${process.env.WEBVIEW}/${a}`).trim(), "KURULAMADI")}`);
  console.log(dene(() => kabuk("cmd", "webviewupdate", "set-webview-implementation", "com.google.android.webview").trim()));
  // Sistem yeni WebView'a biraz sonra geçer ve o sırada onu kullanan uygulamaları kapatır: geçiş beklenir.
  for (let i = 0; i < 40 && webview() === once; i++) await uyu(500);
}
// Yavaş öykünücüde takılan sistem ana ekranının uyarısı uygulamanın üstüne açılmasın (ayar, görünüm değişince geçerli olur).
dene(() => { kabuk("settings", "put", "global", "hide_error_dialogs", "1"); kabuk("cmd", "uimode", "night", "yes"); kabuk("cmd", "uimode", "night", "no"); });

// ==================== A) Play'e giden paketin kendisi ====================
console.log(`Android ${kabuk("getprop", "ro.build.version.release").trim()} (API ${API}), WebView ${webview()}`);
dene(() => adb("uninstall", PAKET));

if (process.env.UYARI === "1") {
  adb("install", MAGAZA);
  adb("logcat", "-c");
  ac();
  const yazi = await agacta(/Update Android System WebView/, 45);
  const dugme = await agacta(/^Update in Google Play$/, 5);
  const [en, boy] = kabuk("wm", "size").match(/(\d+)x(\d+)/).slice(1).map(Number);
  const ekranda = (d) => !!d && d.x1 >= 0 && d.y1 >= 0 && d.x2 <= en && d.y2 <= boy && d.y2 - d.y1 > 40;
  sonuc("eski WebView: güncelleme yazısı ve düğmesi ekranda", ekranda(yazi) && ekranda(dugme), [yazi, dugme].map((d) => (d ? `${d.x1},${d.y1}-${d.x2},${d.y2}` : "yok")).join(" | ") + ` (ekran ${en}x${boy})`);
  kare("guncelle");
  if (dugme) {
    dokunDugum(dugme);
    await uyu(4000);
    const ustte = dene(() => kabuk("dumpsys", "activity", "activities").match(/(?:topResumedActivity|mResumedActivity|ResumedActivity)[^\n]*/)?.[0]) ?? "";
    sonuc("eski WebView: düğme uygulamanın dışına, mağazaya götürüyor", !!ustte && !ustte.includes(PAKET), ustte.trim().slice(0, 140));
    kare("guncelle-dugme");
  }
  cokmeDenetle("eski WebView");
  bitir();
}

ucak(true);
adb("install", MAGAZA);
const bilgi = kabuk("dumpsys", "package", PAKET);
sonuc(`A: paket 1.0.0 (${SURUM_KODU}), hata ayıklama kapalı`, new RegExp(`versionCode=${SURUM_KODU}\\b`).test(bilgi) && /versionName=1\.0\.0/.test(bilgi) && !/pkgFlags=\[[^\]]*DEBUGGABLE/.test(bilgi), bilgi.match(/versionCode=[^\n]*/)?.[0]);
adb("logcat", "-c");
const acilis = ac();
sonuc("A: internetsiz ilk açılış", /Status: ok/.test(acilis), `ilk ekran ${acilis.match(/TotalTime: (\d+)/)?.[1] ?? "?"} ms`);
const basla = await agacta(/^Start$/, 45);
sonuc("A: karşılama ekranı çizildi", !!basla);
kare("magaza-karsilama");
if (basla) {
  await ekranDenetle("A: karşılamada ekranın kapanması telefona bırakıldı", false);
  // Android 17'de soğuk açılışın ilk anındaki dokunuş iki denemede de kayboldu; insan gibi 3 saniye sonra dokunulur.
  // Yine kaybolursa ikinci kez dokunulur ve yazılır.
  await uyu(3000);
  dokunDugum(basla);
  let gitar = await agacta(/^Guitar\b/, 10);
  if (!gitar) {
    not("ilk dokunuş işlenmedi, ikinci kez dokunuldu");
    dokunDugum((await agacta(/^Start$/, 5)) ?? basla);
    gitar = await agacta(/^Guitar\b/);
  }
  sonuc("A: enstrüman seçimi açıldı", !!gitar);
  kare("magaza-secim");
  if (gitar) {
    dokunDugum(gitar);
    // 1.0.0 (4)'ten beri ilk ders canlı hocanın onayıyla açılır; burada onay verilmeden hocasız sürdürülür.
    const vazgec = await agacta(/^Cancel$/);
    sonuc("A: çalgı seçilince canlı hoca onayı açıldı", !!vazgec);
    await uyu(800);
    kare("magaza-onay");
    if (vazgec) {
      dokunDugum(vazgec);
      sonuc("A: ilk ders açıldı", !!(await agacta(/Sitting and holding/)));
      await uyu(800);
      kare("magaza-ders");
      await ekranDenetle("A: derste ekran açık tutuluyor", true);
      kabuk("input", "keyevent", "4");
      sonuc("A: geri tuşu dersten çalışma ekranına döndü", !!(await agacta(/^(Start lesson|Continue)$/)));
      kare("magaza-calis");
      await ekranDenetle("A: dersten çıkınca ekranın kapanması telefona bırakıldı", false);
    }
    // Soğuk açılışta sayfa açılış ekranından önce hazır olabilir; o ekran kapanırken sistem saatin rengini değiştirir.
    dene(() => kabuk("am", "force-stop", PAKET));
    await uyu(800);
    ac();
    sonuc("A: ikinci açılış çalışma ekranına geldi", !!(await agacta(/^(Start lesson|Continue)$/, 40)));
    await uyu(3000);
    kare("magaza-ikinci-acilis");
    saatOkunuyor("A, ikinci açılış");
    for (const [ad, mod] of [["telefonun gece modu", "yes"], ["gündüz modu", "no"]]) {
      if (!/Night mode/.test(dene(() => kabuk("cmd", "uimode", "night", mod)))) continue;
      await uyu(3500);
      if (mod === "yes") kare("magaza-gece-modu");
      saatOkunuyor(`A, ${ad}`);
    }
  }
}
cokmeDenetle("A, açılış");
dene(() => kabuk("monkey", "-p", PAKET, "--pct-syskeys", "0", "--pct-majornav", "0", "--throttle", "110", "-s", "7", "-v", "450"));
await uyu(1500);
cokmeDenetle("A, 450 rastgele dokunuş");
dene(() => kabuk("am", "force-stop", PAKET));
if (process.env.KISA === "1") bitir();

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

// Sayfa yüklenmeden: canlı dersin iletileri, hoparlöre giden sesler, açılan mikrofon ve kamera izleri tutulur.
const KANCA = `(() => {
  const w = window; w.__ws = []; w.__calinan = 0; w.__iz = [];
  const m = navigator.mediaDevices, g = m?.getUserMedia.bind(m);
  if (g) m.getUserMedia = async (k) => { const a = await g(k); w.__iz.push(...a.getTracks()); return a; };
  const A = w.WebSocket;
  w.WebSocket = class extends A {
    constructor(u, p) {
      super(u, p); w.__ws.push({ y: "ac", t: performance.now() });
      this.addEventListener("message", (e) => { try { const x = JSON.parse(e.data); w.__ws.push({ y: "al", t: performance.now(), tip: x.type, ad: x.ad, kod: x.kod }); } catch {} });
      this.addEventListener("close", (e) => w.__ws.push({ y: "kapandi", t: performance.now(), kod: e.code }));
    }
    send(d) { try { const x = JSON.parse(d); w.__ws.push({ y: "gon", t: performance.now(), tip: x.type }); } catch {} return super.send(d); }
  };
  const b = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (...a) { w.__calinan++; return b.apply(this, a); };
})()`;

try {
  const s = await baglan();
  await s.gonder("Runtime.enable");
  await s.gonder("Page.enable");
  await s.gonder("Network.enable");
  await s.gonder("Network.setBlockedURLs", { urls: ["*/api/sayac*"] }).catch(() => s.gonder("Network.setBlockedURLs", { urlPatterns: [{ urlPattern: "*://*:*/api/sayac*", block: true }] }));
  await s.gonder("Page.addScriptToEvaluateOnNewDocument", { source: KANCA });
  ucak(false);
  let sunucu = null;
  for (let i = 0; i < 40 && !sunucu; i++) {
    sunucu = await s.deger(`(() => { const k = new AbortController(); setTimeout(() => k.abort(), 4000); return fetch("https://enstruman.vardan.systems/api/saglik", { mode: "no-cors", signal: k.signal }).then(() => 1).catch(() => null); })()`).catch(() => null);
    if (!sunucu) await uyu(1000);
  }
  sonuc("B: sunucuya ulaşıldı", !!sunucu);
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
  // WebView'in ekrandaki yeri: dokunuşlar gerçek parmak gibi sistemden gider. Üstünde sistem uyarısı varsa önce o kapatılır.
  let yer = null;
  const yerBul = async () => {
    for (let i = 0; i < 6; i++) {
      const a = agac();
      const d = a.find((k) => k.sinif === "android.webkit.WebView" && gorunen(k));
      if (d) return d;
      uyariKapat(a);
      await uyu(700);
    }
    not("sayfanın ekrandaki yeri bulunamadı");
    return { x1: 0, y1: 0 };
  };
  const DUGME = (re) => `[...document.querySelectorAll("button,a,[role=button]")].find((e) => ${re}.test((e.getAttribute("aria-label") || e.innerText).replace(/\\s+/g, " ").trim()) && e.getBoundingClientRect().width)`;
  const bas = async (ifade, ad) => {
    const olc = `(() => { const e = ${ifade}; if (!e) return null; e.scrollIntoView({ block: "center", behavior: "instant" }); const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, o: devicePixelRatio }; })()`;
    let k = await bekle(olc, 15);
    if (!k) { sonuc(`B: "${ad}" düğmesi bulundu`, false); return false; }
    yer ??= await yerBul();
    // Ekran geçişi ya da sonradan gelen veri düğmeyi kaydırırken dokunulmasın: yeri iki ölçümde aynı olmalı.
    for (let i = 0; i < 20; i++) {
      await uyu(250);
      const y = await s.deger(olc).catch(() => null);
      const durdu = y && Math.abs(y.x - k.x) + Math.abs(y.y - k.y) < 1;
      k = y ?? k;
      if (durdu) break;
    }
    dokun(yer.x1 + k.x * k.o, yer.y1 + k.y * k.o);
    return true;
  };
  // Sistemin izin penceresi: "Uygulamayı kullanırken" ile verilir.
  const izinVer = async (ad) => {
    const d = await agacta(/permission_allow_foreground_only_button|permission_allow_button/, 12);
    sonuc(`B: ${ad} izni sistem penceresiyle soruldu`, !!d);
    if (d) { kare(`izin-${ad}`); dokunDugum(d); }
  };
  const ws = (kosul) => `(window.__ws || []).some((k) => ${kosul})`;

  // ---------- eklentiler: yayın yapısında adları ve yöntemleri duruyor mu ----------
  const eklentiler = await bekle(`(() => { const h = window.Capacitor?.PluginHeaders; return h ? Object.fromEntries(h.map((p) => [p.name, p.methods.map((m) => m.name)])) : null; })()`);
  const GEREK = { App: ["addListener", "getInfo", "minimizeApp"], Haptics: ["impact", "notification"], SplashScreen: ["hide"], StatusBar: ["setStyle", "setBackgroundColor"], CubukZemini: ["boya"], Ekran: ["acikTut"], YasSinyali: ["kontrol"], Purchases: ["configure", "getOfferings", "purchasePackage", "restorePurchases", "getCustomerInfo"] };
  const eksik = Object.entries(GEREK).flatMap(([p, y]) => y.filter((m) => !eklentiler?.[p]?.includes(m)).map((m) => `${p}.${m}`));
  sonuc("B: bütün eklentiler ve yöntemleri yerinde", !!eklentiler && !eksik.length, eksik.join(", ") || Object.keys(eklentiler ?? {}).join(", "));
  const cagri = (ad, ifade) => s.deger(`Promise.race([${ifade}, new Promise((_, h) => setTimeout(() => h(new Error("zaman aşımı")), 25000))]).then((r) => "tamam " + JSON.stringify(r ?? null).slice(0, 220), (e) => "hata " + (e?.code ?? "") + " " + String(e?.message ?? e).slice(0, 220))`).catch((e) => `köprü hatası ${e.message.slice(0, 200)}`).then((r) => (not(`${ad}: ${r}`), r));
  const P = "window.Capacitor.Plugins";
  sonuc("B: App.getInfo", new RegExp(`"build":"${SURUM_KODU}"`).test(await cagri("App.getInfo", `${P}.App.getInfo()`)));
  sonuc("B: titreşim ve durum çubuğu", [await cagri("Haptics.impact", `${P}.Haptics.impact({ style: "LIGHT" })`), await cagri("StatusBar.setBackgroundColor", `${P}.StatusBar.setBackgroundColor({ color: "#FFFEF9" })`)].every((r) => r.startsWith("tamam")));
  sonuc("B: yaş sinyali yanıt veriyor", (await cagri("YasSinyali.kontrol", `${P}.YasSinyali.kontrol()`)).startsWith("tamam {"));

  // ---------- karşılama, ilk ders, mikrofon ----------
  sonuc("B: karşılama ekranı", !!(await bekle(DUGME("/^Start$/") + " ? 1 : 0")));
  await bas(DUGME("/^Start$/"), "Start");
  if (!(await bekle(DUGME("/^Guitar/") + " ? 1 : 0", 10))) {
    not(`ilk dokunuş işlenmedi (sayfanın yeri ${yer?.x1},${yer?.y1}), ikinci kez dokunuldu`);
    kare("ilk-dokunus");
    yer = null;
    await bas(DUGME("/^Start$/"), "Start");
  }
  await bas(DUGME("/^Guitar/"), "Guitar");
  await bas(DUGME("/^Cancel$/"), "Cancel (canlı hoca onayı; ders hocasız sürer)");
  sonuc("B: ders açıldı, oturuş resmi çizildi", !!(await bekle(`document.querySelector("svg.durus")?.getBoundingClientRect().height > 100`)));
  await bas(`document.querySelectorAll(".adim-nokta")[3]`, "4. alıştırma");
  await bekle(`document.querySelectorAll(".yol-adim").length === 3`);
  await bas(`document.querySelectorAll(".yol-adim")[0]`, "Listen");
  sonuc("B: örnek hoparlörden çaldı", !!(await bekle(`window.__calinan >= 4`, 12)), `${await s.deger("window.__calinan")} ses`);
  kare("ders-ornek");
  await bekle(`/Listen/.test(document.querySelectorAll(".yol-adim")[0]?.innerText || "")`, 20);
  await bas(`document.querySelectorAll(".yol-adim")[2]`, "Your turn");
  await izinVer("mikrofon");
  sonuc("B: sayım ve dinleme başladı", !!(await bekle(`document.querySelector(".sayim, .cubuk") ? 1 : 0`, 15)));
  await uyu(1500);
  kare("ders-dinleme");
  sonuc("B: çalış sonuçlandı, izin uyarısı yok", !!(await bekle(`document.querySelector(".eylem .iki") && !document.querySelector("[role=alert]") ? 1 : 0`, 40)), await s.deger(`(document.querySelector("[role=alert]")?.innerText || "").slice(0, 120)`));
  kare("ders-sonuc");

  // ---------- gerçek sunucuyla kısa canlı ders ----------
  if (CANLI) {
    await bas(`document.querySelector(".hocaya-sor")`, "Ask your live teacher");
    await bekle(DUGME("/^I'm 18 or older/") + " ? 1 : 0", 15);
    kare("canli-onay");
    await bas(DUGME("/^I'm 18 or older/"), "18+ onayı");
    sonuc("B: canlı hoca bağlandı", !!(await bekle(ws(`k.tip === "hoca.hazir"`), 30)), await s.deger(`(document.querySelector(".sahne")?.innerText || document.querySelector(".bilgi-kart")?.innerText || "").replace(/\\s+/g, " ").slice(0, 160)`));
    sonuc("B: hocanın sesi geldi", !!(await bekle(`(window.__ws || []).filter((k) => k.tip === "response.output_audio.delta").length > 8`, 25)));
    await uyu(3000);
    kare("canli-ders");
    await bas(DUGME("/^Turn on camera$/"), "Turn on camera");
    await izinVer("kamera");
    await uyu(3000);
    kare("canli-kamera");
    sonuc("B: kamera görüntüsü açık", !!(await s.deger(`document.querySelector(".sahne video")?.videoWidth > 0`)));
    // Sunucu 0.3.7'den beri uygulamanın yoklamasına yanıt verir: ölen bağlantı böyle 20 saniyede anlaşılır.
    sonuc("B: sunucu bağlantı yoklamasına yanıt veriyor", !!(await bekle(ws(`k.y === "al" && k.tip === "hoca.nabiz"`), 30)));
    not(`canlı ekran: ${await s.deger(`(document.querySelector(".sahne")?.innerText || "").replace(/\\s+/g, " ").slice(0, 260)`)}`);
    await uyu(6000);
    kare("canli-ders-2");
    // Ders sürerken ana ekrana çıkıp dönmek: hoca kaldığı yerden bağlanmalı, ses ve kamera karesi yeniden gitmeli.
    const adet = (kosul, bas = 0) => `(window.__ws || []).slice(${bas}).filter((k) => ${kosul}).length`;
    const hazirOnce = await s.deger(adet(`k.tip === "hoca.hazir"`));
    kabuk("input", "keyevent", "3");
    await uyu(7000);
    ac();
    sonuc("B: derste arka plana gidip dönünce hoca yeniden bağlandı", !!(await bekle(`${adet(`k.tip === "hoca.hazir"`)} > ${hazirOnce}`, 40)));
    const n = await s.deger(`window.__ws.map((k) => k.tip).lastIndexOf("hoca.hazir")`);
    const calan = await s.deger("window.__calinan");
    const giden = (tip) => adet(`k.y === "gon" && k.tip === "${tip}"`, n);
    sonuc("B: dönünce ses ve kare hocaya gidiyor", !!(await bekle(`${giden("ses")} >= 5 && ${giden("kare")} > 0`, 45)), `${await s.deger(giden("ses"))} ses, ${await s.deger(giden("kare"))} kare`);
    // Kısa aradan sonra ilk sözü hoca söyler: öğrenci sessiz ekrana bakıp kalmasın.
    const gelen = adet(`k.tip === "response.output_audio.delta"`, n);
    sonuc("B: dönünce hocanın sesi geldi ve çalındı", !!(await bekle(`${gelen} > 8 && window.__calinan - ${calan} > 5`, 30)), `${await s.deger(gelen)} parça geldi, ${await s.deger(`window.__calinan - ${calan}`)} ses çalındı`);
    kare("canli-donus");
    // Ders sürerken internetin gidip gelmesi (tünel, kablosuzdan hücresele geçiş): ders bitmemeli, hoca kendiliğinden dönmeli.
    sonuc("B: ders sürerken bağlantı yoklanıyor", !!(await bekle(`${giden("ping")} > 0`, 15)));
    const hazir2 = await s.deger(adet(`k.tip === "hoca.hazir"`));
    const [kesik, uc] = [Date.now(), await s.deger("window.__ws.length")];
    ucak(true);
    await uyu(8000);
    ucak(false);
    let surdu = !!(await bekle(`${adet(`k.tip === "hoca.hazir"`)} > ${hazir2}`, 40));
    let nasil = "yeniden bağlandı";
    if (!surdu && !(await s.deger(adet(`k.y === "kapandi"`, uc)))) {
      // Öykünücü 8 saniyede açık bağlantıyı hiç koparmayabiliyor: o zaman hoca kendisine sorulana yanıt verebilmeli.
      const son = await s.deger("window.__ws.length");
      await bas(DUGME("/^Check my posture$/"), "Check my posture");
      surdu = !!(await bekle(`${adet(`k.tip === "response.output_audio.delta"`, son)} > 8`, 30));
      nasil = "bağlantı hiç kopmadı, hoca sorulana yanıt verdi";
    }
    sonuc("B: internet 8 saniye kesilince ders bitmedi, hoca sürüyor", surdu, `${nasil}, ${Math.round((Date.now() - kesik) / 1000)} sn, ${(await s.deger(`(document.querySelector(".sahne")?.innerText || "").replace(/\\s+/g, " ").slice(0, 120)`))}`);
    const n2 = await s.deger(`window.__ws.map((k) => k.tip).lastIndexOf("hoca.hazir")`);
    sonuc("B: internet gelince hocanın sesi geldi", !!(await bekle(`${adet(`k.tip === "response.output_audio.delta"`, n2)} > 8`, 30)));
    kare("canli-ag");
    // Uzun çıkış: yeni Android arka plandaki uygulamayı uyutur, sayaçları durur. Dönüşte ders kapanmış olmalı; kamera ve hoca
    // kendiliğinden açılmaz, öğrenci dokununca kaldığı yerden sürer.
    const acikIz = `window.__iz.filter((t) => t.readyState === "live").map((t) => t.kind).join(", ")`;
    const hazir3 = await s.deger(adet(`k.tip === "hoca.hazir"`));
    kabuk("input", "keyevent", "3");
    await uyu(65000);
    ac();
    await uyu(4000);
    const [izler, baglanan, sahne] = [await s.deger(acikIz), (await s.deger(adet(`k.tip === "hoca.hazir"`))) - hazir3, await s.deger(`document.querySelector(".sahne") ? 1 : 0`)];
    sonuc("B: 65 saniyelik çıkıştan dönünce ders kapalı, kamera ve hoca kendiliğinden açılmadı", !izler && !baglanan && !sahne, `açık izler: ${izler || "yok"}, yeniden bağlanma ${baglanan}, ${await s.deger(`(document.querySelector(".bilgi-kart")?.innerText || "").replace(/\\s+/g, " ").slice(0, 120)`)}`);
    kare("canli-uzun-cikis");
    if (!sahne) {
      await bas(`document.querySelector(".hocaya-sor")`, "Ask your live teacher");
      sonuc("B: uzun çıkıştan sonra dokununca hoca yeniden bağlandı", !!(await bekle(`${adet(`k.tip === "hoca.hazir"`)} > ${hazir3}`, 40)));
      await uyu(2000);
    }
    const son = await s.deger("window.__ws.length");
    await bas(DUGME("/^End live teacher$/"), "End live teacher");
    sonuc("B: canlı ders kapandı", !!(await bekle(`${adet(`k.y === "kapandi"`, son)} > 0`, 12)));
    // Hoca o sırada bir çalış başlattıysa telefon onu sonuna kadar dinler, mikrofon sonra kapanır.
    sonuc("B: ders bitince mikrofon ve kamera kapandı", !!(await bekle(`window.__iz.length > 0 && ${acikIz} === ""`, 30)), (await s.deger(acikIz)) || `${await s.deger("window.__iz.length")} izin hepsi kapalı`);
    not(`iletiler: ${JSON.stringify(await s.deger(`(window.__ws || []).reduce((o, k) => { const a = k.y + ":" + (k.tip ?? k.kod ?? ""); o[a] = (o[a] || 0) + 1; return o; }, {})`))}`);
  }

  // ---------- satın alma eklentisi (sahte anahtar): hata döner, uygulama kapanmaz ----------
  const rc = [await cagri("Purchases.configure", `${P}.Purchases.configure({ apiKey: "goog_DenemeAnahtariGecersiz", appUserID: "deneme-ci" })`), await cagri("Purchases.getOfferings", `${P}.Purchases.getOfferings()`), await cagri("Purchases.getCustomerInfo", `${P}.Purchases.getCustomerInfo()`)];
  sonuc("B: satın alma eklentisi kuruluyor, geçersiz anahtarda hata dönüyor", rc[0].startsWith("tamam") && rc[1].startsWith("hata") && !rc.some((r) => /zaman aşımı|köprü/.test(r)));

  // ---------- geri tuşu, arka plan ----------
  const pid = surec();
  kabuk("input", "keyevent", "4");
  sonuc("B: geri tuşu dersten çalışma ekranına döndü", !!(await bekle(`document.querySelector(".devam-dugme") ? 1 : 0`, 8)));
  kare("geri-calis");
  kabuk("input", "keyevent", "4");
  await uyu(1500);
  const arka = !dene(() => kabuk("dumpsys", "activity", "activities")).match(/(?:topResumedActivity|mResumedActivity|ResumedActivity)[^\n]*/)?.[0]?.includes(PAKET);
  sonuc("B: geri tuşu ana ekranda uygulamayı küçülttü, kapatmadı", arka && surec() === pid);
  ac();
  await uyu(1500);
  sonuc("B: geri dönünce kaldığı yerde", surec() === pid && !!(await bekle(`document.querySelector(".devam-dugme") ? 1 : 0`, 8)));
  kare("donus");
  saatOkunuyor("B, açık görünüm");
  await bas(DUGME("/^Settings$/"), "Settings");
  await bas(DUGME("/^Dark$/"), "Dark");
  await uyu(1500);
  kare("koyu-gorunum");
  saatOkunuyor("B, uygulamanın koyu görünümü");
  sonuc("B: sayfada hata yok", !s.hatalar.length, s.hatalar.slice(0, 4).join(" || "));
} catch (e) {
  sonuc("B: deneme sonuna kadar sürdü", false, String(e?.stack || e).slice(0, 600));
  kare("hata-ani");
}
cokmeDenetle("B");
bitir();
