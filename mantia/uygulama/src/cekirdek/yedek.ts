// Defter yedeği: defterdeki kayıtlar ve uyum kişileri tek JSON dosyasına yazılır, dosyadan geri alınır (saf hesap; ekranı
// bilesenler/Yedek.svelte). Dosyaya yalnız aşağıda adı geçen alanlar girer: cihaz kimliği, abonelik, dakika, onaylar, ayarlar,
// kişinin kendi doğum bilgisi, konuşma izi, hatırlatmalar ve fotoğraflar girmez, dosyada olsalar da okunmaz.

import type { DefterKaydi, Dogum, Kisi } from "./depo";
import type { Kutu, YorumBolumu } from "../okuma/dayanak";
import { REHBERLER } from "../okuma/rehberler";
import { DESTE } from "../okuma/tarot";
import { tarihCoz, tzGecerli } from "../gok/zaman";

export const YEDEK_SURUM = 1;
/** Bundan büyük dosya okunmaz (telefonun deposu zaten 5 MB dolayındadır). */
export const EN_BUYUK_YEDEK = 4_000_000;

/** Hep aynı ad: geçici klasörde en çok bir yedek durur, "Verilerimi sil" onu da siler. */
export const YEDEK_DOSYASI = "mantia-journal.json";

export type Yedek = { defter: DefterKaydi[]; kisiler: Kisi[] };

const TURLER: readonly DefterKaydi["tur"][] = ["kahve", "cay", "tarot", "iching", "el", "harita", "sayi", "not", "gunluk"];
const ILISKILER: readonly NonNullable<Kisi["iliski"]>[] = ["partner", "crush", "friend", "family", "other"];
const TIPLER: readonly YorumBolumu["tip"][] = ["ilk", "parca", "son"];

type Nesne = Record<string, unknown>;
const nesneMi = (x: unknown): x is Nesne => typeof x === "object" && x !== null && !Array.isArray(x);
const dizi = (x: unknown, n: number): unknown[] => (Array.isArray(x) ? x.slice(0, n) : []);
const biri = <T,>(liste: readonly T[], x: unknown): T | undefined => liste.find((y) => y === x);
const arada = (x: unknown, a: number, b: number): x is number => typeof x === "number" && x >= a && x <= b;
/** Düz metin: denetim karakterleri atılır, en çok n harf. Boşsa undefined. */
const metin = (x: unknown, n: number): string | undefined =>
  // eslint-disable-next-line no-control-regex
  (typeof x === "string" && x.slice(0, n).replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, "").trim()) || undefined;
/** undefined alanlar atılır: kayıtta boş anahtar kalmasın. */
const dolu = <T extends object>(o: T): T => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && !(Array.isArray(v) && !v.length))) as T;
const kimlik = (x: unknown): string | null => (typeof x === "string" && /^[\w-]{1,64}$/.test(x) ? x : null);

function bolumCoz(x: unknown): YorumBolumu[] {
  if (!nesneMi(x)) return [];
  const tip = biri(TIPLER, x.tip);
  const m = metin(x.metin, 6000);
  if (!tip || !m) return [];
  const kutu = dizi(x.kutu, 5);
  return [
    dolu({
      tip,
      metin: m,
      baslik: metin(x.baslik, 200),
      anlam: metin(x.anlam, 400),
      yer: metin(x.yer, 200),
      kart: x.kart === "hepsi" ? "hepsi" : biri(DESTE, x.kart),
      konu: metin(x.konu, 400),
      sol: x.sol === true ? true : undefined,
      kutu: kutu.length === 4 && kutu.every((k) => arada(k, 0, 1000)) ? (kutu as Kutu) : undefined,
    }),
  ];
}

function kayitCoz(x: unknown, simdi: number): DefterKaydi | null {
  if (!nesneMi(x)) return null;
  const id = kimlik(x.id);
  const tur = biri(TURLER, x.tur);
  // Saati ileri kurulmuş telefonun yedeği de açılsın diye bir günlük pay.
  if (!id || !tur || !arada(x.zaman, Date.UTC(2020, 0), simdi + 86_400_000)) return null;
  const cizgiler = dizi(x.cizgiler, 7);
  const k = dolu<DefterKaydi>({
    id,
    tur,
    zaman: x.zaman,
    dk: arada(x.dk, 0, 1440) ? Math.round(x.dk) : undefined,
    ozet: metin(x.ozet, 4000),
    niyet: metin(x.niyet, 300),
    semboller: dizi(x.semboller, 40).flatMap((s) => {
      const ad = nesneMi(s) ? metin(s.ad, 120) : undefined;
      return ad ? [dolu({ ad, anlam: metin((s as Nesne).anlam, 400) })] : [];
    }),
    kartlar: dizi(x.kartlar, 12).flatMap((c) => {
      const kart = nesneMi(c) ? biri(DESTE, c.kart) : undefined;
      return kart ? [dolu({ kart, ters: (c as Nesne).ters === true, pozisyon: metin((c as Nesne).pozisyon, 60) })] : [];
    }),
    cizgiler: cizgiler.length === 6 && cizgiler.every((c) => biri([6, 7, 8, 9], c)) ? (cizgiler as number[]) : undefined,
    bolumler: dizi(x.bolumler, 60).flatMap(bolumCoz),
    not: metin(x.not, 2000),
    rehber: biri(REHBERLER.map((r) => r.id), x.rehber),
    son: arada(x.son, x.zaman, simdi + 86_400_000) ? x.son : undefined,
  });
  return tur === "not" && !k.ozet ? null : k;
}

