// Uygulama durumu: kayıt, sunucu durumu, tarifler, hangi ekranın açık olduğu ve etkin ders.
// Ekranlar buradaki durumu okur ve eylemleri çağırır.

import { MediaQuery } from "svelte/reactivity";
import { kareAl, kareSil, kareYaz, katalogOnbellek, katalogOnbellekYaz, kayitYaz, kayitYukle, yereliSil, type HafizaNotu, type Ilerleme, type Kayit } from "./depo";
import { davetGetir, davetGonder, desenOkut, desenSunucudaSil, durumGetir, gorOkut, ilkDurum, katalogGetir, sunucudaSil, type Davet, type DesenSonucu, type Durum } from "./api";
import { acilisBildir, adimAyari, adimBildir, bitisBildir } from "./acilis";
import { jpegHazirla } from "./gorsel";
import { PLATFORM, SUNUCU } from "./ortam";
import * as magaza from "./magaza";
import { bildirimDokunusu, bildirimIzni, bildirimVar, disAc, geriTusu, gorselPaylas, hatirlatmaIptal, hatirlatmaKur, kucult, metinPaylas, planBildirimleriIptal, titres } from "./platform";
import { fotolariSil, fotoYaz } from "./fotolar";
import { bekle, hatirlatmaZamani, rastgeleId } from "./yardimci";
import { Ders, type Sonuc } from "../ders/motor.svelte";
import { ACIL, adimsizMi, desenMi, SERBEST, type AcilSorun, type Katalog, type Raf, type Tarif } from "../icerik/tipler";
import { defterOzeti, defterTemizle, EN_COK_KAYIT, yeniRozetler, type DefterKaydi } from "../icerik/defter";
import { planTemizle, plandaMi } from "../icerik/plan";
import { SOFRA } from "../icerik/sofra";
import { sofraTarifi } from "./sofra.svelte";
import { cihazOlcusu } from "./cihazYereli";
import { KISI_EN_AZ, KISI_EN_COK, olcuKur, olcuSistemi, sicaklikCevir, varsayilanOlcu } from "../icerik/olcu";
import { bosSecim, type Secim } from "../icerik/kesfet";
import { profilGonder, profilTemizle, uyuyorMu, type Profil } from "../icerik/profil";
import { malzemeSozluguKur, type DilSozlugu } from "../icerik/malzemeler";
import { hafizaMetni, notuEkle } from "../icerik/hafiza";
import yedek from "../../../web/tarifler.json";

import { dil, t, turkceMi } from "../dil/dil";
export type Ekran = "mutfak" | "kesfet" | "plan" | "dolap" | "hesap" | "tarif" | "hazirlik" | "ders" | "son" | "abonelik" | "desen" | "defter" | "sor" | "sofra" | "okul";
export type Panel = "bildir" | "adimlar" | "paylas" | "davet" | "tarifSec" | "defterKaydi" | "gunSec" | "sefSec" | "market" | "aktarim" | null;
/** Alt menünün sekmeleri, soldan sağa. */
export const SEKMELER = ["kesfet", "plan", "mutfak", "dolap", "hesap"] as const;
export type Sekme = (typeof SEKMELER)[number];
export const sekmeMi = (e: Ekran): e is Sekme => (SEKMELER as readonly string[]).includes(e);

export const kayit: Kayit = $state(kayitYukle());
olcuKur(turkceMi() ? "tr" : (kayit.ayar.olcu ?? cihazOlcusu() ?? varsayilanOlcu(typeof navigator !== "undefined" ? [navigator.language, ...(navigator.languages ?? [])] : [])));
export const durum: Durum = $state(ilkDurum());
export const icerik = $state({ tarifler: [] as Tarif[], raflar: [] as Raf[] });
export const ui = $state({
  ekran: "mutfak" as Ekran,
  tarif: null as Tarif | null,
  panel: null as Panel,
  bildirim: "",
  yuklendi: false,
  /** Son açık sekme: tariften geri dönülen yer. */
  sekme: "mutfak" as Sekme,
});
/** Keşfet ekranının arama ve süzgeçleri (ekrandan çıkıp dönünce korunur). */
export const kesfet: Secim = $state(bosSecim());
/** Keşfet'te "Profilime uygun" süzgeci: mutfak profilinde diyet ya da kaçınılan malzeme varsa açık başlar. */
export const kesfetProfil = $state({ acik: true });
export const ders = $state({
  etkin: null as Ders | null,
  sonuc: null as Sonuc | null,
  tarif: null as Tarif | null,
  /** Bu pişirmenin deftere yazılan kaydı ve kazandırdığı rozetler (pişirme sonu ekranı için). */
  defter: null as { id: string; yeni: string[] } | null,
});
/** Arkadaş daveti (sunucu kapalıysa acik: false ve hiçbir yerde görünmez). */
export const davet: Davet = $state({ acik: false });
/** Paylaşım kartı açıkken hangi tarif ve hangi fotoğraf (dersin son karesi) */
export const paylasim = $state({ tarif: null as Tarif | null, kare: null as string | null });

/** "Şefi bildir" için şefin son ekran notları (yalnız bellekte). */
export const sonNotlar: { t: number; adim: number | null; metin: string }[] = [];

export const kaydet = () => kayitYaz($state.snapshot(kayit) as Kayit);

const BOS: Ilerleme = Object.freeze({ adim: 0, tamam: [] }) as Ilerleme;
/** Okuma için (ekranlarda): kayıt yoksa boş ilerleme döner, kayda yazmaz. */
export const ilerlemeOku = (id: string): Ilerleme => kayit.ilerleme[id] ?? BOS;
/** Yazma için (eylemlerde): yoksa oluşturur. */
function ilerlemeAl(id: string): Ilerleme {
  kayit.ilerleme[id] ??= { adim: 0, tamam: [] };
  return kayit.ilerleme[id];
}

