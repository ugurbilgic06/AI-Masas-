import { afterAll, describe, expect, it } from "vitest";
import { dilKur, type DilKodu } from "../src/dil/dil";
import { saatDakika, tarih, type TarihBicimi } from "../src/dil/tarih";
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
