// Tariflerin örnek fotoğrafları. İlk sürümde pakette fotoğraf yok: kataloğa fotoğrafı eklenen tarifin
// fotoğrafı sunucudan gelir (foto: true). Fotoğrafı olmayan ya da yüklenemeyen tarifte TarifGorsel
// tarifin renginde yazılı bir yüzey gösterir.

import { API } from "../cekirdek/ortam";
import type { Tarif } from "./tipler";

/** Paketle gelen fotoğraflar (kimlik → adres). Eklenirse çevrimdışı da açılır. */
const FOTO: Record<string, string> = {};

export const tarifFoto = (p: Pick<Tarif, "id" | "foto">): string | null =>
  FOTO[p.id] ?? (p.foto ? `${API}/tarifler/${encodeURIComponent(p.id)}.jpg` : null);