export const aboneMi = () => !!durum.plan && durum.plan !== "ucretsiz";
/** Yeni bir canlı pişirme veya sohbet başlatmak için gereken en az süre. */
export const CANLI_ESIK_SN = 15;
/** Parası ödenmiş süresi var mı (abonelik ya da ek dakika): ücretsiz denemenin günlük sınırları ona uygulanmaz. */
const odenmisSureVar = () => (durum.kalan_sn ?? 0) >= CANLI_ESIK_SN && (aboneMi() || (durum.paket_sn ?? 0) > 0);
export const satisMumkun = () => !!(durum.satis && magaza.magazaVar() && durum.rc?.[PLATFORM as "ios" | "android"]);
/** Ek dakika paketi satılabilir mi: satış açık ve sunucu ürün listesini gönderiyor. */
export const ekSatisMumkun = () => satisMumkun() && Object.keys(durum.paketler ?? {}).length > 0;
/** Ek dakika bakiyesi (dk); yoksa 0. */
export const ekDkKalan = () => Math.floor((durum.paket_sn ?? 0) / 60);
/** Plandan ya da ücretsiz süreden kalan (dk), ek dakika hariç; durum henüz gelmediyse null. */
export function tabanDkKalan(): number | null {
  const sn = durum.taban_kalan_sn ?? durum.kalan_sn;
  return sn == null ? null : Math.max(0, Math.floor(sn / 60));
}
/** Satın alma ekranının işi var mı: plan ya da aboneye ek dakika. */
export const sureAlinabilir = () => (aboneMi() ? ekSatisMumkun() : satisMumkun());
/** Ders ve sohbet bitince aynı kural geçerli. Günlük sınırda ücretsiz bakiye tek başına engeli kaldırmaz. */
export function sureSonucu(son: { kod: string; odemeli?: boolean } | null) {
  const sureGeldi = son?.kod === "kota" ? (durum.kalan_sn ?? 0) >= CANLI_ESIK_SN : !!son?.odemeli && odenmisSureVar();
  const kota = son?.kod === "kota" && !sureGeldi;
  const teklif = !sureGeldi && (kota || !!son?.odemeli) && sureAlinabilir();
  return { sureGeldi, kota, teklif };
}
/** Bugünlük yalnız ücretsiz süre kapalı ve satış açık: uyarının yanında planlara yol verilir. */
export const planlaAcik = () => !!durum.satin_alinca && satisMumkun();
export const planAdi = (p?: string) => (p === "bassef" ? t("Baş Şef") : p === "sef" ? t("Şef") : t("Ücretsiz"));

/** Canlı şef kapalıysa kullanıcıya gösterilecek cümle; açıksa (ya da durum henüz gelmediyse) null. */
export function servisMesaji(): string | null {
  if (!ui.yuklendi) return null;
  if (durum.servis) return durum.ag_dolu ? t("Bu ağdan bugünkü ücretsiz süre doldu. Yarın tekrar dene.") : null;
  // Ücretsiz süresi zaten kalmayanı günlük sınır etkilemez: ödeyene açıksa ona uyarı yok.
  if (durum.servis_neden === "yogun") return planlaAcik() && (durum.kalan_sn ?? 0) < CANLI_ESIK_SN ? null : t("Canlı şef bugün çok yoğun. Yarın yine buradayız.");
  if (durum.servis_neden === "kurulum") return t("Canlı şef henüz açılmadı. Tarifleri şimdiden inceleyebilirsin.");
  return t("Canlı şef şu an kapalı. Biraz sonra tekrar dene.");
}

/** Bu tarif için seçilen porsiyon; seçilmediyse tarifin kişi sayısı. */
/** Mutfak profili (diyet, kaçınılanlar, seviye): yalnız telefonda durur. */
export const profil = (): Profil => profilTemizle(kayit.profil);
export function profilYaz(p: Profil) {
  kayit.profil = profilTemizle(p);
  kaydet();
}
/** Tarif mutfak profiline uyuyor mu (profil boşsa hep evet). */
export const profileUyar = (p: Tarif): boolean => uyuyorMu(p, profil());

/** Favoriler: kimlik listesi (en son eklenen başta). Katalogdan kalkan tarif listede kalır ama görünmez. */
export const favoriler = (): readonly string[] => kayit.favoriler ?? [];
export const favoriMi = (id: string) => favoriler().includes(id);
/** Favori tarifler, en son eklenen başta (katalogda olanlar). */
export function favoriTarifler(): Tarif[] {
  const sira = new Map(icerik.tarifler.map((p) => [p.id, p]));
  return favoriler().flatMap((id) => sira.get(id) ?? []);
}
export function favoriDegistir(p: Tarif) {
  const ekli = favoriMi(p.id);
  kayit.favoriler = ekli ? favoriler().filter((id) => id !== p.id) : [p.id, ...favoriler()].slice(0, 200);
  kaydet();
  titres("hafif");
  bildir(ekli ? t("Favorilerden çıkarıldı.") : t("Favorilerine eklendi. Mutfak'ta Favorilerim rafında."), 2600);
}
/** Keşfet'i yalnız favorilerle açar. */
export function favorilereGit() {
  Object.assign(kesfet, bosSecim(), { favori: true });
  kaydirmalar.delete("kesfet");
  git("kesfet", null);
}

export const kisiOku = (p: Tarif): number => kayit.kisi?.[p.id] ?? p.kisi ?? 2;
export function kisiYaz(p: Tarif, n: number) {
  kayit.kisi ??= {};
  kayit.kisi[p.id] = Math.max(KISI_EN_AZ, Math.min(KISI_EN_COK, Math.round(n)));
  kaydet();
}

let bildirimZ = 0;
export function bildir(metin: string, ms = 3500) {
  ui.bildirim = metin;
  clearTimeout(bildirimZ);
  bildirimZ = window.setTimeout(() => (ui.bildirim = ""), ms);
}

// ---------- görünüm ----------
const sistemKoyu = new MediaQuery("(prefers-color-scheme: dark)", false);

/** Gece modu açık mı: Hesap'taki seçim; "sistem"de (varsayılan) telefonun karanlık modu izlenir. */
export function geceMi(): boolean {
  const g = kayit.ayar.gorunum ?? "sistem";
  return g === "koyu" || (g === "sistem" && sistemKoyu.current);
}

export function gorunumSec(g: "sistem" | "acik" | "koyu") {
  kayit.ayar.gorunum = g;
  kaydet();
}

// ---------- gezinti ----------
/** Tarif sofra ya da Şef okulu ekranından açıldıysa geri tuşu oraya döner. */
let tarifDonusu: Ekran | null = null;
const DONULEN = new Set<Ekran>(["sofra", "okul"]);
/** Abonelik ekranından geri tuşu, açıldığı ekrana döner. */
let abonelikDonusu: Ekran = "mutfak";
const ABONELIK_ACAN = new Set<Ekran>(["mutfak", "hesap", "desen", "son", "sor", "tarif", "hazirlik"]);

/** donus verilirse tariften geri tuşu o ekrana döner (ör. ders sonundan açılan sıradaki ders → Şef okulu). */
export function git(ekran: Ekran, tarif: Tarif | null = ui.tarif, donus?: Ekran | null) {
  if (ekran === "tarif" && donus !== undefined) tarifDonusu = donus;
  else if (ekran === "tarif" && (DONULEN.has(ui.ekran) || sekmeMi(ui.ekran))) tarifDonusu = DONULEN.has(ui.ekran) ? ui.ekran : null;
  if (ekran === "abonelik" && ui.ekran !== "abonelik") abonelikDonusu = ABONELIK_ACAN.has(ui.ekran) ? ui.ekran : "mutfak";
  ui.panel = null;
  ui.tarif = tarif;
  ui.ekran = ekran;
  if (sekmeMi(ekran)) ui.sekme = ekran;
  if (ekran === "tarif") adimBildir("secim");
  window.scrollTo(0, 0);
}

/** Keşfet'i bir kategoriyle (ya da boş) açar; liste en baştan başlar. */
export function kesfeteGit(raf: string | null = null) {
  Object.assign(kesfet, bosSecim(), { raf });
  kaydirmalar.delete("kesfet");
  git("kesfet", null);
}

