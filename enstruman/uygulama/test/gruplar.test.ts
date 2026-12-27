import { afterEach, describe, expect, it } from "vitest";
import { dilKur } from "../src/dil/dil";
import { aileTurleri, calgiTuru, ulkeGruplari } from "../src/icerik/gruplar";
import { koken, koleksiyonBasligi, koleksiyonSuzgeci, suz, ulkeAdi } from "../src/icerik/kesif";
import { katalogKur } from "../src/icerik/tipler";
import paket from "../../web/enstrumanlar.json";
import ek from "../../uretim/enstrumanlar-ek.json";

const temel = katalogKur(paket as never, {});
const tum = katalogKur({ ...paket, enstrumanlar: [...paket.enstrumanlar, ...ek.enstrumanlar] } as never, {});
afterEach(() => dilKur("tr", {}));

describe("aileler ve alt türler", () => {
  it("ailede Tümü, tür kaydı bulunmayan ve sonradan gelen çalgıları da içerir", () => {
    const yeni = { ...temel.enstrumanlar[0], id: "yeni-calgi" };
    const k = { ...tum, enstrumanlar: [...tum.enstrumanlar, yeni] };
    const sonuc = suz(k, koleksiyonSuzgeci({ tur: "aile", id: yeni.aile, tumu: true }));
    expect(calgiTuru(yeni)).toBeUndefined();
    expect(sonuc).toContain(yeni);
    expect(sonuc).toHaveLength(k.enstrumanlar.filter((e) => e.aile === yeni.aile).length);
  });

  it("tür kartlarının sayıları ve listeleri yalnız o anki katalog üyelerine dayanır", () => {
    for (const k of [temel, tum]) {
      for (const { id } of k.aileler) {
        const turler = aileTurleri(k, id);
        for (const { tur, liste } of turler) {
          const secim = { tur: "aile", id, altTur: tur.id } as const;
          expect(liste.length).toBeGreaterThan(0);
          expect(koleksiyonBasligi(k, secim).baslik).toBe(tur.ad);
          expect(new Set(suz(k, koleksiyonSuzgeci(secim)))).toEqual(new Set(liste));
        }
        expect(turler.flatMap((g) => g.liste)).toHaveLength(k.enstrumanlar.filter((e) => e.aile === id && calgiTuru(e)).length);
      }
    }
  });
});

describe("bölge ve ülke koleksiyonları", () => {
  it("ülke kartları çalgının ana bölgesiyle sınırlanmaz, süzgeç ülke seçimini korur", () => {
    const gruplar = ulkeGruplari(tum);
    const brezilya = gruplar.find((g) => g.kod === "BR")!;
    const e = tum.enstrumanlar.find((e) => e.id === "castanets")!;
    expect(brezilya.bolge).toBe("latin");
    expect(brezilya.liste).toContain(e);
    expect(gruplar.filter((g) => g.kod === "BR")).toHaveLength(1);
    const sabit = koleksiyonSuzgeci({ tur: "ulke", id: "BR", bolge: "latin" });
    expect(new Set(suz(tum, sabit))).toEqual(new Set(brezilya.liste));
    expect(suz(tum, { ...sabit, bolge: ["avrupa"], arama: "Kastanyet" })).toContain(e);
    expect(suz(tum, { ...sabit, bolge: ["latin"] })).not.toContain(e);
    expect(koken(tum, e, "BR")).toBe(`${ulkeAdi("BR")} · Ezgili vurmalı`);
    expect(koken(tum, e, "TR")).toBe(koken(tum, e));
  });

  it("ülke adını seçili dilde gösterir, geçersiz kodu olduğu gibi bırakır", () => {
    dilKur("de", {});
    expect(ulkeAdi("BR")).toBe("Brasilien");
    dilKur("tr", {});
    expect(ulkeAdi("BR")).toBe("Brezilya");
    expect(ulkeAdi("???")).toBe("???");
  });

  it("yeni ülke kodu ve ülke belirtilmemiş çalgı bölgeden ulaşılabilir", () => {
    const e = { ...temel.enstrumanlar[0], ulke: ["BE", "BE"], bolge: "avrupa" };
    const k = { ...temel, enstrumanlar: [e, ...temel.enstrumanlar.slice(1)] };
    expect(ulkeGruplari(k).find((g) => g.kod === "BE")).toEqual({ kod: "BE", bolge: "avrupa", liste: [e] });
    expect(suz(k, koleksiyonSuzgeci({ tur: "bolge", id: "avrupa" })).some((e) => !e.ulke.length)).toBe(true);
  });
});
