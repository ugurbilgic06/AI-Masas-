// Ders dosyaları değişince çalıştır: node enstruman/araclar/ders-listesi.mjs
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";

const dizin = new URL("../uretim/dersler/", import.meta.url);
const liste = {};
for (const ad of readdirSync(dizin).filter((ad) => ad.endsWith(".json")).sort()) {
  const id = ad.slice(0, -5);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) || id.length > 40) throw Error(ad);
  const metin = readFileSync(new URL(ad, dizin), "utf8");
  const { dersler } = JSON.parse(metin);
  if (!dersler?.length || !dersler.every((d, i) => d.enstruman === id && d.id === id + "-" + (i + 1) && d.sira === i + 1 && d.adimlar?.length))
    throw Error(ad + " dersleri veya sırası geçersiz");
  liste[id] = createHash("sha256").update(metin).digest("hex").slice(0, 16);
}
writeFileSync(new URL("../ders-listesi.json", dizin), JSON.stringify(liste, null, 2) + "\n");
