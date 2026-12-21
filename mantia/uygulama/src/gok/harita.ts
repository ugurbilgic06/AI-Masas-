// Doğum haritası: gezegenlerin tropikal boylamları (gerçek ekliptik ve ekinoks, görünür konum), yükselen,
// tepe noktası (MC), evler ve açılar. Gezegen konumları Astronomy Engine'den (MIT); gerçek düğüm Ay'ın
// yörüngesinden, Lilith Meeus'un ortalama öğelerinden. Saat bilinmiyorsa öğlen alınır; yükselen ve evler
// hesaplanmaz.

import * as A from "astronomy-engine";
import { acosd, asind, atan2d, aciFarki, CISIMLER, cosd, GEZEGENLER, isaretBul, isaretNo, norm180, norm360, sind, tand, type Cisim, type Isaret } from "./temel";

export type EvSistemi = "placidus" | "whole";

export type Konum = {
  /** Tropikal ekliptik boylam (0-360). */
  boylam: number;
  /** Günlük hareket (derece/gün); eksi ise geri gidiyor. */
  hiz: number;
  geri: boolean;
  isaret: Isaret;
  /** Ev (1-12); saat bilinmiyorsa yok. */
  ev?: number;
};

export type AciTuru = "conjunction" | "sextile" | "square" | "trine" | "opposition";
export const ACILAR: { tur: AciTuru; derece: number; orb: number }[] = [
  { tur: "conjunction", derece: 0, orb: 8 },
  { tur: "sextile", derece: 60, orb: 4 },
  { tur: "square", derece: 90, orb: 7 },
  { tur: "trine", derece: 120, orb: 7 },
  { tur: "opposition", derece: 180, orb: 8 },
];

export type Aci = { a: Cisim | "asc" | "mc"; b: Cisim | "asc" | "mc"; tur: AciTuru; orb: number };

export type Harita = {
  /** Doğum anı (UTC, ISO). */
  an: string;
  enlem: number;
  boylam: number;
  saatBilinmiyor: boolean;
  cisimler: Record<Cisim, Konum>;
  asc: number | null;
  mc: number | null;
  /** 12 ev başlangıcı (indeks 0 = 1. ev); saat bilinmiyorsa null. */
  evler: number[] | null;
  evSistemi: EvSistemi | null;
  acilar: Aci[];
};

const GOK: Partial<Record<Cisim, A.Body>> = {
  sun: A.Body.Sun, moon: A.Body.Moon, mercury: A.Body.Mercury, venus: A.Body.Venus, mars: A.Body.Mars,
  jupiter: A.Body.Jupiter, saturn: A.Body.Saturn, uranus: A.Body.Uranus, neptune: A.Body.Neptune, pluto: A.Body.Pluto,
};

/** Julius yüzyılı (TT, J2000'den). */
const yuzyil = (t: A.AstroTime) => t.tt / 36525;

/** Gerçek (oskülatör) Ay düğümü (Kuzey): Ay'ın o anki yörünge düzleminin ekliptiği kestiği nokta.
 *  Ay'ın konum ve hız vektöründen (açısal momentum) bulunur; gerçek ekliptik ve ekinoks. */
export function ayDugumu(t: A.AstroTime): number {
  const d = A.GeoMoonState(t);
  const don = A.Rotation_EQJ_ECT(t);
  const r = A.RotateVector(don, new A.Vector(d.x, d.y, d.z, t));
  const v = A.RotateVector(don, new A.Vector(d.vx, d.vy, d.vz, t));
  const hx = r.y * v.z - r.z * v.y;
  const hy = r.z * v.x - r.x * v.z;
  return norm360(atan2d(hx, -hy));
}

/** Ortalama Kara Ay (Lilith): Ay'ın ortalama yörüngesindeki yer ötesi noktası, ekliptiğe izdüşürülmüş
 *  (Swiss Ephemeris'teki "mean apogee" gibi). Ortalama öğeler Meeus bölüm 47 (ELP-2000/82). */
