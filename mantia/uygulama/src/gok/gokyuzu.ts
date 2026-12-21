// Yıldız haritası: doğum anında doğum yerinden görünen gökyüzü. Yıldızlar ve takımyıldız çizgileri
// d3-celestial verisinden (Hipparcos, J2000; BSD-3-Clause, (c) 2015 Olaf Frohn); presesyon ve Dünya'nın
// dönüşü Astronomy Engine'in dönüşüm matrisiyle. İzdüşüm: başucu merkezli eşit uzaklık; yukarı bakan
// birinin gördüğü gibi kuzey üstte, doğu solda. Koordinatlar -1..1 (ufuk çemberi yarıçap 1).

import * as A from "astronomy-engine";
import { asind, atan2d, cosd, sind, type Cisim } from "./temel";

export type YildizVerisi = { y: [number, number, number, number, string?][] };
export type TakimyildizVerisi = { t: { id: string; ad: string; k: [number, number]; h: [number, number][][] }[] };

export type GokNoktasi = { x: number; y: number; yukseklik: number; azimut: number };
export type GokYildizi = GokNoktasi & { kadir: number; bv: number; ad?: string };
export type GokCismi = GokNoktasi & { cisim: Cisim; kadir?: number };
export type GokTakimyildizi = { id: string; ad: string; etiket: GokNoktasi | null; cizgiler: GokNoktasi[][] };

export type Gokyuzu = {
  an: string;
  enlem: number;
  boylam: number;
  yildizlar: GokYildizi[];
  takimyildizlar: GokTakimyildizi[];
  cisimler: GokCismi[];
  /** Ay görünüyorsa evre açısı (0 yeni ay, 180 dolunay) ve aydınlık oranı. */
  ay: { aci: number; aydinlik: number } | null;
};

/** Ufkun ne kadar altına kadar çizilsin (derece): çizgiler ufukta kesik durmasın. */
const ALT_SINIR = -3;

function izdusum(yukseklik: number, azimut: number): GokNoktasi {
  const r = (90 - yukseklik) / 90;
  return { x: -r * sind(azimut), y: -r * cosd(azimut), yukseklik, azimut };
}

/** J2000 sağ açıklık ve dik açıklıktan (derece) ufuk koordinatına. */
function donustur(m: A.RotationMatrix, ra: number, dec: number): GokNoktasi {
  const cd = cosd(dec);
  const v = [cd * cosd(ra), cd * sind(ra), sind(dec)];
  const r = m.rot;
  const x = r[0][0] * v[0] + r[1][0] * v[1] + r[2][0] * v[2];
  const y = r[0][1] * v[0] + r[1][1] * v[1] + r[2][1] * v[2];
  const z = r[0][2] * v[0] + r[1][2] * v[1] + r[2][2] * v[2];
  const yukseklik = asind(z);
  const azimut = (atan2d(-y, x) + 360) % 360;
  return izdusum(yukseklik, azimut);
}

const GOK_CISIMLERI: [Cisim, A.Body][] = [
  ["sun", A.Body.Sun], ["moon", A.Body.Moon], ["mercury", A.Body.Mercury], ["venus", A.Body.Venus], ["mars", A.Body.Mars],
  ["jupiter", A.Body.Jupiter], ["saturn", A.Body.Saturn], ["uranus", A.Body.Uranus], ["neptune", A.Body.Neptune],
];

/** Gökyüzünü hesaplar. enKadir: çizilecek en sönük yıldız (veri 5,2'ye kadar). */
export function gokyuzuHesapla(an: Date, enlem: number, boylam: number, veri: { yildiz: YildizVerisi; takimyildiz: TakimyildizVerisi }, enKadir = 5.2): Gokyuzu {
  const t = A.MakeTime(an);
  const gozlemci = new A.Observer(enlem, boylam, 0);
  const m = A.Rotation_EQJ_HOR(t, gozlemci);

  const yildizlar: GokYildizi[] = [];
  for (const [ra, dec, kadir, bv, ad] of veri.yildiz.y) {
    if (kadir > enKadir) continue;
    const n = donustur(m, ra, dec);
    if (n.yukseklik < 0) continue;
    yildizlar.push({ ...n, kadir, bv, ...(ad ? { ad } : {}) });
  }

  const takimyildizlar: GokTakimyildizi[] = [];
  for (const c of veri.takimyildiz.t) {
    const cizgiler: GokNoktasi[][] = [];
    for (const h of c.h) {
      let parca: GokNoktasi[] = [];
      for (const [ra, dec] of h) {
        const n = donustur(m, ra, dec);
        if (n.yukseklik >= ALT_SINIR) parca.push(n);
        else {
          if (parca.length > 1) cizgiler.push(parca);
          parca = [];
        }
      }
      if (parca.length > 1) cizgiler.push(parca);
    }
    const etiket = donustur(m, c.k[0], c.k[1]);
    if (cizgiler.length || etiket.yukseklik > 0) takimyildizlar.push({ id: c.id, ad: c.ad, etiket: etiket.yukseklik > 0 ? etiket : null, cizgiler });
  }

  const cisimler: GokCismi[] = [];
  let ay: Gokyuzu["ay"] = null;
  for (const [c, b] of GOK_CISIMLERI) {
    const eq = A.Equator(b, t, gozlemci, true, true);
    const h = A.Horizon(t, gozlemci, eq.ra, eq.dec, "normal");
    if (h.altitude < 0) continue;
    const kadir = c === "sun" || c === "moon" ? undefined : A.Illumination(b, t).mag;
    cisimler.push({ ...izdusum(h.altitude, h.azimuth), cisim: c, ...(kadir !== undefined ? { kadir } : {}) });
    if (c === "moon") ay = { aci: A.MoonPhase(t), aydinlik: A.Illumination(A.Body.Moon, t).phase_fraction };
  }

  return { an: an.toISOString(), enlem, boylam, yildizlar, takimyildizlar, cisimler, ay };
}

/** B-V renk endeksinden yıldız rengi (mavi-beyaz → turuncu). */
export function yildizRengi(bv: number): string {
  const x = Math.max(-0.4, Math.min(2, bv));
  const duraklar: [number, [number, number, number]][] = [
    [-0.4, [155, 176, 255]], [0, [202, 216, 255]], [0.4, [248, 247, 255]], [0.8, [255, 244, 234]], [1.2, [255, 210, 161]], [2, [255, 180, 107]],
  ];
  for (let i = 1; i < duraklar.length; i++) {
    const [b, c] = duraklar[i];
    const [a, d] = duraklar[i - 1];
    if (x <= b) {
      const k = (x - a) / (b - a);
      const r = d.map((v, j) => Math.round(v + (c[j] - v) * k));
      return `rgb(${r[0]},${r[1]},${r[2]})`;
    }
  }
  return "rgb(255,180,107)";
}

/** Kadirden yarıçap (izdüşüm biriminde): parlak yıldızlar büyük. */
export const yildizYaricapi = (kadir: number, olcek = 1) => olcek * Math.max(0.0025, 0.012 * Math.pow(0.72, kadir + 1.5));
