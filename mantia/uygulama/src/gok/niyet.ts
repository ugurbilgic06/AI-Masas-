// Yeni ay niyetinin günleri: yeni aydan sonraki üç gün içinde yazılır, aynı ayın dolunayında (bir gün öncesi ve sonrasıyla)
// geri bakılır. Günler telefonun takvimine göredir.

import * as A from "astronomy-engine";

const GUN = 864e5;
const gunBasi = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
const gunFarki = (a: Date, b: Date) => Math.round((gunBasi(a) - gunBasi(b)) / GUN);

export type NiyetZamani = { an: "yaz" | "bak" | null; yeniAy: Date; dolunay: Date };

/** Son yeni ay ve ardından gelen dolunay; an: bugün niyet yazma ya da geri bakma günü mü. */
export function niyetZamani(simdi: Date): NiyetZamani {
  let yeniAy = A.SearchMoonPhase(0, A.MakeTime(new Date(simdi.getTime() - 31 * GUN)), 40)!.date;
  const sonraki = A.SearchMoonPhase(0, A.MakeTime(new Date(yeniAy.getTime() + GUN)), 40)!.date;
  if (sonraki <= simdi) yeniAy = sonraki;
  const dolunay = A.SearchMoonPhase(180, A.MakeTime(yeniAy), 40)!.date;
  return { an: gunFarki(simdi, yeniAy) <= 3 ? "yaz" : Math.abs(gunFarki(simdi, dolunay)) <= 1 ? "bak" : null, yeniAy, dolunay };
}

/** Saklanan niyet bu ayın mı (yeni ay anı hesapta birkaç saniye oynayabilir). */
export const buAyinMi = (ay: number | undefined, z: NiyetZamani) => ay != null && Math.abs(ay - z.yeniAy.getTime()) < 5 * GUN;

/** Ayı geçmiş ama dolunayında bakılmamış niyet: yenisi yazılırken silinmez, deftere geçer. */
export const bakilmadanGecen = <T extends { ay: number; bakildi?: boolean }>(n: T | undefined, z: NiyetZamani): T | null => (n && !n.bakildi && !buAyinMi(n.ay, z) ? n : null);