function dogumCoz(x: unknown, simdi: number): Dogum | null {
  if (!nesneMi(x) || !nesneMi(x.yer)) return null;
  const { tarih, saat, yer: y } = x;
  if (typeof tarih !== "string" || !((tarihCoz(tarih)?.yil ?? 0) >= 1900) || Date.parse(tarih) > simdi) return null;
  if (saat !== null && !(typeof saat === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(saat))) return null;
  const ad = metin(y.ad, 120);
  if (!ad || !arada(y.enlem, -90, 90) || !arada(y.boylam, -180, 180) || typeof y.tz !== "string" || !tzGecerli(y.tz)) return null;
  return { tarih, saat, yer: dolu({ ad, ulke: metin(y.ulke, 3) ?? "", eyalet: metin(y.eyalet, 10), enlem: y.enlem, boylam: y.boylam, tz: y.tz }) };
}

function kisiCoz(x: unknown, simdi: number): Kisi | null {
  if (!nesneMi(x)) return null;
  const id = kimlik(x.id);
  const ad = metin(x.ad, 60);
  const dogum = dogumCoz(x.dogum, simdi);
  return id && ad && dogum ? dolu({ id, ad, dogum, iliski: biri(ILISKILER, x.iliski) }) : null;
}

/** Aynı kimlikten ilki kalır. */
const tekil = <T extends { id: string }>(liste: (T | null)[]): T[] => [...new Map(liste.flatMap((x) => (x ? [[x.id, x] as const] : [])).reverse()).values()].reverse();

const suz = (o: { defter?: unknown; kisiler?: unknown }, simdi: number): Yedek => ({
  defter: tekil(dizi(o.defter, 1000).map((x) => kayitCoz(x, simdi))),
  kisiler: tekil(dizi(o.kisiler, 200).map((x) => kisiCoz(x, simdi))),
});

/** Yedek dosyasının içi. Yazarken de okurken de aynı süzgeç: dosyaya yalnız bilinen alanlar girer. */
export const yedekYaz = (o: { defter?: DefterKaydi[]; kisiler?: Kisi[] }, simdi = Date.now()): string =>
  JSON.stringify({ uygulama: "mantia", surum: YEDEK_SURUM, tarih: new Date(simdi).toISOString(), ...suz(o, simdi) });

/** Dosyayı çözer; Mantia yedeği değilse, bozuksa ya da içinden okunur bir şey çıkmıyorsa null. */
export function yedekCoz(ham: string, simdi = Date.now()): Yedek | null {
  if (ham.length > EN_BUYUK_YEDEK) return null;
  let o: unknown;
  try {
    o = JSON.parse(ham.replace(/^\uFEFF/, ""));
  } catch {
    return null;
  }
  if (!nesneMi(o) || o.uygulama !== "mantia" || !arada(o.surum, 1, YEDEK_SURUM) || !Array.isArray(o.defter) || !Array.isArray(o.kisiler)) return null;
  const y = suz(o, simdi);
  // Dolu bir dosyanın hiçbir satırı okunamıyorsa dosya bozuktur; boş yedek ise geçerlidir.
  return o.defter.length + o.kisiler.length > 0 && !y.defter.length && !y.kisiler.length ? null : y;
}

/** Yedeği var olanla kimliğe göre birleştirir. Telefondaki hiçbir kayıt silinmez ve değişmez; aynı kayıtta yalnız telefonda boş
 *  olan alan yedekten dolar. Yer sınırı aşılırsa yedeğin en yenileri sığdığı kadar eklenir, kalanı sigmayan'da sayılır. */
export function birlestir(var_: Yedek, gelen: Yedek, sinir: { kayit: number; kisi: number }) {
  const tamamla = <T extends { id: string }>(eski: T[], yeni: T[]): T[] => {
    const m = new Map(yeni.map((x) => [x.id, x]));
    return eski.map((x) => (m.has(x.id) ? { ...m.get(x.id)!, ...dolu(x) } : x));
  };
  const ekle = <T extends { id: string }>(eski: T[], yeni: T[], n: number): T[] => {
    const kimlikler = new Set(eski.map((x) => x.id));
    return yeni.filter((x) => !kimlikler.has(x.id)).slice(0, Math.max(0, n - eski.length));
  };
  const yeniden = [...gelen.defter].sort((a, b) => b.zaman - a.zaman);
  const kayitlar = ekle(var_.defter, yeniden, sinir.kayit);
  const kisiler = ekle(var_.kisiler, gelen.kisiler, sinir.kisi);
  const varKayit = new Set(var_.defter.map((x) => x.id));
  const varKisi = new Set(var_.kisiler.map((x) => x.id));
  return {
    defter: [...tamamla(var_.defter, gelen.defter), ...kayitlar].sort((a, b) => b.zaman - a.zaman),
    kisiler: [...tamamla(var_.kisiler, gelen.kisiler), ...kisiler],
    yeniKayit: kayitlar.length,
    yeniKisi: kisiler.length,
    sigmayan: gelen.defter.filter((x) => !varKayit.has(x.id)).length - kayitlar.length + gelen.kisiler.filter((x) => !varKisi.has(x.id)).length - kisiler.length,
  };
}