// Ekranların kaydırma yeri: tariften dönünce liste kaldığı yerden açılır.
const kaydirmalar = new Map<string, number>();
/** Kaydırılan ekran kabına: {@attach kaydirmaYeri("kesfet")}. Yerini saklar, ekran yeniden açılınca geri getirir. */
export function kaydirmaYeri(ad: string) {
  return (el: HTMLElement) => {
    const y = kaydirmalar.get(ad);
    if (y) requestAnimationFrame(() => (el.scrollTop = y));
    const kaydet = () => kaydirmalar.set(ad, el.scrollTop);
    el.addEventListener("scroll", kaydet, { passive: true });
    return () => el.removeEventListener("scroll", kaydet);
  };
}
/** Hedefin kayıtlı konumunu unut. Açıksa listeyi de başa kaydır. */
export function basaKaydir(ad: string) {
  kaydirmalar.delete(ad);
  if (ui.ekran !== ad) return;
  document.querySelector<HTMLElement>(".ekran")?.scrollTo({ top: 0, behavior: "smooth" });
}

export function panelAc(p: Panel) {
  ui.panel = p;
}

// ---------- pişirme öncesi hazırlık ----------
/** Tarif başına tezgâha konduğu işaretlenen malzeme (m) ve ekipman (e) sıraları. Yalnız bellekte durur. */
export const hazirlik: Record<string, { m: number[]; e: number[] }> = $state({});
/** Bir malzemenin ya da ekipmanın işaretini değiştirir. */
export function hazirlikIsaretle(id: string, tur: "m" | "e", i: number) {
  const h = (hazirlik[id] ??= { m: [], e: [] });
  h[tur] = h[tur].includes(i) ? h[tur].filter((x) => x !== i) : [...h[tur], i];
}
/** Hepsini işaretler; hepsi zaten işaretliyse hepsini kaldırır. */
export function hazirlikHepsi(id: string, malzeme: number, ekipman: number) {
  const h = (hazirlik[id] ??= { m: [], e: [] });
  const dolu = h.m.length >= malzeme && h.e.length >= ekipman;
  h.m = dolu ? [] : Array.from({ length: malzeme }, (_, i) => i);
  h.e = dolu ? [] : Array.from({ length: ekipman }, (_, i) => i);
}
/** Yeni başlayan pişirmede önce hazırlık ekranı açılır; yarım kalan pişirme ve serbest pişirme doğrudan başlar. */
export function hazirlikGerekli(p: Tarif): boolean {
  if (adimsizMi(p) || (!p.malzemeler.length && !p.ekipman?.length)) return false;
  const il = ilerlemeOku(p.id);
  const bitti = p.adimlar.length > 0 && p.adimlar.every((_, i) => il.tamam.includes(i));
  return bitti || (il.adim === 0 && il.tamam.length === 0);
}

/** Şef karakterini seçer; sonraki pişirmede şef bu yüz, ad ve sesle gelir. */
export function sefSec(id: string) {
  kayit.ayar.sef = id;
  kaydet();
}

/** Android geri tuşu ve ekranlardaki geri düğmesi. */
export function geri() {
  // Açık tam ekran fotoğraf önce kapanır; geri tuşu canlı pişirmeyi bitirmesin.
  const pencere = typeof document === "undefined" ? null : document.querySelector<HTMLDialogElement>("dialog[data-foto-pencere][open]");
  if (pencere) return pencere.close();
  if (ui.panel) return void (ui.panel = ui.panel === "bildir" && ders.etkin ? "adimlar" : null);
  if (ui.ekran === "ders" && ders.etkin) return ders.etkin.bitir(null, "kullanici");
  if (ui.ekran === "abonelik") return git(abonelikDonusu);
  if (ui.ekran === "tarif") return git(tarifDonusu ?? ui.sekme, null);
  if (ui.ekran === "sofra" || ui.ekran === "okul") return git(ui.sekme, null);
  if (ui.ekran === "hazirlik") return git("tarif");
  if (ui.ekran === "defter") return git(ui.sekme, null);
  if (ui.ekran !== "mutfak") return git("mutfak");
  kucult();
}

// ---------- paylaşım ----------
/** Tarif kartını açar. Fotoğraf olarak dersin son karesi; kullanıcı başka fotoğraf seçebilir. */
export function paylasimAc(p: Tarif, kare?: string | null) {
  paylasim.tarif = p;
  paylasim.kare = kare ?? kareAl(p.id);
  panelAc("paylas");
}

/** Kartla birlikte giden yazı (WhatsApp ve mesajlarda görünür; tanıtım bağlantısı "paylas" koduyla sayılır). */
export function paylasimMetni(p: Tarif, bitti: boolean): string {
  const adres = `https://${SUNUCU}/i/paylas`;
  return bitti
    ? t("Pişirdim: {0}. Canlı yapay zekâ şefim Sofrato ile: {1}", p.baslik, adres)
    : t("{0} pişiriyorum. Canlı yapay zekâ şefim Sofrato ile: {1}", p.baslik, adres);
}

export async function kartPaylas(gorsel: Blob, p: Tarif, bitti: boolean) {
  const sonuc = await gorselPaylas(gorsel, `sofrato-${p.id}.jpg`, paylasimMetni(p, bitti));
  if (sonuc === "paylasildi") {
    titres("basari");
    ui.panel = null;
  } else if (sonuc === "indirildi") bildir(t("Kart indirildi."));
  else if (sonuc === "olmadi") bildir(t("Paylaşılamadı. Bir daha dener misin?"), 4500);
  return sonuc;
}

// ---------- arkadaş daveti ----------
export const davetDk = () => Math.round((davet.sn ?? 0) / 60);
/** Davet edenin ödül hakkı sürüyor mu (davetliye ödül her durumda verilir). */
export const davetHakkiVar = () => davet.acik && (davet.kazanilan ?? 0) < (davet.max ?? 0);

/** Bu cihazın aldığı davet ödüllerinin sayısı (davet ettikleri + kendi girdiği kod). */
const odulSayisi = (d: Davet) => (d.kazanilan ?? 0) + (d.girdigi === "verildi" ? 1 : 0);

export async function davetYenile() {
  const d = await davetGetir(kayit.cihaz);
  if (!d) return;
  Object.assign(davet, d);
  if (!d.acik) return;
  // Yeni ödül (davet ettiğin biri derse başladı ya da senin kodun işledi) bir kez duyurulur.
  const n = odulSayisi(d);
  if (n > (kayit.davet_odul ?? 0)) {
    kayit.davet_odul = n;
    kaydet();
    bildir(t("Davet ödülün geldi: +{0} dk canlı şef.", davetDk()), 5000);
    void durumYenile();
  }
}

export function davetMetni(): string {
  const dk = davetDk();
  return t("Sofrato'da canlı yapay zekâ şef var: telefonu tezgâha koyuyorsun, tencerene bakıp sesle adım adım anlatıyor. Uygulamada Hesap > Davet kodum var kısmına {0} yaz; ilk {1} dakikandan sonra ikimize de {2}'ar dakika eklenir. https://{3}/i/davet", davet.kod, Math.max(1, Math.round((davet.esik_sn ?? 120) / 60)), dk, SUNUCU);
}

