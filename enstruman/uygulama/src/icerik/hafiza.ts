// Kaldığı yerden devam ve hocanın hafızası. İkisi de yalnız telefonda durur; hocaya bağlanırken bağlantı
// adresinde kısa metin olarak gider, sunucuda saklanmaz.
//
//   iz:     bir dersin son konuşması (hocanın son sözleri ve uygulama olayları, en çok 24 satır). 24 saat geçerli.
//   hafıza: hocanın hatirla aracıyla aldığı notlar (en çok 20) ve son çalışılan dersler.

import type { HafizaNotu, Ilerleme } from "../cekirdek/depo";

export const IZ_SATIR = 24;
export const IZ_OMRU_MS = 24 * 3600_000;
export const NOT_SINIRI = 20;
const OZET_SATIR = 14;
/** Bağlantı adresinde (kodlanmış) en çok bu kadar bayt. */
const ADRES_BAYT = 3600;
const HAFIZA_KR = 1400;
const NOT_KR = 140;

const kodluBoy = (s: string) => encodeURIComponent(s).length;

/** İz var ve 24 saatten yeni mi? */
export function izGecerli(il: Pick<Ilerleme, "iz" | "izT"> | undefined, simdi = Date.now()): boolean {
  return !!il?.iz?.length && !!il.izT && simdi - il.izT >= 0 && simdi - il.izT < IZ_OMRU_MS;
}

/** Yeni satırı ekler; en yeni 24 satır kalır. */
export function izEkle(iz: string[] | undefined, satir: string): string[] {
  const s = String(satir || "").replace(/\s+/g, " ").trim().slice(0, 320);
  if (!s) return iz ?? [];
  return [...(iz ?? []), s].slice(-IZ_SATIR);
}

/** Hocaya giden özet: en yeni en çok 14 satır, "- " ile; kodlanmış hâli sınırı geçmez. */
export function izOzeti(iz: string[] | undefined): string {
  const satirlar: string[] = [];
  let bayt = 0;
  const liste = iz ?? [];
  for (let i = liste.length - 1; i >= 0 && satirlar.length < OZET_SATIR; i--) {
    const satir = `- ${liste[i]}`;
    const b = kodluBoy(satir) + 3;
    if (bayt + b > ADRES_BAYT) break;
    satirlar.unshift(satir);
    bayt += b;
  }
  return satirlar.join("\n");
}

/** "bugün", "dün", "3 gün önce" (hocanın talimatı Türkçe; hoca öğrencinin dilinde konuşur). */
export function gunOnce(t: number, simdi = Date.now()): string {
  const fark = Math.round((new Date(simdi).setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / 86_400_000);
  if (fark <= 0) return "bugün";
  if (fark === 1) return "dün";
  return `${fark} gün önce`;
}

const tekSatir = (x: string, n: number) => {
  const s = String(x || "").replace(/\s+/g, " ").trim();
  return s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s;
};

/** Hocaya giden hafıza: önce notlar (en yenisi başta), sonra son çalışılan dersler. Boşsa "". */
export function hafizaMetni(notlar: HafizaNotu[] | undefined, sonDersler: { baslik: string; t: number; tamam: number; toplam: number }[], simdi = Date.now()): string {
  const satirlar: string[] = [];
  const ekle = (s: string) => {
    const aday = [...satirlar, s].join("\n");
    if (aday.length > HAFIZA_KR || kodluBoy(aday) > ADRES_BAYT) return false;
    satirlar.push(s);
    return true;
  };
  const n = (notlar ?? []).filter((x) => x.metin?.trim());
  if (n.length) {
    ekle("Hocanın önceki notları:");
    for (const x of n) if (!ekle(`- ${tekSatir(x.metin, NOT_KR)} (${gunOnce(x.t, simdi)})`)) break;
  }
  if (sonDersler.length) {
    ekle("Son çalışılan dersler:");
    for (const d of sonDersler.slice(0, 5)) if (!ekle(`- ${tekSatir(d.baslik, 80)}: ${d.tamam}/${d.toplam} alıştırma (${gunOnce(d.t, simdi)})`)) break;
  }
  return satirlar.join("\n");
}

/** Hocanın notunu ekler (aynısı varsa eklemez); en yeni 20 not kalır. */
export function notEkle(notlar: HafizaNotu[] | undefined, metin: string, ders?: string, simdi = Date.now()): HafizaNotu[] | null {
  const m = tekSatir(metin, NOT_KR);
  if (!m) return null;
  const liste = notlar ?? [];
  if (liste.some((x) => x.metin.toLocaleLowerCase() === m.toLocaleLowerCase())) return null;
  return [{ id: `${simdi.toString(36)}${Math.random().toString(36).slice(2, 6)}`, metin: m, t: simdi, ders }, ...liste].slice(0, NOT_SINIRI);
}
