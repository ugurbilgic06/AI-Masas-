// Telefonun özellikleri: durum çubuğu, titreşim, geri tuşu, ekranın uyanık kalması, dış bağlantı,
// görsel ve metin paylaşımı. Mağaza uygulamasında Capacitor eklentileri, tarayıcıda (yerel deneme) yakın karşılıkları.

import { eklenti, PLATFORM } from "./ortam";
import { duz } from "./yardimci";
import { t } from "../dil/dil";

type DurumCubugu = { setStyle(o: { style: "DARK" | "LIGHT" }): Promise<void>; setBackgroundColor(o: { color: string }): Promise<void> };
/** Uygulamanın Android eklentisi (CubukZeminiPlugin.java); iPhone'da ve tarayıcıda yoktur. */
type CubukZemini = { boya(o: { ust: string; alt: string }): Promise<void> };
/** Uygulamanın eklentisi (EkranPlugin.java, EkranPlugin CapacitorView.swift'te): ekranı açık tutar; tarayıcıda yoktur. */
type Ekran = { acikTut(o: { acik: boolean }): Promise<unknown> };
type Uygulama = { addListener(ad: string, f: () => void): Promise<unknown> | unknown; minimizeApp(): Promise<void> };
type Dokunsal = { impact(o: { style: "LIGHT" | "MEDIUM" | "HEAVY" }): Promise<void>; notification(o: { type: "SUCCESS" | "WARNING" | "ERROR" }): Promise<void> };

type Dosyalar = {
  writeFile(o: { path: string; data: string; directory: "CACHE" }): Promise<{ uri: string }>;
  deleteFile?(o: { path: string; directory: "CACHE" }): Promise<void>;
};
type Paylasim = { share(o: { text?: string; files?: string[]; dialogTitle?: string }): Promise<unknown> };
type Izin = { display: "granted" | "denied" | "prompt" | "prompt-with-rationale" };
type Bildirimler = {
  checkPermissions(): Promise<Izin>;
  requestPermissions(): Promise<Izin>;
  schedule(o: {
    notifications: { id: number; title: string; body: string; schedule: { at: Date; allowWhileIdle?: boolean }; isExactNotification?: boolean; extra?: Record<string, string> }[];
  }): Promise<unknown>;
  cancel(o: { notifications: { id: number }[] }): Promise<void>;
  addListener?(olay: "localNotificationActionPerformed", f: (e: { notification?: { extra?: Record<string, string> } }) => void): Promise<unknown>;
};

const sessiz = (p: unknown) => Promise.resolve(p).catch(() => {});

let sonCubuk = "";
/**
 * Üst çubuk: canlı okumada kamerayla aynı (siyah), diğer ekranlarda sayfa zemini; koyu zeminde açık yazı.
 * alt: gezinme çubuğunun arkası (Android), ekranın altındaki zemin.
 */
export function durumCubugu(koyu: boolean, zemin = "#101421", alt = zemin) {
  const renk = zemin;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", renk);
  const sb = eklenti<DurumCubugu>("StatusBar");
  const anahtar = renk + alt + (koyu ? "k" : "a");
  if (!sb || sonCubuk === anahtar) return;
  sonCubuk = anahtar;
  sessiz(sb.setStyle({ style: koyu ? "DARK" : "LIGHT" }));
  sessiz(sb.setBackgroundColor({ color: renk }));
  // Android 15'ten beri yukarıdaki arka plan çağrısı etkisiz; çubukların arkasını uygulamanın kendi eklentisi boyar.
  sessiz(eklenti<CubukZemini>("CubukZemini")?.boya({ ust: renk, alt }));
}

/** Kısa dokunsal geri bildirim: kart ya da sembol kaydedilince, fotoğraf çekilince. */
export function titres(tur: "hafif" | "orta" | "basari" = "hafif") {
  const h = eklenti<Dokunsal>("Haptics");
  if (h) {
    if (tur === "basari") sessiz(h.notification({ type: "SUCCESS" }));
    else sessiz(h.impact({ style: tur === "hafif" ? "LIGHT" : "MEDIUM" }));
    return;
  }
  try {
    navigator.vibrate?.(tur === "hafif" ? 12 : tur === "orta" ? 30 : [20, 60, 30]);
  } catch {}
}

/** Android geri tuşu. Dinleyici yoksa tuş uygulamayı kapatıp okumayı keser. */
export function geriTusu(f: () => void) {
  const a = eklenti<Uygulama>("App");
  if (a?.addListener) sessiz(a.addListener("backButton", f));
}