export async function davetPaylas() {
  if (!davet.kod) return;
  const s = await metinPaylas(davetMetni());
  if (s === "kopyalandi") bildir(t("Davet yazısı kopyalandı. İstediğin yere yapıştırabilirsin."));
  else if (s === "olmadi") bildir(t("Paylaşılamadı. Kodunu elle yazabilirsin: {0}", davet.kod), 5000);
}

/** Davet kodunu kullanır; sonuç yazısı panelde gösterilir. */
export async function davetKullan(kod: string): Promise<{ ok: boolean; mesaj: string }> {
  const r = await davetGonder(kayit.cihaz, kod);
  if (!r) return { ok: false, mesaj: t("Bağlanılamadı. İnternetini kontrol edip tekrar dener misin?") };
  const { ok, neden, verildi, ...d } = r;
  if (d.acik !== undefined) Object.assign(davet, d);
  if (!ok) return { ok: false, mesaj: neden ? t(neden) : t("Kod kullanılamadı.") };
  titres("basari");
  if (verildi) {
    kayit.davet_odul = odulSayisi(davet);
    kaydet();
    void durumYenile();
    return { ok: true, mesaj: t("Kod kabul edildi. İkinize de {0} dakika eklendi.", davetDk()) };
  }
  const esikDk = Math.max(1, Math.round((davet.esik_sn ?? 120) / 60));
  return { ok: true, mesaj: t("Kod kabul edildi. {0} dakika şefle pişirince ikinize de {1} dakika eklenecek.", esikDk, davetDk()) };
}

// ---------- açılış ----------
/** Uygulamayla gelen çevrilmiş kataloglar (yalnız seçili dil yüklenir; Türkçe `yedek`). */
const DIL_KATALOG = import.meta.glob<{ default: Katalog }>("../../../web/diller/*/tarifler.json");
const DIL_MALZEME = import.meta.glob<{ default: DilSozlugu }>("../../../web/diller/*/malzemeler.json");

/** Türkçe dışında Dolap'ın malzeme sözlüğü (adlar dilde görünür, yazılanlar Türkçe sözlüğe eşlenir). */
async function malzemeSozluguYukle() {
  if (turkceMi()) return;
  const yukle = DIL_MALZEME[`../../../web/diller/${dil()}/malzemeler.json`];
  if (!yukle) return;
  try {
    malzemeSozluguKur((await yukle()).default ?? null);
  } catch {
    /* sözlük yoksa adlar Türkçe kalır */
  }
}

/** ABD ölçüsünde tarif yazılarındaki °C'ler °F olur (miktarlar ekranda miktarYaz ile çevrilir). */
export function olcuyeUyar(p: Tarif): Tarif {
  if (olcuSistemi() !== "abd") return p;
  const cevir = (x: unknown): unknown =>
    typeof x === "string" ? sicaklikCevir(x) : Array.isArray(x) ? x.map(cevir) : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).map(([a, v]) => [a, a === "id" ? v : cevir(v)])) : x;
  return cevir(p) as Tarif;
}
const katalogHazirla = (k: Katalog): Katalog => ({ ...k, tarifler: k.tarifler.map(olcuyeUyar) });

async function yerelKatalog(): Promise<Katalog> {
  const d = dil();
  const onbellek = katalogOnbellek(d);
  if (onbellek) return onbellek;
  if (!turkceMi()) {
    const yukle = DIL_KATALOG[`../../../web/diller/${d}/tarifler.json`];
    if (yukle) {
      try {
        const k = (await yukle()).default;
        if (k?.tarifler?.length) return k;
      } catch {
        /* paket bozuksa Türkçe */
      }
    }
  }
  return yedek as unknown as Katalog;
}

export async function baslat() {
  const [yk] = await Promise.all([yerelKatalog(), malzemeSozluguYukle()]);
  const yerel = katalogHazirla(yk);
  icerik.tarifler = yerel.tarifler;
  icerik.raflar = yerel.raflar;
  geriTusu(geri);
  bildirimDokunusu((ek) => {
    if (ders.etkin) return; // canlı pişirme sürerken (haftalık menünün bildirimi gelse de) şefin ekranından çıkılmaz
    const p = ek.tarif ? tarifBul(ek.tarif) : null;
    if (p) git("tarif", p);
    else if (ek.ekran === "dolap" || ek.ekran === "plan") git(ek.ekran, null);
  });
  // Android'de kamera izni verilmeyince "Fotoğraf çek" sessizce kapanır; MainActivity haber verir. Canlı ekranın kendi iletisi var.
  window.addEventListener("kameraIzniYok", () => {
    if (!ders.etkin) bildir(t("Kamera izni gerekli."));
  });
  let gizliydi = document.hidden;
  document.addEventListener("visibilitychange", () => {
    // iOS çıkışı bazen ancak dönüşte, sayfa yeniden görünürken haber verir: yine de çıkılmıştır.
    if (document.hidden || !gizliydi) ders.etkin?.gorunurluk(true);
    gizliydi = document.hidden;
    if (!gizliydi) ders.etkin?.gorunurluk(false);
    // Gün, ağ veya ödeme durumu değişmiş olabilir. Tek sorguyla sınırlar ve kalan süre yenilenir.
    if (!gizliydi && ui.yuklendi && !ders.etkin) void sureTazele();
    // Gece açık kalıp ertesi gün dönülen uygulama da o günün açılışı sayılır (günde en çok bir kez).
    if (!document.hidden) void acilisBildir();
  });
  void acilisBildir();
  const [k] = await Promise.all([katalogGetir(dil()), durumYenile(), davetYenile()]);
  if (k) {
    if (!k.raflar.length) k.raflar = icerik.raflar;
    katalogOnbellekYaz(k, dil());
    const h = katalogHazirla(k);
    icerik.tarifler = h.tarifler;
    icerik.raflar = h.raflar;
  }
  ui.yuklendi = true;
  void alimBak();
}

// Ödeme veya ağ değişiminden önce başlayan sorgu geç dönerse yeni bakiyeyi ve sınırları ezmesin.
let durumIstegi = 0;
let sonDurum = 0;
export async function durumYenile(yokla = false) {
  const istek = ++durumIstegi;
  const d = await durumGetir(kayit.cihaz, yokla);
  if (!d || istek < sonDurum) return;
  sonDurum = istek;
  Object.assign(durum, d);
  adimAyari(!!d.adim_say);
  if (aboneMi() || durum.paket_adet) alimIzi();
}

/** true: bundan sonra mağazadaki alımlar açılışta ve uygulamaya dönünce de denetlenir (magazaTazele). */
export function alimIzi(oldu = true) {
  if (kayit.alim_oldu === oldu) return;
  kayit.alim_oldu = oldu;
  kaydet();
}

/** Onay vermemiş ya da hiç satın almamış kişinin cihaz kimliği RevenueCat'e gönderilmez; satın alma ekranı açılınca Teklif kendisi bağlanır.
 *  İzi yazmayan eski sürümden güncelleyen kişide bir kez bakılır: ödediği hâlde sunucuya düşmemiş alım olabilir. */
