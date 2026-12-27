// Telli çalgının sapı: bir notanın hangi telde, boş telden kaç yarım ses yukarıda (perdeli çalgıda perde numarası) ve
// hangi parmakla çalındığı. Yer akorttan hesaplanır; aynı nota iki telde çalınabiliyorsa dersin seçtiği yer
// (hedef.konum) önce gelir. Resmi tasarim/bilesenler/SapResmi.svelte çizer.

import { t } from "../dil/dil";
import { telAdi } from "../icerik/katalog";
import type { Enstruman } from "../icerik/tipler";
import { adCevir, notaAdi, notaMidi, type Adlandirma } from "./nota";

/** tel: akorttaki sırası (0'dan). perde: boş telden yarım ses (0 = boş tel). parmak: 1 işaret, 2 orta, 3 yüzük, 4 serçe. */
export type Konum = { tel: number; perde: number; parmak: number | null };

/** perdeli: gitar ailesi; yayli: perdesiz (keman ailesi); baglama: bağlı perdeler, arada koma perdeleri. */
export type SapTuru = "perdeli" | "yayli" | "baglama";

/** Resimde gösterilen en uzak yer (bir oktav). */
const EN_UZAK = 12;
// Tekrar giren akort: akorttaki ilk tel en üsttedir ama tizdir (ukulelede Sol, banjoda kısa 5. tel). Ezgi öbür tellerde çalınır.
const TEKRAR_GIREN = new Set(["ukulele", "banjo"]);
// Kemandaki parmak düzeni (birinci konum): bir parmak iki yarım sesi tutar.
const KEMAN_PARMAGI = new Set(["keman", "viyola", "mandolin"]);
/** Bağlamada bir oktavdaki beş koma perdesinin yeri (yarım ses): on iki sesin arasında toplam 17 perde. */
const KOMA = [1.5, 3.5, 6.5, 8.5, 11.5];

export function sapTuru(e: Enstruman | undefined): SapTuru | null {
  if (!e?.akortlar?.[0]?.teller.length) return null;
  if (e.id === "baglama") return "baglama";
  return e.aile === "yayli" ? "yayli" : "perdeli";
}

const oktavIci = (d: number) => ((d % 12) + 12) % 12;

/** Derste yazılı yer ("2:3" ya da "2:3:1"); notaya uymuyorsa null. */
function yaziliYer(s: string | undefined, midi: number, teller: (number | null)[], oktavsiz: boolean): Konum | null {
  const m = /^(\d+):(\d+)(?::([1-4]))?$/.exec(s ?? "");
  const acik = m ? teller[Number(m[1])] : null;
  if (!m || acik == null) return null;
  const fark = midi - acik - Number(m[2]);
  if (fark !== 0 && !(oktavsiz && fark % 12 === 0)) return null;
  return { tel: Number(m[1]), perde: Number(m[2]), parmak: m[3] ? Number(m[3]) : null };
}

/** Eşiğe en yakın yer (boş tel önce). */
function enYakinYer(midi: number, teller: (number | null)[], oktavsiz: boolean, atla: number): Konum | null {
  let en: Konum | null = null;
  const dene = (uzaklik: (acik: number) => number) =>
    teller.forEach((acik, tel) => {
      if (acik == null || tel === atla) return;
      const perde = uzaklik(acik);
      if (perde >= 0 && perde <= EN_UZAK && (!en || perde < en.perde)) en = { tel, perde, parmak: null };
    });
  dene((acik) => midi - acik);
  // Bağlamada oktav sazın boyuna göre değişir: tam perde yoksa aynı adlı nota.
  if (!en && oktavsiz) dene((acik) => oktavIci(midi - acik));
  return en;
}

/** Perdeyi tutan parmak; belli bir kural yoksa null (bağlama, kontrbas, sapın ilerisi). enCok: alıştırmadaki en uzak perde. */
function parmakBul(e: Enstruman, perde: number, enCok: number): number | null {
  if (!perde) return null;
  if (KEMAN_PARMAGI.has(e.id)) return perde <= 7 ? Math.ceil(perde / 2) : null;
  if (e.id === "cello") return [1, 1, 2, 3, 4][perde - 1] ?? null;
  // Gitar ailesi: el sapın başındayken her parmak kendi perdesini tutar.
  return sapTuru(e) === "perdeli" && enCok <= 4 ? perde : null;
}

