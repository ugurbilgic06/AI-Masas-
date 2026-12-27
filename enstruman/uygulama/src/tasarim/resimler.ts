/** Atölye çizimleri, 600 × 420. Ortak tanımlar App içinde bir kez yüklenir. */
export const ENSTRUMAN_CIZIM: Record<string, string> = {
  "gitar": '<use href="#atolye-gitar"/>',
  "baglama": '<use href="#atolye-baglama"/>',
  "piyano": '<use href="#atolye-piyano"/>',
  "keman": '<use href="#atolye-keman"/>',
  "ukulele": '<use href="#atolye-ukulele"/>',
  "bas-gitar": '<use href="#atolye-bas-gitar"/>',
};

/** Dokuz aile resmi: 24×24, currentColor çizgi (çizgi kalınlığı dış svg'den). */
export const AILE_RESIM: Record<string, string> = {
  "telli": "<path d=\"M10 10q-3-2-5 1-2 2-1 4-3 3 0 6 3 2 6-1 4 0 4-4l-1-2 7-7 1-4-4 1Z\"/><circle cx=\"8.5\" cy=\"15.5\" r=\"1.5\"/><path d=\"m10 14 8-8M5 17l2 2\"/>",
  "yayli": "<path d=\"M9 3h3m-1.5 0v11M9 7C3 5 3 11 6 12c-4 2-3 8 4 9 7-1 8-7 4-9 3-1 3-7-3-5M8 15h5M20 3l-3 18m2-17 2 1\"/>",
  "klavyeli": "<rect x=\"2\" y=\"5\" width=\"20\" height=\"14\" rx=\"2\"/><path d=\"M7 6v13m5-13v13m5-13v13\"/><path d=\"M6 6h2v7H6zm5 0h2v7h-2zm5 0h2v7h-2z\" fill=\"currentColor\"/>",
  "kamisli": "<rect x=\"2\" y=\"4\" width=\"5\" height=\"16\" rx=\"1.5\"/><rect x=\"17\" y=\"4\" width=\"5\" height=\"16\" rx=\"1.5\"/><path d=\"M7 6h10M7 18h10M9 6v12m3-12v12m3-12v12M3 9h2m-2 4h2m-2 4h2M19.5 8v.1m0 4v.1m0 4v.1\"/>",
  "tahta": "<path d=\"M5 2h14l-2 5v10l2 5H5l2-5V7ZM7 7h10M7 17h10\"/><path d=\"M12 10h.01M12 13h.01M12 16h.01\" stroke-width=\"2.6\"/>",
  "bakir": "<path d=\"M2 10h10q4 0 9-5v14q-5-5-9-5H2m3 0v3a3 3 0 0 0 6 0v-3 M7 10V6m4 4V6M5 6h4m0 0h4M2 9v6\"/>",
  "davul": "<ellipse cx=\"12\" cy=\"8\" rx=\"9\" ry=\"3\"/><path d=\"M3 8v9c0 4 18 4 18 0V8M4 10l4 9 4-8 4 8 4-9M8 2l5 5m5-5-4 5\"/>",
  "ezgili": "<path d=\"M3 8h3v12H3Zm5-2h3v13H8Zm5-2h3v14h-3Zm5-2h3v15h-3ZM2 21l20-3\"/>",
  "ses": "<rect x=\"8\" y=\"2\" width=\"8\" height=\"13\" rx=\"4\"/><path d=\"M4 10v2a8 7 0 0 0 16 0v-2M12 19v3m-4 0h8M8 7h3m-3 3h3\"/>",
};

// Ayrı teslim edilen görseller paketlenmemişse eski çizimler ve simgeler kullanılabilir.
const portreler = import.meta.glob<string>("../varliklar/hoca/*.webp", { eager: true, query: "?url", import: "default" });
const cizimler = import.meta.glob<string>("../varliklar/cizim/*.webp", { eager: true, query: "?url", import: "default" });
const bayraklar = import.meta.glob<string>("../varliklar/bayrak/*.svg", { eager: true, query: "?inline", import: "default" });
const kapaklar = import.meta.glob<string>("../varliklar/ulke/*.webp", { eager: true, query: "?url", import: "default" });

export const IPEK = portreler["../varliklar/hoca/ipek.webp"];
export const cizimAdresi = (id: string) => cizimler[`../varliklar/cizim/${id}.webp`];
export const bayrak = (kod: string) => bayraklar[`../varliklar/bayrak/${kod}.svg`];
export const kapak = (kod: string) => kapaklar[`../varliklar/ulke/${kod.toLowerCase()}.webp`];

export function kartResmi<T extends { id: string }>(liste: T[], tercih?: string): T | undefined {
  const resimli = (e: T) => ENSTRUMAN_CIZIM[e.id] || cizimAdresi(e.id);
  return (tercih && liste.find((e) => e.id === tercih && resimli(e))) || liste.find(resimli) || liste[0];
}
