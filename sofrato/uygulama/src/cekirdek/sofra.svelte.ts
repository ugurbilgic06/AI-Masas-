// Sofra kur: misafir, yılbaşı ya da bayram için 2-4 yemek, servis günü ve saati, kişi sayısı. Telefonda durur.
// Plan (icerik/sofra.ts) servis saatinden geriye tek aşçıya göre kurulur; alışveriş listesi yemeklerin dolapta olmayan
// malzemeleridir. "Şefle sofrayı yönet" bütün yemeklerin adımlarını plan sırasıyla tek canlı oturumda açar.

import { bildir, dersBaslat, favoriTarifler, git, icerik, kaydet, kayit, panelAc, profileUyar, tarifBul, ui } from "./uygulama.svelte";
import { alinanSatirlar, malzemeler, temelVar } from "./dolap.svelte";
import { metinPaylas, titres } from "./platform";
import { saatDakika } from "./yardimci";
import { alisverisListesi, listeMetni, type Reyon } from "../icerik/alisveris";
import { planYazisi, SOFRA, SOFRA_EN_AZ, SOFRA_EN_COK, sofraPlani as planKur, type SofraKaydi } from "../icerik/sofra";
import { desenMi, raftaMi, SERBEST, type Adim, type Tarif } from "../icerik/tipler";
import { tarihBicimi } from "../dil/bicim";
import { t } from "../dil/dil";

export { SOFRA, SOFRA_EN_AZ, SOFRA_EN_COK };

const KISI_EN_AZ = 1;
const KISI_EN_COK = 12;
const VARSAYILAN_KISI = 4;
const VARSAYILAN_SAAT = 20 * 60;
const DK = 60_000;

/** Yemek seçme panelinin hedefi: haftalık menüde bir gün mü, sofra mı. */
export const sofraUi = $state({ secim: false });

const bugunBasi = (simdi = new Date()) => new Date(simdi.getFullYear(), simdi.getMonth(), simdi.getDate()).getTime();

/** Bugünden `gun` gün sonra, verilen saatte (yaz saati geçişinde de doğru gün). */
function gunSaat(gun: number, saat: number, dakika: number): number {
  const d = new Date(bugunBasi());
  d.setDate(d.getDate() + gun);
  d.setHours(saat, dakika, 0, 0);
  return d.getTime();
}

/** Varsayılan servis: bugün 20.00; saat 19.00'u geçtiyse yarın 20.00. */
function varsayilanServis(simdi = new Date()): number {
  return gunSaat(simdi.getHours() >= 19 ? 1 : 0, Math.floor(VARSAYILAN_SAAT / 60), VARSAYILAN_SAAT % 60);
}

/** Geçmiş bir günde kalan servis bugüne (aynı saate) taşınmış sayılır. */
function etkinServis(ms: number | undefined): number {
  if (ms == null) return varsayilanServis();
  if (ms >= bugunBasi()) return ms;
  const eski = new Date(ms);
  return gunSaat(0, eski.getHours(), eski.getMinutes());
}

function sofraKaydi(): SofraKaydi {
  kayit.sofra ??= { tarifler: [], servis: varsayilanServis(), kisi: VARSAYILAN_KISI, alinan: [] };
  kayit.sofra.servis = etkinServis(kayit.sofra.servis);
  return kayit.sofra;
}

function yaz() {
  kaydet();
}

// ---------- yemekler ----------
export const sofraTarifleri = (): Tarif[] =>
  (kayit.sofra?.tarifler ?? []).map((id) => tarifBul(id)).filter((p): p is Tarif => !!p && p.adimlar.length > 0);

/** Yemek seçme panelini sofra için açar. */
export function yemekEkle() {
  if (sofraTarifleri().length >= SOFRA_EN_COK) return;
  sofraUi.secim = true;
  panelAc("tarifSec");
}

export const sofradaMi = (id: string) => !!kayit.sofra?.tarifler.includes(id);

/** Yemeği ekler; sofra doluysa false. Sofra değişince yarım kalan sofra pişirmesi baştan başlar. */
export function sofrayaEkle(p: Tarif): boolean {
  const s = sofraKaydi();
  if (s.tarifler.includes(p.id)) return true;
  if (sofraTarifleri().length >= SOFRA_EN_COK) {
    bildir(t("En çok 4 yemek."));
    return false;
  }
  s.tarifler = [...s.tarifler.filter((id) => tarifBul(id)), p.id];
  degisti();
  titres("hafif");
  return true;
}

export const oneriEkle = (p: Tarif) => void sofrayaEkle(p);

export function sofradanCikar(id: string) {
  const s = sofraKaydi();
  s.tarifler = s.tarifler.filter((x) => x !== id);
  degisti();
}

