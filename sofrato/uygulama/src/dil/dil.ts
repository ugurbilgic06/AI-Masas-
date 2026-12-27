// Arayüz dili. Türkçe kaynak metin anahtardır (gettext düzeni): t("Şefle pişir") seçili dilin sözlüğünden gelir,
// sözlükte yoksa Türkçe kalır. Sözlükler src/diller/<kod>.json (sunucudaki toplu çeviri işi üretir; kaynak listesi
// src/diller/kaynak.json, `npm run metinler` çıkarır). Yalnız seçili dil yüklenir; dil değişince uygulama yeniden açılır,
// bu yüzden t() modül düzeyinde de güvenle çağrılır (main.ts sözlüğü uygulamadan önce yükler).

export type DilKodu = (typeof DILLER)[number]["kod"];

/** Desteklenen diller, kendi adlarıyla (Hesap'taki seçim listesi). */
export const DILLER = [
  { kod: "tr", ad: "Türkçe" },
  { kod: "en", ad: "English" },
  { kod: "de", ad: "Deutsch" },
  { kod: "fr", ad: "Français" },
  { kod: "es", ad: "Español" },
  { kod: "it", ad: "Italiano" },
  { kod: "pt", ad: "Português (Brasil)" },
  { kod: "nl", ad: "Nederlands" },
  { kod: "pl", ad: "Polski" },
  { kod: "ro", ad: "Română" },
  { kod: "ru", ad: "Русский" },
  { kod: "uk", ad: "Українська" },
  { kod: "ar", ad: "العربية" },
  { kod: "he", ad: "עברית" },
  { kod: "hi", ad: "हिन्दी" },
  { kod: "bn", ad: "বাংলা" },
  { kod: "ta", ad: "தமிழ்" },
  { kod: "te", ad: "తెలుగు" },
  { kod: "mr", ad: "मराठी" },
  { kod: "id", ad: "Bahasa Indonesia" },
  { kod: "ms", ad: "Bahasa Melayu" },
  { kod: "th", ad: "ไทย" },
  { kod: "vi", ad: "Tiếng Việt" },
  { kod: "ja", ad: "日本語" },
  { kod: "ko", ad: "한국어" },
  { kod: "zh", ad: "简体中文" },
  { kod: "zh-Hant", ad: "繁體中文" },
  { kod: "sv", ad: "Svenska" },
  { kod: "da", ad: "Dansk" },
  { kod: "nb", ad: "Norsk bokmål" },
  { kod: "fi", ad: "Suomi" },
  { kod: "el", ad: "Ελληνικά" },
  { kod: "cs", ad: "Čeština" },
  { kod: "sk", ad: "Slovenčina" },
  { kod: "hu", ad: "Magyar" },
  { kod: "hr", ad: "Hrvatski" },
  { kod: "bg", ad: "Български" },
  { kod: "sl", ad: "Slovenščina" },
  { kod: "ca", ad: "Català" },
  { kod: "az", ad: "Azərbaycan" },
  { kod: "fil", ad: "Filipino" },
] as const;

const KODLAR = new Set<string>(DILLER.map((d) => d.kod));
const SAGDAN = new Set(["ar", "he"]);

/** Cihaz dil etiketini (en-US, zh-TW, pt-PT, iw, no...) desteklenen koda çevirir; yoksa null. */
export function dilEslestir(etiket: string | null | undefined): DilKodu | null {
  if (!etiket) return null;
  const e = etiket.replace("_", "-");
  const [ana, ...gerisi] = e.split("-");
  const a = ana.toLowerCase();
  const b = gerisi.map((x) => x.toLowerCase());
  if (a === "zh") return b.some((x) => x === "hant" || x === "tw" || x === "hk" || x === "mo") ? "zh-Hant" : "zh";
  const takma: Record<string, string> = { iw: "he", in: "id", no: "nb", nn: "nb", tl: "fil" };
  const k = takma[a] ?? a;
  return KODLAR.has(k) ? (k as DilKodu) : null;
}

let kod: DilKodu = "tr";
let sozluk: Record<string, string | Record<string, string>> = {};
let cogul = new Intl.PluralRules("tr");

