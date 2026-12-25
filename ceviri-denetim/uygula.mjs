// duzeltmeler/<dil>.json dosyalarındaki düzeltmeleri sözlüklere işler. Sözlükteki yazı kayıttaki "eski" ile aynı
// değilse (başka biri değiştirmiş ya da çeviri işi yenilemiş) o satır atlanır ve yazılır.
// Kullanım: node ceviri-denetim/uygula.mjs [--dil=de]
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { JSON_UYGULAMALAR, KOK } from "./ortak.mjs";

const yalniz = process.argv.find((x) => x.startsWith("--dil="))?.slice(6);
const ayni = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const klasor = join(KOK, "ceviri-denetim/duzeltmeler");
let islenen = 0, yerinde = 0;
const atlanan = [];

for (const f of readdirSync(klasor).filter((x) => x.endsWith(".json"))) {
  const dil = f.slice(0, -5);
  if ((yalniz && dil !== yalniz) || dil === "tr") continue; // Türkçe metin anahtardır, kodda değişir
  const kayit = JSON.parse(readFileSync(join(klasor, f), "utf8")).duzeltme;
  const dosyalar = {};
  const ac = (yol) => (dosyalar[yol] ??= JSON.parse(readFileSync(join(KOK, yol), "utf8")));
  for (const { uygulama, anahtar, eski, yeni } of kayit) {
    let s;
    if (JSON_UYGULAMALAR[uygulama]) s = ac(`${JSON_UYGULAMALAR[uygulama]}/uygulama/src/diller/${dil}.json`);
    else if (uygulama === "sofrato/malzemeler") s = ac(`sofrato/web/diller/${dil}/malzemeler.json`);
    else continue; // Atölyem'in sözlüğü ve sunucu iletileri kod dosyasındadır, elle işlenir.
    if (ayni(s[anahtar], yeni)) yerinde++;
    else if (ayni(s[anahtar] ?? null, eski)) (s[anahtar] = yeni), islenen++;
    else atlanan.push(`${uygulama} ${dil}: ${anahtar.slice(0, 80)}`);
  }
  for (const [yol, s] of Object.entries(dosyalar)) writeFileSync(join(KOK, yol), JSON.stringify(s, null, 1) + "\n");
}
for (const x of atlanan) console.log("ATLANDI", x);
console.log(`${islenen} işlendi, ${yerinde} zaten yerinde, ${atlanan.length} atlandı`);
process.exit(atlanan.length ? 1 : 0);
