// Vedik (Hint, yıldızsal) astroloji: Lahiri ayanamsası, yıldızsal burçlar, nakşatralar (27 Ay konağı)
// ve Vimşottari daşaları (Ay'ın nakşatrasından başlayan 120 yıllık gezegen dönemleri).

import * as A from "astronomy-engine";
import { isaretBul, norm360, type Isaret } from "./temel";

/** Lahiri (Çitrapakşa) ayanamsası, derece. 1956-03-21'deki tanım değerinden IAU 2006 genel presesyonla. */
export function lahiri(an: Date | A.AstroTime): number {
  const t = an instanceof Date ? A.MakeTime(an) : an;
  const T = t.tt / 36525;
  return 23.857056 + (5028.796195 * T + 1.1054348 * T * T) / 3600;
}

export const yildizsal = (tropikal: number, an: Date | A.AstroTime) => norm360(tropikal - lahiri(an));

export const NAKSATRALAR = [
  "Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra", "Punarvasu", "Pushya", "Ashlesha",
  "Magha", "Purva Phalguni", "Uttara Phalguni", "Hasta", "Chitra", "Swati", "Vishakha", "Anuradha", "Jyeshtha",
  "Mula", "Purva Ashadha", "Uttara Ashadha", "Shravana", "Dhanishta", "Shatabhisha", "Purva Bhadrapada", "Uttara Bhadrapada", "Revati",
] as const;

/** Daşa efendileri ve yılları (Ketu'dan başlar; Aşvini'nin efendisi Ketu). */
export const DASALAR = [
  { efendi: "ketu", yil: 7 },
  { efendi: "venus", yil: 20 },
  { efendi: "sun", yil: 6 },
  { efendi: "moon", yil: 10 },
  { efendi: "mars", yil: 7 },
  { efendi: "rahu", yil: 18 },
  { efendi: "jupiter", yil: 16 },
  { efendi: "saturn", yil: 19 },
  { efendi: "mercury", yil: 17 },
] as const;
export type DasaEfendisi = (typeof DASALAR)[number]["efendi"];

const KONAK = 360 / 27;

export type Naksatra = { no: number; ad: (typeof NAKSATRALAR)[number]; pada: number; efendi: DasaEfendisi; gecilen: number };

export function naksatra(yildizsalBoylam: number): Naksatra {
  const l = norm360(yildizsalBoylam);
  const no = Math.floor(l / KONAK) % 27;
  const icinde = l - no * KONAK;
  return { no, ad: NAKSATRALAR[no], pada: Math.min(4, Math.floor(icinde / (KONAK / 4)) + 1), efendi: DASALAR[no % 9].efendi, gecilen: icinde / KONAK };
}

export type Dasa = { efendi: DasaEfendisi; bas: Date; son: Date };

const YIL_MS = 365.25 * 86400e3;

/** Doğumdan itibaren büyük daşalar (mahadaşa). İlk daşanın kalanı Ay'ın nakşatrada kalan payıdır. */
export function dasalar(dogum: Date, ayYildizsal: number, adet = 10): Dasa[] {
  const n = naksatra(ayYildizsal);
  let i = n.no % 9;
  const ilkKalan = (1 - n.gecilen) * DASALAR[i].yil;
  const liste: Dasa[] = [];
  let bas = dogum.getTime() - (DASALAR[i].yil - ilkKalan) * YIL_MS;
  for (let k = 0; k < adet; k++) {
    const son = bas + DASALAR[i].yil * YIL_MS;
    liste.push({ efendi: DASALAR[i].efendi, bas: new Date(Math.max(bas, dogum.getTime())), son: new Date(son) });
    bas = son;
    i = (i + 1) % 9;
  }
  return liste;
}

export type VedikOzet = {
  ayanamsa: number;
  ay: { isaret: Isaret; naksatra: Naksatra };
  gunes: { isaret: Isaret };
  lagna: { isaret: Isaret; naksatra: Naksatra } | null;
  dasa: Dasa | null;
  sonrakiDasa: Dasa | null;
};

/** Tropikal haritadan Vedik özet. simdi: hangi daşada olunduğu. */
export function vedikOzet(dogum: Date, tropikal: { gunes: number; ay: number; asc: number | null }, simdi = new Date()): VedikOzet {
  const ayan = lahiri(dogum);
  const ay = norm360(tropikal.ay - ayan);
  const liste = dasalar(dogum, ay, 12);
  const i = liste.findIndex((d) => d.bas.getTime() <= simdi.getTime() && simdi.getTime() < d.son.getTime());
  return {
    ayanamsa: ayan,
    ay: { isaret: isaretBul(ay), naksatra: naksatra(ay) },
    gunes: { isaret: isaretBul(tropikal.gunes - ayan) },
    lagna: tropikal.asc == null ? null : { isaret: isaretBul(tropikal.asc - ayan), naksatra: naksatra(tropikal.asc - ayan) },
    dasa: i >= 0 ? liste[i] : null,
    sonrakiDasa: i >= 0 && i + 1 < liste.length ? liste[i + 1] : null,
  };
}
