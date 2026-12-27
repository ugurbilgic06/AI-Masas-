import { afterEach, describe, expect, it } from "vitest";
import { dilKur } from "../src/dil/dil";
import { alisverisListesi } from "../src/icerik/alisveris";
import { sepetKalemi } from "../src/icerik/market";
import { malzemeNotu, miktarYaz, olcuKur, yuvarla } from "../src/icerik/olcu";
import { malzemeOku, type Katalog, type Malzeme, type Tarif } from "../src/icerik/tipler";
import turkce from "../../web/tarifler.json";

const CEVRILMIS = import.meta.glob<Katalog>("../../web/diller/*/tarifler.json", { eager: true, import: "default" });
const DILLER = Object.keys(CEVRILMIS).map((yol) => yol.split("/").at(-2) as string);
const katalog = (dil: string): Katalog => (dil === "tr" ? (turkce as unknown as Katalog) : CEVRILMIS[`../../web/diller/${dil}/tarifler.json`]);

const EN = {
  "{0} ml": "{0} ml",
  "{0} l": "{0} l",
  "{0} g": "{0} g",
  "{0} kg": "{0} kg",
  "{0} yemek kaşığı": "{0} tbsp",
  "{0} çay kaşığı": "{0} tsp",
  "{0} bardak (ABD ölçüsü, 240 ml)": { one: "{0} cup", other: "{0} cups" },
  "{0} ons (oz)": "{0} oz",
  "{0} libre (lb)": "{0} lb",
};
const un = (miktar: number, not?: string): Malzeme => ({ ad: "all-purpose flour", ad_tr: "un", miktar, birim: "su bardağı", ...(not ? { not } : {}) });
const kur = (olcu: "metrik" | "abd") => {
  dilKur("en", EN);
  olcuKur(olcu);
};

afterEach(() => {
  dilKur("tr", {});
  olcuKur("tr");
});

