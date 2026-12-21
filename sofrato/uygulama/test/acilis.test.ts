import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Telefon deposunun bellekteki karşılığı (testler node'da çalışır, localStorage yok).
class Depo {
  m = new Map<string, string>();
  getItem(k: string) {
    return this.m.has(k) ? this.m.get(k)! : null;
  }
  setItem(k: string, v: string) {
    this.m.set(k, String(v));
  }
  removeItem(k: string) {
    this.m.delete(k);
  }
  clear() {
    this.m.clear();
  }
  key(i: number) {
    return [...this.m.keys()][i] ?? null;
  }
  get length() {
    return this.m.size;
  }
}

type Istek = { adres: string; govde: Record<string, unknown>; ham: string };

describe("kimliksiz açılış sayacı", () => {
  let depo: Depo;
  let istekler: Istek[];
  let yanit: number | "ag-yok";

  beforeEach(() => {
    depo = new Depo();
    istekler = [];
    yanit = 200;
    vi.stubGlobal("localStorage", depo);
    vi.stubGlobal(
      "fetch",
      vi.fn(async (adres: string, o: RequestInit) => {
        if (yanit === "ag-yok") throw new TypeError("Failed to fetch");
        istekler.push({ adres, govde: JSON.parse(String(o.body)), ham: String(o.body) });
        return new Response("{}", { status: yanit });
      }),
    );
    vi.resetModules();
  });
  afterEach(() => vi.unstubAllGlobals());

  const yukle = async () => {
    const depoMod = await import("../src/cekirdek/depo");
    const acilis = await import("../src/cekirdek/acilis");
    return { ...depoMod, ...acilis };
  };
  const SABAH = Date.parse("2026-12-21T07:00:00Z"); // 10.00 TR

  it("ilk kurulumda bir kez yeni der, aynı gün ikinci kez göndermez, ertesi gün yeni demez", async () => {
    const { kayitYukle, acilisBildir } = await yukle();
    kayitYukle();
    expect(await acilisBildir(SABAH)).toBe(true);
    expect(await acilisBildir(SABAH + 5 * 3600e3)).toBe(false);
    expect(istekler).toHaveLength(1);
    expect(istekler[0].adres).toMatch(/\/api\/acilis$/);
    expect(istekler[0].govde).toEqual({ p: "web", ilk: true });
    // 21.30 UTC = 22 Aralık 00.30 TR: yeni gün.
    expect(await acilisBildir(Date.parse("2026-12-21T21:30:00Z"))).toBe(true);
    expect(istekler[1].govde).toEqual({ p: "web", ilk: false });
  });

  it("sayaçtan önceki sürümden güncelleyen yeni sayılmaz", async () => {
    depo.setItem("sofrato", JSON.stringify({ cihaz: "eski-cihaz-kimligi-1234", ilerleme: {}, ayar: { kamera: "user", kulaklik: false } }));
    const { kayitYukle, acilisBildir } = await yukle();
    kayitYukle();
    expect(await acilisBildir(SABAH)).toBe(true);
    expect(istekler[0].govde).toEqual({ p: "web", ilk: false });
  });

  it("istekte cihaz kimliği ya da başka bir kimlik yok", async () => {
    const { kayitYukle, acilisBildir } = await yukle();
    const k = kayitYukle();
    await acilisBildir(SABAH);
    expect(Object.keys(istekler[0].govde).sort()).toEqual(["ilk", "p"]);
    expect(istekler[0].ham).not.toContain(k.cihaz);
    expect(depo.getItem("sofrato-acilis")).not.toContain(k.cihaz);
  });

  it("ağ yoksa gün yazılmaz; sonraki açılışta yeniden dener ve ilk açılışı korur", async () => {
    const { kayitYukle, acilisBildir } = await yukle();
    kayitYukle();
    yanit = "ag-yok";
    expect(await acilisBildir(SABAH)).toBe(false);
    yanit = 200;
    expect(await acilisBildir(SABAH + 60e3)).toBe(true);
    expect(istekler).toEqual([expect.objectContaining({ govde: { p: "web", ilk: true } })]);
  });

  it("sunucu ucu henüz yoksa (404) yeniden dener", async () => {
    const { kayitYukle, acilisBildir } = await yukle();
    kayitYukle();
    yanit = 404;
    expect(await acilisBildir(SABAH)).toBe(false);
    yanit = 200;
    expect(await acilisBildir(SABAH + 60e3)).toBe(true);
    expect(istekler.map((x) => x.govde.ilk)).toEqual([true, true]);
  });

  it("Verilerimi sil açılış izini silmez (aynı gün iki kez sayılmaz)", async () => {
    const { kayitYukle, yereliSil, acilisBildir } = await yukle();
    const k = kayitYukle();
    await acilisBildir(SABAH);
    yereliSil(k.cihaz);
    kayitYukle();
    expect(await acilisBildir(SABAH + 3600e3)).toBe(false);
    expect(istekler).toHaveLength(1);
  });

  it("Türkiye günü: UTC 21.00'de değişir", async () => {
    const { trGunu } = await yukle();
    expect(trGunu(Date.parse("2026-12-21T20:59:59Z"))).toBe("2026-12-21");
    expect(trGunu(Date.parse("2026-12-21T21:00:00Z"))).toBe("2026-12-22");
  });
});
