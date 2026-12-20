// Hocanın İngilizce metinlerini dener: iki terim sisteminde talimat üretir, araç adlarının ve
// parametrelerinin Türkçe sunucuyla aynı olduğunu, diğer sistemin terimlerinin karışmadığını denetler.
// Kullanım (depo kökünden): node atolyem/global/araclar/hoca-en-dene.mjs [--yaz]
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as en from "../icerik/hoca-en.mjs";

const kok = join(dirname(fileURLToPath(import.meta.url)), "..");
const hatalar = [];
const worker = readFileSync(join(kok, "../sunucu/worker.js"), "utf8");

// Araçlar: Türkçe sunucudaki ad ve parametrelerle birebir aynı olmalı.
const trAraclar = [...worker.matchAll(/name: "(\w+)",\s*description: "[^"]*",\s*parameters: (\{[^\n]*\}),\n/g)].map((m) => ({ ad: m[1], param: [...m[2].matchAll(/(\w+): \{ type: "(\w+)"/g)].map((p) => p[1] + ":" + p[2]).join(",") }));
const enAraclar = en.ARACLAR.map((a) => ({ ad: a.name, param: Object.entries(a.parameters.properties).map(([k, v]) => k + ":" + v.type).join(",") }));
if (JSON.stringify(trAraclar) !== JSON.stringify(enAraclar)) hatalar.push(`araçlar farklı:\n  tr ${JSON.stringify(trAraclar)}\n  en ${JSON.stringify(enAraclar)}`);

const yasak = {
  us: [/half treble/i, /double treble/i, /yarn round hook/i, /stocking stitch/i, /cast off/i, /\btension\b/i, /\b(htr|dtr|yrh)\b/],
  uk: [/single crochet/i, /half double/i, /yarn over/i, /stockinette/i, /bind off/i, /\bgauge\b/i, /\b(sc|hdc|yo)\b/],
};
const ornekler = {};
for (const [dil, sistem] of [["en-US", "us"], ["en-GB", "uk"]]) {
  const katalog = JSON.parse(readFileSync(join(kok, `icerik/projeler.${dil}.json`), "utf8"));
  for (const proje of katalog.projeler) {
    for (const devam of [false, true]) {
      const m = en.talimat({ ...proje, desen: devam }, 1, devam, sistem);
      if (/\$\{|undefined|null/.test(m)) hatalar.push(`${dil} ${proje.id}: boş alan`);
      if (/[çğışöüÇĞİŞÖÜ]/.test(m)) hatalar.push(`${dil} ${proje.id}: Türkçe karakter`);
      // Sistem listesi ve çeviri satırı diğer sistemin adlarını bilerek anar; onları çıkarıp denetle.
      const govde = m.split("\n").filter((s) => !/^- (This user follows|Never mix)/.test(s)).join("\n");
      for (const r of yasak[sistem]) if (r.test(govde)) hatalar.push(`${dil} ${proje.id}: diğer sistemin terimi ${r}`);
      if (m.length > 9000) hatalar.push(`${dil} ${proje.id}: talimat çok uzun (${m.length})`);
      if (proje.id === "tig-bardak-alti" && !devam) ornekler[dil] = m;
    }
  }
  const d = en.desenTalimat(sistem);
  if (/\$\{|undefined/.test(d)) hatalar.push(`${dil}: desen talimatında boş alan`);
  for (const kod of ["Başlangıç", "Orta", "İleri", "tig", "sis", "amigurumi", "diger"]) if (!d.includes(kod)) hatalar.push(`${dil}: desen talimatında ${kod} kodu yok`);
}
for (const k of ["SELAM", "PROJE_BITTI", "YAKIN_ISTENDI"]) if (!en[k] || /[çğışöü]/.test(en[k])) hatalar.push(`${k} eksik ya da Türkçe`);
const p = JSON.parse(readFileSync(join(kok, "icerik/projeler.en-US.json"), "utf8")).projeler[0];
for (const s of [en.yakinFoto(p, 0), en.isimeBak(p, 7), en.adimaGectim(p, 3), en.adimMetni(p, 99)]) if (/undefined|\$\{/.test(s)) hatalar.push("ders içi istek metninde boş alan");
if (!/AI teacher/.test(en.SELAM)) hatalar.push("selamlamada yapay zekâ beyanı yok");

if (hatalar.length) { console.error("HATA:\n- " + hatalar.join("\n- ")); process.exit(1); }
console.log(`Tamam: ${en.ARACLAR.length} araç Türkçeyle aynı, 9 projede 2 sistem × 2 kip talimat temiz.`);
console.log(`Talimat uzunluğu (bardak altı): en-US ${ornekler["en-US"].length}, en-GB ${ornekler["en-GB"].length} karakter.`);
if (process.argv.includes("--yaz")) console.log("\n" + ornekler["en-GB"]);
