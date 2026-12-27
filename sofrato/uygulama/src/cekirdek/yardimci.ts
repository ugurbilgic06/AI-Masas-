// Küçük, saf yardımcılar (testlerde de kullanılır).

import { tarihBicimi } from "../dil/bicim";
import { t, turkceMi, yerel } from "../dil/dil";

export const bekle = (ms: number) => new Promise<void>((c) => setTimeout(c, ms));

export function rastgeleId(): string {
  if (typeof globalThis.crypto?.randomUUID === "function") return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  return [...b]
    .map((x) => x.toString(16).padStart(2, "0"))
    .join("")
    .replace(/(.{8})(.{4})(.{4})(.{4})(.{12})/, "$1-$2-$3-$4-$5");
}

export function b64(buf: ArrayBuffer): string {
  const u = new Uint8Array(buf);
  let s = "";
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000));
  return btoa(s);
}

export function b64Bayt(s: string): Uint8Array {
  const b = atob(s);
  const u = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
  return u;
}

/** 125 sn → "2:05" */
export function saat(sn: number): string {
  const t = Math.max(0, Math.round(sn));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
}

/** 125 sn → "2 dk" (aşağı yuvarlar, en az 0) */
export const dk = (sn: number) => t("{0} dk", Math.max(0, Math.floor(sn / 60)));

/** "21 Aralık", "December 21", "21 декабря": seçili dilin gün ve ay adı. */
export function tarihYaz(ms: number): string {
  return tarihBicimi({ day: "numeric", month: "long" })(ms);
}

/** Son derse göre kısa zaman etiketi: "bugün 18.40", "dün 18.40", "3 gün önce", "12 Aralık". */
export function sonDers(ms: number, simdi = Date.now()): string {
  const d = new Date(ms);
  const sa = saatDakika(d);
  const gun = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const fark = Math.round((gun(new Date(simdi)) - gun(d)) / 86400000);
  if (fark <= 0) return t("bugün {0}", sa);
  if (fark === 1) return t("dün {0}", sa);
  if (fark < 7) return t("{0} gün önce", fark);
  return tarihYaz(ms);
}

/** "#D04B57" → [208, 75, 87] */
function rgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const t = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const n = parseInt(t.slice(0, 6), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const hexle = (r: number, g: number, b: number) =>
  "#" + [r, g, b].map((x) => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, "0")).join("").toUpperCase();

function parlaklik([r, g, b]: [number, number, number]): number {
  const k = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * k(r) + 0.7152 * k(g) + 0.0722 * k(b);
}

export function karsitlik(a: string, b: string): number {
  const [x, y] = [parlaklik(rgb(a)), parlaklik(rgb(b))].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

/** Varsayılan vurgu (marka tuğlası). */
export const VARSAYILAN_VURGU = "#A33320";

/** Gece modunda sayfa zemini (temel.css --kagit ile aynı). */
export const GECE_ZEMIN = "#211815";
/** Gece modunda kart zemini (temel.css koyu --beyaz ile aynı). */
const GECE_KART = "#30211D";
/** Gündüz sayfa zemini ve canlı derste üst çubuk (kamera) rengi. */
export const GUNDUZ_ZEMIN = "#FFF9EF";
/** Dolgu üstündeki açık yazı (temel.css --ters). */
const GUNDUZ_KART = "#FFF7E9";
export const KOYU_BASLIK = "#211411";
export const MENU_ZEMIN = "#301A14";
export const KAMERA_CUBUK = "#000000";

/** Vurgu yazısının ve dolgu üstündeki yazının ulaşması gereken en düşük karşıtlık (WCAG AA 4,5:1 + pay). */
const HEDEF = 4.6;

/**
 * Tarifin rengini arayüze uygun hâle getirir. İki görünümde de:
 * - vurgu: dolgu (ana düğme, işaretli kutu, ilerleme). Üstündeki açık yazı en az 4,6:1 okunsun diye
 *   gerekirse koyulaştırılır; sarı ve bej tarifler karamel tonuna iner.
 * - zemin: vurgunun çok hafif tonu (etiket, seçili satır).
 * - yazi: vurgu renginde yazı; sayfa, kart ve vurgu zemini üzerinde en az 4,6:1.
 */
export function vurguRenkleri(hex: string, koyu = false): { vurgu: string; yazi: string; zemin: string } {
  const temel = /^#?[0-9a-f]{3}([0-9a-f]{3})?$/i.test(hex) ? (hex.startsWith("#") ? hex : "#" + hex) : VARSAYILAN_VURGU;
  const [r, g, b] = rgb(temel);
  const yeter = (renk: string, zeminler: string[]) => Math.min(...zeminler.map((z) => karsitlik(renk, z))) >= HEDEF;
  const koyulas = (zeminler: string[]) => {
    let x = temel;
    for (let k = 0.96; k > 0.3 && !yeter(x, zeminler); k -= 0.04) x = hexle(r * k, g * k, b * k);
    return x;
  };
  const vurgu = koyulas([GUNDUZ_KART]);
  if (koyu) {
    const [zr, zg, zb] = rgb(GECE_ZEMIN);
    const zemin = hexle(zr + (r - zr) * 0.2, zg + (g - zg) * 0.2, zb + (b - zb) * 0.2);
    // Gece: yazı koyu sayfa, kart ve vurgu zemini üzerinde okunsun diye açılmış ton.
    const zeminler = [GECE_ZEMIN, GECE_KART, zemin];
    let yazi = temel;
    for (let k = 0.04; k < 0.97 && !yeter(yazi, zeminler); k += 0.04) yazi = hexle(r + (255 - r) * k, g + (255 - g) * k, b + (255 - b) * k);
    return { vurgu, yazi, zemin };
  }
  const zemin = hexle(r + (255 - r) * 0.86, g + (255 - g) * 0.86, b + (255 - b) * 0.86);
  return { vurgu, yazi: koyulas(["#FFFFFF", GUNDUZ_ZEMIN, GUNDUZ_KART, zemin]), zemin };
}

/** Klavyenin "bitti" ya da "ara" tuşuna mı basıldı? Android klavyesi yazıyı düzeltme kipinde (altı çizili) tutarken de bu
 *  tuşu gönderir; `isComposing` o anda doğrudur, tuş yine de sayılmalı. Japonca, Korece ve Çince yazımı onaylayan Enter
 *  ise 229 koduyla gelir (iPhone'da `isComposing` yanlışken bile) ve sayılmaz. */
export const eylemTusuMu = (e: KeyboardEvent): boolean => e.key === "Enter" && e.keyCode !== 229;

/** Davet kodu: büyük harf, yalnız harf ve rakam (sunucudakiyle aynı kural). Türkçe klavyedeki i/ı da I olur. */
export function davetKoduTemizle(ham: string): string {
  return String(ham || "")
    .toLocaleUpperCase("tr")
    .replace(/İ/g, "I")
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 6);
}

