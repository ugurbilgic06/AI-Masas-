// Canlı hoca onayı: puansız derslerde öğrencinin çaldığı da hocaya gider, bu yüzden onayın metni ayrıdır ve ayrı
// tutulur; onay Hesap'tan geri alınabilir. Onay ve bilgilendirme metinleri her dilde kendi dilindedir.
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ONAY_SURUMU, ui } from "../src/cekirdek/uygulama.svelte";
import kaynak from "../src/diller/kaynak.json";

// Uygulama durumu geliştirme düzeninde kendini window'a da koyar; vitest'te pencere yok.
vi.hoisted(() => void ((globalThis as { window?: unknown }).window ??= globalThis));

const sozlukler = import.meta.glob("../src/diller/*.json", { eager: true, import: "default" }) as Record<string, Record<string, unknown>>;

describe("canlı hoca onayı", () => {
  beforeEach(() => ui.onayGeriAl());

  it("onay yokken hiçbir derste yetmez", () => {
    expect(ui.onayYeter(false)).toBe(false);
    expect(ui.onayYeter(true)).toBe(false);
  });
  it("puanlı ders metninin onayı puansız derse yetmez, yeniden sorulur", () => {
    ui.onayVer(false);
    expect(ui.onayYeter(false)).toBe(true);
    expect(ui.onayYeter(true)).toBe(false);
  });
  it("puansız ders metninin onayı iki ders türüne de yeter ve sonraki puanlı onayla kaybolmaz", () => {
    ui.onayVer(true);
    expect(ui.onayYeter(true)).toBe(true);
    expect(ui.onayYeter(false)).toBe(true);
    ui.onayVer(false);
    expect(ui.onayYeter(true)).toBe(true);
  });
  it("eski sürümde verilmiş onay puansız derste yeniden sorulur", () => {
    ui.kayit.yas = Date.now();
    ui.kayit.onay_surum = ONAY_SURUMU;
    expect(ui.onayYeter(false)).toBe(true);
    expect(ui.onayYeter(true)).toBe(false);
  });
  it("geri alınan onay kayıttan da silinir", () => {
    ui.onayVer(true);
    ui.onayGeriAl();
    expect(ui.onayYeter(false)).toBe(false);
    expect(ui.kayit).not.toHaveProperty("yas");
    expect(ui.kayit).not.toHaveProperty("onay_surum");
    expect(ui.kayit).not.toHaveProperty("onay_puansiz");
  });
});

describe("arayüz sözlükleri", () => {
  const anahtarlar = kaynak.metinler.map((a) => a.k);
  const diller = Object.keys(sozlukler).filter((y) => !y.endsWith("kaynak.json"));
  it("dokuz dil denetleniyor", () => expect(diller.length).toBe(9));
  it.each(diller)("%s: arayüzdeki her metnin çevirisi var", (y) => {
    expect(anahtarlar.filter((k) => !(k in sozlukler[y]))).toEqual([]);
  });
});