export function lilith(t: A.AstroTime): number {
  const T = yuzyil(t);
  const yerberi = 83.3532465 + 4069.0137287 * T - 0.01032 * T * T - (T * T * T) / 80053 + (T ** 4) / 18999000;
  const dugum = 125.0445479 - 1934.1362891 * T + 0.0020754 * T * T + (T * T * T) / 467441 - (T ** 4) / 60616000;
  const u = yerberi + 180 - dugum;
  const egim = 5.1453964;
  const nutasyon = A.e_tilt(t).dpsi / 3600;
  return norm360(atan2d(sind(u) * cosd(egim), cosd(u)) + dugum + nutasyon);
}

/** Bir cismin o andaki tropikal boylamı. */
export function cisimBoylami(c: Cisim, t: A.AstroTime): number {
  if (c === "sun") return A.SunPosition(t).elon;
  if (c === "moon") return A.EclipticGeoMoon(t).lon;
  if (c === "node") return ayDugumu(t);
  if (c === "lilith") return lilith(t);
  return A.Ecliptic(A.GeoVector(GOK[c]!, t, true)).elon;
}

export function cisimKonumu(c: Cisim, an: Date | A.AstroTime): Konum {
  const t = an instanceof Date ? A.MakeTime(an) : an;
  const boylam = norm360(cisimBoylami(c, t));
  const once = cisimBoylami(c, t.AddDays(-0.5));
  const sonra = cisimBoylami(c, t.AddDays(0.5));
  const hiz = norm180(sonra - once);
  // Düğüm hep geri gider; geleneksel olarak "geri" diye yazılmaz.
  return { boylam, hiz, geri: c !== "node" && c !== "lilith" && hiz < 0, isaret: isaretBul(boylam) };
}

/** Yükselen ve MC. boylamDogu: coğrafi boylam (doğu artı). */
export function eksenler(t: A.AstroTime, enlem: number, boylamDogu: number): { asc: number; mc: number; ramc: number; eps: number } {
  const eps = A.e_tilt(t).tobl;
  const ramc = norm360(A.SiderealTime(t) * 15 + boylamDogu);
  const mc = norm360(atan2d(sind(ramc), cosd(ramc) * cosd(eps)));
  let asc = norm360(atan2d(cosd(ramc), -(sind(ramc) * cosd(eps) + tand(enlem) * sind(eps))));
  // Yükselen, MC'nin doğusundaki yarım çemberde olmalı.
  if (norm360(asc - mc) > 180) asc = norm360(asc + 180);
  return { asc, mc, ramc, eps };
}

/** Ekliptikteki bir noktanın sağ açıklığından boylamı (enlemi 0). */
const sagAciktanBoylam = (ra: number, eps: number) => norm360(atan2d(sind(ra), cosd(ra) * cosd(eps)));

/** Placidus evleri; kutup bölgesinde (|enlem| ≥ 66°) yarım yaylar tanımsız olduğundan null. */
export function placidus(asc: number, mc: number, ramc: number, eps: number, enlem: number): number[] | null {
  if (Math.abs(enlem) >= 66) return null;
  const tepe = (kac: (dsa: number) => number): number | null => {
    let lam = sagAciktanBoylam(kac(90), eps);
    for (let i = 0; i < 50; i++) {
      const dek = asind(sind(eps) * sind(lam));
      const x = -tand(enlem) * tand(dek);
      if (Math.abs(x) > 1) return null;
      const dsa = acosd(x);
      const yeni = sagAciktanBoylam(kac(dsa), eps);
      if (aciFarki(yeni, lam) < 1e-7) return yeni;
      lam = yeni;
    }
    return lam;
  };
  const c11 = tepe((dsa) => ramc + dsa / 3);
  const c12 = tepe((dsa) => ramc + (2 * dsa) / 3);
  const c2 = tepe((dsa) => ramc + 60 + (2 * dsa) / 3);
  const c3 = tepe((dsa) => ramc + 120 + dsa / 3);
  if (c11 == null || c12 == null || c2 == null || c3 == null) return null;
  const k = [asc, c2, c3, norm360(mc + 180), norm360(c11 + 180), norm360(c12 + 180), norm360(asc + 180), norm360(c2 + 180), norm360(c3 + 180), mc, c11, c12];
  return k.map(norm360);
}

