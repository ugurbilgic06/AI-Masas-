// Küçük, saf yardımcılar (testlerde de kullanılır).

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
export const dk = (sn: number) => `${Math.max(0, Math.floor(sn / 60))} dk`;

const AYLAR = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];

export function tarihYaz(ms: number): string {
  const d = new Date(ms);
  return `${d.getDate()} ${AYLAR[d.getMonth()]}`;
}

/** Son derse göre kısa zaman etiketi: "bugün 18.40", "dün 18.40", "3 gün önce", "12 Aralık". */
export function sonDers(ms: number, simdi = Date.now()): string {
  const d = new Date(ms);
  const sa = `${String(d.getHours()).padStart(2, "0")}.${String(d.getMinutes()).padStart(2, "0")}`;
  const gun = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const fark = Math.round((gun(new Date(simdi)) - gun(d)) / 86400000);
  if (fark <= 0) return `bugün ${sa}`;
  if (fark === 1) return `dün ${sa}`;
  if (fark < 7) return `${fark} gün önce`;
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

/**
 * Tarifin ip rengini arayüze uygun hâle getirir: yazı için beyaz zeminde en az 4,6:1 karşıtlık
 * sağlayana dek koyulaştırılmış hâli ve çok açık bir zemin tonu.
 */
export const VARSAYILAN_VURGU = "#B93E29";

export function vurguRenkleri(hex: string): { vurgu: string; yazi: string; zemin: string } {
  const temel = /^#?[0-9a-f]{3}([0-9a-f]{3})?$/i.test(hex) ? (hex.startsWith("#") ? hex : "#" + hex) : VARSAYILAN_VURGU;
  const [r, g, b] = rgb(temel);
  let yazi = temel;
  for (let k = 1; k > 0.3 && karsitlik(yazi, "#FFFFFF") < 4.6; k -= 0.04) yazi = hexle(r * k, g * k, b * k);
  const zemin = hexle(r + (255 - r) * 0.86, g + (255 - g) * 0.86, b + (255 - b) * 0.86);
  return { vurgu: hexle(r, g, b), yazi, zemin };
}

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
  if (fark === 0) return "Bugün";
  if (fark === 1) return "Yarın";
  return z.toLocaleDateString("tr-TR", { weekday: "long" });
}

/** "18.30" biçiminde saat. */
export const saatDakika = (d: Date) => d.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" }).replace(":", ".");

/** Resmi en uzun kenarı `enUzun` olacak şekilde küçültür (büyütmez). [genişlik, yükseklik] döner. */
export function olcek(g: number, y: number, enUzun: number): [number, number] {
  if (!(g > 0 && y > 0)) return [0, 0];
  const o = Math.min(1, enUzun / Math.max(g, y));
  return [Math.max(1, Math.round(g * o)), Math.max(1, Math.round(y * o))];
}