describe("bardakla ölçülen kuru malzeme", () => {
  it("ABD ölçüsünde un ve şeker bardağı bardağına gider: hacimden çevrilse un beşte bir eksik kalır", () => {
    kur("abd");
    expect(miktarYaz(un(4))).toBe("4 cups");
    expect(miktarYaz(un(3.5))).toBe("3½ cups");
    expect(miktarYaz(un(1))).toBe("1 cup");
    expect(miktarYaz({ ad: "granulated sugar", ad_tr: "toz şeker", miktar: 0.33, birim: "su bardağı" })).toBe("⅓ cup");
    // Taneli malzeme ve sıvı hacimle: pirinç ile suyun oranı bozulmaz.
    expect(miktarYaz({ ad: "Baldo rice", ad_tr: "baldo pirinç", miktar: 1.5, birim: "su bardağı" })).toBe("1¼ cups");
    expect(miktarYaz({ ad: "hot water", ad_tr: "sıcak su", miktar: 2.25, birim: "su bardağı" })).toBe("2 cups");
    expect(miktarYaz({ ad: "milk", ad_tr: "süt", miktar: 0.75, birim: "su bardağı" })).toBe("⅔ cup");
  });

  it("metrikte gramla yazılır; notta ağırlık varsa o geçerlidir ve not yinelenmez", () => {
    kur("metrik");
    expect(miktarYaz(un(1))).toBe("125 g");
    expect(miktarYaz(un(3.5, "about 450 g"))).toBe("450 g");
    expect(malzemeNotu(un(3.5, "about 450 g"))).toBe("");
    expect(malzemeNotu(un(3, "plus extra for rolling"))).toBe("plus extra for rolling");
    expect(miktarYaz(un(4, "about 500 g"), 2)).toBe("1 kg");
    expect(miktarYaz(un(4, "about 500 g"), 2.5)).toBe("1¼ kg");
    expect(miktarYaz({ ad: "milk", ad_tr: "süt", miktar: 1, birim: "su bardağı" })).toBe("200 ml");
  });

  it("nottaki ağırlık porsiyonla birlikte değişir, başka notlar değişmez", () => {
    olcuKur("tr");
    const m: Malzeme = { ad: "un", miktar: 4, birim: "su bardağı", not: "yaklaşık 500 g" };
    expect([miktarYaz(m), malzemeNotu(m)]).toEqual(["4 su bardağı", "yaklaşık 500 g"]);
    expect([miktarYaz(m, 0.5), malzemeNotu(m, 0.5)]).toEqual(["2 su bardağı", "yaklaşık 250 g"]);
    expect(malzemeNotu({ ad: "brokoli", miktar: 1, birim: "adet", not: "yaklaşık 500 g" }, 2)).toBe("yaklaşık 500 g");
    kur("abd");
    expect(malzemeNotu(un(4, "about 500 g"), 1.5)).toBe("about 750 g");
    dilKur("bn", {});
    expect(malzemeNotu(un(4, "প্রায় ৫০০ গ্রাম"), 1.5)).toBe("প্রায় ৭৫০ গ্রাম");
  });

  it("katalogda bardakla yazılan her malzeme ya sıvıdır ya da gramı bilinir", () => {
    dilKur("en", EN);
    olcuKur("metrik");
    const sivi = /(^|\s)(su|suyu|süt|sirkesi|şarap|yoğurt|kahve)(\s|$)|yağı?(\s|$)|domates/;
    for (const p of katalog("tr").tarifler)
      for (const m of p.malzemeler.map(malzemeOku))
        if (m.birim === "su bardağı") expect(`${m.ad}: ${miktarYaz(m)}`).toMatch(sivi.test(m.ad) ? / (ml|l)$/ : / (g|kg)$/);
  });

  it("hamurun tuzu başka dillerde de unun yüzde üçünü geçmez (tatlı kaşığı 1 tsp, 2 değil)", () => {
    kur("metrik");
    const gram = (yazi: string) => (yazi.endsWith(" kg") ? 1000 : 1) * Number.parseFloat(yazi);
    let hamur = 0;
    for (const p of katalog("tr").tarifler) {
      const mz = p.malzemeler.map(malzemeOku);
      const unu = mz.find((m) => m.ad === "un" && (m.birim === "su bardağı" || m.birim === "g"));
      const tuz = mz.find((m) => m.ad === "tuz" && m.birim === "tatlı kaşığı");
      if (!unu || !tuz) continue;
      hamur++;
      const kasik = Number.parseFloat(miktarYaz(tuz).replace("1½", "1.5").replace("½", "0.5"));
      expect((kasik * 6) / gram(miktarYaz(unu)), p.id).toBeLessThan(0.03);
    }
    expect(hamur).toBeGreaterThan(5);
  });

  it("un ve şeker notlarındaki ağırlık bütün dillerde okunur ve Türkçedekiyle aynıdır", () => {
    olcuKur("metrik");
    dilKur("en", EN);
    const asil = katalog("tr").tarifler;
    expect(DILLER.length).toBe(40);
    for (const d of DILLER) {
      katalog(d).tarifler.forEach((p, i) =>
        p.malzemeler.map(malzemeOku).forEach((m, j) => {
          const tr = malzemeOku(asil[i].malzemeler[j]);
          if (tr.birim !== "su bardağı" || !/\d{3}/.test(tr.not ?? "")) return;
          expect(tr.not).toMatch(/^yaklaşık \d{3} g$/);
          expect(`${d} ${p.id}: ${miktarYaz(m)}`).toBe(`${d} ${p.id}: ${miktarYaz(tr)}`);
          expect(malzemeNotu(m)).toBe("");
        }),
      );
    }
  });
});

