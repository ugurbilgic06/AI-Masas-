import { describe, expect, it } from "vitest";
import { MakeTime } from "astronomy-engine";
import { ikinizinGunleri, TAKVIM_GUN } from "../src/gok/ikiTakvim";
import { ACILAR, cisimBoylami, haritaHesapla } from "../src/gok/harita";
import { aciFarki } from "../src/gok/temel";

const harita = (an: string, saatBilinmiyor = false) => haritaHesapla({ an: new Date(an), enlem: 51.5, boylam: -0.13, saatBilinmiyor });
const ava = harita("1994-08-21T06:45:00Z");
const sam = harita("1992-03-03T02:10:00Z");
const BASLAR = Array.from({ length: 24 }, (_, i) => new Date(2026, i, 11, 15, 30));

describe("ikinizin takvimi", () => {
  it("önümüzdeki 30 günde, sırayla, aralıklı üç ile beş gün verir", () => {
    for (const an of BASLAR) {
      const l = ikinizinGunleri(ava, sam, an);
      expect(l.length).toBeGreaterThanOrEqual(3);
      expect(l.length).toBeLessThanOrEqual(5);
      l.forEach((g, i) => {
        expect(g.sira).toBeGreaterThanOrEqual(0);
        expect(g.sira).toBeLessThan(TAKVIM_GUN);
        expect(g.gun).toEqual(new Date(an.getFullYear(), an.getMonth(), an.getDate() + g.sira));
        if (i) expect(g.sira - l[i - 1].sira).toBeGreaterThanOrEqual(4);
      });
    }
  });

  it("gezen cisim o gün iki kişinin noktasına da gerçekten açı yapar", () => {
    for (const an of BASLAR)
      for (const g of ikinizinGunleri(ava, sam, an))
        for (const [h, d] of [[ava, g.ben], [sam, g.o]] as const) {
          const derece = ACILAR.find((a) => a.tur === d.tur)!.derece;
          // Gün boyunca saat başı bakılır: Ay en çok yarım derece kaçar, Venüs ve Mars'ın payı 1 derecedir.
          let en = 360;
          for (let s = 0; s <= 25; s++) en = Math.min(en, Math.abs(aciFarki(cisimBoylami(g.gezen, MakeTime(new Date(g.gun.getTime() + s * 3600e3))), h.cisimler[d.nokta].boylam) - derece));
          expect(en).toBeLessThan(1.1);
        }
  });

  it("havayı iki kişinin açısı birlikte belirler", () => {
    const zor = (t: string) => t === "square" || t === "opposition";
    for (const an of BASLAR)
      for (const g of ikinizinGunleri(ava, sam, an)) expect(g.hava).toBe(zor(g.ben.tur) !== zor(g.o.tur) ? "karisik" : zor(g.ben.tur) ? "gergin" : "kolay");
  });

  it("saati bilinmeyenin Ay'ı kullanılmaz; aynı gün aynı sonucu verir", () => {
    const saatsiz = harita("1990-11-12T12:00:00Z", true);
    for (const an of BASLAR) {
      const l = ikinizinGunleri(ava, saatsiz, an);
      expect(l.some((g) => g.o.nokta === "moon")).toBe(false);
      expect(ikinizinGunleri(ava, saatsiz, new Date(an.getFullYear(), an.getMonth(), an.getDate(), 1))).toEqual(l);
    }
  });
});