/** Seçili dilin kodu (tr, en, zh-Hant...). */
export const dil = (): DilKodu => kod;
/** Intl ve toLocale... işlevleri için yerel etiketi. */
export const yerel = (): string => (kod === "zh" ? "zh-Hans" : kod);
export const sagdanMi = (): boolean => SAGDAN.has(kod);
/** Türkçe mi (Türkçeye özgü kurallar: Dolap ekleri, ölçüler). */
export const turkceMi = (): boolean => kod === "tr";

/** "2–4" satır sonunda bölünmez: çizgiden sonra görünmez birleştirici (U+2060) girer. */
const aralik = (s: string): string => s.replace(/(\d)–(?=\d)/g, "$1–\u2060");

// Bengalce ve Marathi metinler, tarifler ve tarihler kendi rakamlarıyla yazılır (৫, ५): araya giren sayı da öyle yazılır.
const SIFIR: Record<string, number> = { bn: 0x9e6, mr: 0x966 };
const rakam = (x: string | number): string => {
  const s = String(x);
  const sifir = SIFIR[kod];
  return sifir && /^[\d:.,]+$/.test(s) ? s.replace(/\d/g, (r) => String.fromCharCode(sifir + Number(r))) : s;
};

/** Çoğul biçimini seçen sayı: ilk sayısal argüman ("{0} yarım kaldı: {1} adım daha" metninde {1}). */
const ilkSayi = (args: (string | number | null | undefined)[]): number => {
  const x = args.find((a) => a != null && a !== "" && Number.isFinite(Number(a)));
  return x == null ? Number.NaN : Number(x);
};

/** Kaynak metni seçili dile çevirir; {0}, {1} yerine argümanlar girer. Çoğul biçimini ilk sayısal argüman seçer. */
export function t(kaynak: string, ...args: (string | number | null | undefined)[]): string {
  const v = sozluk[kaynak];
  let s: string;
  if (v == null) s = kaynak;
  else if (typeof v === "string") s = v;
  else s = v[cogul.select(ilkSayi(args))] ?? v.other ?? kaynak;
  s = aralik(s);
  return args.length ? s.replace(/\{(\d+)\}/g, (m, i) => (args[+i] != null ? rakam(args[+i]!) : m)) : s;
}

/**
 * Çeviri listesine girer ama burada çevrilmez: veri değeri (seviye, alerjen, tercih) Türkçe kalır, sunucuya ve
 * kayda Türkçe gider; ekranda t(deger) ile yazılır.
 */
export const m = <T extends string>(s: T): T => s;

/** Sayılı metin: çoğul biçimi `sayi`ya göre seçilir, {0} yerine `gorunen` yazılır ("1½ cups", "½ cup"). */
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
  return kalin(t(kaynak, ...args));
}

/** Çevrilmiş bir yazıyı {@html} için kaçışlar; yalnız <b> ve </b> kalır. */
export function kalin(yazi: string): string {
  const s = yazi.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  return s.replace(/&lt;(\/?)b&gt;/g, "<$1b>");
}

const SOZLUKLER = import.meta.glob<{ default: Record<string, string | Record<string, string>> }>("../diller/*.json");

/** Kayıtlı seçim, yoksa cihazın dili, yoksa İngilizce (Türkçe cihazda Türkçe). */
export function dilSecimi(): DilKodu {
  try {
    const k = JSON.parse(localStorage.getItem("sofrato") ?? "{}")?.ayar?.dil;
    if (typeof k === "string" && KODLAR.has(k)) return k as DilKodu;
  } catch {
    /* bozuk kayıt: cihaz dili */
  }
  const cihaz = typeof navigator !== "undefined" ? [...(navigator.languages ?? []), navigator.language] : [];
  for (const e of cihaz) {
    const k = dilEslestir(e);
    if (k) return k;
  }
  return "en";
}

/** Uygulama açılmadan önce bir kez: seçili dilin sözlüğünü yükler, belgenin dilini ve yönünü ayarlar. */
export async function dilHazirla(secim: DilKodu = dilSecimi()): Promise<void> {
  kod = secim;
  sozluk = {};
  if (kod !== "tr") {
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
  cogul = new Intl.PluralRules(k === "zh" ? "zh-Hans" : k);
}
