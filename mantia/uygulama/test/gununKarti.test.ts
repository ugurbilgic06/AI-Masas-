import { describe, expect, it } from "vitest";
import { gununKarti } from "../src/cekirdek/gununKarti";
import { gununSozu } from "../src/icerik/gununKarti";
import { BUYUK } from "../src/okuma/tarot";

const gunler = (n: number, bas = Date.UTC(2026, 11, 25)) => Array.from({ length: n }, (_, i) => new Date(bas + i * 864e5).toISOString().slice(0, 10));

describe("günün kartı", () => {
  it("aynı telefon ve gün için hep aynı kart", () => {
    for (const g of gunler(40)) expect(gununKarti("a1", g)).toEqual(gununKarti("a1", g));
  });
  it("telefondan telefona değişir", () => {
    const [a, b] = ["a1", "b2"].map((c) => gunler(22).map((g) => gununKarti(c, g).kart).join());
    expect(a).not.toBe(b);
  });
  it("hiçbir kart ertesi gün yinelenmez, bir turda yirmi iki kartın hepsi gelir", () => {
    for (const cihaz of ["a1", "b2", "c3", "d4", "e5"]) {
      const k = gunler(22 * 60, 0).map((g) => gununKarti(cihaz, g).kart);
      expect(k.some((x, i) => i > 0 && x === k[i - 1])).toBe(false);
      for (let i = 0; i < k.length; i += 22) expect(new Set(k.slice(i, i + 22)).size).toBe(22);
    }
  });
  it("ters kart yaklaşık onda üç", () => {
    const g = gunler(3000, 0);
    const oran = g.filter((x) => gununKarti("a1", x).ters).length / g.length;
    expect(oran).toBeGreaterThan(0.26);
    expect(oran).toBeLessThan(0.34);
  });
  it("her büyük arkananın sözü var", () => {
    for (const k of BUYUK) expect(gununSozu(k).length).toBeGreaterThan(10);
  });
});
