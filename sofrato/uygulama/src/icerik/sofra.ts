// Sofra planlayıcı: 2-4 yemeği aynı servis saatine yetiştiren tek zaman çizelgesi (tek aşçı). Saf işlevler.
// Plan servis saatinden geriye kurulur: her yemeğin adımları sırayla, elle yapılan işler (aktif) üst üste binmez,
// ocakta, fırında ya da dolapta kendi kendine geçen süre (bekle) sırasında aşçı başka yemeğe geçer.
// Sunucu planı uygulamadan alır (tarif.adım.dakika listesi): adım sırası iki yanda aynı kalır.
import type { Tarif } from "./tipler";

export const SOFRA = "sofra";
export const SOFRA_EN_AZ = 2;
export const SOFRA_EN_COK = 4;

/** Telefonda duran sofra: yemekler, servis (ms), kişi, alışverişte alınanlar, son başlatılan planın imzası. */
export type SofraKaydi = { tarifler: string[]; servis: number; kisi: number; alinan: string[]; imza?: string };

/** Planın bir adımı. basla: servisten kaç dakika önce başlar (0 ya da eksi). */
export type SofraAdimi = { tarif: string; adim: number; basla: number; aktif: number; bekle: number };

/** "3-4 dk" → 4, "10 dakika" → 10, "1 saat" → 60, "5 min" → 5; dakika bilgisi yoksa null. */
export function hedefDk(hedef?: string): number | null {
  if (!hedef) return null;
  const m = hedef.match(/(\d+(?:[.,]\d+)?)(?:\s*[-–]\s*(\d+(?:[.,]\d+)?))?\s*(dk|dakika|min|saat|sa\b|h\b|hour)/i);
  if (!m) return null;
  const sayi = Number((m[2] ?? m[1]).replace(",", "."));
  if (!Number.isFinite(sayi) || sayi <= 0) return null;
  return /^(saat|sa|h|hour)/i.test(m[3]) ? Math.round(sayi * 60) : Math.round(sayi);
}

const topla = (x: number[]) => x.reduce((a, b) => a + b, 0);

/**
 * Tarifin adım süreleri: elle çalışılan (aktif, en az 1 dk) ve kendi kendine geçen (bekle) dakika.
 * Aktif toplam aktif_dk'dır (yoksa sure_dk'dan beklemeler düşülür); adımlara hedef süresine göre, yoksa eşit dağıtılır.
 * sure_dk adımların toplamından uzunsa fark en uzun beklemeye (yoksa son adıma) eklenir.
 */
export function adimSureleri(p: Tarif): { aktif: number; bekle: number }[] {
  const n = p.adimlar.length;
  if (!n) return [];
  const bekle = p.adimlar.map((a) => Math.max(0, Math.round(a.bekle_dk ?? 0)));
  const toplamBekle = topla(bekle);
  const sure = Math.max(0, Math.round(p.sure_dk ?? 0));
  const aktifToplam = Math.max(n, Math.round(p.aktif_dk ?? Math.max(n * 3, sure - toplamBekle)));
  const pay = aktifToplam / n;
  const agirlik = p.adimlar.map((a, i) => {
    const h = bekle[i] ? null : hedefDk(a.hedef);
    return h != null && h <= 45 ? Math.max(1, h) : pay;
  });
  // En büyük kalan yöntemi: tam dakikalar toplamı aktifToplam'a eşit olsun, hiçbir adım 1 dakikanın altına düşmesin.
  const toplamAgirlik = topla(agirlik);
  const ham = agirlik.map((w) => (aktifToplam * w) / toplamAgirlik);
  const aktif = ham.map((x) => Math.max(1, Math.floor(x)));
  let fark = aktifToplam - topla(aktif);
  const kalanSirasi = ham.map((x, i) => [x - Math.floor(x), i] as const).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  for (let k = 0; fark > 0; k = (k + 1) % n, fark--) aktif[kalanSirasi[k][1]]++;
  while (fark < 0) {
    const i = aktif.indexOf(Math.max(...aktif));
    if (aktif[i] <= 1) break;
    aktif[i]--;
    fark++;
  }
  const ek = sure - topla(aktif) - toplamBekle;
  if (ek > 0) bekle[toplamBekle ? bekle.indexOf(Math.max(...bekle)) : n - 1] += ek;
  return aktif.map((a, i) => ({ aktif: a, bekle: bekle[i] }));
}

/**
 * Servis saatinden geriye tek aşçılı plan. Her turda, elle yapılan kısmı en geç bitebilecek adım seçilir ve aşçının boş
 * olduğu en geç yere konur; adım bitince (bekleme dahil) aynı yemeğin sonraki adımı başlayabilir. Saat sırasıyla döner.
 */
export function sofraPlani(tarifler: Tarif[]): SofraAdimi[] {
  const isler = tarifler.map((p) => ({ p, sureler: adimSureleri(p), i: p.adimlar.length - 1, son: 0 }));
  const mesgul: [number, number][] = [];
  const sonuc: SofraAdimi[] = [];
  /** [bas, bas+uzunluk] aşçının başka işiyle çakışmadan enGec'te ya da öncesinde biten en geç başlangıç. */
  const yer = (enGec: number, uzunluk: number) => {
    let bitis = enGec;
    for (let k = 0; k <= mesgul.length; k++) {
      const cakisan = mesgul.filter(([a, b]) => a < bitis && b > bitis - uzunluk);
      if (!cakisan.length) break;
      bitis = Math.min(...cakisan.map(([a]) => a));
    }
    return bitis - uzunluk;
  };
  for (;;) {
    let secilen: (typeof isler)[number] | null = null;
    let secilenBas = -Infinity;
    for (const x of isler) {
      if (x.i < 0) continue;
      const { aktif, bekle } = x.sureler[x.i];
      const bas = yer(x.son - bekle, aktif);
      if (bas > secilenBas) {
        secilen = x;
        secilenBas = bas;
      }
    }
    if (!secilen) break;
    const { aktif, bekle } = secilen.sureler[secilen.i];
    mesgul.push([secilenBas, secilenBas + aktif]);
    sonuc.push({ tarif: secilen.p.id, adim: secilen.i, basla: secilenBas, aktif, bekle });
    secilen.son = secilenBas;
    secilen.i--;
  }
  const sira = new Map(tarifler.map((p, i) => [p.id, i]));
  return sonuc.sort((a, b) => a.basla - b.basla || (sira.get(a.tarif) ?? 0) - (sira.get(b.tarif) ?? 0) || a.adim - b.adim);
}

/** Sunucuya giden plan: "tarif.adım.dakika" (dakika = servisten kaç dakika önce), virgülle. */
export const planYazisi = (plan: SofraAdimi[]) => plan.map((s) => `${s.tarif}.${s.adim}.${-s.basla}`).join(",");
