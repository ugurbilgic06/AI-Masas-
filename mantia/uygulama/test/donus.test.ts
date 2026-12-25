// Geri dönme: günlük yorumun telefonda saklanması, günün dönmesi, yarım okumanın deftere geçmesi ve sabah bildirimi.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { DevamKaydi } from "../src/cekirdek/depo";
import {
  anGuncelle, bugunTarih, defter, devamiBirak, devamiKapat, DEVAM_MS, gunlukBildirimAc, gunlukBildirimKapat, gunlukBildirimKur, gunlukYorum,
  hatirlatmaDaveti, hatirlatmaDavetiVar, isaretHatirla, kayit, sonOkuma, ui,
} from "../src/cekirdek/uygulama.svelte";
import { olayListesi } from "../src/gok/gunluk";

const yarim = (ek: Partial<DevamKaydi> = {}): DevamKaydi => ({
  kimlik: "k", tur: "tarot", rehber: "selene", niyet: "Should I move?", semboller: [], kartlar: [{ kart: "star", ters: false }], cizgiler: [],
  ozet: null, iz: [], zaman: [], dk: 3, t: Date.now(), bitti: false, ...ek,
});

type Kurulan = { id: number; title: string; body: string; schedule: { at: Date } };
let kurulu = new Map<number, Kurulan>();
let izin = "granted";
let sorulan = 0;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 11, 25, 23, 50));
  for (const a of ["gunluk", "isaret", "devam", "defter", "sonGizli", "bildirim", "hatirlatmaDaveti"] as const) delete kayit[a];
  ui.an = Date.now();
  ui.bildirim = "";
  kurulu = new Map();
  izin = "granted";
  sorulan = 0;
  vi.stubGlobal("window", globalThis);
  vi.stubGlobal("Capacitor", {
    Plugins: {
      LocalNotifications: {
        checkPermissions: async () => ({ display: izin }),
        requestPermissions: async () => (sorulan++, { display: (izin = izin === "prompt" ? "denied" : izin) }),
        schedule: async (o: { notifications: Kurulan[] }) => void o.notifications.forEach((n) => kurulu.set(n.id, n)),
        cancel: async (o: { notifications: { id: number }[] }) => void o.notifications.forEach((n) => kurulu.delete(n.id)),
      },
    },
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("günlük yorum", () => {
  const yanit = (metin: string) => vi.fn(async (_yol: string) => new Response(JSON.stringify({ ok: true, metin })));

  it("aynı gün, burç ve dilde bir kez istenir; ertesi gün yenilenir", async () => {
    const f = yanit("Quiet.");
    vi.stubGlobal("fetch", f);
    expect((await gunlukYorum("leo"))?.metin).toBe("Quiet.");
    expect((await gunlukYorum("leo"))?.metin).toBe("Quiet.");
    expect(f).toHaveBeenCalledTimes(1);
    await gunlukYorum("aries");
    expect(f).toHaveBeenCalledTimes(2);
    vi.setSystemTime(new Date(2026, 11, 26, 8, 0));
    await gunlukYorum("leo");
    expect(f).toHaveBeenCalledTimes(3);
    expect(f.mock.calls[2][0]).toContain("tarih=2026-12-26");
    expect(Object.keys(kayit.gunluk!.yorumlar)).toEqual(["leo"]);
  });

  it("çevrimdışıyken bugünün yorumu durur, dünkü gösterilmez", async () => {
    vi.stubGlobal("fetch", yanit("Quiet."));
    await gunlukYorum("leo");
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new TypeError("offline"))));
    expect((await gunlukYorum("leo"))?.metin).toBe("Quiet.");
    vi.setSystemTime(new Date(2026, 11, 26, 8, 0));
    expect(await gunlukYorum("leo")).toBeNull();
  });

  it("seçilen burç hatırlanır", () => {
    isaretHatirla("pisces");
    expect(kayit.isaret).toBe("pisces");
  });
});

