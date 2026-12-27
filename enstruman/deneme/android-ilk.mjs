// Yeni kullanıcının canlı hocaya ilk kez ulaşması, Play'e giden paketin kendisiyle ve Türkçe (GitHub Actions öykünücüsü:
// .github/workflows/enstruman-android-ilk.yml). 1.0.0 (4)'ten beri yol: Başla, çalgı, 18+ onayı, mikrofon izni; hoca onaydan sonra
// kendiliğinden bağlanır, kamera izni ancak derste "Kamerayı aç"a basınca sorulur. Ekran erişilebilirlik ağacından okunur (WebView
// denetimi yok). İki kurulum: izinler verilir; mikrofon iki kez reddedilir, telefonun ayarından açılır, sonra kamera reddedilir.
// Gerçek sunucu ve gerçek modelle kısa ders yapar; günlük açılış ve adım sayaçlarına kurulum başına 1 ekler.
// Kullanım: node android-ilk.mjs magaza.apk çıktı-klasörü
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";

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
// Ekrandaki yazı Türkçe, Android 12 ve öncesinde uygulama dili telefondan geldiği için İngilizce.
const EN = JSON.parse(readFileSync(new URL("../uygulama/src/diller/en.json", import.meta.url), "utf8"));
const iki = (t) => [t, EN[t]].filter(Boolean).map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
const tam = (t) => new RegExp(`^(${iki(t)})$`);
const icinde = (...t) => new RegExp(t.map(iki).join("|"));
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

