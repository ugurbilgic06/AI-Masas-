// Mağaza aboneliği ve ek dakika paketleri (RevenueCat). Yalnız mağaza uygulamasında ve sunucu satışı açtığında kullanılır.
// Plan ve dakikalar sunucuda tutulur; RevenueCat bildirimi cihaz kimliğiyle gelir, sunucu doğrular.

import { eklenti, PLATFORM } from "./ortam";
import { bekle } from "./yardimci";

import { t, yerel } from "../dil/dil";
export type Paket = {
  identifier: string;
  packageType?: string;
  product: { identifier: string; priceString: string; price?: number; currencyCode?: string; pricePerMonthString?: string; subscriptionPeriod?: string };
};
type MusteriBilgisi = {
  entitlements?: { active?: Record<string, unknown> };
  managementURL?: string | null;
  /** Şimdiye kadar alınan bütün ürünler (süresi bitenler dahil). */
  allPurchasedProductIdentifiers?: string[];
  nonSubscriptionTransactions?: { productIdentifier?: string }[];
};
type TeklifListesi = { availablePackages?: Paket[] };
type Purchases = {
  configure(o: { apiKey: string; appUserID: string }): Promise<void>;
  getOfferings(): Promise<{ current?: TeklifListesi | null; all?: Record<string, TeklifListesi> }>;
  purchasePackage(o: { aPackage: Paket }): Promise<unknown>;
  restorePurchases(): Promise<{ customerInfo?: MusteriBilgisi }>;
  getCustomerInfo(): Promise<{ customerInfo?: MusteriBilgisi }>;
  syncPurchases(): Promise<void>;
};

const rc = () => eklenti<Purchases>("Purchases");
let hazir: Promise<boolean> | null = null;

export const magazaVar = () => PLATFORM !== "web" && !!rc();

/** Mağaza yanıt vermezse ekran "Planlar yükleniyor…" yazısında ya da kapalı düğmeyle kalmasın: bu süreden sonra hata sayılır. Pencere açan
 *  çağrılarda (satın alma, geri yükleme) kullanılmaz, orada kullanıcı beklenir. */
const MAGAZA_BEKLE_MS = 12_000;
const sureli = <T>(is: Promise<T>, ms = MAGAZA_BEKLE_MS): Promise<T> => Promise.race([is, bekle(ms).then(() => Promise.reject(new Error("mağaza yanıt vermedi")))]);

export function hazirla(anahtar: string | undefined, cihaz: string): Promise<boolean> {
  const r = rc();
  if (!r || !anahtar) return Promise.resolve(false);
  if (!hazir) {
    hazir = sureli(r.configure({ apiKey: anahtar, appUserID: cihaz }))
      .then(() => true)
      .catch(() => {
        hazir = null;
        return false;
      });
  }
  return hazir;
}

export type PlanBilgi = { ad: string; dkAy: number; yillik: boolean; sira: number };

export function paketBilgi(p: Paket, planlar?: { sef_dk?: number; bassef_dk?: number }): PlanBilgi {
  const id = (p.product?.identifier || p.identifier || "").toLowerCase();
  const yillik = p.packageType === "ANNUAL" || id.includes("yillik") || p.product?.subscriptionPeriod === "P1Y";
  const usta = id.includes("bassef");
  const dkAy = (usta ? planlar?.bassef_dk : planlar?.sef_dk) || (usta ? 65 : 45);
  return { ad: usta ? t("Baş Şef") : yillik ? t("Şef, yıllık") : t("Şef"), dkAy, yillik, sira: usta ? 2 : yillik ? 3 : 1 };
}

// Plan ve ek dakika bölümleri birlikte açıldığında aynı mağaza yanıtını kullanır.
let teklifler: ReturnType<Purchases["getOfferings"]> | null = null;
function teklifleriOku(r: Purchases) {
  return (teklifler ??= sureli(r.getOfferings()).finally(() => (teklifler = null)));
}

export async function paketler(planlar?: { sef_dk?: number; bassef_dk?: number }, harita?: Record<string, number> | null): Promise<Paket[]> {
  const r = rc();
  if (!r || !(await hazir)) return [];
  try {
    const o = await teklifleriOku(r);
    // Aynı ürün iki teklifte de varsa ek dakikayı abonelik olarak ikinci kez gösterme.
    const ek = new Set((o.all?.[EK_TEKLIF]?.availablePackages ?? []).map((p) => p.product.identifier));
    return (o.current?.availablePackages || [])
      .filter((p) => !ek.has(p.product.identifier) && !harita?.[p.product.identifier.split(":")[0]])
      .sort((a, b) => paketBilgi(a, planlar).sira - paketBilgi(b, planlar).sira);
  } catch {
    return [];
  }
}

// ---------- ek dakika paketleri (tek seferlik) ----------
/** RevenueCat'te ek dakika ürünlerinin durduğu teklif; abonelikler varsayılan tekliftedir. */
const EK_TEKLIF = "ek_dakika";

/** Paketin dakikası: sunucunun haritasından (ürün = dakika), yoksa ürün kimliğinin sonundaki sayı. */
export function ekDk(p: Paket, harita?: Record<string, number> | null): number {
  const kok = (p.product?.identifier || "").split(":")[0];
  return harita?.[kok] || Number(kok.match(/(\d+)$/)?.[1] ?? 0);
}

export async function ekPaketler(harita?: Record<string, number> | null): Promise<Paket[]> {
  const r = rc();
  if (!r || !(await hazir)) return [];
  try {
    const o = await teklifleriOku(r);
    return (o.all?.[EK_TEKLIF]?.availablePackages || []).filter((p) => ekDk(p, harita) > 0).sort((a, b) => ekDk(a, harita) - ekDk(b, harita));
  } catch {
    return [];
  }
}

