import { t, tn, YEREL } from "./dil";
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
export const dk = (sn: number) => t("{n} dk", { n: Math.max(0, Math.floor(sn / 60)) });


export function tarihYaz(ms: number): string {
  return new Date(ms).toLocaleDateString(YEREL, { day: "numeric", month: "long" });
}

/** Son derse göre kısa zaman etiketi: "bugün 18.40", "dün 18.40", "3 gün önce", "12 Aralık". */
export function sonDers(ms: number, simdi = Date.now()): string {
  const d = new Date(ms);
  const sa = saatDakika(d);
  const gun = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const fark = Math.round((gun(new Date(simdi)) - gun(d)) / 86400000);
  if (fark <= 0) return t("bugün {saat}", { saat: sa });
  if (fark === 1) return t("dün {saat}", { saat: sa });
  if (fark < 7) return tn(fark, "{n} gün önce");
  return tarihYaz(ms);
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
  if (fark === 0) return t("Bugün");
  if (fark === 1) return t("Yarın");
  return z.toLocaleDateString(YEREL, { weekday: "long" });
}

/** "18.30" biçiminde saat. */
// Türkçede 14.05, İngilizcede yerel biçim (2:05 PM ya da 14:05).
export function saatDakika(d: Date): string {
  if (YEREL !== "tr-TR") return d.toLocaleTimeString(YEREL, { hour: "numeric", minute: "2-digit" });
  return `${String(d.getHours()).padStart(2, "0")}.${String(d.getMinutes()).padStart(2, "0")}`;
}

/** Resmi en uzun kenarı `enUzun` olacak şekilde küçültür (büyütmez). [genişlik, yükseklik] döner. */
export function olcek(g: number, y: number, enUzun: number): [number, number] {
  if (!(g > 0 && y > 0)) return [0, 0];
  const o = Math.min(1, enUzun / Math.max(g, y));
  return [Math.max(1, Math.round(g * o)), Math.max(1, Math.round(y * o))];
}
