import { describe, expect, it, vi } from "vitest";

// Kimliksiz günlük açılış sayacı (Mirac 21 Ara 20.13 UTC kararı). Mağaza uygulaması gibi davran: PLATFORM modül
// yüklenirken Capacitor'dan okunur, bu yüzden içe aktarmadan önce kurulur.
(globalThis as { Capacitor?: unknown }).Capacitor = { getPlatform: () => "android" };
// uygulama.svelte.ts geliştirme kipinde (vitest de öyle) durumu window.__enstruman'a koyar.
vi.stubGlobal("window", globalThis);

const giden: { adres: string; govde: Record<string, unknown> | null }[] = [];
let baglanti = true, durumYaniti: object = { ok: true };
vi.stubGlobal("fetch", async (adres: string, ayar?: RequestInit) => {
  if (String(adres).endsWith("/api/sayac")) giden.push({ adres: String(adres), govde: ayar?.body ? JSON.parse(String(ayar.body)) : null });
  if (!baglanti) throw new Error("bağlantı yok");
  return { ok: true, json: async () => (String(adres).includes("/api/durum") ? durumYaniti : { ok: true }) } as Response;
});

const trGun = (t = Date.now()) => new Date(t + 3 * 3600e3).toISOString().slice(0, 10);

describe("kimliksiz günlük açılış sayacı", () => {
  it("var olan kayıt (güncelleme) yeni kurulum sayılmaz", async () => {
    localStorage.clear();
    localStorage.setItem("enstruman", JSON.stringify({ cihaz: "eski-cihaz-123", karsilandi: true }));
    const { kayitYukle } = await import("../src/cekirdek/depo");
    expect(kayitYukle().sayac_yeni).toBeUndefined();
    localStorage.clear();
    expect(kayitYukle().sayac_yeni).toBe(true);
  });

  it("ilk açılış bir kez 'yeni' sayılır; istekte cihaz kimliği yok; aynı gün ikinci kez gitmez", async () => {
    localStorage.clear();
    const { ui } = await import("../src/cekirdek/uygulama.svelte");
    expect(ui.kayit.sayac_yeni).toBe(true);
    await ui.gunlukSay();
    expect(giden).toHaveLength(1);
    expect(giden[0].adres.endsWith("/api/sayac")).toBe(true);
    expect(giden[0].govde).toEqual({ p: "android", y: 1 });
    expect(JSON.stringify(giden[0].govde)).not.toContain(ui.kayit.cihaz);
    expect(ui.kayit.sayac_gun).toBe(trGun());
    expect(ui.kayit.sayac_yeni).toBeUndefined();
    await ui.gunlukSay();
    expect(giden).toHaveLength(1);

    // Ertesi gün bağlantı yoksa gün işaretlenmez; bağlantı gelince yeniden dener ve artık "yeni" demez.
    ui.kayit.sayac_gun = trGun(Date.now() - 86400e3);
    baglanti = false;
    await ui.gunlukSay();
    expect(giden).toHaveLength(2);
    expect(ui.kayit.sayac_gun).toBe(trGun(Date.now() - 86400e3));
    baglanti = true;
    await ui.gunlukSay();
    expect(giden).toHaveLength(3);
    expect(giden[2].govde).toEqual({ p: "android", y: 0 });
    expect(ui.kayit.sayac_gun).toBe(trGun());
  });

  it("hocaya giden adım bir kez ve kimliksiz sayılır; bağlantı yoksa bekler, sonra gider", async () => {
    const { ui } = await import("../src/cekirdek/uygulama.svelte");
    giden.length = 0;
    await ui.hocaAdimi("onay");
    await ui.hocaAdimi("onay");
    expect(giden.map((x) => x.govde)).toEqual([{ p: "android", a: "onay" }]);
    expect(JSON.stringify(giden)).not.toContain(ui.kayit.cihaz);
    baglanti = false;
    await ui.hocaAdimi("mikrofon_yok");
    expect(ui.kayit.hoca_adim).toEqual({ onay: 1, mikrofon_yok: 0 });
    baglanti = true;
    giden.length = 0;
    await ui.hocaAdimi(); // uygulamanın sonraki açılışı
    await ui.hocaAdimi();
    expect(giden.map((x) => x.govde)).toEqual([{ p: "android", a: "mikrofon_yok" }]);
    expect(ui.kayit.hoca_adim).toEqual({ onay: 1, mikrofon_yok: 1 });
  });

  it("'Verilerimi sil' sayaçların işaretini korur (aynı telefon yeniden sayılmaz)", async () => {
    const { yereliSil } = await import("../src/cekirdek/depo");
    const k = yereliSil("eski-cihaz-123", trGun(), { onay: 1 });
    expect(k.sayac_gun).toBe(trGun());
    expect(k.sayac_yeni).toBeUndefined();
    expect(k.hoca_adim).toEqual({ onay: 1 });
  });
});

