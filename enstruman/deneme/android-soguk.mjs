// Android'de soğuk açılış: Play'e giden paket ilk kez açılırken ana iş parçacığı ne kadar ve nerede takılıyor?
// (.github/workflows/enstruman-android-soguk.yml). Her turda uygulama verisi silinip internetsiz açılır. Yazılanlar: ilk
// ekranın ve karşılamanın süresi, 200 ms'yi aşan ana iş parçacığı işleri, "yanıt vermiyor" (ANR) kaydı; ilk turda ana iş
// parçacığının yığını 0,7 saniyede bir örneklenir. Kullanım: node android-soguk.mjs magaza.apk çıktı-klasörü (TUR=6, WEBVIEW=klasör)
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, readdirSync, writeFileSync } from "node:fs";

const [, , APK, CIKTI = "cikti"] = process.argv;
const PAKET = "com.vardan.enstruman";
const TUR = +(process.env.TUR || 6);
mkdirSync(CIKTI, { recursive: true });
const uyu = (ms) => new Promise((c) => setTimeout(c, ms));
const adb = (...a) => execFileSync("adb", a, { encoding: "utf8", maxBuffer: 128e6, timeout: 180e3 });
const kabuk = (...a) => adb("shell", ...a);
const dene = (f, yedek = "") => { try { return f(); } catch { return yedek; } };
const satirlar = [];
const yaz = (s) => { satirlar.push(s); console.log(s); };

const webview = () => dene(() => kabuk("dumpsys", "webviewupdate").match(/Current WebView package[^\n]*/)?.[0]);
if (process.env.WEBVIEW) {
  const once = webview();
  for (const a of readdirSync(process.env.WEBVIEW).sort()) dene(() => adb("install", "-r", "-d", `${process.env.WEBVIEW}/${a}`));
  dene(() => kabuk("cmd", "webviewupdate", "set-webview-implementation", "com.google.android.webview"));
  for (let i = 0; i < 40 && webview() === once; i++) await uyu(500);
}
dene(() => kabuk("settings", "put", "global", "hide_error_dialogs", "1"));
yaz(`Android API ${kabuk("getprop", "ro.build.version.sdk").trim()}, ${webview()}, çekirdek ${kabuk("nproc").trim()}`);
yaz(dene(() => adb("root")).trim());
adb("wait-for-device");
await uyu(2000);
dene(() => { for (const ag of ["wifi", "data"]) kabuk("svc", ag, "disable"); });
adb("install", APK);
const uid = kabuk("dumpsys", "package", PAKET).match(/(?:userId|appId)=(\d+)/)?.[1];
kabuk("setprop", `log.looper.${uid}.main.slow`, "200");
kabuk("rm -rf /data/anr/*");

