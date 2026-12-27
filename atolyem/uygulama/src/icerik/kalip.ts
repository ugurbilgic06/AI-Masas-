// Terzilik: ölçüden kalıp. Kalıbı yapay zekâ değil bu dosya hesaplar; aynı ölçüler hep aynı kalıbı verir.
// Birim santimetre; x sağa, y aşağı büyür. Kumaş katına konan parçalarda kat çizgisi x = 0'dır.
// Her parçanın iki çizgisi vardır: dikiş çizgisi (kesik) ve dikiş payı eklenmiş kesim çizgisi (düz).
// Çizimler SVG yolu ("M x y L ... Z") olarak üretilir; uygulamadaki önizleme ve PDF sayfaları aynı yolu kullanır.

import { t, YEREL } from "../cekirdek/dil";

export type KalipTuru = "kese" | "etek" | "tisort";
export type Nokta = [number, number];

export type OlcuTanimi = {
  id: string;
  ad: string;
  /** Santimetre. */
  min: number;
  max: number;
  varsayilan: number;
  ipucu: string;
};

export type KalipTanimi = {
  tur: KalipTuru;
  ad: string;
  alt: string;
  seviye: string;
  kumas: string;
  olculer: OlcuTanimi[];
};

export type Parca = {
  id: string;
  ad: string;
  adet: number;
  /** Kumaş katına konur: kat çizgisi x = 0. */
  kat: boolean;
  dikisNoktalar: Nokta[];
  kesimNoktalar: Nokta[];
  /** Düz boy (kumaşın boyuna) çizgisi. */
  boy: [Nokta, Nokta];
  /** Kıvırma çizgileri (tünel, etek ucu). */
  cizgiler: { a: Nokta; b: Nokta; ad: string }[];
  /** Çentikler: dikişte eşleşen noktalar. */
  centikler: { p: Nokta; ad: string }[];
  /** Parça yalnız dikdörtgense kesim ölçüsü: kâğıt kalıp gerekmez, kumaşa doğrudan çizilir. */
  dikdortgen?: { en: number; boy: number };
  kutu: Kutu;
};

export type Kutu = { x0: number; y0: number; x1: number; y1: number };

export type Kalip = {
  tur: KalipTuru;
  ad: string;
  /** Hesapta kullanılan ölçüler (sınırlara çekilmiş), santimetre. */
  olculer: Record<string, number>;
  parcalar: Parca[];
  /** Ekranda ve PDF'in ilk sayfasında gösterilen özet satırları. */
  ozet: { ad: string; cm: number; adet?: number }[];
  /** Kumaş ihtiyacı (cm) ve kumaş eni (cm). */
  kumas: { boy: number; en: number };
  /** Sınıra çekilen ya da düzeltilen ölçüler için uyarılar. */
  uyarilar: string[];
  /** Dikiş adımlarına giren sayılar (santimetre; dilden bağımsız anahtarlar). Sunucu adımları bunlarla yazar. */
  degerler: Record<string, number>;
};

// ---------- Tanımlar ----------