/** Notaların sapta yeri, notalarla aynı sırada; sus ve bu çalgıda çalınamayan nota null. yazili: hedef.konum. */
export function konumlar(notalar: (number | null)[], e: Enstruman | undefined, yazili?: string): (Konum | null)[] {
  const akort = e?.akortlar?.[0];
  if (!e || !akort || !sapTuru(e)) return notalar.map(() => null);
  const teller = akort.teller.map((x) => notaMidi(x));
  const parca = String(yazili ?? "").split(/\s+/).filter(Boolean);
  const hepsiBos = notalar.every((m) => m == null || teller.includes(m));
  const atla = TEKRAR_GIREN.has(e.id) && !hepsiBos ? 0 : -1;
  const yerler = notalar.map((m, i) => (m == null ? null : (yaziliYer(parca[i], m, teller, !!akort.oktavsiz) ?? enYakinYer(m, teller, !!akort.oktavsiz, atla))));
  const enCok = Math.max(0, ...yerler.map((k) => k?.perde ?? 0));
  return yerler.map((k) => k && { ...k, parmak: k.parmak ?? parmakBul(e, k.perde, enCok) });
}

/** Boş teller (tanışmada ve ritim alıştırmalarında). */
export const bosTeller = (e: Enstruman | undefined): Konum[] => (e?.akortlar?.[0]?.teller ?? []).map((_, tel) => ({ tel, perde: 0, parmak: null }));

export const ayniYer = (a: Konum | null | undefined, b: Konum | null | undefined): boolean => !!a && !!b && a.tel === b.tel && a.perde === b.perde;

/** Yerin sesi (MIDI). */
export const yerMidi = (k: Konum, e: Enstruman): number => (notaMidi(e.akortlar?.[0]?.teller[k.tel] ?? "") ?? 60) + k.perde;

// ---------- resim ----------

/** Eşikten uzaklık, tel boyuna oranla: her yarım ses teli aynı oranda kısaltır. */
export const sapOrani = (perde: number): number => 1 - 2 ** (-perde / 12);

/** Resimde görünen son yer (yarım ses). */
export function sonPerde(tur: SapTuru, yerler: (Konum | null)[]): number {
  const enCok = Math.max(0, ...yerler.map((k) => k?.perde ?? 0));
  return tur === "perdeli" ? Math.max(4, enCok) : Math.max(tur === "yayli" ? 6 : 7, enCok + 1);
}

/** Çizilecek perdeler; bağlamada aradaki koma perdeleri ayrı işaretli. */
export function perdeler(tur: SapTuru, son: number): { yer: number; koma: boolean }[] {
  if (tur === "yayli") return [];
  const tam = Array.from({ length: Math.floor(son) }, (_, i) => ({ yer: i + 1, koma: false }));
  const koma = tur === "baglama" ? KOMA.filter((x) => x <= son).map((yer) => ({ yer, koma: true })) : [];
  return [...tam, ...koma].sort((a, b) => a.yer - b.yer);
}

// ---------- yazı ----------

/** Yerin ekrandaki yazısı: "2. tel 1. perde, 1. parmak", "La teli, 1. parmak", "Alt tel". */
export function yerYazisi(k: Konum, e: Enstruman, ad: Adlandirma): string {
  const akort = e.akortlar?.[0];
  const ozel = telAdi(akort, k.tel);
  if (ozel) return k.perde ? ozel : t("{0} boş", ozel);
  if (sapTuru(e) === "yayli") {
    const tel = adCevir(akort?.teller[k.tel] ?? "", ad, false);
    return !k.perde ? t("{0} teli boş", tel) : k.parmak ? t("{0} teli, {1}. parmak", tel, k.parmak) : t("{0} teli", tel);
  }
  const no = (akort?.teller.length ?? 0) - k.tel;
  if (!k.perde) return t("{0}. tel boş", no);
  return k.parmak ? t("{0}. tel {1}. perde, {2}. parmak", no, k.perde, k.parmak) : t("{0}. tel {1}. perde", no, k.perde);
}

/** Hocaya giden Türkçe yer listesi (hoca telefonun gösterdiği yerden başkasını söylemesin): "Do: 2. tel 1. perde, Re: ...". */
export function yerMetni(yerler: (Konum | null)[], e: Enstruman): string {
  const akort = e.akortlar?.[0];
  const parca = new Set<string>();
  for (const k of yerler) {
    if (!k) continue;
    const tel = akort?.adlar?.[k.tel] ?? (sapTuru(e) === "yayli" ? `${adCevir(akort?.teller[k.tel] ?? "", "solfej", false)} teli` : `${(akort?.teller.length ?? 0) - k.tel}. tel`);
    const perde = !k.perde ? " boş" : sapTuru(e) === "perdeli" ? ` ${k.perde}. perde` : "";
    parca.add(`${notaAdi(yerMidi(k, e), "solfej", false)}: ${tel}${perde}${k.parmak ? `, ${k.parmak}. parmak` : ""}`);
  }
  return [...parca].join("; ");
}
