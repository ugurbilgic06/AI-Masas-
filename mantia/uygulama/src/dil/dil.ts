// Arayüz dili. İngilizce kaynak metin anahtardır (gettext düzeni): t("Start a reading") seçili dilin sözlüğünden
// gelir, sözlükte yoksa İngilizce kalır. Sözlükler src/diller/<kod>.json (sunucudaki toplu çeviri işi üretir;
// kaynak listesi src/diller/kaynak.json, `npm run metinler` çıkarır). Yalnız seçili dil yüklenir; dil değişince
// uygulama yeniden açılır, bu yüzden t() modül düzeyinde de güvenle çağrılır (main.ts sözlüğü önce yükler).
// Türkçe arayüz yurt dışındaki Türkçe konuşanlar için var (Mirac 21 Ara 12.25). Türkiye'de falcılık suç (677 sayılı
// kanun): uygulama orada yayınlanmaz, sunucu Türkiye'den gelen bağlantıyı kapalı ülke sayar.

export type DilKodu = (typeof DILLER)[number]["kod"];

/** Desteklenebilecek diller, kendi adlarıyla. Seçim listesinde yalnız sözlüğü olanlar görünür (dilSecenekleri).
 *  Sunucunun çevirdiği her dil burada olmalı (test/dil.test.ts denetler), yoksa o dilin sözlüğü hiç görünmez. */
export const DILLER = [
  { kod: "en", ad: "English" },
  { kod: "de", ad: "Deutsch" },
  { kod: "fr", ad: "Français" },
  { kod: "es", ad: "Español" },
  { kod: "it", ad: "Italiano" },
  { kod: "pt", ad: "Português (Brasil)" },
  { kod: "nl", ad: "Nederlands" },
  { kod: "pl", ad: "Polski" },
  { kod: "ro", ad: "Română" },
  { kod: "tr", ad: "Türkçe" },
  { kod: "az", ad: "Azərbaycan dili" },
  { kod: "kk", ad: "Қазақ тілі" },
  { kod: "ru", ad: "Русский" },
  { kod: "uk", ad: "Українська" },
  { kod: "he", ad: "עברית" },
  { kod: "hi", ad: "हिन्दी" },
  { kod: "bn", ad: "বাংলা" },
  { kod: "ta", ad: "தமிழ்" },
  { kod: "te", ad: "తెలుగు" },
  { kod: "mr", ad: "मराठी" },
  { kod: "id", ad: "Bahasa Indonesia" },
  { kod: "th", ad: "ไทย" },
  { kod: "ja", ad: "日本語" },
  { kod: "ko", ad: "한국어" },
  { kod: "zh-Hant", ad: "繁體中文" },
  { kod: "sv", ad: "Svenska" },
  { kod: "da", ad: "Dansk" },
  { kod: "nb", ad: "Norsk bokmål" },
  { kod: "fi", ad: "Suomi" },
  { kod: "et", ad: "Eesti" },
  { kod: "lv", ad: "Latviešu" },
  { kod: "lt", ad: "Lietuvių" },
  { kod: "el", ad: "Ελληνικά" },
  { kod: "hy", ad: "Հայերեն" },
  { kod: "ka", ad: "ქართული" },
  { kod: "sr", ad: "Srpski" },
  { kod: "mk", ad: "Македонски" },
  { kod: "sq", ad: "Shqip" },
  { kod: "cs", ad: "Čeština" },
  { kod: "sk", ad: "Slovenčina" },
  { kod: "hu", ad: "Magyar" },
  { kod: "hr", ad: "Hrvatski" },
  { kod: "bs", ad: "Bosanski" },
  { kod: "bg", ad: "Български" },
  { kod: "sl", ad: "Slovenščina" },
  { kod: "ca", ad: "Català" },
  { kod: "fil", ad: "Filipino" },
] as const;

const KODLAR = new Set<string>(DILLER.map((d) => d.kod));
const SAGDAN = new Set(["he"]);

/** Cihaz dil etiketini (en-US, zh-TW, pt-PT, iw, no...) desteklenen koda çevirir; yoksa null. */
export function dilEslestir(etiket: string | null | undefined): DilKodu | null {
  if (!etiket) return null;
  const e = etiket.replace("_", "-");
  const [ana, ...gerisi] = e.split("-");
  const a = ana.toLowerCase();
  const b = gerisi.map((x) => x.toLowerCase());
  if (a === "zh") return b.some((x) => x === "hant" || x === "tw") ? "zh-Hant" : null;
  const takma: Record<string, string> = { iw: "he", in: "id", no: "nb", nn: "nb", tl: "fil" };
  const k = takma[a] ?? a;
  return KODLAR.has(k) ? (k as DilKodu) : null;
}

