// Mağaza paketinin Android'de açılış denemesi (GitHub Actions öykünücüsü: .github/workflows/atolyem-android-acilis.yml).
// Play'e giden yapı küçültülür (R8); deneme APK'sı küçültülmediği için yalnız burada denenir. Sofrato'nun denemesinden
// uyarlandı. İki aşama:
//   A) magaza.apk: Play'e giden paketin kendisi. İnternetsiz ilk açılış, ilk derste onay, Keşfet, atölyeler, proje, ikinci açılış,
//      karanlık mod, durum çubuğundaki saatin okunması, rastgele dokunuşlar.
//   B) denetim.apk: aynı kod, yalnız WebView denetimi açık. Eklentiler, dış bağlantı, fotoğraf çekip ütü boncuğu deseni
//      (yapay zekâ kullanılmaz, fotoğraf telefonda kalır), galeri, paylaşım, bildirim, kamera ve mikrofon izni, gerçek
//      sunucuyla ~15 saniyelik canlı ders (CANLI=0 ise yapılmaz), uygulamadan çıkıp dönme, geri tuşu.
// Günlük kullanıcı sayacı kirlenmesin: A internetsizdir, B'de /api/durum ve /api/adim sunucuya gitmez (yanıtı betik verir).
// Canlı dersin cihaz kimliği "ci-android-" ile başlar: sunucudaki deneme kayıtları bununla bulunup silinir.
// Kullanım: node android-acilis.mjs magaza.apk denetim.apk çıktı-klasörü
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";

const [, , MAGAZA, DENETIM, CIKTI = "cikti"] = process.argv;
const PAKET = "com.vardan.atolyem";
const SUNUCU = "https://atolyem.vardan.systems";
const SURUM = process.env.SURUM || "2.0.3"; // denenen paketin sürümü
const SURUM_KODU = process.env.SURUM_KODU || "1"; // sürüm kodu (ikisini de iş akışı dosya adından verir)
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

