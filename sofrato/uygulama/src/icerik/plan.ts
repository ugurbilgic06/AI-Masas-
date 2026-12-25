// Haftalık menü: hafta günleri ve "haftayı doldur". Saf işlevler, telefonda çalışır.

import type { Profil } from "./profil";
import { uyuyorMu } from "./profil";
import { tarifEslestir } from "./malzemeler";
import { desenMi, raftaMi, SERBEST, type Tarif } from "./tipler";
import { gunAnahtari } from "./defter";

/** Gün anahtarı → o güne planlanan tarif kimlikleri (şimdilik günde bir akşam yemeği, ileride fazlası). */
export type PlanGunleri = Record<string, string[]>;

export const EN_COK_GUNLUK = 3;
/** Plan bu kadar gün geriye kadar saklanır (eski haftalar temizlenir). */
const SAKLAMA_GUN = 21;

/** Haftanın ilk günü (1 pazartesi ... 7 pazar), dilin ve bölgenin alışkanlığına göre. */
export function haftaninIlkGunu(yerel: string): number {
  try {
    const l = new Intl.Locale(yerel) as Intl.Locale & { getWeekInfo?: () => { firstDay: number }; weekInfo?: { firstDay: number } };
    const b = l.getWeekInfo?.() ?? l.weekInfo;
    if (b && b.firstDay >= 1 && b.firstDay <= 7) return b.firstDay;
  } catch {}
  const bolge = (yerel.split(/[-_]/)[1] ?? "").toUpperCase();
  return ["US", "CA", "JP", "BR", "IL", "KR", "TW", "HK", "PH", "MX", "IN", "SA", "AU"].includes(bolge) ? 7 : 1;
}

/** `z`'yi içeren haftanın günleri (öğlen 12.00'de, yaz saatinden etkilenmez). */
export function haftaGunleri(z: Date, ilkGun: number): Date[] {
  const gun = z.getDay() === 0 ? 7 : z.getDay(); // 1-7
  const geri = (gun - ilkGun + 7) % 7;
  const bas = new Date(z.getFullYear(), z.getMonth(), z.getDate() - geri, 12);
  return Array.from({ length: 7 }, (_, i) => new Date(bas.getFullYear(), bas.getMonth(), bas.getDate() + i, 12));
}

/** Akşam yemeği olarak önerilebilir mi: tatlı, kahvaltılık, kışlık, şef okulu ve ekmekler değil. */
export function anaYemekMi(p: Tarif): boolean {
  if (p.id === SERBEST || desenMi(p)) return false;
  if (["tatli", "kislik", "kahvalti", "okul"].some((r) => raftaMi(p, r))) return false;
  if (raftaMi(p, "hamur") && !raftaMi(p, "turk") && !raftaMi(p, "dunya")) return false;
  return true;
}

const HAFTA_ICI_HIZLI = 40;

export type DoldurSecenek = {
  profil?: Profil | null;
  elde: string[];
  temel: boolean;
  /** Dolaba alışveriş listesinden girenlerin satırları (bk. dolap.svelte.ts alinanSatirlar). */
  alinan?: Record<string, string[]>;
  /** Son günlerde pişirilenler (tekrar önerilmez). */
  son: Set<string>;
  /** 0-1 arası rastgele sayı (denemede sabitlenir). */
  rastgele?: () => number;
};

/**
 * Boş günlere akşam yemeği önerir. Hafta içi kısa tarifler, hafta sonu özel sofralar öne çıkar; dolaptakilerle
 * yapılabilenler ve haftada çeşit (aynı raftan art arda değil) gözetilir. Dolu günlere dokunmaz.
 */
export function haftayiDoldur(tarifler: Tarif[], gunler: Date[], plan: PlanGunleri, s: DoldurSecenek): PlanGunleri {
  const rnd = s.rastgele ?? Math.random;
  const yeni: PlanGunleri = {};
  const adaylar = tarifler.filter((p) => anaYemekMi(p) && uyuyorMu(p, s.profil));
  const oran = new Map(adaylar.map((p) => [p.id, s.elde.length ? tarifEslestir(p, s.elde, s.temel, s.alinan).oran : 0]));
  const kullanilan = new Set<string>(gunler.flatMap((g) => plan[gunAnahtari(g)] ?? []));
  const rafSayisi = new Map<string, number>();
  for (const id of kullanilan) {
    const p = tarifler.find((x) => x.id === id);
    if (p?.raf) rafSayisi.set(p.raf, (rafSayisi.get(p.raf) ?? 0) + 1);
  }
  const cirak = s.profil?.seviye === "Çırak";

  for (const g of gunler) {
    const anahtar = gunAnahtari(g);
    if (plan[anahtar]?.length) continue;
    const haftaSonu = g.getDay() === 0 || g.getDay() === 6 || g.getDay() === 5;
    let enIyi: Tarif | null = null;
    let enIyiPuan = -Infinity;
    for (const p of adaylar) {
      if (kullanilan.has(p.id)) continue;
      const sure = p.sure_dk ?? 45;
      let puan = rnd() * 1.2;
      puan += 2 * (oran.get(p.id) ?? 0);
      if (s.son.has(p.id)) puan -= 3;
      if (sure <= 12) puan -= 1;
      if (!haftaSonu) {
        if (sure <= HAFTA_ICI_HIZLI) puan += 0.8;
        if (sure > 75) puan -= 0.8;
        if (raftaMi(p, "fine") || raftaMi(p, "ozel")) puan -= 0.8;
      } else if (raftaMi(p, "fine") || raftaMi(p, "ozel") || raftaMi(p, "hamur")) puan += 0.6;
      if (cirak && p.seviye === "Usta") puan -= 0.7;
      puan -= 1.2 * (rafSayisi.get(p.raf ?? "") ?? 0);
      if (puan > enIyiPuan) {
        enIyiPuan = puan;
        enIyi = p;
      }
    }
    if (!enIyi) break;
    yeni[anahtar] = [enIyi.id];
    kullanilan.add(enIyi.id);
    if (enIyi.raf) rafSayisi.set(enIyi.raf, (rafSayisi.get(enIyi.raf) ?? 0) + 1);
  }
  return yeni;
}

/** Eski günleri atar, bozuk kayıtları temizler. */
export function planTemizle(ham: unknown, simdi = new Date()): PlanGunleri {
  const out: PlanGunleri = {};
  if (!ham || typeof ham !== "object") return out;
  const sinir = gunAnahtari(new Date(simdi.getFullYear(), simdi.getMonth(), simdi.getDate() - SAKLAMA_GUN, 12));
  for (const [g, liste] of Object.entries(ham as Record<string, unknown>)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(g) || g < sinir || !Array.isArray(liste)) continue;
    const ids = [...new Set(liste.filter((x): x is string => typeof x === "string" && x.length > 0 && x.length < 80))].slice(0, EN_COK_GUNLUK);
    if (ids.length) out[g] = ids;
  }
  return out;
}

/** Planda bugün (ya da dün) olan tarif mi: pişirilince defter kaynağı "plan" sayılır. */
export function plandaMi(plan: PlanGunleri, tarifId: string, simdi = new Date()): boolean {
  const bugun = gunAnahtari(simdi);
  const dun = gunAnahtari(new Date(simdi.getFullYear(), simdi.getMonth(), simdi.getDate() - 1, 12));
  return !!plan[bugun]?.includes(tarifId) || !!plan[dun]?.includes(tarifId);
}
