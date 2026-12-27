import { afterEach, describe, expect, it, vi } from "vitest";
import { yasDenetle, yasKarari, type YasCevabi } from "../src/cekirdek/yas";

describe("mağazanın yaş sinyalinden karar", () => {
  it("mağaza zorunlu demezse (Türkiye, eski telefon) ders serbest", () => {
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
  it("zorunlu bölgede yaş paylaşılmadıysa doğrulama istenir; mağaza hatası dersi engellemez", () => {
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
    localStorage.removeItem("enstruman.yas");
  });

  it("yerel eklenti yoksa (web) mağazaya sorulmadan serbest", async () => {
    expect(await yasDenetle()).toBe("serbest");
    expect(localStorage.getItem("enstruman.yas")).toBeNull();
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
    expect(JSON.parse(localStorage.getItem("enstruman.yas") || "{}").k).toBe("kucuk");
  });
  it("doğrulama ve hata saklanmaz, bir sonraki derste yeniden sorulur", async () => {
    const kontrol = eklentiKur({ uygulanir: true, durum: "dogrulama" });
    expect(await yasDenetle()).toBe("dogrulama");
    expect(await yasDenetle()).toBe("dogrulama");
    expect(kontrol).toHaveBeenCalledTimes(2);
    const hata = eklentiKur({ uygulanir: true, durum: "hata" });
    expect(await yasDenetle()).toBe("serbest");
    expect(await yasDenetle()).toBe("serbest");
    expect(hata).toHaveBeenCalledTimes(2);
  });
  it("eklenti hata fırlatırsa ders engellenmez", async () => {
    (globalThis as { Capacitor?: unknown }).Capacitor = { Plugins: { YasSinyali: { kontrol: () => Promise.reject(new Error("yok")) } } };
    expect(await yasDenetle()).toBe("serbest");
  });
});
