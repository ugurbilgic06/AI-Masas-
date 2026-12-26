import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const KAYIT = "atolyem.adim";
const cihaz = "11111111-2222-4333-8444-555555555555";

/** Uygulamanın yeniden açılışı: modül baştan yüklenir, telefonda saklananlar kalır. */
async function ac(adim_say?: 1) {
  vi.resetModules();
  const api = await import("../src/cekirdek/api");
  sayac = adim_say;
  await api.durumGetir(cihaz);
  return api;
}
let sayac: 1 | undefined;
let agVar = true;
const adresler = () => istek.mock.calls.map(([a]) => String(a));
const adimlar = () => adresler().filter((a) => a.includes("/api/adim"));
const istek = vi.fn(async (adres: string, _secenek?: RequestInit) => {
  if (adres.includes("/api/durum")) return Response.json({ ok: true, kalan_sn: 600, hak_sn: 600, servis: true, ...(sayac ? { adim_say: sayac } : {}) });
  if (!agVar) throw new Error("çevrimdışı");
  return new Response(null, { status: 204 });
});

describe("kimliksiz adım sayacı", () => {
  beforeEach(() => {
    localStorage.removeItem(KAYIT);
    istek.mockClear();
    agVar = true;
    vi.stubGlobal("fetch", istek);
  });
  afterEach(() => vi.unstubAllGlobals());

  it("sunucu açmadıysa göndermez, işaretlemez", async () => {
    const api = await ac();
    api.adimBildir("teklif");
    expect(adimlar()).toEqual([]);
    expect(localStorage.getItem(KAYIT)).toBeNull();
  });

  it("durum yanıtı gelmeden göndermez", async () => {
    vi.resetModules();
    const api = await import("../src/cekirdek/api");
    api.adimBildir("teklif");
    expect(istek).not.toHaveBeenCalled();
    expect(localStorage.getItem(KAYIT)).toBeNull();
  });

  it.each(["null", "[]", "0"])("bozuk sayaç kaydı (%s) durum yanıtını ve adımın tekil kaydını bozmaz", async (ham) => {
    localStorage.setItem(KAYIT, ham);
    vi.resetModules();
    const api = await import("../src/cekirdek/api");
    sayac = 1;
    expect(await api.durumGetir(cihaz)).toMatchObject({ ok: true, adim_say: 1 });
    api.adimBildir("teklif");
    await vi.waitFor(() => expect(JSON.parse(localStorage.getItem(KAYIT)!)).toEqual({ teklif: 1 }));
    (await ac(1)).adimBildir("teklif");
    expect(adimlar()).toEqual(["/api/adim?ad=teklif"]);
  });

  it("kurulum başına bir kez gider, istekte kimlik yok", async () => {
    let api = await ac(1);
    api.adimBildir("teklif");
    api.adimBildir("teklif");
    api.adimBildir("satin_al");
    await vi.waitFor(() => expect(JSON.parse(localStorage.getItem(KAYIT)!)).toEqual({ teklif: 1, satin_al: 1 }));
    expect(adimlar()).toEqual(["/api/adim?ad=teklif", "/api/adim?ad=satin_al"]);
    expect(istek.mock.calls.filter(([a]) => a.includes("/api/adim")).every(([, s]) => !JSON.stringify(s).includes(cihaz))).toBe(true);
    api = await ac(1);
    api.adimBildir("teklif");
    expect(adimlar()).toHaveLength(2);
  });

  it("ulaşmayan adım aynı açılışta yinelenmez, sonraki açılışta yeniden denenir", async () => {
    agVar = false;
    let api = await ac(1);
    api.adimBildir("sure_bitti");
    api.adimBildir("sure_bitti");
    await api.durumGetir(cihaz);
    expect(adimlar()).toHaveLength(1);
    expect(JSON.parse(localStorage.getItem(KAYIT)!)).toEqual({ sure_bitti: 0 });
    agVar = true;
    api = await ac(1);
    await vi.waitFor(() => expect(JSON.parse(localStorage.getItem(KAYIT)!)).toEqual({ sure_bitti: 1 }));
    expect(adimlar()).toHaveLength(2);
    await ac(1);
    expect(adimlar()).toHaveLength(2);
  });

  it("sayaç kapanınca bekleyen adım gitmez", async () => {
    localStorage.setItem(KAYIT, JSON.stringify({ teklif: 0 }));
    await ac();
    expect(adimlar()).toEqual([]);
  });

  it("Verilerimi sil işareti korur", async () => {
    localStorage.setItem(KAYIT, JSON.stringify({ teklif: 1 }));
    const { yereliSil } = await import("../src/cekirdek/depo");
    yereliSil(cihaz);
    expect(localStorage.getItem(KAYIT)).toBe(JSON.stringify({ teklif: 1 }));
  });
});
