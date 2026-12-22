// Mağaza aboneliği ve ek dakika paketleri (RevenueCat). Yalnız mağaza uygulamasında ve sunucu satışı açtığında kullanılır.
// Plan ve dakikalar sunucuda tutulur; RevenueCat bildirimi cihaz kimliğiyle gelir, sunucu doğrular.

import { eklenti, PLATFORM } from "./ortam";

import { t, yerel } from "../dil/dil";
export type Paket = {
  identifier: string;
  packageType?: string;
  product: { identifier: string; priceString: string; price?: number; currencyCode?: string; pricePerMonthString?: string; subscriptionPeriod?: string };
};
type MusteriBilgisi = { entitlements?: { active?: Record<string, unknown> }; managementURL?: string | null };
type TeklifListesi = { availablePackages?: Paket[] };
type Purchases = {
  configure(o: { apiKey: string; appUserID: string }): Promise<void>;
  getOfferings(): Promise<{ current?: TeklifListesi | null; all?: Record<string, TeklifListesi> }>;
  purchasePackage(o: { aPackage: Paket }): Promise<unknown>;
  restorePurchases(): Promise<{ customerInfo?: MusteriBilgisi }>;
  getCustomerInfo(): Promise<{ customerInfo?: MusteriBilgisi }>;
};

const rc = () => eklenti<Purchases>("Purchases");
let hazir: Promise<boolean> | null = null;

export const magazaVar = () => PLATFORM !== "web" && !!rc();

export function hazirla(anahtar: string | undefined, cihaz: string): Promise<boolean> {
  const r = rc();
  if (!r || !anahtar) return Promise.resolve(false);
  if (!hazir) {
    hazir = r
      .configure({ apiKey: anahtar, appUserID: cihaz })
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

export async function paketler(planlar?: { sef_dk?: number; bassef_dk?: number }): Promise<Paket[]> {
  const r = rc();
  if (!r || !(await hazir)) return [];
  try {
    const o = await r.getOfferings();
    return (o.current?.availablePackages || []).slice().sort((a, b) => paketBilgi(a, planlar).sira - paketBilgi(b, planlar).sira);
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
    const o = await r.getOfferings();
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

export async function satinAl(p: Paket): Promise<"tamam" | "vazgecti" | "hata"> {
  try {
    // iPhone köprüsü yalnız düz nesne geçirir: Svelte'in $state ile sardığı nesne (Proxy) giderse alım hiç başlamaz.
    await rc()!.purchasePackage({ aPackage: JSON.parse(JSON.stringify(p)) as Paket });
    return "tamam";
  } catch (e) {
    const h = e as { userCancelled?: boolean; code?: string };
    return h?.userCancelled || h?.code === "1" ? "vazgecti" : "hata";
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

/** Mağazada etkin abonelik var mı (sunucunun bilmediği bir yenilenmeyi yakalamak için). */
export async function magazadaEtkin(): Promise<boolean> {
  try {
    if (!(await hazir)) return false;
    return etkin((await rc()!.getCustomerInfo()).customerInfo);
  } catch {
    return false;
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
