import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { YAS_ANAHTARI } from "../src/cekirdek/depo";
import { yasDenetle, yasKarari, type YasCevabi } from "../src/cekirdek/yas";

describe("mağazanın yaş sinyalinden karar", () => {
  it("mağaza zorunlu demezse (Türkiye, eski telefon) şef serbest", () => {
    expect(yasKarari({ uygulanir: false, durum: "yok" })).toBe("serbest");
    expect(yasKarari({ uygulanir: false, durum: "desteklenmiyor" })).toBe("serbest");
    expect(yasKarari({ uygulanir: false, durum: "hata" })).toBe("serbest");
  });
  it("17 ve altı kapalı, 18 ve üstü açık (Google Gemini şartı)", () => {
    expect(yasKarari({ uygulanir: true, durum: "paylasildi", ust: 12 })).toBe("kucuk");
    expect(yasKarari({ uygulanir: true, durum: "paylasildi", alt: 0, ust: 12 })).toBe("kucuk");
    expect(yasKarari({ uygulanir: true, durum: "paylasildi", alt: 13, ust: 15 })).toBe("kucuk");
    expect(yasKarari({ uygulanir: true, durum: "paylasildi", alt: 16, ust: 17 })).toBe("kucuk");
    expect(yasKarari({ uygulanir: true, durum: "paylasildi", alt: 18 })).toBe("serbest");
  });
  it("zorunlu bölgede yaş paylaşılmadıysa doğrulama istenir; mağaza hatası şefi engellemez", () => {
    expect(yasKarari({ uygulanir: true, durum: "reddetti" })).toBe("dogrulama");
    expect(yasKarari({ uygulanir: true, durum: "dogrulama" })).toBe("dogrulama");
    expect(yasKarari({ uygulanir: true, durum: "hata" })).toBe("serbest");
  });
});

describe("yaş denetimi", () => {
  const eklentiKur = (cevap: YasCevabi) => {
    const kontrol = vi.fn().mockResolvedValue(cevap);
    (globalThis as { Capacitor?: unknown }).Capacitor = { Plugins: { YasSinyali: { kontrol } } };
    return kontrol;
  };
  const sakli = new Map<string, string>();
  beforeEach(() => {
    sakli.clear();
    vi.stubGlobal("localStorage", { getItem: (k: string) => sakli.get(k) ?? null, setItem: (k: string, v: string) => void sakli.set(k, v) });
  });
  afterEach(() => {
    delete (globalThis as { Capacitor?: unknown }).Capacitor;
    vi.unstubAllGlobals();
  });

  it("yerel eklenti yoksa (web) mağazaya sorulmadan serbest", async () => {
    expect(await yasDenetle()).toBe("serbest");
    expect(sakli.size).toBe(0);
  });
  it("karar bir gün saklanır, mağazaya yeniden sorulmaz", async () => {
    const kontrol = eklentiKur({ uygulanir: true, durum: "paylasildi", alt: 18 });
    expect(await yasDenetle()).toBe("serbest");
    expect(await yasDenetle()).toBe("serbest");
    expect(kontrol).toHaveBeenCalledTimes(1);
  });
  it("18 yaş altı kararı da saklanır", async () => {
    eklentiKur({ uygulanir: true, durum: "paylasildi", alt: 16, ust: 17 });
    expect(await yasDenetle()).toBe("kucuk");
    expect(JSON.parse(sakli.get(YAS_ANAHTARI) || "{}").k).toBe("kucuk");
  });
  it("doğrulama saklanmaz, bir sonraki kullanımda yeniden sorulur", async () => {
    const kontrol = eklentiKur({ uygulanir: true, durum: "dogrulama" });
    expect(await yasDenetle()).toBe("dogrulama");
    expect(await yasDenetle()).toBe("dogrulama");
    expect(kontrol).toHaveBeenCalledTimes(2);
  });
  it("mağaza yanıt veremezse şef engellenmez ve on dakika yeniden bekletilmez", async () => {
    vi.useFakeTimers({ now: Date.now() + 3600e3 });
    try {
      const hata = eklentiKur({ uygulanir: true, durum: "hata" });
      expect(await yasDenetle()).toBe("serbest");
      expect(await yasDenetle()).toBe("serbest");
      expect(hata).toHaveBeenCalledTimes(1);
      expect(sakli.size).toBe(0);
      vi.setSystemTime(Date.now() + 11 * 60e3);
      expect(await yasDenetle()).toBe("serbest");
      expect(hata).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });
  it("eklenti hata fırlatırsa şef engellenmez", async () => {
    vi.useFakeTimers({ now: Date.now() + 2 * 3600e3 });
    try {
      (globalThis as { Capacitor?: unknown }).Capacitor = { Plugins: { YasSinyali: { kontrol: () => Promise.reject(new Error("yok")) } } };
      expect(await yasDenetle()).toBe("serbest");
    } finally {
      vi.useRealTimers();
    }
  });
});
