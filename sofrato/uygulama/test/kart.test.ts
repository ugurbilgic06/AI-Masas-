import { describe, expect, it } from "vitest";
import { kapak, kartEtiketi, satirlaraBol } from "../src/tasarim/paylasimKarti";

const olc = (s: string) => s.length * 10;

describe("paylaşım kartı", () => {
  it("başlığı en çok iki satıra böler, sığmazsa null döner", () => {
    expect(satirlaraBol("Menemen", olc, 200)).toEqual(["Menemen"]);
    expect(satirlaraBol("Mercimek çorbası", olc, 100)).toEqual(["Mercimek", "çorbası"]);
    expect(satirlaraBol("Çok uzun bir tarif adı burada", olc, 100)).toBeNull();
    expect(satirlaraBol("Karnabaharlıpatatesli", olc, 100)).toBeNull();
  });

  it("fotoğrafı kutuyu dolduracak biçimde ortadan kırpar", () => {
    // Dikey kare (720×1280) yataya yakın kutuya: üstten ve alttan kırpılır
    const k = kapak(720, 1280, 952, 840);
    expect(k.x).toBeCloseTo(0);
    expect(k.gen).toBeCloseTo(720);
    expect(k.yuk / k.gen).toBeCloseTo(840 / 952);
    expect(k.y).toBeCloseTo((1280 - k.yuk) / 2);
    // Yatay fotoğraf dikey kutuya: yanlardan kırpılır
    const y = kapak(4000, 3000, 900, 1000);
    expect(y.y).toBeCloseTo(0);
    expect(y.yuk).toBeCloseTo(3000);
    expect(y.x).toBeCloseTo((4000 - 2700) / 2);
  });

  it("etiket tarifin durumunu söyler", () => {
    expect(kartEtiketi(true, 7, 7)).toBe("Pişirdim");
    expect(kartEtiketi(false, 4, 7)).toBe("Sofrato'da · 4/7 adım");
    expect(kartEtiketi(false, 0, 0)).toBe("Sofrato'da");
  });
});
