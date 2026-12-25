// Gök bildirimleri (sahte eklentiyle): varsayılan kapalı, izin yalnız açınca, en çok on iki, kapatınca iptal, sabah
// hatırlatmasına dokunmaz.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { gokBildirimiDegistir, gokBildirimiKur, gunlukBildirimAc, gunlukBildirimKapat, kayit } from "../src/cekirdek/uygulama.svelte";

type Bekleyen = { id: number; title: string; body: string; schedule: { at: Date }; extra?: Record<string, string> };
let kurulu: Map<number, Bekleyen>;
let izin: "granted" | "denied" | "prompt";
let cevap: "granted" | "denied";
let soruldu: number;
const numaralar = (ilk: number) => [...kurulu.keys()].filter((x) => x >= ilk && x < ilk + 100).sort();

beforeEach(() => {
  vi.stubGlobal("window", globalThis);
  [kurulu, izin, cevap, soruldu] = [new Map(), "prompt", "granted", 0];
  (globalThis as { Capacitor?: unknown }).Capacitor = {
    Plugins: {
      LocalNotifications: {
        checkPermissions: async () => ({ display: izin }),
        requestPermissions: async () => (soruldu++, { display: (izin = cevap) }),
        schedule: async (o: { notifications: Bekleyen[] }) => o.notifications.forEach((n) => kurulu.set(n.id, n)),
        cancel: async (o: { notifications: { id: number }[] }) => o.notifications.forEach((n) => kurulu.delete(n.id)),
      },
    },
  };
  delete kayit.gokBildirimi;
  delete kayit.bildirim;
  kayit.profil = { ad: "Ava", dogum: { tarih: "1994-08-21", saat: "07:45", yer: { ad: "London", ulke: "GB", enlem: 51.5, boylam: -0.13, tz: "Europe/London" } } };
});
afterEach(() => {
  vi.unstubAllGlobals();
  delete (globalThis as { Capacitor?: unknown }).Capacitor;
});

describe("gök bildirimleri", () => {
  it("varsayılan kapalı: hiçbir şey kurulmaz, izin sorulmaz", async () => {
    expect(await gokBildirimiKur()).toBe(false);
    expect([kurulu.size, soruldu]).toEqual([0, 0]);
  });
  it("açınca izin bir kez istenir; önümüzdeki on iki gün sabah sekizde, sırayla, Bugün'e açılır", async () => {
    expect(await gokBildirimiDegistir(true)).toBe(true);
    expect(soruldu).toBe(1);
    const l = numaralar(6200).map((no) => kurulu.get(no)!);
    expect(l.map((x) => x.id)).toEqual(Array.from({ length: 12 }, (_, i) => 6200 + i));
    const t = l.map((x) => x.schedule.at.getTime());
    expect(t).toEqual([...t].sort((a, b) => a - b));
    expect(t[0]).toBeGreaterThan(Date.now());
    for (const x of l) expect([x.schedule.at.getHours(), !!x.title && !!x.body, x.extra?.ekran]).toEqual([8, true, "bugun"]);
    await gokBildirimiKur();
    expect(kurulu.size).toBe(12);
  });
  it("izin verilmezse kapalı kalır", async () => {
    cevap = "denied";
    expect(await gokBildirimiDegistir(true)).toBe(false);
    expect([kayit.gokBildirimi, kurulu.size]).toEqual([undefined, 0]);
  });
  it("kapatınca yalnız kendi bildirimleri gider; sabah hatırlatması da ötekine dokunmaz", async () => {
    await gunlukBildirimAc(9 * 60);
    const sabah = numaralar(6100);
    expect(sabah.length).toBeGreaterThanOrEqual(6);
    await gokBildirimiDegistir(true);
    expect(kurulu.get(6200)!.schedule.at.getHours()).toBe(9);
    await gokBildirimiDegistir(false);
    expect([numaralar(6200), numaralar(6100)]).toEqual([[], sabah]);
    await gokBildirimiDegistir(true);
    await gunlukBildirimKapat();
    expect([numaralar(6200).length, numaralar(6100).length]).toEqual([12, 0]);
  });
  it("hızla açılıp kapatılınca kapalı kalır", async () => {
    izin = "granted";
    await Promise.all([gokBildirimiDegistir(true), gokBildirimiDegistir(false)]);
    expect([kayit.gokBildirimi, numaralar(6200)]).toEqual([undefined, []]);
  });
});
