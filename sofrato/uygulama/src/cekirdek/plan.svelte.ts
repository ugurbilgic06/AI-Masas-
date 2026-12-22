// Haftalık menü, alışveriş listesi ve "bugün ne pişirsem?" bildirimi. Hepsi telefonda durur.

import { bildir, defter, git, icerik, kaydet, kayit, kisiOku, panelAc, profil, tarifBul } from "./uygulama.svelte";
import { malzemeEkle, malzemeler, temelVar } from "./dolap.svelte";
import { bildirimIzni, bildirimVar, metinPaylas, planBildirimleriIptal, planBildirimleriKur, titres, type PlanBildirimi } from "./platform";
import { saatDakika } from "./yardimci";
import { cihazIlkGunu } from "./cihazYereli";
import { gunAnahtari } from "../icerik/defter";
import { sofraUi } from "./sofra.svelte";
import { EN_COK_GUNLUK, haftaGunleri, haftaninIlkGunu, haftayiDoldur, planTemizle, type PlanGunleri } from "../icerik/plan";
import { alisverisListesi, listeMetni, type AlisverisKalemi, type ElleKalem } from "../icerik/alisveris";
import { alisverisUrunleri, anahtarAdlari, malzemeAdi, malzemeKalemi } from "../icerik/malzemeler";
import { sadelestir } from "../icerik/kesfet";
import { aramaAdi } from "../icerik/market";
import type { Tarif } from "../icerik/tipler";
import { t, yerel } from "../dil/dil";

export const VARSAYILAN_SAAT = 17 * 60;

/** Görünen hafta (0 bu hafta, 1 gelecek hafta), açık bölüm ve tarif seçilen gün. */
export const planUi = $state({ hafta: 0, bolum: "menu" as "menu" | "liste", secilenGun: null as string | null });

export const planGunleri = (): PlanGunleri => kayit.plan ?? {};

// iPhone'da telefonun ayarı (dil etiketi bölgeyi taşımaz), yoksa dil ve bölgenin alışkanlığı.
const ilkGun = () => cihazIlkGunu() ?? haftaninIlkGunu(yerel());

/** Görünen haftanın günleri (öğlen 12.00). */
export function gunler(hafta = planUi.hafta): Date[] {
  const z = new Date();
  return haftaGunleri(new Date(z.getFullYear(), z.getMonth(), z.getDate() + hafta * 7, 12), ilkGun());
}

export const bugun = () => gunAnahtari(new Date());
export const gecmisMi = (gun: string) => gun < bugun();

/** Günün planlanan tarifleri (katalogda ya da kendi tariflerinde olmayanlar atlanır). */
export const gunTarifleri = (gun: string): Tarif[] => (planGunleri()[gun] ?? []).map((id) => tarifBul(id)).filter((p): p is Tarif => !!p);

export const bugunkuTarifler = (): Tarif[] => gunTarifleri(bugun());

function yaz(plan: PlanGunleri) {
  kayit.plan = planTemizle(plan);
  kaydet();
  void bildirimleriKur();
}

/** Tarif seçme panelini bir gün için açar. */
export function tarifSec(gun: string) {
  sofraUi.secim = false;
  planUi.secilenGun = gun;
  panelAc("tarifSec");
}

export function planaEkle(gun: string, p: Tarif) {
  const plan = { ...planGunleri() };
  const liste = (plan[gun] ?? []).filter((id) => id !== p.id);
  plan[gun] = [...liste, p.id].slice(-EN_COK_GUNLUK);
  yaz(plan);
  titres("hafif");
}

export function plandanCikar(gun: string, id: string) {
  const plan = { ...planGunleri() };
  plan[gun] = (plan[gun] ?? []).filter((x) => x !== id);
  if (!plan[gun].length) delete plan[gun];
  yaz(plan);
}

/** Görünen haftanın bugünden sonraki boş günlerini doldurur. Kaç gün dolduğunu döner. */
export function haftayiDoldurEylem(): number {
  const bugunAnahtari = bugun();
  const kalan = gunler().filter((g) => gunAnahtari(g) >= bugunAnahtari);
  const sinir = Date.now() - 10 * 86400e3;
  const son = new Set(defter().filter((k) => k.zaman > sinir).map((k) => k.tarif));
  const yeni = haftayiDoldur(icerik.tarifler, kalan, planGunleri(), { profil: profil(), elde: malzemeler(), temel: temelVar(), son });
  const n = Object.keys(yeni).length;
  if (n) {
    yaz({ ...planGunleri(), ...yeni });
    titres("basari");
  } else bildir(t("Boş gün kalmadı."));
  return n;
}

