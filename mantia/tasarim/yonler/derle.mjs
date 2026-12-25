// Tasarım yönlerinin taslakları: kaynak/<yön>.html içindeki {{font:...}}, {{resim:...}} ve {{ortak}} yerlerine dosyaların
// kendisi konur, çıktı internetsiz açılan tek dosyadır. Yazı tipleri OFL (Fontsource); resimler depodaki deneme girdileri ve
// Mantia'nın kendi destesi. Çalıştırma: node derle.mjs <font klasörü (node_modules)> <çıktı klasörü> [--cek]
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { join } from "node:path";
const BURASI = new URL(".", import.meta.url).pathname;
const MANTIA = join(BURASI, "../..");
const [fontlar, cikti, cek] = process.argv.slice(2);
if (!fontlar || !cikti) throw new Error("Kullanım: node derle.mjs <node_modules> <çıktı> [--cek]");
mkdirSync(cikti, { recursive: true });
const b64 = (tur, veri) => `data:${tur};base64,${Buffer.from(veri).toString("base64")}`;
const resim = (ad) => {
  const [yer, boy] = ad.split("@");
  const kaynak = yer.startsWith("deste/") ? join(MANTIA, "uygulama/src/okuma", `${yer}.webp`) : join(MANTIA, "deneme/girdi", `${yer}.jpg`);
  return b64("image/jpeg", execFileSync("convert", [kaynak, "-resize", boy, "-quality", "82", "jpg:-"], { maxBuffer: 1e8 }));
};
const ortak = readFileSync(join(BURASI, "kaynak/ortak.html"), "utf8");
const yonler = readdirSync(join(BURASI, "kaynak")).filter((f) => f !== "ortak.html").map((f) => f.replace(".html", ""));
for (const y of yonler) {
  const html = readFileSync(join(BURASI, "kaynak", `${y}.html`), "utf8")
    .replace("{{ortak}}", ortak)
    .replace("{{isaret}}", () => b64("font/woff2", readFileSync(join(MANTIA, "uygulama/src/tasarim/burc-isaretleri.woff2"))))
    .replace(/\{\{font:([^}]+)\}\}/g, (_, f) => b64("font/woff2", readFileSync(join(fontlar, f))))
    .replace(/\{\{resim:([^}]+)\}\}/g, (_, r) => resim(r));
  writeFileSync(join(cikti, `${y}.html`), html);
}
if (cek) {
  const { chromium } = createRequire("/opt/")("playwright");
  const b = await chromium.launch();
  await Promise.all(yonler.map(async (y) => {
    const s = await b.newPage({ viewport: { width: 1290, height: 960 }, deviceScaleFactor: 2 });
    s.on("pageerror", (e) => console.log(y, e.message));
    for (const g of ["acik", "koyu"]) {
      await s.goto(`file://${cikti}/${y}.html#${g}`);
      await s.reload();
      await s.addStyleTag({ content: "#gor{display:none}" });
      await s.evaluate(() => document.fonts.ready);
      await s.waitForTimeout(300);
      for (const e of ["ana", "okuma", "sonuc"]) await s.locator(`#${e}`).screenshot({ path: `${cikti}/${y}-${g}-${e}.png` });
      // Taşma: telefonun içinden dışarı çıkan yazı var mı.
      console.log(y, g, await s.evaluate(() => [...document.querySelectorAll(".telefon")].map((t) => `${t.id} ${t.scrollWidth}x${t.scrollHeight}`).join(" ")));
    }
  }));
  await b.close();
}
