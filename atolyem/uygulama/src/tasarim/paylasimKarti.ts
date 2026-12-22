// "Bitirdim" kartı: kullanıcının kendi fotoğrafı, proje adı ve atölyenin şeridiyle (örgüde projenin şeması) 1080×1350
// (Instagram gönderisinin 4:5 oranı; hikâyede ve WhatsApp'ta da bütün görünür) görsel.
// Kart telefonda çizilir; fotoğraf sunucuya gitmez, yalnız kullanıcının seçtiği yere paylaşılır.
// Renkler temel.css değişkenlerinden ve projenin ip renginden okunur.

import { INGILIZCE, MARKA, t as cevir, YEREL } from "../cekirdek/dil";
import { ISARETLER, type Parca } from "./simgeler";
import { VARSAYILAN_VURGU, vurguRenkleri } from "../cekirdek/yardimci";
import { semaCikar, serit, type Isaret } from "../icerik/sema";
import { atolyesi, type Proje } from "../icerik/tipler";
import simgeAdres from "../varliklar/simge-144.png";

export const KART = { g: 1080, y: 1350 } as const;
const KENAR = 64;
const GOVDE = '"Archivo Variable"';
const MONO = '"JetBrains Mono Variable"';

export type KartFoto = { kaynak: CanvasImageSource; g: number; y: number };

export type KartVerisi = {
  baslik: string;
  /** Projenin ip rengi */
  renk?: string;
  /** Bitti: "BİTİRDİM"; sürüyor: "ATÖLYEMDE · 4/10 ADIM" */
  bitti: boolean;
  tamam: number;
  toplam: number;
  /** Fotoğrafın altındaki şerit (kartSeridi) */
  serit: Parca[][];
  foto: KartFoto;
  tarih?: Date;
};

/** Metni en çok `enCok` satıra böler; sığmazsa null döner. */
export function satirlaraBol(metin: string, olc: (s: string) => number, genislik: number, enCok = 2): string[] | null {
  const satirlar: string[] = [];
  let satir = "";
  for (const k of metin.trim().split(/\s+/)) {
    const aday = satir ? `${satir} ${k}` : k;
    if (olc(aday) <= genislik) {
      satir = aday;
      continue;
    }
    if (!satir || olc(k) > genislik) return null;
    satirlar.push(satir);
    satir = k;
  }
  if (satir) satirlar.push(satir);
  return satirlar.length && satirlar.length <= enCok ? satirlar : null;
}

/** Kaynaktan, hedef kutuyu boşluksuz dolduracak ortadaki parça (CSS object-fit: cover). */
export function kapak(kg: number, ky: number, hg: number, hy: number) {
  const o = Math.max(hg / kg, hy / ky);
  const gen = hg / o;
  const yuk = hy / o;
  return { x: (kg - gen) / 2, y: (ky - yuk) / 2, gen, yuk };
}

/** Karttaki etiket: bitti ya da kaç adımda olduğu. Adımsız (serbest) çalışmada yalnız "ATÖLYEMDE". */
export function kartEtiketi(bitti: boolean, tamam: number, toplam: number): string {
  if (bitti) return cevir("BİTİRDİM");
  return toplam > 0 ? cevir("ATÖLYEMDE · {tamam}/{toplam} ADIM", { tamam, toplam }) : cevir("ATÖLYEMDE");
}

/**
 * Şerit için işaretler: projenin şemalı son adımı; yoksa tığda sık iğne ve arttırma, şişte düz ve
 * ters ilmek.
 */
export function kartIsaretleri(p: Proje, uzunluk = 17): Isaret[] {
  for (let i = p.adimlar.length - 1; i >= 0; i--) {
    const s = semaCikar(p.adimlar[i], p.id);
    if (s && s.birim.length > 1) {
      const dizi = serit({ ...s, tekrar: null }, uzunluk);
      return Array.from({ length: uzunluk }, (_, k) => dizi[k % dizi.length]);
    }
  }
  const birim: Isaret[] = p.id.startsWith("sis-") ? ["duz", "duz", "ters", "ters"] : ["sik", "sik", "sik", "artir"];
  return Array.from({ length: uzunluk }, (_, k) => birim[k % birim.length]);
}

