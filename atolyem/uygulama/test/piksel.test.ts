import { describe, expect, it } from "vitest";
import { HARF, PALET, desenCikar, pikselGorunum } from "../src/icerik/piksel";

// Sunucudaki pikselDogrula ile aynı kurallar: 5-29 kare, en çok 16 tekrarsız palet rengi, satırlar harf ya da nokta.
function sunucuKabulEder(px: { g: number; y: number; renkler: string[]; satirlar: string[] }) {
  if (!(px.g >= 5 && px.g <= 29 && px.y >= 5 && px.y <= 29)) return false;
  const ids = new Set(PALET.map((r) => r.id));
  if (!px.renkler.length || px.renkler.length > 16 || px.renkler.some((r) => !ids.has(r)) || new Set(px.renkler).size !== px.renkler.length) return false;
  const gecerli = new RegExp(`^[.${HARF.slice(0, px.renkler.length)}]{${px.g}}$`);
  if (px.satirlar.length !== px.y || px.satirlar.some((r) => !gecerli.test(r))) return false;
  return px.satirlar.join("").replace(/\./g, "").length >= 10;
}

/** g × g resim: beyaz zemin, ortada kırmızı kare, altında yeşil çizgi. */
function resim(g: number) {
  const v = new Uint8ClampedArray(g * g * 4);
  for (let y = 0; y < g; y++)
    for (let x = 0; x < g; x++) {
      const o = (y * g + x) * 4;
      let r = 250, gr = 248, b = 240;
      if (x >= 4 && x < g - 4 && y >= 3 && y < g - 6) [r, gr, b] = [205, 20, 45];
      if (y === g - 4 && x >= 2 && x < g - 2) [r, gr, b] = [40, 140, 70];
      v.set([r, gr, b, 255], o);
    }
  return v;
}

describe("ütü boncuğu deseni", () => {
  it("renkleri paletten seçer, zemini boş bırakır, sunucunun kabul edeceği desen çıkarır", () => {
    const px = desenCikar(resim(15), 15);
    expect(px.renkler).toContain("kirmizi");
    expect(px.renkler).toContain("yesil");
    expect(px.renkler).not.toContain("beyaz");
    expect(px.satirlar[0][0]).toBe(".");
    expect(px.sayilar.reduce((a, b) => a + b, 0)).toBe(px.toplam);
    expect(sunucuKabulEder(px)).toBe(true);
  });

  it("renk sayısını sınırlar", () => {
    const g = 20;
    const v = new Uint8ClampedArray(g * g * 4);
    for (let i = 0; i < g * g; i++) v.set([(i * 37) % 256, (i * 91) % 256, (i * 53) % 256, 255], i * 4);
    const px = desenCikar(v, g, 4);
    expect(px.renkler.length).toBeLessThanOrEqual(4);
    expect(sunucuKabulEder(px)).toBe(true);
  });

  it("tek renkli fotoğrafta zemini silmez", () => {
    const g = 10;
    const v = new Uint8ClampedArray(g * g * 4).fill(255);
    const px = desenCikar(v, g);
    expect(px.toplam).toBe(g * g);
  });

  it("katalogdaki ve fotoğraftan çıkan desen aynı biçimde çizilir", () => {
    const k = pikselGorunum({ palet: { K: { ad: "Kırmızı", renk: "#C8102E" }, B: { ad: "Beyaz", renk: "#F7F5EE" } }, satirlar: ["KKB..", ".KKB."] });
    expect(k?.g).toBe(5);
    expect(k?.renkler.map((r) => r.harf)).toEqual(["K", "B"]);
    expect(k?.renkler[0].adet).toBe(4);
    const f = pikselGorunum({ g: 5, y: 2, renkler: ["mavi", "sari"], satirlar: ["aab..", "bbb.."] }, true);
    expect(f?.renkler[0]).toMatchObject({ harf: "b", ad: "Yellow", adet: 4 });
  });
});
