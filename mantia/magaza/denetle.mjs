// Mağaza metinlerinin uzunluk sınırlarını denetler: node magaza/denetle.mjs
import { readFileSync } from "node:fs";
const l = JSON.parse(readFileSync(new URL("./liste.en.json", import.meta.url), "utf8"));
const sinirlar = [
  ["app_store.ad", l.app_store.ad, 30],
  ["app_store.alt_baslik", l.app_store.alt_baslik, 30],
  ["app_store.tanitim_metni", l.app_store.tanitim_metni, 170],
  ["app_store.anahtar_sozcukler", l.app_store.anahtar_sozcukler, 100],
  ["app_store.aciklama", l.app_store.aciklama, 4000],
  ["app_store.inceleme_notu", l.app_store.inceleme_notu, 4000],
  ["play.baslik", l.play.baslik, 30],
  ["play.kisa_aciklama", l.play.kisa_aciklama, 80],
  ["abonelik_grubu.gorunen_ad", l.abonelik_grubu.gorunen_ad, 30],
  ...l.urunler.flatMap((u) => [
    [`${u.kimlik}.ad`, u.ad, 30],
    [`${u.kimlik}.aciklama`, u.aciklama, u.tur === "abonelik" ? 55 : 55],
    [`${u.kimlik}.referans`, u.referans, 64],
  ]),
];
let hata = 0;
for (const [ad, metin, sinir] of sinirlar) {
  const n = [...metin].length;
  const durum = n <= sinir ? "tamam" : "UZUN";
  if (n > sinir) hata++;
  console.log(`${durum.padEnd(5)} ${String(n).padStart(4)}/${sinir}  ${ad}`);
}
// Anahtar sözcükler addaki ve alt başlıktaki sözcükleri yinelemesin (Apple zaten dizinler).
const adSozcukleri = new Set(`${l.app_store.ad} ${l.app_store.alt_baslik}`.toLowerCase().split(/[^a-z]+/).filter(Boolean));
const yinelenen = l.app_store.anahtar_sozcukler.split(",").filter((k) => k.split(" ").every((s) => adSozcukleri.has(s)));
if (yinelenen.length) { hata++; console.log("YİNELENEN anahtar sözcük:", yinelenen.join(", ")); }
if (/[A-Z]/.test(l.app_store.anahtar_sozcukler)) console.log("not: anahtar sözcükler küçük harf olmalı");
// Yerel mağaza sayfaları (yerel.json): aynı sınırlar, eksik alan ve ad ile alt başlığı yineleyen anahtar sözcük.
const sade = (x) => x.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const y = JSON.parse(readFileSync(new URL("./yerel.json", import.meta.url), "utf8"));
const urunKimlikleri = l.urunler.map((u) => u.kimlik);
for (const [dil, d] of Object.entries(y.diller)) {
  const alanlar = [["ad", 30], ["alt_baslik", 30], ["tanitim_metni", 170], ["anahtar_sozcukler", 100], ["aciklama", 4000], ["yenilikler", 4000], ["play_baslik", 30], ["play_kisa", 80], ["grup_adi", 30]];
  const sorun = [];
  for (const [alan, sinir] of alanlar) {
    if (d.play === null && alan.startsWith("play_")) continue; // yalnız App Store sayfası (en-GB)
    const n = [...(d[alan] ?? "")].length;
    if (!n) sorun.push(`${alan} yok`);
    else if (n > sinir) sorun.push(`${alan} ${n}/${sinir}`);
  }
  for (const k of urunKimlikleri) {
    const u = d.urunler?.[k];
    if (!u?.ad || !u?.aciklama) sorun.push(`${k} eksik`);
    else {
      if ([...u.ad].length > 30) sorun.push(`${k}.ad ${[...u.ad].length}/30`);
      if ([...u.aciklama].length > 55) sorun.push(`${k}.aciklama ${[...u.aciklama].length}/55`);
    }
  }
  const adSoz = new Set(sade(`${d.ad} ${d.alt_baslik}`).split(/[^\p{L}\p{N}]+/u).filter(Boolean));
  const tekrar = d.anahtar_sozcukler.split(",").filter((k) => sade(k).split(" ").every((s) => adSoz.has(s)));
  if (tekrar.length) sorun.push("yinelenen anahtar sözcük: " + tekrar.join(", "));
  if (/ ,|, /.test(d.anahtar_sozcukler)) sorun.push("anahtar sözcüklerde virgül çevresinde boşluk");
  if (/\$\d/.test(d.aciklama)) sorun.push("açıklamada dolar fiyatı");
  if (sorun.length) hata++;
  console.log(`${sorun.length ? "SORUN" : "tamam"} ${dil.padEnd(3)} ad ${[...d.ad].length}/30, alt ${[...d.alt_baslik].length}/30, anahtar ${[...d.anahtar_sozcukler].length}/100, açıklama ${[...d.aciklama].length}/4000${sorun.length ? "  " + sorun.join("; ") : ""}`);
}
process.exit(hata ? 1 : 0);
