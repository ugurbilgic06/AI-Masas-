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

  describe("adım sayacı", () => {
    const bitsin = () => new Promise((r) => setTimeout(r, 0));
    const adimlar = () => istekler.map((x) => x.govde.a);

    it("kapalıyken ne gönderir ne işaretler (alan gelmeden geçilenler de unutulur)", async () => {
      const { adimAyari, adimBildir, bitisBildir } = await yukle();
      adimBildir("basla");
      expect(istekler).toHaveLength(0);
      adimAyari(false);
      adimBildir("riza");
      bitisBildir("kota");
      await bitsin();
      expect(istekler).toHaveLength(0);
      expect(depo.getItem("sofrato-adim")).toBeNull();
      adimAyari(true);
      await bitsin();
      expect(istekler).toHaveLength(0);
    });

    it("açıkken her adım kurulum başına bir kez gider; istekte yalnız platform ve adım var", async () => {
      const a = await yukle();
      const k = a.kayitYukle();
      a.adimBildir("basla"); // sunucunun ayarı gelmeden geçildi
      a.adimAyari(true);
      a.adimBildir("basla");
      a.adimBildir("secim");
      await bitsin();
      a.adimBildir("secim");
      a.adimAyari(true);
      await bitsin();
      expect(istekler.map((x) => x.govde)).toEqual([{ p: "web", a: "basla" }, { p: "web", a: "secim" }]);
      expect(istekler[0].adres).toMatch(/\/api\/acilis$/);
      expect(istekler.map((x) => x.ham).join()).not.toContain(k.cihaz);
      // Uygulama yeniden açıldı, "Verilerimi sil"e de basıldı: yine gitmez.
      vi.resetModules();
      const b = await yukle();
      b.yereliSil(k.cihaz);
      b.adimAyari(true);
      b.adimBildir("basla");
      await bitsin();
      expect(istekler).toHaveLength(2);
    });

    it("ağ yoksa ya da sunucu yazamadıysa sonraki açılışta yeniden denenir", async () => {
      const a = await yukle();
      a.adimAyari(true);
      yanit = "ag-yok";
      a.adimBildir("riza");
      await bitsin();
      vi.resetModules();
      const b = await yukle();
      yanit = 503;
      b.adimAyari(true);
      await bitsin();
      vi.resetModules();
      const c = await yukle();
      yanit = 200;
      c.adimAyari(true);
      await bitsin();
      c.adimAyari(true);
      await bitsin();
      expect(adimlar()).toEqual(["riza", "riza"]);
      expect(JSON.parse(depo.getItem("sofrato-adim")!)).toEqual({ riza: 1 });
    });

    it("bitiş nedeni doğru adıma yazılır", async () => {
      const { adimAyari, bitisBildir } = await yukle();
      adimAyari(true);
      bitisBildir("kullanici");
      bitisBildir("gunluk_tavan");
      bitisBildir("baglanti", true);
      bitisBildir("izin");
      bitisBildir("yogun");
      bitisBildir("kota", true);
      await bitsin();
      expect(adimlar()).toEqual(["izin_yok", "baglanamadi", "sure_bitti"]);
    });
  });
});
