// İşaretler (24×24). Düğme işaretleri (geri, kapat, tamam…) fırçayla çizilmiş gibidir: ortası dolgun, uçları incelen darbeler.
// Geri kalanı canlı ekranın çizgi simgeleridir. Ekranlarda süs simge yoktur: okuma türleri Nesne ile, yazı düğmeleri yazıyla.

/** Fırça darbesi: başlangıç, büküm ve bitiş noktası; en: en kalın yeri. İki ucu incelir. */
const darbe = (x1: number, y1: number, bx: number, by: number, x2: number, y2: number, en = 2.5): string => {
  const u = Math.hypot(x2 - x1, y2 - y1) || 1;
  const [nx, ny] = [(-(y2 - y1) / u) * en, ((x2 - x1) / u) * en];
  const k = (v: number) => +v.toFixed(2);
  return `M${x1} ${y1}Q${k(bx + nx)} ${k(by + ny)} ${x2} ${y2}Q${k(bx - nx)} ${k(by - ny)} ${x1} ${y1}Z`;
};

type Parca = { f?: string; p?: string; r?: [number, number, number, number, number]; c?: [number, number, number]; e?: [number, number, number, number] };

export const SIMGELER = {
  geri: [{ f: darbe(3.5, 12, 12, 11.4, 21, 12.4) }, { f: darbe(3.2, 12.2, 6.6, 9.8, 10.6, 5) }, { f: darbe(3.2, 11.8, 6.6, 14, 10.8, 19) }],
  ileri: [{ f: darbe(3, 12.4, 12, 11.4, 20.5, 12) }, { f: darbe(20.8, 12.2, 17.4, 9.8, 13.4, 5) }, { f: darbe(20.8, 11.8, 17.4, 14, 13.2, 19) }],
  // Yerinde açılan her şeyin oku: düz ve belirgin.
  asagi: [{ p: "M4.8 8.7 12 15.9l7.2-7.2" }],
  mik: [{ r: [9, 3, 6, 11.5, 3] }, { p: "M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3" }],
  "mik-kapali": [{ r: [9, 3, 6, 11.5, 3] }, { p: "M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3M3.5 3.5l17 17" }],
  kapat: [{ f: darbe(5.5, 5.2, 12.6, 11.2, 18.8, 19) }, { f: darbe(18.6, 5.4, 11.4, 11.4, 5.2, 18.6) }],
  tamam: [{ f: darbe(4.2, 12.2, 7.6, 14.2, 9.8, 18.8, 2.9) }, { f: darbe(9.4, 18.8, 13, 10.6, 20.4, 4.8, 2.7) }],
  yakin: [{ c: [10.5, 10.5, 6.5] }, { p: "m15.5 15.5 5 5M10.5 8v5M8 10.5h5" }],
  saat: [{ c: [12, 12, 8.5] }, { p: "M12 7.5V12l3 2" }],
  kulak: [{ p: "M4.5 15.5V12a7.5 7.5 0 0 1 15 0v3.5" }, { r: [3.5, 14, 4, 6, 1.6] }, { r: [16.5, 14, 4, 6, 1.6] }],
  dur: [{ r: [7, 7, 10, 10, 2] }],
  cevir: [{ p: "M4 8.5h3l1.6-2.2h6.8L17 8.5h3V19H4z" }, { p: "M9.3 13.6a2.8 2.8 0 0 1 5-1.6M14.7 13a2.8 2.8 0 0 1-5 1.6" }],
  isik: [{ c: [12, 12, 4] }, { p: "M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" }],
  kamera: [{ r: [2.5, 6.5, 13.5, 11, 2] }, { p: "m16 10.5 5.5-3v9l-5.5-3" }],
  disari: [{ f: darbe(5.4, 18.8, 12.6, 12.2, 18.6, 5.2) }, { f: darbe(8.2, 6.4, 13.6, 4.9, 19, 5) }, { f: darbe(18.9, 5, 19, 10.4, 17.6, 16) }],
  devam: [{ p: "M8 5.5v13l10.5-6.5z" }],
  uyari: [{ p: "M10.3 4.2a2 2 0 0 1 3.4 0L22 18.3a1.8 1.8 0 0 1-1.6 2.7H3.6A1.8 1.8 0 0 1 2 18.3L10.3 4.2ZM12 9v5M12 17.4v.1" }],
  zamanlayici: [{ c: [12, 14, 8] }, { p: "M10 2h4M12 2v4M18 8l2-2M12 10v4l3 2" }],
  kalem: [{ p: "m15 5 4 4M4 20l4.5-1L21 6.5a1.4 1.4 0 0 0 0-2L19.5 3a1.4 1.4 0 0 0-2 0L5 15.5 4 20ZM4 22h16" }],
  yildiz: [{ p: "M12 3.6l2.55 5.2 5.75.84-4.15 4.05.98 5.72L12 16.72 6.87 19.4l.98-5.72L3.7 9.64l5.75-.84L12 3.6Z" }],
  ara: [{ f: "M10.4 3.2a7.2 7.2 0 1 1-.4 14.4A7.2 7.2 0 0 1 10.4 3.2Zm.4 1.5a5.9 5.9 0 1 0-.6 11.4 5.7 5.7 0 0 0 .6-11.4Z" }, { f: darbe(14.8, 14.8, 18.4, 17.8, 21.2, 21.4, 2.7) }],
  // Okuma türleri
  fincan: [{ p: "M4.5 8.5h11.5V13a5.75 5.75 0 0 1-11.5 0V8.5ZM16 10h1.6a2.6 2.6 0 0 1 0 5.2H15.4M2.5 20.5h16" }, { p: "M8.5 2.8c-.8 1 .8 2-.1 3M12 2.8c-.8 1 .8 2-.1 3" }],
  yaprak: [{ p: "M5 19C5 10.5 10.5 5 19.5 4.5 19 13.5 13.5 19 5 19ZM5 19l9-9M9.6 14.4v-3.6M12.6 11.4h3.4" }],
  kart: [{ r: [5.5, 2.5, 13, 19, 2] }, { p: "M12 7.6l1.2 2.5 2.7.4-2 1.9.5 2.7-2.4-1.3-2.4 1.3.5-2.7-2-1.9 2.7-.4Z" }],
  para: [{ c: [12, 12, 8.75] }, { r: [9.4, 9.4, 5.2, 5.2, 0.6] }],
  sohbet: [{ p: "M20 15a1.5 1.5 0 0 1-1.5 1.5H8.5L4.5 20V6a1.5 1.5 0 0 1 1.5-1.5h12.5A1.5 1.5 0 0 1 20 6Z" }, { p: "M8.5 9.5h7M8.5 12.5h4.5" }],
  el: [
    { p: "M8.6 13.2V5.6a1.45 1.45 0 0 1 2.9 0V11M11.5 10.6V4.4a1.45 1.45 0 0 1 2.9 0V11M14.4 11V6a1.45 1.45 0 0 1 2.9 0v5.6" },
    { p: "M17.3 8.9a1.45 1.45 0 0 1 2.9 0v5.6a6.5 6.5 0 0 1-6.5 6.5h-1.6a5 5 0 0 1-3.9-1.9l-3.4-4.3a1.55 1.55 0 0 1 2.4-1.95l1.4 1.75" },
    { p: "M11.2 13.4c.3 2.2 1.5 3.9 3.4 4.9" },
  ],
  sayi: [{ p: "M9.5 4 7.5 20M16.5 4l-2 16M4.5 9h15.5M4 15h15.5" }],
} satisfies Record<string, Parca[]>;

export type SimgeAdi = keyof typeof SIMGELER;

export type { Parca };
