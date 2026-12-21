// Günlük tavanlar: ücretsiz okumalar dolunca ücretsiz kullanıcı bunu ve yarını görür; abone ve dakika paketi olan bu
// tavana takılmaz, yalnız sunucunun güvenlik tavanında "yoğun" iletisini görür.
import { beforeEach, describe, expect, it } from "vitest";
import { durum, servisMesaji, ucretsizDolu, ui } from "../src/cekirdek/uygulama.svelte";
import { ilkDurum } from "../src/cekirdek/api";

const kur = (d: Partial<typeof durum>) => {
  for (const k of Object.keys(durum)) delete (durum as Record<string, unknown>)[k];
  Object.assign(durum, ilkDurum(), { plan: "ucretsiz", paket_sn: 0 }, d);
};

describe("günlük tavan iletileri", () => {
  beforeEach(() => {
    ui.yuklendi = true;
  });

  it("servis açıkken ileti yok", () => {
    kur({});
    expect(servisMesaji()).toBeNull();
    expect(ucretsizDolu()).toBe(false);
  });

  it("ücretsiz kullanıcı: bugünün ücretsiz okumaları doldu", () => {
    kur({ servis: false, servis_neden: "yogun" });
    expect(ucretsizDolu()).toBe(true);
    expect(servisMesaji()).toContain("free live readings");
  });

  it("abone ve dakika paketi olan: ücretsiz tavan iletisi çıkmaz", () => {
    for (const d of [{ plan: "plus" as const }, { plan: "pro" as const }, { paket_sn: 300 }]) {
      kur({ servis: false, servis_neden: "yogun", ...d });
      expect(ucretsizDolu()).toBe(false);
      expect(servisMesaji()).toContain("very busy");
    }
  });
});
