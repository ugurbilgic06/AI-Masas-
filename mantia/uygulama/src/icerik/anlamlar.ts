// Kısa, sabit anlamlar: Ay evresi, Ay burcu, kişisel gün, melek sayıları, geri gidiş, transit temaları.
// Kehanet değil, yansıtma dili ("davet eder", "iyi bir gün"). Kaynak İngilizce, t() ile çevrilir.

import { t } from "../dil/dil";
import type { AyEvresi } from "../gok/gunluk";
import type { AciTuru } from "../gok/harita";
import type { Cisim, Isaret } from "../gok/temel";
import type { MelekDeseni } from "../gok/sayi";

export const evreAdi = (e: AyEvresi) => t(e.charAt(0).toUpperCase() + e.slice(1).replace(/-/g, " "));

const EVRE: Record<AyEvresi, string> = {
  new: "A fresh start. Set one simple intention and let it grow quietly.",
  "waxing-crescent": "Momentum is building. Take the first small, practical step.",
  "first-quarter": "A moment of choice. Push gently through what resists you.",
  "waxing-gibbous": "Refine and adjust. You may be closer than it feels.",
  full: "Things come to light. Notice what's ready to be celebrated, or released.",
  "waning-gibbous": "Share what you've learned, and say thank you.",
  "last-quarter": "Clear out what no longer fits your life.",
  "waning-crescent": "Rest and reflect before the next cycle begins.",
};
export const evreAnlami = (e: AyEvresi) => t(EVRE[e]);

const AY_BURCU: Record<Isaret, string> = {
  aries: "Feelings run quick and direct. Good for starting, less so for waiting.",
  taurus: "A steadying Moon. Comfort, good food and unhurried time feel right.",
  gemini: "A chatty, curious Moon. Messages, ideas and short trips flow.",
  cancer: "A tender Moon at home in its own sign. Home and family feel important.",
  leo: "A warm, expressive Moon. Play, create and let yourself be seen.",
  virgo: "A tidy, helpful Moon. Small improvements bring real satisfaction.",
  libra: "A Moon that seeks balance. Good for talks, beauty and making peace.",
  scorpio: "An intense, private Moon. Feelings run deep; trust your instincts.",
  sagittarius: "An optimistic, restless Moon. Learn something, go somewhere, laugh.",
  capricorn: "A serious, capable Moon. Plans and responsibilities get done.",
  aquarius: "An independent, original Moon. Friends, causes and new ideas call.",
  pisces: "A dreamy, sensitive Moon. Rest, art, music and intuition are strong.",
};
export const ayBurcuAnlami = (i: Isaret) => t(AY_BURCU[i]);

const GUN: Record<number, string> = {
  1: "A day to begin something and take the lead.",
  2: "A day to listen, cooperate and be patient.",
  3: "A day to express yourself and connect.",
  4: "A day to organize and build steadily.",
  5: "A day for change, movement and a little freedom.",
  6: "A day for care, home and responsibility.",
  7: "A day for quiet thought and study.",
  8: "A day for ambition, money matters and results.",
  9: "A day to finish things and let go generously.",
};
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

const GERI: Partial<Record<Cisim, string>> = {
  mercury: "Review, revisit and double-check messages, plans and devices.",
  venus: "Reflect on love, money and what you truly value.",
  mars: "Rethink how you spend your energy; slow down conflicts.",
  jupiter: "Growth turns inward: beliefs, meaning and wisdom.",
  saturn: "Revisit commitments, limits and long-term plans.",
  uranus: "Inner change comes before outer change.",
  neptune: "Dreams and illusions come into clearer focus.",
  pluto: "Quiet, deep inner transformation.",
};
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
