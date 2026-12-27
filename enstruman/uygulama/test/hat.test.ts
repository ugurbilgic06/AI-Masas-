import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/** Tarayıcının WebSocket'i yerine: kendiliğinden açılmaz, test açar ya da askıda bırakır. */
class SahteWS {
  static hepsi: SahteWS[] = [];
  readyState = 0;
  onmessage: ((e: { data: unknown }) => void) | null = null;
  onclose: (() => void) | null = null;
  giden: string[] = [];
  constructor(public adres: string) {
    SahteWS.hepsi.push(this);
  }
  send(d: string) {
    this.giden.push(d);
  }
  close() {
    this.readyState = 3;
    this.onclose?.();
  }
}

/** Uygulamanın hattı (Kanal.swift) yerine. */
function sahteKanal() {
  const k = {
    acilan: [] as { no: number; adres: string }[],
    giden: [] as string[],
    kapanan: [] as number[],
    olay: (_: { no: number; an: string; d?: string }) => {},
    ac: vi.fn(async (o: { no: number; adres: string }) => void k.acilan.push(o)),
    gonder: (o: { no: number; d: string }) => void k.giden.push(o.d),
    kapat: (o: { no: number }) => void k.kapanan.push(o.no),
    addListener: vi.fn((_: string, f: typeof k.olay) => void (k.olay = f)),
  };
  return k;
}

const ADRES = "wss://ornek/api/canli?ders=darbuka-1";
let kanal: ReturnType<typeof sahteKanal>;

