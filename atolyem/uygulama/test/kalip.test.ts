import { describe, expect, it } from "vitest";
import { KALIP_TURLERI, LASTIK_ENI, TISORT_BOLLUK, cme, cmden, kalipTanimi, kalipYap, olcuYaz, uzunluk, varsayilanOlculer, type Nokta } from "../src/icerik/kalip";

const icinde = (p: Nokta, poli: Nokta[]) => {
  let ic = false;
  for (let i = 0, j = poli.length - 1; i < poli.length; j = i++) {
    const [xi, yi] = poli[i];
    const [xj, yj] = poli[j];
    if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) ic = !ic;
  }
  return ic;
};

/** Kesim çizgisi kendini kesmemeli (komşu olmayan kenarlar kesişmez). */
function basitMi(poli: Nokta[]): boolean {
  const n = poli.length;
  const kes = (a: Nokta, b: Nokta, c: Nokta, d: Nokta) => {
    const o = (p: Nokta, q: Nokta, r: Nokta) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
    return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
  };
  for (let i = 0; i < n; i++)
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      if (kes(poli[i], poli[(i + 1) % n], poli[j], poli[(j + 1) % n])) return false;
    }
  return true;
}

/** Noktanın doğru parçasına uzaklığı. */
function uzaklik(p: Nokta, a: Nokta, b: Nokta) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const s = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(p[0] - a[0] - s * dx, p[1] - a[1] - s * dy);
}
const poliUzaklik = (p: Nokta, poli: Nokta[]) => Math.min(...poli.map((a, i) => uzaklik(p, a, poli[(i + 1) % poli.length])));

