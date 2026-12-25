// Paylaşım kartı: 1080×1920 (Instagram ve TikTok hikâyesi, WhatsApp durumu). Üstünden ışık vuran keten örtüde bir kâğıt; kâğıdın
// üst kenarına baskı fotoğraf, tarot kartları, altıgram ya da okumanın nesnesi biner, altında okumanın özü yazar. Marka, hikâyede
// hesap adının durduğu üst şeridin altındadır. Kart uygulamanın görünümünden bağımsız olarak gündüz masasıdır (renkler
// temel.css'in açık görünümüyle, nesneler ekrandakiyle aynı). Telefonda çizilir, sunucuya gitmez.

import { t } from "../dil/dil";
import { boySec, kirp, satirla, tekSatir } from "./satir";

export type KartIcerigi = {
  /** Kâğıdın ilk satırı: okuma türü ve tarih. */
  ust: string;
  /** Büyük başlık (kartlar, altıgram, burç, kişiler...). */
  baslik: string;
  /** Başlığın yerine büyük yazılan söz (rehberin kapanış sözü, portrenin imza cümlesi). */
  soz?: string;
  /** Başlığın altında ikinci satır (kartların adları, uyum özeti...). */
  alt?: string;
  /** Gövde metni (rehberin özeti, günün yorumu). */
  metin?: string;
  /** Altta etiketler (semboller, kartlar). */
  etiketler?: string[];
  /** Okumanın fotoğrafı (fincan, kartlar; data: adresi). */
  foto?: string | null;
  /** I Ching: altı çizgi (6, 7, 8, 9), alttan üste; ayrı bir kâğıda çizilir. */
  cizgiler?: number[];
  /** Tarot: kartların resimleri; fotoğraf yoksa kâğıdın üstüne yan yana dizilir, ters kart baş aşağı. */
  kartlar?: { resim: string; ters: boolean }[];
  /** Fotoğrafı, kartı ya da altıgramı olmayan kartta kâğıdın üstünde duran nesne (tasarim/nesne/ altındaki ad). */
  nesne?: string;
};

const NESNELER = import.meta.glob<string>("../tasarim/nesne/*.webp", { eager: true, query: "?url", import: "default" });
const nesneYukle = (ad?: string) => {
  const adres = ad && NESNELER[`../tasarim/nesne/${ad}.webp`];
  return adres ? resimYukle(adres) : Promise.resolve(null);
};

const G = 1080;
const Y = 1920;
/** Kâğıdın örtüye, yazının kâğıda uzaklığı. */
const DIS = 60;
const IC = 64;
const GENIS = G - (DIS + IC) * 2;
/** Kâğıdın durabileceği en üst ve en alt yer (üstünde marka, altında davet ve adres). */
const UST_SINIR = 330;
const ALT_SINIR = 1652;

const ORTU = "#cfdad6";
const KAGIT = "#fbfaf5";
const KETEN = "#e2e8e3";
const MUREKKEP = "#1d2a2b";
const IKINCIL = "#435452";
const VURGU = "#a3262a";
const GOLGE = "rgba(29, 42, 43, 0.3)";

type Cizer = CanvasRenderingContext2D;

function yuvarlak(x: Cizer, sx: number, sy: number, w: number, h: number, r: number) {
  x.beginPath();
  x.moveTo(sx + r, sy);
  x.arcTo(sx + w, sy, sx + w, sy + h, r);
  x.arcTo(sx + w, sy + h, sx, sy + h, r);
  x.arcTo(sx, sy + h, sx, sy, r);
  x.arcTo(sx, sy, sx + w, sy, r);
  x.closePath();
}

/** Örtüye düşen gölgeyle dolu şekil: önce ışığın uzattığı geniş gölge, sonra kenara yapışık koyu gölge. */
function golgeli(x: Cizer, renk: string | CanvasGradient, ciz: () => void) {
  for (const [bulanik, sag, asagi] of [[70, 16, 44], [12, 2, 5]]) {
    x.save();
    x.shadowColor = GOLGE;
    x.shadowBlur = bulanik;
    x.shadowOffsetX = sag;
    x.shadowOffsetY = asagi;
    x.fillStyle = renk;
    ciz();
    x.fill();
    x.restore();
  }
}

