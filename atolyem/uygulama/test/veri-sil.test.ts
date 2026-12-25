// "Verilerimi sil" ve onayı geri alma: telefondaki her şey silinir, sunucuya ulaşılamadıysa "silindi" denmez;
// geri alınan onay canlı derste ve fotoğraf okumada yeniden sorulur.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { desenOnayli, desenOnayVer, kayit, onayGecerli, onayGeriAl, onayVar, ONAY_SURUMU, ui, verileriSil } from "../src/cekirdek/uygulama.svelte";

const sunucu = (yanit: () => Promise<unknown>) => {
  const f = vi.fn(yanit);
  vi.stubGlobal("fetch", f);
  return f;
};
const saklanan = () => JSON.parse(localStorage.getItem("atolyem") || "{}");

describe("verilerimi sil", () => {
  let cihaz = "";
  beforeEach(() => {
    vi.stubGlobal("window", { scrollTo() {}, scrollY: 0, setTimeout, clearTimeout });
    vi.stubGlobal("document", { createElement: () => ({}), querySelector: () => null });
    cihaz = kayit.cihaz;
    kayit.onay = { t: 1, surum: ONAY_SURUMU };
    kayit.ilerleme = { bir: { adim: 2, tamam: [0, 1] } };
    kayit.kalip = { olculer: { etek: { bel: 74 } }, birim: "cm" };
    ui.bildirim = "";
  });
  afterEach(() => vi.unstubAllGlobals());

  it("sunucu sildiyse silindi der; beden ölçüleri de telefondan gider", async () => {
    const f = sunucu(async () => ({ ok: true }));
    await verileriSil();
    expect(f).toHaveBeenCalledTimes(1);
    expect(kayit).not.toHaveProperty("kalip");
    expect(saklanan()).not.toHaveProperty("kalip");
    expect(kayit.ilerleme).toEqual({});
    expect(ui.bildirim).toMatch(/silindi/);
    expect(ui.bildirim).not.toMatch(/ulaşılamadı/);
  });

  it.each([
    ["ağ yok", async () => { throw new TypeError("Failed to fetch"); }],
    ["sunucu hatası", async () => ({ ok: false, status: 500 })],
  ])("%s: telefondaki silinir, sunucuya ulaşılamadığı söylenir, kimlik yeniden denemek için kalır", async (_, yanit) => {
    sunucu(yanit);
    await verileriSil();
    expect(kayit).not.toHaveProperty("kalip");
    expect(kayit.ilerleme).toEqual({});
    expect(kayit.cihaz).toBe(cihaz);
    expect(ui.bildirim).toBe("Telefondaki verilerin silindi. Sunucuya ulaşılamadı; internet gelince tekrar dene.");
  });

  it("onay geri alınınca ders ve fotoğraf onayı birlikte düşer, ilerleme kalır", () => {
    desenOnayVer();
    expect([onayGecerli(), desenOnayli(), onayVar()]).toEqual([true, true, true]);
    onayGeriAl();
    expect([onayGecerli(), desenOnayli(), onayVar()]).toEqual([false, false, false]);
    expect(saklanan()).not.toHaveProperty("onay");
    expect(saklanan()).not.toHaveProperty("desen_onay");
    expect(kayit.ilerleme).toEqual({ bir: { adim: 2, tamam: [0, 1] } });
    expect(ui.bildirim).toBe("Onayın geri alındı.");
  });
});
