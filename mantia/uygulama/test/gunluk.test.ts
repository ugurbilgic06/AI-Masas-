// Günün göğü: bilinen 2026 olaylarıyla (yayımlanmış takvimler) ve bağımsız kaba taramayla karşılaştırma.
import * as A from "astronomy-engine";
import { describe, expect, it } from "vitest";
import { ayDurumu, ayGirisi, bostaAy, duruslar, geriGidenler, girisler, gokOzeti, gunesDonusu, sonrakiEvreler, transitOzeti, tutulmalar } from "../src/gok/gunluk";
import { cisimBoylami, haritaHesapla } from "../src/gok/harita";
import { norm180 } from "../src/gok/temel";

const gun = (d: Date) => d.toISOString().slice(0, 10);

describe("günün göğü", () => {
  it("2026 Merkür geri dönemleri", () => {
    const d = duruslar(new Date("2026-01-01T00:00:00Z"), 365, ["mercury"]);
    expect(d.map((x) => `${x.tur} ${gun(x.an)} ${x.isaret}`)).toEqual([
      "retrograde 2026-02-26 pisces", "direct 2026-03-20 pisces",
      "retrograde 2026-06-29 cancer", "direct 2026-07-23 cancer",
      "retrograde 2026-10-24 scorpio", "direct 2026-11-13 scorpio",
    ]);
  });

  it("Güneş Oğlak'a gündönümünde girer", () => {
    const g = girisler(new Date("2026-12-15T00:00:00Z"), 10, ["sun"]);
    const donum = A.Seasons(2026).dec_solstice.date;
    expect(g).toHaveLength(1);
    expect(g[0].isaret).toBe("capricorn");
    expect(Math.abs(g[0].an.getTime() - donum.getTime())).toBeLessThan(5 * 60e3);
  });

  it("2026 tutulmaları", () => {
    const t = tutulmalar(new Date("2026-01-01T00:00:00Z"), 365);
    expect(t.map((x) => `${x.tur} ${x.cesit} ${gun(x.an)}`)).toEqual([
      "solar annular 2026-02-17", "lunar total 2026-03-03", "solar total 2026-08-12", "lunar partial 2026-08-28",
    ]);
  });

  it("dolunay adları: 2026 Hasat 26 Eylül, Avcı 26 Ekim; Ocak Kurt", () => {
    const e = sonrakiEvreler(new Date("2026-09-20T00:00:00Z"), 8).filter((x) => x.tur === "full");
    expect(e.map((x) => `${gun(x.an)} ${x.ad}`)).toEqual(["2026-09-26 harvest", "2026-10-26 hunters"]);
    const ocak = sonrakiEvreler(new Date("2026-01-01T00:00:00Z"), 4).find((x) => x.tur === "full")!;
    expect(ocak.ad).toBe("wolf");
  });

  it("Ay evresi ve burç girişi tutarlı", () => {
    const an = new Date("2026-12-21T12:00:00Z");
    const a = ayDurumu(an);
    expect(a.aydinlik).toBeGreaterThan(0);
    const g = ayGirisi(an);
    expect(g.an.getTime()).toBeGreaterThan(an.getTime());
    expect(g.an.getTime() - an.getTime()).toBeLessThan(3 * 864e5);
    const icinde = cisimBoylami("moon", A.MakeTime(g.an)) % 30;
    expect(Math.min(icinde, 30 - icinde)).toBeLessThan(0.01); // bir dakikalık arama hassasiyeti ≈ 0,009°
  });

  it("boşta Ay: kaba dakika taramasıyla aynı son açı", () => {
    for (const s of ["2026-12-21T12:00:00Z", "2027-03-10T06:00:00Z", "1999-08-11T11:00:00Z"]) {
      const an = new Date(s);
      const b = bostaAy(an);
      // Bağımsız tarama: burca girişten çıkışa 10 dakikalık adımlarla son ana açı.
      const hedefler = ["sun", "mercury", "venus", "mars", "jupiter", "saturn", "uranus", "neptune", "pluto"] as const;
      let son = 0;
      const bas = b.bit.getTime() - 3 * 864e5;
      for (let t = bas; t <= b.bit.getTime(); t += 10 * 60e3) {
        const at = A.MakeTime(new Date(t)), at2 = A.MakeTime(new Date(t + 10 * 60e3));
        const ay1 = cisimBoylami("moon", at), ay2 = cisimBoylami("moon", at2);
        if (Math.floor(ay1 / 30) !== Math.floor(cisimBoylami("moon", A.MakeTime(new Date(b.bit.getTime() - 60e3))) / 30)) continue;
        for (const h of hedefler) {
          const p1 = cisimBoylami(h, at), p2 = cisimBoylami(h, at2);
          for (const a of [0, 60, -60, 90, -90, 120, -120, 180]) {
            const f1 = norm180(ay1 - p1 - a), f2 = norm180(ay2 - p2 - a);
            if (Math.sign(f1) !== Math.sign(f2) && Math.abs(f1 - f2) < 90) son = Math.max(son, t);
          }
        }
      }
      expect(Math.abs(b.bas.getTime() - son), s).toBeLessThan(11 * 60e3);
    }
  });

  it("Güneş dönüşü: yaklaşırken bu yılınki, geçince gelecek yılınki", () => {
    const natal = haritaHesapla({ an: new Date("1994-08-21T06:45:00Z"), enlem: 51.5, boylam: -0.13, saatBilinmiyor: false });
    const donus = gunesDonusu(natal, new Date("2027-08-01T00:00:00Z"))!;
    expect(gun(donus)).toBe("2027-08-21");
    // Yılın her gününden aranan dönüş, o günden sonraki ilk dönüştür.
    for (let i = 0; i < 365; i++) {
      const an = new Date(donus.getTime() - 60e3 - i * 864e5);
      expect(Math.abs(gunesDonusu(natal, an)!.getTime() - donus.getTime()), an.toISOString()).toBeLessThan(60e3);
    }
    expect(gun(gunesDonusu(natal, new Date(donus.getTime() + 60e3))!)).toBe("2028-08-20");
  });

  it("özetler üretilir", () => {
    const an = new Date("2026-12-21T12:00:00Z");
    const ozet = gokOzeti(an);
    expect(ozet).toContain("Sun 29°");
    expect(ozet).toContain("Sagittarius");
    const natal = haritaHesapla({ an: new Date("1995-03-08T14:20:00Z"), enlem: 52.37, boylam: 4.9, saatBilinmiyor: false });
    const t = transitOzeti(natal, an);
    expect(t).not.toContain("Saturn return");
    expect(t).toContain("Next solar return 2027-03-08");
    expect(transitOzeti(natal, new Date("2024-06-01T00:00:00Z"))).toContain("Saturn return #1 in progress (exact 2024-04-17, 2024-09-17, 2025-01-10)");
    expect(transitOzeti(natal, new Date("2023-01-15T00:00:00Z"))).toContain("Saturn return #1 approaching");
    expect(geriGidenler(an)).toEqual(expect.arrayContaining(["uranus"]));
  });
});
