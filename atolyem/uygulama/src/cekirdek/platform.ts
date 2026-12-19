// Telefonun özellikleri: durum çubuğu, titreşim, geri tuşu, ekranın uyanık kalması, dış bağlantı.
// Mağaza uygulamasında Capacitor eklentileri, tarayıcıda (yerel deneme) yakın karşılıkları.

import { eklenti } from "./ortam";

type DurumCubugu = { setStyle(o: { style: "DARK" | "LIGHT" }): Promise<void>; setBackgroundColor(o: { color: string }): Promise<void> };
type Uygulama = { addListener(ad: string, f: () => void): Promise<unknown> | unknown; minimizeApp(): Promise<void> };
type Dokunsal = { impact(o: { style: "LIGHT" | "MEDIUM" | "HEAVY" }): Promise<void>; notification(o: { type: "SUCCESS" | "WARNING" | "ERROR" }): Promise<void> };

const sessiz = (p: unknown) => Promise.resolve(p).catch(() => {});

let sonKoyu: boolean | null = null;
/** Canlı derste üst çubuk kamerayla aynı (siyah), diğer ekranlarda kâğıt rengi. */
export function durumCubugu(koyu: boolean, zemin = "#F6F6F3") {
  const renk = koyu ? "#000000" : zemin;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", renk);
  const sb = eklenti<DurumCubugu>("StatusBar");
  if (!sb || sonKoyu === koyu) return;
  sonKoyu = koyu;
  sessiz(sb.setStyle({ style: koyu ? "DARK" : "LIGHT" }));
  sessiz(sb.setBackgroundColor({ color: renk }));
}

/** Kısa dokunsal geri bildirim: adım tamamlanınca, fotoğraf çekilince. */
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

/** Derste ekran kararmasın. */
export class Uyanik {
  private kilit: { release(): Promise<void> } | null = null;
  async iste() {
    try {
      const wl = (navigator as Navigator & { wakeLock?: { request(t: "screen"): Promise<{ release(): Promise<void> }> } }).wakeLock;
      if (wl) this.kilit = await wl.request("screen");
    } catch {}
  }
  birak() {
    if (this.kilit) sessiz(this.kilit.release());
    this.kilit = null;
  }
}
