import { dil, yerel } from "./dil";
import HAM from "./tarih-verisi.json";

// Android WebView (Chromium) yedi dilin takvim adlarını taşımaz, "M08 21, Fri" yazar. O dillerde kendi verimiz kullanılır
// (araclar/tarih-verisi.mjs üretir), ötekilerde sistemin biçimi.
interface TarihVerisi {
  adlar: string[][];
  kalip: Record<string, string>;
  yari?: string[];
}
const VERI = HAM as Record<string, TarihVerisi | undefined>;

/** Ayın ilk gününü sıra sayısıyla yazan diller ("1er avril", "1º aprile"); sistem oralarda da düz "1" yazar. */
const ILK_GUN: Record<string, string | undefined> = { fr: "1er", it: "1º", pt: "1º" };

export interface TarihBicimi {
  weekday?: "short" | "long";
  day?: "numeric";
  month?: "short" | "long";
  year?: "numeric";
}

/** Tarihi seçili dilde yazar. */
export function tarih(d: Date, b: TarihBicimi): string {
  const v = VERI[dil()];
  const kalip = v?.kalip[[b.weekday, b.day && "d", b.month, b.year && "y"].map((x) => x ?? "").join("-")];
  if (!v || !kalip) {
    const metin = d.toLocaleDateString(yerel(), b);
    const ilk = b.day && d.getDate() === 1 && ILK_GUN[dil()];
    return ilk ? metin.replace(/\b1\b/, ilk) : metin;
  }
  return kalip.replace(/\{([gaty])(\d*)\}/g, (_, ne: string, i: string) => {
    if (ne === "g") return v.adlar[+i][d.getDay()];
    if (ne === "a") return v.adlar[+i][d.getMonth()];
    return String(ne === "t" ? d.getDate() : d.getFullYear());
  });
}

/** Takvimin dar yerine sığan ay ve gün adı ("Dec", "Fri"); sondaki kısaltma noktası yazılmaz. */
const kisa = (d: Date, b: "month" | "weekday") => {
  const v = VERI[dil()];
  const ad = v ? v.adlar[b === "month" ? 1 : 0][b === "month" ? d.getMonth() : d.getDay()] : d.toLocaleDateString(yerel(), { [b]: "short" });
  return ad.replace(/^([^.]+)\.$/, "$1");
};
export const kisaAy = (d: Date): string => kisa(d, "month");
export const kisaGun = (d: Date): string => kisa(d, "weekday");

// Gün adını cümle içinde de büyük harfle yazan diller.
const BUYUK_GUN = new Set(["de", "el", "en", "fil", "id"]);

/** Listede büyük harfle duran gün adı ("Vendredi", "Çarşamba (gece, Rahu)") cümlenin içinde nasıl yazılıyorsa öyle. */
export const cumledeGun = (ad: string): string => (BUYUK_GUN.has(dil()) ? ad : ad[0].toLocaleLowerCase(yerel()) + ad.slice(1));

// Saatin iki haneyle yazıldığı diller ("00:58"). WebKit "numeric" istenince baştaki sıfırı atar, Chromium atmaz.
const IKI_HANE = new Set("da de et fr hr id it lt lv nb nl pl pt ro ru sl sr sv th tr uk".split(" "));

/** Saat ve dakika, seçili dilde ("6:30 PM", "18:30"). */
export function saatDakika(d: Date): string {
  const v = VERI[dil()];
  if (!v) return d.toLocaleTimeString(yerel(), { hour: IKI_HANE.has(dil()) ? "2-digit" : "numeric", minute: "2-digit" });
  const s = d.getHours();
  const dk = String(d.getMinutes()).padStart(2, "0");
  return v.yari ? `${s % 12 || 12}:${dk} ${v.yari[s < 12 ? 0 : 1]}` : `${s}:${dk}`;
}