let kod: DilKodu = "en";
let sozluk: Record<string, string | Record<string, string>> = {};
let cogul = new Intl.PluralRules("en");

/** Seçili dilin kodu (en, de, zh-Hant...). */
export const dil = (): DilKodu => kod;
/** Intl ve toLocale... işlevleri için yerel etiketi. */
export const yerel = (): string => kod;
/** Cümle içinde küçük harfle yazılan çeviri ("trine", "water"). Almancada adlar büyük harfle başlar, olduğu gibi kalır. */
export const kucuk = (s: string): string => (kod === "de" ? s : s.toLocaleLowerCase(kod));
export const sagdanMi = (): boolean => SAGDAN.has(kod);

/** Kaynak metni seçili dile çevirir; {0}, {1} yerine argümanlar girer. Sayı alan metinlerde ilk argüman sayıdır. */
export function t(kaynak: string, ...args: (string | number | null | undefined)[]): string {
  const v = sozluk[kaynak];
  let s: string;
  if (v == null) s = kaynak;
  else if (typeof v === "string") s = v;
  else s = v[cogul.select(Number(args[0]))] ?? v.other ?? kaynak;
  return args.length ? s.replace(/\{(\d+)\}/g, (m, i) => (args[+i] != null ? String(args[+i]) : m)) : s;
}

/** Çeviri listesine girer ama burada çevrilmez: veri değeri İngilizce kalır, ekranda t(deger) ile yazılır. */
export const m = <T extends string>(s: T): T => s;

/** Sayılı metin: çoğul biçimi `sayi`ya göre seçilir, {0} yerine `gorunen` yazılır ("1 minute", "5 minutes"). */
export function tn(kaynak: string, sayi: number, gorunen: string): string {
  const v = sozluk[kaynak];
  let s: string;
  if (v == null) s = kaynak;
  else if (typeof v === "string") s = v;
  else s = v[cogul.select(sayi)] ?? v.other ?? kaynak;
  return s.replace(/\{0\}/g, gorunen);
}

/** {@html} için: çeviriyi kaçışlar, yalnız <b> ve </b> etiketlerini bırakır (çeviri modelden gelir, güvenilmez). */
export function tb(kaynak: string, ...args: (string | number | null | undefined)[]): string {
  const s = t(kaynak, ...args)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
  return s.replace(/&lt;(\/?)b&gt;/g, "<$1b>");
}

const SOZLUKLER = import.meta.glob<{ default: Record<string, string | Record<string, string>> }>(["../diller/*.json", "!../diller/kaynak.json"]);

/** Sözlüğü uygulamayla gelen diller (seçim listesi): İngilizce hep var. */
export const dilSecenekleri = () => DILLER.filter((d) => d.kod === "en" || `../diller/${d.kod}.json` in SOZLUKLER);

/** Kayıtlı seçim, yoksa sözlüğü olan cihaz dili, yoksa İngilizce. */
export function dilSecimi(): DilKodu {
  try {
    const k = JSON.parse(localStorage.getItem("mantia") ?? "{}")?.ayar?.dil;
    if (typeof k === "string" && KODLAR.has(k)) return k as DilKodu;
  } catch {
    /* bozuk kayıt: cihaz dili */
  }
  const cihaz = typeof navigator !== "undefined" ? [...(navigator.languages ?? []), navigator.language] : [];
  for (const e of cihaz) {
    const k = dilEslestir(e);
    if (k && (k === "en" || `../diller/${k}.json` in SOZLUKLER)) return k;
  }
  return "en";
}

/** Uygulama açılmadan önce bir kez: seçili dilin sözlüğünü yükler, belgenin dilini ve yönünü ayarlar. */
export async function dilHazirla(secim: DilKodu = dilSecimi()): Promise<void> {
  kod = secim;
  sozluk = {};
  if (kod !== "en") {
    const yukle = SOZLUKLER[`../diller/${kod}.json`];
    if (yukle) sozluk = (await yukle()).default ?? {};
  }
  try {
    cogul = new Intl.PluralRules(yerel());
  } catch {
    cogul = new Intl.PluralRules("en");
  }
  if (typeof document !== "undefined") {
    document.documentElement.lang = yerel();
    document.documentElement.dir = sagdanMi() ? "rtl" : "ltr";
  }
}

/** Testler için: sözlüğü doğrudan kurar. */
export function dilKur(k: DilKodu, s: Record<string, string | Record<string, string>>): void {
  kod = k;
  sozluk = s;
  cogul = new Intl.PluralRules(k);
}
