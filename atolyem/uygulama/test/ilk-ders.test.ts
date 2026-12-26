import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { adimSay, durumGetir } from "../src/cekirdek/api";
import { dersBaslat, desenOku, ders, durum, fotoOku, geri, git, icerik, ilkKez, ilkProje, kayit, onayGecerli, onayIste, onayVer, ONAY_SURUMU, panelAc, ui } from "../src/cekirdek/uygulama.svelte";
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

  const bir = () => icerik.projeler.find((p) => p.id === "bir")!;

  it("geri tuşu önce Malzemeler yaprağını, ikinci basışta projeyi kapatır", () => {
    git("proje", bir());
    panelAc("malzemeler");
    geri();
    expect(ui.panel).toBeNull();
    expect(ui.ekran).toBe("proje");
    expect(ui.proje?.id).toBe("bir");
    geri();
    expect(ui.ekran).toBe("kesfet");
  });

  it("uygulama onaysız açılır: göz atarken onay istenmez", () => {
    expect(onayGecerli()).toBe(false);
    expect(ui.ekran).toBe("kesfet");
    git("atolyeler");
    expect(ui.ekran).toBe("atolyeler");
    geri();
  });

  it("onaysız ders başlamaz; kabul edince gelinen ekrandan aynı dokunuşta başlar", () => {
    const ses = vi.spyOn(Ders.prototype, "sesiAc").mockImplementation(() => {});
    git("proje", bir());
    dersBaslat(bir());
    expect(ui.ekran).toBe("onay");
    expect(ders.etkin).toBeNull();
    expect(ses).not.toHaveBeenCalled();
    onayVer();
    expect(ses).toHaveBeenCalledOnce();
    expect(ui.ekran).toBe("ders");
    expect(ders.etkin?.kisaYol).toBe(true);
    // Hocayı çağırmadan vazgeçen ilk kullanıcı dersi açtığı ekrana döner, ders sonu görmez.
    geri();
    expect(ui.ekran).toBe("proje");
    expect(ders.etkin).toBeNull();
    expect(ders.sonuc).toBeNull();
    expect(ilkProje()?.id).toBe("bir");
  });

  it("onaydan geri dönmek dersi başlatmaz", () => {
    git("proje", bir());
    dersBaslat(bir());
    geri();
    expect(ui.ekran).toBe("proje");
    expect(ders.etkin).toBeNull();
    expect(onayGecerli()).toBe(false);
    geri();
  });

  it("eski onay yeniden sorulur; kabul edince gelinen ekrana dönülür", () => {
    kayit.onay = { t: 1, surum: ONAY_SURUMU - 1 };
    git("fotograf", null);
    onayIste();
    expect(ui.ekran).toBe("onay");
    onayVer();
    expect(onayGecerli()).toBe(true);
    expect(ui.ekran).toBe("fotograf");
    expect(ders.etkin).toBeNull();
    geri();
  });

  it("onay varsa iş hemen yapılır", () => {
    kayit.onay = { t: 1, surum: ONAY_SURUMU };
    const is = vi.fn();
    onayIste(is);
    expect(is).toHaveBeenCalledOnce();
    expect(ui.ekran).toBe("kesfet");
  });

  it("onaysız desen ve fotoğraf okuma sunucuya hiçbir şey göndermez", async () => {
    const istek = vi.fn();
    vi.stubGlobal("fetch", istek);
    expect(await desenOku([new Blob()])).toMatchObject({ ok: false, kod: "onay" });
    expect(await fotoOku(new Blob(), null)).toMatchObject({ ok: false, kod: "onay" });
    expect(istek).not.toHaveBeenCalled();
  });

  it("ilk bağlantıda hoca sözünü bitirmeden uygulama kapanırsa ilk adım kayıtlıdır", async () => {
    const kanal = { onmessage: (_: { data: string }) => {}, close() {} };
    vi.stubGlobal("WebSocket", class { constructor() { return kanal; } });
    vi.stubGlobal("window", { scrollTo() {}, scrollY: 0, setTimeout: vi.fn() });
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response()));
    vi.spyOn(Ders.prototype, "sesiAc").mockImplementation(() => {});
    kayit.onay = { t: 1, surum: ONAY_SURUMU };
    dersBaslat(bir());
    const ilerleme = () => JSON.parse(localStorage.getItem("atolyem")!).ilerleme.bir;
    try {
      await ders.etkin!.hocayiCagir();
      expect(ilerleme().son).toBeUndefined();
      kanal.onmessage({ data: JSON.stringify({ type: "atolyem.hazir" }) });
      expect(ilerleme()).toMatchObject({ son: expect.any(Number), adim: 0, tamam: [] });
    } finally {
      geri();
      if (ders.sonuc) geri();
    }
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
