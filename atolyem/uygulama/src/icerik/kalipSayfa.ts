// Kalıbın gerçek ölçüde basılacak sayfaları: kapak (deneme karesi, parça listesi, birleştirme) ve her parçanın
// A4 ya da Letter karoları. Plan saf hesaptır (denenebilir); çizim tarayıcıda tuvalle yapılır, PDF'e JPEG olarak girer.

import { t, tn } from "../cekirdek/dil";
import { pdfYap, type PdfSayfa } from "../cekirdek/pdf";
import { kalipTanimi, olcuYaz, yol, type Birim, type Kalip, type Nokta, type Parca } from "./kalip";

export type KagitBoyu = "A4" | "Letter";
export const KAGIT: Record<KagitBoyu, { en: number; boy: number }> = {
  A4: { en: 21, boy: 29.7 },
  Letter: { en: 21.59, boy: 27.94 },
};
/** Sayfa kenar boşluğu (cm): ev yazıcıları kenara kadar basamaz. */
export const KENAR = 1;
/** Parçanın çevresinde etiket ve çentik payı (cm). */
const DOLGU = 1.5;

export type Karo = {
  parca: string;
  satir: number;
  sutun: number;
  satirSay: number;
  sutunSay: number;
  yatay: boolean;
  /** Karonun parça koordinatındaki sol üst köşesi (cm). */
  x: number;
  y: number;
  /** Basılabilir alanın eni ve boyu (cm). */
  en: number;
  boy: number;
  kod: string;
};

/** Parça üstündeki yazıların yeri (parça koordinatı, cm). Hiçbiri karo sınırına düşmez, birbirine binmez. */
export type ParcaYerlesimi = {
  /** Etiket bloğunun ortası. */
  etiket: Nokta;
  /** Etiket bloğunun kutusu (denemeler ve çakışma denetimi için). */
  etiketKutusu: Dik;
  /** "KUMAŞ KATI" yazısının ortası (y); yalnız kumaş katına konan parçada. */
  katY?: number;
  /** "DÜZ BOY" yazısının ortası (okun üstünde) ve okun hangi yanında olduğu: -1 sol ya da üst, 1 sağ ya da alt. */
  boyYazi: Nokta;
  boyYan: -1 | 1;
  /** Çentik yazısı noktanın sağında mı solunda mı. */
  centik: ("sag" | "sol")[];
  /** Kıvırma çizgisi yazısının sağ ucu (x). */
  cizgiX: number[];
};

export type SayfaPlani = {
  kagit: KagitBoyu;
  karolar: Karo[];
  yer: Record<string, ParcaYerlesimi>;
};

/** Yazı eni ölçer (cm). Tarayıcıda tuvalle ölçülür; denemelerde tahmin kullanılır. */
export type Olcer = (s: string, boyut: number, kalin?: boolean) => number;

