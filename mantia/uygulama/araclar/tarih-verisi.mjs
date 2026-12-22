// Android WebView'ın (Chromium) takvim verisi taşımadığı dillerin ay ve gün adları: "M08 21, Fri" yerine kendi yazımı.
// Veri Node'un tam ICU'sundan üretilir: node araclar/tarih-verisi.mjs
import { writeFileSync } from "node:fs";

const DILLER = ["az", "bs", "hy", "ka", "kk", "mk", "sq"];
const BICIMLER = [
  { weekday: "short", day: "numeric", month: "short" },
  { weekday: "long", day: "numeric", month: "long" },
  { day: "numeric", month: "long" },
  { day: "numeric", month: "long", year: "numeric" },
  { weekday: "long", day: "numeric", month: "long", year: "numeric" },
  { month: "long", year: "numeric" },
  { weekday: "long" },
];

const cikti = {};
for (const dil of DILLER) {
  const adlar = [];
  const sira = (liste) => {
    const j = JSON.stringify(liste);
    const i = adlar.findIndex((x) => JSON.stringify(x) === j);
    return i >= 0 ? i : adlar.push(liste) - 1;
  };
  const kalip = {};
  for (const b of BICIMLER) {
    const f = new Intl.DateTimeFormat(dil, b);
    const parca = (d, tur) => f.formatToParts(d).find((p) => p.type === tur)?.value;
    const yazilar = { day: "{t}", year: "{y}" };
    // 2 Ağustos 2026 pazar: hafta pazardan başlar (Date.getDay).
    if (b.weekday) yazilar.weekday = `{g${sira(Array.from({ length: 7 }, (_, i) => parca(new Date(2026, 7, 2 + i), "weekday")))}}`;
    if (b.month) yazilar.month = `{a${sira(Array.from({ length: 12 }, (_, i) => parca(new Date(2026, i, 21), "month")))}}`;
    // Anahtar src/dil/tarih.ts'teki ile aynı.
    kalip[[b.weekday, b.day && "d", b.month, b.year && "y"].map((x) => x ?? "").join("-")] = f
      .formatToParts(new Date(2026, 7, 21))
      .map((p) => yazilar[p.type] ?? p.value)
      .join("")
      .replace(/\u202f/g, " ");
  }
  const saat = new Intl.DateTimeFormat(dil, { hour: "numeric", minute: "2-digit" });
  const yari = [6, 18].map((s) => saat.formatToParts(new Date(2026, 7, 21, s, 5)).find((p) => p.type === "dayPeriod")?.value);
  cikti[dil] = { adlar, kalip, ...(yari[0] ? { yari } : {}) };
}
writeFileSync(new URL("../src/dil/tarih-verisi.json", import.meta.url), JSON.stringify(cikti, null, 1) + "\n");
