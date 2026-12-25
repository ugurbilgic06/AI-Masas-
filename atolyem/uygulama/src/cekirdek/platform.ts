// Telefonun özellikleri: durum çubuğu, titreşim, geri tuşu, ekranın uyanık kalması, dış bağlantı,
// görsel ve metin paylaşımı. Mağaza uygulamasında Capacitor eklentileri, tarayıcıda (yerel deneme) yakın karşılıkları.

import { t } from "./dil";
import { eklenti } from "./ortam";

type DurumCubugu = { setStyle(o: { style: "DARK" | "LIGHT" }): Promise<void>; setBackgroundColor(o: { color: string }): Promise<void> };
/** Uygulamanın Android eklentisi (CubukZeminiPlugin.java); iPhone'da ve tarayıcıda yoktur. */
type CubukZemini = { boya(o: { ust: string; alt: string }): Promise<void> };
/** Uygulamanın eklentisi (EkranPlugin.java, YasSinyali.swift): ekranı açık tutar; tarayıcıda yoktur. */
type Ekran = { acikTut(o: { acik: boolean }): Promise<unknown> };
type Uygulama = { addListener(ad: string, f: () => void): Promise<unknown> | unknown; minimizeApp(): Promise<void> };
type Dokunsal = { impact(o: { style: "LIGHT" | "MEDIUM" | "HEAVY" }): Promise<void>; notification(o: { type: "SUCCESS" | "WARNING" | "ERROR" }): Promise<void> };

type Dosyalar = { writeFile(o: { path: string; data: string; directory: "CACHE" }): Promise<{ uri: string }> };
type Paylasim = { share(o: { text?: string; files?: string[]; dialogTitle?: string }): Promise<unknown> };
type Izin = { display: "granted" | "denied" | "prompt" | "prompt-with-rationale" };
type Bildirimler = {
  checkPermissions(): Promise<Izin>;
  requestPermissions(): Promise<Izin>;
  schedule(o: {
    notifications: { id: number; title: string; body: string; schedule: { at: Date; allowWhileIdle?: boolean }; isExactNotification?: boolean }[];
  }): Promise<unknown>;
  cancel(o: { notifications: { id: number }[] }): Promise<void>;
};

const sessiz = (p: unknown) => Promise.resolve(p).catch(() => {});

/** Sistem teması değiştiğinde WebView ve yerel çubuklar aynı zemini kullanır.
 * Capacitor DARK, koyu zeminde açık renk simge anlamına gelir. */
export function durumCubugu() {
  const aydinlik = window.matchMedia("(prefers-color-scheme: light)");
  function guncelle() {
    const renk = getComputedStyle(document.documentElement).getPropertyValue("--kagit").trim();
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", renk);
    const sb = eklenti<DurumCubugu>("StatusBar");
    sessiz(sb?.setStyle({ style: aydinlik.matches ? "LIGHT" : "DARK" }));
    sessiz(sb?.setBackgroundColor({ color: renk }));
    // Android 15 ve sonrasında setBackgroundColor etkisiz.
    sessiz(eklenti<CubukZemini>("CubukZemini")?.boya({ ust: renk, alt: renk }));
  }
  guncelle();
  aydinlik.addEventListener("change", guncelle);
  return () => aydinlik.removeEventListener("change", guncelle);
}

/** Hocanın onayladığı yeni ders adımı için dokunsal geri bildirim. */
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

/** Android geri tuşu. Dinleyici yoksa tuş uygulamayı kapatıp dersi keser. */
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

/** Ekranı açık tutmak isteyenler; sonuncusu bırakınca telefonun kendi süresi işler. */
const uyaniklar = new Set<Uyanik>();

/** Eller iş başındayken ekran kararmasın. Telefonda uygulamanın eklentisiyle: WebKit sayfanın isteğini ilk kez ancak bir
 *  dokunuştan sonraki birkaç saniyede kabul ediyor, ilk derste araya izin pencereleri giriyor. */