/** Tuval yokken yazı eni tahmini: Archivo için biraz geniş tutulur. */
export const tahminiEn: Olcer = (s, boyut, kalin) => {
  let w = 0;
  for (const ch of s) {
    if (ch === " ") w += 0.28;
    else if (/[A-ZÇĞİÖŞÜ]/.test(ch)) w += 0.7;
    else if (/[0-9]/.test(ch)) w += 0.6;
    else if (/[.,·:;'’]/.test(ch)) w += 0.3;
    else w += 0.55;
  }
  return w * boyut * (kalin ? 1.06 : 1);
};

export type EtiketSatiri = { metin: string; boyut: number; kalin?: boolean; ikincil?: boolean; dy: number };

/** Parça etiketi: satırlar ve etiket ortasına göre taban çizgileri (cm). Ölçüler ikişerli satırlara bölünür. */
export function etiketSatirlari(k: Kalip, p: Parca, birim: Birim, yerel: string): EtiketSatiri[] {
  const olcu = kalipTanimi(k.tur).olculer.map((o) => `${o.ad} ${olcuYaz(k.olculer[o.id], birim, yerel)}`);
  const satirlar: Omit<EtiketSatiri, "dy">[] = [
    { metin: p.ad, boyut: 0.85, kalin: true },
    { metin: p.kat ? tn(p.adet, "{n} adet kes, kumaş katına") : tn(p.adet, "{n} adet kes"), boyut: 0.45 },
    { metin: k.ad, boyut: 0.38, ikincil: true },
  ];
  for (let i = 0; i < olcu.length; i += 2) satirlar.push({ metin: olcu.slice(i, i + 2).join(" · "), boyut: 0.33, ikincil: true });
  satirlar.push({ metin: t("Dikiş payı dahil"), boyut: 0.33, ikincil: true });
  let y = 0;
  const sonuc = satirlar.map((s, i) => {
    if (i > 0) y += s.boyut * 1.6 + (i === 1 ? 0.2 : 0);
    return { ...s, dy: y };
  });
  // Blok dikeyde ortalanır: üstte başlığın büyük harfi, altta son satırın inen harfleri.
  const ust = -0.75 * satirlar[0].boyut;
  const alt = y + 0.25 * satirlar[satirlar.length - 1].boyut;
  const kay = -(ust + alt) / 2;
  return sonuc.map((s) => ({ ...s, dy: s.dy + kay }));
}

export type Dik = { x0: number; y0: number; x1: number; y1: number };

const genislet = (r: Dik, d: number): Dik => ({ x0: r.x0 - d, y0: r.y0 - d, x1: r.x1 + d, y1: r.y1 + d });
export const ortusur = (a: Dik, b: Dik) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

/** Doğru parçası dikdörtgene değiyor mu (Liang-Barsky). */
function dogruDeger(a: Nokta, b: Nokta, r: Dik): boolean {
  let t0 = 0;
  let t1 = 1;
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const p = [-dx, dx, -dy, dy];
  const q = [a[0] - r.x0, r.x1 - a[0], a[1] - r.y0, r.y1 - a[1]];
  for (let i = 0; i < 4; i++) {
    if (p[i] === 0) {
      if (q[i] < 0) return false;
    } else {
      const u = q[i] / p[i];
      if (p[i] < 0) {
        if (u > t1) return false;
        if (u > t0) t0 = u;
      } else {
        if (u < t0) return false;
        if (u < t1) t1 = u;
      }
    }
  }
  return true;
}

/** Dikdörtgen çokgenin tümüyle içinde mi: ortası içeride ve hiçbir kenar dikdörtgene değmiyor. */
export function dikIcinde(r: Dik, poli: Nokta[]): boolean {
  if (!icinde([(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2], poli)) return false;
  for (let i = 0, j = poli.length - 1; i < poli.length; j = i++) if (dogruDeger(poli[j], poli[i], r)) return false;
  return true;
}

/** a ile b arasında (uçlar hariç) bir karo sınırı var mı. */
const sinirKesiyor = (a: number, b: number, sinirlar: number[]) => sinirlar.some((s) => s > a && s < b);

function icinde(p: Nokta, poli: Nokta[]): boolean {
  let ic = false;
  for (let i = 0, j = poli.length - 1; i < poli.length; j = i++) {
    const [xi, yi] = poli[i];
    const [xj, yj] = poli[j];
    if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) ic = !ic;
  }
  return ic;
}

export const karoKodu = (satir: number, sutun: number) => `${String.fromCharCode(65 + satir)}${sutun + 1}`;

/** Her kâğıt kalıbı parçası için en az sayfa tutan yön (dikey ya da yatay), karolar ve yazıların yeri.
 * Dikdörtgen parçalar basılmaz. Yazılar karo sınırına düşmez: evde birleştirilen sayfada yarım yazı okunmaz. */
export function sayfaPlani(k: Kalip, kagit: KagitBoyu, o: { birim?: Birim; yerel?: string; olc?: Olcer } = {}): SayfaPlani {
  const birim = o.birim ?? "cm";
  const yerel = o.yerel ?? "tr-TR";
  const olc = o.olc ?? tahminiEn;
  const { en, boy } = KAGIT[kagit];
  const karolar: Karo[] = [];
  const yer: Record<string, ParcaYerlesimi> = {};
  for (const p of k.parcalar) {
    if (p.dikdortgen) continue;
    const w = p.kutu.x1 - p.kutu.x0 + 2 * DOLGU;
    const h = p.kutu.y1 - p.kutu.y0 + 2 * DOLGU;
    const sec = (yatay: boolean) => {
      const pw = (yatay ? boy : en) - 2 * KENAR;
      const ph = (yatay ? en : boy) - 2 * KENAR;
      const sutunSay = Math.ceil(w / pw - 1e-9);
      const satirSay = Math.ceil(h / ph - 1e-9);
      return { yatay, pw, ph, sutunSay, satirSay, sayi: sutunSay * satirSay };
    };
    const d = sec(false);
    const y = sec(true);
    const s = y.sayi < d.sayi ? y : d;
    // Parça karoların ortasına gelir.
    const x0 = p.kutu.x0 - DOLGU - (s.sutunSay * s.pw - w) / 2;
    const y0 = p.kutu.y0 - DOLGU - (s.satirSay * s.ph - h) / 2;
    const parcaKarolari: Karo[] = [];
    for (let r = 0; r < s.satirSay; r++)
      for (let c = 0; c < s.sutunSay; c++)
        parcaKarolari.push({ parca: p.id, satir: r, sutun: c, satirSay: s.satirSay, sutunSay: s.sutunSay, yatay: s.yatay, x: x0 + c * s.pw, y: y0 + r * s.ph, en: s.pw, boy: s.ph, kod: karoKodu(r, c) });
    karolar.push(...parcaKarolari);
    const xs = Array.from({ length: s.sutunSay - 1 }, (_, i) => x0 + (i + 1) * s.pw);
    const ys = Array.from({ length: s.satirSay - 1 }, (_, i) => y0 + (i + 1) * s.ph);
    yer[p.id] = yerlestir(k, p, parcaKarolari, xs, ys, birim, yerel, olc);
  }
  return { kagit, karolar, yer };
}

/** "DÜZ BOY" yazısının kutusu: okun bir yanında, okla arasında 0,15 cm. L yazının boyu. */
export function boyYaziKutusu(m: Nokta, dikey: boolean, yan: -1 | 1, L: number): Dik {
  const [a, b] = yan < 0 ? [-0.6, -0.15] : [0.15, 0.6];
  return dikey ? { x0: m[0] + a, y0: m[1] - L / 2 - 0.2, x1: m[0] + b, y1: m[1] + L / 2 + 0.2 } : { x0: m[0] - L / 2 - 0.2, y0: m[1] + a, x1: m[0] + L / 2 + 0.2, y1: m[1] + b };
}

/** Kumaş katı köşeli okunun ve yazısının kapladığı şerit: x < KAT_SERIDI. */
const KAT_SERIDI = 2.9;

function yerlestir(k: Kalip, p: Parca, karolar: Karo[], xs: number[], ys: number[], birim: Birim, yerel: string, olc: Olcer): ParcaYerlesimi {
  // Karo sınırına binen kutu: yazı iki sayfaya bölünür.
  const bolunur = (r: Dik) => sinirKesiyor(r.x0, r.x1, xs) || sinirKesiyor(r.y0, r.y1, ys);
  // Engeller: düz boy oku ve yazısı, kıvırma çizgileri ve yazıları, çentikler ve yazıları, kumaş katı şeridi.
  const dogrular: { a: Nokta; b: Nokta; pay: number }[] = [{ a: p.boy[0], b: p.boy[1], pay: 0.9 }, ...p.cizgiler.map((c) => ({ a: c.a, b: c.b, pay: 0.75 }))];
  const kutular: Dik[] = p.centikler.map((c) => {
    const yw = olc(c.ad, 0.3);
    return { x0: c.p[0] - 0.6 - yw, y0: c.p[1] - 0.5, x1: c.p[0] + 0.6 + yw, y1: c.p[1] + 0.45 };
  });
  if (p.kat) kutular.push({ x0: -1e6, y0: -1e6, x1: KAT_SERIDI, y1: 1e6 });

  // Etiket: tek karonun ve dikiş çizgisinin içinde, engellerden uzak; parça ortasına en yakın karoda, karonun ortasına yakın.
  const satirlar = etiketSatirlari(k, p, birim, yerel);
  const yariEn = Math.max(...satirlar.map((q) => olc(q.metin, q.boyut, q.kalin))) / 2;
  const ust = satirlar[0].dy - 0.75 * satirlar[0].boyut;
  const son = satirlar[satirlar.length - 1];
  const alt = son.dy + 0.25 * son.boyut;
  const merkez: Nokta = [(p.kutu.x0 + p.kutu.x1) / 2, (p.kutu.y0 + p.kutu.y1) / 2];
  const kutuAt = (ax: number, ay: number): Dik => ({ x0: ax - yariEn, y0: ay + ust, x1: ax + yariEn, y1: ay + alt });
  const ara = (siki: boolean): { p: Nokta; d: number } | null => {
    let enIyi: { p: Nokta; d: number } | null = null;
    for (const kr of karolar) {
      const ko: Nokta = [kr.x + kr.en / 2, kr.y + kr.boy / 2];
      const karoPuani = Math.hypot(ko[0] - merkez[0], ko[1] - merkez[1]) * 4;
      for (let ax = kr.x + yariEn + 0.4; ax <= kr.x + kr.en - yariEn - 0.4; ax += 0.5)
        for (let ay = kr.y - ust + 0.4; ay <= kr.y + kr.boy - alt - 0.4; ay += 0.5) {
          const d = karoPuani + Math.hypot(ax - ko[0], ay - ko[1]);
          if (enIyi && d >= enIyi.d) continue;
          const r = kutuAt(ax, ay);
          if (siki) {
            if (!dikIcinde(genislet(r, 0.3), p.dikisNoktalar)) continue;
            if (kutular.some((q) => ortusur(r, q))) continue;
            if (dogrular.some((q) => dogruDeger(q.a, q.b, genislet(r, q.pay)))) continue;
          } else if (!dikIcinde(r, p.kesimNoktalar)) continue;
          enIyi = { p: [ax, ay], d };
        }
    }
    return enIyi;
  };
  const etiket = (ara(true) ?? ara(false))?.p ?? merkez;
  const etiketKutusu = kutuAt(etiket[0], etiket[1]);

  // Aday noktalar ortadan dışa doğru sıralanır; ilk uyan seçilir, hiçbiri uymazsa orta kalır.
  const ortadanDisa = (a: number, b: number, adim = 0.5) => {
    const m = (a + b) / 2;
    const sonuc: number[] = [m];
    for (let d = adim; m - d >= a || m + d <= b; d += adim) {
      if (m + d <= b) sonuc.push(m + d);
      if (m - d >= a) sonuc.push(m - d);
    }
    return sonuc;
  };

  // Kumaş katı yazısı: köşeli okun ortasına yakın, karo sınırına ve etikete binmeden.
  let katY: number | undefined;
  if (p.kat) {
    const L = olc(t("KUMAŞ KATI"), 0.42, true);
    const ya = p.kutu.y0 + 4;
    const yb = p.kutu.y1 - 6;
    const uygun = (yy: number) => {
      const r: Dik = { x0: 1.85, y0: yy - L / 2 - 0.2, x1: 2.35, y1: yy + L / 2 + 0.2 };
      return !bolunur(r) && !ortusur(r, etiketKutusu);
    };
    katY = ortadanDisa(ya + L / 2, yb - L / 2).find(uygun) ?? (ya + yb) / 2;
  }

  // Düz boy yazısı: okun üstünde, ortaya yakın.
  const [ba, bb] = p.boy;
  const dikey = Math.abs(bb[1] - ba[1]) > Math.abs(bb[0] - ba[0]);
  const LB = olc(t("DÜZ BOY"), 0.35, true);
  const boyYazi: Nokta = [(ba[0] + bb[0]) / 2, (ba[1] + bb[1]) / 2];
  let boyYan: -1 | 1 = -1;
  bul: for (const yan of [-1, 1] as const)
    for (const u of ortadanDisa(0.15, 0.85, 0.02)) {
      const r = boyYaziKutusu([ba[0] + (bb[0] - ba[0]) * u, ba[1] + (bb[1] - ba[1]) * u], dikey, yan, LB);
      if (bolunur(r) || ortusur(r, etiketKutusu)) continue;
      boyYazi[0] = ba[0] + (bb[0] - ba[0]) * u;
      boyYazi[1] = ba[1] + (bb[1] - ba[1]) * u;
      boyYan = yan;
      break bul;
    }

  // Çentik yazısı: sağa sığmıyorsa sola.
  const centik = p.centikler.map((c) => {
    const yw = olc(c.ad, 0.3);
    const sag: Dik = { x0: c.p[0] + 0.35, y0: c.p[1] - 0.15, x1: c.p[0] + 0.55 + yw, y1: c.p[1] + 0.25 };
    return bolunur(sag) || ortusur(sag, etiketKutusu) ? ("sol" as const) : ("sag" as const);
  });

  // Kıvırma çizgisi yazısı: çizginin üstünde, sağ uçtan başlayıp sığdığı ilk yerde.
  const cizgiX = p.cizgiler.map((c) => {
    const yw = olc(c.ad, 0.32);
    const sol = Math.min(c.a[0], c.b[0]);
    const sagU = Math.max(c.a[0], c.b[0]);
    const yAt = (x: number) => (c.b[0] === c.a[0] ? c.b[1] : c.a[1] + ((c.b[1] - c.a[1]) * (x - c.a[0])) / (c.b[0] - c.a[0]));
    for (let xr = sagU - 0.4; xr - yw >= sol + 0.3; xr -= 0.5) {
      const yy = yAt(xr) - 0.25;
      const r: Dik = { x0: xr - yw - 0.1, y0: yy - 0.3, x1: xr + 0.1, y1: yy + 0.08 };
      if (bolunur(r) || ortusur(r, etiketKutusu)) continue;
      if (p.kat && r.x0 < KAT_SERIDI) continue;
      return xr;
    }
    return sagU - 0.4;
  });

  return { etiket, etiketKutusu, katY, boyYazi, boyYan, centik, cizgiX };
}

/** Önizleme düzeni: parçalar aynı ölçekte yan yana (cm). Ekrandaki çizim ve projenin kapak resmi bunu kullanır. */
export type OnizlemeParcasi = { parca: Parca; x: number; y: number };
export function onizlemeDuzeni(k: Kalip, bosluk = 6): { parcalar: OnizlemeParcasi[]; en: number; boy: number } {
  let x = 0;
  let boy = 0;
  const parcalar = k.parcalar.map((p) => {
    const o = { parca: p, x: x - p.kutu.x0, y: -p.kutu.y0 };
    x += p.kutu.x1 - p.kutu.x0 + bosluk;
    boy = Math.max(boy, p.kutu.y1 - p.kutu.y0);
    return o;
  });
  return { parcalar, en: Math.max(1, x - bosluk), boy: Math.max(1, boy) };
}

// ---------- Çizim (tarayıcı) ----------

const DPI = 150;
const PXCM = DPI / 2.54;
const YAZI = `"Archivo Variable", "Archivo", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
const MUREKKEP = "#1C1C19";
const IKINCIL = "#595A52";
const MARKA = "#B6322D";

type Tuval = { c: HTMLCanvasElement; x: CanvasRenderingContext2D; en: number; boy: number };

function tuval(en: number, boy: number): Tuval {
  const c = document.createElement("canvas");
  c.width = Math.round(en * PXCM);
  c.height = Math.round(boy * PXCM);
  const x = c.getContext("2d")!;
  x.fillStyle = "#fff";
  x.fillRect(0, 0, c.width, c.height);
  return { c, x, en, boy };
}

/** Sayfa koordinatında (cm) yazı; boyut cm. */
function yazi(x: CanvasRenderingContext2D, s: string, cx: number, cy: number, boyut: number, o: { kalin?: boolean; renk?: string; hiza?: CanvasTextAlign; aci?: number } = {}) {
  x.save();
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.translate(cx * PXCM, cy * PXCM);
  if (o.aci) x.rotate(o.aci);
  x.font = `${o.kalin ? 650 : 450} ${boyut * PXCM}px ${YAZI}`;
  x.fillStyle = o.renk ?? MUREKKEP;
  x.textAlign = o.hiza ?? "left";
  x.textBaseline = "alphabetic";
  x.fillText(s, 0, 0);
  x.restore();
}

/** Satırlara bölünmüş paragraf; döndürdüğü değer son satırın altı (cm). */
function paragraf(x: CanvasRenderingContext2D, s: string, cx: number, cy: number, genislik: number, boyut: number, o: { kalin?: boolean; renk?: string } = {}): number {
  x.save();
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.font = `${o.kalin ? 650 : 450} ${boyut * PXCM}px ${YAZI}`;
  const satirlar: string[] = [];
  let satir = "";
  for (const k of s.split(/\s+/)) {
    const dene = satir ? `${satir} ${k}` : k;
    if (x.measureText(dene).width / PXCM > genislik && satir) {
      satirlar.push(satir);
      satir = k;
    } else satir = dene;
  }
  if (satir) satirlar.push(satir);
  x.restore();
  let y = cy;
  for (const l of satirlar) {
    y += boyut * 1.32;
    yazi(x, l, cx, y, boyut, o);
  }
  return y + boyut * 0.4;
}

function ok(x: CanvasRenderingContext2D, a: Nokta, b: Nokta, boy: number) {
  const aci = Math.atan2(b[1] - a[1], b[0] - a[0]);
  for (const [p, yon] of [[b, aci], [a, aci + Math.PI]] as const) {
    x.beginPath();
    x.moveTo(p[0], p[1]);
    x.lineTo(p[0] - boy * Math.cos(yon - 0.4), p[1] - boy * Math.sin(yon - 0.4));
    x.moveTo(p[0], p[1]);
    x.lineTo(p[0] - boy * Math.cos(yon + 0.4), p[1] - boy * Math.sin(yon + 0.4));
    x.stroke();
  }
}

/** Parçayı parça koordinatında (cm) çizer; çağıran dönüşümü kurar. sayfaCm: parça cm → sayfa cm. */
function parcaCiz(x: CanvasRenderingContext2D, k: Kalip, p: Parca, yer: ParcaYerlesimi, sayfaCm: (q: Nokta) => Nokta, birim: Birim, yerel: string) {
  x.lineJoin = "round";
  x.lineCap = "round";
  // Kesim çizgisi
  x.strokeStyle = MUREKKEP;
  x.lineWidth = 0.05;
  x.setLineDash([]);
  x.stroke(new Path2D(yol(p.kesimNoktalar)));
  // Dikiş çizgisi
  x.strokeStyle = MARKA;
  x.lineWidth = 0.025;
  x.setLineDash([0.4, 0.25]);
  x.stroke(new Path2D(yol(p.dikisNoktalar)));
  // Kıvırma çizgileri
  x.strokeStyle = IKINCIL;
  x.lineWidth = 0.025;
  x.setLineDash([0.8, 0.2, 0.1, 0.2]);
  p.cizgiler.forEach((c, i) => {
    x.beginPath();
    x.moveTo(c.a[0], c.a[1]);
    x.lineTo(c.b[0], c.b[1]);
    x.stroke();
    const xr = yer.cizgiX[i];
    const yy = c.b[0] === c.a[0] ? c.b[1] : c.a[1] + ((c.b[1] - c.a[1]) * (xr - c.a[0])) / (c.b[0] - c.a[0]);
    const m = sayfaCm([xr, yy - 0.25]);
    yazi(x, c.ad, m[0], m[1], 0.32, { renk: IKINCIL, hiza: "right" });
  });
  x.setLineDash([]);
  // Düz boy
  x.strokeStyle = MUREKKEP;
  x.lineWidth = 0.035;
  x.beginPath();
  x.moveTo(p.boy[0][0], p.boy[0][1]);
  x.lineTo(p.boy[1][0], p.boy[1][1]);
  x.stroke();
  ok(x, p.boy[0], p.boy[1], 0.6);
  const dikey = Math.abs(p.boy[1][1] - p.boy[0][1]) > Math.abs(p.boy[1][0] - p.boy[0][0]);
  // Taban çizgisi: yazının harfleri tabandan sola (dikeyde) ya da yukarı uzanır.
  const kay = yer.boyYan < 0 ? -0.25 : 0.5;
  const by = sayfaCm(dikey ? [yer.boyYazi[0] + kay, yer.boyYazi[1]] : [yer.boyYazi[0], yer.boyYazi[1] + kay]);
  yazi(x, t("DÜZ BOY"), by[0], by[1], 0.35, { kalin: true, hiza: "center", aci: dikey ? -Math.PI / 2 : 0 });
  // Kumaş katı
  if (p.kat) {
    const y0 = p.kutu.y0 + 4;
    const y1 = p.kutu.y1 - 6;
    x.strokeStyle = MARKA;
    x.lineWidth = 0.05;
    x.beginPath();
    x.moveTo(0, p.kutu.y0);
    x.lineTo(0, p.kutu.y1);
    x.stroke();
    x.lineWidth = 0.035;
    x.beginPath();
    x.moveTo(0.3, y0);
    x.lineTo(1.6, y0);
    x.lineTo(1.6, y1);
    x.lineTo(0.3, y1);
    x.stroke();
    ok(x, [1.6, y0], [0.3, y0], 0.45);
    ok(x, [1.6, y1], [0.3, y1], 0.45);
    const m = sayfaCm([2.2, yer.katY ?? (y0 + y1) / 2]);
    yazi(x, t("KUMAŞ KATI"), m[0], m[1], 0.42, { kalin: true, renk: MARKA, hiza: "center", aci: -Math.PI / 2 });
  }
  // Çentikler
  x.fillStyle = MUREKKEP;
  p.centikler.forEach((c, i) => {
    x.beginPath();
    x.arc(c.p[0], c.p[1], 0.2, 0, Math.PI * 2);
    x.fill();
    const sol = yer.centik[i] === "sol";
    const m = sayfaCm([c.p[0] + (sol ? -0.45 : 0.45), c.p[1] + 0.15]);
    yazi(x, c.ad, m[0], m[1], 0.3, { renk: IKINCIL, hiza: sol ? "right" : "left" });
  });
  // Etiket
  for (const s of etiketSatirlari(k, p, birim, yerel)) {
    const e = sayfaCm([yer.etiket[0], yer.etiket[1] + s.dy]);
    yazi(x, s.metin, e[0], e[1], s.boyut, { kalin: s.kalin, renk: s.ikincil ? IKINCIL : MUREKKEP, hiza: "center" });
  }
}

export function olcuSatiri(k: Kalip, birim: Birim, yerel: string): string {
  const tan = kalipTanimi(k.tur);
  return tan.olculer.map((o) => `${o.ad} ${olcuYaz(k.olculer[o.id], birim, yerel)}`).join(" · ");
}

function jpeg(c: HTMLCanvasElement): Promise<Uint8Array> {
  return new Promise((ok, hata) =>
    c.toBlob(
      (b) => {
        if (!b) return hata(new Error("jpeg"));
        b.arrayBuffer().then((a) => ok(new Uint8Array(a)), hata);
      },
      "image/jpeg",
      0.9,
    ),
  );
}

function kapakCiz(k: Kalip, plan: SayfaPlani, birim: Birim, yerel: string, marka: string): Tuval {
  const { en, boy } = KAGIT[plan.kagit];
  const tv = tuval(en, boy);
  const x = tv.x;
  const sol = KENAR + 0.5;
  const gen = en - 2 * sol;
  yazi(x, marka, sol, KENAR + 0.6, 0.38, { renk: MARKA, kalin: true });
  yazi(x, k.ad, sol, KENAR + 1.6, 0.8, { kalin: true });
  let y = paragraf(x, olcuSatiri(k, birim, yerel), sol, KENAR + 1.8, gen, 0.4, { renk: IKINCIL });

  // Deneme karesi: santimde 5 cm, inçte 2 inç.
  const kare = birim === "in" ? 2 * 2.54 : 5;
  y += 0.4;
  x.save();
  x.strokeStyle = MUREKKEP;
  x.lineWidth = 0.04 * PXCM;
  x.strokeRect(sol * PXCM, y * PXCM, kare * PXCM, kare * PXCM);
  x.restore();
  const kareYazi = birim === "in" ? t("Bu kare 2 × 2 inç olmalı.") : t("Bu kare 5 × 5 cm olmalı.");
  let yy = paragraf(x, kareYazi, sol + kare + 0.6, y - 0.3, gen - kare - 0.6, 0.42, { kalin: true });
  yy = paragraf(x, t("Değilse yazdırma ayarında ölçeği %100 ya da Gerçek boyut seç, sayfaya sığdırmayı kapat ve yeniden bas."), sol + kare + 0.6, yy - 0.2, gen - kare - 0.6, 0.38);
  y = Math.max(y + kare, yy) + 0.6;

  // Parçalar
  yazi(x, t("Parçalar"), sol, y + 0.5, 0.5, { kalin: true });
  y += 0.7;
  for (const p of k.parcalar) {
    const kar = plan.karolar.filter((r) => r.parca === p.id);
    let s = `${p.ad}: ${p.kat ? tn(p.adet, "{n} adet kes, kumaş katına") : tn(p.adet, "{n} adet kes")}. `;
    if (p.dikdortgen) s += `${t("Kâğıt gerekmez, kumaşa dikdörtgen çiz:")} ${olcuYaz(p.dikdortgen.en, birim, yerel)} × ${olcuYaz(p.dikdortgen.boy, birim, yerel)}.`;
    else if (kar.length) {
      const satirlar: string[] = [];
      for (let r = 0; r < kar[0].satirSay; r++)
        satirlar.push(
          kar
            .filter((q) => q.satir === r)
            .map((q) => q.kod)
            .join(" "),
        );
      s += `${tn(kar.length, "{n} sayfa")}${kar[0].yatay ? ` (${t("yatay")})` : ""}: ${satirlar.join(" / ")}.`;
    }
    y = paragraf(x, s, sol, y, gen, 0.38);
  }

  // Özet ve kumaş
  y += 0.3;
  yazi(x, t("Malzeme"), sol, y + 0.5, 0.5, { kalin: true });
  y += 0.7;
  for (const o of k.ozet) y = paragraf(x, `${o.ad}: ${olcuYaz(o.cm, birim, yerel)}${o.adet ? ` × ${o.adet}` : ""}`, sol, y, gen, 0.38);
  y = paragraf(x, `${t("Kumaş")}: ${olcuYaz(k.kumas.boy, birim, yerel)} (${t("{en} enli", { en: olcuYaz(k.kumas.en, birim, yerel) })}). ${kalipTanimi(k.tur).kumas}.`, sol, y, gen, 0.38);

  // Birleştirme
  y += 0.3;
  yazi(x, t("Birleştirme"), sol, y + 0.5, 0.5, { kalin: true });
  y += 0.7;
  const adimlar = [
    t("1. Sayfaları kodlarına göre diz: A1 sol üstte, harf satırı, sayı sütunu gösterir."),
    t("2. Her sayfanın sağ ve alt kenar boşluğunu çerçeve çizgisinden kes."),
    t("3. Kesilen kenarı komşu sayfanın çerçeve çizgisine bindir, çizgiler devam edecek şekilde bantla."),
    t("4. Kalıbı düz çizgiden kes. Kesik çizgi dikiş çizgisidir; dikiş payı kalıba dahildir."),
    t("5. Düz boy okunu kumaşın kenarına paralel yerleştir; kumaş katı işaretli kenarı kumaşın katına koy."),
  ];
  for (const a of adimlar) y = paragraf(x, a, sol, y, gen, 0.36);

  // Çizgi örnekleri
  y += 0.5;
  const ornek = (ad: string, ciz: () => void) => {
    x.save();
    x.setTransform(PXCM, 0, 0, PXCM, 0, 0);
    ciz();
    x.restore();
    yazi(x, ad, sol + 2.4, y + 0.12, 0.34);
    y += 0.6;
  };
  ornek(t("Kesim çizgisi"), () => {
    x.strokeStyle = MUREKKEP;
    x.lineWidth = 0.05;
    x.beginPath();
    x.moveTo(sol, y);
    x.lineTo(sol + 2, y);
    x.stroke();
  });
  ornek(t("Dikiş çizgisi"), () => {
    x.strokeStyle = MARKA;
    x.lineWidth = 0.025;
    x.setLineDash([0.4, 0.25]);
    x.beginPath();
    x.moveTo(sol, y);
    x.lineTo(sol + 2, y);
    x.stroke();
  });
  ornek(t("Kıvırma çizgisi"), () => {
    x.strokeStyle = IKINCIL;
    x.lineWidth = 0.025;
    x.setLineDash([0.8, 0.2, 0.1, 0.2]);
    x.beginPath();
    x.moveTo(sol, y);
    x.lineTo(sol + 2, y);
    x.stroke();
  });
  if (k.uyarilar.length) {
    y += 0.2;
    for (const u of k.uyarilar) y = paragraf(x, u, sol, y, gen, 0.34, { renk: MARKA });
  }
  return tv;
}

function karoCiz(k: Kalip, karo: Karo, plan: SayfaPlani, sira: number, toplam: number, birim: Birim, yerel: string, marka: string): Tuval {
  const kg = KAGIT[plan.kagit];
  const en = karo.yatay ? kg.boy : kg.en;
  const boy = karo.yatay ? kg.en : kg.boy;
  const tv = tuval(en, boy);
  const x = tv.x;
  const p = k.parcalar.find((q) => q.id === karo.parca)!;
  const sayfaCm = (q: Nokta): Nokta => [KENAR + q[0] - karo.x, KENAR + q[1] - karo.y];
  x.save();
  x.beginPath();
  x.rect(KENAR * PXCM, KENAR * PXCM, karo.en * PXCM, karo.boy * PXCM);
  x.clip();
  x.setTransform(PXCM, 0, 0, PXCM, (KENAR - karo.x) * PXCM, (KENAR - karo.y) * PXCM);
  parcaCiz(x, k, p, plan.yer[p.id], sayfaCm, birim, yerel);
  x.restore();
  // Çerçeve: birleştirmede bindirme çizgisi.
  x.save();
  x.strokeStyle = "#9A9A90";
  x.lineWidth = 0.02 * PXCM;
  x.setLineDash([0.3 * PXCM, 0.15 * PXCM]);
  x.strokeRect(KENAR * PXCM, KENAR * PXCM, karo.en * PXCM, karo.boy * PXCM);
  x.restore();
  // Başlık ve komşular
  yazi(x, `${p.ad} · ${karo.kod}`, KENAR, KENAR - 0.35, 0.42, { kalin: true });
  yazi(x, `${marka} · ${k.ad} · ${sira}/${toplam}`, en - KENAR, KENAR - 0.35, 0.3, { renk: IKINCIL, hiza: "right" });
  const komsu = (r: number, c: number) => (r >= 0 && c >= 0 && r < karo.satirSay && c < karo.sutunSay ? karoKodu(r, c) : null);
  const sag = komsu(karo.satir, karo.sutun + 1);
  const solK = komsu(karo.satir, karo.sutun - 1);
  const ust = komsu(karo.satir - 1, karo.sutun);
  const alt = komsu(karo.satir + 1, karo.sutun);
  if (sag) yazi(x, `${sag} →`, en - KENAR / 2 + 0.12, boy / 2, 0.34, { kalin: true, hiza: "center", aci: Math.PI / 2 });
  if (solK) yazi(x, `← ${solK}`, KENAR / 2 + 0.12, boy / 2, 0.34, { kalin: true, hiza: "center", aci: Math.PI / 2 });
  if (alt) yazi(x, `↓ ${alt}`, en / 2, boy - KENAR / 2 + 0.12, 0.34, { kalin: true, hiza: "center" });
  if (ust && !(karo.satir === 0)) yazi(x, `↑ ${ust}`, en / 2 + 3, KENAR - 0.35, 0.3, { kalin: true });
  // Ölçek çubuğu: alt boşlukta 2 cm (inçte 1 inç).
  const cubuk = birim === "in" ? 2.54 : 2;
  x.save();
  x.fillStyle = MUREKKEP;
  x.fillRect(KENAR * PXCM, (boy - KENAR / 2 - 0.05) * PXCM, cubuk * PXCM, 0.1 * PXCM);
  x.restore();
  yazi(x, birim === "in" ? "1 in" : "2 cm", KENAR + cubuk + 0.2, boy - KENAR / 2 + 0.1, 0.28, { renk: IKINCIL });
  return tv;
}

/** Kalıp projesinin kapak resmi (kare JPEG, data adresi): parçalar kâğıt zeminde, kesim ve dikiş çizgileriyle. */
/** Proje kapağı: kareli kâğıt üstünde parçalar. Görsel 16:9'dur ama parçalar ortadaki kareye sığar; proje ekranındaki
 *  geniş alanda da kartlardaki kare kırpımda da parçaların hepsi görünür. */
export function kalipKapak(k: Kalip, en = 640, boy = 360): string | null {
  try {
    const c = document.createElement("canvas");
    c.width = en;
    c.height = boy;
    const x = c.getContext("2d")!;
    x.fillStyle = "#FBFAF4";
    x.fillRect(0, 0, en, boy);
    const kare = boy / 12;
    x.strokeStyle = "#E7E3D6";
    x.lineWidth = 1;
    for (let gx = (en / 2) % kare; gx < en; gx += kare) x.strokeRect(Math.round(gx) + 0.5, -1, 0, boy + 2);
    for (let gy = 0; gy < boy; gy += kare) x.strokeRect(-1, Math.round(gy) + 0.5, en + 2, 0);
    const d = onizlemeDuzeni(k);
    const kenar = boy * 0.09;
    const o = Math.min((boy - 2 * kenar) / d.en, (boy - 2 * kenar) / d.boy);
    const ox = (en - d.en * o) / 2;
    const oy = (boy - d.boy * o) / 2;
    for (const q of d.parcalar) {
      x.setTransform(o, 0, 0, o, ox + q.x * o, oy + q.y * o);
      x.lineJoin = "round";
      x.fillStyle = "#FFFFFF";
      x.fill(new Path2D(yol(q.parca.kesimNoktalar)));
      x.strokeStyle = MUREKKEP;
      x.lineWidth = 2.2 / o;
      x.setLineDash([]);
      x.stroke(new Path2D(yol(q.parca.kesimNoktalar)));
      x.strokeStyle = "#16766B"; // uygulamanın 3.0 marka rengi (kapak ekranda görünür, PDF'e girmez)
      x.lineWidth = 1.4 / o;
      x.setLineDash([6 / o, 4 / o]);
      x.stroke(new Path2D(yol(q.parca.dikisNoktalar)));
    }
    x.setTransform(1, 0, 0, 1, 0, 0);
    return c.toDataURL("image/jpeg", 0.85);
  } catch {
    return null;
  }
}

/** Kalıbın PDF'i: kapak + karolar. Yazı tipi yüklenmeden çizilmez. */
export async function kalipPdf(k: Kalip, kagit: KagitBoyu, birim: Birim, yerel: string, marka: string): Promise<Blob> {
  try {
    await document.fonts?.load(`650 20px "Archivo Variable"`);
  } catch {
    // yazı tipi yoksa sistem yazısıyla çizilir
  }
  const olcTuval = document.createElement("canvas").getContext("2d")!;
  const olc: Olcer = (s, boyut, kalin) => {
    olcTuval.font = `${kalin ? 650 : 450} ${boyut * PXCM}px ${YAZI}`;
    return olcTuval.measureText(s).width / PXCM;
  };
  const plan = sayfaPlani(k, kagit, { birim, yerel, olc });
  const toplam = plan.karolar.length + 1;
  const sayfalar: PdfSayfa[] = [];
  const ekle = async (tv: Tuval) => {
    sayfalar.push({ jpeg: await jpeg(tv.c), px: tv.c.width, py: tv.c.height, en: tv.en, boy: tv.boy });
    tv.c.width = tv.c.height = 0;
  };
  await ekle(kapakCiz(k, plan, birim, yerel, marka));
  let i = 2;
  for (const karo of plan.karolar) await ekle(karoCiz(k, karo, plan, i++, toplam, birim, yerel, marka));
  return new Blob([pdfYap(sayfalar, `${marka} · ${k.ad}`)], { type: "application/pdf" });
}
