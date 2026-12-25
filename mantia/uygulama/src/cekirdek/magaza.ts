// Mağaza aboneliği (RevenueCat). Yalnız mağaza uygulamasında ve sunucu satışı açtığında kullanılır.
// Plan ve dakikalar sunucuda tutulur; RevenueCat bildirimi cihaz kimliğiyle gelir, sunucu doğrular.

import { eklenti, PLATFORM } from "./ortam";

import { t } from "../dil/dil";
export type Paket = {
  identifier: string;
  packageType?: string;
  product: { identifier: string; priceString: string; pricePerMonthString?: string; subscriptionPeriod?: string };
};
type MusteriBilgisi = { entitlements?: { active?: Record<string, unknown> }; managementURL?: string | null };
type Purchases = {
  configure(o: { apiKey: string; appUserID: string }): Promise<void>;
  getOfferings(): Promise<{ current?: { availablePackages?: Paket[] } | null; all?: Record<string, { availablePackages?: Paket[] }> }>;
  purchasePackage(o: { aPackage: Paket }): Promise<unknown>;
  restorePurchases(): Promise<{ customerInfo?: MusteriBilgisi }>;
  getCustomerInfo(): Promise<{ customerInfo?: MusteriBilgisi }>;
};

const rc = () => eklenti<Purchases>("Purchases");
let hazir: Promise<boolean> | null = null;

/** Mağaza hiç yanıt vermezse (ağ yok, mağaza hesabı kapalı) plan ekranı sonsuza dek beklemesin. */
const MAGAZA_MS = 15_000;
const sureli = <T>(p: Promise<T>): Promise<T> => Promise.race([p, new Promise<never>((_, hata) => setTimeout(() => hata(new Error("mağaza yanıt vermedi")), MAGAZA_MS))]);

export const magazaVar = () => PLATFORM !== "web" && !!rc();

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

export type PlanBilgi = { ad: string; tur: "plus" | "pro" | "dakika"; dkAy: number; dk: number; yillik: boolean; sira: number };
type Planlar = { plus_dk?: number; pro_dk?: number };

/** Paketin planı: mantia_plus_aylik, mantia_plus_yillik, mantia_pro_aylik, mantia_dk_15, mantia_dk_45. */
export function paketBilgi(p: Paket, planlar?: Planlar): PlanBilgi {
  const id = (p.product?.identifier || p.identifier || "").toLowerCase();
  const dakika = /mantia_dk_(\d+)/.exec(id);
  if (dakika) return { ad: t("{0} minutes", +dakika[1]), tur: "dakika", dkAy: 0, dk: +dakika[1], yillik: false, sira: 10 + +dakika[1] };
  const yillik = p.packageType === "ANNUAL" || id.includes("yillik") || p.product?.subscriptionPeriod === "P1Y";
  const pro = id.includes("pro");
  const dkAy = (pro ? planlar?.pro_dk : planlar?.plus_dk) || (pro ? 60 : 20);
  const ad = pro ? (yillik ? t("Mantia Pro, yearly") : "Mantia Pro") : yillik ? t("Mantia Plus, yearly") : "Mantia Plus";
  return { ad, tur: pro ? "pro" : "plus", dkAy, dk: 0, yillik, sira: (pro ? 3 : 1) + (yillik ? 1 : 0) };
}

/** Abonelik paketleri (geçerli teklif) ya da dakika paketleri ("dakika" teklifi). */
export async function paketler(planlar?: Planlar, teklif: "abonelik" | "dakika" = "abonelik"): Promise<Paket[]> {
  const r = rc();
  if (!r || !(await hazir)) return [];
  try {
    const o = await sureli(r.getOfferings());
    const liste = teklif === "dakika" ? (o.all?.dakika?.availablePackages ?? []) : (o.current?.availablePackages ?? []);
    return liste
      .filter((p) => (paketBilgi(p, planlar).tur === "dakika") === (teklif === "dakika"))
      .sort((a, b) => paketBilgi(a, planlar).sira - paketBilgi(b, planlar).sira);
  } catch {
    return [];
  }
}

/**
 * Paket telefona düz bir kopya olarak gider. iPhone'da Capacitor veriyi web görünümünün postMessage'ına verir; o, ekranın
 * durumundan gelen sarılı (Proxy) nesneyi reddeder, hata yalnız konsola düşer ve alım hiç başlamadan düğme beklemede kalır.
 */
export async function satinAl(p: Paket): Promise<"tamam" | "vazgecti" | "bekliyor" | "hata"> {
  try {
    await rc()!.purchasePackage({ aPackage: JSON.parse(JSON.stringify(p)) as Paket });
    return "tamam";
  } catch (e) {
    const h = e as { userCancelled?: boolean; code?: string };
    if (h?.userCancelled || h?.code === "1") return "vazgecti";
    // 20: onay bekleyen ödeme (aile onayı, nakit ödeme). "Yeniden deneyin" demek ikinci alıma götürür.
    return h?.code === "20" ? "bekliyor" : "hata";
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

export function yasalMetin(tekSeferlik = false): string {
  const ios = PLATFORM === "ios";
  // Dakika paketi panelinde abonelik yenileme yazısı yanıltır: tek seferlik alımın kendi metni.
  if (tekSeferlik)
    return t("Payment is charged to your {0} account when you confirm the purchase. Minute packs are a one-time purchase, not a subscription, and they never expire.", ios ? "Apple" : "Google Play");
  return t("Payment is charged to your {0} account when you confirm the purchase. The subscription renews automatically at the same price unless you cancel at least 24 hours before the period ends. Manage or cancel anytime in your {1} subscription settings. Monthly live minutes don't roll over; minute packs never expire.", ios ? "Apple" : "Google Play", ios ? "App Store" : "Google Play");
}
