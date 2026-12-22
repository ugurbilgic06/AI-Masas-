import { afterEach, describe, expect, it } from "vitest";
import { dilEslestir, dilKur, t, tb, yerel } from "../src/dil/dil";
import { listeYaz } from "../src/dil/bicim";
import { uyumsuzlukMetni } from "../src/icerik/profil";
import { sadelestir } from "../src/icerik/kesfet";
import { etiketAdi } from "../src/icerik/tipler";
import { saatDakika } from "../src/cekirdek/yardimci";

afterEach(() => dilKur("tr", {}));

describe("dil", () => {
  it("cihaz dilini eşler", () => {
    expect(dilEslestir("en-US")).toBe("en");
    expect(dilEslestir("pt_BR")).toBe("pt");
    expect(dilEslestir("zh-TW")).toBe("zh-Hant");
    expect(dilEslestir("zh-Hans-CN")).toBe("zh");
    expect(dilEslestir("iw")).toBe("he");
    expect(dilEslestir("no")).toBe("nb");
    expect(dilEslestir("tl")).toBe("fil");
    expect(dilEslestir("xx")).toBeNull();
  });

  it("Türkçede kaynağı yer tutucularla yazar", () => {
    expect(t("{0} adım", 3)).toBe("3 adım");
    expect(t("Adım {0}: {1}", 2, "Soğanı kavur")).toBe("Adım 2: Soğanı kavur");
  });

  it("sözlükten çevirir, çoğulu ilk argümana göre seçer, eksik anahtarda Türkçe kalır", () => {
    dilKur("en", { "Şefle pişir": "Cook with the chef", "{0} adım": { one: "{0} step", other: "{0} steps" } });
    expect(t("Şefle pişir")).toBe("Cook with the chef");
    expect(t("{0} adım", 1)).toBe("1 step");
    expect(t("{0} adım", 5)).toBe("5 steps");
    expect(t("Bilinmeyen")).toBe("Bilinmeyen");
  });

  it("sayı aralığı satır sonunda bölünmez", () => {
    dilKur("en", { "2-4 yemek seç": "pick 2–4 dishes", "Bu hafta": "Mon – Sun" });
    expect(t("2-4 yemek seç")).toBe("pick 2–\u20604 dishes");
    expect(t("Bu hafta")).toBe("Mon – Sun");
  });

  it("saat: Türkçede noktalı, 12 saatlik yerelde başta sıfır yok", () => {
    const d = new Date(2026, 11, 22, 20, 0);
    expect(saatDakika(d)).toBe("20.00");
    expect(saatDakika(new Date(2026, 11, 22, 9, 5))).toBe("09.05");
    dilKur("en", {});
    // Boşluk bölünmez: satır sonunda "PM" alt satıra inmez.
    expect(saatDakika(d)).toBe("8:00\u00a0PM");
  });

  it("tb yalnız <b> bırakır", () => {
    dilKur("en", { "<b>açık rıza</b> veriyorum": "I give <b>explicit consent</b><img src=x onerror=alert(1)>" });
    expect(tb("<b>açık rıza</b> veriyorum")).toBe("I give <b>explicit consent</b>&lt;img src=x onerror=alert(1)&gt;");
  });

  it("liste, etiket ve uyarı seçili dilde", () => {
    expect(listeYaz(["süt", "yumurta", "gluten"])).toBe("süt, yumurta ve gluten");
    dilKur("en", { süt: "milk", yumurta: "eggs", vegan: "vegan", "Bu tarifte {0} var; kaçındıkların arasında.": "This recipe contains {0}, which you avoid.", "Bu tarif {0} değil.": "This recipe isn't {0}.", "{0} Şef pişirirken ikame önerebilir.": "{0} The chef can suggest swaps while you cook." });
    expect(yerel()).toBe("en");
    expect(listeYaz(["milk", "eggs"])).toBe("milk and eggs");
    expect(etiketAdi("süt")).toBe("Milk");
    expect(uyumsuzlukMetni({ kacin: ["süt", "yumurta"], diyet: "vegan" })).toBe("This recipe contains milk and eggs, which you avoid. This recipe isn't vegan. The chef can suggest swaps while you cook.");
  });

  it("arama sadeleştirmesi aksanları ve Latin dışı yazıları doğru işler", () => {
    expect(sadelestir("Çorba")).toBe(sadelestir("corba"));
    expect(sadelestir("Işık İzmir")).toBe("isik izmir");
    dilKur("fr", {});
    expect(sadelestir("Crème brûlée")).toBe("creme brulee");
    dilKur("ru", {});
    expect(sadelestir("Борщ!")).toBe("борщ");
    dilKur("ja", {});
    expect(sadelestir("親子丼")).toBe("親子丼");
  });
});