let sonAgac = "";
const karsilamada = () => {
  const r = spawnSync("adb", ["exec-out", "uiautomator", "dump", "/dev/tty"], { encoding: "utf8", timeout: 60e3, maxBuffer: 64e6 });
  sonAgac = (r.stdout || "") + (r.stderr || "");
  return /(?:text|content-desc)="\s*Start\s*"/.test(sonAgac);
};
const gorunen = () => [...sonAgac.matchAll(/(?:text|content-desc)="([^"]+)"/g)].map((m) => JSON.stringify(m[1].slice(0, 40))).slice(0, 12).join(" ") || sonAgac.slice(0, 200);
/** Yığın dosyasından yalnız ana iş parçacığı: durumu ve üstteki satırları. */
const anaYigin = (d) => {
  const b = d.match(/"main" prio=[\s\S]*?\n\n/)?.[0] ?? "";
  const durum = b.match(/tid=1 (\w+)/)?.[1] ?? "?";
  const kare = [...b.matchAll(/^\s+(?:at|native: #\d+ pc \S+)\s+(.*)$/gm)].map((m) => m[1].replace(/\s+/g, " ").slice(0, 130));
  return { durum, kare };
};

let anrSay = 0;
for (let tur = 1; tur <= TUR; tur++) {
  kabuk("am", "force-stop", PAKET);
  kabuk("pm", "clear", PAKET);
  adb("logcat", "-c");
  const yuk = kabuk("cat", "/proc/loadavg").trim();
  const t0 = Date.now();
  kabuk("am", "start", "-n", `${PAKET}/.MainActivity`);
  const ornekler = [];
  if (tur === 1)
    for (let i = 0; i < 12; i++) {
      const pid = dene(() => kabuk("pidof", PAKET).trim().split(/\s+/)[0]);
      if (pid) { dene(() => kabuk("kill", "-3", pid)); ornekler.push(Date.now() - t0); }
      await uyu(700);
    }
  let karsilama = 0;
  while (Date.now() - t0 < 45_000 && !karsilama) {
    if (karsilamada()) karsilama = Date.now() - t0;
    else await uyu(500);
  }
  if (!karsilama) {
    yaz(`   karşılama bulunamadı; görünen: ${gorunen()}`);
    writeFileSync(`${CIKTI}/tur-${tur}.png`, execFileSync("adb", ["exec-out", "screencap", "-p"], { maxBuffer: 64e6 }));
  }
  await uyu(1000);
  const g = dene(() => adb("logcat", "-d", "-v", "time"));
  const ilk = g.match(/Displayed com\.vardan\.enstruman\/\.MainActivity[^\n]*/)?.[0].replace(/.*MainActivity[^+]*/, "");
  const yavas = g.split("\n").filter((l) => /Looper.*Slow (dispatch|delivery) took \d+ms main/.test(l)).map((l) => l.replace(/^.*?Looper\s*\(\s*\d+\):\s*/, ""));
  const atlanan = [...g.matchAll(/Choreographer\(\s*\d+\): Skipped (\d+) frames/g)].map((m) => m[1]);
  const anr = g.split("\n").filter((l) => l.includes(`ANR in ${PAKET}`));
  if (anr.length) anrSay++;
  yaz(`\ntur ${tur}: yük ${yuk.split(" ").slice(0, 2).join(" ")} | ilk ekran ${ilk ?? "?"} | karşılama ${karsilama ? (karsilama / 1000).toFixed(1) + " sn" : "GELMEDİ"} | atlanan kare ${atlanan.join(",") || "yok"}${anr.length ? " | ANR" : ""}`);
  for (const l of yavas.slice(0, 12)) yaz(`   ${l.slice(0, 210)}`);
  for (const l of anr) yaz(`   ${l.slice(0, 260)}`);
  if (tur === 1) {
    const dosyalar = dene(() => kabuk("ls -tr /data/anr")).split("\n").map((d) => d.trim()).filter(Boolean);
    dosyalar.forEach((d, i) => {
      const y = anaYigin(dene(() => kabuk("cat", `/data/anr/${d}`)));
      yaz(`   ${d} (${ornekler[i] ?? "?"} ms) ${y.durum}: ${y.kare.slice(0, 7).join(" < ")}`);
    });
  }
  if (anr.length) {
    const d = dene(() => kabuk("ls -t /data/anr | head -1")).trim();
    writeFileSync(`${CIKTI}/anr-${tur}.txt`, dene(() => kabuk("cat", `/data/anr/${d}`)));
    writeFileSync(`${CIKTI}/anr-${tur}-gunluk.txt`, g.slice(-400_000));
    yaz(`   ANR yığını: ${anaYigin(dene(() => kabuk("cat", `/data/anr/${d}`))).kare.slice(0, 25).join("\n      < ")}`);
    yaz(`   ${(g.match(/Load: [^\n]*/)?.[0] ?? "").trim()}`);
  }
}
yaz(`\n${TUR} soğuk açılışta ${anrSay} ANR`);
writeFileSync(`${CIKTI}/sonuc.txt`, satirlar.join("\n") + "\n");
