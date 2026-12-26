import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Satın almanın telefondaki yarısı: mağaza sonuçlarının ayrılması, yanıt vermeyen sunucu, yarım kalan ödemenin izi.
// Ekranla birlikte uçtan uca: deneme/satin-alma.mjs. Mağaza uygulaması gibi davran (PLATFORM modül yüklenirken okunur).
type Eklenti = Record<string, (o?: unknown) => Promise<unknown>>;
const cagrilar: string[] = [];
let satin: () => Promise<unknown> = async () => ({});
const Purchases: Eklenti = {
  configure: async () => void cagrilar.push("configure"),
  syncPurchases: async () => void cagrilar.push("syncPurchases"),
  getCustomerInfo: async () => ({ customerInfo: { entitlements: { active: {} } } }),
  restorePurchases: async () => (cagrilar.push("restorePurchases"), { customerInfo: { entitlements: { active: {} } } }),
  purchasePackage: async () => (cagrilar.push("purchasePackage"), satin()),
};
(globalThis as { Capacitor?: unknown }).Capacitor = { getPlatform: () => "android", Plugins: { Purchases } };
vi.stubGlobal("window", globalThis);

const DK = 60_000;
let durum: Record<string, unknown> = {};
let sunucuAsili = false;
let sorular = 0; // sunucuya "yeniden bak" sorusu sayısı
vi.stubGlobal("fetch", (adres: string, o?: RequestInit) => (
  (sorular += +String(adres).includes("yokla=1")),
  sunucuAsili
    ? new Promise((_, kotu) => o?.signal?.addEventListener("abort", () => kotu(new Error("kesildi"))))
    : Promise.resolve({ ok: true, json: async () => (String(adres).includes("/api/durum") ? { ok: true, kalan_sn: 0, hak_sn: 600, servis: true, ...durum } : { ok: true }) } as Response)
));

const paket = { identifier: "p", product: { identifier: "enstruman_ek_10", priceString: "x" } };
const { satinAl } = await import("../src/cekirdek/magaza");
const { durumGetir } = await import("../src/cekirdek/api");
const { ui } = await import("../src/cekirdek/uygulama.svelte");

beforeEach(() => {
  cagrilar.length = 0;
  durum = { plan: "ucretsiz", paket_sn: 0, satis: true, rc: { android: "goog_deneme" } };
  Object.assign(ui.durum, { plan: "ucretsiz", paket_sn: 0 });
  sunucuAsili = false;
  sorular = 0;
  satin = async () => ({});
});
afterEach(() => {
  vi.useRealTimers();
  delete ui.kayit.odeme; // süren bekleyiş sonraki denemeye taşınmasın
});

describe("mağaza sonuçları", () => {
  it.each([
    ["1", "vazgecti"],
    ["20", "bekliyor"],
    ["6", "sahip"],
    ["7", "sahip"],
    ["13", "sahip"],
    ["10", "belirsiz"],
    ["16", "belirsiz"],
    ["35", "belirsiz"],
    ["2", "belirsiz"], // mağaza sorunu: RevenueCat "ücret alınmış da olabilir, alınmamış da" diyor
    ["3", "hata"],
  ])("kod %s: %s", async (code, sonuc) => {
    satin = () => Promise.reject({ code });
    expect(await satinAl(paket)).toBe(sonuc);
  });
});

