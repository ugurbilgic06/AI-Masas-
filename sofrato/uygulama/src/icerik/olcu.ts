// Porsiyon: tarif `kisi` kişiliktir; kullanıcı n kişilik pişirirse miktarlar n / kisi ile çarpılır
// ve mutfakta ölçülebilir değerlere yuvarlanır. Sunucudaki şef talimatı aynı kuralı kullanır (worker.js olcekle).
import type { Malzeme, Tarif } from "./tipler";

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

/** Malzemenin miktarı ve birimi ("4 adet", "1½ su bardağı", "200 g"). Miktar yoksa boş. */
export function miktarYaz(m: Malzeme, r = 1): string {
  if (m.miktar == null) return "";
  const x = m.olcekleme === false || r === 1 ? m.miktar : yuvarla(m.miktar * r, m.birim);
  return [sayiYaz(x), m.birim].filter(Boolean).join(" ");
}