/** Tam burç evleri: 1. ev yükselenin burcunun başından. */
export const tamBurcEvleri = (asc: number) => Array.from({ length: 12 }, (_, i) => ((isaretNo(asc) + i) % 12) * 30);

/** Boylamın düştüğü ev (1-12). */
export function evBul(boylam: number, evler: number[]): number {
  for (let i = 0; i < 12; i++) {
    const bas = evler[i];
    const son = evler[(i + 1) % 12];
    const genislik = norm360(son - bas);
    if (norm360(boylam - bas) < genislik || genislik === 0) return i + 1;
  }
  return 1;
}

/** İki nokta arasındaki büyük açı (orb içinde en yakın olan). Işıklar (Güneş, Ay) için orb 2° geniş. */
export function aciBul(a: number, b: number, isik = false): { tur: AciTuru; orb: number } | null {
  const fark = aciFarki(a, b);
  let en: { tur: AciTuru; orb: number } | null = null;
  for (const x of ACILAR) {
    const orb = Math.abs(fark - x.derece);
    if (orb <= x.orb + (isik ? 2 : 0) && (!en || orb < en.orb)) en = { tur: x.tur, orb };
  }
  return en;
}

export type HaritaGirdisi = { an: Date; enlem: number; boylam: number; saatBilinmiyor: boolean; evSistemi?: EvSistemi };

export function haritaHesapla(g: HaritaGirdisi): Harita {
  const t = A.MakeTime(g.an);
  const cisimler = Object.fromEntries(CISIMLER.map((c) => [c, cisimKonumu(c, t)])) as Record<Cisim, Konum>;
  let asc: number | null = null;
  let mc: number | null = null;
  let evler: number[] | null = null;
  let sistem: EvSistemi | null = null;
  if (!g.saatBilinmiyor) {
    const e = eksenler(t, g.enlem, g.boylam);
    asc = e.asc;
    mc = e.mc;
    const istenen = g.evSistemi ?? "placidus";
    evler = istenen === "placidus" ? placidus(e.asc, e.mc, e.ramc, e.eps, g.enlem) : null;
    sistem = evler ? "placidus" : "whole";
    evler ??= tamBurcEvleri(e.asc);
    for (const c of CISIMLER) cisimler[c].ev = evBul(cisimler[c].boylam, evler);
  }
  const acilar: Aci[] = [];
  const noktalar: [Cisim | "asc" | "mc", number][] = GEZEGENLER.map((c) => [c, cisimler[c].boylam]);
  if (asc != null && mc != null) noktalar.push(["asc", asc], ["mc", mc]);
  for (let i = 0; i < noktalar.length; i++)
    for (let j = i + 1; j < noktalar.length; j++) {
      const [a, la] = noktalar[i];
      const [b, lb] = noktalar[j];
      if ((a === "asc" || a === "mc") && (b === "asc" || b === "mc")) continue;
      const x = aciBul(la, lb, a === "sun" || a === "moon" || b === "sun" || b === "moon");
      if (x) acilar.push({ a, b, tur: x.tur, orb: Math.round(x.orb * 100) / 100 });
    }
  acilar.sort((x, y) => x.orb - y.orb);
  return { an: g.an.toISOString(), enlem: g.enlem, boylam: g.boylam, saatBilinmiyor: g.saatBilinmiyor, cisimler, asc, mc, evler, evSistemi: sistem, acilar };
}

/** Saat bilinmiyorsa Ay'ın gün içinde burç değiştirip değiştirmediği (Ay burcu belirsiz mi). */
export function ayBurcuBelirsiz(gunBasiUtc: Date, gunSonuUtc: Date): boolean {
  const a = cisimKonumu("moon", gunBasiUtc).isaret;
  const b = cisimKonumu("moon", gunSonuUtc).isaret;
  return a !== b;
}