/** Kâğıdın üstüne vuran ışık (temel.css --kart-isik): sol üst parlak, sağ alt sıcak. */
function kagitIsigi(x: Cizer, sx: number, sy: number, w: number, h: number): CanvasGradient {
  const g = x.createLinearGradient(sx, sy, sx + w * 0.2, sy + h);
  g.addColorStop(0, "#fffefb");
  g.addColorStop(0.46, KAGIT);
  g.addColorStop(1, "#f0ecdf");
  return g;
}

/** Nesne resmi, en ve boy sınırına sığdırılır; ortası 0,0. Gölgesi resmin içindedir. */
function nesneCiz(x: Cizer, r: HTMLImageElement, en: number, boy = en) {
  const o = Math.min(en / r.width, boy / r.height);
  x.drawImage(r, (-r.width * o) / 2, (-r.height * o) / 2, r.width * o, r.height * o);
}

function resimYukle(src: string): Promise<HTMLImageElement | null> {
  return new Promise((ok) => {
    const r = new Image();
    r.onload = () => ok(r);
    r.onerror = () => ok(null);
    r.src = src;
  });
}

/** Örtü: keten dokusu, sol üstten vuran ışık, altta toplanan gölge. */
function ortuCiz(x: Cizer, doku: HTMLImageElement | null) {
  x.fillStyle = ORTU;
  x.fillRect(0, 0, G, Y);
  const desen = doku && x.createPattern(doku, "repeat");
  if (desen) {
    x.fillStyle = desen;
    x.fillRect(0, 0, G, Y);
  }
  for (const [mx, my, r, renk] of [[130, -60, 1250, "255, 255, 255, 0.5"], [G, Y + 120, 1150, "29, 42, 43, 0.2"]] as const) {
    const g = x.createRadialGradient(mx, my, 0, mx, my, r);
    g.addColorStop(0, `rgba(${renk})`);
    g.addColorStop(1, `rgba(${renk.replace(/[^,]+$/, " 0")})`);
    x.fillStyle = g;
    x.fillRect(0, 0, G, Y);
  }
}

