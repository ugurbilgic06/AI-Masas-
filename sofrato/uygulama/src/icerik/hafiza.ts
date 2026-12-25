// Kaldığı yerden devam ve şefin hafızası. İkisi de yalnız telefonda durur; şefe bağlanırken
// bağlantı adresinde kısa metin olarak gider, sunucuda saklanmaz.
//
//   iz:     bir tarifin son konuşması (şefin son sözleri ve uygulama olayları, en çok 24 satır).
//           24 saat geçerli; tarif bitince ya da baştan alınınca silinir.
//   hafıza: şefin hatirla aracıyla aldığı notlar (en çok 20) ve pişirme defterinden son pişirmeler.

import type { DefterKaydi } from "./defter";
import type { HafizaNotu, Ilerleme } from "../cekirdek/depo";

export const IZ_SATIR = 24;
export const IZ_OMRU_MS = 24 * 3600_000;
export const NOT_SINIRI = 20;
const OZET_SATIR = 14;
/** Bağlantı adresinde (kodlanmış) en çok bu kadar bayt: Cloudflare adres sınırı 16 KB. */
const ADRES_BAYT = 3600;
const HAFIZA_KR = 1400;
const DEFTER_SATIR = 6;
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

/** Şefe giden özet: en yeni en çok 14 satır, "- " ile; kodlanmış hâli sınırı geçmez (eski satırlar düşer). */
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

/** "bugün", "dün", "3 gün önce" (şefin talimatı Türkçe; şef kullanıcının dilinde konuşur). */
export function gunOnce(t: number, simdi = Date.now()): string {
  // Yerel gün başları arasındaki fark (yaz saatinde 23/25 saatlik gün için yuvarlanır).
  const fark = Math.round((new Date(simdi).setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / 86_400_000);
  if (fark <= 0) return "bugün";
  if (fark === 1) return "dün";
  return `${fark} gün önce`;
}

const tekSatir = (x: string, n: number) => {
  const s = String(x || "").replace(/\s+/g, " ").trim();
  return s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s;
};

/**
 * Şefe giden hafıza: önce şefin notları (en yenisi başta), sonra defterden son pişirmeler.
 * Boşsa "" döner. Uzunluk ve kodlanmış boy sınırlıdır; sığmayan satır düşer.
 */
export function hafizaMetni(notlar: HafizaNotu[] | undefined, defter: DefterKaydi[] | undefined, simdi = Date.now()): string {
  const satirlar: string[] = [];
  const ekle = (s: string) => {
    const aday = [...satirlar, s].join("\n");
    if (aday.length > HAFIZA_KR || kodluBoy(aday) > ADRES_BAYT) return false;
    satirlar.push(s);
    return true;
  };
  const n = (notlar ?? []).filter((x) => x.metin?.trim());
  if (n.length) {
    ekle("Şefin önceki notları:");
    for (const x of n) if (!ekle(`- ${tekSatir(x.metin, NOT_KR)} (${gunOnce(x.t, simdi)})`)) break;
  }
  const d = (defter ?? []).slice(0, DEFTER_SATIR);
  if (d.length && ekle("Son pişirmeleri:")) {
    for (const k of d) {
      const parca = [gunOnce(k.zaman, simdi)];
      if (k.dk > 0) parca.push(`${k.dk} dk`);
      if (k.puan) parca.push(`puanı ${k.puan}/5`);
      if (k.not?.trim()) parca.push(`notu: "${tekSatir(k.not, 90)}"`);
      if (!ekle(`- ${tekSatir(k.baslik, 60)}: ${parca.join(", ")}`)) break;
    }
  }
  // Yalnız başlık kaldıysa (hiç satır sığmadıysa) boş say.
  return satirlar.some((s) => s.startsWith("- ")) ? satirlar.join("\n") : "";
}

/**
 * Şefin yeni notunu ekler: boşsa ya da aynısı (büyük küçük harf, noktalama farkı dahil) varsa null döner.
 * En yeni başta, en çok 20 not kalır.
 */
export function notuEkle(notlar: HafizaNotu[] | undefined, metin: string, id: string, tarif?: string, simdi = Date.now()): HafizaNotu[] | null {
  const m = tekSatir(metin, NOT_KR);
  if (!m) return null;
  const anahtar = (x: string) => x.toLocaleLowerCase("tr").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const a = anahtar(m);
  const liste = notlar ?? [];
  if (!a || liste.some((x) => anahtar(x.metin) === a)) return null;
  const yeni: HafizaNotu = { id, metin: m, t: simdi, ...(tarif ? { tarif } : {}) };
  return [yeni, ...liste].slice(0, NOT_SINIRI);
}
