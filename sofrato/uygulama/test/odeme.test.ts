import { afterEach, expect, it, vi } from "vitest";
import bildirge from "../../store-kit/android/app/src/main/AndroidManifest.xml?raw";

vi.mock("../src/cekirdek/ortam", async (asil) => ({ ...(await asil<object>()), PLATFORM: "android" }));
import { ekPaketler, hazirla, magazadaEtkin, magazadaki, paketler, satinAl, type Paket } from "../src/cekirdek/magaza";

const PAKET: Paket = { identifier: "$rc_custom_ek_10", product: { identifier: "sofrato_ek_10", priceString: "₺1" } };
const kur = (eklenti: object) => void ((globalThis as { Capacitor?: unknown }).Capacitor = { Plugins: { Purchases: eklenti } });
afterEach(() => {
  delete (globalThis as { Capacitor?: unknown }).Capacitor;
  vi.useRealTimers();
});
const yanitsiz = () => new Promise<never>(() => {});
/** Yanıt vermeyen mağazada bir dakika (ya da verilen süre) içinde dönen sonuç; dönmezse "asılı". */
async function birDakikada<T>(is: () => Promise<T>, ms = 60_000): Promise<T | "asılı"> {
  vi.useFakeTimers();
  let sonuc: T | "asılı" = "asılı";
  void is().then((x) => (sonuc = x));
  await vi.advanceTimersByTimeAsync(ms);
  vi.useRealTimers();
  return sonuc;
}

it("mağazadaki alımlar: etkin abonelik ve sunucunun bildiği ek dakika ürünleri sayılır", async () => {
  let bilgi: unknown = {};
  kur({ configure: async () => {}, getCustomerInfo: async () => (bilgi ? { customerInfo: bilgi } : Promise.reject(new Error("ağ yok"))) });
  expect(await magazadaki({ sofrato_ek_10: 10 })).toBeNull(); // mağaza hazır değil
  await hazirla("appl_deneme", "cihaz");
  bilgi = { entitlements: { active: { sef: {} } }, nonSubscriptionTransactions: [{ productIdentifier: "sofrato_ek_10" }, { productIdentifier: "sofrato_ek_10" }, { productIdentifier: "baska_urun" }] };
  expect(await magazadaki({ sofrato_ek_10: 10 })).toEqual({ abone: true, ek: 2, almis: true });
  bilgi = { entitlements: { active: {} }, allPurchasedProductIdentifiers: [] };
  expect(await magazadaki({ sofrato_ek_10: 10 })).toEqual({ abone: false, ek: 0, almis: false });
  bilgi = { entitlements: { active: {} }, allPurchasedProductIdentifiers: ["sofrato_sef_aylik"] }; // süresi bitmiş abonelik
  expect(await magazadaki({ sofrato_ek_10: 10 })).toEqual({ abone: false, ek: 0, almis: true });
  bilgi = null;
  expect(await magazadaki({ sofrato_ek_10: 10 })).toBeNull();
});

it("iki bölüm tek mağaza yanıtı kullanır ve aynı ek paketi planlarda göstermez", async () => {
  const plan = { identifier: "aylik", product: { identifier: "sofrato_sef_aylik", priceString: "₺1" } };
  const getOfferings = vi.fn(async () => ({
    current: { availablePackages: [plan, PAKET] },
    all: { ek_dakika: { availablePackages: [PAKET] } },
  }));
  kur({ configure: async () => {}, getOfferings });
  await hazirla("goog_deneme", "cihaz");
  expect(await Promise.all([paketler(), ekPaketler()])).toEqual([[plan], [PAKET]]);
  expect(getOfferings).toHaveBeenCalledOnce();
});

it("kurulumu yanıtsız kalan mağaza ekranı kilitlemez, yeniden denenebilir", async () => {
  vi.resetModules(); // henüz kurulmamış mağaza
  const taze = await import("../src/cekirdek/magaza");
  kur({ configure: yanitsiz });
  expect(await birDakikada(() => taze.hazirla("goog_deneme", "cihaz"))).toBe(false);
  kur({ configure: async () => {} });
  expect(await taze.hazirla("goog_deneme", "cihaz")).toBe(true);
});