/** Dakika başı fiyat, mağazanın para biriminde; mağaza fiyatı sayı olarak vermezse null. */
export function dkBasiFiyat(p: Paket, dk: number): string | null {
  const { price, currencyCode } = p.product;
  if (!price || !currencyCode || dk <= 0) return null;
  try {
    return new Intl.NumberFormat(yerel(), { style: "currency", currency: currencyCode }).format(price / dk);
  } catch {
    return null;
  }
}

/** RevenueCat hata kodları (purchases-capacitor, PURCHASES_ERROR_CODE). */
const VAZGECTI = "1";
/** Ödeme onay bekliyor (20: kasada ödeme, ebeveyn ya da banka onayı), sürüyor (15) ya da para alınıp alınmadığı belli değil:
 *  mağaza sorunu (2), alımı bildirirken kesilen ağ (10, 35) ve yanıt vermeyen RevenueCat (12, 16). */
const BELLI_DEGIL = new Set(["20", "15", "2", "10", "35", "12", "16"]);
/** Bu mağaza hesabı ürünün zaten sahibi (6) ya da alım başka bir cihaz kimliğinde (7, 13, 40): geri yükleme gerekir. */
const ZATEN = new Set(["6", "7", "13", "40"]);

export type AlimSonucu = "tamam" | "vazgecti" | "bekliyor" | "zaten" | "hata";

export async function satinAl(p: Paket, pencereIstendi?: () => void): Promise<AlimSonucu> {
  try {
    // iPhone köprüsü yalnız düz nesne geçirir: Svelte'in $state ile sardığı nesne (Proxy) giderse alım hiç başlamaz.
    const islem = rc()!.purchasePackage({ aPackage: JSON.parse(JSON.stringify(p)) as Paket });
    // Köprü, pencerenin gerçekten göründüğünü bildirmiyor. Yalnız çağrının başladığını say.
    try { pencereIstendi?.(); } catch {} // Sayaç hatası ödemenin sonucunu değiştirmesin.
    await islem;
    return "tamam";
  } catch (e) {
    const h = e as { userCancelled?: boolean; code?: string | number };
    const kod = String(h?.code ?? "");
    if (BELLI_DEGIL.has(kod)) return "bekliyor";
    if (ZATEN.has(kod)) return "zaten";
    return h?.userCancelled || kod === VAZGECTI ? "vazgecti" : "hata";
  }
}

const etkin = (m?: MusteriBilgisi) => Object.keys(m?.entitlements?.active || {}).length > 0;

export async function geriYukle(): Promise<"bulundu" | "yok" | "hata"> {
  try {
    const r = await rc()!.restorePurchases();
    return etkin(r.customerInfo) ? "bulundu" : "yok";
  } catch {
    return "hata";
  }
}

/** Yeni abonelik satılmadan önce: bu mağaza hesabında süren abonelik var mı. App Store aynı gruptan ikincisini kendisi engeller; Google Play
 *  ayrıca satar, bu yüzden Android'de önce hesaptaki alımlar eşitlenir (ör. eski telefonda alınmış). Eşitleme pencere açmaz. Sınır kısa
 *  olursa yavaş mağazada var olan abonelik görülmez ve ikincisi satılır; ikisi birlikte en çok 15 saniye. */
export async function magazadaEtkin(): Promise<boolean> {
  try {
    if (!(await hazir)) return false;
    if (PLATFORM === "android") await sureli(rc()!.syncPurchases()).catch(() => {});
    return etkin((await sureli(rc()!.getCustomerInfo(), 3_000)).customerInfo);
  } catch {
    return false;
  }
}

/** Mağazanın bu cihazda bildiği alımlar: etkin abonelik, ek dakika sayısı (harcananlar dahil) ve şimdiye kadar bir şey alınıp alınmadığı;
 *  okunamazsa null. */
export async function magazadaki(harita?: Record<string, number> | null): Promise<{ abone: boolean; ek: number; almis: boolean } | null> {
  try {
    if (!(await hazir)) return null;
    const m = (await sureli(rc()!.getCustomerInfo())).customerInfo;
    const ek = (m?.nonSubscriptionTransactions ?? []).filter((x) => !!harita?.[(x.productIdentifier || "").split(":")[0]]).length;
    return { abone: etkin(m), ek, almis: etkin(m) || ek > 0 || !!m?.allPurchasedProductIdentifiers?.length };
  } catch {
    return null;
  }
}

export async function yonetimAdresi(): Promise<string> {
  let adres = PLATFORM === "ios" ? "https://apps.apple.com/account/subscriptions" : "https://play.google.com/store/account/subscriptions";
  try {
    if (await hazir) {
      const m = (await rc()!.getCustomerInfo()).customerInfo;
      if (m?.managementURL) adres = m.managementURL;
    }
  } catch {}
  return adres;
}

// Marka adları çevrilmez: "Apple hesabından", "your Google Play account".
const hesapAdi = () => (PLATFORM === "ios" ? "Apple" : "Google Play");

export function ekYasalMetin(): string {
  return t("Ek dakika tek seferlik bir alımdır, abonelik başlatmaz. Ödeme, satın almayı onayladığında {0} hesabından alınır. Süresi dolmaz: önce aylık ya da ücretsiz dakikan, sonra ek dakikan harcanır.", hesapAdi());
}

export function yasalMetin(): string {
  return t("Ödeme, satın almayı onayladığında {0} hesabından alınır. Abonelik, dönem bitmeden en az 24 saat önce iptal edilmezse aynı ücretle kendiliğinden yenilenir. Yönetme ve iptal {1} abonelik ayarlarındadır. Kullanılmayan dakikalar sonraki aya geçmez.", hesapAdi(), PLATFORM === "ios" ? "App Store" : "Google Play");
}
