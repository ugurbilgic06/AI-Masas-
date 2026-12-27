// Mağaza paketinin Android'de açılış denemesi (GitHub Actions öykünücüsü: .github/workflows/sofrato-android-acilis.yml).
// Play'e giden yapı küçültülür (R8); hata ayıklama APK'sı küçültülmediği için yalnız burada denenir. İki aşama:
//   A) magaza.apk: Play'e giden paketin kendisi. İnternetsiz ilk açılış, onay, şef seçimi, tarif, ikinci açılış, karanlık
//      mod, durum çubuğundaki saatin okunması, rastgele dokunuşlar.
//   B) denetim.apk: aynı kod, yalnız WebView denetimi açık. Eklentiler, dış bağlantı, fotoğraf çekme ve galeri, paylaşım,
//      bildirim, kamera ve mikrofon izni, gerçek sunucuyla kısa canlı pişirme, kesilip dönen internet, geri tuşu, arka
//      plana gidip dönme.
// Günlük açılış sayacı kirlenmesin: A internetsizdir, B'de /api/acilis engellenir. Fotoğraf okutulmaz (modele gitmez).
// Kullanım: node android-acilis.mjs magaza.apk denetim.apk çıktı-klasörü
// YALNIZ=dokunus: yalnız A'nın açılışı ve rastgele dokunuşlar, 5 ayrı tohumla (çökme arama, ~5 dk).
// YALNIZ=ekran: ekranın hangi sayfada açık tutulduğu, bağlanırken uygulamadan çıkış, kesinti ve kısa çıkış (~4 dk).
// YALNIZ=klavye: ekran klavyesinin kendi "bitti" ve "ara" tuşları Dolap'ta, Keşfet'te ve plan aramasında ne yapıyor (~2 dk).
// YALNIZ=izin: A'nın ilk ekranı, yarıda kalan kamera izni, fotoğraf, pano, canlı pişirme, kesinti, uygulamadan çıkış (~5 dk).
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";

