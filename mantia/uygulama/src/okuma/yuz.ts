// Uygulamanın çizdiği tarot kartının yüzü: sayısı ve takımı. tarot.ts'ten ayrı durur, çünkü oradaki bütün değerler
// çeviriye girer; Romen rakamları her dilde aynıdır.

import { BUYUK, DERECELER, TAKIMLAR } from "./tarot";

const ROMA = ["0", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV", "XVI", "XVII", "XVIII", "XIX", "XX", "XXI"];

/** Kartın yüzündeki sayı ve takım: büyük arkanada 0-XXI, sayı kartında I-X, saray kartında yalnız takım. */
export function kartYuzu(id: string): { no: string; takim: (typeof TAKIMLAR)[number] | null } {
  const buyuk = (BUYUK as readonly string[]).indexOf(id); // "wheel-of-fortune" takım kartı değildir
  if (buyuk >= 0) return { no: ROMA[buyuk], takim: null };
  const [derece, takim] = id.split("-of-");
  const i = (DERECELER as readonly string[]).indexOf(derece);
  return { no: i >= 0 && i < 10 ? ROMA[i + 1] : "", takim: TAKIMLAR.find((x) => x === takim) ?? null };
}
