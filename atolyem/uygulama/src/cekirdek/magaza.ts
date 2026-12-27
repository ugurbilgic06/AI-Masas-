// Mağaza aboneliği (RevenueCat). Yalnız mağaza uygulamasında ve sunucu satışı açtığında kullanılır.
// Plan ve dakikalar sunucuda tutulur; RevenueCat bildirimi cihaz kimliğiyle gelir, sunucu doğrular.

import { t, YEREL } from "./dil";
import { eklenti, PLATFORM } from "./ortam";
import { bekle } from "./yardimci";

export type Paket = {
  identifier: string;
  packageType?: string;
  product: { identifier: string; priceString: string; price?: number; currencyCode?: string; pricePerMonthString?: string; subscriptionPeriod?: string };
};
type MusteriBilgisi = { entitlements?: { active?: Record<string, unknown> }; managementURL?: string | null; nonSubscriptionTransactions?: unknown[] };
type Teklif = { availablePackages?: Paket[] };
type Purchases = {
  configure(o: { apiKey: string; appUserID: string }): Promise<void>;
  getOfferings(): Promise<{ current?: Teklif | null; all?: Record<string, Teklif> }>;
  purchasePackage(o: { aPackage: Paket }): Promise<unknown>;
  restorePurchases(): Promise<{ customerInfo?: MusteriBilgisi }>;
  getCustomerInfo(): Promise<{ customerInfo?: MusteriBilgisi }>;
  syncPurchases(): Promise<void>;
};

const rc = () => eklenti<Purchases>("Purchases");
let hazir: Promise<boolean> | null = null;

export const magazaVar = () => PLATFORM !== "web" && !!rc();

/** Mağaza yanıt vermezse ekran "Planlar yükleniyor…" yazısında ya da kapalı düğmeyle kalmasın: bu süreden sonra hata sayılır. Pencere
 *  açan çağrılarda (satın alma, geri yükleme) kullanılmaz, orada kullanıcı beklenir. */
const MAGAZA_BEKLE_MS = 12_000;
const sureli = <T>(is: Promise<T>): Promise<T> => Promise.race([is, bekle(MAGAZA_BEKLE_MS).then(() => Promise.reject(new Error("mağaza yanıt vermedi")))]);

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

export function paketBilgi(p: Paket, planlar?: { hoca_dk?: number; usta_dk?: number }): PlanBilgi {
  const id = (p.product?.identifier || p.identifier || "").toLowerCase();
  const yillik = p.packageType === "ANNUAL" || id.includes("yillik") || p.product?.subscriptionPeriod === "P1Y";
  const usta = id.includes("usta");
  const dkAy = (usta ? planlar?.usta_dk : planlar?.hoca_dk) || (usta ? 65 : 45);
  return { ad: usta ? t("Usta") : yillik ? t("Hoca yıllık") : t("Hoca"), dkAy, yillik, sira: usta ? 2 : yillik ? 3 : 1 };
}

export async function paketler(planlar?: { hoca_dk?: number; usta_dk?: number }): Promise<Paket[]> {
  const r = rc();
  if (!r || !(await hazir)) return [];
  try {
    const o = await sureli(r.getOfferings());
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
    const o = await sureli(r.getOfferings());
    return (o.all?.[EK_TEKLIF]?.availablePackages || []).filter((p) => ekDk(p, harita) > 0).sort((a, b) => ekDk(a, harita) - ekDk(b, harita));
  } catch {
    return [];
  }
}

/** Paketin dakika başı fiyatı (ör. "₺8,33"); mağaza fiyatı sayı olarak vermezse null. */
export function dkBasiFiyat(p: Paket, dk: number): string | null {
  const { price, currencyCode } = p.product;
  if (!price || !currencyCode || dk <= 0) return null;
  try {
    return new Intl.NumberFormat(YEREL, { style: "currency", currency: currencyCode, maximumFractionDigits: 2 }).format(price / dk);
  } catch {
    return null;
  }
}

export function ekYasalMetin(): string {
  return t("Ek dakika tek seferlik alımdır, ödeme {hesap} hesabından alınır. Süresi dolmaz; önce aylık ya da ücretsiz dakikan, sonra ek dakikan harcanır.", {
    hesap: PLATFORM === "ios" ? t("Apple Kimliği") : "Google Play",
  });
}

