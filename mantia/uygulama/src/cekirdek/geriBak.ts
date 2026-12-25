// "Okumana geri bak" hatırlatmasının saf hesapları: zamanı, bildirim numarası ve günü gelen kayıtlar.

import type { DefterKaydi } from "./depo";

export type GeriBakSuresi = "hafta" | "ay";

/** Hatırlatma bildirimlerinin ilk numarası. Her kaydın kendi numarası olur; defterde en çok 300 kayıt durur, numaralar
 *  öteki bildirimlerin (platform.ts: 4101, 5200-5299, 6100-6106) uzağında kalır. */
export const GERI_BAK_ID = 7000;

/** Bir hafta ya da bir ay sonra, aynı saatte; gece rahatsız etmeden (10.00-20.00). Ayın 31'i kısa ayda ayın son gününe düşer. */
export function geriBakZamani(sure: GeriBakSuresi, simdi: Date): Date {
  const z = new Date(simdi);
  if (sure === "hafta") z.setDate(z.getDate() + 7);
  else {
    const gun = z.getDate();
    z.setDate(1);
    z.setMonth(z.getMonth() + 1);
    z.setDate(Math.min(gun, new Date(z.getFullYear(), z.getMonth() + 1, 0).getDate()));
  }
  z.setSeconds(0, 0);
  if (z.getHours() < 10) z.setHours(10, 0);
  else if (z.getHours() >= 20) z.setHours(20, 0);
  return z;
}

/** Kullanılmayan en küçük bildirim numarası. */
export function bosNo(defter: DefterKaydi[]): number {
  const dolu = new Set(defter.map((k) => k.geriBak?.no));
  let no = GERI_BAK_ID;
  while (dolu.has(no)) no++;
  return no;
}

export const gunuGeldi = (k: DefterKaydi, simdi: number) => !!k.geriBak && k.geriBak.t <= simdi;

/** Geri bakma zamanı gelen kayıtlar, en eski hatırlatma başta. */
export const gunuGelenler = (defter: DefterKaydi[], simdi: number) =>
  defter.filter((k) => gunuGeldi(k, simdi)).sort((a, b) => a.geriBak!.t - b.geriBak!.t);
