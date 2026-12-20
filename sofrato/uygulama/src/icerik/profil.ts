// Mutfak profili: diyet, kaçınılan malzemeler ve seviye. Yalnız telefonda durur. Şefin önerisi ve canlı pişirme
// istenince o isteğin içinde sunucu üzerinden modele gider; sunucuda saklanmaz. Saf işlevler: ekran ve testler aynı
// kodu kullanır.

import { DIYETLER, SEVIYELER } from "./kesfet";
import type { Tarif } from "./tipler";

/** Kaçınılabilecek malzemeler: tariflerin alerjen alanındaki sözlükle aynı (sunucu da bu listeyi tanır). */
export const KACINILANLAR = [
  "gluten",
  "süt",
  "yumurta",
  "balık",
  "kabuklu deniz ürünü",
  "kuruyemiş",
  "yer fıstığı",
  "susam",
  "soya",
  "hardal",
  "kereviz",
] as const;

export type Diyet = (typeof DIYETLER)[number];
export type Seviye = (typeof SEVIYELER)[number];
export type Profil = { diyet?: Diyet; kacin?: string[]; seviye?: Seviye };

/** Bozuk ya da eski kayıttan gelen profili sözlükteki değerlere indirger. */
export function profilTemizle(p: unknown): Profil {
  const x = (p && typeof p === "object" ? p : {}) as Record<string, unknown>;
  const sonuc: Profil = {};
  if ((DIYETLER as readonly unknown[]).includes(x.diyet)) sonuc.diyet = x.diyet as Diyet;
  if ((SEVIYELER as readonly unknown[]).includes(x.seviye)) sonuc.seviye = x.seviye as Seviye;
  const kacin = Array.isArray(x.kacin) ? KACINILANLAR.filter((a) => (x.kacin as unknown[]).includes(a)) : [];
  if (kacin.length) sonuc.kacin = [...kacin];
  return sonuc;
}

export const profilDolu = (p?: Profil | null): boolean => !!p && (!!p.diyet || !!p.kacin?.length || !!p.seviye);

/** Diyet ya da kaçınılan malzeme seçili mi (seviye tarif süzmez). */
export const profilSuzer = (p?: Profil | null): boolean => !!p && (!!p.diyet || !!p.kacin?.length);

export type Uyumsuzluk = { kacin: string[]; diyet: Diyet | null };

/** Tarif profile hangi açıdan uymuyor. Şefin dolaptan hazırladığı ve okutulan tariflerde diyet etiketi olmadığı için
 *  yalnız alerjenlere bakılır. */
export function uyumsuzluk(t: Pick<Tarif, "alerjen" | "diyet" | "desen" | "dolap">, p?: Profil | null): Uyumsuzluk {
  if (!p) return { kacin: [], diyet: null };
  const kacin = (p.kacin ?? []).filter((a) => t.alerjen?.includes(a));
  let diyet: Diyet | null = null;
  if (!t.desen && !t.dolap) {
    if (p.diyet === "vegan" && !t.diyet?.includes("vegan")) diyet = "vegan";
    else if (p.diyet === "vejetaryen" && !(t.diyet?.includes("vejetaryen") || t.diyet?.includes("vegan"))) diyet = "vejetaryen";
  }
  return { kacin, diyet };
}

export const uyuyorMu = (t: Pick<Tarif, "alerjen" | "diyet" | "desen" | "dolap">, p?: Profil | null): boolean => {
  const u = uyumsuzluk(t, p);
  return !u.kacin.length && !u.diyet;
};

/** "süt", "süt ve yumurta", "süt, yumurta ve gluten". */
export function listeYaz(x: string[]): string {
  if (x.length < 2) return x.join("");
  return `${x.slice(0, -1).join(", ")} ve ${x[x.length - 1]}`;
}

/** Tarif ekranındaki uyarının yazısı; uyumsuzluk yoksa boş. */
export function uyumsuzlukMetni(u: Uyumsuzluk): string {
  const parcalar: string[] = [];
  if (u.kacin.length) parcalar.push(`Bu tarifte ${listeYaz(u.kacin)} var; kaçındıkların arasında.`);
  if (u.diyet) parcalar.push(`Bu tarif ${u.diyet} değil.`);
  if (!parcalar.length) return "";
  return `${parcalar.join(" ")} Şef pişirirken ikame önerebilir.`;
}

/** Sunucuya giden biçim: canlı şef sorgusu ve dolap isteği. Boş profilde null. */
export function profilGonder(p?: Profil | null): { diyet?: string; kacin?: string; seviye?: string } | null {
  if (!profilDolu(p)) return null;
  const g: { diyet?: string; kacin?: string; seviye?: string } = {};
  if (p!.diyet) g.diyet = p!.diyet;
  if (p!.kacin?.length) g.kacin = p!.kacin.join(",");
  if (p!.seviye) g.seviye = p!.seviye;
  return g;
}
