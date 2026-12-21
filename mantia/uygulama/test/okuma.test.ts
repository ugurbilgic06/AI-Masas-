import { describe, expect, it } from "vitest";
import { altigram, altigramNo, altigramOzeti, altigramSimgesi, paraAt } from "../src/okuma/iching";
import { DESTE, kartAdiEn, kartCek } from "../src/okuma/tarot";

describe("I Ching", () => {
  it("bilinen altıgramlar", () => {
    expect(altigramNo([true, true, true, true, true, true])).toBe(1);
    expect(altigramNo([false, false, false, false, false, false])).toBe(2);
    // 11 Barış: alt üçlü gök (yang), üst üçlü yer (yin).
    expect(altigramNo([true, true, true, false, false, false])).toBe(11);
    expect(altigramNo([false, false, false, true, true, true])).toBe(12);
    // 63: alt ateş (101), üst su (010).
    expect(altigramNo([true, false, true, false, true, false])).toBe(63);
    expect(altigramSimgesi(1)).toBe("䷀");
    expect(altigramSimgesi(64)).toBe("䷿");
  });

  it("64 altıgramın hepsi bir kez", () => {
    const g = new Set<number>();
    for (let i = 0; i < 64; i++) g.add(altigramNo([0, 1, 2, 3, 4, 5].map((b) => ((i >> b) & 1) === 1)));
    expect(g.size).toBe(64);
  });

  it("değişen çizgiler dönüşen altıgramı verir", () => {
    const a = altigram([9, 7, 7, 8, 8, 6]);
    // 9 7 7 → alt gök; 8 8 6 → üst yer: 11. 9→yin, 6→yang: alt 011 rüzgâr, üst 001 dağ → 18.
    expect(a.no).toBe(11);
    expect(a.degisenler).toEqual([1, 6]);
    expect(a.donusen).toEqual({ no: 18, ad: "Work on What Has Been Spoiled" });
    expect(altigramOzeti(a)).toBe("Hexagram 11 Peace (earth over heaven); changing lines 1, 6 → hexagram 18 Work on What Has Been Spoiled");
  });

  it("para atışı 6-9", () => {
    for (let i = 0; i < 50; i++) expect([6, 7, 8, 9]).toContain(paraAt());
  });
});

describe("tarot", () => {
  it("78 kart, adlar", () => {
    expect(DESTE).toHaveLength(78);
    expect(new Set(DESTE).size).toBe(78);
    expect(kartAdiEn("star")).toBe("The Star");
    expect(kartAdiEn("three-of-cups")).toBe("Three of Cups");
    expect(kartAdiEn("king-of-pentacles")).toBe("King of Pentacles");
  });

  it("çekilen kartlar tekrarsız", () => {
    const c = kartCek(10);
    expect(new Set(c.map((x) => x.kart)).size).toBe(10);
  });
});
