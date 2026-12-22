import { afterEach, describe, expect, it, vi } from "vitest";
import { yasDenetle, yasKarari, yasUnut, type YasCevabi } from "../src/cekirdek/yas";

// Testler node'da çalışır: tarayıcının kalıcı deposu yerine bellekte bir tane.
const depo = new Map<string, string>();
vi.stubGlobal("localStorage", {
  getItem: (a: string) => depo.get(a) ?? null,
  setItem: (a: string, d: string) => void depo.set(a, d),
  removeItem: (a: string) => void depo.delete(a),
});

describe("mağazanın yaş sinyalinden karar", () => {
  it("mağaza zorunlu demezse (Avrupa, eski telefon) uygulama açık", () => {
    expect(yasKarari({ uygulanir: false, durum: "yok" })).toBe("serbest");
    expect(yasKarari({ uygulanir: false, durum: "desteklenmiyor" })).toBe("serbest");
    expect(yasKarari({ uygulanir: false, durum: "hata" })).toBe("serbest");
  });
  it("17 ve altı kapalı, 18 ve üstü açık", () => {
    expect(yasKarari({ uygulanir: true, durum: "paylasildi", ust: 12 })).toBe("kucuk");
    expect(yasKarari({ uygulanir: true, durum: "paylasildi", alt: 13, ust: 15 })).toBe("kucuk");
    expect(yasKarari({ uygulanir: true, durum: "paylasildi", alt: 16, ust: 17 })).toBe("kucuk");
    expect(yasKarari({ uygulanir: true, durum: "paylasildi", alt: 18 })).toBe("serbest");
  });
  it("Play iki sınırı da boş verirse (doğrulanmış yetişkin) açık", () => {
    expect(yasKarari({ uygulanir: true, durum: "paylasildi" })).toBe("serbest");
  });
  it("zorunlu bölgede yaş paylaşılmadıysa doğrulama istenir; mağaza hatası uygulamayı kapatmaz", () => {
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
  afterEach(() => {
    delete (globalThis as { Capacitor?: unknown }).Capacitor;
    yasUnut();
  });

  it("yerel eklenti yoksa mağazaya sorulmadan açık", async () => {
    expect(await yasDenetle()).toBe("serbest");
    expect(localStorage.getItem("mantia.yas")).toBeNull();
  });
  it("karar bir gün saklanır, mağazaya yeniden sorulmaz", async () => {
    const kontrol = eklentiKur({ uygulanir: true, durum: "paylasildi", alt: 18 });
    expect(await yasDenetle()).toBe("serbest");
    expect(await yasDenetle()).toBe("serbest");
    expect(kontrol).toHaveBeenCalledTimes(1);
  });
  it("18 yaş altı kararı da saklanır; veriler silinince unutulur", async () => {
    eklentiKur({ uygulanir: true, durum: "paylasildi", alt: 16, ust: 17 });
    expect(await yasDenetle()).toBe("kucuk");
    expect(JSON.parse(localStorage.getItem("mantia.yas") || "{}").k).toBe("kucuk");
    yasUnut();
    expect(localStorage.getItem("mantia.yas")).toBeNull();
  });
  it("doğrulama ve hata saklanmaz, yeniden sorulur", async () => {
    const kontrol = eklentiKur({ uygulanir: true, durum: "dogrulama" });
    expect(await yasDenetle()).toBe("dogrulama");
    expect(await yasDenetle()).toBe("dogrulama");
    expect(kontrol).toHaveBeenCalledTimes(2);
    const hata = eklentiKur({ uygulanir: true, durum: "hata" });
    expect(await yasDenetle()).toBe("serbest");
    expect(await yasDenetle()).toBe("serbest");
    expect(hata).toHaveBeenCalledTimes(2);
  });
  it("eklenti hata fırlatırsa uygulama kapanmaz", async () => {
    (globalThis as { Capacitor?: unknown }).Capacitor = { Plugins: { YasSinyali: { kontrol: () => Promise.reject(new Error("yok")) } } };
    expect(await yasDenetle()).toBe("serbest");
  });
});
