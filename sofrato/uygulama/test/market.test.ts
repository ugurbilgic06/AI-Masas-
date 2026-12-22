import { describe, expect, it } from "vitest";
import veri from "../../web/tarifler.json";
import { aramaAdi, etiketUlkesi, MARKETLER, marketSorgusu, sepetKalemi, ulkeMarketleri } from "../src/icerik/market";
import { alisverisListesi } from "../src/icerik/alisveris";
import type { Tarif } from "../src/icerik/tipler";

const tarifler = veri.tarifler as unknown as Tarif[];
const tarif = (id: string) => tarifler.find((p) => p.id === id)!;

describe("Marketler", () => {
  it("ülkeye göre: Türkiye'de beş market (Migros önce), ABD ve Kanada'da Instacart, başka yerde yok", () => {
    expect(ulkeMarketleri("TR").map((m) => m.id)).toEqual(["migros", "migros-hemen", "carrefoursa", "sok", "a101"]);
    expect(ulkeMarketleri("US").map((m) => m.id)).toEqual(["instacart"]);
    expect(ulkeMarketleri("CA").map((m) => m.id)).toEqual(["instacart"]);
    expect(ulkeMarketleri("GB").map((m) => m.id)).toEqual(["tesco"]);
    expect(ulkeMarketleri("DE")).toEqual([]);
    expect(ulkeMarketleri(null)).toEqual([]);
  });

  it("arama adresleri https ve sorgu kodlanmış", () => {
    for (const m of MARKETLER) {
      const u = new URL(m.ara("kırmızı biber & tuz"));
      expect(u.protocol, m.id).toBe("https:");
      expect(decodeURIComponent(u.search), m.id).toContain("kırmızı biber & tuz");
    }
    expect(MARKETLER.find((m) => m.id === "migros")!.ara("domates")).toBe("https://www.migros.com.tr/arama?q=domates");
    expect(MARKETLER.find((m) => m.id === "a101")!.ara("süt")).toBe("https://www.a101.com.tr/arama?k=s%C3%BCt");
  });

  it("Getir yok (sitesi robot denetimi gösteriyor)", () => {
    expect(MARKETLER.some((m) => /getir/i.test(m.id + m.ad))).toBe(false);
  });

  it("ülke dil etiketinden: bölgeli etiket, yazı sistemli etiket, bölgesiz etiket", () => {
    expect(etiketUlkesi(["tr-TR"])).toBe("TR");
    expect(etiketUlkesi(["en"])).toBe(null);
    expect(etiketUlkesi(["en", "en-US"])).toBe("US");
    expect(etiketUlkesi(["zh-Hant-TW"])).toBe("TW");
    expect(etiketUlkesi(["es-419"])).toBe(null);
    expect(etiketUlkesi(["pt_BR"])).toBe("BR");
  });
});

describe("Markette aranacak ad", () => {
  it("ilk seçenek, parantezsiz", () => {
    expect(aramaAdi("tereyağı ya da zeytinyağı")).toBe("tereyağı");
    expect(aramaAdi("tuz, karabiber, muskat")).toBe("tuz");
    expect(aramaAdi("domates (3 adet)")).toBe("domates");
    expect(aramaAdi("butter or olive oil")).toBe("butter");
    expect(aramaAdi("  taze   nane ")).toBe("taze nane");
  });

  it("Türk marketinde Türkçe ad, diğerlerinde ekrandaki ad", () => {
    const k = { ara: "tomatoes", ara_tr: "domates" };
    expect(marketSorgusu(MARKETLER.find((m) => m.id === "migros")!, k)).toBe("domates");
    expect(marketSorgusu(MARKETLER.find((m) => m.id === "instacart")!, k)).toBe("tomatoes");
  });

  it("alışveriş listesi kalemleri arama adı ve ölçüleri taşır", () => {
    const liste = alisverisListesi([{ tarif: tarif("menemen"), r: 1 }], [], false);
    expect(liste.length).toBeGreaterThan(0);
    for (const k of liste) {
      expect(k.ara, k.anahtar).toBeTruthy();
      expect(k.ara_tr, k.anahtar).toBeTruthy();
      expect(k.ara_tr).not.toMatch(/ ya da |\(/);
    }
    const domates = liste.find((k) => k.ara_tr.includes("domates"));
    expect(domates?.olculer.length).toBeGreaterThan(0);
  });
});

describe("Instacart satırı", () => {
  it("bilinen birimler Instacart adıyla, tatlı kaşığı bir teaspoon, bilinmeyenler atlanır", () => {
    expect(sepetKalemi({ ara: "tomatoes", olculer: [{ birim: "adet", miktar: 3 }] })).toEqual({ ad: "tomatoes", olculer: [{ birim: "each", miktar: 3 }] });
    expect(sepetKalemi({ ara: "sugar", olculer: [{ birim: "tatlı kaşığı", miktar: 1.5 }, { birim: "çay kaşığı", miktar: 1 }] })).toEqual({
      ad: "sugar",
      olculer: [{ birim: "teaspoon", miktar: 2.5 }],
    });
    expect(sepetKalemi({ ara: "parsley", olculer: [{ birim: "tutam", miktar: 1 }, { birim: "g", miktar: 0 }] })).toEqual({ ad: "parsley", olculer: [] });
    expect(sepetKalemi({ ara: "flour", olculer: [{ birim: "su bardağı", miktar: 2 }, { birim: "g", miktar: 50 }] }).olculer).toEqual([
      { birim: "cup", miktar: 2 },
      { birim: "gram", miktar: 50 },
    ]);
  });
});