it("yanıt vermeyen mağazada planlar yüklenemedi denir, satın alma öncesi denetim bitmeden kalmaz", async () => {
  await hazirla("goog_deneme", "cihaz");
  kur({ getOfferings: yanitsiz, getCustomerInfo: yanitsiz, syncPurchases: yanitsiz });
  expect(await birDakikada(() => paketler())).toEqual([]);
  expect(await birDakikada(() => ekPaketler())).toEqual([]);
  expect(await birDakikada(() => magazadaEtkin(), 15_500)).toBe(false); // kişi düğmeye basmış bekliyor
  expect(await birDakikada(() => magazadaki())).toBeNull();
});

it("Google Play aynı hesaba ikinci aboneliği satar: eski telefonda alınmış abonelik önce eşitlenip görülür", async () => {
  let esitlendi = false;
  kur({ syncPurchases: async () => void (esitlendi = true), getCustomerInfo: async () => ({ customerInfo: { entitlements: { active: esitlendi ? { sef: {} } : {} } } }) });
  await hazirla("goog_deneme", "cihaz");
  expect(await magazadaEtkin()).toBe(true);
  // Eşitleme başarısızsa bilinen abonelik yine görülür.
  kur({ syncPurchases: async () => Promise.reject(new Error("ağ yok")), getCustomerInfo: async () => ({ customerInfo: { entitlements: { active: { sef: {} } } } }) });
  expect(await magazadaEtkin()).toBe(true);
});

// Google Play kimi ödemeyi bankanın uygulamasında doğrulatır; "singleTask" etkinlikte uygulamaya dönüş satın almayı iptal edebilir.
it("Android'de banka onayına geçmek satın almayı iptal etmez (launchMode)", () => {
  expect(bildirge.match(/android:launchMode="(\w+)"/)?.[1] ?? "standard").toMatch(/^(standard|singleTop)$/);
});

it("mağazanın yanıtına göre alım sonucu", async () => {
  // Kodlar purchases-capacitor'ın PURCHASES_ERROR_CODE listesinden.
  const beklenen: Record<string, string> = {
    "1": "vazgecti",
    "20": "bekliyor", // onay bekleyen ödeme
    "15": "bekliyor", // aynı ürünün alımı sürüyor
    "2": "bekliyor", "10": "bekliyor", "35": "bekliyor", "12": "bekliyor", "16": "bekliyor", // para alınmış olabilir
    "6": "zaten", "7": "zaten", "13": "zaten", "40": "zaten", // bu mağaza hesabında var
    "3": "hata", "4": "hata", "5": "hata", "0": "hata", // satın almaya izin yok, ürün yok
  };
  const cikan: Record<string, string> = {};
  for (const code of Object.keys(beklenen)) {
    kur({ purchasePackage: async () => Promise.reject(Object.assign(new Error("mağaza"), { code })) });
    cikan[code] = await satinAl(PAKET);
  }
  expect(cikan).toEqual(beklenen);
  kur({ purchasePackage: async () => ({}) });
  expect(await satinAl(PAKET)).toBe("tamam");
  kur({ purchasePackage: async () => Promise.reject({ userCancelled: true }) });
  expect(await satinAl(PAKET)).toBe("vazgecti");
});

it("günlük sınırda yalnız ödenmiş süre teklifi kaldırır, geç gelen eski yanıt geri getirmez", async () => {
  vi.stubGlobal("window", globalThis);
  kur({});
  try {
    const { durumYenile, sureSonucu, kayit } = await import("../src/cekirdek/uygulama.svelte");
    const son = { kod: "ip_tavan", odemeli: true };
    const ucretsiz = { ok: true, plan: "ucretsiz", kalan_sn: 600, paket_sn: 0, satis: true, rc: { android: "test" } };
    let geciken!: (r: Response) => void;
    vi.stubGlobal("fetch", vi.fn()
      .mockResolvedValueOnce(Response.json(ucretsiz))
      .mockImplementationOnce(() => new Promise<Response>((resolve) => (geciken = resolve)))
      .mockResolvedValueOnce(Response.json({ ...ucretsiz, kalan_sn: 1200, paket_sn: 600, paket_adet: 1 })));
    await durumYenile();
    expect(sureSonucu(son)).toEqual({ sureGeldi: false, kota: false, teklif: true });
    expect(sureSonucu({ ...son, odemeli: false }).teklif).toBe(false);
    const eski = durumYenile();
    await durumYenile(true);
    expect(kayit.alim_oldu).toBe(true);
    geciken(Response.json(ucretsiz));
    await eski;
    expect(sureSonucu(son)).toEqual({ sureGeldi: true, kota: false, teklif: false });
    expect(sureSonucu({ kod: "kota" }).teklif).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});