const DIKIS: Parca[] = [{ p: "M3 10h14" }];
const PAPATYA: Parca[] = [{ c: [10, 10, 1.6] }, { e: [10, 4.4, 2.3, 3.4] }, { e: [10, 15.6, 2.3, 3.4] }, { e: [4.4, 10, 3.4, 2.3] }, { e: [15.6, 10, 3.4, 2.3] }];
const DUGME: Parca[] = [{ c: [10, 10, 7.5] }, { c: [7.6, 7.6, 0.8] }, { c: [12.4, 7.6, 0.8] }, { c: [7.6, 12.4, 0.8] }, { c: [12.4, 12.4, 0.8] }];
// Boncukların ipi, işaretler arasındaki 7 birimlik boşluğu da geçer.
const BONCUK: Parca[] = [{ c: [10, 10, 7.5] }, { p: "M-3.5 10h6M17.5 10h6" }];
const ARA_BONCUK: Parca[] = [{ c: [10, 10, 3.4] }, { p: "M-3.5 10h10.1M13.4 10h10.1" }];
const KEMER: Parca[] = [{ p: "M3 16.5v-5.5a7 7 0 0 1 14 0v5.5zM7.4 16.5v-5.5a2.6 2.6 0 0 1 5.2 0v5.5" }];
const YUVARLAK: Parca[] = [{ c: [10, 10, 7] }, { c: [10, 10, 2.4] }];
const DAMLA: Parca[] = [{ p: "M10 2.8c4 3.6 6 6.4 6 9a6 6 0 0 1-12 0c0-2.6 2-5.4 6-9z" }];

/** Örgü dışındaki atölyelerin şeridi: nakışta düz dikiş ve papatya, boncukta ipe dizili boncuk, kilde kesilmiş şekiller. */
const MOTIF: Record<string, Parca[][]> = {
  nakis: [DIKIS, DIKIS, PAPATYA],
  dikis: [DIKIS, DIKIS, DUGME],
  boncuk: [BONCUK, ARA_BONCUK],
  kil: [KEMER, YUVARLAK, DAMLA],
};

/** Karttaki şerit: örgüde projenin şeması, ötekilerde atölyenin motifi. */
export function kartSeridi(p: Proje): Parca[][] {
  return MOTIF[atolyesi(p)] ?? kartIsaretleri(p).map((i) => ISARETLER[i]);
}

const css = (ad: string) => getComputedStyle(document.documentElement).getPropertyValue(ad).trim();

type Tuval = CanvasRenderingContext2D & { fontStretch?: string; letterSpacing?: string };

function yazi(g: Tuval, font: string, dar = false, aralik = "0px") {
  g.font = font;
  if ("fontStretch" in g) g.fontStretch = dar ? "condensed" : "normal";
  if ("letterSpacing" in g) g.letterSpacing = aralik;
}

async function yaziHazir() {
  try {
    await Promise.all([
      document.fonts.load(`780 100px ${GOVDE}`),
      document.fonts.load(`600 40px ${GOVDE}`),
      document.fonts.load(`600 28px ${MONO}`),
    ]);
  } catch {
    // Yazı tipi yüklenemezse sistem yazısıyla çizilir.
  }
}

function resim(adres: string): Promise<HTMLImageElement> {
  return new Promise((ok, hata) => {
    const im = new Image();
    im.onload = () => ok(im);
    im.onerror = () => hata(new Error("resim"));
    im.src = adres;
  });
}

/** Dersin son karesi (data: adresi) ya da galeriden seçilen dosya. Fotoğrafın yönü dosyadan okunur. */
export async function adrestenFoto(adres: string): Promise<KartFoto> {
  const im = await resim(adres);
  return { kaynak: im, g: im.naturalWidth, y: im.naturalHeight };
}

export async function dosyadanFoto(f: Blob): Promise<KartFoto> {
  const adres = URL.createObjectURL(f);
  try {
    return await adrestenFoto(adres);
  } finally {
    // Resim çözüldükten sonra adres gerekmez; çizim çözülmüş resimden yapılır.
    setTimeout(() => URL.revokeObjectURL(adres), 60_000);
  }
}

function isaretCiz(g: Tuval, parcalar: Parca[], x: number, y: number, boyut: number, kalinlik: number, renk: string) {
  const o = boyut / 20;
  g.save();
  g.translate(x, y);
  g.scale(o, o);
  g.strokeStyle = renk;
  g.lineWidth = kalinlik;
  g.lineCap = "round";
  g.lineJoin = "round";
  for (const s of parcalar) {
    g.beginPath();
    if (s.p) g.stroke(new Path2D(s.p));
    else if (s.r) {
      g.roundRect(s.r[0], s.r[1], s.r[2], s.r[3], s.r[4]);
      g.stroke();
    } else if (s.c) {
      g.arc(s.c[0], s.c[1], s.c[2], 0, Math.PI * 2);
      g.stroke();
    } else if (s.e) {
      g.ellipse(s.e[0], s.e[1], s.e[2], s.e[3], 0, 0, Math.PI * 2);
      g.stroke();
    }
  }
  g.restore();
}

function cizgi(g: Tuval, y: number, renk: string) {
  g.fillStyle = renk;
  g.fillRect(KENAR, y, KART.g - 2 * KENAR, 2);
}

