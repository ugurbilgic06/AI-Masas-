// Bugün ekranının sabit anlamları: Ay evresi, Ay burcu, kişisel gün ve geri gidiş (sözleri sozler.ts'te), melek
// sayıları, transit temaları. Kehanet değil. Kaynak İngilizce, t() ile çevrilir.

import { t } from "../dil/dil";
import type { AyEvresi } from "../gok/gunluk";
import type { AciTuru } from "../gok/harita";
import type { Cisim, Isaret } from "../gok/temel";
import type { MelekDeseni } from "../gok/sayi";
import { AY_BURCU, EVRE, GERI, GUN } from "./sozler";

/** Ay evresinin adı. "New" ve "Full" tek başına çevrilince anlamını yitirir (Türkçede "Yeni"), o ikisi tam adıyla yazılır. */
export const evreAdi = (e: AyEvresi) =>
  e === "new" ? t("New Moon") : e === "full" ? t("Full Moon") : t(e.charAt(0).toUpperCase() + e.slice(1).replace(/-/g, " "));

export const evreAnlami = (e: AyEvresi) => t(EVRE[e]);

export const ayBurcuAnlami = (i: Isaret) => t(AY_BURCU[i]);

export const kisiselGunAnlami = (n: number) => t(GUN[n] ?? GUN[9]);

const MELEK: Record<number, string> = {
  1: "new beginnings, focus and believing in your ideas",
  2: "balance, partnership and trust in timing",
  3: "creativity, joy and self-expression",
  4: "stability, support and steady work",
  5: "change on the way and the freedom it brings",
  6: "home, care and finding harmony",
  7: "insight, learning and inner wisdom",
  8: "abundance, confidence and personal power",
  9: "completion, compassion and closing a chapter",
};
const DESEN: Record<MelekDeseni, string> = {
  repeating: "Repeating numbers are said to amplify the message of their digit.",
  mirror: "Mirror numbers are read as a pause for reflection.",
  sequence: "Sequences like 1234 are read as steps moving forward.",
  mixed: "Mixed numbers are read through their reduced root.",
};
/** Melek sayısının popüler okuması: tekrar eden desende rakamın kendisi, değilse kök sayı. */
export function melekAnlami(sayi: string, desen: MelekDeseni, kok: number): { anahtar: number; anlam: string; desen: string } {
  const anahtar = desen === "repeating" && /^(\d)\1+$/.test(sayi) && sayi[0] !== "0" ? +sayi[0] : kok || 9;
  return { anahtar, anlam: t(MELEK[anahtar] ?? MELEK[9]), desen: t(DESEN[desen]) };
}

export const geriAnlami = (c: Cisim) => t(GERI[c] ?? "");

const ACI_FIIL: Record<AciTuru, string> = {
  conjunction: "{0} meets your {1}",
  sextile: "{0} opens a door for your {1}",
  square: "{0} challenges your {1}",
  trine: "{0} flows easily with your {1}",
  opposition: "{0} pulls against your {1}",
};
const TEMA: Record<string, string> = {
  sun: "identity and vitality",
  moon: "feelings and home life",
  mercury: "thinking and conversations",
  venus: "love, pleasure and money",
  mars: "drive and courage",
  jupiter: "growth and luck",
  saturn: "structure and responsibility",
  uranus: "freedom and surprises",
  neptune: "dreams and intuition",
  pluto: "power and transformation",
  asc: "how you come across",
  mc: "career and direction",
};
export const cisimAdi = (c: Cisim | "asc" | "mc") => (c === "asc" ? t("Ascendant") : c === "mc" ? t("Midheaven") : c === "node" ? t("North Node") : t(c.charAt(0).toUpperCase() + c.slice(1)));

/** "Saturn challenges your Sun" ve tema ("identity and vitality"). */
export function transitCumlesi(transit: Cisim, natal: Cisim | "asc" | "mc", tur: AciTuru): { baslik: string; tema: string } {
  return { baslik: t(ACI_FIIL[tur], cisimAdi(transit), cisimAdi(natal)), tema: t(TEMA[natal] ?? "") };
}

export const aciAdi = (a: AciTuru) => t(a.charAt(0).toUpperCase() + a.slice(1));
