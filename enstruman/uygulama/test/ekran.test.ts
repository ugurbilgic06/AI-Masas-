import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Telefonun ekranı yalnız çalışırken açık tutulur: isteyen kalmayınca ya da yarım saat dokunulmayınca telefonun kendi
// süresi işler. Mağaza uygulamasında Ekran eklentisi, tarayıcıda navigator.wakeLock.

let olaylar: EventTarget;
const acikTut = vi.fn(async (o: { acik: boolean }) => o);
const sonIstek = () => acikTut.mock.lastCall?.[0].acik;
const dokun = () => olaylar.dispatchEvent(new Event("pointerdown"));
const git = (dk: number) => vi.advanceTimersByTimeAsync(dk * 60_000);

async function kur(eklentiyle = true) {
  vi.resetModules();
  vi.stubGlobal("Capacitor", eklentiyle ? { getPlatform: () => "ios", Plugins: { Ekran: { acikTut } } } : undefined);
  return import("../src/cekirdek/platform");
}

beforeEach(() => {
  vi.useFakeTimers();
  acikTut.mockClear();
  olaylar = new EventTarget();
  vi.stubGlobal("window", globalThis);
  vi.stubGlobal("addEventListener", olaylar.addEventListener.bind(olaylar));
  vi.stubGlobal("removeEventListener", olaylar.removeEventListener.bind(olaylar));
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("ekranı açık tutma", () => {
  it("son isteyen bırakınca telefonun süresine döner", async () => {
    const { Uyanik } = await kur();
    const ders = new Uyanik();
    const calis = new Uyanik();
    void ders.iste();
    void calis.iste();
    calis.birak();
    expect(sonIstek()).toBe(true);
    ders.birak();
    expect(sonIstek()).toBe(false);
  });

  it("sayfa açıkken açık tutar, kapanınca bırakır", async () => {
    const { calisirkenAcik } = await kur();
    const birak = calisirkenAcik();
    expect(sonIstek()).toBe(true);
    birak();
    expect(sonIstek()).toBe(false);
    dokun();
    await git(31);
    expect(sonIstek()).toBe(false);
  });

  it("yarım saat dokunulmayınca bırakır, dokununca yeniden açık tutar", async () => {
    const { calisirkenAcik } = await kur();
    const birak = calisirkenAcik();
    await git(20);
    dokun();
    await git(20);
    expect(sonIstek()).toBe(true);
    await git(11);
    expect(sonIstek()).toBe(false);
    dokun();
    expect(sonIstek()).toBe(true);
    birak();
  });

  it("yarım saat dolsa da canlı ders ya da metronom sürerken açık kalır", async () => {
    const { calisirkenAcik, Uyanik } = await kur();
    const birak = calisirkenAcik();
    const metronom = new Uyanik();
    void metronom.iste();
    await git(31);
    expect(sonIstek()).toBe(true);
    metronom.birak();
    expect(sonIstek()).toBe(false);
    birak();
  });

  it("tarayıcıda kilit beklenirken vazgeçilirse kilit açık kalmaz", async () => {
    const kilit = { released: false, release: vi.fn(async () => void (kilit.released = true)) };
    let ver = () => {};
    vi.stubGlobal("navigator", { wakeLock: { request: () => new Promise((c) => (ver = () => c(kilit))) } });
    const { Uyanik } = await kur(false);
    const u = new Uyanik();
    const istek = u.iste();
    u.birak();
    ver();
    await istek;
    expect(kilit.released).toBe(true);
    expect(acikTut).not.toHaveBeenCalled();
  });
});
