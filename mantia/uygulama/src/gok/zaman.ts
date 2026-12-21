// Yerel saat ↔ UTC. Doğum anı kullanıcının yazdığı yerel saattir; o yerin o tarihteki saat dilimi farkı
// (yaz saati ve tarihî değişiklikler dahil) telefonun IANA saat dilimi verisinden (Intl) okunur.

const bicimciler = new Map<string, Intl.DateTimeFormat>();
function bicimci(tz: string): Intl.DateTimeFormat {
  let f = bicimciler.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      era: "short",
    });
    bicimciler.set(tz, f);
  }
  return f;
}

/** Saat dilimi geçerli mi (telefonun verisinde var mı). */
export function tzGecerli(tz: string): boolean {
  try {
    bicimci(tz);
    return true;
  } catch {
    return false;
  }
}

/** Verilen UTC anında saat diliminin UTC'den farkı (ms; doğuda artı). */
export function tzFarkiMs(tz: string, utcMs: number): number {
  const p: Record<string, string> = {};
  for (const x of bicimci(tz).formatToParts(new Date(utcMs))) p[x.type] = x.value;
  let yil = +p.year;
  if (p.era === "BC" || p.era === "B") yil = 1 - yil;
  const yerel = Date.UTC(yil, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second);
  return yerel - Math.floor(utcMs / 1000) * 1000;
}

/** Yerel tarih (YYYY-AA-GG) ve saatten (SS:DD) UTC anı. Yaz saati geçişinde var olmayan saat ileri kayar,
 *  iki kez yaşanan saatte ilki seçilir. */
export function yereldenUtc(tarih: string, saat: string, tz: string): Date {
  const [y, a, g] = tarih.split("-").map(Number);
  const [s, d] = (saat || "12:00").split(":").map(Number);
  const yerel = Date.UTC(y, a - 1, g, s || 0, d || 0);
  // Date.UTC 0-99 yıllarını 1900'e kaydırır; doğum yılları için sorun değil ama yine de düzelt.
  const duz = y < 100 ? new Date(yerel).setUTCFullYear(y) : yerel;
  let utc = duz - tzFarkiMs(tz, duz);
  utc = duz - tzFarkiMs(tz, utc);
  return new Date(utc);
}

/** UTC anını o saat dilimindeki yerel parçalara çevirir. */
export function utcdenYerel(an: Date, tz: string): { yil: number; ay: number; gun: number; saat: number; dakika: number; haftaGunu: number } {
  const y = new Date(an.getTime() + tzFarkiMs(tz, an.getTime()));
  return { yil: y.getUTCFullYear(), ay: y.getUTCMonth() + 1, gun: y.getUTCDate(), saat: y.getUTCHours(), dakika: y.getUTCMinutes(), haftaGunu: y.getUTCDay() };
}

/** Takvim gününün Julius gün numarası (öğlen başlayan gün; Gregoryen takvim). */
export function julyenGunNo(yil: number, ay: number, gun: number): number {
  const a = Math.floor((14 - ay) / 12);
  const y = yil + 4800 - a;
  const m = ay + 12 * a - 3;
  return gun + Math.floor((153 * m + 2) / 5) + 365 * y + Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) - 32045;
}

/** YYYY-AA-GG biçimi. */
export const isoTarih = (yil: number, ay: number, gun: number) => `${String(yil).padStart(4, "0")}-${String(ay).padStart(2, "0")}-${String(gun).padStart(2, "0")}`;

/** "1990-07-14" → parçalar; bozuksa null. */
export function tarihCoz(t: string): { yil: number; ay: number; gun: number } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t || "");
  if (!m) return null;
  const yil = +m[1], ay = +m[2], gun = +m[3];
  if (ay < 1 || ay > 12 || gun < 1 || gun > 31) return null;
  const d = new Date(Date.UTC(yil, ay - 1, gun));
  if (d.getUTCMonth() !== ay - 1) return null;
  return { yil, ay, gun };
}

/** "07:45" → dakika; bozuksa null. */
export function saatCoz(s: string): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(s || "");
  if (!m) return null;
  const sa = +m[1], dk = +m[2];
  return sa < 24 && dk < 60 ? sa * 60 + dk : null;
}
