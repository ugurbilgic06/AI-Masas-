import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { tick } from "svelte";
import { render } from "svelte/server";
import { ui, type Ekran } from "../src/cekirdek/uygulama.svelte";
import Koleksiyon from "../src/ekranlar/Koleksiyon.svelte";
import GrupKartlari from "../src/tasarim/bilesenler/GrupKartlari.svelte";
import UlkeKartlari from "../src/tasarim/bilesenler/UlkeKartlari.svelte";
import { ulkeGruplari } from "../src/icerik/gruplar";

vi.hoisted(() => vi.stubGlobal("window", globalThis));
beforeEach(() => {
  vi.stubGlobal("window", globalThis);
  ui.sekme("kesfet");
});
afterEach(() => vi.unstubAllGlobals());

describe("katalogda geri dönüş", () => {
  it("önce aramayı, sonra bölgenin çalgı listesini kapatır", () => {
    const k = { tur: "bolge", id: "anadolu" } as const;
    ui.git({ ad: "koleksiyon", k, tumCalgilar: true, arama: "saz" });
    expect(ui.geri()).toBe(true);
    expect(ui.ekran).toEqual({ ad: "koleksiyon", k, tumCalgilar: true });
    ui.geri();
    expect(ui.ekran).toEqual({ ad: "koleksiyon", k, tumCalgilar: false });
    ui.geri();
    expect(ui.ekran.ad).toBe("kesfet");
  });

  it.each([
    { ad: "gruplar", tur: "aile" },
    { ad: "koleksiyon", k: { tur: "aile", id: "telli" } },
    { ad: "koleksiyon", k: { tur: "bolge", id: "anadolu" } },
  ] as const)("boş aramada da bulunduğu ekranı korur, %o", (hedef) => {
    ui.git({ ...hedef, arama: "" });
    ui.geri();
    expect(ui.ekran).toEqual(hedef);
    ui.geri();
    expect(ui.ekran.ad).toBe("kesfet");
  });

  it("ülke listesinin ölçütleri ve her ekranın kaydırma konumu ayrı tutulur", async () => {
    const sayfa = (scrollTop: number, ...sol: number[]) => {
      const raflar = sol.map((scrollLeft) => ({ scrollLeft }));
      return { scrollTop, raflar, querySelectorAll: () => raflar };
    };
    let acik = sayfa(680, 80, 234, -148);
    vi.stubGlobal("document", { querySelector: () => acik });
    const ekran: Ekran = {
      ad: "koleksiyon", k: { tur: "ulke", id: "TR", bolge: "anadolu" },
      arama: "bağ", ek: { aile: ["telli"], tasinir: true }, sira: "ad",
    };
    ui.git(ekran);
    acik = sayfa(245, 36);
    ui.git({ ad: "enstruman", id: "baglama", ulke: "TR" });
    ui.geri();
    acik = sayfa(0, 0);
    await tick();
    expect(ui.ekran).toEqual(ekran);
    expect(acik.scrollTop).toBe(245);
    expect(acik.raflar[0].scrollLeft).toBe(36);
    ui.geri(); // arama
    ui.geri(); // Keşfet
    acik = sayfa(0, 0, 0, 0);
    await tick();
    expect(acik.scrollTop).toBe(680);
    expect(acik.raflar.map((r) => r.scrollLeft)).toEqual([80, 234, -148]);
  });

  it("karşılamaya testten dönünce son aileyi, bir geri adımda giriş sayfasını gösterir", () => {
    ui.ekran = { ad: "karsilama", adim: 2, aile: "telli" };
    ui.git({ ad: "koleksiyon", ilkSecim: true, k: { tur: "aile", id: "telli" } });
    ui.geri();
    ui.ekran.aile = "yayli";
    ui.git({ ad: "test", ilk: true });
    ui.geri();
    expect(ui.ekran).toEqual({ ad: "karsilama", adim: 2, aile: "yayli" });
    expect(ui.geri()).toBe(true);
    expect(ui.ekran.adim).toBe(1);
    expect(ui.geri()).toBe(false);
  });
});

describe("katalog kartları ve süzgeçler", () => {
  it("aynı etiketli her ölçüt için ayrı kaldırma düğmesi gösterir", () => {
    const ekran: Ekran = {
      ad: "koleksiyon", k: { tur: "ulke", id: "TR", bolge: "anadolu" },
      ek: { hizli: ["tam", "sessiz", "kolay", "uygun"], katman: ["tam"], sessiz: true, zorluk: [1], butce: [1] },
    };
    const { body } = render(Koleksiyon, { props: { ekran } });
    for (const id of ["hizli:tam", "katman:tam", "hizli:sessiz", "sessiz", "hizli:kolay", "zorluk:1", "hizli:uygun", "butce:1"]) {
      expect(body).toContain(`data-suzgec="${id}"`);
    }
  });

  it("koşullu ayraçların iki yanında da boşluk kalır", () => {
    const ulkeler = ulkeGruplari(ui.katalog);
    const kartlar = [
      render(GrupKartlari, { props: { tur: "bolge" } }),
      render(GrupKartlari, { props: { tur: "aile" } }),
      render(UlkeKartlari, { props: { ulkeler } }),
    ];
    const metin = kartlar.map((k) => k.body.replace(/<[^>]*>/g, "")).join("\n");
    expect(metin).toMatch(/ülke · \d+ çalgı/);
    expect(metin).not.toMatch(/\S·|·\S/);
  });
});