describe("yanıt vermeyen mağaza", () => {
  const yanitsiz = () => new Promise<never>(() => {});
  /** Bir dakika içinde dönen sonuç; dönmezse "asılı". */
  async function birDakikada<T>(is: () => Promise<T>): Promise<T | "asılı"> {
    vi.useFakeTimers();
    let sonuc: T | "asılı" = "asılı";
    void is().then((x) => (sonuc = x));
    await vi.advanceTimersByTimeAsync(60_000);
    vi.useRealTimers();
    return sonuc;
  }
  const asil = { ...Purchases };
  afterEach(() => void Object.assign(Purchases, asil));
  /** Henüz kurulmamış mağaza (kurulum modülde saklanır; öteki denemelere taşınmasın). */
  const tazeMagaza = () => (vi.resetModules(), import("../src/cekirdek/magaza"));

  it("plan ve ek dakika aynı mağaza yanıtını paylaşır, ek paket yalnız bir kez sunulur", async () => {
    const magaza = await tazeMagaza();
    await magaza.hazirla("goog_deneme", "cihaz");
    const plan = { identifier: "aylik", product: { identifier: "enstruman_hoca_aylik", priceString: "x" } };
    const getir = vi.fn(async () => ({
      current: { availablePackages: [plan, paket] },
      all: { ek_dakika: { availablePackages: [paket] } },
    }));
    Purchases.getOfferings = getir;
    try {
      expect(await Promise.all([magaza.paketler(), magaza.ekPaketler()])).toEqual([[plan], [paket]]);
      expect(getir).toHaveBeenCalledTimes(1);
      await magaza.ekPaketler();
      expect(getir).toHaveBeenCalledTimes(2);
    } finally {
      delete Purchases.getOfferings;
    }
  });

  it("kurulum yanıtsız kalırsa bırakılır ve yeniden denenebilir", async () => {
    const magaza = await tazeMagaza();
    Purchases.configure = yanitsiz;
    expect(await birDakikada(() => magaza.hazirla("goog_deneme", "cihaz"))).toBe(false);
    Purchases.configure = asil.configure;
    expect(await magaza.hazirla("goog_deneme", "cihaz")).toBe(true);
  });
  it("plan listesi ve satın alma öncesi abonelik denetimi asılı kalmaz", async () => {
    const magaza = await tazeMagaza();
    await magaza.hazirla("goog_deneme", "cihaz");
    Object.assign(Purchases, { getOfferings: yanitsiz, syncPurchases: yanitsiz, getCustomerInfo: yanitsiz });
    expect(await birDakikada(() => magaza.paketler())).toEqual([]);
    expect(await birDakikada(() => magaza.ekPaketler())).toEqual([]);
    expect(await birDakikada(() => magaza.magazadaEtkin())).toBe(false);
  });
  it("eşitleme başarısızsa bilinen abonelik yine görülür, ikincisi satılmaz", async () => {
    const magaza = await tazeMagaza();
    await magaza.hazirla("goog_deneme", "cihaz");
    Object.assign(Purchases, { syncPurchases: () => Promise.reject(new Error("ağ yok")), getCustomerInfo: async () => ({ customerInfo: { entitlements: { active: { hoca: {} } } } }) });
    expect(await magaza.magazadaEtkin()).toBe(true);
  });
});

describe("yanıt vermeyen sunucu", () => {
  it("durum sorusu 12 saniyede bırakılır", async () => {
    vi.useFakeTimers();
    sunucuAsili = true;
    let sonuc: unknown = "bekliyor";
    void durumGetir("deneme-cihaz").then((d) => (sonuc = d));
    await vi.advanceTimersByTimeAsync(12_100);
    expect(sonuc).toBeNull();
  });
  it("satın almadan sonra bekleyiş sınırlıdır", async () => {
    vi.useFakeTimers();
    sunucuAsili = true;
    let sonuc: unknown = "bekliyor";
    void ui.planBekle().then((d) => (sonuc = d));
    await vi.advanceTimersByTimeAsync(40_000);
    expect(sonuc).toBe(false);
  });
});

