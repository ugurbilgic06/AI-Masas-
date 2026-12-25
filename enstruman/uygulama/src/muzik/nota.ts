// Nota adları, MIDI numarası, frekans ve sent hesapları.
// Derslerde notalar bilimsel adla yazılır (C4 = orta Do, A4 = 440 Hz). Ekranda dile göre "Do4" ya da "C4" görünür
// (Almancada Si "H" yazılır).

import { dil as seciliDil, m, t } from "../dil/dil";

export const LA4 = 440;

const HARF: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const ADLAR_HARF = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
const ADLAR_HARF_DE = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "H"];
const ADLAR_SOLFEJ = ["Do", "Do♯", "Re", "Re♯", "Mi", "Fa", "Fa♯", "Sol", "Sol♯", "La", "La♯", "Si"];

/** Nota adlandırma: "solfej" (Do Re Mi) ya da "harf" (C D E). */
export type Adlandirma = "solfej" | "harf";

/** Solfej kullanan diller (diğerlerinde harf). */
const SOLFEJ_DILLERI = new Set(["tr", "it", "fr", "es", "pt", "ro", "ru", "uk", "bg", "el", "ar", "he", "az"]);
export const varsayilanAdlandirma = (dil: string): Adlandirma => (SOLFEJ_DILLERI.has(dil) ? "solfej" : "harf");

/** "C4", "F#3", "Bb2", "C#5" → MIDI numarası (C4 = 60). Tanınmazsa null. */
export function notaMidi(ad: string): number | null {
  const m = /^([A-Ga-g])([#♯b♭]?)(-?\d)$/.exec(String(ad).trim());
  if (!m) return null;
  const degis = m[2] === "#" || m[2] === "♯" ? 1 : m[2] ? -1 : 0;
  return (parseInt(m[3], 10) + 1) * 12 + HARF[m[1].toUpperCase()] + degis;
}

export const midiFrek = (m: number): number => LA4 * 2 ** ((m - 69) / 12);
export const frekMidi = (f: number): number => 69 + 12 * Math.log2(f / LA4);
/** Perde sınıfı (0 = Do). */
export const sinif = (m: number): number => ((Math.round(m) % 12) + 12) % 12;

/** MIDI → ekrandaki ad ("Do4", "C4"). oktav false ise yalnız ad ("Do"). */
export function notaAdi(midi: number, a: Adlandirma = "solfej", oktav = true): string {
  const r = Math.round(midi);
  const ad = (a === "solfej" ? ADLAR_SOLFEJ : seciliDil() === "de" ? ADLAR_HARF_DE : ADLAR_HARF)[sinif(r)];
  return oktav ? ad + (Math.floor(r / 12) - 1) : ad;
}

/** Bilimsel addan ekrandaki ada ("C#5" → "Do♯5"). Tanınmazsa olduğu gibi döner. */
export function adCevir(bilimsel: string, a: Adlandirma = "solfej", oktav = true): string {
  const m = notaMidi(bilimsel);
  return m == null ? bilimsel : notaAdi(m, a, oktav);
}

/** İki perde arasındaki fark (sent). */
export const sentFarki = (olculenMidi: number, hedefMidi: number): number => (olculenMidi - hedefMidi) * 100;

/** Oktavı yok sayarak en yakın fark (yarım ses, -6..6): bağlamada alt tellerin oktav teli yüzünden. */
export function sinifFarki(olculenMidi: number, hedefMidi: number): number {
  let d = (olculenMidi - hedefMidi) % 12;
  if (d > 6) d -= 12;
  if (d < -6) d += 12;
  return d;
}

// ---------- akorlar ----------

export type AkorTuru = "" | "m" | "7" | "m7" | "maj7" | "sus2" | "sus4" | "dim" | "5";
export type Akor = { kok: number; tur: AkorTuru; ad: string };

export const ARALIKLAR: Record<AkorTuru, number[]> = {
  "": [0, 4, 7],
  m: [0, 3, 7],
  "7": [0, 4, 7, 10],
  m7: [0, 3, 7, 10],
  maj7: [0, 4, 7, 11],
  sus2: [0, 2, 7],
  sus4: [0, 5, 7],
  dim: [0, 3, 6],
  "5": [0, 7],
};

/** "Em", "C", "G7", "F#m", "Bbmaj7" → akor. */
export function akorCoz(ad: string): Akor | null {
  const m = /^([A-G])([#♯b♭]?)(m7|maj7|m|7|sus2|sus4|dim|5)?$/.exec(String(ad).trim());
  if (!m) return null;
  const degis = m[2] === "#" || m[2] === "♯" ? 1 : m[2] ? -1 : 0;
  return { kok: (HARF[m[1]] + degis + 12) % 12, tur: (m[3] ?? "") as AkorTuru, ad: m[0] };
}

export const akorSiniflari = (a: Akor): number[] => ARALIKLAR[a.tur].map((x) => (a.kok + x) % 12);

// Akor türlerinin adları arayüz sözlüğünden gelir (İngilizcesi major, minor...; 7, sus2, sus4 her dilde aynı).
const TUR_TR: Record<AkorTuru, string> = { "": m("majör"), m: m("minör"), "7": "7", m7: m("minör 7"), maj7: m("majör 7"), sus2: "sus2", sus4: "sus4", dim: m("eksilmiş"), "5": m("beşli") };

/** Akorun okunuşu: "Em" → "Mi minör" (solfej, Türkçe) ya da "E minor" (seçili dilin sözlüğüyle). */
export function akorOkunusu(ad: string, a: Adlandirma = "solfej", dil = "tr"): string {
  const k = akorCoz(ad);
  if (!k) return ad;
  const kok = notaAdi(k.kok + 60, a, false);
  const tur = TUR_TR[k.tur];
  // Almancada majör ve minör adı köke tireyle bağlanır: "C-Dur", "A-Moll".
  if (dil === "de" && (k.tur === "" || k.tur === "m")) return `${kok}-${t(tur)}`;
  return `${kok} ${dil === "tr" || /^(7|sus2|sus4)$/.test(tur) ? tur : t(tur)}`;
}

/** Süre dizisi ("1 1 1.5 0.5") → sayılar; eksikse 1 vuruş. */
export function sureler(metin: string | undefined, n: number): number[] {
  const s = String(metin ?? "").split(/\s+/).filter(Boolean).map(Number);
  return Array.from({ length: n }, (_, i) => (Number.isFinite(s[i]) && s[i] > 0 ? s[i] : 1));
}

/** Nota dizisi ("E4 E4 F4 - G4") → MIDI listesi; "-" sus. */
export function notalar(metin: string | undefined): (number | null)[] {
  return String(metin ?? "")
    .split(/\s+/)
    .filter(Boolean)
    .map((x) => (x === "-" ? null : notaMidi(x)));
}