/** Hikâye kartını çizer; JPEG döndürür (uygulamalara hızlı gider). */
export async function hikayeKarti(k: KartIcerigi): Promise<Blob | null> {
  const aile = getComputedStyle(document.documentElement).getPropertyValue("--govde").trim() || "sans-serif";
  const tumu = [k.ust, k.baslik, k.soz ?? "", k.alt ?? "", k.metin ?? "", ...(k.etiketler ?? []), "Mantia mantia.vardan.systems"].join(" ");
  await Promise.all([760, 660, 560, 480].map((kalinlik) => document.fonts.load(`${kalinlik} 42px ${aile}`, tumu))).catch(() => {});
  const foto = k.foto ? await resimYukle(k.foto) : null;
  const kartlar = foto ? [] : (await Promise.all((k.kartlar ?? []).map(async (c) => ({ ters: c.ters, resim: await resimYukle(c.resim) })))).filter((c) => c.resim);
  const [doku, nesne, yanNesne] = await Promise.all([
    nesneYukle("ortu-acik"),
    foto || kartlar.length ? null : nesneYukle(k.nesne),
    // Baskının ya da altıgram kâğıdının köşesinde duran eşya: fincan, paralar.
    nesneYukle(foto && (k.nesne === "kahve" || k.nesne === "cay") ? k.nesne : k.cizgiler?.length === 6 ? "iching" : undefined),
  ]);
  const cizgiler = !foto && k.cizgiler?.length === 6 ? k.cizgiler : null;

  const c = document.createElement("canvas");
  c.width = G;
  c.height = Y;
  const x = c.getContext("2d");
  if (!x) return null;
  const rtl = document.documentElement.dir === "rtl";
  const yon = rtl ? "rtl" : "ltr";
  /** Satır başı: sağdan sola yazılarda sağ kenar. */
  const BAS = rtl ? G - DIS - IC : DIS + IC;
  /** Dar başlık; "semi-condensed" tanınmazsa (eski WebView) olağan genişlik. */
  const yazi = (kalinlik: number, boy: number, dar = false) => {
    x.font = `${kalinlik} ${boy}px ${aile}`;
    if (dar) x.font = `semi-condensed ${kalinlik} ${boy}px ${aile}`;
  };
  x.textBaseline = "alphabetic";
  x.direction = yon;
  x.textAlign = "start";

  // Ölçü: önce bütün blokların satırları, sonra dikey yerleşim.
  // Söz başlıktan uzundur: daha küçük ve en çok beş satır (üç satır alt yazı ve iki sıra etiketle de sınırı aşmaz).
  const baslikYazi = k.soz?.trim() || k.baslik;
  const [boylar, enCok] = k.soz?.trim() ? ([[88, 78, 68, 60, 54], 5] as const) : ([[104, 90, 76], 3] as const);
  const baslikYaz = (boy: number) => yazi(660, boy, true);
  let baslikBoyu = boySec(x, baslikYazi, boylar, enCok, GENIS, baslikYaz);
  baslikYaz(baslikBoyu);
  // Üç uzun kart adı yine sığmıyorsa kesmek yerine biraz daha küçülür.
  if (satirla(x, baslikYazi, GENIS).length > enCok) baslikYaz((baslikBoyu = boySec(x, baslikYazi, [64, 54, 48], enCok, GENIS, baslikYaz)));
  const baslikSatir = kirp(x, satirla(x, baslikYazi, GENIS), enCok, GENIS);
  yazi(560, 44);
  const altSatir = k.alt ? kirp(x, satirla(x, k.alt, GENIS), 3, GENIS) : [];

  yazi(620, 32);
  const etiketler = (k.etiketler ?? []).filter(Boolean).slice(0, 8);
  const etiketSirasi: { metin: string; w: number }[][] = [];
  for (const e of etiketler) {
    const metin = tekSatir(x, e, 520);
    const w = x.measureText(metin).width + 44;
    const son = etiketSirasi.at(-1);
    if (son && son.reduce((a, b) => a + b.w + 14, 0) + w <= GENIS) son.push({ metin, w });
    else if (etiketSirasi.length < 2) etiketSirasi.push([{ metin, w }]);
  }

  const baslikAraligi = Math.round(baslikBoyu * 1.08);
  const ALT_ARALIK = 58;
  const METIN_ARALIK = 60;
  const ETIKET_ARALIK = 76;
  yazi(480, 42);
  // Kart bir bakışta okunur: uzun yorumun başı yazar, gerisi uygulamadadır.
  const tumMetin = k.metin ? kirp(x, satirla(x, k.metin, GENIS), 6, GENIS) : [];
  // Kâğıtta metin dışında kalan: kenarlar, ilk satır, başlık, ikinci satır ve etiketler.
  const sabit =
    IC * 2 +
    66 +
    baslikSatir.length * baslikAraligi +
    (altSatir.length ? 14 + altSatir.length * ALT_ARALIK : 0) +
    (tumMetin.length ? 34 : 0) +
    (etiketSirasi.length ? 34 + etiketSirasi.length * ETIKET_ARALIK - 16 : 0);
  // Yer varsa üstteki nesne büyür, metin uzunsa küçülür; yine sığmazsa metin üç noktayla kesilir.
  const tamBoy = foto ? 760 : cizgiler ? 500 : kartlar.length ? (kartlar.length === 1 ? 720 : 600) : nesne ? 430 : 0;
  let nesneBoyu = 0;
  let metinYeri = 0;
  for (const oran of [1.2, 1.1, 1, 0.9, 0.8, 0.7, 0.6, 0.5]) {
    nesneBoyu = Math.round(tamBoy * oran);
    const yer = ALT_SINIR - UST_SINIR - nesneBoyu - sabit;
    metinYeri = Math.max(0, yer);
    // Metinsiz kartta da uzun söz ve kart adları sınırı aşmasın.
    if (yer >= 0 && Math.floor(metinYeri / METIN_ARALIK) >= tumMetin.length) break;
  }
  yazi(480, 42);
  // İki satır bile sığmıyorsa metin hiç yazılmaz: kâğıt alttaki yapay zekâ bildirimine taşmasın.
  const sigan = Math.floor(metinYeri / METIN_ARALIK);
  const metinSatir = sigan >= Math.min(2, tumMetin.length) ? kirp(x, tumMetin, sigan, GENIS) : [];
  const kagitBoyu = sabit + metinSatir.length * METIN_ARALIK - (tumMetin.length && !metinSatir.length ? 34 : 0);
  const ustBosluk = Math.max(0, Math.round((ALT_SINIR - UST_SINIR - nesneBoyu - kagitBoyu) / 2));
  const nesneY = UST_SINIR + ustBosluk;
  const kagitY = nesneY + nesneBoyu;

  ortuCiz(x, doku);

  // Marka: "Mantia", i'nin noktası hilal (Marka.svelte ile aynı).
  x.direction = "ltr";
  x.textAlign = "left";
  yazi(760, 88, true);
  const parcalar = ["Mant", "ı", "a"];
  const genislikler = parcalar.map((p) => x.measureText(p).width);
  let mx = G / 2 - genislikler.reduce((a, b) => a + b, 0) / 2;
  const markaY = 268;
  parcalar.forEach((p, i) => {
    x.fillStyle = MUREKKEP;
    x.fillText(p, mx, markaY);
    if (i === 1) {
      const hilal = new Path2D("M19.8 14.6A8.3 8.3 0 1 1 9.4 4.2a6.6 6.6 0 0 0 10.4 10.4Z");
      const boy = 88 * 0.4;
      x.save();
      x.translate(mx + genislikler[1] / 2, markaY - 88 * 0.73);
      x.rotate((-22 * Math.PI) / 180);
      x.scale(boy / 24, boy / 24);
      x.translate(-12, -12);
      x.fillStyle = VURGU;
      x.fill(hilal);
      x.restore();
    }
    mx += genislikler[i];
  });

  // Okumanın kendisi: baskı, kartlar ve altıgram kâğıdı alttaki kâğıdın altına biraz girer; eşya ve nesne en üstte durur.
  x.save();
  if (foto) {
    const PAY = 26;
    const w = Math.round(nesneBoyu * 0.9);
    const h = nesneBoyu + 46;
    x.translate(G / 2 - (yanNesne ? (rtl ? -70 : 70) : 0), nesneY + h / 2);
    x.rotate(-0.035);
    golgeli(x, kagitIsigi(x, -w / 2, -h / 2, w, h), () => {
      x.beginPath();
      x.rect(-w / 2, -h / 2, w, h);
    });
    const [iw, ih] = [w - PAY * 2, h - PAY * 2];
    x.beginPath();
    x.rect(-iw / 2, -ih / 2, iw, ih);
    x.clip();
    const oran = Math.max(iw / foto.width, ih / foto.height);
    x.drawImage(foto, (-foto.width * oran) / 2, (-foto.height * oran) / 2, foto.width * oran, foto.height * oran);
  } else if (cizgiler) {
    // Altıgram: alttan üste altı çizgi; değişen çizgiler (6, 9) kırmızı.
    const kare = nesneBoyu + 30;
    x.translate(G / 2 + (rtl ? 60 : -60), nesneY + kare / 2);
    x.rotate(-0.025);
    golgeli(x, kagitIsigi(x, (-kare * 1.12) / 2, -kare / 2, kare * 1.12, kare), () => {
      x.beginPath();
      x.rect((-kare * 1.12) / 2, -kare / 2, kare * 1.12, kare);
    });
    const w = kare * 0.76;
    const h = kare * 0.07;
    const ara = (kare * 0.66 - h * 6) / 5;
    cizgiler.forEach((c, i) => {
      const cy = kare * 0.31 - h - i * (h + ara);
      x.fillStyle = c === 6 || c === 9 ? VURGU : MUREKKEP;
      if (c === 7 || c === 9) x.fillRect(-w / 2, cy, w, h);
      else {
        x.fillRect(-w / 2, cy, w * 0.43, h);
        x.fillRect(w * 0.07, cy, w * 0.43, h);
      }
    });
  } else if (kartlar.length) {
    // Tarot kartları elden bırakılmış gibi üst üste biner: ortadaki düz ve üstte, yandakiler eğik.
    const h = nesneBoyu + 34;
    const w = h * 0.61;
    const yerler = kartlar.map((c, i) => ({ ...c, yer: (rtl ? kartlar.length - 1 - i : i) - (kartlar.length - 1) / 2 }));
    const ara = Math.min(w * 0.88, (G - DIS * 2 - 60 - w) / Math.max(1, kartlar.length - 1));
    for (const c of yerler.sort((a, b) => Math.abs(b.yer) - Math.abs(a.yer))) {
      x.save();
      x.translate(G / 2 + c.yer * ara, nesneY + h / 2 + Math.abs(c.yer) * 26);
      x.rotate((kartlar.length === 1 ? -0.03 : c.yer * 0.09) + (c.ters ? Math.PI : 0));
      golgeli(x, MUREKKEP, () => yuvarlak(x, -w / 2, -h / 2, w, h, 18));
      yuvarlak(x, -w / 2, -h / 2, w, h, 18);
      x.clip();
      x.drawImage(c.resim!, -w / 2, -h / 2, w, h);
      x.lineWidth = 6;
      x.strokeStyle = "rgba(235, 204, 148, 0.7)";
      yuvarlak(x, -w / 2, -h / 2, w, h, 18);
      x.stroke();
      x.restore();
    }
  }
  x.restore();

  golgeli(x, kagitIsigi(x, DIS, kagitY, G - DIS * 2, kagitBoyu), () => yuvarlak(x, DIS, kagitY, G - DIS * 2, kagitBoyu, 10));

  // Eşya baskının köşesine, nesne kâğıdın üst kenarına biner.
  if (yanNesne && nesneBoyu > 300) {
    x.save();
    x.translate(rtl ? 215 : G - 215, kagitY - (foto ? 150 : 130));
    nesneCiz(x, yanNesne, foto ? 400 : 330);
    x.restore();
  } else if (nesne) {
    x.save();
    x.translate(G / 2, nesneY + nesneBoyu / 2 + 10);
    nesneCiz(x, nesne, 640, nesneBoyu + 60);
    x.restore();
  }

  x.direction = yon;
  x.textAlign = "start";
  let y = kagitY + IC;
  x.fillStyle = IKINCIL;
  yazi(560, 34);
  x.fillText(tekSatir(x, k.ust, GENIS), BAS, y + 30);
  y += 66;

  x.fillStyle = MUREKKEP;
  baslikYaz(baslikBoyu);
  for (const s of baslikSatir) {
    y += baslikAraligi;
    x.fillText(s, BAS, y - Math.round(baslikBoyu * 0.2));
  }

  if (altSatir.length) {
    y += 14;
    x.fillStyle = IKINCIL;
    yazi(560, 44);
    for (const s of altSatir) {
      y += ALT_ARALIK;
      x.fillText(s, BAS, y - 14);
    }
  }

  if (metinSatir.length) {
    y += 34;
    x.fillStyle = MUREKKEP;
    yazi(480, 42);
    for (const s of metinSatir) {
      y += METIN_ARALIK;
      x.fillText(s, BAS, y - 17);
    }
  }

  if (etiketSirasi.length) {
    y += 34;
    yazi(620, 32);
    x.textAlign = "center";
    for (const sira of etiketSirasi) {
      let ex = 0;
      for (const e of sira) {
        const sol = rtl ? BAS - ex - e.w : BAS + ex;
        x.fillStyle = KETEN;
        yuvarlak(x, sol, y, e.w, 60, 8);
        x.fill();
        x.fillStyle = MUREKKEP;
        x.fillText(e.metin, sol + e.w / 2, y + 41);
        ex += e.w + 14;
      }
      y += ETIKET_ARALIK;
    }
  }

  // Alt yazı: davet, adres, eğlence notu.
  x.textAlign = "center";
  x.fillStyle = MUREKKEP;
  // Yapay zekâ bildirimi kesilmez: uzun dillerde (Makedonca) yazı küçülür.
  const davet = t("Read live with your AI guide");
  yazi(560, boySec(x, davet, [36, 32, 28], 1, G - DIS * 2, (boy) => yazi(560, boy)));
  x.fillText(tekSatir(x, davet, G - DIS * 2), G / 2, 1732);
  x.direction = "ltr";
  x.fillStyle = VURGU;
  yazi(700, 40);
  x.fillText("mantia.vardan.systems", G / 2, 1787);
  x.direction = yon;
  x.fillStyle = IKINCIL;
  const not = t("For entertainment and self-reflection.");
  yazi(500, boySec(x, not, [30, 26], 1, G - DIS * 2, (boy) => yazi(500, boy)));
  x.fillText(tekSatir(x, not, G - DIS * 2), G / 2, 1837);

  return await new Promise<Blob | null>((ok) => c.toBlob((b) => ok(b), "image/jpeg", 0.9));
}