/** Kartı çizer ve JPEG olarak döndürür. */
export async function kartCiz(v: KartVerisi): Promise<Blob> {
  await yaziHazir();
  const simge = await resim(simgeAdres).catch(() => null);
  const t = document.createElement("canvas");
  t.width = KART.g;
  t.height = KART.y;
  const g = t.getContext("2d") as Tuval | null;
  if (!g) throw new Error("tuval");

  const kagit = css("--kagit");
  const murekkep = css("--murekkep");
  const ikincil = css("--ikincil");
  const cizgiRenk = css("--cizgi");
  const soluk = css("--soluk");
  const renk = vurguRenkleri(v.renk ?? VARSAYILAN_VURGU);

  // Kâğıt ve nokta ızgarası (desen defteri sayfası)
  g.fillStyle = kagit;
  g.fillRect(0, 0, KART.g, KART.y);
  g.fillStyle = cizgiRenk;
  for (let y = 22; y < KART.y; y += 36)
    for (let x = 22; x < KART.g; x += 36) {
      g.beginPath();
      g.arc(x, y, 2.2, 0, Math.PI * 2);
      g.fill();
    }

  // Üst satır: etiket ve tarih, altında mürekkep çizgisi
  g.textBaseline = "alphabetic";
  yazi(g, `600 28px ${MONO}`, false, "2px");
  g.textAlign = "left";
  g.fillStyle = renk.yazi;
  g.fillText(kartEtiketi(v.bitti, v.tamam, v.toplam), KENAR, 100);
  g.textAlign = "right";
  g.fillStyle = ikincil;
  g.fillText((v.tarih ?? new Date()).toLocaleDateString(YEREL), KART.g - KENAR, 100);
  cizgi(g, 124, murekkep);

  // Başlık: projenin adı, en çok iki satır, sığana dek küçülür
  const genislik = KART.g - 2 * KENAR;
  let boyut = 112;
  let satirlar: string[] | null = null;
  for (boyut of [112, 100, 90, 80, 70, 62]) {
    yazi(g, `780 ${boyut}px ${GOVDE}`, true, `${-boyut * 0.015}px`);
    satirlar = satirlaraBol(v.baslik, (s) => g.measureText(s).width, genislik, 2);
    if (satirlar) break;
  }
  g.textAlign = "left";
  g.fillStyle = murekkep;
  let taban = 124 + 26 + boyut * 0.8;
  const liste = satirlar ?? [v.baslik];
  liste.forEach((s, i) => {
    if (i) taban += boyut * 0.96;
    g.fillText(s, KENAR, taban, genislik);
  });

  // Fotoğraf
  const fotoUst = Math.round(taban + boyut * 0.24 + 28);
  const fotoAlt = 1122;
  const k = kapak(v.foto.g, v.foto.y, genislik, fotoAlt - fotoUst);
  g.save();
  g.beginPath();
  g.roundRect(KENAR, fotoUst, genislik, fotoAlt - fotoUst, 8);
  g.clip();
  g.drawImage(v.foto.kaynak, k.x, k.y, k.gen, k.yuk, KENAR, fotoUst, genislik, fotoAlt - fotoUst);
  g.restore();

  // Şerit: bitince hepsi projenin renginde; sürerken yapılan kadarı renkli, kalanı soluk
  const adim = 54;
  const n = Math.floor((genislik + 14) / adim);
  const dolu = v.bitti || v.toplam === 0 ? n : Math.round((n * v.tamam) / v.toplam);
  for (let i = 0; i < n; i++) {
    isaretCiz(g, v.serit[i % v.serit.length], KENAR + i * adim, 1146, 40, 2.1, i < dolu ? renk.yazi : soluk);
  }

  // Alt: uygulama simgesi, adı ve adresi
  cizgi(g, 1212, murekkep);
  const ust = 1236;
  if (simge) {
    g.save();
    g.beginPath();
    g.roundRect(KENAR, ust, 72, 72, 16);
    g.clip();
    g.drawImage(simge, KENAR, ust, 72, 72);
    g.restore();
  }
  g.textAlign = "left";
  g.fillStyle = murekkep;
  yazi(g, `700 40px ${GOVDE}`, true, "0px");
  g.fillText(MARKA, KENAR + 92, ust + 34);
  yazi(g, `500 25px ${GOVDE}`, false, "0px");
  g.fillStyle = ikincil;
  g.fillText(cevir("Canlı el işi hocası"), KENAR + 92, ust + 68);
  g.textAlign = "right";
  yazi(g, `600 25px ${MONO}`, false, "0px");
  g.fillStyle = murekkep;
  g.fillText(INGILIZCE ? "myworkshop.si" : "atolyem.vardan.systems", KART.g - KENAR, ust + 34);
  yazi(g, `500 22px ${MONO}`, false, "1px");
  g.fillStyle = ikincil;
  g.fillText(cevir("UYGULAMAYI İNDİR"), KART.g - KENAR, ust + 68);

  return await new Promise<Blob>((ok, hata) => t.toBlob((b) => (b ? ok(b) : hata(new Error("kart"))), "image/jpeg", 0.9));
}