export function kucult() {
  const a = eklenti<Uygulama>("App");
  if (a?.minimizeApp) sessiz(a.minimizeApp());
}

export function disAc(adres: string) {
  window.open(adres, "_blank", "noopener");
}

type Kilit = { released?: boolean; release(): Promise<void> };

/** Canlı okumada ekran kararmasın, öteki ekranlarda telefonun kendi süresi işlesin. Telefonda uygulamanın eklentisiyle: WebKit
 *  sayfanın isteğini (wakeLock) ilk kez ancak dokunuştan sonraki birkaç saniyede kabul eder, araya izin pencereleri girer. */
export class Uyanik {
  private kilit: Kilit | null = null;
  private acik = false;
  async iste() {
    this.acik = true;
    const ekran = eklenti<Ekran>("Ekran");
    if (ekran) return void sessiz(ekran.acikTut({ acik: true }));
    try {
      const wl = (navigator as Navigator & { wakeLock?: { request(t: "screen"): Promise<Kilit> } }).wakeLock;
      // Uygulamadan çıkınca sistem kilidi kendisi bırakır (released): dönünce yeniden istenir.
      if (wl && (!this.kilit || this.kilit.released)) this.kilit = await wl.request("screen");
      if (!this.acik) this.birak(); // beklerken okuma bitti
    } catch {}
  }
  birak() {
    this.acik = false;
    sessiz(eklenti<Ekran>("Ekran")?.acikTut({ acik: false }));
    if (this.kilit) sessiz(this.kilit.release());
    this.kilit = null;
  }
}

export type PaylasimSonucu = "paylasildi" | "vazgecildi" | "indirildi" | "olmadi";

function base64(b: Blob): Promise<string> {
  return new Promise((ok, hata) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result).split(",")[1] ?? "");
    r.onerror = () => hata(r.error);
    r.readAsDataURL(b);
  });
}

/**
 * Görseli ya da dosyayı (defter yedeği, metinsiz giden takvim dosyası) telefonun paylaşım menüsüyle paylaşır (Instagram, WhatsApp, Fotoğraflar'a, Dosyalar'a kaydet).
 * Dosya uygulamanın geçici klasörüne yazılır; tarayıcıda Web Share, o da yoksa indirme.
 */
export async function gorselPaylas(gorsel: Blob, ad: string, metin: string): Promise<PaylasimSonucu> {
  const fs = eklenti<Dosyalar>("Filesystem");
  const sh = eklenti<Paylasim>("Share");
  if (fs && sh) {
    try {
      const { uri } = await fs.writeFile({ path: ad, data: await base64(gorsel), directory: "CACHE" });
      await sh.share({ ...(metin ? { text: duz(metin) } : {}), files: [uri], dialogTitle: t("Share") });
      return "paylasildi";
    } catch (e) {
      return /cancel/i.test(String((e as Error)?.message ?? e)) ? "vazgecildi" : "olmadi";
    }
  }
  const dosya = new File([gorsel], ad, { type: gorsel.type });
  if (navigator.share && navigator.canShare?.({ files: [dosya] })) {
    try {
      await navigator.share({ files: [dosya], ...(metin ? { text: duz(metin) } : {}) });
      return "paylasildi";
    } catch (e) {
      return (e as Error)?.name === "AbortError" ? "vazgecildi" : "olmadi";
    }
  }
  const adres = URL.createObjectURL(gorsel);
  const a = document.createElement("a");
  a.href = adres;
  a.download = ad;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(adres), 10_000);
  return "indirildi";
}

/** Paylaşmak için geçici klasöre yazılmış dosyayı siler. */
export async function geciciDosyaSil(ad: string) {
  await sessiz(eklenti<Dosyalar>("Filesystem")?.deleteFile?.({ path: ad, directory: "CACHE" }));
}

type Hedefli = { paylas(o: { paket: string; metin?: string; dosya?: string; tur?: string }): Promise<unknown> };

/**
 * Android: görseli ve metni paylaşım menüsü açmadan doğrudan bir uygulamaya gönderir (MainActivity'deki HedefliPaylasim).
 * Paketlerden ilk yüklü olan açılır; hiçbiri yoksa ya da iPhone ve tarayıcıda "yok" döner.
 */
