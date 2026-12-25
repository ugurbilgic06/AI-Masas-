// Tek çizgi kalınlığında simge seti ve örgü şeması işaretleri. Emoji kullanılmaz.

type Parca = { p?: string; r?: [number, number, number, number, number]; c?: [number, number, number]; e?: [number, number, number, number] };

// Ana ekran ve paylaşım kartındaki ip, 42 × 35.
export const MARKA_IPI = "M2 24C9 29 18 25 22 17C27 7 22 3 17 6C10 10 9 25 18 28C26 31 34 20 34 13C34 7 29 6 25 10C19 16 21 26 29 27C34 28 38 25 40 22M3 17C5 12 10 11 14 15";

export const SIMGELER = {
  geri: [{ p: "M14.5 5.5 8 12l6.5 6.5" }],
  ileri: [{ p: "M4.5 12h15M13.5 6l6 6-6 6" }],
  sag: [{ p: "m9.5 5.5 6.5 6.5-6.5 6.5" }],
  mik: [{ r: [9, 3, 6, 11.5, 3] }, { p: "M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3" }],
  "mik-kapali": [{ r: [9, 3, 6, 11.5, 3] }, { p: "M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3M3.5 3.5l17 17" }],
  kapat: [{ p: "m6.5 6.5 11 11M17.5 6.5l-11 11" }],
  tamam: [{ p: "m5 12.5 4.5 4.5L19 7.5" }],
  yakin: [{ c: [10.5, 10.5, 6.5] }, { p: "m15.5 15.5 5 5M10.5 8v5M8 10.5h5" }],
  liste: [{ p: "M9 6.5h11M9 12h11M9 17.5h11" }, { c: [4.6, 6.5, 0.9] }, { c: [4.6, 12, 0.9] }, { c: [4.6, 17.5, 0.9] }],
  ayar: [{ p: "M4 7.5h9.5M18.5 7.5H20M4 16.5h3.5M12.5 16.5H20" }, { c: [16, 7.5, 2.3] }, { c: [10, 16.5, 2.3] }],
  saat: [{ c: [12, 12, 8.5] }, { p: "M12 7.5V12l3 2" }],
  dur: [{ r: [7, 7, 10, 10, 2] }],
  cevir: [{ p: "M4 8.5h3l1.6-2.2h6.8L17 8.5h3V19H4z" }, { p: "M9.3 13.6a2.8 2.8 0 0 1 5-1.6M14.7 13a2.8 2.8 0 0 1-5 1.6" }],
  isik: [{ c: [12, 12, 4] }, { p: "M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" }],
  ses: [{ p: "M4 10v4M8 7v10M12 4.5v15M16 7v10M20 10v4" }],
  bayrak: [{ p: "M5.5 21V4M5.5 4.5h11l-2.2 3.8 2.2 3.7h-11" }],
  disari: [{ p: "M13.5 5.5H18.5V10.5M18.5 5.5l-8 8M16.5 13.5v5h-11v-11h5" }],
  devam: [{ p: "M8 5.5v13l10.5-6.5z" }],
  foto: [{ p: "M4 8.5h3l1.6-2.2h6.8L17 8.5h3V19H4z" }, { c: [12, 13.6, 3.1] }],
  paylas: [{ p: "M12 14.5V3.5M7.5 8 12 3.5 16.5 8" }, { p: "M8.5 10.5H6v10h12v-10h-2.5" }],
  izgara: [{ r: [4, 4, 6.5, 6.5, 1.2] }, { r: [13.5, 4, 6.5, 6.5, 1.2] }, { r: [4, 13.5, 6.5, 6.5, 1.2] }, { r: [13.5, 13.5, 6.5, 6.5, 1.2] }],
  klasor: [{ p: "M3.5 6h6l2 2.5h9V19h-17z" }],
  kaydet: [{ p: "M6.5 3.5h11v17l-5.5-4-5.5 4z" }],
  kaydedildi: [{ p: "M6.5 3.5h11v17l-5.5-4-5.5 4z" }, { p: "m9.3 9.6 2 2 3.6-3.6" }],
  galeri: [{ r: [3.5, 4.5, 17, 15, 2] }, { c: [9, 10, 1.8] }, { p: "m3.5 17 5-4.5 4 3.5 3-2.5 5 4" }],
  kilit: [{ r: [5, 10.5, 14, 10, 2] }, { p: "M8 10.5V8a4 4 0 0 1 8 0v2.5" }],
  piksel: [{ r: [4, 4, 16, 16, 1] }, { p: "M4 9.3h16M4 14.7h16M9.3 4v16M14.7 4v16" }],
  // 2.1 Ölçüden kalıp: kâğıt kalıp parçası (kesik dikiş çizgisi) ve mezura
  // Portresi henüz olmayan hoca
  kisi: [{ c: [12, 8.5, 3.8] }, { p: "M5 20a7 7 0 0 1 14 0" }],
  kalip: [{ p: "M6 3.5h6.5l5.5 5.5v11.5H6z" }, { p: "M12.5 3.5V9H18" }, { p: "M9 12.5h6M9 16h4" }],
  mezura: [{ c: [9.5, 11, 6] }, { c: [9.5, 11, 1.6] }, { p: "M15.5 11v6.5h5M17.5 15v2.5M19.5 15v2.5" }],
} satisfies Record<string, Parca[]>;

export type SimgeAdi = keyof typeof SIMGELER;

// Örgü şeması: tığda uluslararası işaretler, şişte düz (|) ve ters (–).
export const ISARETLER = {
  zincir: [{ e: [10, 10, 6.5, 3.5] }],
  sik: [{ p: "m5 5 10 10M15 5 5 15" }],
  artir: [{ p: "M3.5 4 10 17l6.5-13" }, { p: "m4.6 9.6 2.8-1.4M12.6 8.2l2.8 1.4" }],
  eksilt: [{ p: "M3.5 16 10 3l6.5 13" }],
  cubuk: [{ p: "M5 3h10M10 3v14.5M7 11.5l6-3" }],
  duz: [{ p: "M10 3.5v13" }],
  ters: [{ p: "M4 10h12" }],
} satisfies Record<string, Parca[]>;

export const ISARET_ADI: Record<keyof typeof ISARETLER, string> = {
  zincir: "zincir",
  sik: "sık iğne",
  artir: "arttırma",
  eksilt: "eksiltme",
  cubuk: "çubuk",
  duz: "düz ilmek",
  ters: "ters ilmek",
};

export type { Parca };
