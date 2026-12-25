// Telefonun özellikleri: durum çubuğu, titreşim, geri tuşu, ekranın uyanık kalması.
// Mağaza uygulamasında Capacitor eklentileri, tarayıcıda (yerel deneme) yakın karşılıkları.

import { eklenti, PLATFORM } from "./ortam";

type DurumCubugu = { setStyle(o: { style: "DARK" | "LIGHT" }): Promise<void>; setBackgroundColor(o: { color: string }): Promise<void> };
/** Uygulamanın Android eklentisi (CubukZeminiPlugin.java); iPhone'da ve tarayıcıda yoktur. */
type CubukZemini = { boya(o: { zemin: string }): Promise<void> };
/** Uygulamanın eklentisi (EkranPlugin.java, YasSinyali.swift): ekranı açık tutar; tarayıcıda yoktur. */
type Ekran = { acikTut(o: { acik: boolean }): Promise<unknown>; ayarlar(): Promise<unknown> };
type Uygulama = { addListener(ad: string, f: (...a: unknown[]) => void): Promise<unknown> | unknown };
type Dokunsal = { impact(o: { style: "LIGHT" | "MEDIUM" | "HEAVY" }): Promise<void>; notification(o: { type: "SUCCESS" | "WARNING" | "ERROR" }): Promise<void> };

const sessiz = (p: unknown) => Promise.resolve(p).catch(() => {});

let sonCubuk = "";
/** Üst çubuk rengi; koyu zeminde açık yazı. Android'de alt çubuk da. */
export function durumCubugu(koyu: boolean, zemin: string) {
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", zemin);
  const sb = eklenti<DurumCubugu>("StatusBar");
  const anahtar = zemin + (koyu ? "k" : "a");
  if (!sb || sonCubuk === anahtar) return;
  sonCubuk = anahtar;
  sessiz(sb.setStyle({ style: koyu ? "DARK" : "LIGHT" }));
  sessiz(sb.setBackgroundColor({ color: zemin }));
  // Android 15'ten beri üstteki arka plan çağrısı etkisiz; açılış ekranı kapanırken de sistem simge rengini değiştiriyor.
  sessiz(eklenti<CubukZemini>("CubukZemini")?.boya({ zemin }));
}

/** Kısa dokunsal geri bildirim. */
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

/** Android geri tuşu. Dinleyici yoksa tuş uygulamayı kapatır. */
export function geriTusu(f: () => void) {
  const a = eklenti<Uygulama>("App");
  if (a?.addListener) sessiz(a.addListener("backButton", f));
}

/** Uygulama arka plana geçti / döndü. */
export function durumDegisti(f: (aktif: boolean) => void) {
  const a = eklenti<Uygulama>("App");
  if (a?.addListener) sessiz(a.addListener("appStateChange", (e: unknown) => f(!!(e as { isActive?: boolean })?.isActive)));
  else document.addEventListener("visibilitychange", () => f(!document.hidden));
}

/** İzin iki kez reddedilince Android bir daha sormaz; izin yalnız uygulamanın ayarlar sayfasından verilir. */
export const ayarlarAcilir = PLATFORM === "android";
export function ayarlariAc() {
  sessiz(eklenti<Ekran>("Ekran")?.ayarlar());
}

export function disAc(adres: string) {
  window.open(adres, "_blank", "noopener");
}

type Kilit = { released?: boolean; release(): Promise<void> };

/** Ekranı açık tutmak isteyenler; sonuncusu bırakınca telefonun kendi süresi işler. */
const uyaniklar = new Set<Uyanik>();

/** Eller çalgıdayken ekran kararmasın. Telefonda uygulamanın eklentisiyle: WebKit sayfanın isteğini ilk kez ancak bir
 *  dokunuştan hemen sonra kabul ediyor, ilk derste araya izin pencereleri giriyor. */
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

/** Ders ve araçlar sayfası eller çalgıdayken de okunur: sayfa açıkken ekran kararmaz, yarım saat dokunulmazsa telefonun
 *  kendi süresi işler (canlı ders, çalış ve metronom sürerken kendi istekleri vardır). Sayfa kapanırken çağrılacak işlevi
 *  döndürür. */
export function calisirkenAcik(): () => void {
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