export function kalipTanimi(tur: KalipTuru): KalipTanimi {
  if (tur === "kese")
    return {
      tur,
      ad: t("Büzgülü kese"),
      alt: t("İki dikdörtgen, iki ip: makinede ilk proje"),
      seviye: t("Başlangıç"),
      kumas: t("Pamuklu dokuma kumaş"),
      olculer: [
        { id: "en", ad: t("Kesenin eni"), min: 15, max: 50, varsayilan: 30, ipucu: t("Bitmiş kesenin genişliği.") },
        { id: "boy", ad: t("Kesenin boyu"), min: 15, max: 60, varsayilan: 35, ipucu: t("Bitmiş kesenin yüksekliği.") },
      ],
    };
  if (tur === "etek")
    return {
      tur,
      ad: t("A kesim lastikli etek"),
      alt: t("Ön ve arka aynı parça, belde lastik tüneli"),
      seviye: t("Başlangıç"),
      kumas: t("Dökümlü dokuma kumaş: keten, poplin, viskon"),
      olculer: [
        { id: "bel", ad: t("Bel"), min: 50, max: 130, varsayilan: 72, ipucu: t("Belin en ince yerinden, mezura rahat dursun.") },
        { id: "basen", ad: t("Basen"), min: 70, max: 150, varsayilan: 98, ipucu: t("Kalçanın en geniş yerinden.") },
        { id: "boy", ad: t("Etek boyu"), min: 35, max: 100, varsayilan: 60, ipucu: t("Belden eteğin bitmesini istediğin yere.") },
      ],
    };
  return {
    tur,
    ad: t("Rahat kesim tişört"),
    alt: t("Ön, arka, kol ve yaka bandı: örme kumaştan"),
    seviye: t("Orta"),
    kumas: t("Esnek örme kumaş: süprem, penye; yaka için ribana"),
    olculer: [
      { id: "gogus", ad: t("Göğüs"), min: 70, max: 150, varsayilan: 96, ipucu: t("Kolların altından, göğsün en geniş yerinden.") },
      { id: "boy", ad: t("Tişört boyu"), min: 50, max: 90, varsayilan: 68, ipucu: t("Omzun boyna yakın noktasından istediğin bitişe.") },
      { id: "omuz", ad: t("Omuz genişliği"), min: 32, max: 56, varsayilan: 44, ipucu: t("Sırtta bir omuz ucundan ötekine.") },
      { id: "kol", ad: t("Kol boyu"), min: 10, max: 65, varsayilan: 20, ipucu: t("Omuz ucundan kolun bitmesini istediğin yere.") },
    ],
  };
}

export const KALIP_TURLERI: KalipTuru[] = ["kese", "etek", "tisort"];

// ---------- Geometri ----------

const yuvarla = (x: number, b = 0.1) => Math.round(x / b) * b;
export const sinirla = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

function bez(p0: Nokta, c1: Nokta, c2: Nokta, p1: Nokta, n = 48): Nokta[] {
  const r: Nokta[] = [];
  for (let i = 0; i <= n; i++) {
    const s = i / n;
    const u = 1 - s;
    r.push([
      u * u * u * p0[0] + 3 * u * u * s * c1[0] + 3 * u * s * s * c2[0] + s * s * s * p1[0],
      u * u * u * p0[1] + 3 * u * u * s * c1[1] + 3 * u * s * s * c2[1] + s * s * s * p1[1],
    ]);
  }
  return r;
}

export function uzunluk(pts: Nokta[]): number {
  let l = 0;
  for (let i = 1; i < pts.length; i++) l += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return l;
}

function alan(pts: Nokta[]): number {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[(i + 1) % pts.length];
    a += x1 * y2 - x2 * y1;
  }
  return a / 2;
}

/** İki doğrunun (a1-a2, b1-b2) kesişimi; paralelse null. */
function kesisim(a1: Nokta, a2: Nokta, b1: Nokta, b2: Nokta): Nokta | null {
  const d = (a2[0] - a1[0]) * (b2[1] - b1[1]) - (a2[1] - a1[1]) * (b2[0] - b1[0]);
  if (Math.abs(d) < 1e-9) return null;
  const s = ((b1[0] - a1[0]) * (b2[1] - b1[1]) - (b1[1] - a1[1]) * (b2[0] - b1[0])) / d;
  return [a1[0] + s * (a2[0] - a1[0]), a1[1] + s * (a2[1] - a1[1])];
}

type Kenar = { pts: Nokta[]; pay: number };

/** Kenarlardan kapalı çokgen: her kenarın son noktası sonrakinin ilk noktasıdır. */
function birlestir(kenarlar: Kenar[]): Nokta[] {
  const r: Nokta[] = [];
  for (const k of kenarlar) r.push(...k.pts.slice(0, -1));
  return r;
}

