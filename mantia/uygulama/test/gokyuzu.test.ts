import * as A from "astronomy-engine";
import { describe, expect, it } from "vitest";
import { etiketAdaylari } from "../src/gok/etiketler";
import { gokyuzuHesapla } from "../src/gok/gokyuzu";
import yildiz from "../src/gok/veri/yildizlar.json";
import takimyildiz from "../src/gok/veri/takimyildizlar.json";

describe("yıldız haritası", () => {
  const an = new Date("1995-03-08T21:20:00Z");
  const g = gokyuzuHesapla(an, 52.37, 4.9, { yildiz: yildiz as never, takimyildiz: takimyildiz as never });

  it("yıldız konumları Astronomy Engine'in yıldız hesabıyla 0,1° içinde", () => {
    const sirius = g.yildizlar.find((y) => y.ad === "Sirius")!;
    A.DefineStar(A.Body.Star1, 101.287 / 15, -16.716, 8.6);
    const gozlemci = new A.Observer(52.37, 4.9, 0);
    const eq = A.Equator(A.Body.Star1, an, gozlemci, true, true);
    const h = A.Horizon(an, gozlemci, eq.ra, eq.dec);
    expect(Math.abs(sirius.yukseklik - h.altitude)).toBeLessThan(0.1);
    expect(Math.abs(sirius.azimut - h.azimuth)).toBeLessThan(0.1);
  });

  it("yaklaşık yarısı ufkun üstünde, koordinatlar birim çemberde", () => {
    const toplam = (yildiz as { y: unknown[] }).y.length;
    expect(g.yildizlar.length).toBeGreaterThan(toplam * 0.3);
    expect(g.yildizlar.length).toBeLessThan(toplam * 0.7);
    for (const y of g.yildizlar) expect(Math.hypot(y.x, y.y)).toBeLessThanOrEqual(1.0001);
    // Kuzey üstte: Kutup Yıldızı (Polaris) yukarıda, merkeze göre y < 0.
    const polaris = g.yildizlar.find((y) => y.ad === "Polaris");
    if (polaris) expect(polaris.y).toBeLessThan(0);
  });

  it("gece: Güneş yok, takımyıldızlar çizilir", () => {
    expect(g.cisimler.find((c) => c.cisim === "sun")).toBeUndefined();
    expect(g.takimyildizlar.length).toBeGreaterThan(20);
  });
});

describe("gök verisi", () => {
  it("takımyıldız kimlikleri ve adları tekil", () => {
    const t = (takimyildiz as { t: { id: string; ad: string }[] }).t;
    expect(new Set(t.map((c) => c.id)).size).toBe(t.length);
    expect(new Set(t.map((c) => c.ad)).size).toBe(t.length);
    expect(t.filter((c) => c.id.startsWith("Ser")).map((c) => c.ad)).toEqual(["Serpens Caput", "Serpens Cauda"]);
  });

  it("bir yıldız adı tek yıldızda", () => {
    const adlar = (yildiz as { y: (number | string)[][] }).y.map((s) => s[4]).filter(Boolean);
    expect(new Set(adlar).size).toBe(adlar.length);
  });

  it("her saatte ve enlemde haritanın döngü anahtarları tekil", () => {
    // Haritadaki döngüler takımyıldız kimliğine ve etiket metnine göre anahtarlanır; aynı anahtar ekranı düşürür.
    // Serpens'in iki parçası aynı "Ser" kimliğiyle gelince doğum saatlerinin yarısında harita çizilmiyordu.
    const bas = Date.UTC(1990, 0, 1);
    for (let i = 0; i < 73; i++) {
      const an = new Date(bas + i * (5 * 86400000 + 3.3 * 3600000));
      for (const [enlem, boylam] of [[59.9, 10.75], [41.01, 28.98], [0.3, 32.6], [-33.87, 151.21]]) {
        const g = gokyuzuHesapla(an, enlem, boylam, { yildiz: yildiz as never, takimyildiz: takimyildiz as never });
        const kimlik = g.takimyildizlar.map((tk) => tk.id);
        expect(new Set(kimlik).size, `${an.toISOString()} ${enlem}`).toBe(kimlik.length);
        const anahtar = etiketAdaylari(g, { cisimAdi: (c) => c, ayR: 0.03, gezegenR: 0.014, yildizlar: true, kadir: 2.7 }).map((e) => e.tur + ":" + e.metin);
        expect(new Set(anahtar).size, `${an.toISOString()} ${enlem}`).toBe(anahtar.length);
      }
    }
  });
});
