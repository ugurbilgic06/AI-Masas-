// Porsiyon: tarif `kisi` kişiliktir; kullanıcı n kişilik pişirirse miktarlar n / kisi ile çarpılır
// ve mutfakta ölçülebilir değerlere yuvarlanır. Sunucudaki şef talimatı aynı kuralı kullanır (worker.js olcekle).
//
// Ölçü sistemi: Türkçede tarifin kendi ölçüleri (su bardağı, yemek kaşığı...) yazılır. Diğer dillerde "metrik"
// (g, ml, yemek kaşığı = tbsp, çay kaşığı = tsp) ya da "abd" (cup, oz, lb, °F). Türk ölçüleri: su bardağı 200 ml,
// yemek kaşığı 15 ml, tatlı kaşığı 10 ml (2 çay kaşığı), çay kaşığı 5 ml.
import { m, tn, yerel } from "../dil/dil";
import type { Malzeme, Tarif } from "./tipler";

export type OlcuSistemi = "tr" | "metrik" | "abd";
let sistem: OlcuSistemi = "tr";
/** Uygulama açılırken bir kez (dil ve Hesap'taki seçime göre). */
export function olcuKur(s: OlcuSistemi): void {
  sistem = s;
}
export const olcuSistemi = (): OlcuSistemi => sistem;

/** Cihaz bölgesine göre varsayılan: ABD'de cup ve °F, başka yerde metrik. */
export function varsayilanOlcu(etiketler: readonly string[]): "metrik" | "abd" {
  const e = etiketler.find(Boolean) ?? "";
  return /^[a-z]{2,3}[-_](US|LR|MM)\b/i.test(e) ? "abd" : "metrik";
}

export const KISI_EN_AZ = 1;
export const KISI_EN_COK = 12;

/** Porsiyon oranı. Tarifin kişi sayısı yoksa 1. */
export function oran(p: Pick<Tarif, "kisi">, kisi: number): number {
  return p.kisi && kisi > 0 ? kisi / p.kisi : 1;
}

/** g ve ml onluğa ya da beşliğe; kaşık, bardak, litre ve kg çeyreğe; adet yarıma (3'ten sonra tama). */
export function yuvarla(x: number, birim = ""): number {
  const b = birim.toLocaleLowerCase("tr");
  if (b === "g" || b === "ml") return x >= 100 ? Math.round(x / 10) * 10 : x >= 20 ? Math.round(x / 5) * 5 : Math.max(1, Math.round(x));
  if (/kaşığı|bardağı|fincan|litre|kg/.test(b)) return Math.max(0.25, Math.round(x * 4) / 4);
  if (b === "adet" && x >= 3) return Math.round(x);
  return Math.max(0.5, Math.round(x * 2) / 2);
}

const KESIR: Record<string, string> = { "0.25": "¼", "0.5": "½", "0.75": "¾" };

/** 1.5 → "1½", 0.25 → "¼", 200 → "200". Çeyrek dışındaki küsurlar virgülle yazılır. */
export function sayiYaz(x: number): string {
  const tam = Math.floor(x + 1e-9);
  const kusur = Math.round((x - tam) * 100) / 100;
  if (!kusur) return String(tam);
  const k = KESIR[String(kusur)];
  if (k) return tam ? `${tam}${k}` : k;
  return String(Math.round(x * 100) / 100).replace(".", ",");
}

/** Malzemenin miktarı ve birimi ("4 adet", "1½ su bardağı", "200 g"). Miktar yoksa boş. Türkçe dışında seçili ölçü
 *  sistemine çevrilir ("¾ cup", "200 ml", "2 tsp"). */
export function miktarYaz(mz: Malzeme, r = 1): string {
  if (mz.miktar == null) return "";
  const x = mz.olcekleme === false || r === 1 ? mz.miktar : yuvarla(mz.miktar * r, mz.birim);
  if (sistem === "tr") return [sayiYaz(x), mz.birim].filter(Boolean).join(" ");
  return olcuCevir(x, mz.birim ?? "", sistem);
}