const [, , MAGAZA, DENETIM, CIKTI = "cikti"] = process.argv;
const PAKET = "com.vardan.sofrato";
const SUNUCU = "https://sofrato.vardan.systems";
const SURUM_KODU = process.env.SURUM_KODU || "6"; // denenen paketin sürüm kodu (iş akışı dosya adından verir)
const KAPI = 9333;
const YALNIZ = process.env.YALNIZ || "";
const KISA = YALNIZ === "ekran";
const DAR = KISA || YALNIZ === "izin" || YALNIZ === "klavye";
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
function saatOkunuyor(ad) {
  const k = saatKarsitligi();
  sonuc(`${ad}: durum çubuğundaki saat okunuyor`, k >= 3, `karşıtlık ${k.toFixed(1)}`);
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
/** Yavaş öykünücüde Android'in kendi süreci takılıp "yanıt vermiyor" penceresiyle ekranı örtebiliyor. Bizim uygulama
 *  değilse "Wait" denir (bizimki takılırsa çökme denetimi yakalar). */
function sistemiBekle() {
  const surec = dene(() => kabuk("dumpsys", "window")).match(/mCurrentFocus=[^\n]*Application Not Responding: ([\w.:]+)/)?.[1];
  if (!surec || surec.startsWith(PAKET)) return;
  const d = agac().find((k) => k.yazi === "Wait" && gorunen(k));
  if (!d) return;
  not(`Android'in kendi süreci takıldı (${surec}), penceresi kapatıldı`);
  dokunDugum(d);
}
async function agacta(uyar, sn = 25) {
  const kosul = typeof uyar === "function" ? uyar : (k) => uyar.test(k.yazi) || uyar.test(k.kimlik);
  const son = Date.now() + sn * 1000;
  let agacSon = [];
  do {
    agacSon = agac();
    const d = agacSon.find((k) => gorunen(k) && kosul(k));
    if (d) return d;
    sistemiBekle();
    await uyu(600);
  } while (Date.now() < son);
  not(`ekranda bulunamadı: ${uyar}; görünenler: ${agacSon.filter((k) => k.yazi).slice(0, 14).map((k) => k.yazi.slice(0, 40)).join(" | ") || "hiç yazı yok"}`);
  return null;
}
const dokun = (x, y) => kabuk("input", "tap", String(Math.round(x)), String(Math.round(y)));
const dokunDugum = (d) => dokun((d.x1 + d.x2) / 2, (d.y1 + d.y2) / 2);
const geriTusu = () => kabuk("input", "keyevent", "4");
const anaEkran = () => kabuk("input", "keyevent", "3");
/** Ana ekrandaki simgeye dokunmanın aynısı (uygulama açıksa öne gelir, üstündeki izin penceresi kapanır). */
const simge = () => dene(() => kabuk("am", "start", "-W", "-a", "android.intent.action.MAIN", "-c", "android.intent.category.LAUNCHER", "-f", "0x10200000", "-n", `${PAKET}/.MainActivity`), "açılamadı");
/** Öndeki etkinlik: "paket/etkinlik". */
const ondeki = () => dene(() => kabuk("dumpsys", "activity", "activities")).match(/(?:topResumedActivity|mResumedActivity|ResumedActivity)[^\n]*? ([\w.]+\/[\w.$]+)/)?.[1] ?? "";
/** Öndeki pencere ekranı açık tutuyor mu (WindowManager'ın ekran kilidi)? Okunamazsa null. */
const ekranKilidi = () => {
  const g = dene(() => kabuk("dumpsys", "power")) || "";
  return /Wake Locks/.test(g) ? /SCREEN_BRIGHT_WAKE_LOCK\s+'WindowManager/.test(g) : null;
};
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

// ---------- çökme ve küçültme hataları ----------
const surec = () => dene(() => kabuk("pidof", PAKET).trim().split(/\s+/)[0]);
/** Çökme kaydında uygulamaya ait ilk bölüm (kayıtta uiautomator gibi başka süreçlerin çökmeleri de olur). */
const bizimki = (kayit) => {
  const s = kayit.split("\n");
  const i = s.findIndex((l) => l.includes(PAKET));
  return i < 0 ? "" : s.slice(Math.max(0, i - 8), i + 60).map((l) => l.replace(/^\S+ \S+ +\d+ +\d+ /, "")).join("\n");
};
function cokmeler() {
  const c = dene(() => adb("logcat", "-d", "-b", "crash"));
  const g = dene(() => adb("logcat", "-d", "-v", "brief"));
  const pid = surec();
  const kendi = g.split("\n").filter((l) => (pid && l.includes(`(${pid.padStart(5)})`)) || l.includes(PAKET));
  return {
    cokme: bizimki(c),
    anr: g.split("\n").filter((l) => l.includes(`ANR in ${PAKET}`)).join("\n"),
    // R8'in sildiği ya da adını değiştirdiği sınıf ve yöntemler bu hatalarla görünür.
    eksik: kendi.filter((l) => /ClassNotFoundException|NoClassDefFoundError|NoSuchMethod|NoSuchField|VerifyError|AbstractMethodError|PluginLoadException|PluginInvocationException|InvalidPluginMethod/.test(l)).slice(0, 8).join("\n"),
  };
}
function cokmeDenetle(ad) {
  const c = cokmeler();
  sonuc(`${ad}: çökme yok`, !c.cokme && !c.anr, (c.cokme || c.anr).slice(0, 6000));
  sonuc(`${ad}: eksik sınıf ya da yöntem yok`, !c.eksik, c.eksik);
}
const ucak = (acik) => kabuk("cmd", "connectivity", "airplane-mode", acik ? "enable" : "disable");
const ac = () => dene(() => kabuk("am", "start", "-W", "-n", `${PAKET}/.MainActivity`), "açılamadı");

// ==================== A) Play'e giden paketin kendisi ====================
const API = Number(kabuk("getprop", "ro.build.version.sdk").trim());
const WEBVIEW = dene(() => kabuk("dumpsys", "webviewupdate").match(/Current WebView package[^\n]*?, ([\d.]+)\)/)?.[1]) || "";
not(`Android ${kabuk("getprop", "ro.build.version.release").trim()} (API ${API}), WebView ${WEBVIEW || "okunamadı"}`);
const yogunluk = Number(kabuk("wm", "density").match(/(\d+)\s*$/)?.[1] ?? 420) / 160;
dene(() => adb("uninstall", PAKET));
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
// Öykünücünün WebView'ı Play'den güncellenmez: Android 11 görüntüsündeki 2020 sürümü uygulamanın kodunu (ES2022) açamaz.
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
const BASLA = /^Let.s start$/;
const basla = await agacta(BASLA, 45);
sonuc("A: karşılama ekranı çizildi", !!basla);
kare("magaza-karsilama");
if (basla && !DAR) {
  // Android 17'de soğuk açılışın ilk anındaki dokunuş kaybolabiliyor (Müzik Hocam denemesi): insan gibi 3 sn sonra dokunulur.
  await uyu(3000);
  dokunDugum(basla);
  const KUTU = (k) => k.sinif === "android.widget.CheckBox";
  if (!(await agacta(KUTU, 10))) {
    not("ilk dokunuş işlenmedi, ikinci kez dokunuldu");
    dokunDugum((await agacta(BASLA, 5)) ?? basla);
    await agacta(KUTU);
  }
  // Kutular göründükten hemen sonra Android'in kendi "yanıt vermiyor" penceresi ekranı yeniden örtebilir (Android 15'te görüldü).
  let kutular = [];
  for (let i = 0; i < 6 && kutular.length !== 2; i++) {
    if (i) await uyu(1500);
    sistemiBekle();
    kutular = agac().filter((k) => KUTU(k) && gorunen(k));
  }
  sonuc("A: onay ekranı açıldı, iki kutu var", kutular.length === 2, `${kutular.length} kutu`);
  // Kutunun kendisi 1 piksellik gizli öğedir; dokunuş çizilen karenin içine gider.
  for (const k of kutular) { dokun(k.x1 + 11 * yogunluk, k.y1 + 11 * yogunluk); await uyu(500); }
  kare("magaza-onay");
  const adimlar = [["şef seçimi", /^I agree$/, /^Continue$/], ["mutfak profili", /^Continue$/, /^Go to the kitchen$/], ["ana ekran", /^Go to the kitchen$/, /^Explore$/]];
  let tamam = kutular.length === 2;
  for (const [ad, dugme, sonra] of adimlar) {
    if (!tamam) break;
    const d = await agacta(dugme, 10);
    if (d) dokunDugum(d);
    tamam = !!d && !!(await agacta(sonra));
    sonuc(`A: ${ad} açıldı`, tamam);
    await uyu(900);
    kare(`magaza-${ad.replace(/\s/g, "-").replace(/ş/g, "s").replace(/ç/g, "c")}`);
  }
  if (tamam) {
    dokunDugum(await agacta(/^Explore$/));
    await uyu(1500);
    kare("magaza-kesfet");
    const kategori = await agacta((k) => k.sinif === "android.widget.Button" && /\b\d+ recipes\b/.test(k.yazi) && !/^Viral/.test(k.yazi));
    sonuc("A: internetsiz Keşfet'te kategoriler var", !!kategori, kategori?.yazi.slice(0, 80));
    if (kategori) dokunDugum(kategori);
    await uyu(1500);
    const kart = await agacta((k) => k.sinif === "android.widget.Button" && /\d+ min\b/.test(k.yazi) && k.y2 - k.y1 > 40);
    sonuc("A: internetsiz kategoride tarifler var", !!kart, kart?.yazi.slice(0, 80));
    kare("magaza-kategori");
    if (kart) {
      dokunDugum(kart);
      sonuc("A: tarif açıldı", !!(await agacta(/^(Cook with the chef|Start lesson)$/)));
      await uyu(800);
      kare("magaza-tarif");
    }
    // Onayını vermiş kullanıcının soğuk açılışı: açılış ekranı kapanırken sistem saatin rengini değiştirir.
    dene(() => kabuk("am", "force-stop", PAKET));
    await uyu(800);
    ac();
    sonuc("A: ikinci açılış doğrudan ana ekrana geldi", !!(await agacta(/^Explore$/, 40)));
    await uyu(3000);
    kare("magaza-ikinci-acilis");
    saatOkunuyor("A, ikinci açılış");
    // Üstteki düğmenin üst, alt menünün alt kenarı: tema değişince sayfa sistem çubuklarının altına kaymamalı.
    const yeri = async () => [(await agacta(/^Ask the chef$/, 10))?.y1, (await agacta(/^Explore$/, 10))?.y2];
    const ilkYer = await yeri();
    for (const [ad, mod] of [["karanlık mod", "yes"], ["açık mod", "no"]]) {
      if (!/Night mode/.test(dene(() => kabuk("cmd", "uimode", "night", mod)))) continue;
      await uyu(3500);
      kare(`magaza-${mod === "yes" ? "karanlik" : "acik"}-mod`);
      saatOkunuyor(`A, ${ad}`);
      const y = await yeri();
      sonuc(`A, ${ad}: sayfa yerinden oynamadı`, y.every((v, i) => Math.abs(v - ilkYer[i]) <= 2), `${ilkYer} → ${y}`);
    }
  }
}
cokmeDenetle("A, açılış");
/** Rastgele dokunuş: çökerse monkey durur ve çökmeyi kendisi de yazar. */
async function rastgele(tohum) {
  dene(() => adb("logcat", "-b", "crash", "-c"));
  const m = spawnSync("adb", ["shell", "monkey", "-p", PAKET, "--pct-syskeys", "0", "--pct-majornav", "0", "--throttle", "110", "-s", String(tohum), "-v", "450"], { encoding: "utf8", maxBuffer: 64e6, timeout: 180e3 });
  await uyu(1500);
  const satir = (m.stdout + m.stderr).split("\n");
  const c = satir.findIndex((l) => /\/\/ (CRASH|NOT RESPONDING)/.test(l));
  if (c >= 0) not(`monkey ${tohum}, ${satir.filter((l) => /^:Sending|^\/\/ activityResuming|Allowing start/.test(l)).slice(-3).join(" | ")}\n${satir.slice(c, c + 45).join("\n")}`);
  cokmeDenetle(`A, 450 rastgele dokunuş (${tohum})`);
}
if (!DAR) await rastgele(7);
if (YALNIZ === "dokunus") {
  for (const tohum of [7, 11, 23, 42]) {
    dene(() => kabuk("am", "force-stop", PAKET));
    await uyu(800);
    ac();
    await agacta(/^Explore$/, 40);
    await rastgele(tohum);
  }
  kare("dokunus-sonu");
  bitir();
}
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
    // Uygulama çökerse denetim bağlantısı kapanır: bekleyen sorular hemen hata döner.
    ws.addEventListener("close", () => {
      for (const b of this.bekleyen.values()) b.kotu(new Error("denetim bağlantısı kapandı (uygulama çöktü mü?)"));
      this.bekleyen.clear();
    });
  }
  gonder(method, params = {}) {
    return new Promise((iyi, kotu) => {
      if (this.ws.readyState !== 1) return kotu(new Error("denetim bağlantısı kapalı (uygulama çöktü mü?)"));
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
  /** WebView denetimi bağlıyken Chromium ekranı kendisi açık tutar: uygulamanın isteği ancak denetim bırakılınca görülür.
   *  Chromium'un kilidi birkaç saniye sonra düşer; ilk düşüşün süresi ölçülür, "açık tutuluyor" denetimi ondan uzun bekler.
   *  Sayfa yeniden yüklenmez, pişirme sürer. */
  dususSn = 4;
  async ekran(istenen, enCokSn = 8) {
    this.ws.close();
    const t = Date.now(), gecen = () => (Date.now() - t) / 1000;
    let k = null;
    if (istenen) {
      await uyu((this.dususSn + 2) * 1000);
      k = ekranKilidi();
    } else {
      do { await uyu(500); k = ekranKilidi(); } while (k !== false && gecen() < enCokSn);
      if (k === false) this.dususSn = Math.min(8, Math.max(4, gecen()));
    }
    const sn = gecen();
    this.dinle((await baglan()).ws);
    await this.hazirla();
    return { oldu: k === istenen, sn: sn.toFixed(1) };
  }
}
async function baglan() {
  for (let i = 0; i < 80; i++) {
    const pid = surec();
    // Yeni kurulan paketin ilk açılış komutu bazen boşa gidiyor (Android 13): uygulama açılmadıysa yeniden açılır.
    if (!pid && i % 20 === 19) not(`uygulama açılmamıştı, yeniden açıldı: ${ac().replace(/\s+/g, " ").slice(0, 200)}`);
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
  throw new Error(`WebView denetimine bağlanılamadı (süreç ${surec() || "yok"}, önde ${ondeki() || "okunamadı"})`);
}

// Sayfa yüklenmeden: canlı pişirmenin iletileri ve hoparlöre giden sesler sayılır.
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
  // Sistemden gelen dokunuşlar neye ulaştı.
  w.__dok = [];
  for (const t of ["pointerdown", "pointercancel", "click"]) addEventListener(t, (e) => w.__dok.push(Math.round(performance.now()) + " " + t + " " + (e.target.closest?.("button")?.getAttribute("aria-label") || (e.target.closest?.("dialog[data-foto-pencere]") ? "fotoğraf penceresi" : e.target.tagName)) + " " + Math.round(e.clientX) + "," + Math.round(e.clientY)), true);
  const b = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (...a) { w.__calinan++; return b.apply(this, a); };
})()`;

try {
  let s;
  const denetimeBagla = async () => {
    s = await baglan();
    await s.hazirla();
  };
  await denetimeBagla();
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
  const bas = async (ifade, ad, kay = 0) => {
    const k = await bekle(`(() => { const e = ${ifade}; if (!e) return null; e.scrollIntoView({ block: "center", behavior: "instant" }); const r = e.getBoundingClientRect(); return { x: ${kay} ? r.left + ${kay} : r.left + r.width / 2, y: ${kay} ? r.top + ${kay} : r.top + r.height / 2, o: devicePixelRatio }; })()`, 15);
    if (!k) { sonuc(`B: "${ad}" düğmesi bulundu`, false); return false; }
    yer ??= agac().find((d) => d.sinif === "android.webkit.WebView" && gorunen(d)) ?? { x1: 0, y1: 0 };
    await uyu(250);
    sistemiBekle();
    dokun(yer.x1 + k.x * k.o, yer.y1 + k.y * k.o);
    return true;
  };
  const basYazi = (re, ad) => bas(DUGME(re), ad);
  // Yeni çizilen ekrana gelen dokunuş kaybolabiliyor (Android 13, 17): sonraki ekran gelmezse bir kez daha dokunulur.
  const gecYer = async (ifade, ad, sonra, kay = 0) => {
    if (!(await bas(ifade, ad, kay)) || (await bekle(sonra, 6)) || !(await s.deger(`!!(${ifade})`))) return;
    const odak = dene(() => kabuk("dumpsys", "window")).match(/mCurrentFocus=[^\n]*/)?.[0] ?? "";
    not(`"${ad}" dokunuşu işlenmedi, ikinci kez dokunuldu (sayfanın gördüğü: ${await s.deger(`Math.round(performance.now()) + " ms: " + (window.__dok.slice(-6).join(" | ") || "yok")`)}; ${odak.trim()})`);
    await bas(ifade, ad, kay);
    await bekle(sonra, 8);
  };
  const gec = (re, ad, sonra) => gecYer(DUGME(re), ad, sonra);
  const klavye = () => /mInputShown=true/.test(dene(() => kabuk("dumpsys", "input_method")));
  /** Yazı alanına dokunur, klavye açılınca yazar. */
  const yaz = async (alan, metin, ad) => {
    await bas(alan, ad);
    for (let i = 0; i < 20 && !klavye(); i++) await uyu(400);
    const acildi = klavye();
    kabuk("input", "text", metin);
    return acildi;
  };
  /** Telefondaki gibi klavyenin kendi eylem tuşuna ("ara", "bitti"; sağ alt köşe) dokunur. `input keyevent ENTER` yetmez:
   *  Gboard'ın yazıyı düzeltme kipinde (altı çizili) tutup tutmadığı ancak kendi tuşunda görülür. */
  const eylemTusu = async () => {
    const [, en, boy] = kabuk("wm", "size").match(/(\d+)x(\d+)/).map(Number);
    const ust = (yer?.y1 ?? 0) + (await s.deger("(visualViewport.offsetTop + visualViewport.height) * devicePixelRatio"));
    dokun(en * 0.92, ust + (boy - ust) * 0.752);
  };
  const uygulamayaDon = async () => {
    if (ondeki().startsWith(PAKET)) return true;
    geriTusu();
    if (await onde(new RegExp(`^${PAKET}/`), 4)) return true;
    ac();
    return !!(await onde(new RegExp(`^${PAKET}/`), 6));
  };
  /** Ekran klavyesinin kendi "bitti" ve "ara" tuşları. Kaydı baştan yazar: tam denemede en sona kalır. */
  const klavyeDene = async () => {
    await s.deger(`localStorage.setItem("sofrato", JSON.stringify({ cihaz: "c".repeat(24), onay: { t: Date.now(), surum: 2, yazi: 1 }, profil: { diyet: "", kacin: [] }, ilerleme: {}, ayar: { dil: "en" } }))`);
    await s.gonder("Page.reload");
    await bekle(`document.querySelector(".mutfak .kart") ? 1 : 0`, 20);
    await uyu(1500);
    await s.deger(`(() => { window.__tus = []; for (const t of ["keydown", "beforeinput", "compositionend"]) addEventListener(t, (e) => window.__tus.push([t, e.key ?? e.inputType ?? "", e.isComposing ? "yazım sürüyor" : ""].filter(Boolean).join(" ")), true); })()`);
    const tuslar = async () => (await s.deger("window.__tus.splice(0).join(' | ')")).split(" | ").slice(-4).join(" | ");
    const DOLAP = `document.querySelector(".ekleme-satiri input")`;
    await gecYer(`[...document.querySelectorAll("nav.alt-menu button")][3]`, "alt menü: dolap", `${DOLAP} ? 1 : 0`);
    for (const [metin, ad] of [["tomato", "ilk malzeme"], ["onion", "ikinci malzeme"]]) {
      const acildi = await yaz(DOLAP, metin, "malzeme alanı");
      await uyu(900);
      kare(`dolap-${metin}-klavye`);
      await tuslar();
      const once = await s.deger(`document.querySelectorAll(".mevcut-cip").length`);
      await eylemTusu();
      const eklendi = await bekle(`document.querySelectorAll(".mevcut-cip").length > ${once} && !${DOLAP}.value ? 1 : 0`, 4);
      sonuc(`B: Dolap'ta klavyenin "bitti" tuşu ${metin} malzemesini ekledi`, acildi && !!eklendi, `${acildi ? "" : "klavye açılmadı, "}${ad}; tuş: ${await tuslar()}`);
      kare(`dolap-${metin}-sonra`);
      if (!eklendi) await s.deger(`(() => { const e = ${DOLAP}; e.value = ""; e.dispatchEvent(new Event("input", { bubbles: true })); e.blur(); })()`);
      await uyu(800);
    }
    await s.deger(`document.activeElement?.blur()`);
    await uyu(800);
    const ARAMA = `document.querySelector("input[type=search]")`;
    await gecYer(`[...document.querySelectorAll("nav.alt-menu button")][1]`, "alt menü: keşfet", `${ARAMA} ? 1 : 0`);
    const acildi = await yaz(ARAMA, "pizza", "Keşfet araması");
    await uyu(900);
    kare("kesfet-klavye");
    await tuslar();
    await eylemTusu();
    for (let i = 0; i < 12 && klavye(); i++) await uyu(400);
    sonuc('B: Keşfet\'te klavyenin "ara" tuşu klavyeyi kapattı', acildi && !klavye(), `tuş: ${await tuslar()}`);
    kare("kesfet-sonra");
  };
  if (YALNIZ === "klavye") {
    await klavyeDene();
    sonuc("B: sayfada hata yok", !s.hatalar.length, s.hatalar.slice(0, 4).join(" || "));
    cokmeDenetle("B");
    bitir();
  }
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

  // ---------- eklentiler: yayın yapısında adları ve yöntemleri duruyor mu ----------
  const eklentiler = await bekle(`(() => { const h = window.Capacitor?.PluginHeaders; return h ? Object.fromEntries(h.map((p) => [p.name, p.methods.map((m) => m.name)])) : null; })()`);
  const GEREK = {
    App: ["addListener", "getInfo", "minimizeApp"], Haptics: ["impact", "notification"], SplashScreen: ["hide"], StatusBar: ["setStyle", "setBackgroundColor"], CubukZemini: ["boya"], Ekran: ["acikTut"],
    YasSinyali: ["kontrol"], Clipboard: ["read"], Filesystem: ["writeFile"], Share: ["share"], LocalNotifications: ["checkPermissions", "requestPermissions", "schedule", "cancel", "addListener"],
    Purchases: ["configure", "getOfferings", "purchasePackage", "restorePurchases", "getCustomerInfo"],
  };
  const eksik = Object.entries(GEREK).flatMap(([p, y]) => y.filter((m) => !eklentiler?.[p]?.includes(m)).map((m) => `${p}.${m}`));
  sonuc("B: bütün eklentiler ve yöntemleri yerinde", !!eklentiler && !eksik.length, eksik.join(", ") || Object.keys(eklentiler ?? {}).join(", "));
  const cagri = (ad, ifade) => s.deger(`(async () => { const t = performance.now(); const ek = () => " (" + Math.round(performance.now() - t) + " ms)"; return Promise.race([${ifade}, new Promise((_, h) => setTimeout(() => h(new Error("zaman aşımı")), 25000))]).then((r) => "tamam " + JSON.stringify(r ?? null).slice(0, 220) + ek(), (e) => "hata " + (e?.code ?? "") + " " + String(e?.message ?? e).slice(0, 220) + ek()); })()`).catch((e) => `köprü hatası ${e.message.slice(0, 200)}`).then((r) => (not(`${ad}: ${r}`), r));
  const P = "window.Capacitor.Plugins";
  sonuc("B: App.getInfo", new RegExp(`"build":"${SURUM_KODU}"`).test(await cagri("App.getInfo", `${P}.App.getInfo()`)));
  sonuc("B: titreşim ve durum çubuğu", [await cagri("Haptics.impact", `${P}.Haptics.impact({ style: "LIGHT" })`), await cagri("StatusBar.setBackgroundColor", `${P}.StatusBar.setBackgroundColor({ color: "#FBF7F0" })`)].every((r) => r.startsWith("tamam")));
  sonuc("B: yaş sinyali yanıt veriyor", (await cagri("YasSinyali.kontrol", `${P}.YasSinyali.kontrol()`)).startsWith("tamam {"));

  // ---------- karşılama, onay (dış bağlantı), şef, mutfak profili ----------
  sonuc("B: karşılama ekranı", !!(await bekle(DUGME("/^Let.s start$/") + " ? 1 : 0")));
  await basYazi("/^Let.s start$/", "Let's start");
  await bekle(`document.querySelectorAll(".riza input[type=checkbox]").length === 2`);
  await basYazi("/^the privacy notice$/", "privacy notice");
  const dis = await onde(new RegExp(`^(?!${PAKET.replace(/\./g, "\\.")}/)[\\w.]+/`), 12);
  await uyu(2500);
  kare("dis-baglanti");
  sonuc("B: gizlilik metni tarayıcıda açıldı, uygulama açık kaldı", !!dis && !!surec(), dis);
  sonuc("B: tarayıcıdan uygulamaya dönüldü", await uygulamayaDon());
  await uyu(1200);
  for (const i of [0, 1]) {
    const kutu = `document.querySelectorAll(".riza input[type=checkbox]")[${i}]`;
    await gecYer(kutu, `${i + 1}. onay kutusu`, `${kutu}.checked ? 1 : 0`, 11);
  }
  sonuc("B: iki kutu işaretlendi", !!(await bekle(`[...document.querySelectorAll(".riza input")].every((k) => k.checked)`, 5)));
  const MUTFAK = `document.querySelector(".mutfak .kart") ? 1 : 0`;
  await gec("/^I agree$/", "I agree", DUGME("/^Continue$/") + " ? 1 : 0");
  await gec("/^Continue$/", "Continue", DUGME("/^Go to the kitchen$/") + " ? 1 : 0");
  await gec("/^Go to the kitchen$/", "Go to the kitchen", MUTFAK);
  const mutfakta = !!(await bekle(MUTFAK));
  sonuc("B: ana ekran açıldı", mutfakta);
  await uyu(1500);
  kare("mutfak");
  if (!mutfakta) {
    not("ana ekrana varılamadı, sonraki denetimler yapılmadı");
    bitir();
  }
  // Büyük bir video oynarken Android ekranı kapatmaz; süs döngüleri yarım dakika dokunulmayınca durur.
  const oynayan = () => s.deger(`[...document.querySelectorAll("video")].filter((v) => !v.paused).map((v) => v.className + " " + Math.round(v.clientWidth) + "x" + Math.round(v.clientHeight)).join(", ") || "yok"`);
  const [onceOynayan, ana] = [await oynayan(), await s.ekran(false, 45)];
  sonuc("B: ana ekranda ekran telefonun süresine bırakıldı", ana.oldu, `${ana.sn} sn, oynayan video önce ${onceOynayan}, sonra ${await oynayan()}`);

  if (!KISA) {
  // ---------- Gördüğünü pişir: kamera ve galeri (fotoğraf okutulmaz) ----------
  await bas(`document.querySelector(".gor-kart")`, "Cook what you see");
  await basYazi("/^Dish$/", "Dish");
  await basYazi("/^Take photo$/", "Take photo");
  // İzin penceresi açıkken ana ekrana çıkılır, uygulama simgesinden açılır: Android yarım kalan isteği boş sonuçla bildirir.
  // Uygulama bunu izin sanıp kamerayı açmaya kalkmamalı (kalkarsa çöker), düğme de yeniden çalışmalı.
  const IZIN = /permission_allow_foreground_only_button|permission_allow_button/;
  const izinPid = surec();
  if (await agacta(IZIN, 12)) {
    kare("izin-yarida");
    anaEkran();
    await uyu(1500);
    simge();
    await uyu(3000);
    kare("izin-yarida-donus");
    sonuc("B: kamera izni yarıda kalınca uygulama çökmedi", !!izinPid && surec() === izinPid, ondeki());
    if (!agac().some((k) => IZIN.test(k.kimlik))) {
      not("izin penceresi kapanmıştı, Take photo'ya yeniden dokunuldu");
      await basYazi("/^Take photo$/", "Take photo");
    }
  }
  // İzin verilmeyince düğme sessiz kalmaz: uygulama nedenini yazar, sonraki dokunuşta izin yeniden sorulur.
  const verme = await agacta(/permission_deny_button/, 12);
  if (verme) {
    dokunDugum(verme);
    const ileti = await bekle(`document.querySelector(".bildirim")?.innerText || 0`, 5);
    sonuc("B: kamera izni verilmeyince neden yazıldı", /Camera permission/.test(String(ileti)), String(ileti));
    await uyu(1500);
    await basYazi("/^Take photo$/", "Take photo");
  }
  await izinVer("kamera");
  const kamera = await onde(/camera/i, 12);
  await uyu(2500);
  kare("foto-cek");
  sonuc("B: Take photo telefonun kamerasını açtı", !!kamera, kamera || ondeki());
  if (kamera) {
    // Kameranın ilk açılış soruları (konum) geçilir, deklanşöre ve onaya basılır.
    for (let i = 0; i < 3 && !agac().some((k) => /shutter_button/.test(k.kimlik) && gorunen(k)); i++) {
      const d = agac().find((k) => /^(NEXT|Next|Deny|DENY|No thanks|NO THANKS|Don.t allow|While using the app|Skip|Got it|OK)$/.test(k.yazi) && gorunen(k));
      if (d) dokunDugum(d);
      await uyu(1500);
    }
    const dek = await agacta(/shutter_button/, 8);
    if (dek) dokunDugum(dek);
    const onay = await agacta(/done_button|retake_button/, 12);
    kare("foto-cekildi");
    const tamamDugme = onay && agac().find((k) => /done_button/.test(k.kimlik));
    if (tamamDugme) dokunDugum(tamamDugme);
    // Kamera yavaş kapanabilir: hemen geri tuşuna basılırsa tuş uygulamaya düşer, ekrandan çıkılır ve fotoğraf kaybolur.
    await onde(new RegExp(`^${PAKET}/`), 20);
  }
  await uygulamayaDon();
  const cekilen = await bekle(`(() => { const i = document.querySelector(".foto img"); return i && i.complete && i.naturalWidth > 0 ? i.naturalWidth + "x" + i.naturalHeight : 0; })()`, 10);
  sonuc("B: çekilen fotoğraf uygulamaya geldi", !!cekilen, String(cekilen || ""));
  kare("foto-geldi");
  if (await s.deger(`!!(${DUGME("/^Clear photos$/")})`)) await basYazi("/^Clear photos$/", "Clear photos");
  await basYazi("/^Choose from gallery$/", "Choose from gallery");
  const galeri = await onde(/documentsui|photopicker|photos|gallery|providers\.media|PickActivity|PhotoPicker/i, 12);
  await uyu(1500);
  kare("galeri");
  sonuc("B: galeri seçicisi açıldı", !!galeri, galeri);
  sonuc("B: seçmeden dönülünce uygulama yerinde", (await uygulamayaDon()) && !!(await bekle(`document.querySelector(".desen") ? 1 : 0`, 6)));
  await uyu(600);

  // ---------- paylaşım, pano, bildirim ----------
  if (!DAR) {
  const yaz = await cagri("Filesystem.writeFile", `${P}.Filesystem.writeFile({ path: "sofrato-deneme.jpg", data: (() => { const c = document.createElement("canvas"); c.width = 300; c.height = 300; const g = c.getContext("2d"); g.fillStyle = "#B93E29"; g.fillRect(0, 0, 300, 300); return c.toDataURL("image/jpeg").split(",")[1]; })(), directory: "CACHE" })`);
  await s.deger(`(async () => { window.__paylas = ""; const { uri } = await ${P}.Filesystem.writeFile({ path: "sofrato-deneme.jpg", data: btoa("deneme"), directory: "CACHE" }); void ${P}.Share.share({ text: "Sofrato", files: [uri], dialogTitle: "Share" }).then((r) => (window.__paylas = "tamam " + JSON.stringify(r ?? null)), (e) => (window.__paylas = "hata " + (e?.message ?? e))); })()`).catch((e) => not(`paylaşım: ${e.message.slice(0, 200)}`));
  const paylas = await onde(/chooser|resolver|intentresolver/i, 12);
  await uyu(1500);
  kare("paylas");
  await uygulamayaDon();
  const paylasYanit = await bekle("window.__paylas", 8);
  sonuc("B: görsel paylaşım menüsü açıldı ve vazgeçilebildi", yaz.startsWith("tamam {") && !!paylas && /cancel/i.test(String(paylasYanit)), `${paylas} ${paylasYanit}`);
  }
  await cagri("Clipboard.write", `${P}.Clipboard.write({ url: "https://www.youtube.com/watch?v=deneme" })`);
  sonuc("B: panodaki bağlantı okunuyor", /youtube/.test(await cagri("Clipboard.read", `${P}.Clipboard.read()`)));
  if (!DAR) {
  await s.deger(`(() => { window.__bildirim = ""; void ${P}.LocalNotifications.requestPermissions().then((r) => (window.__bildirim = JSON.stringify(r)), (e) => (window.__bildirim = "hata " + (e?.message ?? e))); })()`);
  if (API >= 33) await izinVer("bildirim");
  not(`bildirim izni: ${await bekle("window.__bildirim", 8)}`);
  await cagri("LocalNotifications.schedule", `${P}.LocalNotifications.schedule({ notifications: [{ id: 4999, title: "Sofrato deneme", body: "Zamanlayıcı doldu", schedule: { at: new Date(Date.now() + 5000), allowWhileIdle: true }, isExactNotification: false }] })`);
  let bildirim = "";
  for (let i = 0; i < 30 && !bildirim; i++) {
    await uyu(1000);
    bildirim = dene(() => kabuk("dumpsys", "notification", "--noredact")).match(/android\.title=String \(Sofrato deneme\)/)?.[0] ?? "";
  }
  dene(() => kabuk("cmd", "statusbar", "expand-notifications"));
  await uyu(1500);
  kare("bildirim");
  dene(() => kabuk("cmd", "statusbar", "collapse"));
  sonuc("B: zamanlayıcı bildirimi telefona düştü", !!bildirim);
  }
  await uyu(800);

  // ---------- tarif, hazırlık, gerçek sunucuyla kısa canlı pişirme ----------
  geriTusu();
  }
  sonuc("B: geri tuşu ana ekrana döndü", !!(await bekle(`document.querySelector(".mutfak .kart") ? 1 : 0`, 8)));
  await gecYer(`document.querySelector(".mutfak .kart")`, "ilk tarif kartı", `document.querySelector(".pisir") ? 1 : 0`);
  sonuc("B: tarif açıldı, fotoğrafı geldi", !!(await bekle(`document.querySelector(".pisir") && [...document.images].some((i) => i.complete && i.naturalWidth > 300) ? 1 : 0`)));
  await uyu(1000);
  kare("tarif");
  sonuc("B: tarif okunurken ekran açık tutuluyor", (await s.ekran(true)).oldu);
  await gecYer(`document.querySelector(".pisir")`, "Cook with the chef", `document.querySelector(".dugme.basla") ? 1 : 0`);
  await bas(`document.querySelector(".dugme.basla")`, "Start cooking");
  await izinVer("mikrofon", 2);
  sonuc("B: kamera görüntüsü açık", !!(await bekle(`document.querySelector(".canli video")?.videoWidth > 0`, 20)));
  await bekle(`document.querySelector(".canli .ana-dugme:not([disabled])") ? 1 : 0`);
  await uyu(1500);
  kare("canli-hazirlik");
  sonuc("B, masa kontrolü: ekran açık tutuluyor", (await s.ekran(true)).oldu);
  await bas(`document.querySelector(".canli .ana-dugme")`, "Call the chef");
  if (KISA) {
    // Bağlanırken uygulamadan çıkış: Android 15 ve sonrası arka plandaki uygulamanın ağını keser, pişirme yine de bitmemeli.
    anaEkran();
    await uyu(15000);
    simge();
    await uyu(500);
    const canliMi = await s.deger(`document.querySelector(".canli") ? 1 : 0`);
    sonuc("B: bağlanırken çıkılınca pişirme bitmedi", !!canliMi, canliMi ? "" : await s.deger(`document.body.innerText.replace(/\\s+/g, " ").slice(0, 160)`));
    // Sunucu eski oturumu 20 saniye açık sayabilir (0.15.1): şef o sürede dönmez.
    const cikistan = Date.now();
    const dondu = await bekle(`/is (listening|speaking)/.test(document.querySelector(".canli .durum")?.innerText ?? "") ? 1 : 0`, 45);
    sonuc("B: bağlanırken çıkıp dönünce şef kendiliğinden geldi", !!dondu, `${((Date.now() - cikistan) / 1000).toFixed(1)} sn`);
  }
  sonuc("B: canlı şef bağlandı", !!(await bekle(ws(`k.tip === "sofrato.hazir"`), 40)), await s.deger(`(document.querySelector(".canli")?.innerText || document.body.innerText).replace(/\\s+/g, " ").slice(0, 160)`));
  sonuc("B: şefin sesi geldi ve hoparlöre verildi", !!(await bekle(`(window.__ws || []).filter((k) => k.tip === "response.output_audio.delta").length > 8 && window.__calinan > 4`, 25)), `${await s.deger("window.__calinan")} parça`);
  await uyu(3000);
  kare("canli-pisirme");
  saatOkunuyor("B, canlı pişirme");
  not(`canlı ekran: ${await s.deger(`(document.querySelector(".canli")?.innerText || "").replace(/\\s+/g, " ").slice(0, 260)`)}`);
  await uyu(5000);
  kare("canli-pisirme-2");

  // İnternet 8 saniye kesilir: pişirme bitmez, internet dönünce şef kendiliğinden bağlanır ve konuşur.
  const hazirSayisi = `(window.__ws || []).filter((k) => k.tip === "sofrato.hazir").length`;
  const sesSayisi = `(window.__ws || []).filter((k) => k.tip === "response.output_audio.delta").length`;
  const kapanan = `(window.__ws || []).filter((k) => k.y === "kapandi").length`;
  const [ilkHazir, ilkKapanan] = [await s.deger(hazirSayisi), await s.deger(kapanan)];
  ucak(true);
  const koptu = await bekle(`${kapanan} > ${ilkKapanan} ? 1 : 0`, 25);
  await uyu(8000);
  sonuc("B: internet yokken pişirme ekranı açık kaldı", !!(await bekle(`document.querySelector(".canli .durum") ? 1 : 0`, 2)), await s.deger(`document.querySelector(".canli .durum")?.innerText || document.body.innerText.slice(0, 120)`));
  kare("kesinti");
  const oncekiSes = await s.deger(sesSayisi);
  ucak(false);
  const donus = Date.now();
  let agGeldi = 0;
  let sefGeldi = 0;
  while (!sefGeldi && Date.now() - donus < (koptu ? 45e3 : 5e3)) {
    if (!agGeldi && (await s.deger(`fetch("${SUNUCU}/api/saglik", { mode: "no-cors", signal: AbortSignal.timeout(1500) }).then(() => 1, () => 0)`).catch(() => 0))) agGeldi = Date.now();
    if ((await s.deger(hazirSayisi).catch(() => 0)) > ilkHazir) sefGeldi = Date.now();
    await uyu(250);
  }
  const sn = (t) => (t ? `${((t - donus) / 1000).toFixed(1)} sn` : "gelmedi");
  // Öykünücünün ağı kendisi geç dönerse (30 sn'yi aşarsa) bu uygulamanın kusuru sayılmaz.
  if (!koptu) sonuc("B: internet dönünce şefle bağlantı sürüyor (hiç kapanmadı)", !!(await s.deger(`document.querySelector(".canli .durum") ? 1 : 0`)));
  else if (!sefGeldi && (!agGeldi || agGeldi - donus > 30e3)) not(`öykünücünün ağı geç döndü (${sn(agGeldi)}), yeniden bağlanma ölçülemedi`);
  else {
    sonuc("B: internet dönünce şef kendiliğinden bağlandı", !!sefGeldi, `ağ ${sn(agGeldi)}, şef ${sn(sefGeldi)}`);
    sonuc("B: dönen şef ilk sözü söyledi", !!(await bekle(`${sesSayisi} > ${oncekiSes} + 4 ? 1 : 0`, 15)));
  }
  kare("kesinti-donus");

  // Uygulamadan çıkış: hemen dönünce şef kendiliğinden sürer. 45 sn'yi aşınca pişirme duraklar, kamera kapanır; Android
  // uygulamayı bu arada uyutsa da dönüşte şef kendiliğinden bağlanmaz, tek dokunuşla kaldığı yerden sürer.
  const hazirlar = async () => Number(await s.deger(hazirSayisi));
  const canliKanal = `(document.querySelector(".canli video")?.srcObject?.getTracks() ?? []).filter((k) => k.readyState === "live").length`;
  let onceki = await hazirlar();
  anaEkran();
  await uyu(10000);
  simge();
  sonuc("B: 10 saniye çıkıp dönünce şef kendiliğinden sürdü", !!(await bekle(`${hazirSayisi} > ${onceki} ? 1 : 0`, 25)));
  await bekle(`${sesSayisi} > 0 && document.querySelector(".canli .durum") ? 1 : 0`, 5);
  await uyu(3000);
  if (!KISA) {
  onceki = await hazirlar();
  await s.deger(`(() => { window.__video = document.querySelector(".canli video")?.srcObject; })()`);
  anaEkran();
  await uyu(1500);
  // Android 14 ve sonrası arka plandaki uygulamayı uyutur; uyurken kamera çağrıları birikirse kapatır da. İkisi de denensin
  // diye Android 16'da uygulama elle uyutulur, öbürlerinde sistem kendi hâline bırakılır.
  const uyuyan = surec();
  if (API === 36) not(`uyutma: ${dene(() => kabuk("am", "freeze", "--sticky", PAKET).trim(), "komut yok") || "tamam"}`);
  await uyu(52000);
  if (API === 36) dene(() => kabuk("am", "unfreeze", "--sticky", PAKET));
  simge();
  await uyu(1500);
  if (surec() === uyuyan) {
    const duraklatildi = await bekle(`/Cooking paused/.test(document.body.innerText) && !document.querySelector(".canli") ? 1 : 0`, 12);
    await uyu(3000);
    sonuc("B: 55 saniye çıkıp dönünce pişirme duraklatılmış, şef kendiliğinden bağlanmadı", !!duraklatildi && (await hazirlar()) === onceki, await s.deger(`document.body.innerText.replace(/\\s+/g, " ").slice(0, 160)`));
    sonuc("B: duraklatılınca kamera ve mikrofon kapandı", (await s.deger(`(window.__video?.getTracks() ?? [{ readyState: "live" }]).filter((k) => k.readyState === "live").length`)) === 0);
    kare("uzun-cikis-donus");
    await basYazi("/^Resume where you left off$/", "Resume where you left off");
  } else {
    const neden = dene(() => kabuk("dumpsys", "activity", "exit-info", PAKET)).match(/ApplicationExitInfo #0:[\s\S]*?reason=([^\n]*?) status=[\s\S]*?description=([^\n]*?) (?:state|trace)=/);
    not(`uyuyan uygulamayı sistem kapattı: ${neden ? neden.slice(1).join(", ") : "neden okunamadı"}`);
    await denetimeBagla();
    // Baştan açılan uygulama ana ekranda durur, kamera kapalıdır; yarım kalan pişirme karttan sürer.
    const kart = await bekle(`${DUGME("/^Continue cooking$/")} && !document.querySelector(".canli") && ![...document.querySelectorAll("video")].some((v) => v.srcObject) ? document.querySelector(".mutfak").innerText.replace(/\\s+/g, " ").slice(0, 160) : 0`, 20);
    sonuc("B: sistem uygulamayı kapatınca pişirme ana ekrandan sürdürülebiliyor, kamera kendiliğinden açılmadı", !!kart, String(kart || (await s.deger("document.body.innerText.slice(0, 160)"))));
    kare("uzun-cikis-donus");
    await s.gonder("Page.reload"); // bağlantı sayacı sayfa yüklenmeden kurulur
    await uyu(2500);
    onceki = 0;
    await basYazi("/^Continue cooking$/", "Continue cooking");
    await bekle(`document.querySelector(".canli .ana-dugme:not([disabled])") ? 1 : 0`);
    await uyu(1000);
    kare("uzun-cikis-hazirlik");
    await basYazi("/^Resume where you left off$/", "Resume where you left off");
  }
  sonuc("B: tek dokunuşla şef kaldığı yerden sürdü", !!(await bekle(`${hazirSayisi} > ${onceki} ? 1 : 0`, 25)) && !!(await bekle(`${canliKanal} >= 2 ? 1 : 0`, 5)));
  await uyu(4000);
  kare("uzun-cikis-devam");
  }
  sonuc("B, canlı pişirme: ekran açık tutuluyor", (await s.ekran(true)).oldu);

  kare("bitirmeden");
  await s.deger("(window.__dok = []).length");
  const bitti = `!document.querySelector(".canli") ? 1 : 0`;
  const dokunus = () => s.deger(`window.__dok.join(" | ") || "sayfaya dokunuş gelmedi"`);
  await basYazi("/^Finish cooking$/", "Finish cooking");
  let kapandi = await bekle(bitti, 6);
  // Şef o sırada adımın fotoğrafını açmışsa ilk dokunuş onu kapatır.
  if (!kapandi && /fotoğraf penceresi/.test(await dokunus())) {
    not("ilk dokunuş şefin açtığı fotoğrafı kapattı");
    await basYazi("/^Finish cooking$/", "Finish cooking");
    kapandi = await bekle(bitti, 6);
  }
  sonuc("B: canlı pişirme kapandı, özet ekranı geldi", !!kapandi, kapandi ? "" : await dokunus());
  await uyu(1000);
  kare("ozet");
  const ozetEkrani = await s.ekran(false, 45);
  sonuc("B: pişirme bitince ekran telefonun süresine bırakıldı", ozetEkrani.oldu, `${ozetEkrani.sn} sn`);
  not(`iletiler: ${JSON.stringify(await s.deger(`(window.__ws || []).reduce((o, k) => { const a = k.y + ":" + (k.tip ?? k.kod ?? ""); o[a] = (o[a] || 0) + 1; return o; }, {})`))}`);

  // ---------- satın alma eklentisi (sahte anahtar): hata döner, uygulama kapanmaz ----------
  const rc = [await cagri("Purchases.configure", `${P}.Purchases.configure({ apiKey: "goog_DenemeAnahtariGecersiz", appUserID: "deneme-ci" })`), await cagri("Purchases.getOfferings", `${P}.Purchases.getOfferings()`), await cagri("Purchases.getCustomerInfo", `${P}.Purchases.getCustomerInfo()`)];
  sonuc("B: satın alma eklentisi kuruluyor, geçersiz anahtarda hata dönüyor", rc[0].startsWith("tamam") && rc[1].startsWith("hata") && !rc.some((r) => /zaman aşımı|köprü/.test(r)));

  // ---------- diller: Android WebView bazı dillerin gün ve ay adlarını taşımaz ("M12 21, Fri") ----------
  const DILLER = "tr en de fr es it pt nl pl ro ru uk ar he hi bn ta te mr id ms th vi ja ko zh-Hans zh-Hant sv da nb fi el cs sk hu hr bg sl ca az fil".split(" ");
  const adsiz = await s.deger(`${JSON.stringify(DILLER)}.filter((d) => /M\\d\\d/.test(new Intl.DateTimeFormat(d, { month: "long", day: "numeric" }).format(new Date(2026, 11, 21))))`);
  not(`takvim adı eksik diller: ${adsiz.join(", ") || "yok"}`);
  sonuc("B: takvim adı eksik dillerin hepsi uygulamada karşılanıyor", adsiz.every((d) => d === "az"), adsiz.join(", "));

  // ---------- geri tuşu, arka plan ----------
  const pid = surec();
  geriTusu();
  sonuc("B: geri tuşu özetten ana ekrana döndü", !!(await bekle(`document.querySelector(".mutfak .kart") ? 1 : 0`, 8)));
  await uyu(800);
  kare("geri-mutfak");
  geriTusu();
  await uyu(1500);
  sonuc("B: geri tuşu ana ekranda uygulamayı küçülttü, kapatmadı", !ondeki().startsWith(PAKET) && surec() === pid);
  ac();
  await uyu(1500);
  sonuc("B: geri dönünce kaldığı yerde", surec() === pid && !!(await bekle(`document.querySelector(".mutfak .kart") ? 1 : 0`, 8)));
  kare("donus");
  await s.deger(`(() => { const k = JSON.parse(localStorage.getItem("sofrato")); k.ayar.dil = "az"; localStorage.setItem("sofrato", JSON.stringify(k)); })()`);
  await s.gonder("Page.reload");
  await bekle(`document.querySelector(".mutfak .kart") ? 1 : 0`, 15);
  await uyu(1500);
  await bas(`[...document.querySelectorAll("nav.alt-menu button")][2]`, "alt menü: plan");
  const gunler = await bekle(`(() => { const g = [...document.querySelectorAll(".gun-adi")].map((e) => (e.innerText + " " + (e.nextElementSibling?.innerText ?? "")).trim()); return g.length > 5 ? g.join(" | ") : 0; })()`, 10);
  await uyu(600);
  kare("azerbaycanca-plan");
  sonuc("B: Azerbaycancada gün ve ay adları doğru", /bazar ertəsi/i.test(String(gunler)) && !/M\d\d/.test(String(gunler)), String(gunler).slice(0, 200));
  // ---------- plana yemek ararken klavye: arama kutusu ve sonuç klavyenin üstünde kalır ----------
  // (iPhone'da sonuç azaldıkça pencere kısalıp klavyenin arkasına kayıyordu; Android'de pencere klavye kadar kısalır.)
  await bas(`document.querySelector("li.gun.bugun button.ekle")`, "bugüne yemek ekle");
  if (await bekle(`document.querySelector(".yaprak input[type=search]") ? 1 : 0`, 8)) {
    await uyu(700);
    const tam = await s.deger("innerHeight");
    const acildi = await yaz(`document.querySelector(".yaprak input[type=search]")`, "pitsa", "tarif arama kutusu");
    const tek = await bekle(`document.querySelectorAll(".yaprak li").length === 1 ? 1 : 0`, 8);
    await uyu(800);
    const y = await s.deger(`(() => { const a = (e) => { const r = document.querySelector(e)?.getBoundingClientRect(); return r ? [Math.round(r.top), Math.round(r.bottom)] : null; }; return { kutu: a(".yaprak .arama"), sonuc: a(".yaprak li"), gorunen: Math.round(visualViewport.offsetTop + visualViewport.height), ust: Math.round(visualViewport.offsetTop) }; })()`);
    kare("plan-arama-klavye");
    sonuc("B: yemek ararken arama kutusu ve sonuç klavyenin üstünde", acildi && !!tek && !!y?.kutu && !!y.sonuc && y.kutu[0] >= y.ust && y.sonuc[1] <= y.gorunen, `${acildi ? "klavye açık" : "klavye açılmadı"}, sayfa ${tam}, ${JSON.stringify(y)}`);
    await eylemTusu();
    for (let i = 0; i < 12 && klavye(); i++) await uyu(400);
    sonuc("B: Ara tuşu klavyeyi kapattı", !klavye());
    await uyu(700);
    kare("plan-arama-klavyesiz");
  } else sonuc("B: yemek seçme penceresi açıldı", false);
  await klavyeDene();
  sonuc("B: sayfada hata yok", !s.hatalar.length, s.hatalar.slice(0, 4).join(" || "));
} catch (e) {
  sonuc("B: deneme sonuna kadar sürdü", false, String(e?.stack || e).slice(0, 600));
  kare("hata-ani");
}
cokmeDenetle("B");

bitir();
