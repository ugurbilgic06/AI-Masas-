// Gökyüzü haritasında ad etiketlerinin çakışmadan yerleştirilmesi. Koordinatlar birim çemberde (ufuk = 1, y aşağı).
// Önce gezegenler ve Ay, sonra parlak yıldızlar (verildiği sırayla), en son takımyıldız adları yerleşir. Gezegenin adı hiç
// düşmez: yanlarına sığmazsa göğün içine kaydırılır. Sığmayan yıldız ve takımyıldız adı çizilmez; böylece "Procyon" ile "CANIS MINOR" üst üste binmez, kenarda yarım ad kalmaz.

import type { Cisim } from "./temel";
import type { Gokyuzu } from "./gokyuzu";

export type EtiketTuru = "gezegen" | "yildiz" | "takim";
/** r: adın ait olduğu noktanın (gezegen, Ay) yarıçapı; verilirse nokta başka etiketler için engeldir. */
export type EtiketAdayi = { tur: EtiketTuru; metin: string; x: number; y: number; r?: number };
export type Hiza = "start" | "middle" | "end";
export type Etiket = EtiketAdayi & { tx: number; ty: number; hiza: Hiza };
/** boy: yazı boyu (birim), genislik: harf başına ortalama genişlik (em, harf aralığı dahil). Ölçüsü olmayan tür atlanır. */
export type EtiketOlcusu = Partial<Record<EtiketTuru, { boy: number; genislik: number }>>;

export type Kutu = { x0: number; y0: number; x1: number; y1: number };
const kesisir = (a: Kutu, b: Kutu) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
const SIRA: Record<EtiketTuru, number> = { gezegen: 0, yildiz: 1, takim: 2 };

/** Çin, Japon ve Kore harfleri yazı boyu kadar geniştir. */
const TAM_EN = /[\u3000-\u9fff\uac00-\ud7ff\uf900-\ufaff]/;

/** Taban çizgisi (tx, ty) ve hizasıyla yazının kapladığı kutu. */
export function etiketKutusu(e: Pick<Etiket, "metin" | "tx" | "ty" | "hiza">, boy: number, genislik: number): Kutu {
  const w = [...e.metin].reduce((n, h) => n + (TAM_EN.test(h) ? 1.02 : genislik), 0) * boy;
  const x0 = e.hiza === "start" ? e.tx : e.hiza === "end" ? e.tx - w : e.tx - w / 2;
  return { x0, y0: e.ty - boy * 0.78, x1: x0 + w, y1: e.ty + boy * 0.24 };
}

function yerler(a: EtiketAdayi, boy: number): [number, number, Hiza][] {
  const r = a.r ?? 0;
  if (a.tur === "gezegen") {
    const yakin: [number, number, Hiza][] = [
      [a.x, a.y - r - boy * 0.75, "middle"],
      [a.x, a.y + r + boy * 0.95, "middle"],
      [a.x + r + boy * 0.4, a.y + boy * 0.33, "start"],
      [a.x - r - boy * 0.4, a.y + boy * 0.33, "end"],
    ];
    // Hiçbiri olmazsa gittikçe uzaklaşan halkalarda, önce göğün ortasına doğru aranır.
    const ic = Math.atan2(-a.y, -a.x);
    for (let k = 1; k <= 14; k++)
      for (const s of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6])
        yakin.push([a.x + Math.cos(ic + (s * Math.PI) / 6) * (r + boy * k * 0.7), a.y + boy * 0.27 + Math.sin(ic + (s * Math.PI) / 6) * (r + boy * k * 0.7), "middle"]);
    return yakin;
  }
  if (a.tur === "yildiz")
    return [
      [a.x + boy * 0.6, a.y + boy * 0.33, "start"],
      [a.x - boy * 0.6, a.y + boy * 0.33, "end"],
      [a.x, a.y - boy * 0.7, "middle"],
      [a.x, a.y + boy * 1.3, "middle"],
    ];
  return [[a.x, a.y, "middle"], [a.x, a.y - boy * 1.3, "middle"], [a.x, a.y + boy * 1.3, "middle"]];
}

/** sinir: etiket kutusunun dört köşesinin kalacağı yarıçap (ufuk çizgisinin biraz içi). */
export function etiketleriYerlestir(adaylar: EtiketAdayi[], olcu: EtiketOlcusu, sinir = 0.97): Etiket[] {
  // Gezegen ve Ay noktaları engeldir; bir etiket yalnız kendi noktasıyla kesişebilir (zaten yanına konur).
  const dolu: (Kutu & { sahip: number })[] = adaylar.flatMap((a, i) =>
    a.r ? [{ x0: a.x - a.r, y0: a.y - a.r, x1: a.x + a.r, y1: a.y + a.r, sahip: i }] : [],
  );
  const sonuc: Etiket[] = [];
  const sirali = adaylar.map((a, i) => ({ a, i })).sort((p, q) => SIRA[p.a.tur] - SIRA[q.a.tur] || p.i - q.i);
  for (const { a, i } of sirali) {
    const o = olcu[a.tur];
    if (!o || !a.metin) continue;
    const pay = o.boy * 0.18;
    for (const [tx, ty, hiza] of yerler(a, o.boy)) {
      const k = etiketKutusu({ metin: a.metin, tx, ty, hiza }, o.boy, o.genislik);
      const icerde = [[k.x0, k.y0], [k.x1, k.y0], [k.x0, k.y1], [k.x1, k.y1]].every(([x, y]) => x * x + y * y <= sinir * sinir);
      const genis = { x0: k.x0 - pay, y0: k.y0 - pay, x1: k.x1 + pay, y1: k.y1 + pay };
      if (!icerde || dolu.some((d) => d.sahip !== i && kesisir(d, genis))) continue;
      dolu.push({ ...genis, sahip: -1 });
      sonuc.push({ ...a, tx, ty, hiza });
      break;
    }
  }
  return sonuc;
}

/** Haritadaki adaylar: Güneş dışındaki gökcisimleri, istenirse parlak yıldızlar (parlaktan sönüğe), takımyıldızlar. */
export function etiketAdaylari(
  g: Pick<Gokyuzu, "cisimler" | "yildizlar" | "takimyildizlar">,
  s: { cisimAdi: (c: Cisim) => string; ayR: number; gezegenR: number; yildizlar: boolean; kadir?: number },
): EtiketAdayi[] {
  const a: EtiketAdayi[] = [];
  for (const c of g.cisimler)
    if (c.cisim !== "sun") a.push({ tur: "gezegen", metin: s.cisimAdi(c.cisim), x: c.x, y: c.y, r: c.cisim === "moon" ? s.ayR : s.gezegenR });
  if (s.yildizlar)
    for (const y of g.yildizlar.filter((y) => y.ad && y.kadir < (s.kadir ?? 1.6)).sort((p, q) => p.kadir - q.kadir))
      a.push({ tur: "yildiz", metin: y.ad!, x: y.x, y: y.y });
  for (const tk of g.takimyildizlar) if (tk.etiket) a.push({ tur: "takim", metin: tk.ad.toUpperCase(), x: tk.etiket.x, y: tk.etiket.y });
  return a;
}
