// Rehberin yorumunun dayanakları: sunucunun İngilizce yazdığı yer bilgisinden ekranda vurgulanacak nokta, sayı ve el bölgesi.
import { describe, expect, it } from "vitest";
import { altigramYeri, elBolgesi, haritaNoktalari, konularaBol, portreDayanagi, sayiDayanaklari, type YorumBolumu } from "../src/okuma/dayanak";

describe("yorumun dayanakları", () => {
  it("harita noktaları metindeki sırayla gelir, en çok dört", () => {
    expect(haritaNoktalari("Moon, Pluto")).toEqual(["moon", "pluto"]);
    expect(haritaNoktalari("Saturn square the Midheaven")).toEqual(["saturn", "mc"]);
    expect(haritaNoktalari("Rising sign, North Node")).toEqual(["asc", "node"]);
    expect(haritaNoktalari("Sun, Moon, Mars, Venus, Pluto")).toEqual(["sun", "moon", "mars", "venus"]);
    // Sözcüğün içinde geçen ad sayılmaz.
    expect(haritaNoktalari("sunny marshland")).toEqual([]);
    expect(haritaNoktalari(undefined)).toEqual([]);
  });

  it("sayılar adı ve değeriyle gelir", () => {
    expect(sayiDayanaklari("Life Path 7, Soul Urge 3")).toEqual([{ ad: "yasamYolu", sayi: 7 }, { ad: "ruh", sayi: 3 }]);
    expect(sayiDayanaklari("Personal Year number 22")).toEqual([{ ad: "yil", sayi: 22 }]);
    expect(sayiDayanaklari("Expression, Birthday 14")).toEqual([{ ad: "ifade", sayi: null }, { ad: "dogumGunu", sayi: 14 }]);
    expect(sayiDayanaklari("")).toEqual([]);
  });

  it("el bölgesi ilk tanınan yerdir", () => {
    expect(elBolgesi("HEART")).toBe("HEART");
    expect(elBolgesi("the HEAD, LIFE")).toBe("HEAD");
    expect(elBolgesi("wrist")).toBeNull();
    expect(elBolgesi(undefined)).toBeNull();
  });

  it("altıgramda anlatılan yer: çizgi, dönüşen altıgram ya da bütünü", () => {
    expect(altigramYeri("LINE 3")).toBe(3);
    expect(altigramYeri("the sixth line, LINE 6")).toBe(6);
    expect(altigramYeri("SECOND")).toBe("donusen");
    expect(altigramYeri("HEXAGRAM")).toBe("butun");
    for (const y of ["LINE 7", "line", "", undefined]) expect(altigramYeri(y)).toBeNull();
  });

  it("portrenin dayanak kodları: nokta, açı, tanınmayan", () => {
    expect(portreDayanagi("moon")).toEqual({ a: "moon" });
    expect(portreDayanagi("venus:trine:mc")).toEqual({ a: "venus", aci: "trine", b: "mc" });
    for (const k of ["", "chiron", "venus:quincunx:mars", "venus:trine", "venus:trine:chiron"]) expect(portreDayanagi(k)).toBeNull();
  });

  it("yazılı yorumda önce asıl yorum, sonra sorulan konular durur", () => {
    const b = (metin: string, konu?: string): YorumBolumu => ({ tip: "parca", metin, ...(konu ? { konu } : {}) });
    const g = konularaBol([b("1"), b("aşk 1", "Aşk"), b("aşk 2", "Aşk"), b("2"), b("iş 1", "İş"), b("aşk 3", "Aşk")]);
    expect(g.map((x) => [x.konu, x.bolumler.map((y) => y.metin)])).toEqual([[null, ["1", "2"]], ["Aşk", ["aşk 1", "aşk 2", "aşk 3"]], ["İş", ["iş 1"]]]);
    // Yalnız sorulan konu varsa boş bir asıl yorum gösterilmez.
    expect(konularaBol([b("x", "Aşk")]).map((x) => x.konu)).toEqual(["Aşk"]);
    expect(konularaBol([])).toEqual([]);
  });
});
