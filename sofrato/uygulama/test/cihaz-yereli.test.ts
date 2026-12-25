import { afterEach, describe, expect, it } from "vitest";
import { cihazBolgesi, cihazIlkGunu, cihazOlcusu } from "../src/cekirdek/cihazYereli";

const kur = (v: unknown) => ((globalThis as { SOFRATO_YEREL?: unknown }).SOFRATO_YEREL = v);

describe("iPhone kabuğundan gelen bölge, ölçü ve haftanın ilk günü", () => {
  afterEach(() => delete (globalThis as { SOFRATO_YEREL?: unknown }).SOFRATO_YEREL);

  it("yoksa hepsi bilinmiyor (Android ve tarayıcı dil etiketine düşer)", () => {
    expect(cihazBolgesi()).toBeNull();
    expect(cihazOlcusu()).toBeNull();
    expect(cihazIlkGunu()).toBeNull();
  });

  it("Almanya'da İngilizce telefon: metrik, pazartesi", () => {
    kur({ bolge: "DE", olcu: "metrik", ilkGun: 2 });
    expect(cihazBolgesi()).toBe("DE");
    expect(cihazOlcusu()).toBe("metrik");
    expect(cihazIlkGunu()).toBe(1);
  });

  it("ABD'de Türkçe telefon: ABD ölçüsü, pazar", () => {
    kur({ bolge: "US", olcu: "abd", ilkGun: 1 });
    expect(cihazOlcusu()).toBe("abd");
    expect(cihazIlkGunu()).toBe(7);
  });

  it("cumartesi başlayan hafta ve bozuk değerler", () => {
    kur({ bolge: "de", olcu: "uk", ilkGun: 7 });
    expect(cihazBolgesi()).toBeNull();
    expect(cihazOlcusu()).toBeNull();
    expect(cihazIlkGunu()).toBe(6);
    kur({ bolge: "", olcu: "metrik", ilkGun: 0 });
    expect(cihazBolgesi()).toBeNull();
    expect(cihazIlkGunu()).toBeNull();
  });
});