describe("birim yazılışı ve küsur", () => {
  it("üretilen tarifteki 'gram' ve 'bardak' da çevrilir", () => {
    kur("abd");
    expect(miktarYaz({ ad: "flour", miktar: 240, birim: "gram" })).toBe("8½ oz");
    expect(miktarYaz({ ad: "milk", miktar: 1, birim: "bardak" })).toBe("¾ cup");
    olcuKur("metrik");
    expect(miktarYaz({ ad: "flour", miktar: 240, birim: "gram" })).toBe("240 g");
    expect(yuvarla(133, "gram")).toBe(130);
    expect(sepetKalemi({ ara: "flour", olculer: [{ birim: "gram", miktar: 240 }] }).olculer).toEqual([{ birim: "gram", miktar: 240 }]);
  });

  it("birden küçük miktarın sayısı hiçbir dilde kaybolmaz", () => {
    // Arapça ve İbranicede tekil biçim sayısız yazılıyordu: "½ çay kaşığı" yerine "bir çay kaşığı" görünüyordu.
    const sozlukler = import.meta.glob<Record<string, string | Record<string, string>>>("../src/diller/*.json", { eager: true, import: "default" });
    const birimler = ["su bardağı", "yemek kaşığı", "çay kaşığı", "adet", "tane", "diş", "demet", "paket", "dal", "avuç", "parmak boyu", "dilim", "tutam"];
    let dil = 0;
    for (const [yol, s] of Object.entries(sozlukler)) {
      if (yol.endsWith("kaynak.json")) continue;
      dilKur(yol.split("/").at(-1)!.replace(".json", "") as Parameters<typeof dilKur>[0], s);
      dil++;
      for (const o of ["metrik", "abd"] as const) {
        olcuKur(o);
        for (const birim of birimler) {
          const yazi = miktarYaz({ ad: "x", miktar: 0.5, birim });
          if (birim === "su bardağı") expect(yazi, `${yol} ${birim}`).not.toMatch(/[(（]/);
          if (o === "abd" || birim !== "su bardağı") expect(yazi, `${yol} ${birim}`).toContain("½");
        }
      }
    }
    expect(dil).toBe(40);
  });

  it("tam sayılar ve küsurlar aynı rakamlarla yazılır", () => {
    dilKur("bn", { "{0} yemek kaşığı": "{0} টে.চা." });
    olcuKur("metrik");
    expect(miktarYaz({ ad: "x", miktar: 1.5, birim: "yemek kaşığı" })).toBe("১½ টে.চা.");
    // Sağdan sola yazıda sayı bütün kalır, yoksa ekranda "½1" görünür.
    dilKur("he", { "{0} yemek kaşığı": "{0} כפות" });
    expect(miktarYaz({ ad: "x", miktar: 1.5, birim: "yemek kaşığı" })).toBe("\u20661½\u2069 כפות");
  });

  it("taze soğan başka dillerde yalnız sayıyla yazılır", () => {
    kur("metrik");
    expect(miktarYaz({ ad: "scallions", ad_tr: "taze soğan", miktar: 4, birim: "dal" })).toBe("4");
  });

  it("üçte bir kesir işaretiyle yazılır", () => {
    olcuKur("tr");
    expect(miktarYaz({ ad: "pirinç", miktar: 0.33, birim: "su bardağı" })).toBe("⅓ su bardağı");
    expect(miktarYaz({ ad: "süt", miktar: 1.67, birim: "su bardağı" })).toBe("1⅔ su bardağı");
  });

  it("alışveriş listesinde un ve şeker de aynı kuralla toplanır", () => {
    const tarif = (id: string, miktar: number): Tarif => ({ ...katalog("en").tarifler[13], id, malzemeler: [un(miktar)] });
    const liste = () => alisverisListesi([{ tarif: tarif("a", 3), r: 1 }, { tarif: tarif("b", 1), r: 2 }], [], false).map((k) => k.miktar);
    kur("abd");
    expect(liste()).toEqual(["5 cups"]);
    olcuKur("metrik");
    expect(liste()).toEqual(["625 g"]);
  });
});