describe("ölçü", () => {
  it("Türkçede tarifin ölçüsü aynen kalır", async () => {
    const { miktarYaz, olcuKur } = await import("../src/icerik/olcu");
    olcuKur("tr");
    expect(miktarYaz({ ad: "un", miktar: 1.5, birim: "su bardağı" })).toBe("1½ su bardağı");
  });

  it("metrik ve ABD ölçüsüne çevirir", async () => {
    const { olcuCevir, sicaklikCevir } = await import("../src/icerik/olcu");
    dilKur("en", {
      "{0} ml": "{0} ml",
      "{0} g": "{0} g",
      "{0} yemek kaşığı": "{0} tbsp",
      "{0} çay kaşığı": "{0} tsp",
      "{0} bardak (ABD ölçüsü, 240 ml)": { one: "{0} cup", other: "{0} cups" },
      "{0} ons (oz)": "{0} oz",
      "{0} libre (lb)": "{0} lb",
      "{0} diş": { one: "{0} clove", other: "{0} cloves" },
      "{0} adet": "{0}",
    });
    expect(olcuCevir(1, "su bardağı", "metrik")).toBe("200 ml");
    expect(olcuCevir(2, "su bardağı", "abd")).toBe("1⅔ cups");
    expect(olcuCevir(1, "su bardağı", "abd")).toBe("¾ cup");
    expect(olcuCevir(2, "yemek kaşığı", "abd")).toBe("2 tbsp");
    expect(olcuCevir(1, "tatlı kaşığı", "metrik")).toBe("1 tsp");
    expect(olcuCevir(250, "g", "abd")).toBe("9 oz");
    expect(olcuCevir(1, "kg", "abd")).toBe("2¼ lb");
    expect(olcuCevir(3, "diş", "metrik")).toBe("3 cloves");
    expect(olcuCevir(1, "diş", "metrik")).toBe("1 clove");
    expect(olcuCevir(4, "adet", "abd")).toBe("4");
    expect(sicaklikCevir("Fırını 200 °C'ye ısıt; içi 74 °C olsun.")).toBe("Fırını 400 °F'ye ısıt; içi 165 °F olsun.");
  });

  it("ABD ölçüsünde iki birimli yazıyı ve aralığı doğru çevirir", async () => {
    const { sicaklikCevir } = await import("../src/icerik/olcu");
    const beklenen: [string, string][] = [
      ["Heat the oven to 400 °F (200 °C), or 375 °F (190 °C) if convection.", "Heat the oven to 400 °F, or 375 °F if convection."],
      ["Bake at 425°F (220°C) for 25 minutes.", "Bake at 425°F for 25 minutes."],
      ["Bake at 170 °C (340 °F) for 25-30 minutes.", "Bake at 340 °F for 25-30 minutes."],
      ["Medium-rare is 52-55 °C (125-130 °F), medium is 57-60 °C (135-140 °F).", "Medium-rare is 125-130 °F, medium is 135-140 °F."],
      ["its highest setting (480–525 °F / 250–275 °C) and", "its highest setting (480–525 °F) and"],
      ["its highest setting (250-275 °C / 480-525 °F) and", "its highest setting (480-525 °F) and"],
      ["250–275 °C, 20–30 min", "475–525 °F, 20–30 min"],
      ["Keep it at 18-22 °C for 10-15 days.", "Keep it at 65-70 °F for 10-15 days."],
      ["Yağı 170-180 °C'ye getir.", "Yağı 340-355 °F'ye getir."],
      ["Buzdolabı 0-4 °C, dondurucu -18 °C.", "Buzdolabı 30-40 °F, dondurucu 0 °F."],
      ["170℃のオーブンで焼きます。", "350 °Fのオーブンで焼きます。"],
      ["steak: desired °C", "steak: desired °F"],
      ["তাপমাত্রা অন্তত ৬৩ °C হতে হবে।", "তাপমাত্রা অন্তত ৬৩ °C হতে হবে।"],
      ["Oda 36,5 °C olmasın.", "Oda 36,5 °C olmasın."],
      ["C vitamini, 3 °Celsius", "C vitamini, 3 °Celsius"],
    ];
    for (const [yazi, sonuc] of beklenen) {
      expect(sicaklikCevir(yazi)).toBe(sonuc);
      // Çevrilmiş yazı yeniden çevrilince değişmez.
      expect(sicaklikCevir(sonuc)).toBe(sonuc);
    }
  });

  it("ABD ölçüsünde hiçbir çeviride iki birim ya da çevrilmemiş derece kalmaz", async () => {
    const { sicaklikCevir } = await import("../src/icerik/olcu");
    const kalan: string[] = [];
    for (const [yol, k] of Object.entries(import.meta.glob("../../web/diller/*/tarifler.json", { eager: true, import: "default" }))) {
      JSON.stringify(k, (ad, x) => {
        if (typeof x === "string" && ad !== "ad_tr") {
          const y = sicaklikCevir(x);
          if (/\d\s?(?:°\s?C(?![a-zA-Z])|℃)|(\d+)\s?°F\s?\(\1|(?!\d)\p{Nd}\s?°F/u.test(y)) kalan.push(`${yol}: ${y}`);
        }
        return x;
      });
    }
    expect(kalan).toEqual([]);
  });
});