/** Ham ekran görüntüsü: genişlik, boy ve (i, j) noktasının kırmızı, yeşil, mavi değerleri. */
function hamKare() {
  const ham = dene(() => execFileSync("adb", ["exec-out", "screencap"], { maxBuffer: 64e6, timeout: 60e3 }), null);
  if (!ham || ham.length < 16) return null;
  const [g, y] = [ham.readUInt32LE(0), ham.readUInt32LE(4)];
  const bas = ham.length - g * y * 4;
  if (bas < 12 || bas > 64) return null;
  return { g, y, renk: (i, j) => ham.subarray(bas + (j * g + i) * 4, bas + (j * g + i) * 4 + 3) };
}
/** Durum çubuğundaki saatin zeminiyle karşıtlığı (WCAG oranı): ham ekran görüntüsünde saatin durduğu sol üst köşe okunur. */
function saatKarsitligi() {
  const kare = hamKare();
  if (!kare) return 0;
  const { g, y, renk } = kare;
  const kanal = (v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
  let [enAz, enCok] = [1, 0];
  for (let j = Math.round(y * 0.017); j < y * 0.041; j++)
    for (let i = Math.round(g * 0.05); i < g * 0.17; i++) {
      const [k, ye, m] = renk(i, j);
      const p = 0.2126 * kanal(k) + 0.7152 * kanal(ye) + 0.0722 * kanal(m);
      enAz = Math.min(enAz, p);
      enCok = Math.max(enCok, p);
    }
  return (enCok + 0.05) / (enAz + 0.05);
}
/** Alttaki sekme çubuğu çizildi mi: ortasındaki kırmızı "From a photo" düğmesi ham ekran görüntüsünde aranır. */
function sekmelerCizildi() {
  const kare = hamKare();
  if (!kare) return false;
  let [n, kirmizi] = [0, 0];
  for (let j = Math.round(kare.y * 0.9); j < kare.y * 0.96; j += 3)
    for (let i = Math.round(kare.g * 0.54); i < kare.g * 0.69; i += 3) {
      const [k, ye, m] = kare.renk(i, j);
      n++;
      if (k > 150 && ye < 90 && m < 90) kirmizi++;
    }
  return kirmizi / n > 0.15;
}
/** Yeni açılmış öykünücüde sistemin çubuğu uygulamanın rengini birkaç saniye geç alabilir (Android 17, ilk açılış):
 *  en çok 10 sn beklenir ve kaç saniye sürdüğü yazılır. */
async function saatOkunuyor(ad) {
  const bas = Date.now();
  let k = saatKarsitligi();
  while (k < 3 && Date.now() - bas < 10e3) {
    await uyu(700);
    k = saatKarsitligi();
  }
  const sn = (Date.now() - bas) / 1000;
  sonuc(`${ad}: durum çubuğundaki saat okunuyor`, k >= 3, `karşıtlık ${k.toFixed(1)}${sn > 2.5 ? `, ${sn.toFixed(1)} sn sonra` : ""}`);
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
    // hide_error_dialogs'a karşın Pixel Launcher'ın donma penceresi çıkabiliyor (Android 15, 22 Ara). Yalnız başka
    // uygulamanınki kapatılır; bizim uygulama donarsa pencere durur ve denetim kalır.
    const donan = agacSon.find((k) => gorunen(k) && /isn.t responding$/.test(k.yazi) && !/^(My Workshop|Atölyem) /.test(k.yazi));
    const kapat = donan && agacSon.find((k) => gorunen(k) && k.yazi === "Close app");
    if (kapat) {
      not(`başka uygulamanın penceresi kapatıldı: ${donan.yazi}`);
      dokunDugum(kapat);
    }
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
/** Uygulamanın penceresi ekranı açık tutuyor mu (WindowManager'ın ekran kilidi)? İstenen durum için en çok 5 saniye
 *  beklenir. WebView denetimi bağlıyken Chromium ekranı kendisi açık tutar: o sırada Denetim.ekranAcik kullanılır. */
async function ekranAcik(istenen) {
  let kilit = "";
  const kimlik = dene(() => kabuk("pm", "list", "packages", "-U", PAKET)).match(/uid:(\d+)/)?.[1] ?? "?";
  const bizde = () => kilit.includes(PAKET) || new RegExp(`WorkSource\\{${kimlik}\\b`).test(kilit);
  for (let i = 0; i < 10; i++) {
    const g = dene(() => kabuk("dumpsys", "power")) || "";
    kilit = g.match(/SCREEN_BRIGHT_WAKE_LOCK\s+'WindowManager[^\n]*/)?.[0] ?? "";
    if (/Wake Locks/.test(g) && bizde() === istenen) return true;
    await uyu(500);
  }
  not(`ekran kilidi: ${kilit || "yok"} (uygulama ${kimlik})`);
  return false;
}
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

// ==================== A) Play'e giden paketin kendisi ====================
const API = Number(kabuk("getprop", "ro.build.version.sdk").trim());
const WEBVIEW = dene(() => kabuk("dumpsys", "webviewupdate").match(/Current WebView package[^\n]*?, ([\d.]+)\)/)?.[1]) || "";
not(`Android ${kabuk("getprop", "ro.build.version.release").trim()} (API ${API}), WebView ${WEBVIEW || "okunamadı"}`);
const yogunluk = Number(kabuk("wm", "density").match(/(\d+)\s*$/)?.[1] ?? 420) / 160;
dene(() => adb("uninstall", PAKET));
// Yavaş açılan öykünücüde başka uygulamanın "isn't responding" penceresi (Pixel Launcher) ekranı örtmesin.
kabuk("settings", "put", "global", "hide_error_dialogs", "1");
ucak(true);
adb("install", MAGAZA);
const bilgi = kabuk("dumpsys", "package", PAKET);
sonuc(`A: paket ${SURUM} (${SURUM_KODU}), hata ayıklama kapalı`, new RegExp(`versionCode=${SURUM_KODU}\\b`).test(bilgi) && bilgi.includes(`versionName=${SURUM}\n`) && !/pkgFlags=\[[^\]]*DEBUGGABLE/.test(bilgi), bilgi.match(/versionCode=[^\n]*/)?.[0]);
const izinler = [...new Set([...bilgi.matchAll(/^\s+((?:android|com)\.[\w.]*permission\.[\w.]+)/gm)].map((m) => m[1]))];
sonuc("A: reklam kimliği ve kesin alarm izni yok", !izinler.some((i) => /AD_ID|EXACT_ALARM/.test(i)), izinler.map((i) => i.split(".").at(-1)).join(", "));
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
// Uygulama ana sayfayla açılır; onay, klibin altındaki ders düğmesine dokununca sorulur.
const BASLA = /^Start live lesson$/;
const KUTU = (k) => k.sinif === "android.widget.CheckBox";
const basla = await agacta(BASLA, 45);
sonuc("A: internetsiz ana sayfa çizildi", !!basla);
kare("magaza-ana");
if (basla) {
  // Android 17'de soğuk açılışın ilk anındaki dokunuş kaybolabiliyor (Müzik Hocam denemesi): insan gibi 3 sn sonra dokunulur.
  await uyu(3000);
  dokunDugum(basla);
  if (!(await agacta(KUTU, 10))) {
    not("ilk dokunuş işlenmedi, ikinci kez dokunuldu");
    dokunDugum((await agacta(BASLA, 5)) ?? basla);
    await agacta(KUTU);
  }
  await uyu(600);
  await saatOkunuyor("A, onay ekranı");
  // Kutunun kendisi 1 piksellik gizli öğedir; dokunuş çizilen karenin içine gider. İkinci kutu ekranın altında kalabilir.
  let isaretli = 0;
  for (let i = 0; i < 2; i++) {
    let k = agac().filter(KUTU)[i];
    const boy = Number(kabuk("wm", "size").match(/x(\d+)\s*$/)?.[1] ?? 2400);
    if (k && k.y1 + 40 * yogunluk > boy * 0.85) {
      kabuk("input", "swipe", "500", String(Math.round(boy * 0.7)), "500", String(Math.round(boy * 0.4)), "400");
      await uyu(900);
      k = agac().filter(KUTU)[i];
    }
    if (!k) break;
    dokun(k.x1 + 13 * yogunluk, k.y1 + 25 * yogunluk);
    isaretli++;
    await uyu(500);
  }
  sonuc("A: onay ekranı açıldı, iki kutu var", isaretli === 2, `${isaretli} kutu`);
  kare("magaza-onay");
  const kabul = await agacta(/^I agree$/, 10);
  if (kabul) dokunDugum(kabul);
  // İlk hazırlıkta kamera ve mikrofon sorulur. Küçük ekranda ikinci düğme aşağıda kalabilir.
  for (let i = 0; i < 2; i++) {
    const izin = await agacta(/permission_allow_foreground_only_button|permission_allow_button/, 12);
    if (!izin) break;
    dokunDugum(izin);
    await uyu(900);
  }
  let sec = await agacta(/^Choose another project$/, 5);
  if (!sec) {
    const boy = Number(kabuk("wm", "size").match(/x(\d+)\s*$/)?.[1] ?? 2400);
    kabuk("input", "swipe", "500", String(Math.round(boy * 0.8)), "500", String(Math.round(boy * 0.4)), "400");
    sec = await agacta(/^Choose another project$/, 5);
  }
  sonuc("A: onaydan sonra ilk dersin hazırlığı açıldı", !!sec);
  if (sec) dokunDugum(sec);
  let kesfet = await agacta(/^Ready in an hour$/, 12);
  if (!kesfet && sekmelerCizildi()) {
    // Android 16 öykünücüsündeki WebView 133, hazırlıktan dönünce erişilebilirlik ağacının yalnız kökünü veriyor (23 Ara,
    // iki koşuda da; ekran doğruydu). Chromium 158'de aynı yoldan sonra ağaç dolu. Çizildiği görüntüden okunur, kalan
    // denetimler için uygulama yeniden açılır.
    not("Keşfet çizildi, ağaç yalnız kökü verdi: uygulama yeniden açıldı");
    kare("magaza-kesfet-agacsiz");
    dene(() => kabuk("am", "force-stop", PAKET));
    await uyu(800);
    ac();
    kesfet = await agacta(/^Ready in an hour$/, 40);
  }
  sonuc("A: internetsiz Keşfet açıldı", !!kesfet);
  await uyu(1500);
  kare("magaza-kesfet");
  if (kesfet) {
    const sekmeyeBas = async (ad) => {
      const d = await agacta((k) => k.sinif === "android.widget.Button" && k.yazi === ad, 10);
      if (d) dokunDugum(d);
      await uyu(1500);
      return !!d;
    };
    await sekmeyeBas("Workshops");
    const atolye = await agacta((k) => k.sinif === "android.widget.Button" && /\b\d+ projects?\b/.test(k.yazi));
    sonuc("A: internetsiz atölyeler listelendi", !!atolye, atolye?.yazi.slice(0, 80));
    kare("magaza-atolyeler");
    if (atolye) {
      dokunDugum(atolye);
      sonuc("A: atölye sayfası açıldı", !!(await agacta(/^(All projects|Categories)/i)));
      await uyu(1000);
      kare("magaza-atolye");
      geriTusu();
      await uyu(900);
    }
    await sekmeyeBas("Discover");
    const kart = await agacta((k) => k.sinif === "android.widget.Button" && /Your first crochet square/.test(k.yazi));
    if (kart) dokunDugum(kart);
    sonuc("A: internetsiz proje açıldı", !!(await agacta(/^Materials$/)));
    sonuc("A: proje adımları okunurken ekran açık tutuluyor", await ekranAcik(true));
    await uyu(800);
    kare("magaza-proje");
    // Onayını vermiş kullanıcının soğuk açılışı: açılış ekranı kapanırken sistem saatin rengini değiştirir.
    dene(() => kabuk("am", "force-stop", PAKET));
    await uyu(800);
    ac();
    sonuc("A: ikinci açılış doğrudan Keşfet'e geldi", !!(await agacta(/^Ready in an hour$/, 40)));
    await uyu(3000);
    kare("magaza-ikinci-acilis");
    sonuc("A: Keşfet'te ekran telefonun süresine bırakıldı", await ekranAcik(false));
    await saatOkunuyor("A, ikinci açılış");
    // WebView 140'tan eskiyse sayfayı çubukların altından pencerenin payı çıkarır; zemin boyanınca o pay kaybolmamalı.
    const yer = () => agac().find((k) => gorunen(k) && k.yazi === "Ready in an hour")?.y1 ?? -1;
    const ilkYer = yer();
    for (const [ad, mod] of [["karanlık mod", "yes"], ["açık mod", "no"]]) {
      if (!/Night mode/.test(dene(() => kabuk("cmd", "uimode", "night", mod)))) continue;
      await uyu(3500);
      kare(`magaza-${mod === "yes" ? "karanlik" : "acik"}-mod`);
      await saatOkunuyor(`A, ${ad}`);
      const y = yer();
      sonuc(`A, ${ad}: sayfa yerinden oynamadı`, ilkYer > 0 && Math.abs(y - ilkYer) <= 4, `${ilkYer} → ${y}`);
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
  dinleyen = new Map();
  hatalar = [];
  constructor(ws) {
    this.bagla(ws);
  }
  bagla(ws) {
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
      } else this.dinleyen.get(x.method)?.(x.params);
    });
  }
  dinle(olay, f) {
    this.dinleyen.set(olay, f);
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
    await this.gonder("Fetch.enable", { patterns: [{ urlPattern: "*/api/durum*" }, { urlPattern: "*/api/adim*" }, { urlPattern: "*/api/davet*" }] });
    await this.gonder("Page.addScriptToEvaluateOnNewDocument", { source: KANCA });
  }
  /** Uygulamanın kendi isteği görülsün diye denetim kısa süre bırakılır. Sayfa yeniden yüklenmez, ders sürer. */
  async ekranAcik(istenen) {
    this.ws.close();
    await uyu(1500);
    const oldu = await ekranAcik(istenen);
    this.bagla(await soket());
    await this.hazirla();
    return oldu;
  }
}
async function soket() {
  for (let i = 0; i < 60; i++) {
    const pid = surec();
    if (pid) {
      dene(() => adb("forward", `tcp:${KAPI}`, `localabstract:webview_devtools_remote_${pid}`));
      const sayfalar = await fetch(`http://127.0.0.1:${KAPI}/json`).then((r) => r.json()).catch(() => []);
      const s = sayfalar.find((p) => p.type === "page" && /localhost/.test(p.url));
      if (s) {
        const ws = new WebSocket(s.webSocketDebuggerUrl);
        await new Promise((c, h) => { ws.addEventListener("open", c, { once: true }); ws.addEventListener("error", () => h(new Error("denetim bağlantısı açılmadı")), { once: true }); });
        return ws;
      }
    }
    await uyu(500);
  }
  throw new Error("WebView denetimine bağlanılamadı");
}

// Sayfa yüklenmeden: cihaz kimliği deneme önekiyle kurulur; canlı dersin iletileri, hoparlöre giden sesler, ses saati ve
// açılan kamera ile mikrofon izlenir.
const KANCA = `(() => {
  const w = window; w.__ws = []; w.__calinan = 0; w.__giden = {}; w.__iz = [];
  try {
    const k = JSON.parse(localStorage.getItem("atolyem") || "{}");
    if (!/^ci-android-/.test(k.cihaz || "")) localStorage.setItem("atolyem", JSON.stringify({ ...k, cihaz: "ci-android-" + crypto.randomUUID() }));
  } catch {}
  const A = w.WebSocket;
  w.WebSocket = class extends A {
    constructor(u, p) {
      super(u, p); w.__ws.push({ y: "ac", t: performance.now() });
      this.addEventListener("message", (e) => { try { const x = JSON.parse(e.data); w.__ws.push({ y: "al", t: performance.now(), tip: x.type, kod: x.kod }); } catch {} });
      this.addEventListener("close", (e) => w.__ws.push({ y: "kapandi", t: performance.now(), kod: e.code }));
    }
    send(d) { try { const x = JSON.parse(d); w.__giden[x.type] = (w.__giden[x.type] || 0) + 1; } catch {} return super.send(d); }
  };
  const C = w.AudioContext;
  w.AudioContext = class extends C { constructor(o) { super(o); w.__ses = this; } };
  const b = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (...a) { w.__calinan++; return b.apply(this, a); };
  const m = navigator.mediaDevices;
  if (m) { const al = m.getUserMedia.bind(m); m.getUserMedia = async (k) => { const a = await al(k); w.__iz.push(...a.getTracks()); return a; }; }
})()`;

// Sunucunun yeni cihaza verdiği yanıtın benzeri: açılış sayacı işlemesin diye istek sunucuya gitmez.
const DURUM = JSON.stringify({ ok: true, surum: "deneme", plan: "ucretsiz", donem: "tek", hak_sn: 600, kalan_sn: 600, taban_kalan_sn: 600, paket_sn: 0, servis: true, satis: false, desen: { acik: false } });
// Davet kodu da burada yanıtlanır: hem kod girme alanı görünür hem sunucuda kod açılmaz.
const DAVET = JSON.stringify({ ok: true, acik: true, sn: 600, max: 5, esik_sn: 120, kod: "DENEME", kazanilan: 0, bekleyen: 0, girdigi: null, girebilir: true });
const CANLI = process.env.CANLI !== "0";

try {
  const s = new Denetim(await soket());
  let durumIstegi = 0;
  s.dinle("Fetch.requestPaused", ({ requestId, request }) => {
    const davet = request.url.includes("/api/davet");
    if (request.url.includes("/api/adim")) {
      void s.gonder("Fetch.fulfillRequest", { requestId, responseCode: 204, responseHeaders: [{ name: "Access-Control-Allow-Origin", value: "*" }] }).catch(() => {});
      return;
    }
    if (!davet) durumIstegi++;
    const basliklar = { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store" };
    void s.gonder("Fetch.fulfillRequest", { requestId, responseCode: 200, responseHeaders: Object.entries(basliklar).map(([name, value]) => ({ name, value })), body: Buffer.from(davet ? DAVET : DURUM).toString("base64") }).catch(() => {});
  });
  await s.hazirla();
  ucak(false);
  let sunucu = null;
  for (let i = 0; i < 40 && !sunucu; i++) {
    sunucu = await s.deger(`fetch("${SUNUCU}/api/saglik", { mode: "no-cors", signal: AbortSignal.timeout(4000) }).then(() => 1).catch(() => null)`).catch(() => null);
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
  // WebView'in ekrandaki yeri: dokunuşlar gerçek parmak gibi sistemden gider.
  let yer = null;
  const DUGME = (re) => `[...document.querySelectorAll("button,a,[role=button]")].find((e) => ${re}.test((e.getAttribute("aria-label") || e.innerText).replace(/\\s+/g, " ").trim()) && e.getBoundingClientRect().width)`;
  /** Düğme yerinde durunca (iki bakışta aynı yer) ve üstünü başka bir şey örtmüyorsa ortasına dokunur. */
  const bas = async (ifade, ad, kay = null) => {
    const k = await bekle(`(() => {
      const e = ${ifade};
      if (!e || e.disabled) return null;
      e.scrollIntoView({ block: "center", behavior: "instant" });
      const r = e.getBoundingClientRect();
      const kay = ${JSON.stringify(kay)};
      const x = r.left + (kay ? kay[0] : r.width / 2), y = r.top + (kay ? kay[1] : r.height / 2);
      const onceki = window.__yer;
      window.__yer = Math.round(x) + "," + Math.round(y);
      return onceki === window.__yer && e.contains(document.elementFromPoint(x, y)) ? { x, y, o: devicePixelRatio } : null;
    })()`, 15);
    if (!k) { sonuc(`B: "${ad}" düğmesi bulundu`, false); return false; }
    yer ??= agac().find((d) => d.sinif === "android.webkit.WebView" && gorunen(d)) ?? { x1: 0, y1: 0 };
    await uyu(250);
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
  const say = (ad) => s.deger(`(window.__giden || {}).${ad} || 0`);

  // ---------- eklentiler: yayın yapısında adları ve yöntemleri duruyor mu ----------
  const eklentiler = await bekle(`(() => { const h = window.Capacitor?.PluginHeaders; return h ? Object.fromEntries(h.map((p) => [p.name, p.methods.map((m) => m.name)])) : null; })()`);
  const GEREK = {
    App: ["addListener", "getInfo", "minimizeApp"], Haptics: ["impact", "notification"], SplashScreen: ["hide"], StatusBar: ["setStyle", "setBackgroundColor"], CubukZemini: ["boya"], Ekran: ["acikTut"],
    YasSinyali: ["kontrol"], Filesystem: ["writeFile"], Share: ["share"], LocalNotifications: ["checkPermissions", "requestPermissions", "schedule", "cancel"],
    Purchases: ["configure", "getOfferings", "purchasePackage", "restorePurchases", "getCustomerInfo"],
  };
  const eksik = Object.entries(GEREK).flatMap(([p, y]) => y.filter((m) => !eklentiler?.[p]?.includes(m)).map((m) => `${p}.${m}`));
  sonuc("B: bütün eklentiler ve yöntemleri yerinde", !!eklentiler && !eksik.length, eksik.join(", ") || Object.keys(eklentiler ?? {}).join(", "));
  const cagri = (ad, ifade) => s.deger(`(async () => { const t = performance.now(); const ek = () => " (" + Math.round(performance.now() - t) + " ms)"; return Promise.race([${ifade}, new Promise((_, h) => setTimeout(() => h(new Error("zaman aşımı")), 25000))]).then((r) => "tamam " + JSON.stringify(r ?? null).slice(0, 220) + ek(), (e) => "hata " + (e?.code ?? "") + " " + String(e?.message ?? e).slice(0, 220) + ek()); })()`).catch((e) => `köprü hatası ${e.message.slice(0, 200)}`).then((r) => (not(`${ad}: ${r}`), r));
  const P = "window.Capacitor.Plugins";
  sonuc("B: App.getInfo", new RegExp(`"build":"${SURUM_KODU}"`).test(await cagri("App.getInfo", `${P}.App.getInfo()`)));
  sonuc("B: titreşim ve durum çubuğu", [await cagri("Haptics.impact", `${P}.Haptics.impact({ style: "LIGHT" })`), await cagri("StatusBar.setBackgroundColor", `${P}.StatusBar.setBackgroundColor({ color: "#FBFAF4" })`)].every((r) => r.startsWith("tamam")));
  sonuc("B: yaş sinyali yanıt veriyor", (await cagri("YasSinyali.kontrol", `${P}.YasSinyali.kontrol()`)).startsWith("tamam {"));

  // ---------- ana sayfa, ilk derste onay (dış bağlantı) ----------
  await basYazi("/^Start live lesson$/", "Start live lesson");
  await bekle(`document.querySelectorAll(".kutu input[type=checkbox]").length === 2`);
  await basYazi("/^privacy notice$/", "privacy notice");
  const dis = await onde(new RegExp(`^(?!${PAKET.replace(/\./g, "\\.")}/)[\\w.]+/`), 12);
  await uyu(2500);
  kare("dis-baglanti");
  sonuc("B: gizlilik metni tarayıcıda açıldı, uygulama açık kaldı", !!dis && !!surec(), dis);
  sonuc("B: tarayıcıdan uygulamaya dönüldü", await uygulamayaDon());
  await uyu(1200);
  for (const i of [0, 1]) await bas(`document.querySelectorAll(".kutu")[${i}]`, `${i + 1}. onay kutusu`, [13, 25]);
  sonuc("B: iki kutu işaretlendi", !!(await bekle(`[...document.querySelectorAll(".kutu input")].every((k) => k.checked)`, 5)));
  // Fotoğraftan yap ve canlı ders izinleri aşağıda ayrı ayrı denenir. Yalnız ilk hazırlıkta izin yanıtını beklet.
  await s.deger(`(() => {
    const m = navigator.mediaDevices, al = m.getUserMedia;
    m.getUserMedia = () => { m.getUserMedia = al; return new Promise(() => {}); };
  })()`);
  await basYazi("/^I agree$/", "I agree");
  await basYazi("/^Choose another project$/", "Choose another project");
  sonuc("B: Keşfet açıldı", !!(await bekle(`document.querySelector(".ekran.kesfet .kart") ? 1 : 0`)));
  sonuc("B: açılış sayacına istek gitmedi", durumIstegi > 0, `${durumIstegi} istek betikte yanıtlandı`);
  await uyu(1500);
  kare("kesfet");

  // ---------- klavye: yazı alanı ve düğmesi klavyenin üstünde, saatin altında kalmalı ----------
  const klavyede = async (ad, alan, dugmesi) => {
    const boy = await s.deger("innerHeight");
    await bas(alan, `${ad} alanı`);
    const acildi = await bekle(`visualViewport.height < ${boy} - 150 ? 1 : 0`, 25);
    await uyu(1500);
    const [a, d, olcu] = JSON.parse(await s.deger(`(() => {
      const v = visualViewport, e = document.createElement("div");
      e.style.cssText = "position:fixed;top:0;height:env(safe-area-inset-top,0px)"; document.body.append(e);
      const ust = e.getBoundingClientRect().height; e.remove();
      const yer = (e) => {
        const k = e.getBoundingClientRect(), a = Math.round(k.top - v.offsetTop), b = Math.round(k.bottom - v.offsetTop);
        return [a >= ust - 1 && b <= v.height + 1 && [k.top + 3, k.bottom - 3].every((y) => e.contains(document.elementFromPoint(k.left + k.width / 2, y))), a + "-" + b + " px"];
      };
      return JSON.stringify([yer(${alan}), yer(${dugmesi}), "sayfa ${boy} → " + innerHeight + ", görünen " + Math.round(v.height) + ", kayma " + Math.round(v.offsetTop)]);
    })()`));
    sonuc(`B, ${ad}: klavye açıkken yazı alanı görünüyor`, !!acildi && a[0], `${a[1]}; ${olcu}`);
    sonuc(`B, ${ad}: klavye açıkken düğmesi görünüyor`, !!acildi && d[0], d[1]);
    kare(`klavye-${ad}`);
    if (/mInputShown=true/.test(dene(() => kabuk("dumpsys", "input_method")))) geriTusu();
    sonuc(`B, ${ad}: klavye kapanınca sayfa eski boyuna döndü`, !!(await bekle(`innerHeight === ${boy} ? 1 : 0`, 10)));
    await uyu(600);
  };
  await basYazi("/^Account and settings$/", "Account and settings");
  await basYazi("/^I have an invite code/", "I have an invite code");
  await bekle(`document.querySelector(".yaprak .girdi") ? 1 : 0`);
  await klavyede("davet", `document.querySelector(".yaprak .girdi")`, `document.querySelector(".yaprak .kutu .dugme")`);
  await basYazi("/^Close$/", "Close");
  await uyu(600);
  await basYazi("/^Account and settings$/", "Account and settings");
  await basYazi("/^Report an inappropriate answer/", "Report an inappropriate answer or a problem");
  await bas(`document.querySelector(".yaprak [role=radio]")`, "bildirme nedeni");
  await klavyede("bildir", `document.querySelector(".yaprak textarea")`, `document.querySelector(".yaprak textarea + .dugme")`);
  await basYazi("/^Close$/", "Close");
  await uyu(600);

  // ---------- Fotoğraftan yap: kamera, ütü boncuğu deseni, galeri (fotoğraf telefonda kalır) ----------
  await basYazi("/^From a photo$/", "From a photo");
  await bas(`document.querySelector(".satir.mod")`, "Make a fuse bead pattern");
  // İzin penceresi açıkken ana ekrana çıkıp simgeden dönmek: Android isteği boş sonuçla bitirir. Capacitor bunu "izin
  // verildi" sayınca kamera izinsiz açılıyor ve uygulama çöküyordu.
  await basYazi("/^Take photo$/", "Take photo");
  const yarim = await agacta(/permission_message/, 12);
  const oncekiSurec = surec();
  kabuk("input", "keyevent", "3");
  await uyu(1500);
  dene(() => kabuk("am", "start", "-W", "-a", "android.intent.action.MAIN", "-c", "android.intent.category.LAUNCHER", "-f", "0x10200000", "-n", `${PAKET}/.MainActivity`));
  await uyu(3000);
  const yarimda = agac().some((k) => /permission_message/.test(k.kimlik));
  sonuc("B: yarıda kalan izin isteği uygulamayı kapatmadı", !!yarim && !!surec() && surec() === oncekiSurec && !/camera/i.test(ondeki()), `${ondeki()}${yarimda ? ", pencere duruyor" : ""}`);
  kare("izin-yarida");
  if (yarimda) geriTusu();
  await uyu(800);
  // İzin verilmezse nedeni yazar; bir sonraki dokunuşta Android yeniden sorar.
  await basYazi("/^Take photo$/", "Take photo");
  const verme = await agacta(/permission_deny_button/, 12);
  if (verme) dokunDugum(verme);
  sonuc("B: kamera izni verilmeyince nedeni yazıyor", !!verme && !!(await bekle(`/needs camera access/.test(document.querySelector(".bildirim")?.innerText || "")`, 6)));
  kare("izin-yok");
  await uyu(800);
  await basYazi("/^Take photo$/", "Take photo");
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
    if (tamamDugme) {
      dokunDugum(tamamDugme);
      await onde(new RegExp(`^${PAKET}/`), 10); // kamera kapanmadan basılan geri tuşu uygulamaya gider
    }
  }
  await uygulamayaDon();
  const desen = await bekle(`(() => { const o = document.querySelector(".fotograf .olcu"); return o ? o.innerText : (document.querySelector(".fotograf .hata")?.innerText ? "hata: " + document.querySelector(".fotograf .hata").innerText : 0); })()`, 12);
  // Öykünücünün kamera görüntüsü desen için fazla sade olabilir; o zaman uygulama başka fotoğraf ister.
  sonuc("B: çekilen fotoğraf uygulamaya geldi", !!desen, String(desen || ""));
  await uyu(800);
  kare("foto-geldi");
  if (await s.deger(`!!document.querySelector(".fotograf .olcu")`)) await basYazi("/^Back$/", "Back");
  await basYazi("/^Choose from library$/", "Choose from library");
  const galeri = await onde(/documentsui|photopicker|photos|gallery|providers\.media|PickActivity|PhotoPicker/i, 12);
  await uyu(1500);
  kare("galeri");
  sonuc("B: galeri seçicisi açıldı", !!galeri, galeri);
  sonuc("B: seçmeden dönülünce uygulama yerinde", (await uygulamayaDon()) && !!(await bekle(`document.querySelector(".ekran.fotograf") ? 1 : 0`, 6)));
  await uyu(600);

  // ---------- paylaşım, bildirim ----------
  const yaz = await cagri("Filesystem.writeFile", `${P}.Filesystem.writeFile({ path: "atolyem-deneme.jpg", data: (() => { const c = document.createElement("canvas"); c.width = 300; c.height = 300; const g = c.getContext("2d"); g.fillStyle = "#B6322D"; g.fillRect(0, 0, 300, 300); return c.toDataURL("image/jpeg").split(",")[1]; })(), directory: "CACHE" })`);
  await s.deger(`(async () => { window.__paylas = ""; const { uri } = await ${P}.Filesystem.writeFile({ path: "atolyem-deneme.jpg", data: btoa("deneme"), directory: "CACHE" }); void ${P}.Share.share({ text: "My Workshop", files: [uri], dialogTitle: "Share" }).then((r) => (window.__paylas = "tamam " + JSON.stringify(r ?? null)), (e) => (window.__paylas = "hata " + (e?.message ?? e))); })()`).catch((e) => not(`paylaşım: ${e.message.slice(0, 200)}`));
  const paylas = await onde(/chooser|resolver|intentresolver/i, 12);
  await uyu(1500);
  kare("paylas");
  await uygulamayaDon();
  const paylasYanit = await bekle("window.__paylas", 8);
  sonuc("B: görsel paylaşım menüsü açıldı ve vazgeçilebildi", yaz.startsWith("tamam {") && !!paylas && /cancel/i.test(String(paylasYanit)), `${paylas} ${paylasYanit}`);
  await s.deger(`(() => { window.__bildirim = ""; void ${P}.LocalNotifications.requestPermissions().then((r) => (window.__bildirim = JSON.stringify(r)), (e) => (window.__bildirim = "hata " + (e?.message ?? e))); })()`);
  if (API >= 33) await izinVer("bildirim");
  not(`bildirim izni: ${await bekle("window.__bildirim", 8)}`);
  await cagri("LocalNotifications.schedule", `${P}.LocalNotifications.schedule({ notifications: [{ id: 4999, title: "Atolyem deneme", body: "Kaldığın yeri hatırlatma", schedule: { at: new Date(Date.now() + 5000), allowWhileIdle: true }, isExactNotification: false }] })`);
  let bildirim = "";
  for (let i = 0; i < 30 && !bildirim; i++) {
    await uyu(1000);
    bildirim = dene(() => kabuk("dumpsys", "notification", "--noredact")).match(/android\.title=String \(Atolyem deneme\)/)?.[0] ?? "";
  }
  dene(() => kabuk("cmd", "statusbar", "expand-notifications"));
  await uyu(1500);
  kare("bildirim");
  dene(() => kabuk("cmd", "statusbar", "collapse"));
  sonuc("B: hatırlatma bildirimi telefona düştü", !!bildirim);
  await uyu(800);

  // ---------- proje, masa kontrolü, gerçek sunucuyla kısa canlı ders ----------
  geriTusu();
  sonuc("B: geri tuşu Keşfet'e döndü", !!(await bekle(`document.querySelector(".ekran.kesfet .kart") ? 1 : 0`, 8)));
  await bas(`document.querySelector(".ekran.kesfet .kart .eylem .dugme")`, "Make it with your teacher");
  sonuc("B: proje açıldı, fotoğrafı geldi", !!(await bekle(`document.querySelector(".ekran.proje") && [...document.images].some((i) => i.complete && i.naturalWidth > 300) ? 1 : 0`)));
  await uyu(1000);
  kare("proje");
  await bas(`document.querySelector(".ekran.proje .alt-alan .dugme")`, "Start live lesson");
  await izinVer("mikrofon", 2);
  sonuc("B: kamera görüntüsü açık", !!(await bekle(`document.querySelector(".canli video")?.videoWidth > 0`, 20)));
  await uyu(1500);
  kare("masa-kontrolu");
  /** Sayfa sistem çubuklarının altında kalmıyor: ya pencerenin payı var (WebView 140'tan eski) ya sayfa payı kendisi bilir. */
  const payVar = async (ad) => {
    const p = await s.deger(`(() => { const e = document.createElement("div"); e.style.cssText = "position:fixed;top:0;height:env(safe-area-inset-top,0px)"; document.body.append(e); const pay = e.getBoundingClientRect().height; e.remove(); return { pay, sayfa: innerHeight, ekran: screen.height }; })()`);
    sonuc(`B, ${ad}: sayfa saatin altında kalmıyor`, p.pay >= 20 || p.ekran - p.sayfa >= 40, `üst pay ${p.pay}, sayfa ${p.sayfa} / ekran ${p.ekran}`);
  };
  await payVar("masa kontrolü");
  sonuc("B, masa kontrolü: ekran açık tutuluyor", await s.ekranAcik(true));
  // WebView 140'tan önce çubuğun arkasında uygulamanın boyadığı zemin vardır; sonra kamera görüntüsü (karşıtlık görüntüye bağlı).
  if (parseInt(WEBVIEW, 10) < 140) await saatOkunuyor("B, masa kontrolü");
  else not(`masa kontrolünde saatin karşıtlığı ${saatKarsitligi().toFixed(1)} (arkası kamera görüntüsü)`);
  if (CANLI) {
    await basYazi("/^Call the teacher$/", "Call the teacher");
    sonuc("B: canlı hoca bağlandı", !!(await bekle(ws(`k.tip === "atolyem.hazir"`), 40)), await s.deger(`(document.querySelector(".canli")?.innerText || document.body.innerText).replace(/\\s+/g, " ").slice(0, 160)`));
    sonuc("B: hocanın sesi geldi ve hoparlöre verildi", !!(await bekle(`(window.__ws || []).filter((k) => k.tip === "response.output_audio.delta").length > 8 && window.__calinan > 4`, 25)), `${await s.deger("window.__calinan")} parça`);
    await uyu(2500);
    kare("canli-ders");
    not(`canlı derste saatin karşıtlığı ${saatKarsitligi().toFixed(1)} (arkası kamera görüntüsü)`);
    not(`canlı ekran: ${await s.deger(`(document.querySelector(".canli")?.innerText || "").replace(/\\s+/g, " ").slice(0, 260)`)}`);
    // Hoca susunca mikrofon sesi, ders boyunca kamera kareleri gider.
    const akiyor = async (ad, sn) => {
      const [ses0, kare0, saat0] = [await say("ses"), await say("kare"), await s.deger("window.__ses?.currentTime ?? 0")];
      const son = Date.now() + sn * 1000;
      let [ses1, kare1] = [ses0, kare0];
      while (Date.now() < son && (ses1 - ses0 < 8 || kare1 <= kare0)) {
        await uyu(500);
        [ses1, kare1] = [await say("ses"), await say("kare")];
      }
      const saat1 = await s.deger("window.__ses?.currentTime ?? 0");
      const izler = await s.deger(`window.__iz.filter((t) => t.readyState === "live").map((t) => t.kind + (t.muted ? " (susmuş)" : "")).join(", ")`);
      sonuc(`B: ${ad} mikrofon ve kamera hocaya gidiyor, ses saati ilerliyor`, ses1 - ses0 >= 8 && kare1 > kare0 && saat1 > saat0, `${ses1 - ses0} ses, ${kare1 - kare0} kare, saat +${(saat1 - saat0).toFixed(1)} sn, açık: ${izler || "yok"}`);
    };
    await akiyor("canlı derste", 25);
    sonuc("B: canlı derste ekran açık tutuluyor", await s.ekranAcik(true));
    // Başka uygulamaya bakıp 8 saniye sonra dönmek.
    kabuk("input", "keyevent", "3");
    await uyu(8000);
    ac();
    await onde(new RegExp(`^${PAKET}/`), 8);
    await akiyor("uygulamadan çıkıp dönünce", 25);
    await payVar("derse dönünce");
    kare("canli-donus");
    const once = await s.deger("window.__calinan");
    await basYazi("/^Close-up$/", "Yakından bak");
    sonuc("B: dönünce hoca yanıt veriyor", !!(await bekle(`window.__calinan > ${once} + 4`, 30)), `${(await s.deger("window.__calinan")) - once} parça`);
    // 45 saniyeden uzun çıkış: telefon uygulamayı uyutsa da dönünce kamera ve hoca kendiliğinden açılmamalı.
    const HAZIR = `(window.__ws || []).filter((k) => k.tip === "atolyem.hazir").length`;
    const hazirOnce = await s.deger(HAZIR);
    kabuk("input", "keyevent", "3");
    await uyu(55000);
    ac();
    await onde(new RegExp(`^${PAKET}/`), 8);
    sonuc("B: 55 saniye çıkınca ders duraklatıldı", !!(await bekle(`/Lesson paused/.test(document.querySelector(".ekran.son")?.innerText || "") ? 1 : 0`, 10)));
    await uyu(4000);
    const acikIz = await s.deger(`window.__iz.filter((t) => t.readyState === "live").length`);
    sonuc("B: dönünce kamera, mikrofon ve hoca kendiliğinden açılmadı", !acikIz && (await s.deger(HAZIR)) === hazirOnce, `${acikIz} açık iz, ${(await s.deger(HAZIR)) - hazirOnce} yeni bağlantı`);
    kare("duraklatildi");
    sonuc("B: duraklatılan derste ekran telefonun süresine bırakıldı", await s.ekranAcik(false));
    await basYazi("/^Continue where you left off$/", "Continue where you left off");
    sonuc("B: devam edince masa kontrolüne dönüldü", !!(await bekle(`document.querySelector(".canli video")?.videoWidth > 0`, 20)));
    await uyu(800);
  }
  await basYazi("/^End lesson$/", "End lesson");
  sonuc("B: ders kapandı, özet ekranı geldi", !!(await bekle(`document.querySelector(".ekran.son") && !document.querySelector(".canli") ? 1 : 0`, 12)));
  sonuc("B: ders bitince ekran telefonun süresine bırakıldı", await s.ekranAcik(false));
  sonuc("B: ders bitince kamera ve mikrofon kapandı", !!(await bekle(`!window.__iz.some((t) => t.readyState === "live")`, 5)));
  await uyu(1000);
  kare("ozet");
  await saatOkunuyor("B, ders sonu");
  await payVar("ders sonu");
  not(`giden: ${JSON.stringify(await s.deger("window.__giden"))}, iletiler: ${JSON.stringify(await s.deger(`(window.__ws || []).reduce((o, k) => { const a = k.y + ":" + (k.tip ?? k.kod ?? ""); o[a] = (o[a] || 0) + 1; return o; }, {})`))}`);

  // ---------- satın alma eklentisi (sahte anahtar): hata döner, uygulama kapanmaz ----------
  const rc = [await cagri("Purchases.configure", `${P}.Purchases.configure({ apiKey: "goog_DenemeAnahtariGecersiz", appUserID: "deneme-ci" })`), await cagri("Purchases.getOfferings", `${P}.Purchases.getOfferings()`), await cagri("Purchases.getCustomerInfo", `${P}.Purchases.getCustomerInfo()`)];
  sonuc("B: satın alma eklentisi kuruluyor, geçersiz anahtarda hata dönüyor", rc[0].startsWith("tamam") && rc[1].startsWith("hata") && !rc.some((r) => /zaman aşımı|köprü/.test(r)));

  // ---------- geri tuşu, arka plan ----------
  const pid = surec();
  geriTusu();
  sonuc("B: geri tuşu özetten projeye döndü", !!(await bekle(`document.querySelector(".ekran.proje") ? 1 : 0`, 8)));
  geriTusu();
  sonuc("B: geri tuşu projeden Keşfet'e döndü", !!(await bekle(`document.querySelector(".ekran.kesfet") ? 1 : 0`, 8)));
  await uyu(800);
  kare("geri-kesfet");
  geriTusu();
  await uyu(1500);
  sonuc("B: geri tuşu Keşfet'te uygulamayı küçülttü, kapatmadı", !ondeki().startsWith(PAKET) && surec() === pid);
  ac();
  await uyu(1500);
  sonuc("B: geri dönünce kaldığı yerde", surec() === pid && !!(await bekle(`document.querySelector(".ekran.kesfet") ? 1 : 0`, 8)));
  kare("donus");
  sonuc("B: sayfada hata yok", !s.hatalar.length, s.hatalar.slice(0, 4).join(" || "));
} catch (e) {
  sonuc("B: deneme sonuna kadar sürdü", false, String(e?.stack || e).slice(0, 600));
  kare("hata-ani");
}
cokmeDenetle("B");

bitir();