describe("ölçüden kalıp", () => {
  it("her kalıpta kesim çizgisi dikiş çizgisini çevreler ve kendini kesmez", () => {
    for (const tur of KALIP_TURLERI) {
      const k = kalipYap(tur, varsayilanOlculer(tur));
      expect(k.uyarilar).toEqual([]);
      expect(k.parcalar.length).toBeGreaterThan(0);
      for (const p of k.parcalar) {
        expect(p.kesimNoktalar.every(([x, y]) => Number.isFinite(x) && Number.isFinite(y))).toBe(true);
        expect(basitMi(p.kesimNoktalar)).toBe(true);
        // Dikiş çizgisi kesimin içinde ya da kat çizgisinin üstünde.
        for (const q of p.dikisNoktalar) expect(icinde(q, p.kesimNoktalar) || (p.kat && Math.abs(q[0]) < 1e-6) || poliUzaklik(q, p.kesimNoktalar) < 1e-6).toBe(true);
      }
    }
  });

  it("geniş ölçü aralığında bozulmaz", () => {
    let tohum = 7;
    const rastgele = () => ((tohum = (tohum * 16807) % 2147483647) / 2147483647);
    for (const tur of KALIP_TURLERI) {
      for (let i = 0; i < 60; i++) {
        const o = Object.fromEntries(kalipTanimi(tur).olculer.map((d) => [d.id, d.min + rastgele() * (d.max - d.min)]));
        const k = kalipYap(tur, o);
        for (const p of k.parcalar) {
          expect(basitMi(p.kesimNoktalar), `${tur} ${p.id} ${JSON.stringify(o)}`).toBe(true);
          expect(p.kutu.x1 - p.kutu.x0).toBeGreaterThan(3);
          expect(p.kutu.y1 - p.kutu.y0).toBeGreaterThan(3);
        }
      }
    }
  });

  it("kese: iki dikdörtgen, ip boyu ağız çevresinden uzun", () => {
    const k = kalipYap("kese", { en: 30, boy: 35 });
    const g = k.parcalar[0];
    expect(g.adet).toBe(2);
    expect(g.dikdortgen).toEqual({ en: 32, boy: 39.5 });
    expect(k.ozet.find((o) => o.adet === 2)!.cm).toBe(85);
  });

  it("etek: kalçadan geçer, lastik belden kısa, yan dikiş payı 1,5 cm", () => {
    const k = kalipYap("etek", { bel: 72, basen: 98, boy: 60 });
    const p = k.parcalar[0];
    expect(p.kat).toBe(true);
    expect(p.adet).toBe(2);
    const ceyrek = p.dikisNoktalar[1][0];
    expect(4 * ceyrek).toBeGreaterThanOrEqual(98 + 10 - 1e-9);
    const lastik = k.ozet[0].cm;
    expect(lastik).toBeLessThan(72);
    expect(lastik).toBeGreaterThan(72 * 0.85);
    // Yan dikiş çizgisinin ortasından kesim çizgisine uzaklık = 1,5 cm.
    const a = p.dikisNoktalar[1];
    const b = p.dikisNoktalar[2];
    const orta: Nokta = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    expect(poliUzaklik(orta, p.kesimNoktalar)).toBeCloseTo(1.5, 1);
    // Bel tüneli payı: lastik eni + 1,5 cm.
    expect(-p.kutu.y0).toBeCloseTo(LASTIK_ENI + 1.5, 6);
  });

  it("etek: basen belden küçük girilirse üst genişlik bele göre çizilir", () => {
    const k = kalipYap("etek", { bel: 100, basen: 90, boy: 60 });
    expect(k.uyarilar.length).toBe(1);
    expect(4 * k.parcalar[0].dikisNoktalar[1][0]).toBeGreaterThanOrEqual(104 + 10 - 1e-9);
  });

  it("tişört: kol tepesi iki kol oyuğuna eşit, göğüs bolluğu 8 cm", () => {
    const k = kalipYap("tisort", { gogus: 96, boy: 68, omuz: 44, kol: 20 });
    const [on, arka, kol] = k.parcalar;
    expect(on.kat && arka.kat).toBe(true);
    expect(kol.adet).toBe(2);
    expect(k.ozet[0].cm).toBe(96 + TISORT_BOLLUK);
    // Kol tepesi: dikiş çizgisinde iki alt köşe arasındaki eğri.
    const W = kol.dikisNoktalar.reduce((m, p) => Math.max(m, p[0]), 0);
    const h = kol.dikisNoktalar[0][1];
    const tepe = kol.dikisNoktalar.filter((p) => p[1] <= h + 1e-9);
    const tepeUz = uzunluk(tepe);
    const oyuk = (p: typeof on) => {
      // Omuz ucundan koltuk altına: y'si omuz düşüklüğü ile kol oyuğu derinliği arasında, x'i yakadan büyük noktalar.
      const s = p.dikisNoktalar.findIndex((q) => Math.abs(q[1] - 4) < 1e-9 && q[0] > 10);
      const u = p.dikisNoktalar.findIndex((q, i) => i > s && Math.abs(q[0] - (96 + 8) / 4) < 1e-9);
      return uzunluk(p.dikisNoktalar.slice(s, u + 1));
    };
    expect(Math.abs(tepeUz - (oyuk(on) + oyuk(arka)))).toBeLessThan(0.6);
    expect(W).toBeGreaterThan(25);
  });

  it("sınır dışındaki ölçüyü en yakın sınıra çeker ve uyarır", () => {
    const k = kalipYap("tisort", { gogus: 300, boy: 68, omuz: 44, kol: 20 });
    expect(k.olculer.gogus).toBe(150);
    expect(k.uyarilar.length).toBeGreaterThan(0);
  });

  it("inç ve santim yazımı", () => {
    expect(olcuYaz(67.5, "cm", "tr-TR")).toBe("67,5 cm");
    expect(olcuYaz(2.54 * 26.3, "in", "en-US")).toBe("26¼ in");
    // Dikiş payları ABD kalıplarındaki kesirlerle: 1 cm ⅜ in, 1,5 cm ⅝ in, 2,5 cm 1 in, 3 cm 1⅛ in.
    expect(olcuYaz(1, "in", "en-US")).toBe("⅜ in");
    expect(olcuYaz(1.5, "in", "en-US")).toBe("⅝ in");
    expect(olcuYaz(2.5, "in", "en-US")).toBe("1 in");
    expect(olcuYaz(3, "in", "en-US")).toBe("1⅛ in");
    expect(olcuYaz(2.54 * 30, "in", "en-US")).toBe("30 in");
    expect(cme(cmden(96, "in"), "in")).toBeCloseTo(96, 9);
  });
});
