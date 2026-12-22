// Paylaşım kartı: 1080×1920 (Instagram ve TikTok hikâyesi, WhatsApp durumu) gece göğü zemininde okumanın özü.
// Renkler temel.css'teki --gok-* değişkenlerinden okunur, yazılar Fraunces ve Figtree. Telefonda çizilir, sunucuya gitmez.

import { dil, t, yerel } from "../dil/dil";

export type KartIcerigi = {
  /** Üst etiket (büyük harfle yazılır): okuma türü ve tarih. */
  ust: string;
  /** Büyük başlık (kartlar, altıgram, burç, kişiler...). */
  baslik: string;
  /** Başlığın yerine büyük ve italik yazılan söz (rehberin kapanış sözü, portrenin imza cümlesi). */
  soz?: string;
  /** Başlığın altında italik satır (kişinin sorusu, uyum özeti...). */
  alt?: string;
  /** Gövde metni (rehberin özeti, günün yorumu). */
  metin?: string;
  /** Altta etiketler (semboller, kartlar). */
  etiketler?: string[];
  /** Okumanın fotoğrafı (fincan, kartlar; data: adresi). */
  foto?: string | null;
  /** I Ching: altı çizgi (6, 7, 8, 9), alttan üste; başlığın üstüne çizilir. */
  cizgiler?: number[];
  /** Tarot: kartların resimleri; fotoğraf yoksa başlığın üstüne yan yana çizilir, ters kart baş aşağı. */
  kartlar?: { resim: string; ters: boolean }[];
};

const G = 1080;
const Y = 1920;
const KENAR = 90;
const GENIS = G - KENAR * 2;

type Cizer = CanvasRenderingContext2D;

/** Metni genişliğe göre satırlara böler; boşluksuz yazılarda (Çince, Japonca, Tayca) harf harf. */
function satirla(x: Cizer, metin: string, w: number): string[] {
  const out: string[] = [];
  for (const paragraf of metin.replace(/\r/g, "").split("\n")) {
    let satir = "";
    for (const parca of paragraf.match(/\S+\s*|\s+/g) ?? []) {
      const deneme = satir + parca;
      if (x.measureText(deneme.trimEnd()).width <= w) {
        satir = deneme;
        continue;
      }
      if (satir.trim()) out.push(satir.trimEnd());
      satir = "";
      if (x.measureText(parca.trimEnd()).width <= w) {
        satir = parca.trimStart();
        continue;
      }
      for (const h of Array.from(parca)) {
        if (satir && x.measureText(satir + h).width > w) {
          out.push(satir.trimEnd());
          satir = "";
        }
        satir += h;
      }
    }
    if (satir.trim()) out.push(satir.trimEnd());
  }
  return out;
}

/** En çok n satır; fazlası son satırın sonunda üç noktayla kesilir. */
function kirp(x: Cizer, satirlar: string[], n: number, w: number): string[] {
  if (satirlar.length <= n) return satirlar;
  const s = satirlar.slice(0, Math.max(1, n));
  let son = s[s.length - 1];
  while (son && x.measureText(`${son}…`).width > w) son = Array.from(son).slice(0, -1).join("");
  s[s.length - 1] = `${son.trimEnd()}…`;
  return s;
}

/** Tek satıra sığdırır (sığmazsa üç noktayla keser). */
const tekSatir = (x: Cizer, metin: string, w: number) => kirp(x, satirla(x, metin, w), 1, w)[0] ?? "";

function yuvarlak(x: Cizer, sx: number, sy: number, w: number, h: number, r: number) {
  x.beginPath();
  x.moveTo(sx + r, sy);
  x.arcTo(sx + w, sy, sx + w, sy + h, r);
  x.arcTo(sx + w, sy + h, sx, sy + h, r);
  x.arcTo(sx, sy + h, sx, sy, r);
  x.arcTo(sx, sy, sx + w, sy, r);
  x.closePath();
}

