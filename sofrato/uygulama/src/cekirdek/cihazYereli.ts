// iPhone'da WebKit sayfaya telefonun dilini o dilin kendi ülkesiyle verir (tr-DE gelir tr-TR olarak, en-DE en-US olarak).
// Bölge, ölçü sistemi ve haftanın ilk günü bu yüzden uygulama kabuğundan gelir (CapacitorView.swift, window.SOFRATO_YEREL).
// Android'de ve tarayıcıda yoktur; o zaman dil etiketinden çıkarılır (olcu.ts varsayilanOlcu, plan.ts haftaninIlkGunu).

type CihazYereli = { bolge?: unknown; olcu?: unknown; ilkGun?: unknown };
const yerel = (): CihazYereli | undefined => (globalThis as { SOFRATO_YEREL?: CihazYereli }).SOFRATO_YEREL;

/** Telefonun bölgesi (iki büyük harf, ör. "DE") ya da bilinmiyorsa null. */
export function cihazBolgesi(): string | null {
  const b = yerel()?.bolge;
  return typeof b === "string" && /^[A-Z]{2}$/.test(b) ? b : null;
}

/** Telefonun ölçü sistemi ya da bilinmiyorsa null. */
export function cihazOlcusu(): "metrik" | "abd" | null {
  const o = yerel()?.olcu;
  return o === "metrik" || o === "abd" ? o : null;
}

/** Haftanın ilk günü (1 pazartesi ... 7 pazar) ya da bilinmiyorsa null. iOS'un sayısı pazardan başlar (1 pazar, 2 pazartesi). */
export function cihazIlkGunu(): number | null {
  const g = yerel()?.ilkGun;
  if (typeof g !== "number" || !Number.isInteger(g) || g < 1 || g > 7) return null;
  return g === 1 ? 7 : g - 1;
}
