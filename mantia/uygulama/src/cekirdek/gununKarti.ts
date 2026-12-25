// Günün kartı: gün ve telefon başına bir büyük arkana. Kart sunucudan gelmez, telefonun kimliğinden ve günden çıkar:
// aynı gün hep aynıdır. Deste her 22 günde bir yeniden karılır, bir turda hiçbir kart yinelenmez.

import { BUYUK } from "../okuma/tarot";

const N = BUYUK.length;

/** Yazıdan sabit tohumlu sayı üreteci (FNV-1a ve mulberry32), 0 ile 1 arası. */
function uretec(tohum: string): () => number {
  let h = 0x811c9dc5;
  for (const c of tohum) h = Math.imul(h ^ c.codePointAt(0)!, 0x01000193);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let x = Math.imul(h ^ (h >>> 15), 1 | h);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 2 ** 32;
  };
}

function karistir(cihaz: string, tur: number): string[] {
  const r = uretec(`${cihaz}:${tur}`);
  const d: string[] = [...BUYUK];
  for (let i = N - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [d[i], d[j]] = [d[j], d[i]];
  }
  return d;
}

/** gun: yerel tarih (YYYY-AA-GG). Kartların %30'u ters gelir (tarot.ts kartCek ile aynı). */
export function gununKarti(cihaz: string, gun: string): { kart: string; ters: boolean } {
  const no = Math.round(Date.parse(`${gun}T00:00:00Z`) / 864e5);
  const tur = Math.floor(no / N);
  const deste = karistir(cihaz, tur);
  // Tur değişirken dünkü kart bugün yine gelmesin.
  if (deste[0] === karistir(cihaz, tur - 1)[N - 1]) [deste[0], deste[1]] = [deste[1], deste[0]];
  return { kart: deste[no - tur * N], ters: uretec(`${cihaz}:${gun}:yon`)() < 0.3 };
}