async function yukle(platform: "ios" | "android" | "web") {
  vi.resetModules();
  vi.stubGlobal("Capacitor", platform === "web" ? undefined : { getPlatform: () => platform, Plugins: { Kanal: kanal } });
  const m = await import("../src/ders/hat");
  const ac = () => {
    const h = m.hatAc(ADRES);
    const gelen: unknown[] = [];
    let kapandi = 0;
    h.onmessage = (e) => gelen.push(e.data);
    h.onclose = () => kapandi++;
    return { h, gelen, kapanis: () => kapandi };
  };
  return { ...m, ac };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("window", globalThis);
  vi.stubGlobal("WebSocket", SahteWS);
  SahteWS.hepsi = [];
  kanal = sahteKanal();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("canlı dersin hattı", () => {
  it("WebSocket açılıyorsa uygulamanın hattı hiç kullanılmaz", async () => {
    const { ac, ASKI_MS } = await yukle("ios");
    const { h, gelen, kapanis } = ac();
    SahteWS.hepsi[0]!.readyState = 1;
    vi.advanceTimersByTime(ASKI_MS * 3);
    h.send("ses");
    SahteWS.hepsi[0]!.onmessage?.({ data: "hazır" });
    SahteWS.hepsi[0]!.close();
    expect([SahteWS.hepsi[0]!.giden, gelen, kapanis(), kanal.acilan]).toEqual([["ses"], ["hazır"], 1, []]);
  });

  it("takılan WebSocket bırakılır, aynı adres uygulamanın hattından açılır", async () => {
    const { ac, ASKI_MS } = await yukle("ios");
    const { h, gelen, kapanis } = ac();
    vi.advanceTimersByTime(ASKI_MS - 1);
    expect(kanal.acilan).toEqual([]);
    vi.advanceTimersByTime(1);
    expect([SahteWS.hepsi[0]!.readyState, kanal.acilan, kapanis(), h.readyState]).toEqual([3, [{ no: 1, adres: ADRES }], 0, 0]);
    h.send("erken"); // açılmadan gönderilen düşer
    kanal.olay({ no: 1, an: "acildi" });
    h.send("ses");
    kanal.olay({ no: 1, an: "ileti", d: "hazır" });
    expect([h.readyState, kanal.giden, gelen]).toEqual([1, ["ses"], ["hazır"]]);
    kanal.olay({ no: 1, an: "kapandi" });
    expect([h.readyState, kapanis()]).toEqual([3, 1]);
  });

  it("uygulamanın hattı da takılırsa bırakılıp yenisi açılır, sonuncusu beklenir", async () => {
    const { ac, ASKI_MS } = await yukle("ios");
    const { h, gelen, kapanis } = ac();
    vi.advanceTimersByTime(ASKI_MS * 2 - 1);
    expect([kanal.acilan.length, kanal.kapanan]).toEqual([1, []]);
    vi.advanceTimersByTime(1);
    expect([kanal.acilan.map((x) => x.no), kanal.kapanan, h.readyState]).toEqual([[1, 2], [1], 0]);
    vi.advanceTimersByTime(ASKI_MS * 5); // yavaş ağ: üçüncü bağlantı bırakılmaz
    kanal.olay({ no: 1, an: "acildi" }); // bırakılan hat artık dinlenmez
    expect([kanal.acilan.length, h.readyState, kapanis()]).toEqual([2, 0, 0]);
    kanal.olay({ no: 2, an: "acildi" });
    kanal.olay({ no: 2, an: "ileti", d: "hazır" });
    expect([h.readyState, gelen, SahteWS.hepsi.length]).toEqual([1, ["hazır"], 1]);
  });

  it("uygulamanın hattı açıldıysa sonraki bağlantı beklemeden oradan gider", async () => {
    const { ac, ASKI_MS } = await yukle("ios");
    const ilk = ac();
    vi.advanceTimersByTime(ASKI_MS);
    kanal.olay({ no: 1, an: "acildi" });
    vi.advanceTimersByTime(ASKI_MS * 5);
    ilk.h.close();
    const son = ac();
    kanal.olay({ no: 1, an: "ileti", d: "eski hattan geç gelen" });
    kanal.olay({ no: 2, an: "acildi" });
    kanal.olay({ no: 2, an: "ileti", d: "yeni" });
    expect([SahteWS.hepsi.length, kanal.kapanan, ilk.kapanis(), ilk.gelen, son.gelen, kanal.addListener.mock.calls.length]).toEqual([1, [1], 0, [], ["yeni"], 1]);
  });

  it("uygulamanın hattı açılamadan kapanırsa sonraki bağlantı yine WebSocket'ten başlar", async () => {
    const { ac, ASKI_MS } = await yukle("ios");
    const ilk = ac();
    vi.advanceTimersByTime(ASKI_MS);
    kanal.olay({ no: 1, an: "kapandi" });
    vi.advanceTimersByTime(ASKI_MS * 5);
    ac();
    expect([ilk.kapanis(), SahteWS.hepsi.length, kanal.acilan.length]).toEqual([1, 2, 1]);
  });

  it("eklenti adresi reddederse hat kapanmış sayılır", async () => {
    const { ac, ASKI_MS } = await yukle("ios");
    kanal.ac.mockRejectedValueOnce(new Error("adres"));
    const { h, kapanis } = ac();
    vi.advanceTimersByTime(ASKI_MS);
    await vi.advanceTimersByTimeAsync(0);
    expect([h.readyState, kapanis()]).toEqual([3, 1]);
  });

  it("beklerken ders kapatılırsa yeni bağlantı açılmaz", async () => {
    const { ac, ASKI_MS } = await yukle("ios");
    ac().h.close();
    vi.advanceTimersByTime(ASKI_MS * 2);
    expect(kanal.acilan).toEqual([]);
    const { h, kapanis } = ac();
    vi.advanceTimersByTime(ASKI_MS);
    h.close();
    vi.advanceTimersByTime(ASKI_MS * 2);
    expect([kanal.acilan.length, kanal.kapanan, h.readyState, kapanis()]).toEqual([1, [1], 3, 0]);
  });

  it("Android'de ve tarayıcıda yalnız WebSocket vardır", async () => {
    for (const p of ["android", "web"] as const) {
      const { ac, ASKI_MS } = await yukle(p);
      ac();
      vi.advanceTimersByTime(ASKI_MS * 2);
    }
    expect([SahteWS.hepsi.length, SahteWS.hepsi.map((w) => w.readyState), kanal.acilan]).toEqual([2, [0, 0], []]);
  });
});
