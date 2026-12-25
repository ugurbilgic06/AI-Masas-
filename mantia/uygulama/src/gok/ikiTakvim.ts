// İkinizin takvimi: önümüzdeki 30 günde gökteki aynı cismin (Ay, Venüs ya da Mars) iki kişinin de Güneş, Ay ya da
// Venüs'üne açı yaptığı günler. Telefonda hesaplanır. Puan ve kesin söz yok; günün yalnız havası söylenir.

import * as A from "astronomy-engine";
import { ACILAR, cisimBoylami, type AciTuru, type Harita } from "./harita";
import { norm180, norm360, type Cisim } from "./temel";

export type OrtakHava = "kolay" | "gergin" | "karisik";
export type Dokunus = { nokta: Cisim; tur: AciTuru; uzak: number };
export type OrtakGun = {
  /** Bugünden kaç gün sonra (0 = bugün). */
  sira: number;
  /** O günün yerel gece yarısı. */
  gun: Date;
  gezen: "moon" | "venus" | "mars";
  ben: Dokunus;
  o: Dokunus;
  hava: OrtakHava;
};

export const TAKVIM_GUN = 30;
const EN_COK = 5;
/** Seçilen günler arasında en az bu kadar gün kalır: takvim yayılır, işaretler parmağa sığar. */
const ARALIK = 4;
const NOKTA_AGIRLIK: Partial<Record<Cisim, number>> = { sun: 1.2, moon: 1.1, venus: 1 };
const GEZEN_AGIRLIK = { moon: 1, venus: 1.6, mars: 1.4 };

const zor = (a: AciTuru) => a === "square" || a === "opposition";

/** Cismin o gün (gece yarısından gece yarısına) kişinin noktalarına yaptığı en yakın açı. Ay gün içinde tam açıya
 *  gelmelidir; yavaş yürüyen Venüs ve Mars'ta 1 derece pay vardır. uzak: günün ortasına göre 0-1. */
function dokunus(h: Harita, bas: number, son: number, pay: number): Dokunus | null {
  const yol = norm180(son - bas);
  const orta = bas + yol / 2;
  const yari = Math.abs(yol) / 2 + pay;
  let en: Dokunus | null = null;
  let enPuan = -1;
  for (const n of ["sun", "moon", "venus"] as const) {
    // Saat bilinmiyorsa Ay'ın yeri 13 dereceye kadar oynar: ona gün verilemez.
    if (n === "moon" && h.saatBilinmiyor) continue;
    for (const a of ACILAR)
      for (const yon of a.derece % 180 === 0 ? [1] : [1, -1]) {
        const uzak = Math.abs(norm180(h.cisimler[n].boylam + yon * a.derece - orta)) / yari;
        if (uzak > 1) continue;
        const puan = NOKTA_AGIRLIK[n]! * (1.5 - uzak);
        if (puan > enPuan) [en, enPuan] = [{ nokta: n, tur: a.tur, uzak }, puan];
      }
  }
  return en;
}

/** İki kişiye birden dokunan en çok beş gün, tarih sırasıyla. Hiç yoksa boş. */
export function ikinizinGunleri(ben: Harita, o: Harita, simdi: Date): OrtakGun[] {
  const gunler = Array.from({ length: TAKVIM_GUN + 1 }, (_, i) => new Date(simdi.getFullYear(), simdi.getMonth(), simdi.getDate() + i));
  const adaylar: (OrtakGun & { puan: number })[] = [];
  for (const gezen of ["moon", "venus", "mars"] as const) {
    const yol = gunler.map((d) => norm360(cisimBoylami(gezen, A.MakeTime(d))));
    for (let i = 0; i < TAKVIM_GUN; i++) {
      const pay = gezen === "moon" ? 0 : 1;
      const x = dokunus(ben, yol[i], yol[i + 1], pay);
      const y = x && dokunus(o, yol[i], yol[i + 1], pay);
      if (!x || !y) continue;
      const hava: OrtakHava = zor(x.tur) !== zor(y.tur) ? "karisik" : zor(x.tur) ? "gergin" : "kolay";
      // İkisine de aynı havayla dokunan gün daha çok şey söyler: öne geçer.
      const puan = (hava === "karisik" ? 1 : 1.35) * GEZEN_AGIRLIK[gezen] * (NOKTA_AGIRLIK[x.nokta]! * (1.5 - x.uzak) + NOKTA_AGIRLIK[y.nokta]! * (1.5 - y.uzak));
      adaylar.push({ sira: i, gun: gunler[i], gezen, ben: x, o: y, hava, puan });
    }
  }
  const secilen: typeof adaylar = [];
  for (const a of adaylar.sort((p, q) => q.puan - p.puan || p.sira - q.sira)) {
    if (secilen.length === EN_COK) break;
    if (secilen.every((s) => Math.abs(s.sira - a.sira) >= ARALIK)) secilen.push(a);
  }
  return secilen.sort((p, q) => p.sira - q.sira).map(({ puan: _, ...g }) => g);
}
