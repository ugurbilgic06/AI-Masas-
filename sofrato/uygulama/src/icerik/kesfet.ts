// Keşfet: tarif arama, raf (kategori) ve süzgeçler. Saf işlevler: ekran ve testler aynı kodu kullanır.

import { raftaMi, SERBEST, type Raf, type Tarif } from "./tipler";

import { m, t, yerel } from "../dil/dil";
/** Keşfet ekranının seçimleri. Boş değerler "hepsi" demektir. */
export type Secim = {
  sorgu: string;
  raf: string | null;
  /** En çok bu kadar dakika (toplam süre). */
  sure: number | null;
  seviye: string | null;
  diyet: string | null;
  /** Yalnız favoriler. */
  favori: boolean;
};

export const bosSecim = (): Secim => ({ sorgu: "", raf: null, sure: null, seviye: null, diyet: null, favori: false });

export const SURELER: { dk: number; ad: string }[] = [
  { dk: 20, ad: t("20 dk ve altı") },
  { dk: 45, ad: t("45 dk ve altı") },
];
export const SEVIYELER = [m("Çırak"), m("Kalfa"), m("Usta")] as const;
/** Tariflerin diyet alanındaki değerler (ekranda etiketAdi ile yazılır). */
export const DIYETLER = [m("vejetaryen"), m("vegan")] as const;

// Latin, Yunan, Kiril, Arap ve İbrani yazısında yazılmadan da okunan işaretler. Hint, Tay ve Japon yazısındaki işaretler
// harfin parçasıdır, silinmez: Hintçede "चीनी" şeker, "चना" nohut.
const YAZILMAYAN_ISARET = /[\u0300-\u036f\u0591-\u05c7\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u200c\u200d]+/g;
// İşareti ayrılamayan harflerin klavyede yazılan karşılığı ("œuf" ve "oeuf", "masło" ve "maslo").
const SADE_HARF: Record<string, string> = { ı: "i", đ: "d", ł: "l", ø: "o", ß: "ss", æ: "ae", œ: "oe" };

/**
 * Aramada karşılaştırma biçimi: seçili dilde küçük harf, aksanlar sade ("Çorba" ve "corba", "Crème" ve "creme" aynı).
 * Harf ve rakam dışı her şey boşluk olur; Latin dışı yazılar (Kiril, Arap, Çin...) korunur.
 */
export function sadelestir(s: string): string {
  return s
    .toLocaleLowerCase(yerel())
    .normalize("NFD")
    .replace(YAZILMAYAN_ISARET, "")
    .replace(/[ıđłøßæœ]/g, (h) => SADE_HARF[h])
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
    .trim();
}

// Çin ve Japon yazısında sözcükler boşlukla ayrılmaz: "溶かしバター" içindeki "バター" kelime başında durmaz. Tay yazısı
// da ayırmaz, ama orada parça aramak yanıltır ("นม" süt, "ขนมปัง" ekmek); kelime başı aranır.
const BITISIK_YAZI = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;
// Tek Çin harfi de başlı başına bir sözcüktür ("油" yağ); tek kana harfi değildir.
const TEK_HARF = /\p{Script=Han}/u;
// Çin, Japon ve Kore yazısında yemek adı iki harf olabilir ("寿司", "김밥").
const KISA_AD = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;

/** Bir seçim süzgeci açık mı (sorgu ve raf hariç). */
export const suzgecVar = (s: Secim) => s.sure !== null || s.seviye !== null || s.diyet !== null || s.favori;

/** Herhangi bir seçim var mı: yoksa ekran kategorileri gösterir. */
export const secimVar = (s: Secim) => !!s.sorgu.trim() || s.raf !== null || suzgecVar(s);

function suzgectenGecer(p: Tarif, s: Secim, favori: ReadonlyMap<string, number>): boolean {
  if (s.favori && !favori.has(p.id)) return false;
  if (s.raf && !raftaMi(p, s.raf)) return false;
  if (s.sure !== null && !(p.sure_dk != null && p.sure_dk <= s.sure)) return false;
  if (s.seviye && p.seviye !== s.seviye) return false;
  // Vegan tarif vejetaryen süzgecinden de geçer.
  if (s.diyet && !(p.diyet?.includes(s.diyet) || (s.diyet === "vejetaryen" && p.diyet?.includes("vegan")))) return false;
  return true;
}

