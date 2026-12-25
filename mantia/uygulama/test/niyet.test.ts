import { describe, expect, it } from "vitest";
import { bakilmadanGecen, buAyinMi, niyetZamani } from "../src/gok/niyet";

// Yayımlanmış takvim: yeni ay 9 Ara 2026 00:52 UTC, dolunay 24 Ara 01:28 UTC; sonraki yeni ay 7 Oca 2027 20:24, dolunay 22 Oca 12:17.
// Yerel öğle saatleri kullanılır: gün farkı telefonun saat diliminden bağımsız kalsın.
const an = (d: Date, gun: number, saat = 12) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + gun, saat);

describe("yeni ay niyetinin günleri", () => {
  const z = niyetZamani(new Date("2026-12-15T12:00:00Z"));

  it("yeni ay ve dolunay takvimdeki anlarda", () => {
    expect(Math.abs(z.yeniAy.getTime() - Date.parse("2026-12-09T00:52:00Z"))).toBeLessThan(3 * 60e3);
    expect(Math.abs(z.dolunay.getTime() - Date.parse("2026-12-24T01:28:00Z"))).toBeLessThan(3 * 60e3);
  });
  it("yeni ayın gününden üç gün sonrasına dek yazılır", () => {
    for (const [g, beklenen] of [[1, "yaz"], [3, "yaz"], [4, null], [9, null]] as const) expect(niyetZamani(an(z.yeniAy, g)).an).toBe(beklenen);
    expect(niyetZamani(new Date(z.yeniAy.getTime() + 60e3)).an).toBe("yaz");
  });
  it("dolunaydan bir gün önce ve sonra bakılır", () => {
    for (const [g, beklenen] of [[-2, null], [-1, "bak"], [0, "bak"], [1, "bak"], [2, null]] as const) expect(niyetZamani(an(z.dolunay, g)).an).toBe(beklenen);
  });
  it("yeni aydan hemen önce hâlâ eski ay sürer; iki yıl boyunca dolunay hep yeni aydan sonradır", () => {
    const once = niyetZamani(new Date(z.yeniAy.getTime() - 60e3));
    expect(once.an).toBe(null);
    expect(z.yeniAy.getTime() - once.yeniAy.getTime()).toBeGreaterThan(29 * 864e5);
    for (let i = 0; i < 730; i++) {
      const s = new Date(Date.UTC(2026, 0, 1 + i, 7));
      const x = niyetZamani(s);
      expect(x.yeniAy <= s && x.dolunay > x.yeniAy && s.getTime() - x.yeniAy.getTime() < 30 * 864e5).toBe(true);
    }
  });
  it("saklanan niyet yalnız kendi ayında geri gelir", () => {
    const ay = z.yeniAy.getTime();
    expect(buAyinMi(ay + 4000, niyetZamani(an(z.dolunay, 0)))).toBe(true);
    expect(buAyinMi(ay, niyetZamani(new Date("2027-01-08T12:00:00Z")))).toBe(false);
    expect(buAyinMi(undefined, z)).toBe(false);
  });
  it("dolunayında bakılmayan niyet sonraki ayda deftere geçer; bakılan ve bu ayın niyeti geçmez", () => {
    const n = { ay: z.yeniAy.getTime() };
    const sonraki = niyetZamani(new Date("2027-01-08T12:00:00Z"));
    expect(bakilmadanGecen(n, sonraki)).toBe(n);
    expect(bakilmadanGecen({ ...n, bakildi: true }, sonraki)).toBe(null);
    expect(bakilmadanGecen(n, z)).toBe(null);
    expect(bakilmadanGecen(undefined, sonraki)).toBe(null);
  });
});
