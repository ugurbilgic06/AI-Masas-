// Küçük, saf yardımcılar (testlerde de kullanılır).

import { dil, t } from "../dil/dil";
import { saatDakika, tarih } from "../dil/tarih";

/** Uygulamadan çıkan yazı (paylaşım, pano, bildirim): sözlükteki görünmez satır işaretleri (U+00AD, U+2060) atılır. */
export const duz = (s: string) => s.replace(/[\u00ad\u2060]/g, "");

/** Sunucudan gelen JSON. Taycada "ดูดวง" (fal) tarayıcının sözlüğünde yok, satır sonunda "ดูด|วง" diye bölünüyor: araya sözcük bağı konur. */
export const jsonCoz = (ham: string) => JSON.parse(ham.replaceAll("ดูดวง", "ดูด\u2060วง"));

export const bekle = (ms: number) => new Promise<void>((c) => setTimeout(c, ms));

/** Türkiye günü (UTC+3, yaz saati yok): sunucunun günlük sayaçlarının ve Vardan panelinin günü. */
export const trGunu = (t = Date.now()) => new Date(t + 3 * 3600e3).toISOString().slice(0, 10);

export function rastgeleId(): string {
  if (typeof globalThis.crypto?.randomUUID === "function") return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  return [...b]
    .map((x) => x.toString(16).padStart(2, "0"))
    .join("")
    .replace(/(.{8})(.{4})(.{4})(.{4})(.{12})/, "$1-$2-$3-$4-$5");
}

/** Cümledeki telefon numaraları ayrı parça olur ([yazı, aranacak numara]): dokununca arama açılır. "24 saat" gibi iki haneli sayılar metin kalır. */
export const numaralar = (s: string) =>
  s.split(/(\d[\d \u00a0-]*\d)/).map((yazi, i): [string, string | null] => {
    const numara = yazi.replace(/\D/g, "");
    return [yazi, i % 2 && numara.length > 2 ? numara : null];
  });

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

/** Rehberin yazdığı başlık büyük harfle başlar ("a small ring" → "A small ring", Türkçede "iki kuş" → "İki kuş").
 *  Gürcücenin büyük harfleri yalnız baştan sona büyük yazılan metindedir, orada başlık olduğu gibi kalır. */
export function ilkBuyuk(m: string): string {
  const [ilk = ""] = m;
  return dil() === "ka" ? m : ilk.toLocaleUpperCase(dil()) + m.slice(ilk.length);
}

/** Metnin ilk cümlesi (kişinin dilinin kurallarıyla; eski WebView'de metnin kendisi). */
export function ilkCumle(metin: string): string {
  try {
    for (const { segment } of new Intl.Segmenter(dil(), { granularity: "sentence" }).segment(metin)) if (segment.trim()) return segment.trim();
  } catch {}
  return metin;
}

/** 125 sn → "2:05" */
export function saat(sn: number): string {
  const t = Math.max(0, Math.round(sn));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
}

/** 125 sn → "2 min" (aşağı yuvarlar, en az 0) */
export const dk = (sn: number) => t("{0} min", Math.max(0, Math.floor(sn / 60)));

/** "December 21", "21. Dezember": seçili dilin gün ve ay adı. */
export function tarihYaz(ms: number): string {
  return tarih(new Date(ms), { day: "numeric", month: "long" });
}

/** Kısa zaman etiketi: "today 6:40 PM", "yesterday 6:40 PM", "3 days ago", "December 12". */
export function sonZaman(ms: number, simdi = Date.now()): string {
  const d = new Date(ms);
  const sa = saatDakika(d);
  const gun = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const fark = Math.round((gun(new Date(simdi)) - gun(d)) / 86400000);
  if (fark <= 0) return t("today {0}", sa);
  if (fark === 1) return t("yesterday {0}", sa);
  if (fark < 7) return t("{0} days ago", fark);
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

/** Mantia'nın altın vurgusu. Okuma türünün rengi de bu işlevden geçer. */
export const VARSAYILAN_VURGU = "#C9A45C";

/** Gece (varsayılan) sayfa zemini: temel.css --kagit ile aynı. */
export const GECE_ZEMIN = "#371A22";
/** Gece görünümünde kâğıdın rengi (temel.css --beyaz): vurgu yazısı en açık zeminde de okunsun. */
const GECE_KAGIT = "#4D2A33";
/** Gündüz (masa örtüsü) sayfa zemini. */
export const GUNDUZ_ZEMIN = "#CFDAD6";
export const KAMERA_CUBUK = "#120B08";
/** Gök ekranlarının üst rengi (temel.css --gok): yıldız haritası ve gök sahneleri iki temada da karanlık. */
export const GOK_CUBUK = "#14304A";

/**
 * Vurgu rengini arayüze uygun hâle getirir: yazı için zeminde en az 4,6:1 karşıtlık sağlayan tonu ve çok
 * hafif bir zemin tonu.
 */
export function vurguRenkleri(hex: string, koyu = false): { vurgu: string; yazi: string; zemin: string } {
  const temel = /^#?[0-9a-f]{3}([0-9a-f]{3})?$/i.test(hex) ? (hex.startsWith("#") ? hex : "#" + hex) : VARSAYILAN_VURGU;
  const [r, g, b] = rgb(temel);
  let yazi = temel;
  for (let k = 1; k > 0.3 && karsitlik(yazi, GUNDUZ_ZEMIN) < 4.6; k -= 0.04) yazi = hexle(r * k, g * k, b * k);
  if (koyu) {
    // Gece: dolgu açık yazıyı taşısın diye koyulaştırılmış ton; yazı koyu zeminde okunsun diye açılmış ton.
    let acik = temel;
    for (let k = 0.04; k < 0.9 && karsitlik(acik, GECE_KAGIT) < 4.6; k += 0.04) acik = hexle(r + (255 - r) * k, g + (255 - g) * k, b + (255 - b) * k);
    const [zr, zg, zb] = rgb(GECE_ZEMIN);
    const zemin = hexle(zr + (r - zr) * 0.2, zg + (g - zg) * 0.2, zb + (b - zb) * 0.2);
    return { vurgu: yazi, yazi: acik, zemin };
  }
  const zemin = hexle(r + (255 - r) * 0.86, g + (255 - g) * 0.86, b + (255 - b) * 0.86);
  return { vurgu: hexle(r, g, b), yazi, zemin };
}

/** Davet kodu: büyük harf, yalnız harf ve rakam (sunucudakiyle aynı kural). */
export function davetKoduTemizle(ham: string): string {
  return String(ham || "")
    .toUpperCase()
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

/** z'nin günü simdi'nin gününden kaç takvim günü sonra (yaz saati geçişinde de doğru). */
export function gunFarki(z: Date, simdi: Date): number {
  const gun = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  return Math.round((gun(z) - gun(simdi)) / 86_400_000);
}

/** "Bugün", "Yarın" ya da gün adı (takvim gününe göre). */
export function gunAdi(z: Date, simdi: Date): string {
  const fark = gunFarki(z, simdi);
  if (fark === 0) return t("Today");
  if (fark === 1) return t("Tomorrow");
  return tarih(z, { weekday: "long" });
}

/** Resmi en uzun kenarı `enUzun` olacak şekilde küçültür (büyütmez). [genişlik, yükseklik] döner. */
export function olcek(g: number, y: number, enUzun: number): [number, number] {
  if (!(g > 0 && y > 0)) return [0, 0];
  const o = Math.min(1, enUzun / Math.max(g, y));
  return [Math.max(1, Math.round(g * o)), Math.max(1, Math.round(y * o))];
}