describe("yarım kalan ödeme", () => {
  const kayitli = () => JSON.parse(localStorage.getItem("enstruman")!).odeme;
  it("iz mağaza penceresinden önce yazılır, vazgeçince silinir, hak gelince kalkar", async () => {
    let once: unknown;
    satin = () => ((once = kayitli()), Promise.reject({ code: "1", userCancelled: true }));
    expect(await ui.satinAl(paket, true)).toBe("vazgecti");
    expect(once).toMatchObject({ ek: { paket_sn: 0 } });
    expect(kayitli()).toBeUndefined();

    satin = () => Promise.reject({ code: "20" });
    expect(await ui.satinAl(paket, true)).toBe("bekliyor");
    await ui.durumYenile();
    expect(kayitli()).toMatchObject({ ek: { paket_sn: 0 } });
    // Bekleyen varken başka bir alımdan vazgeçmek öncekinin izini silmez.
    satin = () => Promise.reject({ code: "1", userCancelled: true });
    await ui.satinAl(paket, true);
    expect(kayitli()).toMatchObject({ ek: { paket_sn: 0 } });

    durum.paket_sn = 600;
    await ui.odemeTamamla();
    expect(cagrilar).toContain("configure");
    expect(kayitli()).toBeUndefined();
  });
  it("ilk ek dakika onay beklerken ikincisi alınırsa ilkinin izi kalır, o da gelince kalkar", async () => {
    satin = () => Promise.reject({ code: "20" });
    await ui.satinAl(paket, true);
    satin = () => Promise.reject({ code: "3" }); // ödeme alınmadı: sayılmaz
    await ui.satinAl(paket, true);
    satin = async () => ({});
    expect(await ui.satinAl(paket, true)).toBe("tamam");
    durum.paket_sn = 600;
    await ui.durumYenile();
    expect(kayitli()).toMatchObject({ ek: { paket_sn: 600 } });
    durum.paket_sn = 1200;
    await ui.durumYenile();
    expect(kayitli()).toBeUndefined();
  });
  it("bekleyen ödeme yoksa mağaza kitaplığı açılmaz; bir haftadan eskisi bırakılır", async () => {
    await ui.odemeTamamla();
    ui.kayit.odeme = { plan: { t: Date.now() - 8 * 86400e3, paket_sn: 0 } };
    await ui.odemeTamamla();
    expect(cagrilar).toEqual([]);
    expect(ui.kayit.odeme).toBeUndefined();
  });
  it.each([
    ["20", "bekliyor"],
    ["10", "belirsiz"],
  ])("kod %s (%s): uygulama açık kalınca da sorulur, hak gelince iz kalkar", async (code, sonuc) => {
    vi.useFakeTimers();
    satin = () => Promise.reject({ code });
    expect(await ui.satinAl(paket, true)).toBe(sonuc);
    await vi.advanceTimersByTimeAsync(60 * DK);
    expect(kayitli()).toMatchObject({ ek: { paket_sn: 0 } });
    const birSaatte = sorular;
    expect(birSaatte).toBeGreaterThan(10);
    expect(birSaatte).toBeLessThan(30); // aralık seyrekleşir
    durum.paket_sn = 600;
    await vi.advanceTimersByTimeAsync(5 * DK);
    expect(ui.durum.paket_sn).toBe(600);
    expect(kayitli()).toBeUndefined();
    sorular = 0;
    await vi.advanceTimersByTimeAsync(60 * DK);
    expect(sorular).toBe(0);
  });
  it("ödeme alındı, hak 22 saniyede gelmedi: sorulmaya devam edilir", async () => {
    vi.useFakeTimers();
    await ui.satinAl(paket, true);
    const bekleyis = ui.ekBekle(0);
    await vi.advanceTimersByTimeAsync(30_000);
    expect(await bekleyis).toBe(false);
    durum.paket_sn = 600;
    await vi.advanceTimersByTimeAsync(5 * DK);
    expect(kayitli()).toBeUndefined();
  });
  it("bulunan abonelik geç açılırsa sorulmaya devam edilir", async () => {
    vi.useFakeTimers();
    const asil = Purchases.restorePurchases;
    Purchases.restorePurchases = async () => ({ customerInfo: { entitlements: { active: { hoca: {} } } } });
    let sonuc = "";
    void ui.geriYukle().then((x) => (sonuc = x));
    await vi.advanceTimersByTimeAsync(30_000);
    Purchases.restorePurchases = asil;
    expect(sonuc).toBe("bulundu");
    durum.plan = "hoca";
    await vi.advanceTimersByTimeAsync(5 * DK);
    expect(ui.aboneMi).toBe(true);
    expect(kayitli()).toBeUndefined();
  });
  it("uygulama arka plandayken sorulmaz, öne gelince hemen sorulur", async () => {
    vi.useFakeTimers();
    satin = () => Promise.reject({ code: "20" });
    await ui.satinAl(paket, true);
    await vi.advanceTimersByTimeAsync(DK);
    vi.stubGlobal("document", { hidden: true });
    sorular = 0;
    await vi.advanceTimersByTimeAsync(60 * DK);
    expect(sorular).toBe(0);
    vi.stubGlobal("document", undefined);
    void ui.odemeTamamla(); // App.svelte, uygulama öne gelince
    await vi.advanceTimersByTimeAsync(100);
    expect(sorular).toBe(1);
  });
  it("veriler silinirken hakkı gelmemiş ödemenin izi kalır", async () => {
    const { yereliSil } = await import("../src/cekirdek/depo");
    expect(yereliSil("c", undefined, undefined, { ek: { t: 1, paket_sn: 0 } }).odeme).toEqual({ ek: { t: 1, paket_sn: 0 } });
  });
});

// RevenueCat'in Capacitor belgesi (25 Ara 2026): banka uygulamasında onay için uygulamadan çıkılınca satın alma iptal olmasın.
it("Android penceresi ödeme sırasında arka plana gidebilir (launchMode)", () => {
  const xml = readFileSync(new URL("../../store-kit/android/app/src/main/AndroidManifest.xml", import.meta.url), "utf8");
  expect(xml.match(/android:launchMode="(\w+)"/)?.[1]).toBe("singleTop");
});