/** İlk açılıştan 18+ onayına kadar gider: Başla, Gitar, onay. */
async function onayaKadar(ad) {
  dene(() => adb("uninstall", PAKET));
  adb("install", APK);
  if (API >= 33) dene(() => kabuk("cmd", "locale", "set-app-locales", PAKET, "--user", "0", "--locales", "tr-TR"));
  adb("logcat", "-c");
  t0 = Date.now();
  yaz(`\n==== ${ad}`);
  dene(() => kabuk("am", "start", "-W", "-n", `${PAKET}/.MainActivity`));
  if (!(await bul(tam("Başla"), 45))) return false;
  kare("ilk-ekran");
  await uyu(3000);
  if (!(await bas(tam("Başla"), "Başla"))) return false;
  if (!(await bul(/^(Gitar|Guitar)\b/, 8))) { not("ilk dokunuş işlenmedi"); await bas(tam("Başla"), "Başla (ikinci)"); }
  if (!(await bas(/^(Gitar|Guitar)\b/, "Gitar"))) return false;
  const onay = await bul(tam("18 yaşından büyüğüm, kabul ediyorum"));
  await uyu(600);
  kare("onay");
  sonuc("çalgı seçilince onay kendiliğinden açıldı", !!onay);
  return !!onay && bas(tam("18 yaşından büyüğüm, kabul ediyorum"), "18+ onayı");
}
const SERIT = new RegExp(`^(${iki("Hoca konuşuyor")}|${iki("Hoca dinliyor")}|${iki("Hoca düşünüyor")}|${iki("Hoca bağlanıyor…")}|${iki("Hocayı çağır")}|Bağlantı|Mikrofon izni|Kamera açılamadı|Telefon dinliyor)`);
/** Her yarım saniyede bir şeridin yazısı; değiştikçe yazılır. */
async function izle(sn, dur) {
  let onceki = "";
  const son = Date.now() + sn * 1000;
  while (Date.now() < son) {
    const y = yazilar(agac());
    const hap = y.filter((s) => SERIT.test(s)).join(" | ");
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
const HOCADA = icinde("Hoca konuşuyor", "Hoca dinliyor", "Hoca düşünüyor");
const KAMERA = tam("Kamerayı aç");
const KAMERASIZ = "Kamera açılamadı. Hoca seni göremeyecek ama dinleyip yönlendirebilir.";
const IZINSIZ = "Mikrofon izni olmadan canlı hoca başlamaz. Telefonun ayarlarından izin verip tekrar dene.";
/** Dersi kapatır; hocanın ekrandaki son sözü de yazılır. */
async function bitir() {
  not(`ekran: ${yazilar(agac()).slice(0, 14).join(" | ")}`);
  if (await bul(tam("Canlı hocayı bitir"), 5)) await bas(tam("Canlı hocayı bitir"), "bitir");
  await uyu(1500);
}

// ---------- 1) izinler verilir: üç dokunuş, tek izin; kamera derste ----------
if (await onayaKadar("izinler verilir")) {
  const m = await bul(IZIN, 15);
  sonuc("mikrofon izni sistem penceresiyle soruldu", !!m);
  kare("izin-mikrofon");
  if (m) { dokun(m); not("mikrofon izni verildi"); }
  sonuc("yeni kullanıcı üç dokunuş ve tek izinle canlı hocaya ulaştı", await izle(45, HOCADA));
  kare("hoca");
  await uyu(4000);
  const a = agac();
  sonuc("kamera izni kendiliğinden sorulmadı, ders sürüyor", !a.some((d) => IZIN.test(d.kimlik)) && a.some((d) => HOCADA.test(d.yazi)));
  if (await bas(KAMERA, "Kamerayı aç", 10)) {
    const k = await bul(IZIN, 15);
    sonuc("kamera izni düğmeye basınca soruldu", !!k);
    kare("izin-kamera");
    if (k) { dokun(k); not("kamera izni verildi"); }
    sonuc("kamera açıldı", !!(await bul(tam("Duruşuma bak"), 20)));
    sonuc("ders kopmadan sürdü", await izle(15, HOCADA));
    await uyu(9000); // hoca kameraya ne diyor
    kare("kamera-acik");
  }
  await bitir();
  gunluk("izinli");
}
// ---------- 2) mikrofon iki kez reddedilir, ayardan açılır; sonra kamera reddedilir ----------
if (process.env.YALNIZ_IZIN !== "1" && (await onayaKadar("mikrofon reddedilir, ayardan açılır; kamera reddedilir"))) {
  const m = await bul(RED, 15);
  if (m) { dokun(m); not("mikrofon izni reddedildi"); }
  const kart = !!(await bul(tam(IZINSIZ), 10)), ayar = !!(await bul(tam("Ayarları aç"), 3));
  sonuc("ret: neden, 'Tekrar dene' ve 'Ayarları aç' göründü", kart && ayar && !!(await bul(tam("Tekrar dene"), 3)));
  kare("mikrofon-red");
  await bas(tam("Tekrar dene"), "Tekrar dene", 10);
  const m2 = await bul(RED, 8);
  not(`ikinci kez izin penceresi: ${m2 ? "açıldı" : "açılmadı"}`);
  if (m2) { dokun(m2); await uyu(1500); }
  // İki retten sonra Android bir daha sormaz; kalan yol telefonun ayarı.
  if (await bas(tam("Ayarları aç"), "Ayarları aç", 10)) {
    await uyu(3000);
    const on = dene(() => kabuk("dumpsys", "activity", "activities").match(/(?:topResumedActivity|mResumedActivity)[^\n]*/)?.[0]);
    sonuc("telefonun ayarı açıldı", /com\.android\.settings/.test(on || ""), on || "");
    kare("ayarlar");
    kabuk("pm", "grant", PAKET, "android.permission.RECORD_AUDIO");
    not("mikrofon izni ayardan verildi");
    kabuk("input", "keyevent", "4");
    await uyu(1500);
  }
  await bas(tam("Tekrar dene"), "Tekrar dene (izin var)", 10);
  sonuc("izin ayardan gelince hocaya ulaştı", await izle(45, HOCADA));
  if (await bas(KAMERA, "Kamerayı aç", 10)) {
    const r = await bul(RED, 15);
    if (r) { dokun(r); not("kamera izni reddedildi"); }
    sonuc("kamera reddedilince neden yazıyor", !!(await bul(tam(KAMERASIZ), 10)));
    kare("kamera-red");
    sonuc("kamerasız ders sürüyor", (await izle(15, HOCADA)) && !!(await bul(KAMERA, 5)));
  }
  await bitir();
  gunluk("mikrofonsuz");
}
yaz(kalan ? `\n${kalan} denetim kaldı` : "\nbütün denetimler geçti");
writeFileSync(`${CIKTI}/sonuc.txt`, satirlar.join("\n") + "\n");
dene(() => adb("uninstall", PAKET));
process.exit(kalan ? 1 : 0);
