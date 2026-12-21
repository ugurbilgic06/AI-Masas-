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
process.exit(hata ? 1 : 0);
