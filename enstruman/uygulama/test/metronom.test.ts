import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Metronom tıkları ses saatinde önceden planlar. Uygulama arka plandayken zamanlayıcı durup ses saati yürürse
// kaçan vuruşlar dönüşte üst üste çalınmaz, vuruş düzeni de bozulmaz.

let saat = 0;
let belge: EventTarget & { hidden: boolean };
const tik = vi.fn((_zaman: number, _vurgulu: boolean) => {});
vi.mock("../src/ders/ses", () => ({ sesMotoru: () => ({ get simdi() { return saat; }, tik, planliDurdur() {} }) }));
vi.mock("../src/cekirdek/platform", () => ({ Uyanik: class { iste = async () => {}; birak() {} } }));
vi.mock("../src/cekirdek/uygulama.svelte", () => ({ ui: { kayit: { ayar: {} } } }));

/** Zamanlayıcı ve ses saati birlikte yürür. */
const yuru = (ms: number) => {
  for (let i = 0; i < ms; i += 25) {
    saat += 0.025;
    vi.advanceTimersByTime(25);
  }
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("window", globalThis);
  belge = Object.assign(new EventTarget(), { hidden: false });
  vi.stubGlobal("document", belge);
  saat = 0;
  tik.mockClear();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("metronom", () => {
  it("eşit aralıkla tıklar, ölçünün ilk vuruşu vurguludur", async () => {
    const { Metronom } = await import("../src/ders/metronom.svelte");
    const m = new Metronom();
    m.degistir(120);
    m.baslat();
    yuru(4000);
    m.durdur();
    const z = tik.mock.calls.map((c) => c[0]);
    expect(z.length).toBeGreaterThanOrEqual(8);
    for (let i = 1; i < z.length; i++) expect(z[i] - z[i - 1]).toBeCloseTo(0.5, 6);
    expect(tik.mock.calls.map((c) => c[1]).slice(0, 5)).toEqual([true, false, false, false, true]);
  });

  it("ekran gizliyken zamanlayıcı saniyede bire düşse de vuruş atlamaz", async () => {
    const { Metronom } = await import("../src/ders/metronom.svelte");
    const m = new Metronom();
    m.degistir(120);
    m.baslat();
    yuru(1000);
    belge.hidden = true;
    belge.dispatchEvent(new Event("visibilitychange"));
    for (let i = 0; i < 20; i++) {
      saat += 0.975;
      yuru(25);
    }
    m.durdur();
    const z = tik.mock.calls.map((c) => c[0]);
    for (let i = 1; i < z.length; i++) expect(z[i] - z[i - 1]).toBeCloseTo(0.5, 6);
    expect(z.length).toBeGreaterThanOrEqual(42);
  });

  it("ses saati bir dakika ilerlemişken dönünce kaçan vuruşlar üst üste çalınmaz", async () => {
    const { Metronom } = await import("../src/ders/metronom.svelte");
    const m = new Metronom();
    m.degistir(120);
    m.baslat();
    yuru(1000);
    const once = tik.mock.calls.at(-1)![0], sira = tik.mock.calls.length - 1;
    tik.mockClear();
    saat += 60;
    const donus = saat;
    yuru(1000);
    m.durdur();
    const z = tik.mock.calls.map((c) => c[0]);
    expect(z.length).toBeLessThanOrEqual(4);
    expect(z[0]).toBeGreaterThanOrEqual(donus);
    // Kaçan vuruşlar atlanır ama sayılır: tempo ve ölçü çizgisi yerinde kalır.
    const kac = (z[0] - once) / 0.5;
    expect(kac).toBeCloseTo(Math.round(kac), 6);
    expect(tik.mock.calls[0][1]).toBe((sira + Math.round(kac)) % 4 === 0);
  });
});
