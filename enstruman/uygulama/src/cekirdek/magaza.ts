// Mağaza aboneliği ve ek dakika paketleri (RevenueCat). Yalnız mağaza uygulamasında ve sunucu satışı açtığında
// kullanılır. Plan ve dakikalar sunucuda tutulur; RevenueCat bildirimi cihaz kimliğiyle gelir, sunucu doğrular.

import { eklenti, PLATFORM } from "./ortam";
import { bekle } from "./yardimci";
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
  syncPurchases(): Promise<void>;
  getCustomerInfo(): Promise<{ customerInfo?: MusteriBilgisi }>;
};

const rc = () => eklenti<Purchases>("Purchases");
let hazir: Promise<boolean> | null = null;

export const magazaVar = () => PLATFORM !== "web" && !!rc();

/** Mağaza yanıt vermezse ekran "Planlar yükleniyor…" yazısında ya da kapalı düğmeyle kalmasın: bu süreden sonra hata sayılır. Pencere
 *  açan çağrılarda (satın alma, geri yükleme) kullanılmaz, orada kullanıcı beklenir. */
const MAGAZA_BEKLE_MS = 12_000;
const sureli = <T>(is: Promise<T>): Promise<T> => Promise.race([is, bekle(MAGAZA_BEKLE_MS).then(() => Promise.reject(new Error("mağaza yanıt vermedi")))]);

export function hazirla(anahtar: string | undefined | null, cihaz: string): Promise<boolean> {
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

// Aynı ekrandaki plan ve dakika listeleri aynı mağaza yanıtını kullanır. Yeniden denemede tekrar sorulur.
let teklifIstegi: ReturnType<Purchases["getOfferings"]> | undefined;
function teklifler(r: Purchases) {
  return (teklifIstegi ??= sureli(r.getOfferings()).finally(() => (teklifIstegi = undefined)));
}

export async function paketler(planlar?: Planlar): Promise<Paket[]> {
  const r = rc();
  if (!r || !(await hazir)) return [];
  try {
    const o = await teklifler(r);
    // Mağazanın varsayılan teklifinde de bulunan ek dakikayı ikinci kez abonelik olarak gösterme.
    const ekler = new Set(o.all?.[EK_TEKLIF]?.availablePackages?.map((p) => p.product.identifier));
    return (o.current?.availablePackages || []).filter((p) => !ekler.has(p.product.identifier)).sort((a, b) => paketBilgi(a, planlar).sira - paketBilgi(b, planlar).sira);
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
    const o = await teklifler(r);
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

/**
 * bekliyor: ödeme onay bekliyor (nakit, aile ya da banka onayı). sahip: mağaza hesabında zaten var. belirsiz: mağaza işlemi
 * bitirmiş, yanıt RevenueCat'e giderken kopmuş olabilir. Son ikisinde yeniden satın aldırılmaz.
 */
export type SatinAlma = "tamam" | "vazgecti" | "bekliyor" | "sahip" | "belirsiz" | "hata";

// RevenueCat hata kodları (PURCHASES_ERROR_CODE, 25 Ara 2026): 20 PAYMENT_PENDING; 6 PRODUCT_ALREADY_PURCHASED, 7 ve 13 makbuz
// başka kullanıcıda; 0 UNKNOWN, 2 STORE_PROBLEM, 10 NETWORK, 12 ve 16 arka uç, 15 IN_PROGRESS, 29 CUSTOMER_INFO, 35 OFFLINE, 37 SIGNATURE.
const KODLAR: Record<string, SatinAlma> = { "1": "vazgecti", "20": "bekliyor" };
for (const k of ["6", "7", "13"]) KODLAR[k] = "sahip";
for (const k of ["0", "2", "10", "12", "15", "16", "29", "35", "37"]) KODLAR[k] = "belirsiz";

export async function satinAl(p: Paket, pencereIstendi?: () => void): Promise<SatinAlma> {
  try {
    // Düz bir kopya gider: iPhone köprüsü Svelte'in sardığı nesneyi (Proxy) geçiremez ve çağrı hiç yanıt vermez.
    const islem = rc()!.purchasePackage({ aPackage: JSON.parse(JSON.stringify(p)) as Paket });
    // Köprü, pencerenin gerçekten göründüğünü bildirmiyor. Yalnız çağrının başladığını say.
    try { pencereIstendi?.(); } catch {} // Sayaç hatası ödemenin sonucunu değiştirmesin.
    await islem;
    return "tamam";
  } catch (e) {
    const h = e as { userCancelled?: boolean; code?: string };
    return h?.userCancelled ? "vazgecti" : (KODLAR[String(h?.code)] ?? "hata");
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

/**
 * Mağaza hesabında etkin abonelik var mı (yeni telefonda ya da silip kurunca uygulama bilmez). Google Play aynı hesaba ikinci
 * bir aboneliği ayrıca satar; bu yüzden orada önce hesaptaki alımlar eşitlenir (pencere açmaz).
 */
export async function magazadaEtkin(): Promise<boolean> {
  try {
    if (!(await hazir)) return false;
    if (PLATFORM === "android") await sureli(rc()!.syncPurchases()).catch(() => {});
    return etkin((await sureli(rc()!.getCustomerInfo())).customerInfo);
  } catch {
    return false;
  }
}

/** RevenueCat kitaplığı müşteri bilgisini yalnız sorulunca tazeler (belge, 25 Ara 2026): uygulama açıkken bekleyen satın almada sorulur. */
export async function tazele(): Promise<void> {
  if (await hazir) await sureli(rc()!.getCustomerInfo()).catch(() => {});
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
