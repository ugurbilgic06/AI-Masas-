// Pişirme defterinin fotoğrafları: telefonda, tarayıcı veritabanında (IndexedDB) durur, sunucuya gitmez.
// localStorage'ın birkaç MB sınırına takılmamak için ayrı tutulur. Açılamazsa (eski WebView) sessizce atlanır.

const VT = "sofrato-fotolar";
const DEPO = "defter";

let acilis: Promise<IDBDatabase | null> | null = null;

function ac(): Promise<IDBDatabase | null> {
  if (acilis) return acilis;
  acilis = new Promise((coz) => {
    try {
      if (typeof indexedDB === "undefined") return coz(null);
      const r = indexedDB.open(VT, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(DEPO);
      r.onsuccess = () => coz(r.result);
      r.onerror = () => coz(null);
      r.onblocked = () => coz(null);
    } catch {
      coz(null);
    }
  });
  return acilis;
}

function islem<T>(tur: IDBTransactionMode, f: (d: IDBObjectStore) => IDBRequest<T> | void): Promise<T | null> {
  return ac().then(
    (vt) =>
      new Promise((coz) => {
        if (!vt) return coz(null);
        try {
          const tx = vt.transaction(DEPO, tur);
          const r = f(tx.objectStore(DEPO));
          tx.oncomplete = () => coz(r ? (r.result as T) : (true as T));
          tx.onerror = () => coz(null);
          tx.onabort = () => coz(null);
        } catch {
          coz(null);
        }
      }),
  );
}

/** Fotoğrafı (data: adresi) kaydın kimliğiyle yazar. Başarılıysa true. */
export async function fotoYaz(id: string, dataUrl: string): Promise<boolean> {
  return (await islem("readwrite", (d) => d.put(dataUrl, id))) !== null;
}

export async function fotoAl(id: string): Promise<string | null> {
  const r = await islem<unknown>("readonly", (d) => d.get(id));
  return typeof r === "string" ? r : null;
}

export async function fotoSil(id: string): Promise<void> {
  await islem("readwrite", (d) => d.delete(id));
}

export async function fotolariSil(): Promise<void> {
  await islem("readwrite", (d) => d.clear());
}
