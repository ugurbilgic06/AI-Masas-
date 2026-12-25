// Atölyem 2.0 mağaza metinlerinin sınırları. App Store: ad/alt başlık 30, tanıtım 170, anahtar sözcük 100 (bayt değil karakter),
// açıklama ve yenilikler 4000. Google Play: ad 30, kısa açıklama 80, sürüm notu 500 (uzun açıklama App Store'unkiyle aynı, sınırı da 4000).
// Çalıştırma: node atolyem/magaza/metin-denetle-2.0.mjs
import { readFileSync } from "node:fs";
const md = ["./surum-2.0.md", "./play-2.0.md"].map((d) => readFileSync(new URL(d, import.meta.url), "utf8")).join("\n");
const bolumler = {};
let dil = "", baslik = "";
for (const satir of md.split("\n")) {
  if (satir.startsWith("## ")) { dil = satir.slice(3).trim(); baslik = ""; continue; }
  if (satir.startsWith("### ")) { baslik = satir.slice(4).trim(); bolumler[`${dil} › ${baslik}`] = []; continue; }
  if (baslik) bolumler[`${dil} › ${baslik}`].push(satir);
}
const SINIR = { "Ad (değişmedi)": 30, Ad: 30, "Kısa açıklama": 80, "Sürüm notu": 500, "Short description": 80, "Release notes": 500, "Alt başlık": 30, "Tanıtım metni": 170, "Anahtar sözcükler": 100, "Açıklama": 4000, "Bu sürümdeki yenilikler": 4000, Name: 30, Subtitle: 30, "Promotional Text": 170, Keywords: 100, Description: 4000, "What's New": 4000 };
let hata = 0;
for (const [ad, satirlar] of Object.entries(bolumler)) {
  const metin = satirlar.join("\n").trim();
  const sinir = SINIR[ad.split(" › ")[1]];
  if (!sinir) continue;
  const n = [...metin].length;
  const ok = n <= sinir;
  if (!ok) hata++;
  console.log(`${ok ? "tamam" : "AŞIYOR"} ${String(n).padStart(4)}/${sinir} ${ad}`);
}
process.exit(hata ? 1 : 0);
