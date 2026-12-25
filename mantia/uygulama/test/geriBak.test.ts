// "Okumana geri bak": hatırlatmanın günü, bildirim numaraları ve telefonun bildirimleriyle eşliği (sahte eklentiyle).
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { DefterKaydi } from "../src/cekirdek/depo";
import { OZELLIKLER } from "../src/cekirdek/ozellikler";
import { bosNo, geriBakZamani, gunuGelenler } from "../src/cekirdek/geriBak";
import { defterEkle, defterSil, geriBakilacaklar, geriBakKaldir, geriBakKur, kayit, kayitNotu, notEkle } from "../src/cekirdek/uygulama.svelte";
import { hatirlatmaIptal, planBildirimleriIptal, zamanBildirimiIptal } from "../src/cekirdek/platform";

const okuma = (id: string, ek: Partial<DefterKaydi> = {}): DefterKaydi => ({ id, tur: "tarot", zaman: 1, niyet: "Should I leave him?", ozet: "The Star", ...ek });

describe("geri bakma günü", () => {
  const yaz = (d: Date) => [d.getFullYear(), d.getMonth() + 1, d.getDate(), d.getHours(), d.getMinutes()].join(" ");
  it("bir hafta ve bir ay sonra, aynı saatte", () => {
    expect(yaz(geriBakZamani("hafta", new Date(2026, 11, 28, 15, 20, 40)))).toBe("2027 1 4 15 20");
    expect(yaz(geriBakZamani("ay", new Date(2026, 11, 28, 15, 20)))).toBe("2027 1 28 15 20");
  });
  it("kısa ayda ayın son günü", () => {
    expect(yaz(geriBakZamani("ay", new Date(2027, 0, 31, 12, 0)))).toBe("2027 2 28 12 0");
    expect(yaz(geriBakZamani("ay", new Date(2027, 4, 31, 12, 0)))).toBe("2027 6 30 12 0");
  });
  it("gece kurulan sabaha ya da akşama alınır", () => {
    expect(yaz(geriBakZamani("hafta", new Date(2026, 5, 1, 2, 30)))).toBe("2026 6 8 10 0");
    expect(yaz(geriBakZamani("hafta", new Date(2026, 5, 1, 23, 45)))).toBe("2026 6 8 20 0");
  });
  it("numara boş olan en küçük sayıdır; günü gelenler eski hatırlatmadan yeniye", () => {
    const d = [okuma("a", { geriBak: { t: 50, no: 7000 } }), okuma("b", { geriBak: { t: 20, no: 7002 } }), okuma("c"), okuma("d", { geriBak: { t: 900, no: 7003 } })];
    expect(bosNo(d)).toBe(7001);
    expect(gunuGelenler(d, 100).map((k) => k.id)).toEqual(["b", "a"]);
  });
});

describe("geri bakma bildirimleri", () => {
  type Bildirim = { id: number; title: string; body: string; extra?: Record<string, string>; schedule: { at: Date } };
  const kurulu = new Map<number, Bildirim>();
  let izin = "granted";
  const istek = vi.fn(async () => ({ display: izin }));

  beforeEach(() => {
    vi.stubGlobal("window", globalThis);
    kurulu.clear();
    izin = "granted";
    istek.mockClear();
    (globalThis as Record<string, unknown>).Capacitor = {
      getPlatform: () => "ios",
      Plugins: {
        LocalNotifications: {
          checkPermissions: async () => ({ display: izin === "granted" ? "granted" : "prompt" }),
          requestPermissions: istek,
          schedule: async (o: { notifications: Bildirim[] }) => o.notifications.forEach((b) => kurulu.set(b.id, b)),
          cancel: async (o: { notifications: { id: number }[] }) => o.notifications.forEach((b) => kurulu.delete(b.id)),
        },
      },
    };
    kayit.defter = [okuma("a"), okuma("b")];
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    delete (globalThis as Record<string, unknown>).Capacitor;
    kayit.defter = [];
  });

  it("her kaydın ayrı bildirimi olur, metinde okumadan hiçbir şey yoktur", async () => {
    await geriBakKur("a", "hafta");
    await geriBakKur("b", "ay");
    expect([...kurulu.keys()]).toEqual([7000, 7001]);
    expect(kurulu.get(7001)!.extra).toEqual({ ekran: "kayit", kayit: "b" });
    for (const b of kurulu.values()) expect(`${b.title} ${b.body}`).not.toMatch(/leave|star|tarot/i);
    await geriBakKur("a", "ay"); // değiştirme: aynı numara, yeni gün
    expect(kurulu.size).toBe(2);
    expect(kurulu.get(7000)!.schedule.at.getTime()).toBe(kayit.defter!.find((k) => k.id === "a")!.geriBak!.t);
  });

  it("öteki bildirimlerin iptali bunlara dokunmaz", async () => {
    await geriBakKur("a", "hafta");
    await hatirlatmaIptal();
    await planBildirimleriIptal();
    for (let i = 0; i < 100; i++) await zamanBildirimiIptal(i);
    expect(kurulu.has(7000)).toBe(true);
  });

  it("izin verilmezse tarih yine kayıtta durur ve günü gelince görünür", async () => {
    izin = "denied";
    await geriBakKur("a", "hafta");
    expect(istek).toHaveBeenCalledOnce();
    expect(kurulu.size).toBe(0);
    const t = kayit.defter!.find((k) => k.id === "a")!.geriBak!.t;
    expect(geriBakilacaklar(t - 1)).toHaveLength(0);
    expect(geriBakilacaklar(t).map((k) => k.id)).toEqual(["a"]);
    OZELLIKLER.geriBak = false;
    expect(geriBakilacaklar(t)).toHaveLength(0);
    OZELLIKLER.geriBak = true;
  });

  it("kaldırınca, kayıt silinince ve defterin sonundan düşünce iptal edilir", async () => {
    await geriBakKur("a", "hafta");
    geriBakKaldir("a");
    expect(kurulu.size).toBe(0);
    await geriBakKur("b", "hafta");
    defterSil("b");
    expect(kurulu.size).toBe(0);
    kayit.defter = Array.from({ length: 300 }, (_, i) => okuma(`k${i}`));
    await geriBakKur("k299", "hafta");
    await geriBakKur("k298", "hafta");
    notEkle("dream");
    expect([...kurulu.values()].map((b) => b.extra!.kayit)).toEqual(["k298"]);
    defterEkle("tarot", { sureDk: 1, ozet: "x", iz: [], semboller: [], kartlar: [], cizgiler: [], bolumler: [], kare: null } as never);
    expect(kurulu.size).toBe(0);
  });

  it("izin sorulurken silinen kayda bildirim kurulmaz", async () => {
    izin = "prompt";
    istek.mockImplementationOnce(async () => (defterSil("a"), { display: "granted" }));
    await geriBakKur("a", "hafta");
    expect(kurulu.size).toBe(0);
  });

  it("not, günü gelen hatırlatmayı kaldırır; gelmeyeni bırakır", async () => {
    await geriBakKur("a", "hafta");
    kayitNotu("a", "felt good");
    expect(kayit.defter!.find((k) => k.id === "a")!.geriBak).toBeDefined();
    kayit.defter!.find((k) => k.id === "a")!.geriBak!.t = Date.now() - 1;
    kayitNotu("a", "it went another way");
    const a = kayit.defter!.find((k) => k.id === "a")!;
    expect(a.geriBak).toBeUndefined();
    expect(a.not).toBe("it went another way");
  });
});
