// icerik/magaza.en.md içindeki alanların mağaza sınırlarını aşmadığını denetler.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const md = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../icerik/magaza.en.md"), "utf8");
const alan = (baslik) => {
  const m = md.split(/\n(?=#{2,3} )/).find((b) => b.startsWith("### " + baslik + "\n"));
  if (!m) throw new Error("alan yok: " + baslik);
  return m.slice(m.indexOf("\n") + 1).trim();
};
const sinir = [
  ["Name", 30], ["Subtitle", 30], ["Promotional Text", 170], ["Keywords (en-US, en-CA)", 100], ["Keywords (en-GB, en-AU)", 100],
  ["Description", 4000], ["What's New (1.2)", 4000], ["App name", 30], ["Short description", 80],
];
let hata = 0;
for (const [ad, n] of sinir) {
  const v = alan(ad);
  const uzunluk = [...v].length;
  const ok = uzunluk <= n;
  if (!ok) hata++;
  console.log(`${ok ? "ok " : "AŞIYOR"} ${ad}: ${uzunluk}/${n}`);
}
// Apple: anahtar kelimeler addaki ve alt başlıktaki sözcükleri tekrar etmesin (boşa yer).
const adSozcuk = new Set((alan("Name") + " " + alan("Subtitle")).toLowerCase().match(/[a-z]+/g));
for (const k of ["Keywords (en-US, en-CA)", "Keywords (en-GB, en-AU)"]) {
  const tekrar = alan(k).toLowerCase().split(",").flatMap((x) => x.match(/[a-z]+/g) || []).filter((s) => adSozcuk.has(s));
  if (tekrar.length) { hata++; console.log(`TEKRAR ${k}: ${tekrar.join(", ")}`); }
}
process.exit(hata ? 1 : 0);