/** Görünen haftanın bugünden sonraki günlerini boşaltır (geçmiş günler kalır). */
export function haftayiTemizle() {
  const bugunAnahtari = bugun();
  const plan = { ...planGunleri() };
  for (const g of gunler()) {
    const a = gunAnahtari(g);
    if (a >= bugunAnahtari) delete plan[a];
  }
  yaz(plan);
}

// ---------- alışveriş listesi ----------
/** Listenin kapsadığı tarifler: görünen haftada bugünden sonraki planlı günler. */
export function listeTarifleri(): { gun: string; tarif: Tarif }[] {
  const bugunAnahtari = bugun();
  return gunler()
    .map((g) => gunAnahtari(g))
    .filter((g) => g >= bugunAnahtari)
    .flatMap((g) => gunTarifleri(g).map((tarif) => ({ gun: g, tarif })));
}

const oran = (p: Tarif) => (p.kisi ? kisiOku(p) / p.kisi : 1);

export type ListeSatiri = AlisverisKalemi & { alindi: boolean; elle: boolean };

export function liste(): ListeSatiri[] {
  const alinan = new Set(kayit.alisveris?.alinan ?? []);
  const tarifli = alisverisListesi(
    listeTarifleri().map((x) => ({ tarif: x.tarif, r: oran(x.tarif) })),
    malzemeler(),
    temelVar(),
  ).map((k) => ({ ...k, alindi: alinan.has(k.anahtar), elle: false }));
  const elle = (kayit.alisveris?.elle ?? []).map((k) => ({
    anahtar: k.anahtar,
    ad: k.ad,
    miktar: "",
    tarifler: [],
    reyon: malzemeKalemi(k.ad)?.grup ?? ("diger" as const),
    yan: false,
    alindi: alinan.has(k.anahtar),
    elle: true,
    ara: aramaAdi(k.ad),
    ara_tr: aramaAdi(k.ad),
    olculer: [],
  }));
  return [...tarifli, ...elle];
}

function alisveris() {
  kayit.alisveris ??= { alinan: [], elle: [] };
  return kayit.alisveris;
}

export function isaretle(anahtar: string) {
  const a = alisveris();
  a.alinan = a.alinan.includes(anahtar) ? a.alinan.filter((x) => x !== anahtar) : [...a.alinan, anahtar];
  kaydet();
  titres("hafif");
}

/** Yazılan malzeme bir yemek için zaten listedeyse o satır ("tuz ve karabiber" yazıldıysa ikisi de listede olmalı). */
function listedeki(ad: string, satirlar: ListeSatiri[]): ListeSatiri | null {
  const bulunan = alisverisUrunleri(ad).map((u) => satirlar.find((k) => !k.elle && k.anahtar === u.anahtar));
  return bulunan.length && bulunan.every(Boolean) ? (bulunan[0] ?? null) : null;
}

/** Elle kalem ekler ("çöp poşeti", "2 limon"). Varsa eklemez. */
export function elleEkle(yazi: string): boolean {
  const ad = yazi.replace(/\s+/g, " ").trim().slice(0, 40);
  if (!ad) return false;
  const anahtar = "elle:" + sadelestir(ad);
  const a = alisveris();
  if (a.elle.some((k) => k.anahtar === anahtar)) return false;
  // Menüdeki bir yemek için zaten listedeyse ikinci kez eklenmez.
  const varOlan = listedeki(ad, liste());
  if (varOlan) {
    bildir(t("{0} zaten listende.", varOlan.ad));
    return true;
  }
  a.elle = [...a.elle, { anahtar, ad } satisfies ElleKalem].slice(-60);
  kaydet();
  return true;
}

/** Birden çok kalemi sessizce ekler (listede olanlar atlanır); eklenen sayısını döndürür. */
export function elleEkleToplu(yazilar: string[]): number {
  const a = alisveris();
  const var_ = new Set(a.elle.map((k) => k.anahtar));
  const satirlar = liste();
  let n = 0;
  for (const yazi of yazilar) {
    const ad = yazi.replace(/\s+/g, " ").trim().slice(0, 40);
    if (!ad) continue;
    const anahtar = "elle:" + sadelestir(ad);
    if (var_.has(anahtar) || listedeki(ad, satirlar)) continue;
    var_.add(anahtar);
    a.elle = [...a.elle, { anahtar, ad } satisfies ElleKalem];
    n++;
  }
  if (n) {
    a.elle = a.elle.slice(-60);
    kaydet();
  }
  return n;
}

