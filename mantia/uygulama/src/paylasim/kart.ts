// Paylaşım kartı: 1080×1920 (Instagram ve TikTok hikâyesi, WhatsApp durumu) masa örtüsünün üstünde bir
// kâğıt: üstte baskı fotoğraf, tarot kartları, altıgram ya da harita çizimi, altta okumanın özü. Kart uygulamanın görünümünden
// bağımsız olarak gündüz masasıdır (renkler temel.css'in açık görünümüyle aynı). Telefonda çizilir, sunucuya gitmez.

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
  /** Kâğıdın arkasından harita çizimi çıkar (günlük yorum, doğum haritası, uyum). */
  harita?: boolean;
};

const G = 1080;
const Y = 1920;
/** Kâğıdın örtüye, yazının kâğıda uzaklığı. */
const DIS = 60;
const IC = 64;
const GENIS = G - (DIS + IC) * 2;
/** Kâğıdın durabileceği en üst ve en alt yer (üstünde marka, altında davet ve adres). */
const UST_SINIR = 262;
const ALT_SINIR = 1652;

const ORTU = "#cfdad6";
const IPLIK = "rgba(127, 159, 160, 0.26)";
const SERIT = "#7f9fae";
const KAGIT = "#fbfaf5";
const KETEN = "#e2e8e3";
const MUREKKEP = "#1d2a2b";
const IKINCIL = "#435452";
const VURGU = "#a3262a";
const MAVI = "#2d5e86";
const GOLGE = "rgba(29, 42, 43, 0.28)";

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

/** Örtüye düşen gölgeyle dolu şekil. */
function golgeli(x: Cizer, renk: string, ciz: () => void) {
  x.save();
  x.shadowColor = GOLGE;
  x.shadowBlur = 26;
  x.shadowOffsetY = 12;
  x.fillStyle = renk;
  ciz();
  x.fill();
  x.restore();
}

function resimYukle(src: string): Promise<HTMLImageElement | null> {
  return new Promise((ok) => {
    const r = new Image();
    r.onload = () => ok(r);
    r.onerror = () => ok(null);
    r.src = src;
  });
}

/** Örtü: iplik dokusu ve altta dokuma şerit. */
function ortuCiz(x: Cizer) {
  x.fillStyle = ORTU;
  x.fillRect(0, 0, G, Y);
  x.fillStyle = IPLIK;
  for (let i = 0; i < G; i += 8) x.fillRect(i, 0, 3, Y);
  for (let i = 0; i < Y; i += 8) x.fillRect(0, i, G, 3);
  x.fillStyle = SERIT;
  for (const [dy, h] of [[0, 8], [22, 34], [70, 8]]) x.fillRect(0, 1548 + dy, G, h);
}

/** Gökyüzüne dayanan kartta kâğıdın arkasından çıkan harita çizimi (masadaki nesneyle aynı; ortası 0,0). */
function harita(x: Cizer, r: number) {
  golgeli(x, KAGIT, () => {
    x.beginPath();
    x.arc(0, 0, r, 0, Math.PI * 2);
  });
  x.strokeStyle = MAVI;
  x.lineWidth = r * 0.032;
  for (const o of [0.89, 0.67]) {
    x.beginPath();
    x.arc(0, 0, r * o, 0, Math.PI * 2);
    x.stroke();
  }
  const yer = (derece: number, o: number) => [Math.cos((derece * Math.PI) / 180) * r * o, Math.sin((derece * Math.PI) / 180) * r * o] as const;
  x.beginPath();
  for (let i = 0; i < 12; i++) {
    x.moveTo(...yer(i * 30, 0.67));
    x.lineTo(...yer(i * 30, 0.89));
  }
  x.stroke();
  const gezegen = [205, 262, 318, 20, 78, 140].map((a) => yer(a, 0.58));
  x.strokeStyle = VURGU;
  x.lineWidth = r * 0.02;
  x.beginPath();
  gezegen.forEach((a, i) => gezegen.slice(i + 2).forEach((b) => (x.moveTo(...a), x.lineTo(...b))));
  x.stroke();
  x.fillStyle = MUREKKEP;
  for (const [gx, gy] of gezegen) {
    x.beginPath();
    x.arc(gx, gy, r * 0.07, 0, Math.PI * 2);
    x.fill();
  }
}

