// Ek içerik localStorage'daki ilerleme ve ayarların kotasını tüketmesin.
// Sürüm değişince aynı anahtarın üstüne yalnız doğrulanmış yeni paket yazılır.
export async function ekDepo(anahtar: string, veri?: unknown): Promise<unknown> {
  try {
    const db = await new Promise<IDBDatabase>((coz, red) => {
      const istek = indexedDB.open("enstruman-icerik", 1);
      istek.onupgradeneeded = () => istek.result.createObjectStore("paket");
      istek.onsuccess = () => coz(istek.result);
      istek.onerror = () => red(istek.error);
    });
    try {
      return await new Promise((coz, red) => {
        const islem = db.transaction("paket", veri === undefined ? "readonly" : "readwrite");
        const depo = islem.objectStore("paket");
        const istek = veri === undefined ? depo.get(anahtar) : depo.put(veri, anahtar);
        islem.oncomplete = () => coz(istek.result);
        islem.onabort = () => red(islem.error);
      });
    } finally {
      db.close();
    }
  } catch {
    // Özel gezinme, dolu depo vb. durumlarda indirme ve bellekten kullanım sürer.
    return null;
  }
}
