import { afterEach, describe, expect, it } from "vitest";
import { gunAraligi, gunOnce, listeYaz, sayiYereli, tarihBicimi } from "../src/dil/bicim";
import { dilKur } from "../src/dil/dil";

const PZT = new Date(2026, 11, 21, 18, 5);
const PAZAR = new Date(2026, 11, 27, 9);

afterEach(() => dilKur("tr", {}));

describe("tarih, sayı ve liste yazımı", () => {
  it("Azerbaycanca: Android WebView'ın bilmediği adlar uygulamadan gelir", () => {
    dilKur("az", {});
    expect(tarihBicimi({ weekday: "long" })(PZT)).toBe("bazar ertəsi");
    expect(tarihBicimi({ weekday: "short" })(PAZAR)).toBe("B.");
    expect(tarihBicimi({ day: "numeric", month: "short" })(PZT.getTime())).toBe("21 dek");
    expect(tarihBicimi({ day: "numeric", month: "long" })(PZT)).toBe("21 dekabr");
    expect(tarihBicimi({ weekday: "long", day: "numeric", month: "long" })(PZT)).toBe("21 dekabr, bazar ertəsi");
    expect(tarihBicimi({ weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })(PZT)).toBe("21 dekabr, bazar ertəsi 18:05");
    expect(tarihBicimi({ month: "long", year: "numeric" })(PZT)).toBe("dekabr 2026");
    expect(tarihBicimi()(PZT)).toBe("21.12.2026");
    expect(gunAraligi(PZT, PAZAR)).toBe("21–27 dek");
    expect(gunAraligi(new Date(2026, 10, 30), new Date(2026, 11, 6))).toBe("30 noy – 6 dek");
    expect([0, 1, 3].map(gunOnce)).toEqual(["bu gün", "dünən", "3 gün öncə"]);
    expect([["süd"], ["süd", "yumurta"], ["süd", "yumurta", "qlüten"]].map(listeYaz)).toEqual(["süd", "süd və yumurta", "süd, yumurta və qlüten"]);
    expect(new Intl.NumberFormat(sayiYereli()).format(1234.5)).toBe("1.234,5");
  });

  it("öteki dillerde sistemin biçimi kullanılır", () => {
    dilKur("en", {});
    expect(tarihBicimi({ weekday: "long" })(PZT)).toBe("Monday");
    expect(tarihBicimi({ day: "numeric", month: "short" })(PZT)).toBe("Dec 21");
    expect(gunAraligi(PZT, PAZAR).replace(/\s/g, " ")).toBe("Dec 21 – 27");
    expect(gunOnce(1)).toBe("yesterday");
    expect(sayiYereli()).toBe("en");
    dilKur("tr", {});
    expect(tarihBicimi({ day: "numeric", month: "long" })(PZT)).toBe("21 Aralık");
    expect(listeYaz(["süt", "yumurta"])).toBe("süt ve yumurta");
  });

  it("ekranlar tarihi doğrudan Intl ile yazmaz", () => {
    const kaynak = import.meta.glob(["../src/**/*.ts", "../src/**/*.svelte"], { query: "?raw", import: "default", eager: true }) as Record<string, string>;
    const izinli = ["../src/dil/bicim.ts", "../src/cekirdek/yardimci.ts"]; // yardimci: yalnız saat ve dakika
    const kalan = Object.entries(kaynak).filter(([y, s]) => !izinli.includes(y) && /Intl\.(DateTimeFormat|RelativeTimeFormat|ListFormat)|toLocale(Date|Time)String/.test(s));
    expect(kalan.map(([y]) => y)).toEqual([]);
  });
});
