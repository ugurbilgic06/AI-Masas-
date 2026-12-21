import * as A from "astronomy-engine";
import { describe, expect, it } from "vitest";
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
