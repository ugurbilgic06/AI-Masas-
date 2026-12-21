import { beforeEach, describe, expect, it } from "vitest";
import { durumAdresi } from "../src/cekirdek/api";
import { kayitYukle, yereliSil } from "../src/cekirdek/depo";

// Vardan paneli yeni kullanıcı sayısı: yalnız cihaz kimliğinin üretildiği kurulum ilk açılış sayılır.
describe("ilk açılış işareti", () => {
  beforeEach(() => localStorage.removeItem("atolyem"));

  it("yeni kurulumda işaretli, kaydedilip yeniden yüklenince de", () => {
    const k = kayitYukle();
    expect(k.ilk_acilis).toBe(true);
    expect(kayitYukle().ilk_acilis).toBe(true);
    expect(kayitYukle().cihaz).toBe(k.cihaz);
  });

  it("güncelleyen kullanıcıda (kimlik var) işaret yok", () => {
    localStorage.setItem("atolyem", JSON.stringify({ cihaz: "eski-cihaz-0123456789", ilerleme: {} }));
    expect(kayitYukle().ilk_acilis).toBeUndefined();
  });

  it("Verilerimi sil işareti geri getirmez, kimlik kalır", () => {
    const k = kayitYukle();
    const s = yereliSil(k.cihaz);
    expect(s.ilk_acilis).toBeUndefined();
    expect(kayitYukle().ilk_acilis).toBeUndefined();
    expect(kayitYukle().cihaz).toBe(k.cihaz);
  });

  it("durum adresi ilk=1 ya da ilk=0 taşır, kimlik ve sürüm de", () => {
    const a = durumAdresi("abc-0123456789abcdef", false, true);
    expect(a).toMatch(/\/api\/durum\?cihaz=abc-0123456789abcdef&surum=[^&]+&ilk=1$/);
    expect(durumAdresi("abc-0123456789abcdef", true, false)).toMatch(/&ilk=0&yokla=1$/);
  });
});
