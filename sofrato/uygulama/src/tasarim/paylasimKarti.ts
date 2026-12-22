// "Pişirdim" kartı: kullanıcının kendi fotoğrafı, tarif adı ve adım şeridiyle 1080×1350
// (Instagram gönderisinin 4:5 oranı; hikâyede ve WhatsApp'ta da bütün görünür) görsel.
// Kart telefonda çizilir; fotoğraf sunucuya gitmez, yalnız kullanıcının seçtiği yere paylaşılır.
// Renkler temel.css değişkenlerinden ve tarifin renginden okunur; başlık Fraunces, yazılar Figtree.

import { VARSAYILAN_VURGU, vurguRenkleri } from "../cekirdek/yardimci";
import type { Tarif } from "../icerik/tipler";
import simgeAdres from "../varliklar/simge-144.png";
import { tarihBicimi } from "../dil/bicim";
import { t } from "../dil/dil";

export const KART = { g: 1080, y: 1350 } as const;
const KENAR = 64;
const BASLIK = '"Fraunces Variable"';
const GOVDE = '"Figtree Variable"';

export type KartFoto = { kaynak: CanvasImageSource; g: number; y: number };

export type KartVerisi = {
  baslik: string;
  /** Tarifin rengi */
  renk?: string;
  /** Bitti: "Pişirdim"; sürüyor: "Sofrato'da · 4/10 adım" */
  bitti: boolean;
  tamam: number;
  toplam: number;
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

/** Karttaki etiket: pişti mi, kaç adımda. Adımsız (serbest) pişirmede yalnız "Sofrato'da". */
export function kartEtiketi(bitti: boolean, tamam: number, toplam: number): string {
  if (bitti) return t("Pişirdim");
  return toplam > 0 ? t("Sofrato'da · {0}/{1} adım", tamam, toplam) : t("Sofrato'da");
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
      document.fonts.load(`560 100px ${BASLIK}`),
      document.fonts.load(`italic 560 40px ${BASLIK}`),
      document.fonts.load(`650 28px ${GOVDE}`),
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

function cizgi(g: Tuval, y: number, renk: string) {
  g.fillStyle = renk;
  g.fillRect(KENAR, y, KART.g - 2 * KENAR, 2);
}

/** Kartı çizer ve JPEG olarak döndürür. */
export async function kartCiz(v: KartVerisi): Promise<Blob> {
  await yaziHazir();
  const simge = await resim(simgeAdres).catch(() => null);
  const tuval = document.createElement("canvas");
  tuval.width = KART.g;
  tuval.height = KART.y;
  const g = tuval.getContext("2d") as Tuval | null;
  if (!g) throw new Error("tuval");

  const kagit = css("--kagit");
  const murekkep = css("--murekkep");
  const ikincil = css("--ikincil");
  const cizgiRenk = css("--cizgi");
  const soluk = css("--soluk");
  const renk = vurguRenkleri(v.renk ?? VARSAYILAN_VURGU);

  // Krem kâğıt (yemek kitabı sayfası)
  g.fillStyle = kagit;
  g.fillRect(0, 0, KART.g, KART.y);

  // Üst satır: etiket ve tarih, altında ince çizgi
  g.textBaseline = "alphabetic";
  yazi(g, `italic 560 40px ${BASLIK}`, false, "0px");
  g.textAlign = "left";
  g.fillStyle = renk.yazi;
  g.fillText(kartEtiketi(v.bitti, v.tamam, v.toplam), KENAR, 100);
  g.textAlign = "right";
  g.fillStyle = ikincil;
  yazi(g, `600 28px ${GOVDE}`, false, "0px");
  g.fillText(tarihBicimi()(v.tarih ?? new Date()), KART.g - KENAR, 100);
  cizgi(g, 124, cizgiRenk);

  // Başlık: tarifin adı, en çok iki satır, sığana dek küçülür
  const genislik = KART.g - 2 * KENAR;
  let boyut = 112;
  let satirlar: string[] | null = null;
  for (boyut of [112, 100, 90, 80, 70, 62]) {
    yazi(g, `560 ${boyut}px ${BASLIK}`, false, `${-boyut * 0.035}px`);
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
  g.roundRect(KENAR, fotoUst, genislik, fotoAlt - fotoUst, 28);
  g.clip();
  g.drawImage(v.foto.kaynak, k.x, k.y, k.gen, k.yuk, KENAR, fotoUst, genislik, fotoAlt - fotoUst);
  g.restore();

  // Adım şeridi: bitince hepsi tarifin renginde; sürerken yapılan adımlar renkli, kalanı soluk
  const n = Math.max(1, v.toplam || 1);
  const aralik = 10;
  const parca = (genislik - aralik * (n - 1)) / n;
  for (let i = 0; i < n; i++) {
    g.fillStyle = v.bitti || v.toplam === 0 || i < v.tamam ? renk.yazi : soluk;
    g.beginPath();
    g.roundRect(KENAR + i * (parca + aralik), 1158, parca, 14, 7);
    g.fill();
  }

  // Alt: uygulama simgesi, adı ve adresi
  cizgi(g, 1212, cizgiRenk);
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
  yazi(g, `600 44px ${BASLIK}`, false, "-2px");
  g.fillText("Sofrato", KENAR + 92, ust + 36);
  yazi(g, `500 25px ${GOVDE}`, false, "0px");
  g.fillStyle = ikincil;
  g.fillText(t("Canlı yapay zekâ şefin"), KENAR + 92, ust + 68);
  g.textAlign = "right";
  yazi(g, `650 25px ${GOVDE}`, false, "0px");
  g.fillStyle = murekkep;
  g.fillText("sofrato.vardan.systems", KART.g - KENAR, ust + 34);
  yazi(g, `500 23px ${GOVDE}`, false, "0px");
  g.fillStyle = ikincil;
  g.fillText("App Store · Google Play", KART.g - KENAR, ust + 68);

  return await new Promise<Blob>((ok, hata) => tuval.toBlob((b) => (b ? ok(b) : hata(new Error("kart"))), "image/jpeg", 0.9));
}
