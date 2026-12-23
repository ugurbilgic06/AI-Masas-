// Yeni kullanıcının canlı hocaya ilk kez ulaşması, Play'e giden paketin kendisiyle ve Türkçe (GitHub Actions öykünücüsü:
// .github/workflows/enstruman-android-ilk.yml). İzinler önceden verilmez: mikrofon ve kamera pencereleri "Hocayı çağır"a
// basınca art arda sorulur. android-acilis.mjs'te mikrofon izni alıştırmada alınır, bu sıra orada denenmez.
// Ekran erişilebilirlik ağacından okunur (WebView denetimi yok). Üç kurulum: izin verilir; mikrofon reddedilir; kamera reddedilir.
// Gerçek sunucu ve gerçek modelle kısa ders yapar; günlük açılış sayacına kurulum başına 1 ekler.
// Kullanım: node android-ilk.mjs magaza.apk çıktı-klasörü
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, readdirSync, writeFileSync } from "node:fs";

const [, , APK, CIKTI = "cikti"] = process.argv;
const PAKET = "com.vardan.enstruman";
mkdirSync(CIKTI, { recursive: true });
const uyu = (ms) => new Promise((c) => setTimeout(c, ms));
const adb = (...a) => execFileSync("adb", a, { encoding: "utf8", maxBuffer: 64e6, timeout: 180e3 });
const kabuk = (...a) => adb("shell", ...a);
const dene = (f, yedek = "") => { try { return f(); } catch { return yedek; } };

const satirlar = [];
let kalan = 0;
let t0 = Date.now();
const yaz = (s) => { satirlar.push(s); console.log(s); };
const not = (s) => yaz(`       ${((Date.now() - t0) / 1000).toFixed(1).padStart(5)} sn  ${s}`);
const sonuc = (ad, ok, ek = "") => { if (!ok) kalan++; yaz(`${ok ? "GEÇTİ" : "KALDI"}  ${ad}${ek ? "  " + ek : ""}`); };
let kareNo = 0;
const kare = (ad) => {
  const png = dene(() => execFileSync("adb", ["exec-out", "screencap", "-p"], { maxBuffer: 64e6, timeout: 60e3 }), null);
  if (png) writeFileSync(`${CIKTI}/${String(++kareNo).padStart(2, "0")}-${ad}.png`, png);
};