/**
 * Dikiş çizgisinden kesim çizgisi: her kenar kendi dikiş payı kadar dışa kaydırılır, köşeler komşu kenarların
 * kesişiminde birleşir. Kat çizgisinin payı 0'dır.
 */
function payEkle(kenarlar: Kenar[]): Nokta[] {
  const yon = alan(birlestir(kenarlar)) > 0 ? 1 : -1;
  const kaydir = (k: Kenar): Nokta[] => {
    const p = k.pts;
    const nor = (a: Nokta, b: Nokta): Nokta => {
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const l = Math.hypot(dx, dy) || 1;
      return [(yon * dy) / l, (-yon * dx) / l];
    };
    return p.map((q, i) => {
      if (!k.pay) return [q[0], q[1]] as Nokta;
      const n1 = i > 0 ? nor(p[i - 1], q) : nor(q, p[i + 1]);
      const n2 = i < p.length - 1 ? nor(q, p[i + 1]) : n1;
      let nx = n1[0] + n2[0];
      let ny = n1[1] + n2[1];
      const l = Math.hypot(nx, ny) || 1;
      nx /= l;
      ny /= l;
      // Gönye: iki normalin arasındaki açı büyüdükçe kaydırma uzar; aşırı uzamayı sınırla.
      const cos = Math.max(0.5, nx * n1[0] + ny * n1[1]);
      return [q[0] + (nx * k.pay) / cos, q[1] + (ny * k.pay) / cos] as Nokta;
    });
  };
  const kay = kenarlar.map(kaydir);
  const enCok = Math.max(...kenarlar.map((k) => k.pay)) * 6 + 1;
  for (let i = 0; i < kay.length; i++) {
    const a = kay[i];
    const b = kay[(i + 1) % kay.length];
    const asil = kenarlar[i].pts[kenarlar[i].pts.length - 1];
    const x = kesisim(a[a.length - 2], a[a.length - 1], b[0], b[1]);
    if (x && Math.hypot(x[0] - asil[0], x[1] - asil[1]) < enCok) {
      a[a.length - 1] = x;
      b[0] = x;
    }
  }
  const r: Nokta[] = [];
  for (const k of kay) {
    for (const q of k.slice(0, -1)) {
      const s = r[r.length - 1];
      if (!s || Math.hypot(s[0] - q[0], s[1] - q[1]) > 1e-6) r.push(q);
    }
  }
  return dugumCoz(r);
}

/** Doğru parçalarının (a-b, c-d) kesişimi; kesişmiyorsa null. */
function parcaKesisim(a: Nokta, b: Nokta, c: Nokta, d: Nokta): Nokta | null {
  const o = (p: Nokta, q: Nokta, r: Nokta) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  const d1 = o(a, b, c);
  const d2 = o(a, b, d);
  const d3 = o(c, d, a);
  const d4 = o(c, d, b);
  if (!(d1 * d2 < 0 && d3 * d4 < 0)) return null;
  return kesisim(a, b, c, d);
}

/**
 * Dar bir iç bükey eğri dikiş payı kadar kaydırılınca küçük bir ilmek (kırlangıç kuyruğu) oluşabilir.
 * Birbirine yakın iki kenar kesişiyorsa aradaki noktalar atılır, çizgi kesişim noktasından devam eder.
 */
function dugumCoz(p: Nokta[]): Nokta[] {
  let r = p.slice();
  for (let tur = 0; tur < 50; tur++) {
    const n = r.length;
    const pencere = Math.max(3, Math.floor(n / 4));
    let bulundu = false;
    for (let i = 0; i < n && !bulundu; i++) {
      for (let k = 2; k <= pencere && !bulundu; k++) {
        const j = (i + k) % n;
        if ((j + 1) % n === i) continue;
        const x = parcaKesisim(r[i], r[(i + 1) % n], r[j], r[(j + 1) % n]);
        if (!x) continue;
        const don = [...r.slice(i), ...r.slice(0, i)];
        r = [don[0], x, ...don.slice(k + 1)];
        bulundu = true;
      }
    }
    if (!bulundu) break;
  }
  return r;
}

