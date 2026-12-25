import { describe, expect, it } from "vitest";
import veri from "../../web/tarifler.json";
import { adimSureleri, hedefDk, planYazisi, sofraPlani } from "../src/icerik/sofra";
import type { Tarif } from "../src/icerik/tipler";

const tarifler = veri.tarifler as unknown as Tarif[];
const tarif = (id: string) => tarifler.find((p) => p.id === id)!;
const gercek = tarifler.filter((p) => p.adimlar.length && p.sure_dk);

describe("sofra: adım süreleri", () => {
  it("hedeften dakika okur", () => {
    expect(hedefDk("3-4 dk")).toBe(4);
    expect(hedefDk("10 dakika")).toBe(10);
    expect(hedefDk("1 saat")).toBe(60);
    expect(hedefDk("1,5 saat")).toBe(90);
    expect(hedefDk("5–7 min")).toBe(7);
    expect(hedefDk("63 °C")).toBeNull();
    expect(hedefDk("pürüzsüz")).toBeNull();
    expect(hedefDk(undefined)).toBeNull();
  });

  it("her tarifte adım sayısı kadar süre, aktif toplam aktif_dk, toplam en az sure_dk", () => {
    for (const p of gercek) {
      const s = adimSureleri(p);
      expect(s.length).toBe(p.adimlar.length);
      expect(s.every((x) => x.aktif >= 1 && x.bekle >= 0 && Number.isInteger(x.aktif) && Number.isInteger(x.bekle))).toBe(true);
      const aktif = s.reduce((a, x) => a + x.aktif, 0);
      if (p.aktif_dk) expect(aktif, p.id).toBe(Math.max(p.adimlar.length, p.aktif_dk));
      const toplam = aktif + s.reduce((a, x) => a + x.bekle, 0);
      expect(toplam, p.id).toBeGreaterThanOrEqual(p.sure_dk!);
    }
  });
});

describe("sofra: plan", () => {
  const secim = ["mercimek-corbasi", "firinda-butun-tavuk", "sutlac"].map(tarif).filter(Boolean);

  it("her adım bir kez, yemek içinde sırası korunur", () => {
    expect(secim.length).toBe(3);
    const plan = sofraPlani(secim);
    expect(plan.length).toBe(secim.reduce((a, p) => a + p.adimlar.length, 0));
    for (const p of secim) {
      const adimlar = plan.filter((s) => s.tarif === p.id);
      expect(adimlar.map((s) => s.adim)).toEqual(p.adimlar.map((_, i) => i));
      // Bir adım, önceki adım (beklemesiyle birlikte) bitmeden başlamaz; son adım servise yetişir.
      for (let i = 1; i < adimlar.length; i++) expect(adimlar[i].basla).toBeGreaterThanOrEqual(adimlar[i - 1].basla + adimlar[i - 1].aktif + adimlar[i - 1].bekle);
      const son = adimlar[adimlar.length - 1];
      expect(son.basla + son.aktif + son.bekle).toBeLessThanOrEqual(0);
    }
  });

  it("aşçının elle yaptığı işler üst üste binmez, saat sırasıyla döner", () => {
    const plan = sofraPlani(secim);
    for (let i = 1; i < plan.length; i++) expect(plan[i].basla).toBeGreaterThanOrEqual(plan[i - 1].basla);
    const araliklar = plan.map((s) => [s.basla, s.basla + s.aktif] as const).sort((a, b) => a[0] - b[0]);
    for (let i = 1; i < araliklar.length; i++) expect(araliklar[i][0]).toBeGreaterThanOrEqual(araliklar[i - 1][1]);
  });

  it("bütün 2-4'lü seçimlerde geçerli plan (örnekler)", () => {
    for (let k = 0; k < gercek.length - 3; k += 3) {
      const s = gercek.slice(k, k + 2 + (k % 3));
      const plan = sofraPlani(s);
      expect(plan.length).toBe(s.reduce((a, p) => a + p.adimlar.length, 0));
      expect(plan.every((x) => x.basla <= 0 && Number.isInteger(x.basla))).toBe(true);
    }
  });

  it("uzun beklemeli tatlı erken başlar, plan yazısı sunucu biçiminde", () => {
    const plan = sofraPlani(secim);
    expect(plan[0].tarif === "sutlac" || plan[0].tarif === "firinda-butun-tavuk").toBe(true);
    const yazi = planYazisi(plan);
    expect(yazi.split(",").length).toBe(plan.length);
    expect(yazi).toMatch(/^([a-z0-9-]+\.\d+\.\d+)(,[a-z0-9-]+\.\d+\.\d+)*$/);
  });
});