export async function uygulamayaPaylas(paketler: string[], metin: string, gorsel: Blob | null, ad: string): Promise<"paylasildi" | "yok" | "olmadi"> {
  const he = PLATFORM === "android" ? eklenti<Hedefli>("HedefliPaylasim") : undefined;
  const fs = eklenti<Dosyalar>("Filesystem");
  if (!he || (gorsel && !fs)) return "yok";
  let dosya: string | undefined;
  try {
    if (gorsel && fs) dosya = (await fs.writeFile({ path: ad, data: await base64(gorsel), directory: "CACHE" })).uri;
  } catch {
    return "olmadi";
  }
  for (const paket of paketler) {
    try {
      await he.paylas({ paket, metin: duz(metin), ...(dosya ? { dosya, tur: gorsel?.type || "image/jpeg" } : {}) });
      return "paylasildi";
    } catch (e) {
      if (!/yok/i.test(String((e as { message?: string })?.message ?? e))) return "olmadi";
    }
  }
  return "yok";
}

/** Metni paylaşım menüsüyle paylaşır (davet kodu). Menü yoksa panoya kopyalar. */
export async function metinPaylas(metin: string): Promise<PaylasimSonucu | "kopyalandi"> {
  const sh = eklenti<Paylasim>("Share");
  if (sh) {
    try {
      await sh.share({ text: duz(metin), dialogTitle: t("Share") });
      return "paylasildi";
    } catch (e) {
      return /cancel/i.test(String((e as Error)?.message ?? e)) ? "vazgecildi" : "olmadi";
    }
  }
  if (navigator.share) {
    try {
      await navigator.share({ text: duz(metin) });
      return "paylasildi";
    } catch (e) {
      if ((e as Error)?.name === "AbortError") return "vazgecildi";
    }
  }
  return (await panoyaKopyala(metin)) ? "kopyalandi" : "olmadi";
}

export async function panoyaKopyala(metin: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(duz(metin));
    return true;
  } catch {
    return false;
  }
}

// ---------- yerel bildirim (tek hatırlatma) ----------
// Bildirim telefonda kurulur, sunucuya bir şey gitmez. Tek bekleyen hatırlatma olur; yenisi eskisinin yerine geçer.
const HATIRLATMA = 4101;

export const bildirimVar = () => !!eklenti<Bildirimler>("LocalNotifications");

/** Bildirim izni: verilmişse true; sorulmadıysa sorar. Reddedildiyse telefon bir daha sormaz. */
export async function bildirimIzni(): Promise<boolean> {
  const b = eklenti<Bildirimler>("LocalNotifications");
  if (!b) return false;
  try {
    const d = await b.checkPermissions();
    if (d.display === "granted") return true;
    if (d.display === "denied") return false;
    return (await b.requestPermissions()).display === "granted";
  } catch {
    return false;
  }
}

export async function hatirlatmaKur(zaman: Date, baslik: string, metin: string): Promise<boolean> {
  const b = eklenti<Bildirimler>("LocalNotifications");
  if (!b) return false;
  try {
    await b.cancel({ notifications: [{ id: HATIRLATMA }] }).catch(() => {});
    // Kesin saat gerekmez: "Alarmlar ve hatırlatıcılar" izni istenmez, telefon uygun anda gösterir.
    await b.schedule({ notifications: [{ id: HATIRLATMA, title: duz(baslik), body: duz(metin), schedule: { at: zaman, allowWhileIdle: true }, isExactNotification: false }] });
    return true;
  } catch {
    return false;
  }
}

export async function hatirlatmaIptal() {
  await sessiz(eklenti<Bildirimler>("LocalNotifications")?.cancel({ notifications: [{ id: HATIRLATMA }] }));
}

// ---------- zamanlayıcı bildirimi ----------
// Süre dolunca telefon haber verir (uygulama arka plandaysa ya da okuma bittiyse de). İzin okumada sorulmaz:
// hatırlatma için izin verildiyse kullanılır, yoksa sessizce atlanır. Kesin saat izni istenmez.
const ZAMAN_ID = 5200;

export async function zamanBildirimiKur(no: number, zaman: Date, baslik: string, metin: string): Promise<void> {
  const b = eklenti<Bildirimler>("LocalNotifications");
  if (!b) return;
  try {
    if ((await b.checkPermissions()).display !== "granted") return;
    await b.schedule({ notifications: [{ id: ZAMAN_ID + (no % 100), title: duz(baslik), body: duz(metin), schedule: { at: zaman, allowWhileIdle: true }, isExactNotification: false }] });
  } catch {}
}

export async function zamanBildirimiIptal(no: number) {
  await sessiz(eklenti<Bildirimler>("LocalNotifications")?.cancel({ notifications: [{ id: ZAMAN_ID + (no % 100) }] }));
}

