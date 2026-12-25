// Ütü boncuğu deseni: fotoğraf telefonda kareye kırpılır, g × g boncuğa indirilir ve boncuk paletine
// eşlenir. Fotoğraf hiçbir yere gitmez; sunucuya yalnız desen (renk kimlikleri ve satırlar) gider, adımları
// sunucu yazar. Palet sunucudaki PIKSEL_PALET ile birebir aynıdır (kimlik ve renk).

import { gorselAc } from "../cekirdek/gorsel";
import type { KatalogPiksel, Piksel } from "./tipler";

export type PaletRengi = { id: string; hex: string; ad: string; en: string };

export const PALET: readonly PaletRengi[] = [
  { id: "beyaz", hex: "#F7F5EE", ad: "Beyaz", en: "White" },
  { id: "siyah", hex: "#1E1E1E", ad: "Siyah", en: "Black" },
  { id: "gri", hex: "#9C9C9C", ad: "Gri", en: "Grey" },
  { id: "kirmizi", hex: "#C8102E", ad: "Kırmızı", en: "Red" },
  { id: "pembe", hex: "#F49AC1", ad: "Pembe", en: "Pink" },
  { id: "turuncu", hex: "#F07D22", ad: "Turuncu", en: "Orange" },
  { id: "sari", hex: "#F7D117", ad: "Sarı", en: "Yellow" },
  { id: "acik-yesil", hex: "#7CC242", ad: "Açık yeşil", en: "Light green" },
  { id: "yesil", hex: "#2F8F46", ad: "Yeşil", en: "Green" },
  { id: "acik-mavi", hex: "#74B8E8", ad: "Açık mavi", en: "Light blue" },
  { id: "mavi", hex: "#1F5FAD", ad: "Mavi", en: "Blue" },
  { id: "mor", hex: "#7B4FA0", ad: "Mor", en: "Purple" },
  { id: "lila", hex: "#C7A8E0", ad: "Lila", en: "Lilac" },
  { id: "kahverengi", hex: "#7A4A2B", ad: "Kahverengi", en: "Brown" },
  { id: "bej", hex: "#D9C7A3", ad: "Bej", en: "Tan" },
  { id: "ten", hex: "#F3C9A0", ad: "Ten rengi", en: "Peach" },
];

export const HARF = "abcdefghijklmnop";
export const paletRengi = (id: string) => PALET.find((r) => r.id === id) ?? null;

// ---------- renk uzayı ----------
type Lab = [number, number, number];

