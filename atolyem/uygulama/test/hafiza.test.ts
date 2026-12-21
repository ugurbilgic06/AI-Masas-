import { beforeEach, describe, expect, it } from "vitest";
import { ETIKET_EN, hafizaOku, hafizaSil, hafizaVarMi, hafizaYaz, kisalt, OZET_UZUNLUK, ozetMetni, SATIR_SAYISI, SATIR_UZUNLUK, sozAl, type Hafiza } from "../src/cekirdek/hafiza";
import { yereliSil } from "../src/cekirdek/depo";

const not = (ek: Partial<Hafiza> = {}): Hafiza => ({ t: 1_000, satirlar: ["Hoca: Güzel, üçüncü turdasın."], ders: 1, ...ek });

describe("hoca hafızası", () => {
  beforeEach(() => hafizaSil());

  it("proje başına yazılır, okunur, silinir", () => {
    expect(hafizaOku("tig-ilk-adim")).toBeNull();
    hafizaYaz("tig-ilk-adim", not({ sayac: { adim: 2, sira: 3, ilmek: 12 } }));
    hafizaYaz("amigurumi-top", not({ ders: 4 }));
    expect(hafizaOku("tig-ilk-adim")?.sayac).toEqual({ adim: 2, sira: 3, ilmek: 12 });
    expect(hafizaOku("amigurumi-top")?.ders).toBe(4);
    hafizaSil("tig-ilk-adim");
    expect(hafizaOku("tig-ilk-adim")).toBeNull();
    expect(hafizaVarMi()).toBe(true);
    hafizaSil();
    expect(hafizaVarMi()).toBe(false);
  });

  it("satır sayısı ve uzunluğu sınırlı, en yeni sözler kalır", () => {
    const uzun = "Hoca: " + "ilmek ".repeat(80);
    const satirlar = Array.from({ length: 12 }, (_, i) => (i === 11 ? uzun : `Hoca: söz ${i}`));
    hafizaYaz("p", not({ satirlar }));
    const h = hafizaOku("p")!;
    expect(h.satirlar).toHaveLength(SATIR_SAYISI);
    expect(h.satirlar[0]).toBe("Hoca: söz 4");
    expect(h.satirlar.at(-1)!.length).toBeLessThanOrEqual(SATIR_UZUNLUK);
    expect(h.satirlar.at(-1)!.endsWith("…")).toBe(true);
  });

  it("en çok 60 proje: en eskisi düşer", () => {
    for (let i = 0; i < 62; i++) hafizaYaz(`p${i}`, not({ t: 1_000 + i }));
    expect(hafizaOku("p0")).toBeNull();
    expect(hafizaOku("p1")).toBeNull();
    expect(hafizaOku("p2")).not.toBeNull();
    expect(hafizaOku("p61")).not.toBeNull();
  });

  it("bozuk kayıt okunmaz, uygulama çökmez", () => {
    localStorage.setItem("atolyem-hafiza", "{bozuk");
    expect(hafizaOku("p")).toBeNull();
    localStorage.setItem("atolyem-hafiza", JSON.stringify({ p: { satirlar: "yok" } }));
    expect(hafizaOku("p")).toBeNull();
    hafizaYaz("q", not());
    expect(hafizaOku("q")).not.toBeNull();
  });

  it("özet: önce son not, sonra hocanın sözleri; sınırı aşınca eski sözler düşer", () => {
    expect(ozetMetni([], null)).toBe("");
    expect(ozetMetni(["Hoca: Bir", "Hoca: İki"], "3. tur: 18 ilmek")).toBe('Ekrandaki son not: "3. tur: 18 ilmek"\nHoca: Bir\nHoca: İki');
    expect(ozetMetni(["Teacher: One"], "Round 3", ETIKET_EN)).toBe('Last note on screen: "Round 3"\nTeacher: One');
    const cok = Array.from({ length: 8 }, (_, i) => `Hoca: ${String(i).repeat(210)}`);
    const o = ozetMetni(cok, "not");
    expect(o.length).toBeLessThanOrEqual(OZET_UZUNLUK);
    expect(o.startsWith('Ekrandaki son not: "not"')).toBe(true);
    expect(o.endsWith("7".repeat(20))).toBe(true);
  });

  it("kısaltma ve etiketsiz söz", () => {
    expect(kisalt("  a   b  ", 10)).toBe("a b");
    expect(kisalt("abcdefghij", 5)).toBe("abcd…");
    expect(sozAl("Hoca: Güzel.")).toBe("Güzel.");
    expect(sozAl("Teacher: Nice.")).toBe("Nice.");
  });

  it("Verilerimi sil hafızayı da siler", () => {
    hafizaYaz("p", not());
    yereliSil("cihaz-kimligi-0123456789");
    expect(hafizaVarMi()).toBe(false);
  });
});