const alimBak = () => (ilkAcilisBitti() && kayit.alim_oldu !== false ? magazaTazele() : undefined);
/** Kalan süreyi ve mağazadaki alımları yeniden okur. */
export const sureTazele = () => durumYenile().then(alimBak);

let tazeleniyor: Promise<void> | null = null;
/**
 * Mağazada görünüp sunucuya düşmemiş alım varsa sunucuya yeniden okutur: yenilenme bildirimi gecikmiş abonelik, alındığı sırada
 * sunucunun yanıt vermediği ya da ödemesi sonradan onaylanan ek dakika.
 */
export const magazaTazele = (): Promise<void> => (tazeleniyor ??= eksikAlimIste().finally(() => (tazeleniyor = null)));
async function eksikAlimIste() {
  if (!satisMumkun()) return;
  if (!(await magaza.hazirla(durum.rc?.[PLATFORM as "ios" | "android"], kayit.cihaz))) return;
  const m = await magaza.magazadaki(durum.paketler);
  if (!m) return;
  if (m.almis || kayit.alim_oldu === undefined) alimIzi(m.almis);
  const eksik = () => (m.abone && !aboneMi()) || m.ek > (durum.paket_adet ?? m.ek);
  const onceki = durum.paket_sn ?? 0;
  for (let i = 0; i < 2 && eksik(); i++) {
    if (i) await bekle(3500); // sunucu aynı cihaz için RevenueCat'e 3 saniyede bir sorar
    await durumYenile(true);
  }
  const gelen = (durum.paket_sn ?? 0) - onceki;
  if (gelen > 0) bildir(t("{0} dakika eklendi.", Math.round(gelen / 60)));
}

/** Onay metni değişince artar; eski onaylı cihazlar ilk açılış onayını yeniden görür.
 * 2: yalnız 18 yaş ve üstü (Gemini API ek koşulları, 23 Mart 2026). */
export const ONAY_SURUM = 2;

/** Güncel yaş onayı kayıtlı mı (ilk açılışın kalan adımları geçilmemiş olabilir). */
export const rizaVar = () => (kayit.onay?.surum ?? 0) >= ONAY_SURUM;
/** İlk açılış bitti mi: yaş onaylandı, şef ve profil adımları geçildi. */
export const ilkAcilisBitti = () => rizaVar() && !kayit.onay?.tanisma;

/** Yaş onayı ve isteğe bağlı aktarım tercihi hemen kaydedilir, uygulamayı burada kapatan şef seçiminden sürdürür. */
export function rizaVer(aktarim: boolean) {
  kayit.onay = { t: Date.now(), surum: ONAY_SURUM, tanisma: true, ...(aktarim ? {} : { aktarim: false }) };
  kaydet();
  if (aktarim) adimBildir("riza");
}
/** Rıza adımına geri dönüldü: yeniden kabul edilene dek kayıtlı sayılmaz. */
export function rizaGeriAl() {
  delete kayit.onay;
  kaydet();
}

/** İlk açılışın son adımı geçildi. */
export function onayVer(aktarimda = true) {
  if (rizaVar() && kayit.onay?.tanisma) delete kayit.onay.tanisma;
  else kayit.onay = { t: Date.now(), surum: ONAY_SURUM, ...(aktarimda ? {} : { aktarim: false }) };
  kaydet();
  if (ui.yuklendi) void alimBak();
  window.scrollTo(0, 0);
}

/** canli: şefle pişirirken görüntü ve ses; yazi: şefe yazılanlar, dolap, mutfak profili, pişirme defteri ve şefin notları. */
export type AktarimTuru = "canli" | "yazi";
export const aktarim = $state({ turler: ["canli"] as AktarimTuru[] });
let aktarimSonrasi: (() => void) | null = null;
export const aktarimOnayli = (tur: AktarimTuru): boolean =>
  !!kayit.onay && rizaVar() && (tur === "canli" ? kayit.onay.aktarim !== false : !!kayit.onay.yazi);

/** Yapay zekâya veri gönderen her işten önce: onay varsa iş hemen yapılır, yoksa panel eksik olanları sorar ve
 * kabulde sürdürür. */
export function aktarimIste(tur: AktarimTuru | AktarimTuru[], is: () => void) {
  const eksik = [tur].flat().filter((x) => !aktarimOnayli(x));
  if (!eksik.length) return is();
  aktarim.turler = eksik;
  aktarimSonrasi = is;
  panelAc("aktarim");
}
export function aktarimKabul() {
  if (!kayit.onay) return;
  if (aktarim.turler.includes("canli")) delete kayit.onay.aktarim;
  if (aktarim.turler.includes("yazi")) kayit.onay.yazi = Date.now();
  kaydet();
  ui.panel = null;
  const is = aktarimSonrasi;
  aktarimSonrasi = null;
  is?.();
}

/** Şefe giden hafıza: yazı onayı yoksa boş (derste alınan ilk not, bağlantı yenilenince onaysız gitmesin). */
export const gidenHafiza = (): string => (hafizaAcik() && aktarimOnayli("yazi") ? hafizaMetni(kayit.hafiza, defter()) : "");

/** Pişirirken gidenler: görüntü ve ses; mutfak profili, defter ya da şefin notları doluysa onlar da şefe gider. */
export const pisirmeOnaylari = (): AktarimTuru[] =>
  profilGonder(profil()) || (hafizaAcik() && hafizaMetni(kayit.hafiza, defter())) ? ["canli", "yazi"] : ["canli"];

/** Verilmiş yapay zekâ onayı var mı (canlı şef, yazı ya da tarif okuma). */
export const onayVar = () => aktarimOnayli("canli") || aktarimOnayli("yazi") || !!kayit.gor_onay;
/** Onayları geri alır; 18 yaş onayı ve uygulamanın geri kalanı durur. */
export function onayGeriAl() {
  if (kayit.onay) {
    kayit.onay.aktarim = false;
    delete kayit.onay.yazi;
  }
  delete kayit.gor_onay;
  delete kayit.gor_surum;
  kaydet();
  bildir(t("Onayın geri alındı."));
}

// ---------- ders ----------
export function tarifBul(id?: string | null): Tarif | null {
  if (id === SOFRA) return sofraTarifi();
  return icerik.tarifler.find((p) => p.id === id) ?? desenler().find((p) => p.id === id) ?? null;
}

// ---------- kendi desenin ----------
/** Desen okuma sunucuda açık mı (hak bitmiş olsa da giriş görünür; ekran planı anlatır). */
export const desenAcik = () => !!durum.desen?.acik;
/** Okuma onayının metni değişince artar; eski metni onaylayan bir kez daha görür.
 * 2: fotoğrafları Google'ın 55 güne kadar tutabileceği de yazıyor (22 Aralık 2026). */
