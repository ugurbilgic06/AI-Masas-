// Yapay zekâ onayı isteğe bağlı: onsuz da uygulama açılır, canlı şef ve şefe yazı ilk kullanımda sorar; geri alınan
// onay yeniden sorulur. "Verilerimi sil" sunucuya ulaşamadıysa "silindi" demez.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  const g = globalThis as Record<string, unknown>;
  g.window ??= globalThis;
  g.scrollTo ??= () => {};
});
import { aktarim, aktarimIste, aktarimKabul, aktarimOnayli, geri, gidenHafiza, ilkAcilisBitti, kayit, rizaGeriAl, rizaVer, onayGeriAl, onayVar, onayVer, pisirmeOnaylari, ui, verileriSil } from "../src/cekirdek/uygulama.svelte";

describe("yapay zekâ onayı", () => {
  beforeEach(() => {
    delete kayit.onay;
    delete kayit.gor_onay;
    ui.panel = null;
    ui.bildirim = "";
  });

  it.each([true, false])("tanışma tamamlanınca aktarım tercihi (%s), zamanı ve alım izi korunur", (izin) => {
    kayit.alim_oldu = true;
    rizaVer(izin);
    expect(ilkAcilisBitti()).toBe(false);
    expect(aktarimOnayli("canli")).toBe(izin);
    rizaGeriAl();
    expect(kayit.onay).toBeUndefined();
    rizaVer(izin);
    kayit.onay!.t = 123;
    onayVer();
    expect(ilkAcilisBitti()).toBe(true);
    expect(kayit.onay?.t).toBe(123);
    expect([aktarimOnayli("canli"), aktarimOnayli("yazi")]).toEqual([izin, false]);
    expect(kayit.alim_oldu).toBe(true);
    delete kayit.alim_oldu;
  });
  it("eski kayıtta (alan yok) görüntü ve ses onayı verilmiş sayılır, yazı onayı ayrıca sorulur", () => {
    kayit.onay = { t: 1, surum: 2 };
    expect([aktarimOnayli("canli"), aktarimOnayli("yazi")]).toEqual([true, false]);
  });
  it("onaysız geçilince iş panelde bekler, kabulde bir kez sürer", () => {
    onayVer(false);
    const is = vi.fn();
    aktarimIste("canli", is);
    expect(is).not.toHaveBeenCalled();
    expect([ui.panel, aktarim.turler]).toEqual(["aktarim", ["canli"]]);
    aktarimKabul();
    expect(is).toHaveBeenCalledTimes(1);
    expect(ui.panel).toBeNull();
    expect([aktarimOnayli("canli"), aktarimOnayli("yazi")]).toEqual([true, false]);
    aktarimIste("canli", is);
    expect(is).toHaveBeenCalledTimes(2);
    expect(ui.panel).toBeNull();
  });
  it("iki onay da eksikse tek panel ikisini birden sorar, biri varsa yalnız öbürü sorulur", () => {
    onayVer(false);
    const is = vi.fn();
    aktarimIste(["canli", "yazi"], is);
    expect(aktarim.turler).toEqual(["canli", "yazi"]);
    aktarimKabul();
    expect(is).toHaveBeenCalledTimes(1);
    expect([aktarimOnayli("canli"), aktarimOnayli("yazi")]).toEqual([true, true]);
    onayVer(true);
    aktarimIste(["canli", "yazi"], is);
    expect(aktarim.turler).toEqual(["yazi"]);
  });
  it("pişirirken profil ya da şefin notları gidecekse yazı onayı da istenir", () => {
    onayVer(true);
    delete kayit.profil;
    delete kayit.hafiza;
    expect(pisirmeOnaylari()).toEqual(["canli"]);
    Object.assign(kayit, { profil: { diyet: "vegan" } });
    expect(pisirmeOnaylari()).toEqual(["canli", "yazi"]);
    delete kayit.profil;
    Object.assign(kayit, { hafiza: [{ t: Date.now(), metin: "Acıyı az sever." }] });
    expect(pisirmeOnaylari()).toEqual(["canli", "yazi"]);
    // Ders sürerken alınan not, yazı onayı verilmeden yeniden bağlanınca gitmez.
    expect(gidenHafiza()).toBe("");
    aktarimIste("yazi", () => {});
    aktarimKabul();
    expect(gidenHafiza()).toContain("Acıyı az sever.");
    kayit.ayar.hafiza = false;
    expect(pisirmeOnaylari()).toEqual(["canli"]);
    delete kayit.ayar.hafiza;
    delete kayit.hafiza;
  });
  it("panel kapatılırsa onay verilmez, iş yapılmaz", () => {
    onayVer(true);
    const is = vi.fn();
    aktarimIste("yazi", is);
    geri();
    expect(ui.panel).toBeNull();
    expect(is).not.toHaveBeenCalled();
    expect(aktarimOnayli("yazi")).toBe(false);
  });
  it("geri alınca hepsi düşer, 18 yaş onayı ve uygulama açık kalır", () => {
    onayVer(true);
    aktarimIste("yazi", () => {});
    aktarimKabul();
    kayit.gor_onay = 1;
    expect(onayVar()).toBe(true);
    onayGeriAl();
    expect([onayVar(), aktarimOnayli("canli"), aktarimOnayli("yazi")]).toEqual([false, false, false]);
    expect(kayit.onay?.surum).toBe(2);
    expect(ui.bildirim).toBe("Onayın geri alındı.");
  });
});

describe("verilerimi sil", () => {
  afterEach(() => vi.unstubAllGlobals());
  it.each([
    ["sunucu sildi", async () => ({ ok: true }), /^Pişirme geçmişin.*silindi\.$/],
    ["ağ yok", async () => { throw new TypeError("Failed to fetch"); }, /^Telefondaki verilerin silindi\. Sunucuya ulaşılamadı/],
    ["sunucu hatası", async () => ({ ok: false, status: 500 }), /^Telefondaki verilerin silindi\. Sunucuya ulaşılamadı/],
  ])("%s: söylenen doğru, telefondaki silinir, kimlik kalır", async (_, yanit, beklenen) => {
    vi.stubGlobal("fetch", vi.fn(yanit));
    const cihaz = kayit.cihaz;
    kayit.dolap = { malzemeler: ["yumurta"] } as typeof kayit.dolap;
    await verileriSil();
    expect(kayit.dolap).toBeUndefined();
    expect(kayit.cihaz).toBe(cihaz);
    expect(ui.bildirim).toMatch(beklenen);
  });
});
