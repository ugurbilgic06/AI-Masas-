import { describe, expect, it } from "vitest";
import { adSayilari, indirge, keltAgaci, kisiselDongu, latinHarfler, melekSayisi, tayGunu, tzolkin, yasamYolu } from "../src/gok/sayi";

describe("numeroloji ve küçük gelenekler", () => {
  it("indirgeme usta sayıları korur", () => {
    expect(indirge(29)).toBe(11);
    expect(indirge(29, false)).toBe(2);
    expect(indirge(1990)).toBe(1);
    expect(indirge(4)).toBe(4);
  });

  it("yaşam yolu", () => {
    expect(yasamYolu(1990, 7, 14)).toBe(4);
    expect(yasamYolu(1987, 11, 29)).toBe(11); // ay 11, gün 29→11, yıl 1987→25→7; 11+11+7 = 29 → 11
  });

  it("kişisel yıl 1-9", () => {
    const d = kisiselDongu(7, 14, { yil: 2026, ay: 12, gun: 21 });
    expect(d.yil).toBe(indirge(7 + 5 + 10, false));
    expect(d.yil).toBeGreaterThanOrEqual(1);
    expect(d.yil).toBeLessThanOrEqual(9);
  });

  it("ad sayıları ve harf indirgeme", () => {
    expect(latinHarfler("Zoë Ñúñez-Łukasz")).toBe("zoenunezlukasz");
    expect(latinHarfler("Мария")).toBeNull();
    const a = adSayilari("John")!; // j1 o6 h8 n5 = 20 → 2; sesli o=6; sessiz 14 → 5
    expect(a).toEqual({ ifade: 2, ruh: 6, kisilik: 5 });
  });

  it("Tzolk'in: 2012-12-21 = 4 Ajaw, 1 gün sonra 5 Imix", () => {
    expect(tzolkin(2012, 12, 21)).toEqual({ ton: 4, isaret: "ajaw" });
    expect(tzolkin(2012, 12, 22)).toEqual({ ton: 5, isaret: "imix" });
    expect(tzolkin(2013, 9, 8).ton).toBe(((4 + 261) % 13) || 13);
  });

  it("Tay günü: çarşamba akşamı Rahu", () => {
    expect(tayGunu(3, 10)).toBe("wednesday");
    expect(tayGunu(3, 19)).toBe("wednesday-night");
    expect(tayGunu(3, null)).toBe("wednesday");
    expect(tayGunu(0, 19)).toBe("sunday");
  });

  it("Kelt ağaçları sınırları", () => {
    expect(keltAgaci(12, 24)).toBe("birch");
    expect(keltAgaci(1, 20)).toBe("birch");
    expect(keltAgaci(1, 21)).toBe("rowan");
    expect(keltAgaci(7, 14)).toBe("holly");
    expect(keltAgaci(9, 29)).toBe("vine");
    expect(keltAgaci(9, 30)).toBe("ivy");
    expect(keltAgaci(12, 23)).toBe("elder");
  });

  it("melek sayısı desenleri", () => {
    expect(melekSayisi("11:11")).toEqual({ sayi: "1111", desen: "repeating", kok: 4 });
    expect(melekSayisi("1212")!.desen).toBe("repeating");
    expect(melekSayisi("1221")!.desen).toBe("mirror");
    expect(melekSayisi("1234")!.desen).toBe("sequence");
    expect(melekSayisi("947")!.desen).toBe("mixed");
    expect(melekSayisi("7")).toBeNull();
  });
});
