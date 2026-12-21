// Kamera görüntüsü değişti mi? Rehbere kare yalnız fincan, kart ya da eller kıpırdayınca gider; görüntü
// durgunken arada bir (sunucunun kare_max_ms ayarı) gider. Kare, dersin en büyük maliyet kalemlerinden biri.

/**
 * İki küçük gri resim (aynı boyut, 0-255) arasında anlamlı fark var mı?
 * `esik`: ortalama mutlak fark sınırı. Ayrıca resmin en az %1'inde (en az 4 hücre) esik×4'ten büyük
 * yerel fark da hareket sayılır: tığ ucu gibi küçük ama belirgin değişimler ortalamada kaybolmasın.
 * `esik` 0 ise ya da karşılaştıracak resim yoksa her zaman true (her kare gider).
 */
export function hareketVar(once: Uint8Array | null, simdi: Uint8Array | null, esik: number): boolean {
  if (!(esik > 0) || !once || !simdi || once.length !== simdi.length || !once.length) return true;
  const yerel = esik * 4;
  let toplam = 0;
  let belirgin = 0;
  for (let i = 0; i < once.length; i++) {
    const f = Math.abs(once[i] - simdi[i]);
    toplam += f;
    if (f > yerel) belirgin++;
  }
  return toplam / once.length > esik || belirgin >= Math.max(4, Math.round(once.length / 100));
}