// Diğer dillerde birim yazıları (çevirmen notuyla; sözlükte çoğul biçimleri durur).
const B = {
  g: m("{0} g"),
  kg: m("{0} kg"),
  ml: m("{0} ml"),
  l: m("{0} l"),
  tbsp: m("{0} yemek kaşığı"),
  tsp: m("{0} çay kaşığı"),
  cup: m("{0} bardak (ABD ölçüsü, 240 ml)"),
  oz: m("{0} ons (oz)"),
  lb: m("{0} libre (lb)"),
  sayisiz: m("{0}"),
};
/** Sayılabilen birimler: dilde çoğul biçimiyle yazılır. "adet" çoğu dilde yalnız sayıdır. */
const SAYILI: Record<string, string> = {
  adet: m("{0} adet"),
  tane: m("{0} tane"),
  diş: m("{0} diş"),
  demet: m("{0} demet"),
  paket: m("{0} paket"),
  dal: m("{0} dal"),
  avuç: m("{0} avuç"),
  "parmak boyu": m("{0} parmak boyu"),
  dilim: m("{0} dilim"),
  tutam: m("{0} tutam"),
};
/** Hacim birimlerinin ml karşılığı. */
const ML: Record<string, number> = { "su bardağı": 200, "çay bardağı": 100, "yemek kaşığı": 15, "tatlı kaşığı": 10, "çay kaşığı": 5, ml: 1, litre: 1000, l: 1000 };
const GRAM: Record<string, number> = { g: 1, gr: 1, kg: 1000 };

/** Ondalığı dilin biçimiyle yazar; çeyrekler kesir işaretiyle. */
function sayiDil(x: number): string {
  const tam = Math.floor(x + 1e-9);
  const kusur = Math.round((x - tam) * 100) / 100;
  const k = KESIR[String(kusur)];
  if (!kusur) return new Intl.NumberFormat(yerel()).format(tam);
  if (k) return tam ? `${tam}${k}` : k;
  return new Intl.NumberFormat(yerel(), { maximumFractionDigits: 1 }).format(x);
}
// Birden küçük miktar tekil okunur ("½ cup", "¾ cup").
const yaz = (anahtar: string, x: number) => tn(anahtar, x > 0 && x < 1 ? 1 : x, sayiDil(x));
const ceyrek = (x: number) => Math.max(0.25, Math.round(x * 4) / 4);
const tamYuvarla = (x: number) => (x >= 100 ? Math.round(x / 10) * 10 : x >= 20 ? Math.round(x / 5) * 5 : Math.max(1, Math.round(x)));

/** Türk ölçüsündeki miktarı metrik ya da ABD ölçüsüne çevirip seçili dilde yazar. */
export function olcuCevir(x: number, birim: string, s: "metrik" | "abd"): string {
  const b = birim.trim().toLocaleLowerCase("tr");
  if (!b) return yaz(B.sayisiz, x);
  const ml = ML[b];
  const gr = GRAM[b];
  if (ml != null) {
    const toplam = x * ml;
    // Kaşıklar her iki sistemde de kaşık kalır.
    if (b === "yemek kaşığı") return yaz(B.tbsp, ceyrek(x));
    if (b === "tatlı kaşığı" || b === "çay kaşığı") return yaz(B.tsp, ceyrek(toplam / 5));
    if (s === "abd") {
      if (toplam < 45) return toplam < 15 ? yaz(B.tsp, ceyrek(toplam / 5)) : yaz(B.tbsp, ceyrek(toplam / 15));
      return yaz(B.cup, ceyrek(toplam / 240));
    }
    return toplam >= 1000 ? yaz(B.l, Math.round(toplam / 100) / 10) : yaz(B.ml, tamYuvarla(toplam));
  }
  if (gr != null) {
    const g = x * gr;
    if (s === "abd") return g >= 454 ? yaz(B.lb, ceyrek(g / 453.6)) : yaz(B.oz, g >= 112 ? Math.max(0.5, Math.round(g / 28.35 / 0.5) * 0.5) : ceyrek(g / 28.35));
    return g >= 1000 ? yaz(B.kg, Math.round(g / 100) / 10) : yaz(B.g, tamYuvarla(g));
  }
  const anahtar = SAYILI[b];
  return anahtar ? yaz(anahtar, x) : `${sayiDil(x)} ${birim}`;
}

/** Yazıdaki Celsius sıcaklıklarını Fahrenheit'a çevirir (ABD ölçüsü): fırın derecesi 25'e, iç sıcaklık 5'e yuvarlanır. */
export function sicaklikCevir(yazi: string): string {
  return yazi.replace(/(\d{2,3})\s?°\s?C\b/g, (_, c) => {
    const f = (Number(c) * 9) / 5 + 32;
    return `${Number(c) >= 120 ? Math.round(f / 25) * 25 : Math.round(f / 5) * 5} °F`;
  });
}
