import { afterAll, describe, expect, it } from "vitest";
import { dilKur, type DilKodu } from "../src/dil/dil";
import { cumledeGun, kisaAy, kisaGun, saatDakika, tarih, type TarihBicimi } from "../src/dil/tarih";
import VERI from "../src/dil/tarih-verisi.json";

const BICIMLER: TarihBicimi[] = [
  { weekday: "short", day: "numeric", month: "short" },
  { weekday: "long", day: "numeric", month: "long" },
  { day: "numeric", month: "long" },
  { day: "numeric", month: "long", year: "numeric" },
  { weekday: "long", day: "numeric", month: "long", year: "numeric" },
  { month: "long", year: "numeric" },
  { weekday: "long" },
];

afterAll(() => dilKur("en", {}));

describe("Android WebView'ın takvim adlarını taşımadığı diller", () => {
  // Node'un ICU'su tamdır: kendi verimiz her ayda ve her günde onunla aynı yazmalı.
  it.each(Object.keys(VERI))("%s", (kod) => {
    dilKur(kod as DilKodu, {});
    for (const b of BICIMLER) {
      for (let i = 0; i < 24; i++) {
        const d = new Date(2026, i, 1 + ((i * 5) % 28), i, 5 + i);
        expect(tarih(d, b)).toBe(d.toLocaleDateString(kod, b));
        expect(saatDakika(d)).toBe(d.toLocaleTimeString(kod, { hour: "numeric", minute: "2-digit" }));
      }
    }
  });

  it("öteki dillerde sistemin biçimi kullanılır", () => {
    dilKur("de", {});
    expect(tarih(new Date(1994, 7, 21), { day: "numeric", month: "long", year: "numeric" })).toBe("21. August 1994");
  });
});

describe("takvimin dar yeri", () => {
  it("kısa ay ve gün adı noktasız, kendi verimiz olan dillerde de ad olarak", () => {
    const d = new Date(2026, 1, 6);
    for (const [kod, ay, gun] of [["en", "Feb", "Fri"], ["de", "Feb", "Fr"], ["mk", "фев", "пет"], ["sq", "shk", "pre"], ["ja", "2月", "金"]] as const) {
      dilKur(kod, {});
      expect([kisaAy(d), kisaGun(d)]).toEqual([ay, gun]);
    }
    dilKur("th", {});
    expect(kisaAy(d)).toBe("ก.พ.");
  });
});

describe("cümle içinde gün", () => {
  it("ayın ilki Fransızca, İtalyanca ve Portekizcede sıra sayısıyla yazılır", () => {
    const ilk = new Date(2001, 3, 1);
    for (const [kod, beklenen] of [["fr", "dimanche 1er avril"], ["it", "domenica 1º aprile"], ["pt", "domingo, 1º de abril"], ["es", "domingo, 1 de abril"], ["ca", "diumenge, 1 d’abril"]] as const) {
      dilKur(kod, {});
      expect(tarih(ilk, { weekday: "long", day: "numeric", month: "long" }).replace("'", "’")).toBe(beklenen);
    }
    dilKur("fr", {});
    expect(tarih(new Date(2001, 3, 11), { day: "numeric", month: "long", year: "numeric" })).toBe("11 avril 2001");
    expect(tarih(ilk, { month: "long", year: "numeric" })).toBe("avril 2001");
  });

  it("gün adı dilin yazdığı gibi: yalnız ilk harfi küçülür, Almanca ve İngilizcede büyük kalır", () => {
    for (const [kod, ad, beklenen] of [["fr", "Mercredi (nuit, Rahu)", "mercredi (nuit, Rahu)"], ["tr", "Çarşamba (gece, Rahu)", "çarşamba (gece, Rahu)"], ["de", "Freitag", "Freitag"], ["en", "Friday", "Friday"], ["ja", "金曜日", "金曜日"]] as const) {
      dilKur(kod, {});
      expect(cumledeGun(ad)).toBe(beklenen);
    }
  });
});
