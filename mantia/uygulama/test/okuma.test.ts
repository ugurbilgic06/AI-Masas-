import { afterEach, describe, expect, it } from "vitest";
import { dilKur } from "../src/dil/dil";
import { bolumEtiketleri } from "../src/icerik/dayanaklar";
import type { YorumBolumu } from "../src/okuma/dayanak";
import { altigram, altigramNo, altigramOzeti, altigramSimgesi, donusenCizgiler, paraAt } from "../src/okuma/iching";
import { kartNo, kartResmi } from "../src/okuma/deste";
import { duz } from "../src/cekirdek/yardimci";
import { DESTE, kartAdi, kartAdiEn, kartCek } from "../src/okuma/tarot";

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

  it("dönüşen altıgramın çizgileri sabittir ve kendi altıgramını verir", () => {
    const c = donusenCizgiler([9, 7, 7, 8, 8, 6]);
    expect(c).toEqual([8, 7, 7, 8, 8, 7]);
    expect(altigram(c)).toMatchObject({ no: 18, degisenler: [], donusen: null });
  });

  it("para atışı 6-9", () => {
    for (let i = 0; i < 50; i++) expect([6, 7, 8, 9]).toContain(paraAt());
  });
});

describe("tarot", () => {
  afterEach(() => dilKur("en", {}));

  it("78 kart, adlar", () => {
    expect(DESTE).toHaveLength(78);
    expect(new Set(DESTE).size).toBe(78);
    expect(kartAdiEn("star")).toBe("The Star");
    expect(kartAdiEn("three-of-cups")).toBe("Three of Cups");
    expect(kartAdiEn("king-of-pentacles")).toBe("King of Pentacles");
  });

  it("uzun adın bölünme yeri ekranda kalır, paylaşılan metne geçmez", () => {
    dilKur("de", { "The High Priestess": "Die Hohe\u00adpriesterin" });
    expect(kartAdi("high-priestess")).toBe("Die Hohe\u00adpriesterin");
    expect(duz(kartAdi("high-priestess"))).toBe("Die Hohepriesterin");
  });

  it("kartın üstündeki sayı", () => {
    expect(["fool", "wheel-of-fortune", "world", "ace-of-wands", "ten-of-swords"].map(kartNo)).toEqual(["0", "X", "XXI", "I", "X"]);
    expect(["page-of-cups", "queen-of-pentacles"].map(kartNo)).toEqual(["", ""]);
  });

  it("her kartın kendi resmi var", () => {
    expect(new Set(DESTE.map(kartResmi)).size).toBe(78);
    expect(DESTE.filter((k) => !kartResmi(k)?.includes(k))).toEqual([]);
    expect(kartResmi("joker")).toBeUndefined();
  });

  it("çekilen kartlar tekrarsız", () => {
    const c = kartCek(10);
    expect(new Set(c.map((x) => x.kart)).size).toBe(10);
  });
});

describe("yorum bölümünün etiketi", () => {
  const b = (x: Partial<YorumBolumu>): YorumBolumu => ({ tip: "parca", metin: "…", ...x });

  it("tarotta anlatılan kartın adı ya da bütün kartlar", () => {
    expect(bolumEtiketleri("tarot", b({ kart: "hermit" }))).toEqual([{ glif: "", ad: "The Hermit" }]);
    expect(bolumEtiketleri("tarot", b({ kart: "hepsi" }))).toEqual([{ glif: "", ad: "All the cards together" }]);
    expect(bolumEtiketleri("tarot", b({}))).toEqual([]);
  });

  it("I Ching'de çizgi, altıgram ya da dönüştüğü altıgram", () => {
    const c = [9, 7, 7, 8, 8, 6];
    expect(bolumEtiketleri("iching", b({ yer: "LINE 1" }), c)).toEqual([{ glif: "", ad: "Line 1" }]);
    expect(bolumEtiketleri("iching", b({ yer: "HEXAGRAM" }), c)).toEqual([{ glif: "11", ad: "Peace" }]);
    expect(bolumEtiketleri("iching", b({ yer: "SECOND" }), c)).toEqual([{ glif: "18", ad: "Work on What Has Been Spoiled" }]);
    // Değişen çizgi yoksa dönüşen altıgram da yoktur; çizgiler eksikse etiket yazılmaz.
    expect(bolumEtiketleri("iching", b({ yer: "SECOND" }), [7, 7, 7, 8, 8, 8])).toEqual([]);
    expect(bolumEtiketleri("iching", b({ yer: "LINE 1" }), [7, 7])).toEqual([]);
  });

  it("elde ve fincanda etiket yok: fotoğraf gösterir", () => {
    expect(bolumEtiketleri("el", b({ yer: "HEART" }))).toEqual([]);
    expect(bolumEtiketleri("kahve", b({ yer: "2" }))).toEqual([]);
  });
});