export function elleSil(anahtar: string) {
  const a = alisveris();
  a.elle = a.elle.filter((k) => k.anahtar !== anahtar);
  a.alinan = a.alinan.filter((x) => x !== anahtar);
  kaydet();
}

/** Alınanları dolaba koyar (tariflerden gelenler sözlük adıyla), işaretleri ve alınan elle kalemleri temizler. */
export function alinanlariDolabaKoy(): number {
  const satirlar = liste().filter((k) => k.alindi);
  let n = 0;
  for (const k of satirlar) {
    const adlar = k.elle ? [malzemeKalemi(k.ad)?.ad ?? ""].filter(Boolean) : anahtarAdlari(k.anahtar);
    for (const ad of adlar.length ? adlar : [malzemeAdi(k.ad)]) if (ad && malzemeEkle(ad)) n++;
  }
  const a = alisveris();
  const alinan = new Set(satirlar.map((k) => k.anahtar));
  a.elle = a.elle.filter((k) => !alinan.has(k.anahtar));
  a.alinan = [];
  kaydet();
  if (n) bildir(t("{0} malzeme dolabına eklendi.", n));
  return n;
}

export async function listeyiPaylas() {
  const satirlar = liste().filter((k) => !k.alindi);
  if (!satirlar.length) return bildir(t("Listede alınacak bir şey kalmadı."));
  const r = await metinPaylas(listeMetni(satirlar, t("Sofrato alışveriş listesi")));
  if (r === "kopyalandi") bildir(t("Liste kopyalandı."));
}

// ---------- "bugün ne pişirsem?" bildirimi ----------
export const bildirimMumkun = () => bildirimVar();
export const bildirimAcik = () => !!kayit.plan_bildirim?.acik;
export const bildirimSaati = () => kayit.plan_bildirim?.dk ?? VARSAYILAN_SAAT;

/** Saat seçenekleri (gece yarısından dakika). */
export const SAATLER = [16 * 60, 17 * 60, 18 * 60, 19 * 60];
export const saatYaz = (dk: number) => saatDakika(new Date(2026, 0, 1, Math.floor(dk / 60), dk % 60));

/** Önümüzdeki 7 günün bildirimleri: planlı günde yemeğin adı, boş günde Dolap önerisi. */
export function bildirimListesi(simdi = new Date()): PlanBildirimi[] {
  const dk = bildirimSaati();
  return Array.from({ length: 7 }, (_, i) => {
    const zaman = new Date(simdi.getFullYear(), simdi.getMonth(), simdi.getDate() + i, Math.floor(dk / 60), dk % 60);
    const yemek = gunTarifleri(gunAnahtari(zaman))[0];
    const b: PlanBildirimi = yemek
      ? { zaman, baslik: t("Bugün menüde: {0}", yemek.baslik), metin: t("Malzemeler hazırsa şefin seni bekliyor."), ek: { tarif: yemek.id } }
      : { zaman, baslik: t("Bugün ne pişirsem?"), metin: t("Dolabındakilere göre şef sana yemek önersin."), ek: { ekran: "dolap" } };
    return b;
  });
}

export async function bildirimleriKur(): Promise<boolean> {
  if (!bildirimAcik()) return false;
  return planBildirimleriKur(bildirimListesi());
}

/** Açar (izin ister). İzin yoksa kapalı kalır, false döner. */
export async function bildirimAc(dk = bildirimSaati()): Promise<boolean> {
  if (!(await bildirimIzni())) {
    bildir(t("Bildirim izni kapalı. İstersen telefonun ayarlarından Sofrato'nun bildirimlerini açabilirsin."), 5000);
    return false;
  }
  kayit.plan_bildirim = { acik: true, dk };
  kaydet();
  await bildirimleriKur();
  return true;
}

export function bildirimKapat() {
  kayit.plan_bildirim = { acik: false, dk: bildirimSaati() };
  kaydet();
  void planBildirimleriIptal();
}

export async function saatDegistir(dk: number) {
  kayit.plan_bildirim = { acik: bildirimAcik(), dk };
  kaydet();
  await bildirimleriKur();
}

/** Planı açar (ana sayfadaki "bugün" kartından). */
export function planaGit(bolum: "menu" | "liste" = "menu") {
  planUi.bolum = bolum;
  planUi.hafta = 0;
  git("plan", null);
}
