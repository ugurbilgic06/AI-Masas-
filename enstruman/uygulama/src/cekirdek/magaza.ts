// Mağaza aboneliği ve ek dakika paketleri (RevenueCat). Yalnız mağaza uygulamasında ve sunucu satışı açtığında
// kullanılır. Plan ve dakikalar sunucuda tutulur; RevenueCat bildirimi cihaz kimliğiyle gelir, sunucu doğrular.

import { eklenti, PLATFORM } from "./ortam";
import { dil, t } from "../dil/dil";

export type Paket = {
  identifier: string;
  packageType?: string;
  product: { identifier: string; priceString: string; price?: number; currencyCode?: string; pricePerMonthString?: string; subscriptionPeriod?: string };
};
type MusteriBilgisi = { entitlements?: { active?: Record<string, unknown> }; managementURL?: string | null };
type Teklif = { availablePackages?: Paket[] };
type Purchases = {
  configure(o: { apiKey: string; appUserID: string }): Promise<void>;
  getOfferings(): Promise<{ current?: Teklif | null; all?: Record<string, Teklif> }>;
  purchasePackage(o: { aPackage: Paket }): Promise<unknown>;
  restorePurchases(): Promise<{ customerInfo?: MusteriBilgisi }>;
  getCustomerInfo(): Promise<{ customerInfo?: MusteriBilgisi }>;
};

const rc = () => eklenti<Purchases>("Purchases");
let hazir: Promise<boolean> | null = null;

export const magazaVar = () => PLATFORM !== "web" && !!rc();

export function hazirla(anahtar: string | undefined | null, cihaz: string): Promise<boolean> {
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

export type Planlar = { hoca_dk?: number; usta_dk?: number; hoca_dk_dis?: number; usta_dk_dis?: number };
export type PlanBilgi = { plan: "hoca" | "usta"; dkAy: number; yillik: boolean; sira: number };

export function paketBilgi(p: Paket, planlar?: Planlar): PlanBilgi {
  const id = (p.product?.identifier || p.identifier || "").toLowerCase();
  const yillik = p.packageType === "ANNUAL" || id.includes("yillik") || p.product?.subscriptionPeriod === "P1Y";
  const usta = id.includes("usta");
  // Dakika mağaza bölgesine göre: Türkiye mağazası TL ile satar (Hoca 45, Usta 65), diğerleri dış dakika (60, 150).
  const tr = (p.product?.currencyCode || "").toUpperCase() === "TRY";
  const dkAy = (usta ? (tr ? planlar?.usta_dk : planlar?.usta_dk_dis) : tr ? planlar?.hoca_dk : planlar?.hoca_dk_dis) || (usta ? (tr ? 65 : 150) : tr ? 45 : 60);
  return { plan: usta ? "usta" : "hoca", dkAy, yillik, sira: usta ? 2 : yillik ? 3 : 1 };
}

export const planAdi = (plan?: string | null, yillik = false) =>
  plan === "usta" ? t("Usta") : plan === "hoca" ? (yillik ? t("Hoca, yıllık") : t("Hoca")) : t("Ücretsiz");

export async function paketler(planlar?: Planlar): Promise<Paket[]> {
  const r = rc();
  if (!r || !(await hazir)) return [];
  try {
    const o = await r.getOfferings();
    return (o.current?.availablePackages || []).slice().sort((a, b) => paketBilgi(a, planlar).sira - paketBilgi(b, planlar).sira);
  } catch {
    return [];
  }
}

// ---------- ek dakika paketleri (tüketilebilir) ----------
// RevenueCat'te "ek_dakika" teklifi; dakikayı sunucu söyler (ürün = dakika), yoksa kimlikteki sayı.
export const EK_TEKLIF = "ek_dakika";

export function ekDk(p: Paket, harita?: Record<string, number> | null): number {
  const id = p.product?.identifier || "";
  const kok = id.split(":")[0];
  return harita?.[kok] || +(kok.match(/(\d+)$/)?.[1] || 0);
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

/** Para biçimi (mağazanın verdiği tutar ve para birimiyle). */
export function paraYaz(tutar: number, para: string): string | null {
  try {
    return new Intl.NumberFormat(dil(), { style: "currency", currency: para, maximumFractionDigits: 2 }).format(tutar);
  } catch {
    return null;
  }
}

/** Paketin dakika başı fiyatı; mağaza fiyatı sayı olarak vermezse null. */
export function dkBasiFiyat(p: Paket, dk: number): string | null {
  const { price, currencyCode } = p.product;
  if (!price || !currencyCode || dk <= 0) return null;
  return paraYaz(price / dk, currencyCode);
}

/** Yıllık planın aylığa göre kazancı (%), iki paketin de sayısal fiyatı varsa. */
export function yillikKazanc(aylik: Paket | undefined, yillik: Paket | undefined): number | null {
  const a = aylik?.product.price;
  const y = yillik?.product.price;
  if (!a || !y || aylik?.product.currencyCode !== yillik?.product.currencyCode) return null;
  const k = Math.round((1 - y / (a * 12)) * 100);
  return k > 0 ? k : null;
}

const hesap = () => (PLATFORM === "ios" ? t("Apple Kimliği") : "Google Play");
const ayarlar = () => (PLATFORM === "ios" ? "App Store" : "Google Play");

export function ekYasalMetin(): string {
  return t("Ek dakika tek seferlik alımdır; ödeme {0} hesabından alınır. Süresi dolmaz: önce aylık ya da ücretsiz dakikan, sonra ek dakikan harcanır.", hesap());
}

export function yasalMetin(): string {
  return t(
    "Ödeme, satın almayı onayladığında {0} hesabından alınır. Abonelik, dönem bitmeden en az 24 saat önce iptal edilmezse aynı ücretle kendiliğinden yenilenir. Yönetme ve iptal {1} abonelik ayarlarındadır. Kullanılmayan aylık dakikalar sonraki aya geçmez.",
    hesap(),
    ayarlar(),
  );
}

export async function satinAl(p: Paket): Promise<"tamam" | "vazgecti" | "hata"> {
  try {
    // Düz bir kopya gider: iPhone köprüsü Svelte'in sardığı nesneyi (Proxy) geçiremez ve çağrı hiç yanıt vermez.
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