export function kutuBul(pts: Nokta[]): Kutu {
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
}

/** Nokta listesinden kapalı SVG yolu (santimetre). */
export function yol(pts: Nokta[], kapali = true): string {
  const s = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(2)} ${p[1].toFixed(2)}`).join(" ");
  return kapali ? s + " Z" : s;
}

function parca(o: Omit<Parca, "kutu">): Parca {
  return { ...o, kutu: kutuBul(o.kesimNoktalar) };
}

// ---------- Kese ----------

function kese(o: Record<string, number>, uyar: string[]): Kalip {
  const en = olc(o, "kese", "en", uyar);
  const boy = olc(o, "kese", "boy", uyar);
  // y = 0 bitmiş kesenin ağzı (katlama çizgisi). Üstte 2,5 cm tünel + 1 cm kıvırma payı, yanlarda ve altta 1 cm.
  const TUNEL = 2.5;
  const KIVIR = 1;
  const PAY = 1;
  const dikis: Nokta[] = [
    [0, 0],
    [en, 0],
    [en, boy],
    [0, boy],
  ];
  const kesim: Nokta[] = [
    [-PAY, -TUNEL - KIVIR],
    [en + PAY, -TUNEL - KIVIR],
    [en + PAY, boy + PAY],
    [-PAY, boy + PAY],
  ];
  const ip = yuvarla(2 * en + 25, 1);
  return {
    tur: "kese",
    ad: kalipTanimi("kese").ad,
    olculer: { en, boy },
    parcalar: [
      parca({
        id: "govde",
        ad: t("Kese gövdesi"),
        adet: 2,
        kat: false,
        dikisNoktalar: dikis,
        kesimNoktalar: kesim,
        boy: [
          [en / 2, boy * 0.2],
          [en / 2, boy * 0.8],
        ],
        cizgiler: [
          { a: [-PAY, -TUNEL], b: [en + PAY, -TUNEL], ad: t("1. kıvırma") },
          { a: [-PAY, 0], b: [en + PAY, 0], ad: t("Tünel kıvırma") },
        ],
        centikler: [
          { p: [0, TUNEL], ad: t("Yan dikiş burada durur") },
          { p: [en, TUNEL], ad: t("Yan dikiş burada durur") },
        ],
        dikdortgen: { en: en + 2 * PAY, boy: boy + TUNEL + KIVIR + PAY },
      }),
    ],
    ozet: [
      { ad: t("Kesim ölçüsü, eni"), cm: en + 2 * PAY },
      { ad: t("Kesim ölçüsü, boyu"), cm: boy + TUNEL + KIVIR + PAY },
      { ad: t("İp, her biri"), cm: ip, adet: 2 },
    ],
    kumas: { boy: yuvarla(boy + TUNEL + KIVIR + PAY + 5, 5), en: 110 },
    uyarilar: uyar,
    degerler: { kesim_en: en + 2 * PAY, kesim_boy: boy + TUNEL + KIVIR + PAY, ip, tunel: TUNEL, kivir: KIVIR, pay: PAY, kumas_boy: yuvarla(boy + TUNEL + KIVIR + PAY + 5, 5), kumas_en: 110 },
  };
}

// ---------- A kesim lastikli etek ----------

export const LASTIK_ENI = 3;

function etek(o: Record<string, number>, uyar: string[]): Kalip {
  const bel = olc(o, "etek", "bel", uyar);
  const basenOlcu = olc(o, "etek", "basen", uyar);
  const boy = olc(o, "etek", "boy", uyar);
  // Lastikli etek kalçadan geçmeli: üst genişlik bel ile basenin büyüğüne göre çizilir.
  const basen = Math.max(basenOlcu, bel + 4);
  if (basen > basenOlcu) uyar.push(t("Basen belden küçük görünüyor; üst genişlik bele göre çizildi."));
  const YAN = 1.5;
  const TUNEL = LASTIK_ENI + 1.5;
  const UC = 3;
  const ceyrek = basen / 4 + 2.5;
  const genis = sinirla(boy * 0.2, 6, 16);
  const uc = ceyrek + genis;
  const egim = genis / boy;
  // Etek ucu yan dikişe dik gelsin diye yanda biraz yükselir.
  const dus = (uc * egim) / 2;
  const yanUc: Nokta = [uc, boy - dus];
  // Etek ucu eğrisi: katta yatay, yanda yan dikişe dik.
  const dl = Math.hypot(boy, genis);
  const dikYon: Nokta = [-boy / dl, genis / dl];
  const etekUcu = bez(yanUc, [uc + dikYon[0] * uc * 0.35, boy - dus + dikYon[1] * uc * 0.35], [uc * 0.35, boy], [0, boy]);
  const kenarlar: Kenar[] = [
    { pts: [[0, 0], [ceyrek, 0]], pay: TUNEL },
    { pts: [[ceyrek, 0], yanUc], pay: YAN },
    { pts: etekUcu, pay: UC },
    { pts: [[0, boy], [0, 0]], pay: 0 },
  ];
  const dikis = birlestir(kenarlar);
  let kesim = payEkle(kenarlar);
  // Tünel payı içe katlanınca yan dikiş payıyla üst üste gelsin: payın yan kenarı bel çizgisine göre aynalanır.
  const cos = boy / dl;
  const xs0 = ceyrek + YAN / cos;
  const ust = kesim.findIndex((p) => Math.abs(p[1] + TUNEL) < 1e-6 && p[0] > 1);
  if (ust >= 0) kesim = [...kesim.slice(0, ust), [xs0 + TUNEL * egim, -TUNEL], [xs0, 0], ...kesim.slice(ust + 1)];
  const lastik = yuvarla(bel * 0.9 + 2.5, 0.5);
  const parcaBoy = boy + TUNEL + UC;
  const yarim = xs0 + TUNEL * egim;
  if (yarim > 70) uyar.push(t("Parça 140 cm enli kumaşın katına sığmıyor; daha geniş kumaş gerekir."));
  return {
    tur: "etek",
    ad: kalipTanimi("etek").ad,
    olculer: { bel, basen: basenOlcu, boy },
    parcalar: [
      parca({
        id: "etek",
        ad: t("Ön ve arka etek"),
        adet: 2,
        kat: true,
        dikisNoktalar: dikis,
        kesimNoktalar: kesim,
        boy: [
          [ceyrek * 0.5, 6],
          [ceyrek * 0.5, boy - 12],
        ],
        cizgiler: [
          { a: [0, 0], b: [xs0, 0], ad: t("Bel: tünel kıvırma") },
          { a: [0, -TUNEL + 1], b: [xs0 + (TUNEL - 1) * egim, -TUNEL + 1], ad: t("1. kıvırma") },
        ],
        centikler: [],
      }),
    ],
    ozet: [
      { ad: t("Lastik, 3 cm enli"), cm: lastik },
      { ad: t("Etek ucu çevresi"), cm: yuvarla(4 * uc, 1) },
      { ad: t("Bel tüneli çevresi"), cm: yuvarla(4 * ceyrek, 1) },
    ],
    kumas: { boy: yuvarla(2 * parcaBoy + 10, 5), en: 140 },
    uyarilar: uyar,
    degerler: { lastik, lastik_en: LASTIK_ENI, yan_pay: YAN, tunel: TUNEL, kivir: 1, uc_pay: UC, kumas_boy: yuvarla(2 * parcaBoy + 10, 5), kumas_en: 140 },
  };
}

// ---------- Rahat kesim tişört ----------

export const TISORT_BOLLUK = 8;

function tisort(o: Record<string, number>, uyar: string[]): Kalip {
  const gogus = olc(o, "tisort", "gogus", uyar);
  const boy = olc(o, "tisort", "boy", uyar);
  let omuz = olc(o, "tisort", "omuz", uyar);
  const kol = olc(o, "tisort", "kol", uyar);
  const PAY = 1;
  const UC = 2.5;
  const q = (gogus + TISORT_BOLLUK) / 4;
  const yaka = sinirla(gogus / 16 + 1.5, 6, 9.5);
  const arkaYaka = 2;
  const onYaka = yaka + 1;
  const omuzDus = 4;
  const kolOyuk = sinirla(gogus / 6 + 6, 18, 28);
  const omuzEnAz = 2 * (yaka + 6);
  const omuzEnCok = 2 * (q + 1);
  if (omuz < omuzEnAz || omuz > omuzEnCok) {
    omuz = sinirla(omuz, omuzEnAz, omuzEnCok);
    uyar.push(t("Omuz genişliği göğse göre düzeltildi."));
  }
  const so = omuz / 2;
  const S: Nokta = [so, omuzDus];
  const U: Nokta = [q, kolOyuk];
  const g = q - so;
  const kolOyugu = (on: boolean) => bez(S, [so - 0.3 * Math.max(g, 2), omuzDus + 0.55 * (kolOyuk - omuzDus)], [q - (on ? 0.9 : 0.65) * Math.max(g + 1, 3), kolOyuk], U);
  const yakaEgri = (on: boolean): Nokta[] => {
    const d = on ? onYaka : arkaYaka;
    // Yaka çizgisi omuza dik gelir; arka yaka sığ olduğundan dönüş yaka payından (1 cm) dar kalmasın diye yayılır.
    return bez([0, d], [yaka * (on ? 0.55 : 0.5), d], [yaka, on ? d * 0.45 : d], [yaka, 0], 32);
  };
  const beden = (on: boolean) => {
    const yk = yakaEgri(on);
    const ko = kolOyugu(on);
    const kenarlar: Kenar[] = [
      { pts: yk, pay: PAY },
      { pts: [[yaka, 0], S], pay: PAY },
      { pts: ko, pay: PAY },
      { pts: [U, [q, boy]], pay: PAY },
      { pts: [[q, boy], [0, boy]], pay: UC },
      { pts: [[0, boy], yk[0]], pay: 0 },
    ];
    return { kenarlar, yakaUz: uzunluk(yk), oyukUz: uzunluk(ko) };
  };
  const arka = beden(false);
  const on = beden(true);

  // Kol: tepe eğrisinin yarısı kol oyuklarının ortalama uzunluğuna eşitlenir (örme kumaşta bolluk yok).
  const hedef = (arka.oyukUz + on.oyukUz) / 2;
  let W = gogus * 0.32 + 4;
  const yariTepe = (w: number, h: number) => bez([0, h], [(w / 2) * 0.42, h * 0.98], [(w / 2) * 0.5, 0], [w / 2, 0]);
  const tepeUz = (w: number, h: number) => uzunluk(yariTepe(w, h));
  for (let i = 0; i < 20 && tepeUz(W, 4) > hedef; i++) W *= 0.95;
  let alt = 4;
  let ust = kolOyuk;
  if (tepeUz(W, ust) < hedef) {
    alt = ust;
    uyar.push(t("Kol tepesi kol oyuğundan kısa kaldı; kolu dikerken hafifçe esnet."));
  } else {
    for (let i = 0; i < 40; i++) {
      const m = (alt + ust) / 2;
      if (tepeUz(W, m) < hedef) alt = m;
      else ust = m;
    }
  }
  const h = (alt + ust) / 2;
  const kolBoy = Math.max(kol, h + 3);
  if (kolBoy > kol) uyar.push(t("Kol boyu kol tepesinden kısa olamaz; biraz uzatıldı."));
  const ucEn = kol <= 30 ? W * 0.88 : Math.max(20, W * 0.6);
  const ic = (W - ucEn) / 2;
  const sol = yariTepe(W, h);
  const sag = sol
    .slice()
    .reverse()
    .map(([x, y]) => [W - x, y] as Nokta);
  const kolKenar: Kenar[] = [
    { pts: [...sol, ...sag.slice(1)], pay: PAY },
    { pts: [[W, h], [W - ic, kolBoy]], pay: PAY },
    { pts: [[W - ic, kolBoy], [ic, kolBoy]], pay: UC },
    { pts: [[ic, kolBoy], [0, h]], pay: PAY },
  ];

  const yakaBandi = yuvarla(0.85 * 2 * (arka.yakaUz + on.yakaUz), 0.5);
  const bant = { en: yakaBandi + 2 * PAY, boy: 2 * 2 + 2 * PAY };
  const bed = (id: string, ad: string, b: ReturnType<typeof beden>) =>
    parca({
      id,
      ad,
      adet: 1,
      kat: true,
      dikisNoktalar: birlestir(b.kenarlar),
      kesimNoktalar: payEkle(b.kenarlar),
      boy: [
        [q * 0.45, kolOyuk + 4],
        [q * 0.45, boy - 8],
      ],
      cizgiler: [{ a: [0, boy], b: [q, boy], ad: t("Etek ucu kıvırma") }],
      centikler: [],
    });
  const parcalar: Parca[] = [
    bed("on", t("Ön beden"), on),
    bed("arka", t("Arka beden"), arka),
    parca({
      id: "kol",
      ad: t("Kol"),
      adet: 2,
      kat: false,
      dikisNoktalar: birlestir(kolKenar),
      kesimNoktalar: payEkle(kolKenar),
      boy: [
        [W / 2, h + 2],
        [W / 2, kolBoy - 3],
      ],
      cizgiler: [{ a: [ic, kolBoy], b: [W - ic, kolBoy], ad: t("Kol ucu kıvırma") }],
      centikler: [{ p: [W / 2, 0], ad: t("Omuz dikişi") }],
    }),
    parca({
      id: "yaka",
      ad: t("Yaka bandı"),
      adet: 1,
      kat: false,
      dikisNoktalar: [
        [0, 0],
        [yakaBandi, 0],
        [yakaBandi, 4],
        [0, 4],
      ],
      kesimNoktalar: [
        [-PAY, -PAY],
        [yakaBandi + PAY, -PAY],
        [yakaBandi + PAY, 4 + PAY],
        [-PAY, 4 + PAY],
      ],
      boy: [
        [yakaBandi * 0.3, 2],
        [yakaBandi * 0.7, 2],
      ],
      cizgiler: [{ a: [0, 2], b: [yakaBandi, 2], ad: t("Ortadan katla") }],
      centikler: [],
      dikdortgen: bant,
    }),
  ];
  // 150 cm enli kumaş: bedenler yan yana sığarsa iki kenar ortaya katlanır (iki kat çizgisi), sığmazsa art arda kesilir.
  const katEn = 75;
  if (q + PAY > katEn) uyar.push(t("Beden 150 cm enli kumaşın katına sığmıyor; daha geniş kumaş gerekir."));
  const bedenBoy = boy + UC + 1.5;
  const kolKesim = kolBoy + UC + PAY;
  const kumasBoy = 2 * (q + PAY) <= katEn ? bedenBoy + kolKesim + 10 : 2 * bedenBoy + kolKesim + 10;
  return {
    tur: "tisort",
    ad: kalipTanimi("tisort").ad,
    olculer: { gogus, boy, omuz, kol },
    parcalar,
    ozet: [
      { ad: t("Bitmiş göğüs çevresi"), cm: gogus + TISORT_BOLLUK },
      { ad: t("Yaka bandı, kesim"), cm: yuvarla(bant.en, 0.5) },
      { ad: t("Kol oyuğu"), cm: yuvarla(hedef, 0.5) },
    ],
    kumas: { boy: yuvarla(kumasBoy, 5), en: 150 },
    uyarilar: uyar,
    degerler: { pay: PAY, uc_pay: UC, bant_en: bant.en, bant_boy: bant.boy, kumas_boy: yuvarla(kumasBoy, 5), kumas_en: 150 },
  };
}

// ---------- Ortak ----------

function olcuOku(o: Record<string, number>, id: string): number | undefined {
  const v = Number(o[id]);
  return Number.isFinite(v) && v > 0 ? v : undefined;
}

// Uyarıdaki sınır kullanıcının seçtiği birimle yazılır.
let uyariBirimi: Birim = "cm";

function olc(o: Record<string, number>, tur: KalipTuru, id: string, uyar: string[]): number {
  const d = kalipTanimi(tur).olculer.find((x) => x.id === id)!;
  const v = olcuOku(o, id);
  if (v == null) return d.varsayilan;
  if (v < d.min || v > d.max) {
    uyar.push(`${d.ad} (${olcuYaz(d.min, uyariBirimi, YEREL)} – ${olcuYaz(d.max, uyariBirimi, YEREL)}): ${t("sınır dışındaydı, en yakın sınır kullanıldı.")}`);
    return sinirla(v, d.min, d.max);
  }
  return yuvarla(v, 0.1);
}

/** Ölçülerden kalıp. Eksik ölçüde varsayılan, sınır dışındakinde en yakın sınır kullanılır ve uyarı yazılır. */
export function kalipYap(tur: KalipTuru, olculer: Record<string, number>, birim: Birim = "cm"): Kalip {
  uyariBirimi = birim;
  const uyar: string[] = [];
  if (tur === "kese") return kese(olculer, uyar);
  if (tur === "etek") return etek(olculer, uyar);
  return tisort(olculer, uyar);
}

export function varsayilanOlculer(tur: KalipTuru): Record<string, number> {
  return Object.fromEntries(kalipTanimi(tur).olculer.map((o) => [o.id, o.varsayilan]));
}

// ---------- Birim ----------

export type Birim = "cm" | "in";
export const INC = 2.54;

const KESIR = ["", "⅛", "¼", "⅜", "½", "⅝", "¾", "⅞"];

/** Ölçüyü seçilen birimde yazar: santim 0,5'e yuvarlanır; inç ABD kalıplarındaki gibi kesirle, 4 inçten kısası
 *  1/8'e (1 cm = ⅜ in, 1,5 cm = ⅝ in), uzunu 1/4'e. Sunucudaki kalipOlcu ile aynı. */
export function olcuYaz(cm: number, birim: Birim, yerel = "tr-TR"): string {
  if (birim === "in") {
    const inc = cm / INC;
    const adim = inc < 4 ? 8 : 4;
    const sekizde = Math.round(inc * adim) * (8 / adim);
    const tam = Math.floor(sekizde / 8);
    const kes = sekizde % 8;
    return `${tam || !kes ? tam : ""}${KESIR[kes]} in`;
  }
  return `${(Math.round(cm * 2) / 2).toLocaleString(yerel, { maximumFractionDigits: 1 })} cm`;
}

/** Sunucuya giden kalıp özeti: ölçüler (cm), adımlara giren sayılar, birim ve kâğıt. Kalıp çizimi telefonda kalır. */
export function kalipOzeti(k: Kalip, birim: Birim, kagit: "A4" | "Letter") {
  return { tur: k.tur, olculer: { ...k.olculer }, degerler: { ...k.degerler }, birim, kagit };
}
export type KalipOzeti = ReturnType<typeof kalipOzeti>;

export const cmden = (cm: number, birim: Birim) => (birim === "in" ? cm / INC : cm);
export const cme = (v: number, birim: Birim) => (birim === "in" ? v * INC : v);