const coz = (s = "") => s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
function agac() {
  for (let i = 0; i < 4; i++) {
    const r = spawnSync("adb", ["exec-out", "uiautomator", "dump", "/dev/tty"], { encoding: "utf8", timeout: 60e3, maxBuffer: 64e6 });
    const x = (r.stdout || "").match(/<\?xml[\s\S]*<\/hierarchy>/)?.[0];
    if (!x) continue;
    return [...x.matchAll(/<node ([^>]*?)\/?>/g)].map(([, o]) => {
      const al = (ad) => coz(o.match(new RegExp(`(?:^|\\s)${ad}="([^"]*)"`))?.[1]);
      const [x1, y1, x2, y2] = (al("bounds").match(/-?\d+/g) || [0, 0, 0, 0]).map(Number);
      return { yazi: `${al("text")} ${al("content-desc")}`.trim(), kimlik: al("resource-id"), x1, y1, x2, y2 };
    }).filter((d) => d.x2 > d.x1 && d.y2 > d.y1);
  }
  return [];
}
const yazilar = (a) => a.filter((k) => k.yazi).map((k) => k.yazi.replace(/\s+/g, " ").slice(0, 90));
const dokun = (d) => kabuk("input", "tap", String(Math.round((d.x1 + d.x2) / 2)), String(Math.round((d.y1 + d.y2) / 2)));
async function bul(re, sn = 25) {
  const son = Date.now() + sn * 1000;
  let a = [];
  do {
    a = agac();
    const d = a.find((k) => re.test(k.yazi) || re.test(k.kimlik));
    if (d) return d;
    // Yavaş öykünücüde sistemin kendi "yanıt vermiyor" uyarısı öne geçebilir.
    const w = a.find((k) => /isn't responding|yanıt vermiyor/.test(k.yazi)) && a.find((k) => /^(Wait|Bekle)$/.test(k.yazi));
    if (w) dokun(w);
    await uyu(300);
  } while (Date.now() < son);
  not(`bulunamadı ${re}; ekranda: ${yazilar(a).slice(0, 16).join(" | ")}`);
  return null;
}
async function bas(re, ad, sn = 25) {
  const d = await bul(re, sn);
  if (!d) { sonuc(`"${ad}" düğmesi`, false); kare(`yok-${kareNo}`); return false; }
  await uyu(500);
  dokun((await bul(re, 3)) ?? d);
  not(`dokunuldu: ${ad}`);
  return true;
}
const IZIN = /permission_allow_foreground_only_button|permission_allow_button/;
const RED = /permission_deny_button|permission_deny_and_dont_ask_again_button/;

const API = +kabuk("getprop", "ro.build.version.sdk").trim();
if (process.env.WEBVIEW) {
  const oku = () => dene(() => kabuk("dumpsys", "webviewupdate").match(/Current WebView package[^\n]*/)?.[0]);
  const once = oku();
  for (const a of readdirSync(process.env.WEBVIEW).sort()) console.log(`${a}: ${dene(() => adb("install", "-r", "-d", `${process.env.WEBVIEW}/${a}`).trim(), "KURULAMADI")}`);
  dene(() => kabuk("cmd", "webviewupdate", "set-webview-implementation", "com.google.android.webview"));
  for (let i = 0; i < 40 && oku() === once; i++) await uyu(500);
}
dene(() => kabuk("settings", "put", "global", "hide_error_dialogs", "1"));
yaz(`Android ${kabuk("getprop", "ro.build.version.release").trim()} (API ${API}), WebView ${dene(() => kabuk("dumpsys", "webviewupdate").match(/Current WebView package[^\n]*/)?.[0])}`);

/** Karşılamadan "Hocayı çağır"a kadar gider. */
async function cagirmayaKadar(ad) {
  dene(() => adb("uninstall", PAKET));
  adb("install", APK);
  if (API >= 33) dene(() => kabuk("cmd", "locale", "set-app-locales", PAKET, "--user", "0", "--locales", "tr-TR"));
  adb("logcat", "-c");
  t0 = Date.now();
  yaz(`\n==== ${ad}`);
  dene(() => kabuk("am", "start", "-W", "-n", `${PAKET}/.MainActivity`));
  if (!(await bul(/^(Başla|Start)$/, 45))) return false;
  await uyu(3000);
  if (!(await bas(/^(Başla|Start)$/, "Başla"))) return false;
  if (!(await bul(/^(Gitar|Guitar)\b/, 8))) { not("ilk dokunuş işlenmedi"); await bas(/^(Başla|Start)$/, "Başla (ikinci)"); }
  return (await bas(/^(Gitar|Guitar)\b/, "Gitar")) && (await bas(/Canlı hocayla çal|Play with the live teacher|live teacher/i, "Canlı hocayla çal")) &&
    (await bas(/^18 yaşından büyüğüm|^I'm 18 or older/, "18+ onayı")) && (await bas(/^(Hocayı çağır|Call the teacher)$/, "Hocayı çağır"));
}
/** Her yarım saniyede bir şeridin yazısı; değiştikçe yazılır. */
async function izle(sn, dur) {
  let onceki = "";
  const son = Date.now() + sn * 1000;
  while (Date.now() < son) {
    const y = yazilar(agac());
    const hap = y.filter((s) => /^(Hoca |Canlı hoca hazır|Hocayı çağır|Bağlantı|Mikrofon izni|Kamera açılamadı|Teacher |Live teacher ready|Telefon dinliyor)/.test(s)).join(" | ");
    if (hap !== onceki) { not(`ekran: ${hap || y.slice(0, 6).join(" | ")}`); onceki = hap; }
    if (dur.test(y.join("\n"))) return true;
    await uyu(300);
  }
  return false;
}
const gunluk = (ad) => {
  const g = dene(() => adb("logcat", "-d", "-v", "time")).split("\n");
  writeFileSync(`${CIKTI}/logcat-${ad}.txt`, g.slice(-4000).join("\n"));
  const c = g.filter((l) => /Capacitor\/Console|chromium.*(CONSOLE|ERROR)|cr_media|getUserMedia|AudioRecord|CameraService.*(denied|error)|FATAL|ANR in/.test(l));
  for (const l of c.slice(-14)) not(l.slice(0, 220));
};
const HOCADA = /Hoca (konuşuyor|dinliyor|düşünüyor)|Teacher is (speaking|listening|thinking)/;

// ---------- 1) izinler verilir ----------
if (await cagirmayaKadar("izinler verilir")) {
  const m = await bul(IZIN, 15);
  sonuc("mikrofon izni sistem penceresiyle soruldu", !!m);
  kare("izin-mikrofon");
  if (m) { dokun(m); not("mikrofon izni verildi"); }
  const k = await bul(IZIN, 20);
  sonuc("kamera izni sistem penceresiyle soruldu", !!k);
  kare("izin-kamera");
  if (k) { dokun(k); not("kamera izni verildi"); }
  const oldu = await izle(45, HOCADA);
  sonuc("yeni kullanıcı canlı hocaya ulaştı", oldu);
  kare("hoca");
  await uyu(6000);
  kare("hoca-2");
  if (await bul(/^(Canlı hocayı bitir|End live teacher)$/, 5)) await bas(/^(Canlı hocayı bitir|End live teacher)$/, "bitir");
  await uyu(1500);
  gunluk("izinli");
}
// ---------- 2) mikrofon reddedilir ----------
if (process.env.YALNIZ_IZIN !== "1" && (await cagirmayaKadar("mikrofon reddedilir"))) {
  const m = await bul(RED, 15);
  if (m) { dokun(m); not("mikrofon izni reddedildi"); }
  await uyu(1500);
  not(`ekran: ${yazilar(agac()).slice(0, 12).join(" | ")}`);
  kare("mikrofon-red");
  await bas(/^(Canlı hocaya sor|Ask your live teacher)$/, "Canlı hocaya sor (yeniden)", 10);
  await bas(/^(Hocayı çağır|Call the teacher)$/, "Hocayı çağır (yeniden)", 10);
  const m2 = await bul(RED, 6);
  not(`ikinci kez izin penceresi: ${m2 ? "açıldı" : "açılmadı"}`);
  kare("mikrofon-red-2");
  if (m2) { dokun(m2); await uyu(1500); not(`ekran: ${yazilar(agac()).slice(0, 12).join(" | ")}`); }
  gunluk("mikrofonsuz");
  // ---------- 3) kamera reddedilir ----------
  if (await cagirmayaKadar("kamera reddedilir")) {
    const a = await bul(IZIN, 15);
    if (a) { dokun(a); not("mikrofon izni verildi"); }
    await uyu(700);
    const r = await bul(RED, 15);
    if (r) { dokun(r); not("kamera izni reddedildi"); }
    sonuc("kamerasız da hocaya ulaşılıyor", await izle(40, HOCADA));
    kare("kamerasiz");
    if (await bul(/^(Canlı hocayı bitir|End live teacher)$/, 5)) await bas(/^(Canlı hocayı bitir|End live teacher)$/, "bitir");
    gunluk("kamerasiz");
  }
}
yaz(kalan ? `\n${kalan} denetim kaldı` : "\nbütün denetimler geçti");
writeFileSync(`${CIKTI}/sonuc.txt`, satirlar.join("\n") + "\n");
dene(() => adb("uninstall", PAKET));
process.exit(kalan ? 1 : 0);
