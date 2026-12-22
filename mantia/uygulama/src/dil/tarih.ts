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
  if (!v || !kalip) return d.toLocaleDateString(yerel(), b);
  return kalip.replace(/\{([gaty])(\d*)\}/g, (_, ne: string, i: string) => {
    if (ne === "g") return v.adlar[+i][d.getDay()];
    if (ne === "a") return v.adlar[+i][d.getMonth()];
    return String(ne === "t" ? d.getDate() : d.getFullYear());
  });
}

/** Saat ve dakika, seçili dilde ("6:30 PM", "18:30"). */
export function saatDakika(d: Date): string {
  const v = VERI[dil()];
  if (!v) return d.toLocaleTimeString(yerel(), { hour: "numeric", minute: "2-digit" });
  const s = d.getHours();
  const dk = String(d.getMinutes()).padStart(2, "0");
  return v.yari ? `${s % 12 || 12}:${dk} ${v.yari[s < 12 ? 0 : 1]}` : `${s}:${dk}`;
}