export const OKUMA_ONAY_SURUM = 2;
export const desenOnayli = () => !!kayit.gor_onay && (kayit.gor_surum ?? 1) >= OKUMA_ONAY_SURUM;
export function desenOnayVer() {
  kayit.gor_onay = Date.now();
  kayit.gor_surum = OKUMA_ONAY_SURUM;
  kaydet();
}
/** Kendi desenlerin, en yenisi başta. */
export const desenler = (): Tarif[] => kayit.desenler ?? [];
/** "Tariflerim": bağlantıdan ya da fotoğraftan okutulanlar, en yenisi başta (şefin yazdıkları Dolap'ta durur). */
export const okunanTarifler = (): Tarif[] => desenler().filter((p) => !p.dolap);

export type DesenOkuma = { ok: true; tarif: Tarif; belirsiz: string[] } | { ok: false; kod: string; neden: string };

/** Seçilen fotoğrafları telefonda küçültür, okutur; başarılıysa tarifi "Tariflerim"e kaydeder. */
export async function desenOku(dosyalar: Blob[]): Promise<DesenOkuma> {
  let gorseller: string[];
  let kapak: string | null = null;
  try {
    gorseller = await Promise.all(dosyalar.slice(0, 3).map((f) => jpegHazirla(f, 1600, 0.85)));
    kapak = await jpegHazirla(dosyalar[0], 480, 0.8).catch(() => null);
  } catch {
    return { ok: false, kod: "gorsel", neden: t("Fotoğraflardan biri açılamadı. Başka bir fotoğraf seçer misin?") };
  }
  // Listede tarifi tanıtan kapak: ilk pişirmeden sonra yerini yemeğin son karesi alır.
  return okunanKaydet(await desenOkut(kayit.cihaz, gorseller), kapak);
}

/** Okunan tarifi "Tariflerim"e kaydeder; kapak varsa listede onunla görünür. */
function okunanKaydet(r: DesenSonucu, kapak: string | null): DesenOkuma {
  if (r.hak) durum.desen = r.hak;
  if (!r.ok || !r.tarif) return { ok: false, kod: r.kod ?? "sunucu", neden: r.neden ? t(r.neden) : t("Tarif okunamadı. Bir daha dener misin?") };
  // Sunucu okuduğu tarifi hep °C ile yazar.
  const p: Tarif = { ...olcuyeUyar(r.tarif), desen: true };
  kayit.desenler = [p, ...desenler().filter((x) => x.id !== p.id)];
  kaydet();
  if (kapak) kareYaz(p.id, kapak);
  titres("basari");
  return { ok: true, tarif: p, belirsiz: r.belirsiz ?? [] };
}

/**
 * Gördüğünü pişir: TikTok, YouTube, Instagram ya da tarif sitesi bağlantısından, yapıştırılan yazıdan
 * ya da yemeğin fotoğrafından tarif. Fotoğraflar telefonda küçültülür ve saklanmaz.
 */
export async function gorOku(g: { tur: "baglanti"; baglanti: string; metin: string } | { tur: "yemek"; dosyalar: Blob[]; metin?: string }): Promise<DesenOkuma> {
  if (g.tur === "baglanti") {
    const r = await gorOkut({ cihaz: kayit.cihaz, tur: "baglanti", baglanti: g.baglanti.trim(), metin: g.metin.trim() });
    // Kaynağın kapak karesi (TikTok, Instagram, YouTube) telefonda küçültülüp listede tarifin kapağı olur.
    const kapak = r.ok && r.kapak ? await fetch(r.kapak).then((x) => x.blob()).then((b) => jpegHazirla(b, 480, 0.8)).catch(() => null) : null;
    return okunanKaydet(r, kapak);
  }
  let gorseller: string[];
  let kapak: string | null = null;
  try {
    gorseller = await Promise.all(g.dosyalar.slice(0, 3).map((f) => jpegHazirla(f, 1600, 0.85)));
    kapak = await jpegHazirla(g.dosyalar[0], 480, 0.8).catch(() => null);
  } catch {
    return { ok: false, kod: "gorsel", neden: t("Fotoğraflardan biri açılamadı. Başka bir fotoğraf seçer misin?") };
  }
  return okunanKaydet(await gorOkut({ cihaz: kayit.cihaz, tur: "yemek", gorseller, metin: g.metin?.trim() || undefined }), kapak);
}

/** Deseni telefondan ve sunucudan siler; ilerlemesi de gider. */
export function desenKaldir(p: Tarif) {
  kayit.desenler = desenler().filter((x) => x.id !== p.id);
  delete kayit.ilerleme[p.id];
  if (kayit.son_tarif === p.id) {
    delete kayit.son_tarif;
    if (kayit.hatirlatma) void hatirlatmaIptal(); // silinen tarif için "yarım kaldı" bildirimi gelmesin
  }
  kaydet();
  kareSil(p.id);
  void desenSunucudaSil(kayit.cihaz, p.id);
  git("mutfak", null);
  bildir(t("Tarif silindi."));
}

/**
 * Dokunuşun içinde çağrılır (iOS sesi ancak böyle açar).
 * devam: duraklatılan ya da biten pişirmeye dönüş (serbest pişirme baştan başlamaz).
 * hemen: masa kontrolü beklenmeden şef bağlanır (uygulamadan çıkılıp dönülünce, bağlantı kopunca).
 */
export function dersBaslat(p: Tarif, secenek: { devam?: boolean; hemen?: boolean } = {}) {
  if (ders.etkin) return;
  const gereken = pisirmeOnaylari();
  if (!gereken.every(aktarimOnayli)) return aktarimIste(gereken, () => dersBaslat(p, secenek));
  ders.tarif = p;
  if (durum.kalan_sn != null && durum.kalan_sn < CANLI_ESIK_SN) {
    ders.sonuc = { kod: "kota", neden: null, sureDk: 0, ilerlenen: 0, tarifBitti: false, kare: null, sonNot: null };
    bitisBildir("kota");
    void sureTazele(); // telefondaki sayı eskiyse (ay yenilendi, dakika eklendi) ekran kendiliğinden düzelir
    return git("son", p);
  }
  if (adimsizMi(p) && !secenek.devam) kayit.ilerleme[p.id] = { adim: 0, tamam: [] }; // yeni serbest pişirme ve acil şef baştan
  const il = ilerlemeAl(p.id);
  // Acil şef "kaldığın yerden devam" kartına ve hatırlatmaya girmez.
  if (p.id !== ACIL) kayit.son_tarif = p.id;
  kaydet();
  // Ders sürerken hatırlatma gelmesin; ders bitince yenisi kurulur.
  if (kayit.hatirlatma) void hatirlatmaIptal();
  const d = new Ders(p, {
    cihaz: kayit.cihaz,
    ayar: kayit.ayar,
    ilerleme: il,
    kalanSn: durum.kalan_sn ?? durum.hak_sn ?? 600,
    kisi: p.kisi ? kisiOku(p) : 0,
    profil: profil(),
    kaydet,
    bitti: dersBitti,
    notEkle: (metin, adim) => {
      sonNotlar.push({ t: Date.now(), adim, metin });
      if (sonNotlar.length > 10) sonNotlar.shift();
    },
    hafizaAcik,
    hafiza: gidenHafiza,
    hatirla: (not) => hafizayaEkle(not, adimsizMi(p) ? undefined : p.id),
    hemen: !!secenek.hemen,
  });
  d.sesiAc();
  ders.sonuc = null;
  ders.defter = null;
  ders.etkin = d;
  git("ders", p);
}

