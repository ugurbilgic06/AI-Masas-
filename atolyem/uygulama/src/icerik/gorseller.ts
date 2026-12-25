// Projelerin örnek fotoğrafları. Pakettekiler çevrimdışı da açılır; sonradan kataloğa eklenen
// projenin fotoğrafı sunucudan gelir (foto: true). Fotoğrafı olmayan ya da yüklenemeyen projede
// ekranlar projenin rengini ve şema deseniyle bir yüzey gösterir.

import { API } from "../cekirdek/ortam";
import type { Proje } from "./tipler";

import tigIlkAdim from "../varliklar/projeler/tig-ilk-adim.jpg";
import amigurumiTop from "../varliklar/projeler/amigurumi-top.jpg";
import sisIlkOrgu from "../varliklar/projeler/sis-ilk-orgu.jpg";
import bardakAlti from "../varliklar/projeler/tig-bardak-alti.jpg";
import buyukanneKaresi from "../varliklar/projeler/tig-buyukanne-karesi.jpg";
import cilek from "../varliklar/projeler/amigurumi-cilek.jpg";
import lastikOrgu from "../varliklar/projeler/sis-lastik-orgu.jpg";
import yilbasiYildizi from "../varliklar/projeler/tig-yilbasi-yildizi.jpg";
import serbest from "../varliklar/projeler/serbest.jpg";

const FOTO: Record<string, string> = {
  "tig-ilk-adim": tigIlkAdim,
  "amigurumi-top": amigurumiTop,
  "sis-ilk-orgu": sisIlkOrgu,
  "tig-bardak-alti": bardakAlti,
  "tig-buyukanne-karesi": buyukanneKaresi,
  "amigurumi-cilek": cilek,
  "sis-lastik-orgu": lastikOrgu,
  "tig-yilbasi-yildizi": yilbasiYildizi,
  serbest,
};

export const projeFoto = (p: Pick<Proje, "id" | "foto">): string | null =>
  FOTO[p.id] ?? (p.foto ? `${API}/projeler/${encodeURIComponent(p.id)}.jpg` : null);

const kesimler = import.meta.glob<string>("../varliklar/kesim/*.webp", { eager: true, import: "default" });

/** Kendi işi varsa onu göster. Saydam kesimler sahnede, fotoğraflar kartı doldurarak çizilir. */
export function projeGorseli(p: Pick<Proje, "id" | "foto" | "desen">, kare?: string | null) {
  const kesim = !p.desen && kesimler[`../varliklar/kesim/${p.id}.webp`];
  if (kare) return { kaynak: kare, kesim: false };
  if (kesim) return { kaynak: kesim, kesim: true };
  return { kaynak: projeFoto(p), kesim: false };
}
