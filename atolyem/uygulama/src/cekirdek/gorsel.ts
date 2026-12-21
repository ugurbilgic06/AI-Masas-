// Kullanıcının seçtiği fotoğrafları telefonda küçültür: desen okumaya giden kopya ve listedeki kapak.
// Fotoğrafın aslı hiçbir yere gitmez.

import { olcek } from "./yardimci";

type Acik = { kaynak: CanvasImageSource; g: number; y: number; kapat: () => void };

export async function gorselAc(f: Blob): Promise<Acik> {
  // Telefonun döndürme bilgisi (EXIF) iki yolda da uygulanır.
  if (typeof createImageBitmap === "function") {
    try {
      const b = await createImageBitmap(f, { imageOrientation: "from-image" });
      return { kaynak: b, g: b.width, y: b.height, kapat: () => b.close() };
    } catch {
      // Bazı WebView'lar seçeneği tanımaz; resim öğesiyle devam edilir.
    }
  }
  const adres = URL.createObjectURL(f);
  const im = new Image();
  im.src = adres;
  try {
    await im.decode();
  } catch (e) {
    URL.revokeObjectURL(adres);
    throw e;
  }
  return { kaynak: im, g: im.naturalWidth, y: im.naturalHeight, kapat: () => URL.revokeObjectURL(adres) };
}

/** Fotoğrafı en uzun kenarı `enUzun` piksel olacak şekilde JPEG veri adresine çevirir. */
export async function jpegHazirla(f: Blob, enUzun: number, kalite = 0.85): Promise<string> {
  const r = await gorselAc(f);
  try {
    const [g, y] = olcek(r.g, r.y, enUzun);
    if (!g || !y) throw new Error("bos resim");
    const t = document.createElement("canvas");
    t.width = g;
    t.height = y;
    const c = t.getContext("2d");
    if (!c) throw new Error("tuval yok");
    c.drawImage(r.kaynak, 0, 0, g, y);
    return t.toDataURL("image/jpeg", kalite);
  } finally {
    r.kapat();
  }
}
