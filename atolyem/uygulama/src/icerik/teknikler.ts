// Teknik gösterimleri (2.0.1): hoca bir adımın hareketini önce çizimli karelerle gösterir, sonra kullanıcıyla
// birlikte yaptırır ve kamerayla düzeltir. Kare yazıları ve adım eşlemesi web/teknikler.json'da (sunucu da aynı
// dosyayı okur); çizimler src/varliklar/teknikler/<id>.svg (araclar/teknik-ciz.mjs üretir, renkler teknik.css'te).
// Çizimler ayrı parçalar olarak paketlenir ve ilk gösterimde yüklenir.
import { ICERIK_DILI, INGILIZCE } from "../cekirdek/dil";
import dosya from "../../../web/teknikler.json";

type Yazi = { tr: string; en: string; en_gb?: string };
export type Teknik = { id: string; atolye: string; ad: Yazi; kareler: Yazi[] };

const DOSYA = dosya as { teknikler: Teknik[]; adimlar: Record<string, Record<string, string>> };
const CIZIMLER = import.meta.glob("../varliklar/teknikler/*.svg", { query: "?raw", import: "default" }) as Record<string, () => Promise<string>>;
const yol = (id: string) => `../varliklar/teknikler/${id}.svg`;

/** Kimliği bilinen ve çizimi pakette olan teknik; yoksa null (sunucu daha yeni bir teknik söylerse gösterilmez). */
export function teknikBul(id: unknown): Teknik | null {
  if (typeof id !== "string" || !CIZIMLER[yol(id)]) return null;
  return DOSYA.teknikler.find((x) => x.id === id) ?? null;
}

/** Katalog projesinin adımındaki teknik (desen ve fotoğraftan çıkan projelerde eşleme yoktur). */
export function adimTeknigi(projeId: string, adim: number): Teknik | null {
  return teknikBul(DOSYA.adimlar[projeId]?.[String(adim)]);
}

/** Arayüz dilindeki yazı: Türkçe, ABD ya da (farklıysa) İngiltere terimi. */
export const teknikYazi = (y: Yazi): string => (INGILIZCE ? (ICERIK_DILI === "en-GB" && y.en_gb) || y.en : y.tr);

const yuklenen = new Map<string, Promise<string>>();
/** Tekniğin SVG çizimi (kareler <g class="kare" data-k="i"> içinde). */
export function teknikCizimi(id: string): Promise<string> {
  let p = yuklenen.get(id);
  if (!p) {
    p = (CIZIMLER[yol(id)]?.() ?? Promise.resolve("")).catch(() => "");
    yuklenen.set(id, p);
  }
  return p;
}