function resimYukle(src: string): Promise<HTMLImageElement | null> {
  return new Promise((ok) => {
    const r = new Image();
    r.onload = () => ok(r);
    r.onerror = () => ok(null);
    r.src = src;
  });
}

/** Hikâye kartını çizer; JPEG döndürür (uygulamalara hızlı gider). */
export async function hikayeKarti(k: KartIcerigi): Promise<Blob | null> {
  const stil = getComputedStyle(document.documentElement);
  const renk = (ad: string, yedek: string) => stil.getPropertyValue(ad).trim() || yedek;
  const baslikF = renk("--baslik", "Georgia, serif");
  const govdeF = renk("--govde", "sans-serif");
  const altin = renk("--gok-altin", "#ebcc94");
  const yazi = renk("--gok-yazi", "#fbf4e5");
  const ikincil = renk("--gok-ikincil", "#cbd0e0");
  const soluk = renk("--gok-soluk", "#b1b9d0");
  const tumu = [k.ust, k.baslik, k.soz ?? "", k.alt ?? "", k.metin ?? "", ...(k.etiketler ?? []), "Mantia mantia.vardan.systems"].join(" ");
  try {
    await Promise.all([
      document.fonts.load(`460 72px ${baslikF}`, "Mantia"),
      document.fonts.load(`600 100px ${baslikF}`, tumu),
      document.fonts.load(`italic 400 48px ${baslikF}`, tumu),
      document.fonts.load(`400 42px ${govdeF}`, tumu),
      document.fonts.load(`700 30px ${govdeF}`, tumu),
    ]);
  } catch {}
  const foto = k.foto ? await resimYukle(k.foto) : null;
  const kartlar = foto ? [] : (await Promise.all((k.kartlar ?? []).map(async (c) => ({ ters: c.ters, resim: await resimYukle(c.resim) })))).filter((c) => c.resim);

  const c = document.createElement("canvas");
  c.width = G;
  c.height = Y;
  const x = c.getContext("2d");
  if (!x) return null;
  const rtl = document.documentElement.dir === "rtl";
  x.textBaseline = "alphabetic";

  // Zemin: temel.css'teki --gok-sahne ile aynı gece (alttan mor bir hale), sabit tohumlu yıldız tozu, ince altın çerçeve.
  const zemin = x.createLinearGradient(0, 0, G * 0.35, Y);
  zemin.addColorStop(0, "#0c1223");
  zemin.addColorStop(0.73, "#1b2339");
  zemin.addColorStop(1, "#27263b");
  x.fillStyle = zemin;
  x.fillRect(0, 0, G, Y);
  const hale = x.createRadialGradient(G / 2, Y * 1.1, 0, G / 2, Y * 1.1, Y * 0.72);
  hale.addColorStop(0, "rgba(81, 65, 90, 0.95)");
  hale.addColorStop(1, "rgba(81, 65, 90, 0)");
  x.fillStyle = hale;
  x.fillRect(0, 0, G, Y);
  const ustHale = x.createRadialGradient(G * 0.12, -40, 0, G * 0.12, -40, G * 0.95);
  ustHale.addColorStop(0, "rgba(60, 56, 81, 0.75)");
  ustHale.addColorStop(1, "rgba(60, 56, 81, 0)");
  x.fillStyle = ustHale;
  x.fillRect(0, 0, G, Y);
  let tohum = 20261221;
  const rastgele = () => (tohum = (tohum * 16807) % 2147483647) / 2147483647;
  x.fillStyle = "#f6ebd1";
  for (let i = 0; i < 190; i++) {
    const px = rastgele() * G;
    const py = rastgele() * Y;
    const r = 0.7 + rastgele() * 1.9;
    x.globalAlpha = 0.14 + rastgele() * 0.5;
    x.beginPath();
    x.arc(px, py, r, 0, Math.PI * 2);
    x.fill();
  }
  x.globalAlpha = 1;
  x.strokeStyle = "rgba(235, 204, 148, 0.3)";
  x.lineWidth = 2;
  yuvarlak(x, 44, 44, G - 88, Y - 88, 46);
  x.stroke();

  // Marka: "Mantia", i'nin noktası hilal (Marka.svelte ile aynı).
  x.direction = "ltr";
  x.textAlign = "left";
  x.fillStyle = altin;
  x.font = `460 76px ${baslikF}`;
  const parcalar = ["Mant", "ı", "a"];
  const genislikler = parcalar.map((p) => x.measureText(p).width);
  let mx = G / 2 - genislikler.reduce((a, b) => a + b, 0) / 2;
  const markaY = 196;
  parcalar.forEach((p, i) => {
    x.fillText(p, mx, markaY);
    if (i === 1) {
      const hilal = new Path2D("M19.8 14.6A8.3 8.3 0 1 1 9.4 4.2a6.6 6.6 0 0 0 10.4 10.4Z");
      const boy = 76 * 0.31;
      x.save();
      x.translate(mx + genislikler[1] / 2, markaY - 76 * 0.78);
      x.rotate((-22 * Math.PI) / 180);
      x.scale(boy / 24, boy / 24);
      x.translate(-12, -12);
      x.fill(hilal);
      x.restore();
    }
    mx += genislikler[i];
  });

  // Ölçü: önce bütün blokların satırları, sonra dikey yerleşim (kısa içerik ortada durur).
  x.direction = rtl ? "rtl" : "ltr";
  x.textAlign = "center";
  const ORTA = G / 2;
  const ustYazi = dil() === "ka" ? k.ust : k.ust.toLocaleUpperCase(yerel());
  // Söz başlıktan uzundur: daha küçük, italik ve en çok altı satır.
  const baslikYazi = k.soz?.trim() || k.baslik;
  const [boylar, enCok, bicim, sikilik] = k.soz?.trim() ? ([[84, 74, 64, 56], 6, "italic 450", 1.28] as const) : ([[100, 86, 72], 3, "600", 1.12] as const);
  let baslikBoyu: number = boylar[0];
  let baslikSatir: string[] = [];
  for (const boy of boylar) {
    baslikBoyu = boy;
    x.font = `${bicim} ${boy}px ${baslikF}`;
    baslikSatir = satirla(x, baslikYazi, GENIS);
    if (baslikSatir.length <= enCok) break;
  }
  baslikSatir = kirp(x, baslikSatir, enCok, GENIS);
  x.font = `italic 400 48px ${baslikF}`;
  const altSatir = k.alt ? kirp(x, satirla(x, k.alt, GENIS - 40), 3, GENIS - 40) : [];

  x.font = `700 30px ${govdeF}`;
  const etiketler = (k.etiketler ?? []).filter(Boolean).slice(0, 8);
  const etiketSirasi: { metin: string; w: number }[][] = [];
  for (const e of etiketler) {
    const metin = tekSatir(x, e, 520);
    const w = x.measureText(metin).width + 56;
    const son = etiketSirasi.at(-1);
    if (son && son.reduce((a, b) => a + b.w + 16, 0) + w <= GENIS) son.push({ metin, w });
    else if (etiketSirasi.length < 2) etiketSirasi.push([{ metin, w }]);
  }

  const ALT_SINIR = 1640 - (etiketSirasi.length ? etiketSirasi.length * 78 + 30 : 0);
  const UST_SINIR = 300;
  const baslikSatirAraligi = Math.round(baslikBoyu * sikilik);
  x.font = `400 42px ${govdeF}`;
  const METIN_ARALIK = 64;
  const tumMetin = k.metin ? satirla(x, k.metin, GENIS) : [];
  // Metin uzunsa fotoğraf ve altıgram biraz küçülür; yine sığmazsa metin üç noktayla kesilir.
  let fotoBoyu = 0;
  let cizgiBoyu = 0;
  let kartBoyu = 0;
  let sabit = 0;
  let metinYeri = 0;
  for (const oran of [1, 0.86, 0.74, 0.64]) {
    fotoBoyu = foto ? Math.round(600 * oran) : 0;
    cizgiBoyu = !foto && k.cizgiler?.length === 6 ? Math.round(300 * oran) : 0;
    kartBoyu = kartlar.length ? Math.round((kartlar.length === 1 ? 580 : 460) * oran) : 0;
    sabit =
      (fotoBoyu ? fotoBoyu + 70 : 0) +
      (cizgiBoyu ? cizgiBoyu + 50 : 0) +
      (kartBoyu ? kartBoyu + 60 : 0) +
      baslikSatir.length * baslikSatirAraligi +
      (altSatir.length ? 26 + altSatir.length * 64 : 0) +
      (k.metin ? 90 : 0);
    metinYeri = Math.max(0, ALT_SINIR - UST_SINIR - 120 - sabit);
    if ((!fotoBoyu && !cizgiBoyu && !kartBoyu) || Math.floor(metinYeri / METIN_ARALIK) >= tumMetin.length) break;
  }
  const metinSatir = tumMetin.length ? kirp(x, tumMetin, Math.max(2, Math.floor(metinYeri / METIN_ARALIK)), GENIS) : [];
  const toplam = 120 + sabit + metinSatir.length * METIN_ARALIK;
  let y = Math.max(UST_SINIR, Math.round(UST_SINIR + (ALT_SINIR - UST_SINIR - toplam) / 2));

  // Üst etiket (aralıklı büyük harf).
  x.fillStyle = altin;
  x.font = `700 30px ${govdeF}`;
  if ("letterSpacing" in x) (x as Cizer & { letterSpacing: string }).letterSpacing = "6px";
  x.fillText(tekSatir(x, ustYazi, GENIS), ORTA, y + 30);
  if ("letterSpacing" in x) (x as Cizer & { letterSpacing: string }).letterSpacing = "0px";
  y += 120;

  if (foto) {
    const w = 720;
    const sx = ORTA - w / 2;
    x.save();
    yuvarlak(x, sx, y, w, fotoBoyu, 40);
    x.clip();
    const oran = Math.max(w / foto.width, fotoBoyu / foto.height);
    const fw = foto.width * oran;
    const fh = foto.height * oran;
    x.drawImage(foto, ORTA - fw / 2, y + fotoBoyu / 2 - fh / 2, fw, fh);
    x.restore();
    x.strokeStyle = "rgba(235, 204, 148, 0.55)";
    x.lineWidth = 3;
    yuvarlak(x, sx, y, w, fotoBoyu, 40);
    x.stroke();
    y += fotoBoyu + 70;
  } else if (cizgiBoyu && k.cizgiler) {
    // Altıgram: alttan üste altı çizgi; değişen çizgiler (6, 9) altın.
    const w = 360;
    const h = Math.round(cizgiBoyu * 0.1);
    const ara = (cizgiBoyu - h * 6) / 5;
    k.cizgiler.forEach((c, i) => {
      const cy = y + cizgiBoyu - h - i * (h + ara);
      x.fillStyle = c === 6 || c === 9 ? altin : yazi;
      const yang = c === 7 || c === 9;
      if (yang) {
        yuvarlak(x, ORTA - w / 2, cy, w, h, 6);
        x.fill();
      } else {
        yuvarlak(x, ORTA - w / 2, cy, w * 0.42, h, 6);
        x.fill();
        yuvarlak(x, ORTA + w * 0.08, cy, w * 0.42, h, 6);
        x.fill();
      }
    });
    y += cizgiBoyu + 50;
  } else if (kartBoyu) {
    // Tarot kartları: uygulamadaki gibi yuvarlak köşeli, ince altın kenarlı (TarotKarti.svelte).
    const ARA = 36;
    const w = Math.min(kartBoyu * 0.61, (GENIS - ARA * (kartlar.length - 1)) / kartlar.length);
    const h = w / 0.61;
    kartlar.forEach((c, i) => {
      const sira = rtl ? kartlar.length - 1 - i : i;
      x.save();
      x.translate(ORTA + (sira - (kartlar.length - 1) / 2) * (w + ARA), y + kartBoyu / 2);
      if (c.ters) x.rotate(Math.PI);
      yuvarlak(x, -w / 2, -h / 2, w, h, 24);
      x.save();
      x.clip();
      x.drawImage(c.resim!, -w / 2, -h / 2, w, h);
      x.restore();
      x.strokeStyle = altin;
      x.lineWidth = 3;
      x.stroke();
      x.restore();
    });
    y += kartBoyu + 60;
  }

  // Başlık.
  x.fillStyle = yazi;
  x.font = `${bicim} ${baslikBoyu}px ${baslikF}`;
  for (const s of baslikSatir) {
    y += baslikSatirAraligi;
    x.fillText(s, ORTA, y - Math.round(baslikBoyu * 0.22));
  }

  if (altSatir.length) {
    y += 26;
    x.fillStyle = ikincil;
    x.font = `italic 400 48px ${baslikF}`;
    for (const s of altSatir) {
      y += 64;
      x.fillText(s, ORTA, y - 14);
    }
  }

  if (metinSatir.length) {
    // Ayraç: ince çizgiler arasında küçük bir elmas.
    y += 44;
    x.strokeStyle = "rgba(235, 204, 148, 0.5)";
    x.lineWidth = 2;
    x.beginPath();
    x.moveTo(ORTA - 120, y);
    x.lineTo(ORTA - 22, y);
    x.moveTo(ORTA + 22, y);
    x.lineTo(ORTA + 120, y);
    x.stroke();
    x.fillStyle = altin;
    x.beginPath();
    x.moveTo(ORTA, y - 10);
    x.lineTo(ORTA + 10, y);
    x.lineTo(ORTA, y + 10);
    x.lineTo(ORTA - 10, y);
    x.closePath();
    x.fill();
    y += 46;
    x.fillStyle = yazi;
    x.globalAlpha = 0.93;
    x.font = `400 42px ${govdeF}`;
    for (const s of metinSatir) {
      y += METIN_ARALIK;
      x.fillText(s, ORTA, y - 18);
    }
    x.globalAlpha = 1;
  }

  // Etiketler (alt kısımda, ortalı).
  if (etiketSirasi.length) {
    x.font = `700 30px ${govdeF}`;
    let ey = ALT_SINIR + 30;
    for (const sira of etiketSirasi) {
      const toplamW = sira.reduce((a, b) => a + b.w, 0) + (sira.length - 1) * 16;
      let ex = ORTA - toplamW / 2;
      for (const e of sira) {
        x.fillStyle = "rgba(53, 47, 46, 0.85)";
        yuvarlak(x, ex, ey, e.w, 60, 30);
        x.fill();
        x.strokeStyle = "rgba(235, 204, 148, 0.6)";
        x.lineWidth = 2;
        x.stroke();
        x.fillStyle = altin;
        x.fillText(e.metin, ex + e.w / 2, ey + 41);
        ex += e.w + 16;
      }
      ey += 78;
    }
  }

  // Alt yazı: davet, adres, eğlence notu.
  x.direction = "ltr";
  x.fillStyle = ikincil;
  x.font = `500 34px ${govdeF}`;
  x.direction = rtl ? "rtl" : "ltr";
  x.fillText(tekSatir(x, t("Read live with your AI guide"), GENIS), ORTA, 1726);
  x.direction = "ltr";
  x.fillStyle = altin;
  x.font = `700 38px ${govdeF}`;
  x.fillText("mantia.vardan.systems", ORTA, 1782);
  x.fillStyle = soluk;
  x.font = `400 26px ${govdeF}`;
  x.direction = rtl ? "rtl" : "ltr";
  x.fillText(tekSatir(x, t("For entertainment and self-reflection."), GENIS), ORTA, 1834);

  return await new Promise<Blob | null>((ok) => c.toBlob((b) => ok(b), "image/jpeg", 0.9));
}