describe("ek adım sayacı", () => {
  it("sunucu açmadıysa ek adım ne işaretlenir ne gönderilir", async () => {
    const { ui } = await import("../src/cekirdek/uygulama.svelte");
    giden.length = 0;
    ui.kayit.hoca_adim = undefined;
    ui.durum = { ok: true, kalan_sn: 600, hak_sn: 600, servis: true };
    await ui.hocaAdimi("teklif");
    expect(giden).toHaveLength(0);
    expect(ui.kayit.hoca_adim).toBeUndefined();
  });

  it("açıksa bir kez, yalnız platform ve adımla gider; sayaç kapanınca bekleyen ek adım öbürlerini tutmaz", async () => {
    const { ui } = await import("../src/cekirdek/uygulama.svelte");
    giden.length = 0;
    ui.durum = { ...ui.durum, adim_say: 1 };
    await ui.hocaAdimi("teklif");
    await ui.hocaAdimi("teklif");
    expect(giden.map((x) => x.govde)).toEqual([{ p: "android", a: "teklif" }]);
    baglanti = false;
    await ui.hocaAdimi("satin_al");
    baglanti = true;
    giden.length = 0;
    ui.durum = { ...ui.durum, adim_say: undefined };
    await ui.hocaAdimi("onay");
    expect(giden.map((x) => x.govde)).toEqual([{ p: "android", a: "onay" }]);
    expect(ui.kayit.hoca_adim).toEqual({ teklif: 1, satin_al: 0, onay: 1 });
  });

  it("açılışta durum alınamadıysa erken adım, durum sonradan gelince gider", async () => {
    const { ui } = await import("../src/cekirdek/uygulama.svelte");
    giden.length = 0;
    ui.kayit.hoca_adim = undefined;
    ui.durum = { kalan_sn: null, hak_sn: 600, servis: true };
    await ui.hocaAdimi("basla");
    baglanti = false;
    await ui.durumYenile();
    baglanti = true;
    expect(giden).toHaveLength(0);
    durumYaniti = { ok: true, kalan_sn: 600, hak_sn: 600, servis: true, adim_say: 1 };
    await ui.durumYenile();
    await vi.waitFor(() => expect(ui.kayit.hoca_adim).toEqual({ basla: 1 }));
    expect(giden.map((x) => x.govde)).toEqual([{ p: "android", a: "basla" }]);
  });

  it("ödeme yanıtı erken adımı da işler, geç dönen eski yanıt bakiyeyi geri almaz", async () => {
    const { ui } = await import("../src/cekirdek/uygulama.svelte");
    ui.durum = { kalan_sn: null, hak_sn: 300, servis: true };
    ui.kayit.hoca_adim = undefined;
    ui.kayit.odeme = { ek: { t: Date.now(), paket_sn: 0 } };
    giden.length = 0;
    await ui.hocaAdimi("secim");
    let yanitla!: (r: Response) => void;
    const eski = new Promise<Response>((resolve) => (yanitla = resolve));
    const istek = vi.spyOn(globalThis, "fetch").mockReturnValueOnce(eski);
    try {
      const ders = ui.durumYenile();
      durumYaniti = { ok: true, kalan_sn: 900, taban_kalan_sn: 300, paket_sn: 600, hak_sn: 300, servis: true, adim_say: 1 };
      await ui.durumYenile(true);
      expect(istek.mock.calls.some(([url]) => String(url).includes("yokla=1"))).toBe(true);
      yanitla(Response.json({ ok: true, kalan_sn: 300, paket_sn: 0, hak_sn: 300, servis: false, servis_neden: "yogun" }));
      await ders;
      await vi.waitFor(() => expect(ui.kayit.hoca_adim).toEqual({ secim: 1 }));
      expect(giden.map((x) => x.govde)).toEqual([{ p: "android", a: "secim" }]);
      expect(ui.kayit.odeme).toBeUndefined();
      expect(ui.durum.paket_sn).toBe(600);
      expect(ui.ucretsizDk).toBe(5);
      expect(ui.bugunDolu).toBeNull();
    } finally {
      istek.mockRestore();
    }
  });

  it("eski sunucunun tanımadığı ödeme adımı sıradaki adımı engellemez", async () => {
    const { ui } = await import("../src/cekirdek/uygulama.svelte");
    ui.kayit.hoca_adim = undefined;
    ui.durum = { ...ui.durum, ok: true, adim_say: 1 };
    giden.length = 0;
    const istek = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(new Response(null, { status: 400 }));
    try {
      await ui.hocaAdimi("odeme_ekrani");
      await ui.hocaAdimi("satin_al");
      await ui.hocaAdimi("magaza");
      await ui.hocaAdimi("magaza");
      expect(giden.map((x) => x.govde)).toEqual([{ p: "android", a: "satin_al" }, { p: "android", a: "magaza" }]);
      expect(ui.kayit.hoca_adim).toEqual({ odeme_ekrani: 0, satin_al: 1, magaza: 1 });
    } finally {
      istek.mockRestore();
    }
  });
});