export class Uyanik {
  private kilit: Kilit | null = null;
  async iste() {
    uyaniklar.add(this);
    const ekran = eklenti<Ekran>("Ekran");
    if (ekran) return void sessiz(ekran.acikTut({ acik: true }));
    try {
      const wl = (navigator as Navigator & { wakeLock?: { request(t: "screen"): Promise<Kilit> } }).wakeLock;
      // Uygulama arka plana geçince sistem kilidi kendisi bırakır (released): dönünce yeniden istenir.
      if (wl && (!this.kilit || this.kilit.released)) this.kilit = await wl.request("screen");
      if (!uyaniklar.has(this)) this.birak(); // beklerken vazgeçildi
    } catch {}
  }
  birak() {
    uyaniklar.delete(this);
    sessiz(eklenti<Ekran>("Ekran")?.acikTut({ acik: uyaniklar.size > 0 }));
    if (this.kilit) sessiz(this.kilit.release());
    this.kilit = null;
  }
}

/** Projenin adımları eller iş başındayken de okunur: sayfa açıkken ekran kararmaz, yarım saat dokunulmazsa telefonun kendi
 *  süresi işler. Sayfa kapanırken çağrılacak işlevi döndürür. */
export function okurkenAcik(): () => void {
  const u = new Uyanik();
  let z = 0;
  const dokundu = () => {
    clearTimeout(z);
    z = window.setTimeout(() => u.birak(), 30 * 60_000);
    void u.iste();
  };
  dokundu();
  addEventListener("pointerdown", dokundu);
  return () => {
    removeEventListener("pointerdown", dokundu);
    clearTimeout(z);
    u.birak();
  };
}

/** Uzun süren iş (fotoğraf okuma, bir iki dakika sürebilir) boyunca ekran açık kalır: ekran kapanırsa uygulama arkada kalır,
 *  Android 15'ten beri sistem de ağını keser, yanıt gelmez. */
export async function uyanikken<T>(is: Promise<T>): Promise<T> {
  const u = new Uyanik();
  void u.iste();
  try {
    return await is;
  } finally {
    u.birak();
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
 * Görseli telefonun paylaşım menüsüyle paylaşır (Instagram, WhatsApp, TikTok, Fotoğraflar'a kaydet).
 * Dosya uygulamanın geçici klasörüne yazılır; tarayıcıda Web Share, o da yoksa indirme.
 */
export async function gorselPaylas(gorsel: Blob, ad: string, metin: string): Promise<PaylasimSonucu> {
  const fs = eklenti<Dosyalar>("Filesystem");
  const sh = eklenti<Paylasim>("Share");
  if (fs && sh) {
    try {
      const { uri } = await fs.writeFile({ path: ad, data: await base64(gorsel), directory: "CACHE" });
      await sh.share({ text: metin, files: [uri], dialogTitle: t("Paylaş") });
      return "paylasildi";
    } catch (e) {
      return /cancel/i.test(String((e as Error)?.message ?? e)) ? "vazgecildi" : "olmadi";
    }
  }
  const dosya = new File([gorsel], ad, { type: gorsel.type });
  if (navigator.share && navigator.canShare?.({ files: [dosya] })) {
    try {
      await navigator.share({ files: [dosya], text: metin });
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

/** Metni paylaşım menüsüyle paylaşır (davet kodu). Menü yoksa panoya kopyalar. */
export async function metinPaylas(metin: string): Promise<PaylasimSonucu | "kopyalandi"> {
  const sh = eklenti<Paylasim>("Share");
  if (sh) {
    try {
      await sh.share({ text: metin, dialogTitle: t("Paylaş") });
      return "paylasildi";
    } catch (e) {
      return /cancel/i.test(String((e as Error)?.message ?? e)) ? "vazgecildi" : "olmadi";
    }
  }
  if (navigator.share) {
    try {
      await navigator.share({ text: metin });
      return "paylasildi";
    } catch (e) {
      if ((e as Error)?.name === "AbortError") return "vazgecildi";
    }
  }
  return (await panoyaKopyala(metin)) ? "kopyalandi" : "olmadi";
}

export async function panoyaKopyala(metin: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(metin);
    return true;
  } catch {
    return false;
  }
}

// ---------- yerel bildirim (yarım kalan proje hatırlatması) ----------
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
    await b.schedule({ notifications: [{ id: HATIRLATMA, title: baslik, body: metin, schedule: { at: zaman, allowWhileIdle: true }, isExactNotification: false }] });
    return true;
  } catch {
    return false;
  }
}

export async function hatirlatmaIptal() {
  await sessiz(eklenti<Bildirimler>("LocalNotifications")?.cancel({ notifications: [{ id: HATIRLATMA }] }));
}
