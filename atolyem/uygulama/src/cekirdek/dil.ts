// Arayüz dili. Cihaz dili Türkçeyse Türkçe (Atölyem), değilse İngilizce (Willow Workshop).
// Türkçe metin anahtardır: t("Kapat") Türkçede olduğu gibi döner, İngilizcede en.ts'teki karşılığı.
// Dil ve örgü terim sistemi (ABD/İngiltere) Hesap'tan değişir; seçim cihazda saklanır, uygulama yeniden yüklenir.
import { EN, EN_UK } from "./en";

export type Dil = "tr" | "en";
export type Sistem = "us" | "uk";

const DIL_ANAHTAR = "atolyem.dil";
const SISTEM_ANAHTAR = "atolyem.sistem";

function depoOku(k: string): string | null {
  try {
    return globalThis.localStorage?.getItem(k) ?? null;
  } catch {
    return null;
  }
}

function depoYaz(k: string, v: string) {
  try {
    globalThis.localStorage?.setItem(k, v);
  } catch {
    // depo kapalıysa seçim yalnız bu açılışta geçerli olur
  }
}

const nav = globalThis.navigator as Navigator | undefined;
/** Cihazın ilk dili, ör. "tr-TR", "en-GB". */
export const CIHAZ_DILI: string = nav?.languages?.[0] || nav?.language || "tr-TR";

export function dilBul(kayitli: string | null, cihaz: string): Dil {
  if (kayitli === "tr" || kayitli === "en") return kayitli;
  return cihaz.toLowerCase().startsWith("tr") ? "tr" : "en";
}

// ABD terimlerini kullanan bölgeler; diğer İngilizce konuşulan ülkeler İngiltere terimlerini kullanır.
// İngilizce olmayan cihaz dillerinde (İngilizce arayüz gösterilir) ABD terimleri varsayılır.
const ABD_BOLGE = new Set(["US", "CA", "PR", "PH", "VI", "GU", "AS", "MP", "UM"]);

export function sistemBul(kayitli: string | null, cihaz: string): Sistem {
  if (kayitli === "us" || kayitli === "uk") return kayitli;
  const [dil = "", bolge = ""] = cihaz.split(/[-_]/);
  if (dil.toLowerCase() !== "en" || !bolge) return "us";
  return ABD_BOLGE.has(bolge.toUpperCase()) ? "us" : "uk";
}

export const DIL: Dil = dilBul(depoOku(DIL_ANAHTAR), CIHAZ_DILI);
export const SISTEM: Sistem = sistemBul(depoOku(SISTEM_ANAHTAR), CIHAZ_DILI);
export const INGILIZCE = DIL === "en";
/** Tarih, saat ve sayı biçimi için yerel ayar. */
export const YEREL = DIL === "tr" ? "tr-TR" : SISTEM === "uk" ? "en-GB" : "en-US";
/** Sunucuya giden katalog ve hoca dili: tr, en-US ya da en-GB. */
export const ICERIK_DILI = DIL === "tr" ? "tr" : SISTEM === "uk" ? "en-GB" : "en-US";
export const MARKA = DIL === "tr" ? "Atölyem" : "Willow Workshop";

export function dilSec(d: Dil) {
  if (d === DIL) return;
  depoYaz(DIL_ANAHTAR, d);
  globalThis.location?.reload();
}

export function sistemSec(s: Sistem) {
  if (s === SISTEM) return;
  depoYaz(SISTEM_ANAHTAR, s);
  globalThis.location?.reload();
}

type Deger = string | number;

function doldur(s: string, d?: Record<string, Deger>): string {
  return d ? s.replace(/\{(\w+)\}/g, (m, k: string) => (k in d ? String(d[k]) : m)) : s;
}

/** Türkçe metni arayüz diline çevirir; {ad} yer tutucuları doldurulur. Karşılığı yoksa Türkçe kalır. */
// İngiltere terimlerinde ilmek adları değişir (ABD sc = İngiltere dc); önce EN_UK'ye bakılır.
function karsilik(tr: string) {
  return (SISTEM === "uk" && EN_UK[tr]) || EN[tr];
}

export function t(tr: string, d?: Record<string, Deger>): string {
  if (DIL === "tr") return doldur(tr, d);
  const k = karsilik(tr);
  return doldur(typeof k === "string" ? k : k ? k.other : tr, d);
}

/** Sayıya bağlı metin: İngilizcede tekil/çoğul seçilir ({n} sayıdır). Türkçede sayıdan sonra isim tekil kalır. */
export function tn(n: number, tr: string, d?: Record<string, Deger>): string {
  const v = { n, ...d };
  if (DIL === "tr") return doldur(tr, v);
  const k = karsilik(tr);
  return doldur(typeof k === "string" ? k : k ? (n === 1 ? k.one : k.other) : tr, v);
}

/** Katalogdaki seviye ve tür kodlarının (Başlangıç, Orta, İleri) ekrandaki adı. */
export const seviyeAdi = (s?: string) => (s ? t(s) : "");
