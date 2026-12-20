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
