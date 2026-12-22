// Mantia'nın kendi tarot destesi: kartın resmi ve üstündeki sayı. Resimler pakettedir (deste/<kart kimliği>.webp,
// araclar/deste-hazirla.py hazırlar). tarot.ts'ten ayrı durur, çünkü oradaki bütün değerler çeviriye girer; Romen
// rakamları her dilde aynıdır.

import { BUYUK, DERECELER } from "./tarot";

const RESIMLER = import.meta.glob<string>("./deste/*.webp", { eager: true, query: "?url", import: "default" });

/** Kartın resminin adresi; destede olmayan bir kimlikte yoktur. */
export const kartResmi = (id: string): string | undefined => RESIMLER[`./deste/${id}.webp`];

const ROMA = ["0", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV", "XVI", "XVII", "XVIII", "XIX", "XX", "XXI"];

/** Kartın üstündeki sayı: büyük arkanada 0-XXI, sayı kartlarında I-X; saray kartlarında yoktur. */
export function kartNo(id: string): string {
  const buyuk = (BUYUK as readonly string[]).indexOf(id); // "wheel-of-fortune" takım kartı değildir
  if (buyuk >= 0) return ROMA[buyuk];
  const i = (DERECELER as readonly string[]).indexOf(id.split("-of-")[0]);
  return i >= 0 && i < 10 ? ROMA[i + 1] : "";
}
