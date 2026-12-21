// Doğum haritası hesabı, Swiss Ephemeris'in (Moshier, yalnız bu karşılaştırma için yerelde) değerleriyle
// karşılaştırılır. Kaynak: test/veri/swe-karsilastirma.json (araclar dışında üretildi; sayılar gök olgusudur).
import { describe, expect, it } from "vitest";
import { haritaHesapla } from "../src/gok/harita";
import { aciFarki, CISIMLER } from "../src/gok/temel";
import { lahiri } from "../src/gok/vedik";
import veri from "./veri/swe-karsilastirma.json";

type Satir = { an: string; enlem: number; boylam: number; cisim: Record<string, [number, number]>; placidus: number[] | null; asc: number; mc: number; lahiri: number };

const SINIR: Record<string, number> = { moon: 0.05, node: 0.05, pluto: 0.02 };

describe("doğum haritası", () => {
  for (const s of veri as unknown as Satir[]) {
    it(`${s.an} (${s.enlem}, ${s.boylam})`, () => {
      const h = haritaHesapla({ an: new Date(s.an), enlem: s.enlem, boylam: s.boylam, saatBilinmiyor: false });
      for (const c of CISIMLER) {
        const [beklenen, hiz] = s.cisim[c];
        expect(aciFarki(h.cisimler[c].boylam, beklenen), c).toBeLessThan(SINIR[c] ?? 0.01);
        if (c !== "node" && c !== "lilith" && Math.abs(hiz) > 0.002) expect(h.cisimler[c].geri, `${c} geri`).toBe(hiz < 0);
      }
      expect(aciFarki(h.asc!, s.asc), "asc").toBeLessThan(0.01);
      expect(aciFarki(h.mc!, s.mc), "mc").toBeLessThan(0.01);
      if (s.placidus) {
        expect(h.evSistemi).toBe("placidus");
        h.evler!.forEach((e, i) => expect(aciFarki(e, s.placidus![i]), `ev ${i + 1}`).toBeLessThan(0.02));
      } else expect(h.evSistemi).toBe("whole");
      expect(Math.abs(lahiri(new Date(s.an)) - s.lahiri), "lahiri").toBeLessThan(0.01);
    });
  }

  it("saat bilinmiyorsa yükselen ve ev yok", () => {
    const h = haritaHesapla({ an: new Date("1990-07-14T11:00:00Z"), enlem: 51.5, boylam: 0, saatBilinmiyor: true });
    expect(h.asc).toBeNull();
    expect(h.evler).toBeNull();
    expect(h.cisimler.sun.ev).toBeUndefined();
  });
});
