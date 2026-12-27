import { dil, yerel } from "./dil";

// Tarih, sayı ve liste yazımı. Android WebView (Chromium) Azerbaycancanın yerel verisini taşımaz: "21 dek, cümə"
// yerine "M12 21, Fri" yazar. O dilin yazımı (CLDR) buradadır; öteki dillerde sistemin biçimi kullanılır.
const GUN = ["bazar", "bazar ertəsi", "çərşənbə axşamı", "çərşənbə", "cümə axşamı", "cümə", "şənbə"];
const GUN_KISA = ["B.", "B.E.", "Ç.A.", "Ç.", "C.A.", "C.", "Ş."];
const AY = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avqust", "sentyabr", "oktyabr", "noyabr", "dekabr"];
const AY_KISA = ["yan", "fev", "mar", "apr", "may", "iyn", "iyl", "avq", "sen", "okt", "noy", "dek"];
const azMi = () => dil() === "az";
const iki = (n: number) => String(n).padStart(2, "0");

function azTarih(d: Date, b: Intl.DateTimeFormatOptions): string {
  const gunAdi = b.weekday && (b.weekday === "short" ? GUN_KISA : GUN)[d.getDay()];
  if (!b.month) return gunAdi ?? `${iki(d.getDate())}.${iki(d.getMonth() + 1)}.${d.getFullYear()}`;
  const ay = (b.month === "short" ? AY_KISA : AY)[d.getMonth()];
  const tarih = [b.day && d.getDate(), ay, b.year && d.getFullYear()].filter(Boolean).join(" ");
  return [gunAdi ? `${tarih}, ${gunAdi}` : tarih, b.hour && `${iki(d.getHours())}:${iki(d.getMinutes())}`].filter(Boolean).join(" ");
}

/** Seçili dilin tarih yazıcısı: gün adı, "21 Ara", "Aralık 2026"; seçenek verilmezse sayılarla. */
export function tarihBicimi(b: Intl.DateTimeFormatOptions = {}): (d: Date | number) => string {
  if (azMi()) return (d) => azTarih(new Date(d), b);
  const f = new Intl.DateTimeFormat(yerel(), b);
  return (d) => f.format(d);
}

/** İki gün arası: "21–27 Ara", "30 Kas – 6 Ara". */
export function gunAraligi(a: Date, b: Date, ay: "short" | "long" = "short"): string {
  const bicim: Intl.DateTimeFormatOptions = { day: "numeric", month: ay };
  const yaz = tarihBicimi(bicim);
  if (azMi() && a.getMonth() === b.getMonth()) return `${a.getDate()}–${yaz(b)}`;
  try {
    if (!azMi()) return new Intl.DateTimeFormat(yerel(), bicim).formatRange(a, b);
  } catch {
    /* formatRange yok: iki uç ayrı yazılır */
  }
  return `${yaz(a)} – ${yaz(b)}`;
}

/** "bugün", "dün", "3 gün önce". */
export function gunOnce(n: number): string {
  if (azMi()) return n === 0 ? "bu gün" : n === 1 ? "dünən" : `${n} gün öncə`;
  return new Intl.RelativeTimeFormat(dil(), { numeric: "auto" }).format(-n, "day");
}

/** "süt", "süt ve yumurta", "süt, yumurta ve gluten" (seçili dilin bağlacıyla). */
export function listeYaz(x: string[]): string {
  if (azMi() && x.length > 1) return `${x.slice(0, -1).join(", ")} və ${x[x.length - 1]}`;
  try {
    return new Intl.ListFormat(yerel(), { style: "long", type: "conjunction" }).format(x);
  } catch {
    return x.join(", ");
  }
}

/** Sayı yazımı için yerel: Azerbaycancanın ayraçları Türkçeninkiyle aynıdır. */
export const sayiYereli = (): string => (azMi() ? "tr" : yerel());