function rgbLab(r: number, g: number, b: number): Lab {
  const d = (c: number) => {
    c /= 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  const R = d(r), G = d(g), B = d(b);
  const x = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047;
  const y = R * 0.2126 + G * 0.7152 + B * 0.0722;
  const z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883;
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const fx = f(x), fy = f(y), fz = f(z);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

const hexLab = (hex: string): Lab => rgbLab(parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16));
const PALET_LAB = PALET.map((r) => hexLab(r.hex));
const uzaklik = (a: Lab, b: Lab) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;

function enYakin(l: Lab, izinli: number[]): number {
  let en = izinli[0], d = Infinity;
  for (const i of izinli) {
    const x = uzaklik(l, PALET_LAB[i]);
    if (x < d) {
      d = x;
      en = i;
    }
  }
  return en;
}

/** Kare kırpılmış RGBA pikselleri (g × g) desene çevirir. Test edilebilsin diye tuvalden ayrıdır.
 *  enCokRenk: desende kullanılacak en çok renk (az renk = kolay dizim). arkaPlan: kenarın büyük kısmı tek renkse
 *  o renk boş bırakılır (boncuk dizilmez). */
export function desenCikar(veri: Uint8ClampedArray, g: number, enCokRenk = 8, arkaPlan = true): Piksel & { sayilar: number[]; toplam: number } {
  const n = g * g;
  const lab: Lab[] = new Array(n);
  const saydam: boolean[] = new Array(n);
  for (let i = 0; i < n; i++) {
    const o = i * 4;
    saydam[i] = veri[o + 3] < 128;
    lab[i] = rgbLab(veri[o], veri[o + 1], veri[o + 2]);
  }
  // 1) Bütün paletle ilk eşleme, en çok kullanılan renkler seçilir.
  const hepsi = PALET.map((_, i) => i);
  const ilk = lab.map((l) => enYakin(l, hepsi));
  // 2) Arka plan: kenar boncuklarının %55'inden fazlası aynı palet rengindeyse o renk boş sayılır.
  let bos = -1;
  if (arkaPlan) {
    const kenar: number[] = [];
    for (let k = 0; k < g; k++) kenar.push(ilk[k], ilk[(g - 1) * g + k], ilk[k * g], ilk[k * g + g - 1]);
    const say = new Map<number, number>();
    for (const c of kenar) say.set(c, (say.get(c) ?? 0) + 1);
    const [renk, adet] = [...say.entries()].sort((a, b) => b[1] - a[1])[0] ?? [-1, 0];
    if (adet / kenar.length > 0.55) bos = renk;
  }
  const doluMu = (i: number) => !saydam[i] && ilk[i] !== bos;
  const kullanim = new Map<number, number>();
  for (let i = 0; i < n; i++) if (doluMu(i)) kullanim.set(ilk[i], (kullanim.get(ilk[i]) ?? 0) + 1);
  // Arka plan seçimi neredeyse her şeyi boşalttıysa vazgeçilir (tek renkli fotoğraf).
  if (bos >= 0 && [...kullanim.values()].reduce((a, b) => a + b, 0) < n * 0.08) return desenCikar(veri, g, enCokRenk, false);
  const secilen = [...kullanim.entries()].sort((a, b) => b[1] - a[1]).slice(0, Math.max(1, Math.min(16, enCokRenk))).map(([i]) => i);
  // 3) Seçilen renklere yeniden eşleme ve sayım; renkler en çok kullanılandan aza sıralanır.
  const son = lab.map((l, i) => (doluMu(i) ? enYakin(l, secilen) : -1));
  const adet = new Map<number, number>();
  for (const c of son) if (c >= 0) adet.set(c, (adet.get(c) ?? 0) + 1);
  const sira = [...adet.entries()].sort((a, b) => b[1] - a[1]).map(([i]) => i);
  const harf = new Map(sira.map((p, k) => [p, HARF[k]]));
  const satirlar: string[] = [];
  for (let y = 0; y < g; y++) {
    let s = "";
    for (let x = 0; x < g; x++) {
      const c = son[y * g + x];
      s += c < 0 ? "." : harf.get(c)!;
    }
    satirlar.push(s);
  }
  const sayilar = sira.map((p) => adet.get(p)!);
  return { g, y: g, renkler: sira.map((i) => PALET[i].id), satirlar, sayilar, toplam: sayilar.reduce((a, b) => a + b, 0) };
}

/** Fotoğrafı ortadan kare kırpar ve g × g boncuğa indirir (her boncuk kendi alanının ortalaması).
 *  yakin: kırpılan karenin kısa kenara oranı (1 tam, 0.6 ortaya yakınlaşır; konu küçükse arka plan azalır). */
export async function fotodanDesen(dosya: Blob, g: number, enCokRenk = 8, yakin = 1): Promise<Piksel & { sayilar: number[]; toplam: number }> {
  const r = await gorselAc(dosya);
  try {
    const kenar = Math.min(r.g, r.y) * Math.min(1, Math.max(0.3, yakin));
    if (!kenar) throw new Error("bos resim");
    // Önce 8 kat büyük tuvale çizilir, sonra her boncuğun alanı ortalanır: tek adımda küçültmekten daha temiz renk.
    const k = 8;
    const tuval = document.createElement("canvas");
    tuval.width = tuval.height = g * k;
    const c = tuval.getContext("2d", { willReadFrequently: true });
    if (!c) throw new Error("tuval yok");
    c.imageSmoothingQuality = "high";
    c.drawImage(r.kaynak, (r.g - kenar) / 2, (r.y - kenar) / 2, kenar, kenar, 0, 0, g * k, g * k);
    const buyuk = c.getImageData(0, 0, g * k, g * k).data;
    const kucuk = new Uint8ClampedArray(g * g * 4);
    for (let y = 0; y < g; y++)
      for (let x = 0; x < g; x++) {
        let R = 0, G = 0, B = 0, A = 0;
        for (let dy = 0; dy < k; dy++)
          for (let dx = 0; dx < k; dx++) {
            const o = ((y * k + dy) * g * k + (x * k + dx)) * 4;
            R += buyuk[o];
            G += buyuk[o + 1];
            B += buyuk[o + 2];
            A += buyuk[o + 3];
          }
        const o = (y * g + x) * 4;
        const m = k * k;
        kucuk[o] = R / m;
        kucuk[o + 1] = G / m;
        kucuk[o + 2] = B / m;
        kucuk[o + 3] = A / m;
      }
    return desenCikar(kucuk, g, enCokRenk);
  } finally {
    r.kapat();
  }
}

/** Projelerim'e kaydedilen kapak her iki temada da aynı açık zemini kullanır. */
export function desenResmi(px: Piksel, boyut = 480): string | null {
  const t = document.createElement("canvas");
  t.width = t.height = boyut;
  const c = t.getContext("2d");
  if (!c) return null;
  const stil = getComputedStyle(document.documentElement);
  const yedek = stil.getPropertyValue("--boncuk-kapak-yedek").trim();
  c.fillStyle = stil.getPropertyValue("--boncuk-kapak-zemin").trim();
  c.fillRect(0, 0, boyut, boyut);
  const h = boyut / Math.max(px.g, px.y);
  px.satirlar.forEach((s, y) =>
    [...s].forEach((ch, x) => {
      const i = HARF.indexOf(ch);
      if (i < 0) return;
      c.fillStyle = paletRengi(px.renkler[i])?.hex ?? yedek;
      c.beginPath();
      c.arc(x * h + h / 2, y * h + h / 2, h * 0.46, 0, Math.PI * 2);
      c.fill();
    }),
  );
  return t.toDataURL("image/jpeg", 0.85);
}

/** Ekranda çizilecek biçim: iki desen biçimi de buna çevrilir. */
export type PikselGorunum = { g: number; y: number; satirlar: string[]; renkler: { harf: string; hex: string; ad: string; adet: number }[] };

export function pikselGorunum(px: Piksel | KatalogPiksel | undefined, en = false): PikselGorunum | null {
  if (!px || !Array.isArray(px.satirlar) || !px.satirlar.length) return null;
  const satirlar = px.satirlar.filter((s) => typeof s === "string");
  const g = Math.max(...satirlar.map((s) => s.length));
  const say = (h: string) => satirlar.join("").split(h).length - 1;
  let renkler: PikselGorunum["renkler"];
  if ("palet" in px && px.palet) {
    renkler = Object.entries(px.palet).map(([harf, r]) => ({ harf, hex: r.renk, ad: r.ad, adet: say(harf) }));
  } else if ("renkler" in px && Array.isArray(px.renkler)) {
    renkler = px.renkler.map((id, i) => {
      const r = paletRengi(id);
      return { harf: HARF[i], hex: r?.hex ?? "var(--soluk)", ad: r ? (en ? r.en : r.ad) : id, adet: say(HARF[i]) };
    });
  } else return null;
  return { g, y: satirlar.length, satirlar, renkler: renkler.filter((r) => r.adet > 0).sort((a, b) => b.adet - a.adet) };
}