/**
 * Acil şef: tarifsiz, kısa kurtarma oturumu. Dokunuşun içinde çağrılır; masa kontrolü beklenmeden şef bağlanır.
 * Tarif kartı serbest pişirmenin katalog kaydından kurulur (renk, kapak); sunucu oturumu "acil" kimliğiyle açar.
 */
export function acilBaslat(sorun: AcilSorun) {
  const temel = tarifBul(SERBEST);
  if (!temel || ders.etkin) return;
  const p: Tarif = { ...temel, id: ACIL, baslik: t("Acil şef"), alt: t("Şef 3 dakikada tencerene bakar, kurtarma yolunu söyler."), adimlar: [], malzemeler: [], acil: sorun };
  dersBaslat(p, { hemen: true });
}

function dersBitti(s: Sonuc) {
  const p = ders.tarif;
  const d = ders.etkin;
  if (s.kare && p) kareYaz(p.id, s.kare);
  // Sunucunun kesin sayısı birazdan gelir; o zamana dek masada eski süre görünmesin.
  if (s.kod === "kota") durum.kalan_sn = 0;
  else if (d && durum.kalan_sn != null) durum.kalan_sn = Math.min(durum.kalan_sn, Math.round(d.kalan));
  ders.etkin = null;
  bitisBildir(s.kod, d?.basladi);
  // Serbest pişirme duraklatılınca (uygulamadan çıkma) deftere yazılmaz: dönüşte aynı yemek sürer.
  ders.defter =
    p?.sofra && s.tarifBitti
      ? sofraDefteri(p, s.sureDk, s.kare)
      : p && (s.tarifBitti || (p.id === SERBEST && s.sureDk >= 3 && s.kod !== "arka_plan" && s.kod !== "mola"))
        ? defterEkle(p, s.sureDk, s.kare)
        : null;
  ders.sonuc = s;
  git("son", p);
  if (kayit.hatirlatma) void hatirlatmaGuncelle(p);
  window.setTimeout(() => {
    void durumYenile();
    // Davetli eşiği bu derste geçtiyse ödül sunucuda verilmiştir.
    if (davet.girdigi === "bekliyor") void davetYenile();
  }, 1500);
}

// ---------- şefin hafızası ----------
// Şefin notları ve tariflerin konuşma izi yalnız telefonda durur; şefle konuşurken bağlam olarak gider.
export const hafizaAcik = () => kayit.ayar.hafiza !== false;
export const hafizaNotlari = (): HafizaNotu[] => kayit.hafiza ?? [];
/** Yakın zamanda konuşulan (izi duran) tarif var mı? */
export const izVar = () => Object.values(kayit.ilerleme).some((il) => !!il.iz?.length);

export function hafizaAyarla(acik: boolean) {
  kayit.ayar.hafiza = acik;
  kaydet();
}