/** Sofra değişti: alışveriş işaretleri yalnız kalan kalemlerde durur, yarım sofra pişirmesi geçersizleşir. */
function degisti() {
  const s = sofraKaydi();
  const kalan = new Set(sofraListesiHam().map((k) => k.anahtar));
  s.alinan = s.alinan.filter((a) => kalan.has(a));
  const ps = sofraTarifleri();
  const imza = ps.length >= SOFRA_EN_AZ ? planYazisi(planKur(ps)) : undefined;
  if (s.imza && s.imza !== imza) {
    delete s.imza;
    delete kayit.ilerleme[SOFRA];
  }
  yaz();
}

/** Seçim azken hızlı ekleme: önce Özel gün sofrası, sonra favoriler ve profile uyan ana yemekler (en çok 6). */
export function sofraOnerileri(): Tarif[] {
  const secili = new Set(kayit.sofra?.tarifler ?? []);
  const uygun = (p: Tarif) => p.id !== SERBEST && !desenMi(p) && p.adimlar.length > 0 && !secili.has(p.id) && profileUyar(p) && !raftaMi(p, "okul") && !raftaMi(p, "kislik");
  const sira = [...icerik.tarifler.filter((p) => raftaMi(p, "ozel")), ...favoriTarifler(), ...icerik.tarifler.filter((p) => raftaMi(p, "tatli")), ...icerik.tarifler.filter((p) => raftaMi(p, "turk"))];
  const sonuc: Tarif[] = [];
  for (const p of sira) if (uygun(p) && !sonuc.some((q) => q.id === p.id) && sonuc.length < 6) sonuc.push(p);
  return sonuc;
}

// ---------- servis ve kişi ----------
export const servisZamani = (): Date => new Date(etkinServis(kayit.sofra?.servis));

/** 0 bugün, 1 yarın … */
export const servisGunu = (): number => Math.max(0, Math.round((bugunBasi(servisZamani()) - bugunBasi()) / 864e5));

/** Ana sayfa ve haftalık menüdeki Sofra kur kartının alt yazısı. Gün cümlenin içinde geçtiği için her durum ayrı
 * yazı: "Bugün"/"Yarın" etiketi araya konunca İngilizcede "serving at Tomorrow 08:00 PM" çıkıyordu. */
export function sofraOzeti(): string {
  const n = sofraTarifleri().length;
  if (!n) return t("Misafir, yılbaşı, bayram: 2-4 yemek tek planda.");
  const d = servisZamani();
  const g = servisGunu();
  const saat = saatDakika(d);
  if (g === 0) return t("{0} yemek, servis bugün {1}", n, saat);
  if (g === 1) return t("{0} yemek, servis yarın {1}", n, saat);
  const gunAdi = tarihBicimi({ weekday: "long" })(d);
  return t("{0} yemek, servis {1} {2}", n, gunAdi, saat);
}

export function servisGunuSec(gun: number) {
  const s = sofraKaydi();
  const eski = new Date(s.servis);
  s.servis = gunSaat(Math.max(0, Math.min(6, gun)), eski.getHours(), eski.getMinutes());
  yaz();
}

/** Servis saatini ±dakika kaydırır; aynı günün 00.00-23.45 arasında kalır. */
export function servisKaydir(dk: number) {
  const s = sofraKaydi();
  const gunBasi = bugunBasi(new Date(s.servis));
  s.servis = Math.max(gunBasi, Math.min(gunBasi + (24 * 60 - 15) * DK, s.servis + dk * DK));
  yaz();
}

export const kisi = (): number => kayit.sofra?.kisi ?? VARSAYILAN_KISI;

export function kisiDegistir(fark: number) {
  const s = sofraKaydi();
  s.kisi = Math.max(KISI_EN_AZ, Math.min(KISI_EN_COK, s.kisi + fark));
  yaz();
}

// ---------- plan ----------
export type SofraSatiri = { anahtar: string; saat: Date; tarif: Tarif; adim: number; baslik: string; aktifDk: number; bekleDk: number };

export function sofraPlani(): SofraSatiri[] {
  const ps = sofraTarifleri();
  if (ps.length < SOFRA_EN_AZ) return [];
  const servis = servisZamani().getTime();
  const bul = new Map(ps.map((p) => [p.id, p]));
  return planKur(ps).map((x) => {
    const p = bul.get(x.tarif)!;
    return { anahtar: `${x.tarif}.${x.adim}`, saat: new Date(servis + x.basla * DK), tarif: p, adim: x.adim, baslik: p.adimlar[x.adim].baslik, aktifDk: x.aktif, bekleDk: x.bekle };
  });
}

