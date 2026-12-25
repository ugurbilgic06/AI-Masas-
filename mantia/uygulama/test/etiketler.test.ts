import { describe, expect, it } from "vitest";
import { etiketAdaylari, etiketKutusu, etiketleriYerlestir, type Etiket, type EtiketOlcusu } from "../src/gok/etiketler";
import { gokyuzuHesapla } from "../src/gok/gokyuzu";
import yildiz from "../src/gok/veri/yildizlar.json";
import takimyildiz from "../src/gok/veri/takimyildizlar.json";

const OLCU: EtiketOlcusu = { gezegen: { boy: 0.042, genislik: 0.6 }, yildiz: { boy: 0.036, genislik: 0.56 }, takim: { boy: 0.034, genislik: 0.74 } };
const kutu = (e: Etiket) => etiketKutusu(e, OLCU[e.tur]!.boy, OLCU[e.tur]!.genislik);
const kesisir = (a: Etiket, b: Etiket) => {
  const p = kutu(a), q = kutu(b);
  return p.x0 < q.x1 && q.x0 < p.x1 && p.y0 < q.y1 && q.y0 < p.y1;
};

function denetle(etiketler: Etiket[], sinir = 0.97) {
  for (let i = 0; i < etiketler.length; i++) {
    const k = kutu(etiketler[i]);
    for (const [x, y] of [[k.x0, k.y0], [k.x1, k.y0], [k.x0, k.y1], [k.x1, k.y1]]) expect(Math.hypot(x, y)).toBeLessThanOrEqual(sinir + 1e-9);
    for (let j = i + 1; j < etiketler.length; j++) expect(kesisir(etiketler[i], etiketler[j]), `${etiketler[i].metin} / ${etiketler[j].metin}`).toBe(false);
  }
}

describe("yıldız haritası adları", () => {
  it("gerçek gökyüzünde adlar üst üste binmez ve ufuk çizgisinden taşmaz", () => {
    for (const [tarih, enlem, boylam] of [["1995-03-08T21:20:00Z", 52.37, 4.9], ["1988-01-15T23:40:00Z", 40.71, -74.0], ["2001-08-02T22:05:00Z", 51.51, -0.13]] as const) {
      const g = gokyuzuHesapla(new Date(tarih), enlem, boylam, { yildiz: yildiz as never, takimyildiz: takimyildiz as never });
      const adaylar = etiketAdaylari(g, { cisimAdi: (c) => c, ayR: 0.03, gezegenR: 0.014, yildizlar: true });
      const etiketler = etiketleriYerlestir(adaylar, OLCU);
      denetle(etiketler);
      // Ufkun üstündeki her gezegen ve Ay adlandırılır; takımyıldız adlarının çoğu da yer bulur.
      expect(etiketler.filter((e) => e.tur === "gezegen").length).toBe(adaylar.filter((a) => a.tur === "gezegen").length);
      expect(etiketler.filter((e) => e.tur === "takim").length).toBeGreaterThan(adaylar.filter((a) => a.tur === "takim").length * 0.6);
    }
  });

  it("gezegen adı kalabalıkta, kenarda ve büyük yazıda da düşmez", () => {
    const buyuk: EtiketOlcusu = { gezegen: { boy: 0.107, genislik: 0.6 }, yildiz: { boy: 0.093, genislik: 0.56 } };
    for (const [x, y] of [[0, 0], [0.93, 0.1], [-0.6, 0.72], [0, -0.96]]) {
      const adlar = ["Mercury", "Venus", "Mars", "Jupiter", "Saturn"];
      const sonuc = etiketleriYerlestir(adlar.map((metin, i) => ({ tur: "gezegen", metin, x: x * (1 - i * 0.03), y: y * (1 - i * 0.03) + i * 0.01, r: 0.014 })), buyuk);
      expect(sonuc.map((e) => e.metin)).toEqual(adlar);
    }
  });

  it("çakışmada parlak yıldızın adı takımyıldız adından önce gelir, takımyıldız adı yer değiştirir ya da düşer", () => {
    const sonuc = etiketleriYerlestir(
      [
        { tur: "takim", metin: "CANIS MINOR", x: 0.12, y: 0.1 },
        { tur: "yildiz", metin: "Procyon", x: 0.06, y: 0.095 },
      ],
      OLCU,
    );
    expect(sonuc.find((e) => e.metin === "Procyon")?.hiza).toBe("start");
    denetle(sonuc);
  });

  it("kenardaki ad içeri sığmıyorsa çizilmez, gezegen adı noktası üstte değilse altına iner", () => {
    expect(etiketleriYerlestir([{ tur: "takim", metin: "COMA BERENICES", x: 0.9, y: 0.2 }], OLCU)).toEqual([]);
    const [mars] = etiketleriYerlestir([{ tur: "gezegen", metin: "Mars", x: 0, y: -0.93, r: 0.014 }], OLCU);
    expect(mars.ty).toBeGreaterThan(-0.93);
  });
});