/** Sorguya uyum puanı: 0 uymuyor. Ad > açıklama > malzeme > raf adı; kelime başında eşleşme daha değerli. */
function puan(p: Tarif, kelimeler: string[], rafAdlari: Map<string, string>): number {
  if (!kelimeler.length) return 1;
  const baslik = " " + sadelestir(p.baslik);
  const alt = " " + sadelestir(p.alt || "");
  const malzeme = " " + sadelestir(p.malzemeler.map((m) => (typeof m === "string" ? m : m.ad)).join(" "));
  const raf = p.desen ? "" : " " + sadelestir([p.raf, ...(p.raflar ?? [])].map((r) => (r ? rafAdlari.get(r) ?? "" : "")).join(" "));
  let toplam = 0;
  for (const k of kelimeler) {
    const bas = ([...k].length > 1 ? BITISIK_YAZI : TEK_HARF).test(k) ? k : " " + k;
    const p1 = baslik.includes(bas) ? 8 : baslik.includes(k) ? 5 : 0;
    const p2 = alt.includes(bas) ? 3 : 0;
    const p3 = malzeme.includes(bas) ? 3 : 0;
    const p4 = raf.includes(bas) ? 2 : 0;
    const en = Math.max(p1, p2, p3, p4);
    if (!en) return 0; // her kelime bir yerde geçmeli
    toplam += en;
  }
  return toplam;
}

/** Seçime uyan tarifler: sorgu varsa uyuma göre, yoksa katalog sırasıyla (favori süzgecinde en son eklenen favori
 *  başta). "Kendi yemeğin" listede yer almaz. favoriler: kimlikler, en son eklenen başta. */
export function tarifAra(tarifler: Tarif[], raflar: Raf[], s: Secim, favoriler: readonly string[] = [], desenler: Tarif[] = []): Tarif[] {
  const kelimeler = sadelestir(s.sorgu).split(" ").filter(Boolean);
  const rafAdlari = new Map(raflar.map((r) => [r.id, r.ad]));
  const favori = new Map(favoriler.map((id, i) => [id, i]));
  // Telefonda saklanan tarifler yalnız metin aramasına katılır, raflara girmez.
  const adaylar = kelimeler.length && !s.raf ? tarifler.concat(desenler) : tarifler;
  return adaylar
    .filter((p) => p.id !== SERBEST && suzgectenGecer(p, s, favori))
    .map((p, i) => ({ p, i: s.favori ? (favori.get(p.id) ?? i) : i, puan: puan(p, kelimeler, rafAdlari) }))
    .filter((x) => x.puan > 0)
    .sort((a, b) => b.puan - a.puan || a.i - b.i)
    .map((x) => x.p);
}

/** Aranan yemek listede yoksa şefe yazdırılabilir. Yalnız noktalama, rakam ya da emoji yemek adı sayılmaz. */
export function sefTarifiOner(sorgu: string, sonuclar: Tarif[]): boolean {
  const q = sorgu.trim();
  const ad = sadelestir(q);
  return [...q].length >= (KISA_AD.test(q) ? 2 : 3) && /\p{L}/u.test(ad) && !sonuclar.some((p) => sadelestir(p.baslik) === ad);
}

export type RafOzeti = { raf: Raf; sayi: number; kapak: Tarif | null };

/** Kategori kutuları: her rafın tarif sayısı ve kapak tarifi (önce ana rafı bu olan fotoğraflı tarif). Boş raflar
 *  sona gider. fotoVar: ekranda gorseller.tarifFoto ile verilir (paketteki fotoğraflar katalogda işaretli değil). */
export function rafOzetleri(tarifler: Tarif[], raflar: Raf[], fotoVar: (p: Tarif) => boolean = (p) => !!p.foto): RafOzeti[] {
  const liste = tarifler.filter((p) => p.id !== SERBEST);
  return raflar
    .map((raf) => {
      const icindekiler = liste.filter((p) => raftaMi(p, raf.id));
      return { raf, sayi: icindekiler.length, kapak: icindekiler.find((p) => p.raf === raf.id && fotoVar(p)) ?? icindekiler.find(fotoVar) ?? icindekiler[0] ?? null };
    })
    .sort((a, b) => Number(b.sayi > 0) - Number(a.sayi > 0));
}