describe("yarım okuma", () => {
  it("süresi dolunca deftere geçer ve son okuma olarak görünür", () => {
    kayit.devam = yarim();
    vi.setSystemTime(Date.now() + DEVAM_MS + 1000);
    anGuncelle();
    expect(kayit.devam).toBeUndefined();
    expect(defter()).toHaveLength(1);
    expect(defter()[0]).toMatchObject({ tur: "tarot", niyet: "Should I move?", zaman: new Date(2026, 11, 25, 23, 50).getTime() });
    expect(sonOkuma()?.id).toBe(defter()[0].id);
  });

  it("kart kapatılınca okuma defterde kalır, aynı okuma ikinci kart olarak dönmez", () => {
    kayit.devam = yarim();
    devamiKapat();
    expect(defter()).toHaveLength(1);
    expect(sonOkuma()).toBeNull();
  });

  it("defterde kaydı olan ya da içi boş yarım okuma ikinci kez yazılmaz", () => {
    kayit.devam = yarim({ defterId: "d1" });
    expect(devamiBirak()).toBe("d1");
    kayit.devam = yarim({ kartlar: [], dk: 0 });
    expect(devamiBirak()).toBeUndefined();
    expect(defter()).toHaveLength(0);
  });
});

describe("sabah bildirimi", () => {
  it("yedi günü kurar, saat değişince eskiler kalmaz, kapanınca hepsi gider", async () => {
    expect(await gunlukBildirimAc()).toBe(true);
    expect(kurulu.size).toBe(6); // bugünün saati geçti
    kayit.bildirim = { acik: true, dk: 9 * 60 + 30 };
    await gunlukBildirimKur();
    expect([...kurulu.values()].every((n) => n.schedule.at.getHours() === 9 && n.schedule.at.getMinutes() === 30)).toBe(true);
    void gunlukBildirimKur();
    await gunlukBildirimKapat();
    expect(kurulu.size).toBe(0);
  });

  it("gün dönünce açık uygulamada plan yenilenir", async () => {
    await gunlukBildirimAc();
    vi.setSystemTime(new Date(2026, 11, 28, 7, 0));
    anGuncelle();
    expect(bugunTarih(new Date(ui.an))).toBe("2026-12-28");
    await gunlukBildirimKur();
    expect(kurulu.size).toBe(7);
    expect(Math.max(...[...kurulu.values()].map((n) => n.schedule.at.getTime()))).toBe(new Date(2027, 0, 3, 8, 0).getTime());
  });

  it("izin reddedilince hatırlatma kapalı kalır ve kişiye söylenir", async () => {
    izin = "prompt";
    expect(await gunlukBildirimAc()).toBe(false);
    expect(sorulan).toBe(1);
    expect(kayit.bildirim?.acik).toBe(false);
    expect(ui.bildirim).toContain("settings");
    expect(kurulu.size).toBe(0);
  });

  it("davet yalnız ilk göründüğü gün durur, kapatılınca ya da hatırlatma ayarlanınca gelmez", () => {
    expect(hatirlatmaDavetiVar()).toBe(true);
    hatirlatmaDaveti("goruldu");
    expect(hatirlatmaDavetiVar()).toBe(true);
    vi.setSystemTime(new Date(2026, 11, 26, 8, 0));
    anGuncelle();
    expect(hatirlatmaDavetiVar()).toBe(false);
    delete kayit.hatirlatmaDaveti;
    hatirlatmaDaveti("kapat");
    expect(hatirlatmaDavetiVar()).toBe(false);
    expect(sorulan).toBe(0);
  });
});

it("gök olayları türüne göre değil zamanına göre dizilir", () => {
  const g = (n: number) => new Date(2027, 0, n);
  const l = olayListesi({
    durus: [{ cisim: "mars", tur: "retrograde", an: g(10), isaret: "virgo", derece: 10 }],
    evre: [{ tur: "new", an: g(7), isaret: "capricorn" }],
    gir: [{ cisim: "venus", isaret: "sagittarius", an: g(8), geri: false }],
    tutulma: [{ tur: "solar", cesit: "annular", an: g(6), isaret: "aquarius" }],
  });
  expect(l.map((x) => x.ne)).toEqual(["tutulma", "evre", "giris", "durus"]);
});
