import { afterAll, describe, expect, it } from "vitest";
import { cinYilAdi, kutupluElement } from "../src/dil/cin-adi";
import { dilKur, t, type DilKodu } from "../src/dil/dil";
import { CIN_ELEMENTLERI, HAYVANLAR } from "../src/gok/cin";

type Sozluk = Record<string, string | Record<string, string>>;
const SOZLUKLER = Object.entries(
  import.meta.glob<Sozluk>(["../src/diller/*.json", "!../src/diller/kaynak.json"], { eager: true, import: "default" }),
).map(([yol, s]) => [yol.replace(/^.*\/|\.json$/g, "") as DilKodu, s] as const);

const kur = (kod: DilKodu) => dilKur(kod, SOZLUKLER.find(([d]) => d === kod)?.[1] ?? {});
afterAll(() => dilKur("en", {}));

describe("Çin burcunun yıl adı", () => {
  it.each([
    ["en", "wood", "dog", "Wood Dog"],
    ["tr", "wood", "dog", "Ağaç Köpeği"],
    ["tr", "metal", "ox", "Metal Öküz"],
    ["fr", "wood", "dog", "Chien de Bois"],
    ["fr", "water", "tiger", "Tigre d'Eau"],
    ["it", "water", "tiger", "Tigre d'Acqua"],
    ["it", "fire", "horse", "Cavallo di Fuoco"],
    ["de", "earth", "dog", "Erde-Hund"],
    ["sv", "wood", "snake", "Träorm"],
    ["fi", "earth", "monkey", "Maa-apina"],
    ["et", "fire", "horse", "Tulehobune"],
    ["nl", "metal", "rat", "Metalen Rat"],
    ["pl", "wood", "goat", "Drewniana Koza"],
    ["sk", "earth", "pig", "Zemské Prasa"],
    ["bg", "water", "dog", "Водно Куче"],
    ["ru", "fire", "horse", "Огненная Лошадь"],
    ["uk", "earth", "dog", "Земляний Собака"],
    ["el", "fire", "horse", "Πύρινο Άλογο"],
    ["sq", "wood", "goat", "Dhia e Drurit"],
    ["he", "metal", "rat", "חולדת מתכת"],
    ["fil", "earth", "dog", "Lupang Aso"],
    ["th", "wood", "dog", "ปีจอ ธาตุไม้"],
    ["zh-Hant", "fire", "horse", "火馬"],
  ] as const)("%s: %s %s → %s", (kod, element, hayvan, ad) => {
    kur(kod);
    expect(cinYilAdi(element, hayvan)).toBe(ad);
  });

  it("her dilde altmış ayrı ad çıkıyor, kalıbın işareti ekrana sızmıyor", () => {
    const bozuk: string[] = [];
    for (const [kod, s] of SOZLUKLER) {
      dilKur(kod, s);
      const adlar = CIN_ELEMENTLERI.flatMap((e) => HAYVANLAR.map((h) => cinYilAdi(e, h)));
      if (new Set(adlar).size !== 60) bozuk.push(`${kod}: yinelenen ad`);
      bozuk.push(...adlar.filter((a) => /[{}[\]|()]|undefined| {2}/.test(a)).map((a) => `${kod}: ${a}`));
      // İki ad yan yana konarak bırakılmış dil: Macarca, Hintçe ve Kazakça böyle yazar.
      if (adlar[0] === `${t("Wood")} ${t("Rat")}` && !["hu", "hi", "kk"].includes(kod)) bozuk.push(`${kod}: ${adlar[0]}`);
    }
    expect(bozuk).toEqual([]);
  });

  it.each([
    ["en", "Yin Earth"], ["tr", "Yin Toprak"], ["fr", "Terre Yin"], ["de", "Yin-Erde"], ["nb", "Yin-jord"], ["ja", "陰の土"], ["th", "ธาตุดินหยิน"],
  ] as const)("kutuplu element %s: %s", (kod, ad) => {
    kur(kod);
    expect(kutupluElement(false, "earth")).toBe(ad);
  });
});