export const hazirlikBaslar = (): Date | null => sofraPlani()[0]?.saat ?? null;
export const planSuresiDk = (): number => {
  const bas = hazirlikBaslar();
  return bas ? Math.round((servisZamani().getTime() - bas.getTime()) / DK) : 0;
};
/** Hazırlık başlangıcı geçtiyse (1 dk pay) plan bu servis saatine yetişmez. */
export const yetisir = (): boolean => {
  const bas = hazirlikBaslar();
  return !bas || bas.getTime() >= Date.now() - DK;
};

export function sureYazi(dk: number): string {
  const sa = Math.floor(dk / 60);
  const kalan = dk % 60;
  if (!sa) return t("{0} dk", kalan);
  return kalan ? t("{0} sa {1} dk", sa, kalan) : t("{0} sa", sa);
}

// ---------- alışveriş ----------
export type SofraListeSatiri = { anahtar: string; ad: string; miktar: string; tarifler: string[]; reyon: Reyon; alindi: boolean; ara: string; ara_tr: string; olculer: { birim: string; miktar: number }[] };

function sofraListesiHam() {
  const n = kisi();
  return alisverisListesi(
    sofraTarifleri().map((p) => ({ tarif: p, r: p.kisi ? n / p.kisi : 1 })),
    malzemeler(),
    temelVar(),
    alinanSatirlar(),
  );
}

export function sofraListesi(): SofraListeSatiri[] {
  const alinan = new Set(kayit.sofra?.alinan ?? []);
  return sofraListesiHam().map((k) => ({ anahtar: k.anahtar, ad: k.ad, miktar: k.miktar, tarifler: k.tarifler, reyon: k.reyon, alindi: alinan.has(k.anahtar), ara: k.ara, ara_tr: k.ara_tr, olculer: k.olculer }));
}

export function sofraIsaretle(anahtar: string) {
  const s = sofraKaydi();
  s.alinan = s.alinan.includes(anahtar) ? s.alinan.filter((x) => x !== anahtar) : [...s.alinan, anahtar];
  yaz();
}

export async function sofraListesiniPaylas() {
  const satirlar = sofraListesi().filter((k) => !k.alindi);
  if (!satirlar.length) return bildir(t("Listede alınacak bir şey kalmadı."));
  const r = await metinPaylas(listeMetni(satirlar, t("Sofrato sofra listesi")));
  if (r === "kopyalandi") bildir(t("Liste kopyalandı."));
}

// ---------- canlı şef ----------
/** Canlı oturumun tarifi: bütün yemeklerin adımları plan sırasıyla. Adım, hangi yemeğin kaçıncı adımı olduğunu taşır. */
export function sofraTarifi(): Tarif | null {
  const ps = sofraTarifleri();
  if (ps.length < SOFRA_EN_AZ) return null;
  const plan = planKur(ps);
  const servis = servisZamani();
  const bul = new Map(ps.map((p) => [p.id, p]));
  const adimlar: Adim[] = plan.map((x) => {
    const p = bul.get(x.tarif)!;
    return { ...p.adimlar[x.adim], sofra: { tarif: p.id, adim: x.adim, ad: p.baslik, renk: p.renk, saat: saatDakika(new Date(servis.getTime() + x.basla * DK)) } };
  });
  const ss = String(servis.getHours()).padStart(2, "0") + String(servis.getMinutes()).padStart(2, "0");
  return {
    id: SOFRA,
    baslik: t("Sofra"),
    alt: ps.map((p) => p.baslik).join(" · "),
    sure_dk: plan.length ? -plan[0].basla : undefined,
    renk: ps[0].renk,
    foto: false,
    malzemeler: [],
    adimlar,
    sofra: { plan: planYazisi(plan), servis: ss, kisi: kisi(), tarifler: ps.map((p) => p.id) },
  };
}

/** Şefle sofrayı yönet: plan değiştiyse yarım kalan sofra pişirmesi baştan başlar. */
export function sofraBaslat() {
  const p = sofraTarifi();
  if (!p?.sofra) return;
  const s = sofraKaydi();
  if (s.imza !== p.sofra.plan) {
    delete kayit.ilerleme[SOFRA];
    s.imza = p.sofra.plan;
    yaz();
  }
  dersBaslat(p);
}

export function sofraTemizle() {
  const s = sofraKaydi();
  s.tarifler = [];
  s.alinan = [];
  delete s.imza;
  delete kayit.ilerleme[SOFRA];
  if (kayit.son_tarif === SOFRA) delete kayit.son_tarif;
  yaz();
}

export function sofrayaGit() {
  sofraKaydi();
  git("sofra", null);
  ui.panel = null;
}
