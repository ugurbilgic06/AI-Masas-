// Tariflerin fotoğrafları. İlk tarifler pakette gelir (src/varliklar/tarifler/<kimlik>.jpg), çevrimdışı da açılır.
// Kataloğa sonradan eklenen tarifin fotoğrafı sunucudan gelir (foto: true). Fotoğrafı olmayan ya da
// yüklenemeyen tarifte TarifGorsel tarifin renginde bir porselen yüzey gösterir.

import { API } from "../cekirdek/ortam";
import type { Tarif } from "./tipler";

const dosyalar = import.meta.glob("../varliklar/tarifler/*.jpg", { eager: true, query: "?url", import: "default" }) as Record<string, string>;

/** Paketle gelen fotoğraflar (kimlik → adres). */
const FOTO: Record<string, string> = Object.fromEntries(
  Object.entries(dosyalar).map(([yol, adres]) => [yol.slice(yol.lastIndexOf("/") + 1, -4), adres]),
);

export const tarifFoto = (p: Pick<Tarif, "id" | "foto">): string | null =>
  FOTO[p.id] ?? (p.foto ? `${API}/tarifler/${encodeURIComponent(p.id)}.jpg` : null);

/** Kapağının 4 saniyelik hareketli döngüsü olan tarifler (sunucuda web/tarifler/video/<kimlik>.mp4). */
const VIDEOLU = new Set([
  "aglio-olio",
  "ayva-receli",
  "balli-susamli-tavuk",
  "brokoli-corbasi",
  "carbonara",
  "cikolatali-sufle",
  "cilbir",
  "citir-derili-levrek",
  "ev-pizzasi",
  "firinda-butun-tavuk",
  "firinda-nohut-sebze",
  "firinda-palamut",
  "firinda-tavuk-patates",
  "fransiz-omleti",
  "hunkar-begendi",
  "ic-pilav",
  "iki-kisilik-pankek",
  "irmik-helvasi",
  "kadinbudu-kofte",
  "karnabahar-yemegi",
  "karniyarik",
  "kisir",
  "kuru-fasulye",
  "lahana-tursusu",
  "lahmacun",
  "magnolia",
  "mantarli-risotto",
  "manti",
  "menemen",
  "mercimek-corbasi",
  "mercimek-koftesi",
  "ordek-gogsu",
  "peynirli-pogaca",
  "pirinc-pilavi",
  "pisi",
  "portakal-receli",
  "salatalik-salatasi",
  "san-sebastian-cheesecake",
  "sogan-dograma",
  "spoonful",
  "sutlac",
  "tavuk-sote",
  "tavuk-tikka-masala",
  "tavuklu-pad-thai",
  "tepsi-ekmegi",
  "tereyagli-antrikot",
  "tiramisu-bardak",
  "yumurta-haslama",
  "zeytinyagli-taze-fasulye",
  "zeytinyagli-yaprak-sarma",
]);

/** Tarif kapağının döngüsü: sessiz, 4 sn, ilk ve son karesi fotoğrafın kendisi. Yoksa null. */
export const tarifVideo = (p: Pick<Tarif, "id">): string | null =>
  VIDEOLU.has(p.id) ? `${API}/tarifler/video/${encodeURIComponent(p.id)}.mp4` : null;

/** Adımın örnek fotoğrafı (sunucuda, adımda foto: true varsa). i adımın sırası, 0'dan başlar. */
export const adimFoto = (p: Pick<Tarif, "id" | "adimlar">, i: number): string | null => {
  const a = p.adimlar[i];
  if (!a?.foto) return null;
  // Sofra adımı kendi yemeğinin fotoğrafını kullanır.
  const id = a.sofra?.tarif ?? p.id;
  const sira = a.sofra ? a.sofra.adim : i;
  return `${API}/tarifler/adim/${encodeURIComponent(id)}-${sira + 1}.jpg`;
};
