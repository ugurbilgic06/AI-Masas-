import { describe, expect, it } from "vitest";
import { caprazAcilar, cinIliskisi, elementIliskisi, uyumTonu } from "../src/gok/uyum";
import { haritaHesapla } from "../src/gok/harita";

describe("uyum", () => {
  it("Çin burcu ilişkileri", () => {
    expect(cinIliskisi("rat", "dragon")).toBe("trine");
    expect(cinIliskisi("monkey", "rat")).toBe("trine");
    expect(cinIliskisi("rat", "ox")).toBe("secret-friend");
    expect(cinIliskisi("tiger", "pig")).toBe("secret-friend");
    expect(cinIliskisi("horse", "goat")).toBe("secret-friend");
    expect(cinIliskisi("rat", "horse")).toBe("clash");
    expect(cinIliskisi("rabbit", "rooster")).toBe("clash");
    expect(cinIliskisi("dog", "dog")).toBe("same");
    expect(cinIliskisi("rat", "tiger")).toBe("neutral");
  });

  it("element ilişkileri", () => {
    expect(elementIliskisi("leo", "sagittarius")).toBe("same");
    expect(elementIliskisi("leo", "libra")).toBe("complementary");
    expect(elementIliskisi("taurus", "pisces")).toBe("complementary");
    expect(elementIliskisi("aries", "cancer")).toBe("challenging");
  });

  it("aynı haritanın kendisiyle sinastrisi: her gezegen kendisiyle kavuşum", () => {
    const h = haritaHesapla({ an: new Date("1990-07-14T08:30:00Z"), enlem: 52.37, boylam: 4.9, saatBilinmiyor: false });
    const l = caprazAcilar(h, h);
    for (const c of ["sun", "moon", "venus", "mars", "asc"] as const) expect(l.some((x) => x.ben === c && x.o === c && x.tur === "conjunction" && x.orb === 0)).toBe(true);
    expect(l[0].orb).toBe(0);
    const ton = uyumTonu(l);
    expect(ton.kaynasma).toBeGreaterThan(0);
  });

  it("saat bilinmiyorsa yükselen kullanılmaz", () => {
    const a = haritaHesapla({ an: new Date("1990-07-14T12:00:00Z"), enlem: 52.37, boylam: 4.9, saatBilinmiyor: true });
    const b = haritaHesapla({ an: new Date("1992-03-02T12:00:00Z"), enlem: 40.7, boylam: -74, saatBilinmiyor: false });
    expect(caprazAcilar(a, b).some((x) => x.ben === "asc")).toBe(false);
  });
});