/** Telefonda "hareketi azalt" seçili mi (seçiliyse döngüler oynamaz). */
const hareketAzalt = (() => {
  try {
    return matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
})();

/** Hareketli görseller (tarif kapaklarının ve şefin kısa döngüleri) oynasın mı. */
export const hareketAcik = (): boolean => kayit.ayar.hareket !== false && !hareketAzalt;

/** Hesap'taki anahtar: telefon "hareketi azalt" diyorsa açık görünse de döngü oynamaz. */
export const hareketAyari = (): boolean => kayit.ayar.hareket !== false;

export function hareketAyarla(acik: boolean) {
  kayit.ayar.hareket = acik;
  kaydet();
}

/** Şefin notunu ekler; boşsa, aynısı varsa ya da hafıza kapalıysa false. */
export function hafizayaEkle(not: string, tarif?: string): boolean {
  if (!hafizaAcik()) return false;
  const yeni = notuEkle(kayit.hafiza, not, rastgeleId(), tarif);
  if (!yeni) return false;
  kayit.hafiza = yeni;
  kaydet();
  return true;
}

export function hafizaNotuSil(id: string) {
  kayit.hafiza = hafizaNotlari().filter((x) => x.id !== id);
  if (!kayit.hafiza.length) delete kayit.hafiza;
  kaydet();
}

/** Şefin notları ve bütün tariflerin konuşma izi silinir; pişirme defteri ve ilerleme kalır. */
export function hafizayiSil() {
  delete kayit.hafiza;
  for (const il of Object.values(kayit.ilerleme)) {
    delete il.iz;
    delete il.izT;
  }
  kaydet();
  bildir(t("Şefin hafızası silindi."));
}

// ---------- pişirme defteri ----------
export const defter = (): DefterKaydi[] => kayit.defter ?? [];

/** Biten pişirmeyi deftere yazar (şefle ya da şefsiz). Fotoğraf varsa telefonda ayrı saklanır. Yeni rozetleri döner. */
/** Biten sofra: her yemek deftere ayrı düşer (süre paylaştırılır, fotoğraf ilk yemekte). Rozetler hepsi için bir kez. */
function sofraDefteri(p: Tarif, dk: number, kare: string | null): { id: string; yeni: string[] } | null {
  const yemekler = (p.sofra?.tarifler ?? []).map((id) => icerik.tarifler.find((q) => q.id === id)).filter((q): q is Tarif => !!q);
  if (!yemekler.length) return null;
  const once = defterOzeti(defter());
  const ilk = defterEkle(yemekler[0], dk / yemekler.length, kare);
  for (const q of yemekler.slice(1)) defterEkle(q, dk / yemekler.length);
  return { id: ilk.id, yeni: yeniRozetler(once, defterOzeti(defter())).map((r) => r.id) };
}

export function defterEkle(p: Tarif, dk: number, kare: string | null = null): { id: string; yeni: string[] } {
  const once = defterOzeti(defter());
  const kaynak = plandaMi(planTemizle(kayit.plan), p.id) ? "plan" : p.dolap ? "dolap" : desenMi(p) ? "desen" : undefined;
  const k: DefterKaydi = {
    id: rastgeleId(),
    tarif: p.id,
    baslik: p.baslik,
    raflar: [p.raf, ...(p.raflar ?? [])].filter((r): r is string => !!r),
    zaman: Date.now(),
    dk: Math.max(0, Math.round(dk)),
    ...(kaynak ? { kaynak } : {}),
    ...(kare ? { foto: true } : {}),
  };
  kayit.defter = [k, ...defter()].slice(0, EN_COK_KAYIT);
  kaydet();
  if (kare)
    void fotoYaz(k.id, kare).then((ok) => {
      if (ok) return;
      const x = kayit.defter?.find((y) => y.id === k.id);
      if (x) delete x.foto;
      kaydet();
    });
  return { id: k.id, yeni: yeniRozetler(once, defterOzeti(kayit.defter)).map((r) => r.id) };
}

// ---------- hatırlatma ----------
/** Telefonda bildirim kurulabiliyor mu (mağaza uygulaması). Tarayıcıda yok. */
export const hatirlatmaMumkun = () => bildirimVar();

/** Ders sonunda bir kez sorulur: telefon destekliyorsa, henüz sorulmadıysa ve tarif yarımsa. */
export const hatirlatmaSor = (p: Tarif | null) => hatirlatmaMumkun() && kayit.hatirlatma === undefined && !!hatirlatilacak(p);

/** Hatırlatılacak tarif: başlanmış, bitmemiş, serbest ders değil. */
function hatirlatilacak(p: Tarif | null): Tarif | null {
  if (!p || adimsizMi(p)) return null;
  const il = ilerlemeOku(p.id);
  return il.tamam.length < p.adimlar.length ? p : null;
}

/** Yarım kalan tarif için ertesi güne bildirim kurar; tarif bittiyse bekleyeni kaldırır. Kurulan saati döndürür. */
export async function hatirlatmaGuncelle(p: Tarif | null): Promise<Date | null> {
  const h = hatirlatilacak(p);
  if (!h) {
    await hatirlatmaIptal();
    return null;
  }
  const kalan = h.adimlar.length - ilerlemeOku(h.id).tamam.length;
  const zaman = hatirlatmaZamani(new Date());
  const ok = await hatirlatmaKur(zaman, "Sofrato", t("{0} yarım kaldı: {1} adım daha. Kaldığın yerden devam etmek için dokun.", h.baslik, kalan));
  return ok ? zaman : null;
}

/** Kullanıcı ders sonunda "Gerek yok" dedi: bir daha sorulmaz, Hesap'tan açılabilir. */
export function hatirlatmaIstemedi() {
  kayit.hatirlatma = false;
  kaydet();
}

/** Kullanıcı hatırlatmayı açtı: izin ister, verilirse son yarım tarif için kurar. */
export async function hatirlatmaAc(p: Tarif | null): Promise<{ izin: boolean; zaman: Date | null }> {
  const izin = await bildirimIzni();
  kayit.hatirlatma = izin;
  kaydet();
  if (!izin) return { izin, zaman: null };
  return { izin, zaman: await hatirlatmaGuncelle(p ?? tarifBul(kayit.son_tarif)) };
}

export async function hatirlatmaKapat() {
  kayit.hatirlatma = false;
  kaydet();
  await hatirlatmaIptal();
}

/** Tarifin kalan süresi (dakika): adımların eşit sürdüğü varsayımıyla. */
export function kalanDk(p: Tarif): number {
  const il = ilerlemeOku(p.id);
  const n = p.adimlar.length || 1;
  return Math.max(5, Math.round(((p.sure_dk || 0) * (n - il.tamam.length)) / n / 5) * 5);
}

export function ilerlemeSifirla(p: Tarif) {
  kayit.ilerleme[p.id] = { adim: 0, tamam: [] };
  kaydet();
}

// ---------- abonelik ----------
/** Alımdan sonra sunucuya en çok bu kadar süre sorulur (sunucu yanıt vermiyorsa ekran daha uzun kilitli kalmaz). */
const ALIM_BEKLE_MS = 35_000;

export async function planBekle(durumYaz: (m: string) => void): Promise<boolean> {
  // Mağaza onayından sonra sunucu planı RevenueCat'ten okur; kayıt birkaç saniyede düşer.
  const son = performance.now() + ALIM_BEKLE_MS;
  for (let i = 0; i < 12 && performance.now() < son; i++) {
    await durumYenile(true);
    if (aboneMi()) {
      // Pişirme sonunda alındıysa o ekranın başlığı değişir ve "Pişirmeye dön" gelir; bildirim düğmeyi örtmesin.
      if (ui.ekran !== "son") bildir(t("{0} aboneliğin etkin. Mutfakta keyifli saatler!", planAdi(durum.plan)));
      if (ui.ekran === "abonelik") geri();
      return true;
    }
    await bekle(2500);
  }
  durumYaz(t("Ödemen alındı, abonelik birkaç dakika içinde görünür. Görünmezse Satın alımları geri yükle'ye dokun."));
  return false;
}

/** Ek dakika alındıktan sonra sunucu satın almayı RevenueCat'ten okur; bakiye artınca döner. */
export async function ekBekle(onceki: number, durumYaz: (m: string) => void): Promise<boolean> {
  const son = performance.now() + ALIM_BEKLE_MS;
  for (let i = 0; i < 12 && performance.now() < son; i++) {
    await durumYenile(true);
    const yeni = durum.paket_sn ?? 0;
    if (yeni > onceki) {
      if (ui.ekran !== "son") bildir(t("{0} dakika eklendi.", Math.round((yeni - onceki) / 60)));
      return true;
    }
    await bekle(2500);
  }
  durumYaz(t("Ödemen alındı, dakikaların birkaç dakika içinde görünür."));
  return false;
}

export async function abonelikYonet() {
  disAc(await magaza.yonetimAdresi());
}

// ---------- veriler ----------
export async function verileriSil() {
  const desenVardi = desenler().length > 0;
  const sunucuTamam = await sunucudaSil(kayit.cihaz);
  const yeni = yereliSil(kayit.cihaz);
  // Cihaz kimliği, satın alma izi, boş ilerleme ve ilk ayarlar dışında her şey gider (dolap, profil, defter, menü dahil).
  for (const a of Object.keys(kayit) as (keyof Kayit)[]) if (!(a in yeni)) delete kayit[a];
  void hatirlatmaIptal();
  void planBildirimleriIptal();
  void fotolariSil();
  Object.assign(kayit, yeni);
  ders.sonuc = null;
  git("mutfak", null);
  // Sunucuya ulaşılamadıysa "silindi" denmez; cihaz kimliği durur, yeniden denenebilir.
  if (!sunucuTamam) return bildir(t("Telefondaki verilerin silindi. Sunucuya ulaşılamadı; internet gelince tekrar dene."));
  bildir(desenVardi ? t("Pişirme geçmişin, ilerlemen, şefin hafızası, okuttuğun tarifler ve fotoğrafların silindi.") : t("Pişirme geçmişin, ilerlemen, şefin hafızası ve fotoğrafların silindi."));
}

// Yerel denemede (vite dev) ekran betikleri motoru buradan sürer; mağaza paketinde yoktur.
if (import.meta.env.DEV) (window as unknown as { __sofrato: unknown }).__sofrato = { ders, ui, kayit, durum, kesfet, git, tarifBul, geri, hazirlik, acilBaslat, onayVer, verileriSil };

// ---------- dil ve ölçü ----------
/** Dil değişince uygulama yeniden açılır (sözlük, katalog ve tarih biçimleri baştan yüklenir). */
export function dilDegistir(kod: string) {
  if (kod === dil()) return;
  kayit.ayar.dil = kod;
  kaydet();
  location.reload();
}

export function olcuDegistir(o: "metrik" | "abd") {
  if (kayit.ayar.olcu === o && olcuSistemi() === o) return;
  kayit.ayar.olcu = o;
  kaydet();
  location.reload();
}