/** Hatırlatma saati: yaklaşık bir gün sonra, gece rahatsız etmeden (10.00-20.59 arası). */
export function hatirlatmaZamani(simdi: Date): Date {
  // Gece yarısından sonraki derste kullanıcının "yarın"ı bugünün sabahıdır.
  if (simdi.getHours() < 5) {
    const sabah = new Date(simdi);
    sabah.setHours(10, 0, 0, 0);
    return sabah;
  }
  const z = new Date(simdi.getTime() + 24 * 3600_000);
  z.setSeconds(0, 0);
  if (z.getHours() < 10) z.setHours(10, 0);
  else if (z.getHours() >= 21) z.setHours(20, 0);
  return z;
}

/** "Bugün", "Yarın" ya da gün adı (takvim gününe göre; yaz saati geçişinde de doğru). */
export function gunAdi(z: Date, simdi: Date): string {
  const gun = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const fark = Math.round((gun(z) - gun(simdi)) / 86_400_000);
  if (fark === 0) return t("Bugün");
  if (fark === 1) return t("Yarın");
  return tarihBicimi({ weekday: "long" })(z);
}

const saatBicimi = new Map<string, Intl.DateTimeFormat>();

/** Saat ve dakika: Türkçede "18.30", diğer dillerde yerel biçim ("6:30 PM", "18:30"). 12 saatlik yerellerde saat
 * başında sıfır olmaz ("08:00 PM" değil "8:00 PM"); 24 saatliklerde kalır ("09.00"). İçindeki boşluk bölünmez:
 * satır sonunda "8:00" ile "PM" ayrılmaz. */
export function saatDakika(d: Date): string {
  const yer = yerel();
  let b = saatBicimi.get(yer);
  if (!b) {
    const dongu = new Intl.DateTimeFormat(yer, { hour: "numeric" }).resolvedOptions().hourCycle;
    b = new Intl.DateTimeFormat(yer, { hour: dongu === "h11" || dongu === "h12" ? "numeric" : "2-digit", minute: "2-digit" });
    saatBicimi.set(yer, b);
  }
  const s = b.format(d).replace(/\s+/g, "\u00a0");
  return turkceMi() ? s.replace(":", ".") : s;
}

/** Resmi en uzun kenarı `enUzun` olacak şekilde küçültür (büyütmez). [genişlik, yükseklik] döner. */
export function olcek(g: number, y: number, enUzun: number): [number, number] {
  if (!(g > 0 && y > 0)) return [0, 0];
  const o = Math.min(1, enUzun / Math.max(g, y));
  return [Math.max(1, Math.round(g * o)), Math.max(1, Math.round(y * o))];
}
