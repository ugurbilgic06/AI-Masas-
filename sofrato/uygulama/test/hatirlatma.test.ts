import { describe, expect, it } from "vitest";
import { gunAdi, hatirlatmaZamani } from "../src/cekirdek/yardimci";

// Yerel saatle kurulan tarihler: hangi saat diliminde çalışırsa çalışsın aynı sonuç.
const t = (g: number, s: number, d = 0) => new Date(2026, 11, g, s, d, 17);

describe("hatırlatma saati", () => {
  it("gündüz derste ertesi gün aynı saat (saniyesiz)", () => {
    expect(hatirlatmaZamani(t(20, 15, 30))).toEqual(new Date(2026, 11, 21, 15, 30, 0));
  });
  it("akşam 21'den sonra ertesi gün 20.00", () => {
    expect(hatirlatmaZamani(t(20, 22, 10))).toEqual(new Date(2026, 11, 21, 20, 0, 0));
  });
  it("sabah erken derste ertesi gün 10.00", () => {
    expect(hatirlatmaZamani(t(20, 7, 45))).toEqual(new Date(2026, 11, 21, 10, 0, 0));
  });
  it("gece yarısından sonra aynı günün 10.00'ı", () => {
    expect(hatirlatmaZamani(t(20, 1, 20))).toEqual(new Date(2026, 11, 20, 10, 0, 0));
  });
  it("her zaman gelecekte ve 10.00-20.59 arasında", () => {
    for (let s = 0; s < 24; s++) {
      const simdi = t(20, s, 59);
      const z = hatirlatmaZamani(simdi);
      expect(z.getTime()).toBeGreaterThan(simdi.getTime() + 5 * 3600_000);
      expect(z.getHours()).toBeGreaterThanOrEqual(10);
      expect(z.getHours()).toBeLessThan(21);
    }
  });
});

describe("gün adı", () => {
  it("bugün, yarın ve sonrası", () => {
    expect(gunAdi(t(20, 10), t(20, 1))).toBe("Bugün");
    expect(gunAdi(t(21, 15), t(20, 15))).toBe("Yarın");
    expect(gunAdi(t(22, 10), t(20, 7))).toBe(new Date(2026, 11, 22).toLocaleDateString("tr-TR", { weekday: "long" }));
  });
  it("yıl dönümünde de yarın", () => {
    expect(gunAdi(new Date(2027, 0, 1, 12), new Date(2026, 11, 31, 12))).toBe("Yarın");
  });
});
