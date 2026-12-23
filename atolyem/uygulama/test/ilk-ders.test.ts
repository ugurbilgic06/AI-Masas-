import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { adimSay, durumGetir } from "../src/cekirdek/api";
import { ders, durum, geri, icerik, ilkKez, ilkProje, kayit, onayGecerli, onayVer, ONAY_SURUMU, ui } from "../src/cekirdek/uygulama.svelte";
import { Ders } from "../src/ders/motor.svelte";
import { SERBEST } from "../src/icerik/tipler";

describe("ilk derse kısa yol", () => {
  beforeEach(() => {
    vi.stubGlobal("window", { scrollTo() {}, scrollY: 0 });
    vi.stubGlobal("document", { createElement: () => ({}), querySelector: () => null });
    icerik.projeler = [SERBEST, "bir", "iki"].map((id) => ({ id, baslik: id, alt: "", malzemeler: [], adimlar: [] }));
    kayit.ilerleme = {};
    delete kayit.onay;
    durum.kalan_sn = 600;
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("serbest dersi ve başlanmış projeyi atlar, ders yapılmışsa önermez", () => {
    expect(ilkProje()?.id).toBe("bir");
    kayit.ilerleme.bir = { adim: 1, tamam: [] };
    expect(ilkProje()?.id).toBe("iki");
    kayit.ilerleme.bir.son = Date.now();
    expect(ilkKez()).toBe(false);
    expect(ilkProje()).toBeNull();
  });

  it("eski onayı yenileyen Keşfet'te kalır", () => {
    kayit.onay = { t: 1, surum: ONAY_SURUMU - 1 };
    onayVer();
    expect(onayGecerli()).toBe(true);
    expect(ui.ekran).toBe("kesfet");
    expect(ders.etkin).toBeNull();
  });

  it("süre yetmiyorsa Keşfet'te kalır", () => {
    durum.kalan_sn = 14;
    onayVer();
    expect(ui.ekran).toBe("kesfet");
  });

  it("proje yoksa Keşfet'te kalır", () => {
    icerik.projeler = [];
    onayVer();
    expect(ui.ekran).toBe("kesfet");
  });

  it("ilk onayla sesi hemen açar, hazırlıktan geri dönünce kart kalır", () => {
    const ses = vi.spyOn(Ders.prototype, "sesiAc").mockImplementation(() => {});
    onayVer();
    expect(ses).toHaveBeenCalledOnce();
    expect(ders.etkin?.proje.id).toBe("bir");
    expect(ders.etkin?.kisaYol).toBe(true);
    geri();
    expect(ui.ekran).toBe("kesfet");
    expect(ders.etkin).toBeNull();
    expect(ders.sonuc).toBeNull();
    expect(ilkProje()?.id).toBe("bir");
  });

  it("ağ hatasında da aynı adımı bir kez gönderir", async () => {
    const istek = vi.fn().mockRejectedValue(new Error("çevrimdışı"));
    vi.stubGlobal("fetch", istek);
    await durumGetir(kayit.cihaz);
    istek.mockClear();
    adimSay("basla");
    adimSay("basla");
    expect(istek).toHaveBeenCalledOnce();
    expect(istek).toHaveBeenCalledWith(`/api/adim?cihaz=${kayit.cihaz}&ad=basla`, expect.objectContaining({ keepalive: true }));
  });
});
