// Küçük, saf yardımcılar (testlerde de kullanılır).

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

/** Arama kutusunda klavyenin "ara" tuşu: sonuçlar yazarken geldiği için yalnız klavyeyi kapatır. 229 Çince, Japonca ve Korece yazımın onayıdır. */
export function aramaTusu(e: KeyboardEvent & { currentTarget: HTMLElement }) {
  if (e.key === "Enter" && e.keyCode !== 229) e.currentTarget.blur();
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
  const x = Math.max(0, Math.round(sn));
  return `${Math.floor(x / 60)}:${String(x % 60).padStart(2, "0")}`;
}

/** 125 sn → "2 dk" (aşağı yuvarlar, en az 0) */
export const dk = (sn: number) => t("{0} dk", Math.max(0, Math.floor(sn / 60)));

/** "21 Aralık", "December 21". */
export function tarihYaz(ms: number): string {
  return new Date(ms).toLocaleDateString(yerel(), { day: "numeric", month: "long" });
}

/** Saat ve dakika: Türkçede "18.30", diğer dillerde yerel biçim. */
export function saatDakika(d: Date): string {
  const s = d.toLocaleTimeString(yerel(), { hour: "2-digit", minute: "2-digit" });
  return turkceMi() ? s.replace(":", ".") : s;
}

/** Son çalışmaya göre kısa zaman etiketi: "bugün 18.40", "dün", "3 gün önce", "12 Aralık". */
export function sonCalisma(ms: number, simdi = Date.now()): string {
  const d = new Date(ms);
  const gun = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const fark = Math.round((gun(new Date(simdi)) - gun(d)) / 86400000);
  if (fark <= 0) return t("bugün {0}", saatDakika(d));
  if (fark === 1) return t("dün");
  if (fark < 7) return t("{0} gün önce", fark);
  return tarihYaz(ms);
}

/** Yerel takvim günü anahtarı: "2026-12-21". */
export function gunAnahtari(ms = Date.now()): string {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Ardışık çalışma günü (bugün ya da dün biten). */
export function seri(gunler: string[], simdi = Date.now()): number {
  const set = new Set(gunler);
  let n = 0;
  let g = simdi;
  if (!set.has(gunAnahtari(g))) g -= 86400000;
  while (set.has(gunAnahtari(g))) {
    n++;
    g -= 86400000;
  }
  return n;
}