/** Hikâye kartını çizer; JPEG döndürür (uygulamalara hızlı gider). */
export async function hikayeKarti(k: KartIcerigi): Promise<Blob | null> {
  const aile = getComputedStyle(document.documentElement).getPropertyValue("--govde").trim() || "sans-serif";
  const tumu = [k.ust, k.baslik, k.soz ?? "", k.alt ?? "", k.metin ?? "", ...(k.etiketler ?? []), "Mantia mantia.vardan.systems"].join(" ");
  await Promise.all([760, 660, 560, 480].map((kalinlik) => document.fonts.load(`${kalinlik} 42px ${aile}`, tumu))).catch(() => {});
  const foto = k.foto ? await resimYukle(k.foto) : null;
  const kartlar = foto ? [] : (await Promise.all((k.kartlar ?? []).map(async (c) => ({ ters: c.ters, resim: await resimYukle(c.resim) })))).filter((c) => c.resim);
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
  const tumMetin = k.metin ? satirla(x, k.metin, GENIS) : [];
  // Kâğıtta metin dışında kalan: kenarlar, ilk satır, başlık, ikinci satır ve etiketler.
  const sabit =
    IC * 2 +
    66 +
    baslikSatir.length * baslikAraligi +
    (altSatir.length ? 14 + altSatir.length * ALT_ARALIK : 0) +
    (tumMetin.length ? 34 : 0) +
    (etiketSirasi.length ? 34 + etiketSirasi.length * ETIKET_ARALIK - 16 : 0);
  // Metin uzunsa üstteki nesne biraz küçülür; yine sığmazsa metin üç noktayla kesilir.
  const tamBoy = foto ? 700 : cizgiler ? 430 : kartlar.length ? (kartlar.length === 1 ? 640 : 500) : k.harita ? 250 : 0;
  let nesneBoyu = 0;
  let metinYeri = 0;
  for (const oran of [1, 0.86, 0.74, 0.62, 0.5]) {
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

  ortuCiz(x);

  // Marka: "Mantia", i'nin noktası hilal (Marka.svelte ile aynı).
  x.direction = "ltr";
  x.textAlign = "left";
  yazi(760, 88, true);
  const parcalar = ["Mant", "ı", "a"];
  const genislikler = parcalar.map((p) => x.measureText(p).width);
  let mx = G / 2 - genislikler.reduce((a, b) => a + b, 0) / 2;
  const markaY = 196;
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

  // Kâğıdın üstündeki nesne; fotoğraf ve harita kâğıdın altına biraz girer.
  x.save();
  if (foto) {
    const PAY = 26;
    const w = Math.round(nesneBoyu * 0.92);
    const h = nesneBoyu + 40;
    x.translate(G / 2, nesneY + h / 2);
    x.rotate(-0.028);
    golgeli(x, KAGIT, () => {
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
    const kare = nesneBoyu - 44;
    x.translate(G / 2, nesneY + kare / 2);
    x.rotate(0.02);
    golgeli(x, KAGIT, () => {
      x.beginPath();
      x.rect((-kare * 1.12) / 2, -kare / 2, kare * 1.12, kare);
    });
    const w = kare * 0.8;
    const h = kare * 0.075;
    const ara = (kare * 0.76 - h * 6) / 5;
    cizgiler.forEach((c, i) => {
      const cy = kare * 0.38 - h - i * (h + ara);
      x.fillStyle = c === 6 || c === 9 ? VURGU : MAVI;
      if (c === 7 || c === 9) x.fillRect(-w / 2, cy, w, h);
      else {
        x.fillRect(-w / 2, cy, w * 0.43, h);
        x.fillRect(w * 0.07, cy, w * 0.43, h);
      }
    });
  } else if (kartlar.length) {
    // Tarot kartları: ortadaki düz, yandakiler hafif eğik durur.
    const ARA = 26;
    const kartBoyu = nesneBoyu - 50;
    const w = Math.min(kartBoyu * 0.61, (G - DIS * 2 - 30 - ARA * (kartlar.length - 1)) / kartlar.length);
    const h = w / 0.61;
    kartlar.forEach((c, i) => {
      const yer = (rtl ? kartlar.length - 1 - i : i) - (kartlar.length - 1) / 2;
      x.save();
      x.translate(G / 2 + yer * (w + ARA), nesneY + kartBoyu / 2 + Math.abs(yer) * 8);
      x.rotate(yer * 0.03 + (c.ters ? Math.PI : 0));
      golgeli(x, MUREKKEP, () => yuvarlak(x, -w / 2, -h / 2, w, h, 16));
      yuvarlak(x, -w / 2, -h / 2, w, h, 16);
      x.clip();
      x.drawImage(c.resim!, -w / 2, -h / 2, w, h);
      x.restore();
    });
  } else if (k.harita) {
    const r = nesneBoyu;
    x.translate(rtl ? DIS + r * 0.95 : G - DIS - r * 0.95, nesneY + r);
    x.rotate(-0.2);
    harita(x, r);
  }
  x.restore();

  golgeli(x, KAGIT, () => yuvarlak(x, DIS, kagitY, G - DIS * 2, kagitBoyu, 8));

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