// ---------- günlük bildirim ("günün göğü") ----------
// Önümüzdeki günler için ayrı ayrı kurulur (bildirim telefonda hesaplanamaz): her günün Ay burcu ve evresi yazar.
const PLAN_ID = 6100;
const PLAN_GUN = 7;

export type PlanBildirimi = { zaman: Date; baslik: string; metin: string; ek: Record<string, string> };

// Gök bildirimlerinin kendi numaraları vardır (6200-6211): sabah hatırlatmasını kurmak ya da iptal etmek onlara dokunmaz.
// iPhone uygulama başına 64 bekleyen bildirim tutar; en çok on iki gün kurulur.
const GOK_ID = 6200;
export const GOK_ADET = 12;

const numaralarIptal = (ilk: number, adet: number) => ({ notifications: Array.from({ length: adet }, (_, i) => ({ id: ilk + i })) });

/** Numaraları ilk'ten başlayan kümeyi baştan kurar: eskiler iptal edilir, saati geçmemiş ilk `adet` bildirim yazılır. */
async function kumeKur(ilk: number, adet: number, liste: PlanBildirimi[]): Promise<boolean> {
  const b = eklenti<Bildirimler>("LocalNotifications");
  if (!b) return false;
  try {
    if ((await b.checkPermissions()).display !== "granted") return false;
    await b.cancel(numaralarIptal(ilk, adet)).catch(() => {});
    const simdi = Date.now();
    const kurulacak = liste.filter((x) => x.zaman.getTime() > simdi + 60_000).slice(0, adet);
    if (kurulacak.length)
      await b.schedule({
        notifications: kurulacak.map((x, i) => ({ id: ilk + i, title: duz(x.baslik), body: duz(x.metin), extra: x.ek, schedule: { at: x.zaman, allowWhileIdle: true }, isExactNotification: false })),
      });
    return true;
  } catch {
    return false;
  }
}

export const planBildirimleriKur = (liste: PlanBildirimi[]) => kumeKur(PLAN_ID, PLAN_GUN, liste);
export const gokBildirimleriKur = (liste: PlanBildirimi[]) => kumeKur(GOK_ID, GOK_ADET, liste);

export async function planBildirimleriIptal() {
  await sessiz(eklenti<Bildirimler>("LocalNotifications")?.cancel(numaralarIptal(PLAN_ID, PLAN_GUN)));
}
export async function gokBildirimleriIptal() {
  await sessiz(eklenti<Bildirimler>("LocalNotifications")?.cancel(numaralarIptal(GOK_ID, GOK_ADET)));
}

// ---------- "okumana geri bak" hatırlatmaları ----------
// Her defter kaydının kendi numarası vardır (geriBak.ts, 7000'den başlar); yukarıdaki iptaller bunlara dokunmaz.

/** Bildirim izni sorulmadan bakılır: verilmiş, verilmemiş ya da bu cihazda bildirim yok. */
export async function bildirimDurumu(): Promise<"acik" | "kapali" | "yok"> {
  const b = eklenti<Bildirimler>("LocalNotifications");
  if (!b) return "yok";
  try {
    return (await b.checkPermissions()).display === "granted" ? "acik" : "kapali";
  } catch {
    return "kapali";
  }
}

export type GeriBakBildirimi = { no: number; zaman: Date; kayitId: string };

/** Aynı numaralı bildirimin yerine geçer. Kilit ekranında okumadan hiçbir şey görünmesin diye metin hepsinde aynıdır. */
export async function geriBakBildirimleriKur(liste: GeriBakBildirimi[], baslik: string, metin: string): Promise<void> {
  if (!liste.length) return;
  await sessiz(
    eklenti<Bildirimler>("LocalNotifications")?.schedule({
      notifications: liste.map((x) => ({
        id: x.no,
        title: duz(baslik),
        body: duz(metin),
        extra: { ekran: "kayit", kayit: x.kayitId },
        schedule: { at: x.zaman, allowWhileIdle: true },
        isExactNotification: false,
      })),
    }),
  );
}

export async function geriBakBildirimleriIptal(nolar: number[]): Promise<void> {
  if (nolar.length) await sessiz(eklenti<Bildirimler>("LocalNotifications")?.cancel({ notifications: nolar.map((id) => ({ id })) }));
}

/** Bildirime dokununca ne açılacağı (ek bilgiyle: ekran). */
export function bildirimDokunusu(f: (ek: Record<string, string>) => void) {
  void sessiz(eklenti<Bildirimler>("LocalNotifications")?.addListener?.("localNotificationActionPerformed", (e) => f(e.notification?.extra ?? {})));
}
