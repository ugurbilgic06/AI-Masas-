import { ekDersGetir, ekKatalogGetir } from "../cekirdek/api";
import { ekDepo } from "../cekirdek/ek-depo";
import { t } from "../dil/dil";
import { katalogKur, type Ders, type Enstruman, type Katalog } from "./tipler";

export type EkKatalog = { surum: string | number | null; enstrumanlar: Enstruman[]; dersler: Record<string, string> };
export type DersPaketi = { surum: string; dersler: Ders[] };

const kimlik = (id: unknown): id is string => typeof id === "string" && id.length <= 40 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id);
const metin = (s: unknown) => typeof s === "string" && s.length > 0;

function ekGecerli(v: unknown): v is EkKatalog {
  const k = v as EkKatalog;
  return !!k && Array.isArray(k.enstrumanlar) && k.enstrumanlar.every((e) =>
    kimlik(e?.id) && [e.ad, e.en, e.aile, e.bolge, e.alt, e.alt_en, e.tanit].every(metin) &&
    Array.isArray(e.etiket) && Array.isArray(e.ulke) && (e.hedef === undefined || Array.isArray(e.hedef)) &&
    (!e.akortlar || (Array.isArray(e.akortlar) && e.akortlar.every((a) => Array.isArray(a?.teller))))) &&
    !!k.dersler && typeof k.dersler === "object" && !Array.isArray(k.dersler) &&
    Object.entries(k.dersler).every(([id, v]) => kimlik(id) && metin(v));
}

function paketGecerli(id: string, v: unknown): v is DersPaketi {
  const p = v as DersPaketi;
  return !!p && metin(p.surum) && Array.isArray(p.dersler) && p.dersler.length > 0 &&
    p.dersler.every((d, i) => d?.enstruman === id && d.id === id + "-" + (i + 1) && d.sira === i + 1 &&
      metin(d.baslik) && metin(d.en) && Array.isArray(d.adimlar) && d.adimlar.length > 0 &&
      d.adimlar.every((a) => a && [a.tur, a.baslik, a.anlatim, a.en?.baslik, a.en?.anlatim].every(metin)));
}

export async function ekYukle(kur: (ek: EkKatalog) => void) {
  const istek = ekKatalogGetir();
  const eski = await ekDepo("katalog");
  if (ekGecerli(eski)) kur(eski);
  const yeni = await istek;
  if (!ekGecerli(yeni)) return;
  // Ek dosya geçici olarak yoksa daha önce indirilen çalgıları kaybetme.
  if (yeni.surum === null && ekGecerli(eski) && eski.enstrumanlar.length) return;
  kur(yeni);
  await ekDepo("katalog", yeni);
}

export async function paketYukle(id: string, surum: string, guncel = () => true): Promise<DersPaketi | null> {
  if (!kimlik(id)) return null;
  const anahtar = "ders/" + id;
  const kayit = await ekDepo(anahtar);
  const eski = paketGecerli(id, kayit) ? kayit : null;
  if (eski?.surum === surum) return eski;
  const yeni = await ekDersGetir(id, surum);
  if (!paketGecerli(id, yeni) || yeni.surum !== surum) return eski;
  if (!guncel()) return null;
  await ekDepo(anahtar, yeni);
  return yeni;
}

// Paketteki derslere ve çalgı kayıtlarına öncelik ver. Yeni metinler iki
// dillidir, yerelleştirilmiş ana kataloğa sonradan eklenir.
export function birlestir(k: Katalog, ek: EkKatalog | null, paketler: Record<string, DersPaketi>): Katalog {
  if (!ek) return k;
  const kayitlar = new Map(k.enstrumanlar.map((e) => [e.id, e]));
  for (const e of katalogKur(ek, {}).enstrumanlar) {
    if (!kayitlar.has(e.id)) kayitlar.set(e.id, { ...e, puansiz: true });
  }
  const hazir = new Set(k.dersler.map((d) => d.enstruman));
  const dersler = [...k.dersler];
  for (const [id, surum] of Object.entries(ek.dersler)) {
    const e = kayitlar.get(id);
    if (!e || hazir.has(id)) continue;
    kayitlar.set(id, { ...e, katman: "ders", ekDersSurumu: surum, puansiz: true });
    if (Object.hasOwn(paketler, id)) dersler.push(...paketler[id].dersler);
  }
  const katmanlar = [...k.katmanlar, { id: "ders", ad: "Dersleri hazır", en: t("Dersleri hazır") }];
  return { ...k, katmanlar, enstrumanlar: [...kayitlar.values()], dersler };
}