/** bekliyor: ödeme onay bekliyor (nakit, ebeveyn ya da banka onayı). sahip: mağaza hesabı bu ürünü zaten almış, eşitlemek
 *  gerekir. belirsiz: para alınmış da olabilir, alınmamış da. hata: ödeme kesin alınmadı. */
export type AlimSonucu = "tamam" | "vazgecti" | "bekliyor" | "sahip" | "belirsiz" | "hata";

// RevenueCat hata kodları (purchases-typescript-internal 21.12.0, PURCHASES_ERROR_CODE).
const ONAY_BEKLIYOR = "20";
const ZATEN_SAHIP = ["6", "7", "13", "40"];
/** Mağaza penceresi açılmadan ya da para alınmadan biten hatalar; sayılmayan her kod "belirsiz"dir. RevenueCat'in kendi hataları
 *  (14 kimlik, 23 yapılandırma, 33 engellenen adres) ödemeden sonra makbuz gönderilirken de gelebilir, bu yüzden burada yok. */
const ODEME_ALINMADI = ["3", "4", "5", "17", "18", "19", "24", "26", "28", "32", "34", "36", "38"];

export async function satinAl(p: Paket, pencereIstendi?: () => void): Promise<AlimSonucu> {
  try {
    // Düz kopya: iPhone'da sarılı (Proxy) nesne yerel tarafa ulaşmaz, çağrı da hiç yanıtlanmaz (2.0.0'daki hata).
    const islem = rc()!.purchasePackage({ aPackage: JSON.parse(JSON.stringify(p)) as Paket });
    // Köprü, pencerenin gerçekten göründüğünü bildirmiyor. Yalnız çağrının başladığını say.
    try { pencereIstendi?.(); } catch {} // Sayaç hatası ödemenin sonucunu değiştirmesin.
    await islem;
    return "tamam";
  } catch (e) {
    const h = e as { userCancelled?: boolean; code?: string | number };
    const kod = String(h?.code ?? "");
    if (h?.userCancelled || kod === "1") return "vazgecti";
    if (kod === ONAY_BEKLIYOR) return "bekliyor";
    if (ZATEN_SAHIP.includes(kod)) return "sahip";
    return /^\d+$/.test(kod) && !ODEME_ALINMADI.includes(kod) ? "belirsiz" : "hata";
  }
}

/** Mağaza hesabındaki satın almaları RevenueCat'e yeniden bildirir; giriş penceresi açmaz, uzarsa beklenmez. */
export async function esitle(): Promise<void> {
  try {
    if (await hazir) await sureli(rc()!.syncPurchases());
  } catch {}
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
    return etkin((await sureli(rc()!.getCustomerInfo())).customerInfo);
  } catch {
    return false;
  }
}

/** Yeni abonelik satılmadan önce: bu mağaza hesabında süren abonelik var mı. App Store aynı gruptan ikincisini kendisi
 *  engeller; Google Play engellemez, bu yüzden Android'de önce hesaptaki alımlar okunur (ör. eski telefonda alınmış). */
export async function abonelikVar(): Promise<boolean> {
  if (await magazadaEtkin()) return true;
  if (PLATFORM !== "android") return false;
  await esitle();
  return magazadaEtkin();
}

/** RevenueCat bu cihaz için abonelik ya da ek dakika alımı görüyor mu (sunucuyla karşılaştırmak için). */
export async function alimGoruluyor(): Promise<{ abonelik: boolean; ek: boolean }> {
  try {
    if (!(await hazir)) return { abonelik: false, ek: false };
    const m = (await sureli(rc()!.getCustomerInfo())).customerInfo;
    return { abonelik: etkin(m), ek: !!m?.nonSubscriptionTransactions?.length };
  } catch {
    return { abonelik: false, ek: false };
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

export function yasalMetin(): string {
  const ios = PLATFORM === "ios";
  return t(
    "Ödeme, satın almayı onayladığında {hesap} hesabından alınır. Abonelik, dönem bitmeden en az 24 saat önce iptal edilmezse aynı ücretle kendiliğinden yenilenir. Yönetme ve iptal {magaza} abonelik ayarlarındadır. Kullanılmayan dakikalar sonraki aya geçmez.",
    { hesap: ios ? t("Apple Kimliği") : "Google Play", magaza: ios ? "App Store" : "Google Play" },
  );
}
