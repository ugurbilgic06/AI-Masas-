// Uygulama durumu: kayıt, sunucu durumu, hangi ekranın açık olduğu, kişinin haritaları ve etkin okuma.
// Ekranlar buradaki durumu okur ve eylemleri çağırır.

import { MediaQuery } from "svelte/reactivity";
import { kareSil, kareYaz, kayitYaz, kayitYukle, yereliSil, type DefterKaydi, type DevamKaydi, type Dogum, type Kayit, type Kisi, type OkumaTuru } from "./depo";
import { acilisBildir, durumGetir, gunlukGetir, ilkDurum, incelemeKoduGonder, portreGetir, sunucudaSil, uyumGetir, yorumGetir, type Durum, type Portre } from "./api";
import { PLATFORM } from "./ortam";
import { birlestir, YEDEK_DOSYASI, type Yedek } from "./yedek";
import * as magaza from "./magaza";
import { bildirimDokunusu, bildirimDurumu, bildirimIzni, bildirimVar, disAc, geriBakBildirimleriIptal, geriBakBildirimleriKur, geciciDosyaSil, geriTusu, GOK_ADET, gokBildirimleriIptal, gokBildirimleriKur, kucult, metinPaylas, gorselPaylas, planBildirimleriIptal, planBildirimleriKur, titres } from "./platform";
import { bekle, rastgeleId, tarihYaz, trGunu } from "./yardimci";
import { OZELLIKLER } from "./ozellikler";
import { gokGunleri, icsAn, icsYaz, kurulacakGunler, type GokGunu } from "./takvim";
import { bosNo, geriBakZamani, gunuGeldi, gunuGelenler, type GeriBakSuresi } from "./geriBak";
import { yasDenetle, yasUnut, type YasKarari } from "./yas";
import { Okuma, type Kart, type Sembol, type Sonuc } from "../okuma/motor.svelte";
import { turBul, type TurBilgisi } from "../okuma/turler";
import { rehberBul } from "../okuma/rehberler";
import { kartAdiEn } from "../okuma/tarot";
import { altigram, type Cizgi } from "../okuma/iching";
import { haritaOzeti, kisiHesapla, portreGirdisi, type KisiHaritasi } from "../gok/kisi";
import { ayDurumu, gokOzeti, transitOzeti, yilOzeti } from "../gok/gunluk";
import { isoTarih, tarihCoz } from "../gok/zaman";
import { kisiselDongu } from "../gok/sayi";
import { ISARETLER } from "../gok/temel";
import { evreAdi, evreAnlami } from "../icerik/anlamlar";
import { dil, kucuk, t } from "../dil/dil";

export type Ekran =
  | "oku" | "bugun" | "harita" | "defter" | "sen"
  | "kurulum" | "hazirlik" | "okuma" | "son" | "abonelik" | "gokyuzu" | "yil" | "uyum" | "kisi" | "kayit";
export type Panel = "bildir" | "rehberSec" | "dakika" | "dil" | "inceleme" | null;
/** Alt menünün sekmeleri, soldan sağa. */
export const SEKMELER = ["oku", "bugun", "harita", "defter", "sen"] as const;
export type Sekme = (typeof SEKMELER)[number];
export const sekmeMi = (e: Ekran): e is Sekme => (SEKMELER as readonly string[]).includes(e);

export const kayit: Kayit = $state(kayitYukle());
export const durum: Durum = $state(ilkDurum());
export const ui = $state({
  ekran: "oku" as Ekran,
  panel: null as Panel,
  bildirim: "",
  yuklendi: false,
  /** Son durum isteği yanıtsız kaldı: canlı okuma başlatılmaz, bağlantı gelince kendiliğinden yenilenir. */
  cevrimdisi: false,
  /** Karşılamanın adımı (Onay.svelte): Android geri tuşu ikinci adımdan ilkine döner. */
  onayAdim: 1 as 1 | 2,
  /** Doğum bilgisi ya da abonelik ekranının açıldığı ekran: oradan çıkınca buraya dönülür. */
  donus: null as Ekran | null,
  sekme: "oku" as Sekme,
  /** Hazırlık ve okuma ekranının türü. */
  tur: null as TurBilgisi | null,
  /** Açık defter kaydı (kayit ekranı) ya da uyum kişisi. */
  kayitId: null as string | null,
  kisiId: null as string | null,
  /** Mağazanın yaş sinyali (yalnız yasanın zorunlu kıldığı yerlerde): "serbest" değilse uygulama kapalı ekranda kalır. */
  yas: "serbest" as YasKarari,
  /** Ekranların "şimdi"si (ms): dakikada bir ve uygulama öne gelince yenilenir; gece yarısını açık geçen ekran yeni güne döner. */
  an: Date.now(),
});

export const okuma = $state({
  etkin: null as Okuma | null,
  sonuc: null as Sonuc | null,
  /** Bu okumanın deftere yazılan kaydı. */
  defterId: null as string | null,
  /** Son okumanın kimliği (devam kaydı bununla eşleşir) ve rehberi. */
  kimlik: null as string | null,
  rehberId: null as string | null,
});

/** Defterde yazılmakta olan not: yalnız bellekte. */
export const yarimNot: { metin: string | null } = { metin: null };

/** "Bildir" için rehberin son ekran notları (yalnız bellekte). */
export const sonNotlar: { t: number; metin: string }[] = [];

export const kaydet = () => kayitYaz($state.snapshot(kayit) as Kayit);

let bildirimZ = 0;
export function bildir(metin: string, ms = 3500) {
  ui.bildirim = metin;
  clearTimeout(bildirimZ);
  bildirimZ = window.setTimeout(() => (ui.bildirim = ""), ms);
}

// ---------- plan ve bölge ----------
export const aboneMi = () => durum.plan === "plus" || durum.plan === "pro";
export const satisMumkun = () => !!(durum.satis && !durum.bolge?.ucretli_kapali && magaza.magazaVar() && durum.rc?.[PLATFORM as "ios" | "android"]);
export const planAdi = (p?: string) => (p === "pro" ? "Mantia Pro" : p === "plus" ? "Mantia Plus" : t("Free"));
/** Bulunulan ülkede uygulama kapalı mı (Türkiye ve falcılığın yasak olduğu ülkeler). */
export const bolgeKapali = () => !!durum.bolge?.kapali;
/** Canlı okuma ve satın alma kapalı mı (ör. Pennsylvania); ücretsiz bölümler açık. */
export const ucretliKapali = () => !!durum.bolge?.ucretli_kapali;
/** El falı bu bölgede kapalı (Illinois, Texas, Washington: elin görüntüsü biyometrik sayılabilir). */
export const elKapali = () => !!durum.bolge?.el_kapali;

/** El falının ayrı onayı: verilince telefonda saklanır, geri alınabilir ("Verilerimi sil" de siler). */
export function elOnayVer() {
  kayit.elOnay = Date.now();
  kaydet();
}
export function elOnayGeriAl() {
  delete kayit.elOnay;
  kaydet();
  bildir(t("Palm reading consent withdrawn."));
}

/** Günün ücretsiz okumaları bitti mi. Abone ve dakika paketi olan bu tavana takılmaz (sunucu ikisini ayrı sayar). */
export const ucretsizDolu = () => !durum.servis && durum.servis_neden === "yogun" && !aboneMi() && !durum.paket_sn;

/** Canlı okuma kapalıysa kullanıcıya gösterilecek cümle; açıksa null. */
export function servisMesaji(): string | null {
  if (ucretliKapali()) return t("Live readings aren't available in your area.");
  if (ui.cevrimdisi) return t("Couldn't connect. Check your internet and try again.");
  if (!ui.yuklendi || durum.servis) return null;
  if (ucretsizDolu()) return t("Today's free live readings are all taken. New ones open tomorrow.");
  if (durum.servis_neden === "yogun") return t("Live readings are very busy today. Please try again tomorrow.");
  if (durum.servis_neden === "kurulum") return t("Live readings open soon. Your charts and daily sky are ready now.");
  return t("Live readings are paused right now. Try again in a little while.");
}

// ---------- görünüm ----------
const sistemKoyu = new MediaQuery("(prefers-color-scheme: dark)", true);

/** Koyu (gece) görünüm mü: varsayılan "sistem", telefonun gündüz/gece ayarı izlenir (Uğur 21 Ara: hep gece açılmasın). */
export function geceMi(): boolean {
  const g = kayit.ayar.gorunum ?? "sistem";
  return g === "koyu" || (g === "sistem" && sistemKoyu.current);
}

export function gorunumSec(g: "sistem" | "acik" | "koyu") {
  kayit.ayar.gorunum = g;
  kaydet();
}

// ---------- gezinti ----------
export function git(ekran: Ekran) {
  ui.panel = null;
  if ((ekran === "abonelik" || ekran === "kurulum") && ui.ekran !== ekran) ui.donus = ui.ekran;
  ui.ekran = ekran;
  if (sekmeMi(ekran)) ui.sekme = ekran;
}

export function panelAc(p: Panel) {
  ui.panel = p;
}

// Ekranların kaydırma yeri: alt sayfadan dönünce liste kaldığı yerden açılır.
const kaydirmalar = new Map<string, number>();
export function kaydirmaYeri(ad: string) {
  return (el: HTMLElement) => {
    const y = kaydirmalar.get(ad);
    if (y) requestAnimationFrame(() => (el.scrollTop = y));
    const kaydet = () => kaydirmalar.set(ad, el.scrollTop);
    el.addEventListener("scroll", kaydet, { passive: true });
    return () => el.removeEventListener("scroll", kaydet);
  };
}
export function basaKaydir(ad: string) {
  kaydirmalar.delete(ad);
  document.querySelector<HTMLElement>(".ekran")?.scrollTo({ top: 0, behavior: "smooth" });
}

/** Doğum bilgisi ya da abonelik ekranından, açıldığı ekrana döner. */
export function donusYap() {
  const d = ui.donus;
  ui.donus = null;
  git(!d || d === "kurulum" || d === "abonelik" || d === "okuma" ? ui.sekme : d);
}

/** Android geri tuşu ve ekranlardaki geri düğmesi. */
export function geri() {
  if (ui.panel) return void (ui.panel = null);
  if (!kayit.onay || kayit.onay.surum < ONAY_SURUM) return ui.onayAdim === 2 ? void (ui.onayAdim = 1) : kucult();
  if (ui.ekran === "okuma" && okuma.etkin) return okuma.etkin.bitir(null, "kullanici");
  if (ui.ekran === "abonelik") return donusYap();
  if (ui.ekran === "hazirlik" || ui.ekran === "son") return git("oku");
  // Yıldız haritası hem Harita'dan hem Sen'den açılır: açıldığı sekmeye dönülür.
  if (ui.ekran === "gokyuzu") return git(ui.sekme);
  if (ui.ekran === "yil") return git("harita");
  if (ui.ekran === "kisi") return git("uyum");
  // İki kişinin ekranından önce kişi listesine.
  if (ui.ekran === "uyum") return ui.kisiId ? void (ui.kisiId = null) : git("sen");
  if (ui.ekran === "kayit") return git("defter");
  if (ui.ekran === "kurulum") return profilVar() || kayit.dogumSonra ? donusYap() : kucult();
  if (ui.ekran !== "oku") return git("oku");
  kucult();
}

// ---------- profil ve haritalar ----------
export const profilVar = () => !!kayit.profil?.dogum;

let onbellek: { anahtar: string; k: KisiHaritasi | null } | null = null;
/** Kişinin bütün haritaları (doğum bilgisi değişince yeniden hesaplanır). */
export function benimHaritam(): KisiHaritasi | null {
  const d = kayit.profil?.dogum;
  if (!d) return null;
  const anahtar = JSON.stringify([d, kayit.ayar.evSistemi, kayit.ayar.gunesSaati, kayit.profil?.dogumAdi]);
  if (onbellek?.anahtar !== anahtar) onbellek = { anahtar, k: kisiHesapla(d, { evSistemi: kayit.ayar.evSistemi, gunesSaati: kayit.ayar.gunesSaati }, kayit.profil?.dogumAdi) };
  return onbellek.k;
}

const kisiOnbellek = new Map<string, KisiHaritasi | null>();
export function kisiHaritasi(k: Kisi): KisiHaritasi | null {
  const anahtar = JSON.stringify([k.dogum, kayit.ayar.evSistemi]);
  if (!kisiOnbellek.has(anahtar)) kisiOnbellek.set(anahtar, kisiHesapla(k.dogum, { evSistemi: kayit.ayar.evSistemi }));
  return kisiOnbellek.get(anahtar)!;
}

export function profilKaydet(dogum: Dogum, ad?: string, dogumAdi?: string) {
  kayit.profil = { ...(kayit.profil ?? {}), dogum, ...(ad !== undefined ? { ad: ad.trim().slice(0, 40) || undefined } : {}), ...(dogumAdi !== undefined ? { dogumAdi: dogumAdi.trim().slice(0, 80) || undefined } : {}) };
  delete kayit.yorum;
  kaydet();
  // Güneş dönüşünün günü doğum bilgisine bağlıdır.
  if (kayit.gokBildirimi) void gokBildirimiKur();
  titres("basari");
}

export function ayarYaz<K extends keyof Kayit["ayar"]>(a: K, v: Kayit["ayar"][K]) {
  kayit.ayar[a] = v;
  if (a === "evSistemi" || a === "gunesSaati") delete kayit.yorum;
  kaydet();
}

export function rehberSec(id: string) {
  kayit.ayar.rehber = id;
  kaydet();
}

// ---------- kişiler (uyum) ----------
/** Sınır dolunca listenin sonundaki kişi düşer: kimsenin ulaşmayacağı kadar yüksek (yedek dosyası da en çok 200 kişi okur). */
export const EN_COK_KISI = 200;
export const kisiler = (): Kisi[] => kayit.kisiler ?? [];
export function kisiKaydet(k: Omit<Kisi, "id"> & { id?: string }): Kisi {
  const yeni: Kisi = { ...k, id: k.id ?? rastgeleId(), ad: k.ad.trim().slice(0, 40) || t("Someone") };
  kayit.kisiler = [yeni, ...kisiler().filter((x) => x.id !== yeni.id)].slice(0, EN_COK_KISI);
  kaydet();
  return yeni;
}
export function kisiSil(id: string) {
  kayit.kisiler = kisiler().filter((x) => x.id !== id);
  kaydet();
}

export async function uyumYorumu(k: Kisi) {
  const ben = benimHaritam();
  const o = kisiHaritasi(k);
  if (!ben || !o) return { ok: false, neden: t("Add your birth details first.") };
  return uyumGetir(kayit.cihaz, haritaOzeti(ben, kayit.profil?.ad), haritaOzeti(o, k.ad), k.iliski ?? "other");
}

// ---------- günlük ----------
/** Yerel bugünün tarihi (YYYY-AA-GG). */
export const bugunTarih = (d = new Date()) => isoTarih(d.getFullYear(), d.getMonth() + 1, d.getDate());

/** "Şimdi"yi yeniler; gün döndüyse Bugün başa kayar ve sabah bildirimlerinin yedi günü baştan kurulur. */
export function anGuncelle() {
  const once = bugunTarih(new Date(ui.an));
  ui.an = Date.now();
  // Süresi okuma ekranının dışındayken dolan yarım okuma deftere geçer.
  if (!okuma.etkin && kayit.devam && !devamKaydi()) devamiBirak();
  if (bugunTarih(new Date(ui.an)) === once) return;
  kaydirmalar.delete("bugun");
  if (ui.ekran === "bugun") basaKaydir("bugun");
  if (kayit.bildirim?.acik) void gunlukBildirimKur();
  if (kayit.gokBildirimi) void gokBildirimiKur();
}

/** Herkese açık günlük yorum (Güneş burcuna göre; profil yoksa seçilen burç): günde bir kez sunucudan, sonra telefonda. */
export async function gunlukYorum(isaret: string): Promise<{ baslik?: string; metin: string } | null> {
  const tarih = bugunTarih();
  const bugunku = () => (kayit.gunluk?.tarih === tarih && kayit.gunluk.dil === dil() ? kayit.gunluk.yorumlar : null);
  const hazir = bugunku()?.[isaret];
  if (hazir) return hazir;
  const r = await gunlukGetir(isaret, tarih);
  if (!r?.metin) return null;
  const yorum = { metin: r.metin, ...(r.baslik ? { baslik: r.baslik } : {}) };
  kayit.gunluk = { tarih, dil: dil(), yorumlar: { ...bugunku(), [isaret]: yorum } };
  kaydet();
  return yorum;
}

/** Doğum bilgisi yokken Bugün'de seçilen burç hatırlanır. */
export function isaretHatirla(isaret: string) {
  kayit.isaret = isaret;
  kaydet();
}

/** Bugünün kişisel yorumu telefonda mı (plan daha okunmadıysa ya da çevrimdışıyken de gösterilir). */
export const kisiselYorumHazir = () => kayit.yorum?.tarih === bugunTarih() && kayit.yorum.dil === dil();

/** Kişiye özel günlük yorum: günde bir kez sunucudan, sonra telefonda. */
export async function kisiselYorum(yenile = false): Promise<{ ok: boolean; baslik?: string; metin?: string; kod?: string; neden?: string }> {
  const tarih = bugunTarih();
  if (!yenile && kayit.yorum && kisiselYorumHazir()) return { ok: true, baslik: kayit.yorum.baslik, metin: kayit.yorum.metin };
  const k = benimHaritam();
  if (!k) return { ok: false, kod: "profil", neden: t("Add your birth details first.") };
  const simdi = new Date();
  const r = await yorumGetir(kayit.cihaz, tarih, haritaOzeti(k, kayit.profil?.ad), transitOzeti(k.harita, simdi), gokOzeti(simdi));
  if (r.ok && r.metin) {
    kayit.yorum = { tarih, dil: dil(), metin: r.metin, ...(r.baslik ? { baslik: r.baslik } : {}) };
    kaydet();
  }
  return r;
}

// ---------- harita portresi ----------
/** Portrenin yazıldığı haritanın izi: harita, ev sistemi ya da ad değişince yenisi yazılır. */
function portreIzi(k: KisiHaritasi) {
  const girdi = portreGirdisi(k, kayit.profil?.ad);
  return { girdi, iz: JSON.stringify(girdi) };
}

/** Bu haritaya bu dilde yazılmış portre (telefonda); yoksa null. */
export function portrem(): Portre | null {
  const p = kayit.portre;
  const k = p && benimHaritam();
  return p && k && p.dil === dil() && p.iz === portreIzi(k).iz ? p.veri : null;
}

/** Yazılı portreyi ister ve telefonda saklar. Sunucu aynı haritayı aynı dilde bir kez yazar: abone olunca aynı portrenin
 *  bölümleri açılır. */
export async function portreYaz(): Promise<{ ok: boolean; neden?: string }> {
  const k = benimHaritam();
  if (!k) return { ok: false, neden: t("Add your birth details first.") };
  const { girdi, iz } = portreIzi(k);
  const r = await portreGetir(kayit.cihaz, girdi);
  if (!r.ok || !r.baslik || !r.acilis || !r.bolumler || !r.imza) return { ok: false, neden: r.neden ?? t("Couldn't write your reading right now. Please try again in a moment.") };
  kayit.portre = { iz, dil: dil(), veri: { tam: !!r.tam, baslik: r.baslik, acilis: r.acilis, bolumler: r.bolumler, imza: r.imza } };
  kaydet();
  return { ok: true };
}

// ---------- okuma ----------
/** Okuma türünü seçer, hazırlık ekranını açar. */
export function hazirlikAc(tur: OkumaTuru) {
  ui.tur = turBul(tur);
  git("hazirlik");
}

/** Rehberin bildiği kişisel bağlam: harita, bugünün transitleri ve gökyüzü (numerolojide önce sayılar; harita sohbetinde
 *  önümüzdeki on iki ay da, "bu yıl" sorusunun gerçek tarihleri olsun). */
function okumaBaglami(tur?: OkumaTuru): string {
  const k = benimHaritam();
  const simdi = new Date();
  const parcalar = [k ? haritaOzeti(k, kayit.profil?.ad) : "No birth details shared.", k ? `Today's transits:\n${transitOzeti(k.harita, simdi)}` : "", `Sky now:\n${gokOzeti(simdi)}`];
  if (tur === "sayi") parcalar.unshift(sayiBaglami(k, simdi));
  if (tur === "harita" && k) parcalar.push(`The next twelve months:\n${yilOzetim(k, simdi)}`);
  return parcalar.filter(Boolean).join("\n");
}

let yilOnbellek: { k: KisiHaritasi; gun: string; ozet: string } | null = null;
/** Kişinin önümüzdeki on iki ayı. Hesap telefonda belirgin sürer: harita ve gün başına bir kez yapılır. */
function yilOzetim(k: KisiHaritasi, simdi: Date): string {
  const gun = bugunTarih(simdi);
  if (yilOnbellek?.k !== k || yilOnbellek.gun !== gun) yilOnbellek = { k, gun, ozet: yilOzeti(k.harita, simdi) };
  return yilOnbellek.ozet;
}

/** Numeroloji okumasının sayıları (uygulama hesaplar; rehber yeniden hesaplamaz). */
function sayiBaglami(k: KisiHaritasi | null, simdi: Date): string {
  const d = kayit.profil?.dogum ? tarihCoz(kayit.profil.dogum.tarih) : null;
  if (!k || !d) return "Numbers: no birth date saved, so no numbers are available.";
  const n = k.sayilar;
  const dongu = kisiselDongu(d.ay, d.gun, { yil: simdi.getFullYear(), ay: simdi.getMonth() + 1, gun: simdi.getDate() });
  const ad = n.ad
    ? `Expression ${n.ad.ifade}, Soul Urge ${n.ad.ruh}, Personality ${n.ad.kisilik} (from their full birth name).`
    : kayit.profil?.dogumAdi
      ? "Name numbers: not calculated, because the birth name isn't in Latin letters."
      : "Name numbers: missing, the full birth name isn't saved.";
  return `Numbers (calculated by the app):\nLife Path ${n.yasamYolu}, Birthday ${n.dogumGunu}. ${ad}\nPersonal year ${dongu.yil} (${simdi.getFullYear()}), personal month ${dongu.ay}, personal day ${dongu.gun} (today).`;
}

export type OkumaSecenegi = { niyet: string; acilim?: "tek" | "uclu"; cekilen?: Kart[]; atilan?: Cizgi[]; /** Kahve ve çay: fincan hazır. */ fincanHazir?: boolean; devam?: DevamKaydi };

/** Dokunuşun içinde çağrılır (iOS sesi ancak böyle açar). */
export function okumaBaslat(tur: TurBilgisi, s: OkumaSecenegi) {
  if (okuma.etkin) return;
  // Bağlantı yokken kamera ve mikrofon boşuna açılmasın.
  if (ui.cevrimdisi) {
    void durumYenile();
    return bildir(t("Couldn't connect. Check your internet and try again."), 4500);
  }
  if (durum.kalan_sn != null && durum.kalan_sn < 15) {
    okuma.sonuc = { kod: "kota", neden: null, sureDk: 0, kare: null, sonNot: null, ozet: null, semboller: [], kartlar: [], cizgiler: [], bolumler: [], iz: [] };
    // Devam denemesiyse dakika alınınca aynı okuma sürdürülebilsin.
    okuma.kimlik = s.devam?.kimlik ?? null;
    okuma.rehberId = s.devam?.rehber ?? null;
    ui.tur = tur;
    return git("son");
  }
  kayit.son_tur = tur.id;
  kaydet();
  // Devam eden okuma önceki kimliğini ve defter kaydını taşır.
  const d = s.devam;
  const kimlik = d?.kimlik ?? rastgeleId();
  let defterId = d?.defterId;
  const o: Okuma = new Okuma(tur, {
    cihaz: kayit.cihaz,
    ayar: kayit.ayar,
    kalanSn: durum.kalan_sn ?? durum.hak_sn ?? 180,
    niyet: s.niyet,
    baglam: okumaBaglami(tur.id),
    // Devam edilen okumanın kendisi hafızaya ayrıca girmez (izi zaten gider).
    hafiza: hafizaMetni(d?.defterId),
    acilim: s.acilim,
    cekilen: s.cekilen,
    atilan: s.atilan,
    fincanHazir: s.fincanHazir,
    rehber: d?.rehber,
    elOnay: !!kayit.elOnay,
    devam: d
      ? {
          iz: d.iz,
          semboller: d.semboller as Sembol[],
          kartlar: d.kartlar as Kart[],
          cizgiler: d.cizgiler as Cizgi[],
          bolumler: d.bolumler,
          ozet: d.ozet,
          zaman: d.zaman,
          dk: d.dk,
          araDk: (Date.now() - d.t) / 60000,
        }
      : undefined,
    devamYaz: (x) => {
      if (kayit.devam && kayit.devam.kimlik !== kimlik) yarimiSakla(kayit.devam);
      kayit.devam = {
        kimlik,
        tur: tur.id,
        rehber: o.rehberId,
        niyet: s.niyet,
        ...(s.acilim ? { acilim: s.acilim } : {}),
        ...(s.cekilen?.length ? { cekilen: s.cekilen } : {}),
        ...(s.atilan?.length ? { atilan: s.atilan } : {}),
        ...(s.fincanHazir ? { fincanHazir: true } : {}),
        ...x,
        ...(defterId ? { defterId } : {}),
        t: Date.now(),
      };
      kaydet();
    },
    kaydet,
    bitti: (sonuc) => {
      defterId = okumaBitti(sonuc, defterId, { niyet: s.niyet, rehber: o.rehberId });
      if (kayit.devam?.kimlik === kimlik && defterId) {
        kayit.devam.defterId = defterId;
        kaydet();
      }
    },
    notEkle: (metin) => {
      sonNotlar.push({ t: Date.now(), metin });
      if (sonNotlar.length > 10) sonNotlar.shift();
    },
  });
  o.sesiAc();
  okuma.sonuc = null;
  okuma.defterId = null;
  okuma.kimlik = kimlik;
  okuma.rehberId = o.rehberId;
  okuma.etkin = o;
  ui.tur = tur;
  git("okuma");
  // Çift dokunuşun ikincisi açılan ekranda "Call" düğmesine denk gelir: hazırlık atlanır, süre istenmeden işlerdi.
  // Yalnız aynı yere gelen dokunuş yutulur.
  const ilk = window.event;
  if (!(ilk instanceof MouseEvent)) return;
  const yut = (e: MouseEvent) => {
    if (Math.hypot(e.clientX - ilk.clientX, e.clientY - ilk.clientY) < 30) e.stopPropagation(), e.preventDefault();
  };
  window.addEventListener("click", yut, true);
  window.setTimeout(() => window.removeEventListener("click", yut, true), 500);
}

/** Okumadan deftere yazılacak bir şey kaldı mı. */
const icerikVar = (s: Pick<Sonuc, "ozet" | "kartlar" | "semboller" | "cizgiler" | "bolumler" | "sureDk">) =>
  !!(s.ozet || s.kartlar.length || s.semboller.length || s.cizgiler.length || s.bolumler.length || s.sureDk >= 2);

/** Okuma bitti: deftere yazılır (devam eden okumada önceki kayıt güncellenir). Defter kaydının kimliğini döndürür. */
function okumaBitti(s: Sonuc, oncekiKayit: string | undefined, ek: { niyet: string; rehber: string }): string | undefined {
  const tur = okuma.etkin?.tur ?? ui.tur;
  const o = okuma.etkin;
  if (s.kod === "kota") durum.kalan_sn = 0;
  else if (o && durum.kalan_sn != null) durum.kalan_sn = Math.min(durum.kalan_sn, Math.round(o.kalan));
  okuma.etkin = null;
  // Rehber hiç çağrılmadan çıkıldı: önceden çekilen kartlar ve atılan paralar okuma sayılmaz, deftere girmez.
  if (s.kod === "kullanici" && !s.sureDk && !o?.devamMi) s = { ...s, kartlar: [], cizgiler: [] };
  const icerik = icerikVar(s);
  if (tur && icerik && oncekiKayit && defter().some((k) => k.id === oncekiKayit)) okuma.defterId = defterGuncelle(oncekiKayit, s);
  else okuma.defterId = tur && icerik ? defterEkle(tur.id, s, ek.niyet, ek.rehber) : null;
  okuma.sonuc = s;
  git("son");
  window.setTimeout(() => void durumYenile(), 1500);
  return okuma.defterId ?? oncekiKayit;
}

// ---------- kaldığın yerden devam ----------
/** Yarıda kalan okuma bu kadar süre sürdürülebilir. */
export const DEVAM_MS = 30 * 60_000;

/** Sürdürülebilecek yarım okuma (okuma sürerken ya da süresi geçtiyse yok). */
export function devamKaydi(): DevamKaydi | null {
  const d = kayit.devam;
  if (!d || okuma.etkin) return null;
  return Date.now() - d.t <= DEVAM_MS ? d : null;
}

/** Kaldığın yerden devam: dokunuşun içinde çağrılır (iOS sesi ancak böyle açar). */
export function okumayaDevam() {
  const d = devamKaydi();
  if (!d) {
    devamiBirak();
    bildir(t("That reading can't be continued anymore. Start a new one anytime."), 4500);
    return;
  }
  okumaBaslat(turBul(d.tur), { niyet: d.niyet, acilim: d.acilim, cekilen: d.cekilen as Kart[] | undefined, atilan: d.atilan as Cizgi[] | undefined, fincanHazir: d.fincanHazir, devam: d });
}

/** Okuma sürerken uygulama kapandıysa okuma deftere hiç yazılmamıştır: yarım okuma silinmeden önce deftere geçer.
 *  Defter kaydının kimliğini döndürür. */
function yarimiSakla(d: DevamKaydi): string | undefined {
  if (d.defterId) return d.defterId;
  const s: Sonuc = {
    kod: "yarim", neden: null, sureDk: d.dk, kare: null, sonNot: null, ozet: d.ozet, semboller: d.semboller,
    kartlar: d.kartlar as Kart[], cizgiler: d.cizgiler as Cizgi[], bolumler: d.bolumler ?? [], iz: d.iz,
  };
  return icerikVar(s) ? defterEkle(d.tur, s, d.niyet, d.rehber, d.t) : undefined;
}

/** Yarım okumanın kaydını kaldırır (süresi geçti); okuma defterde kalır. */
export function devamiBirak(): string | undefined {
  if (!kayit.devam) return;
  const id = yarimiSakla($state.snapshot(kayit.devam) as DevamKaydi);
  delete kayit.devam;
  kaydet();
  return id;
}

/** Ana sayfadaki kart kapatıldı: aynı okuma hemen "son okuman" diye geri gelmez, defterde durur. */
export function devamiKapat() {
  const defterdeydi = !!kayit.devam?.defterId;
  const id = devamiBirak();
  if (!id) return;
  sonOkumayiGizle(id);
  if (!defterdeydi) bildir(t("Saved to your journal"));
}

// ---------- rehberin hafızası ve defterden devam ----------
// Mirac 21 Ara: kişi kaldığı yerden devam edebilmeli, rehber önceki okumaları hatırlamalı. Hafıza telefondaki
// defterden kurulur ve her okumada kısa notlar hâlinde rehbere gider; sunucuda saklanmaz. Ayardan kapatılabilir.

/** Rehbere giden okuma adları (talimat İngilizce). */
const TUR_ADI_EN: Record<OkumaTuru, string> = {
  kahve: "Coffee cup reading",
  cay: "Tea leaf reading",
  tarot: "Tarot reading",
  iching: "I Ching reading",
  el: "Palm reading",
  harita: "Birth chart conversation",
  sayi: "Numerology reading",
};
const okumaKaydiMi = (k: DefterKaydi) => Object.prototype.hasOwnProperty.call(TUR_ADI_EN, k.tur);
/** Kaydın son etkinliği: sonradan devam edildiyse o an. */
const sonEtkinlik = (k: DefterKaydi) => k.son ?? k.zaman;

/** Hafızaya en yeni bu kadar okuma girer, bu kadar günden eskisi girmez. */
const HAFIZA_KAYIT = 6;
const HAFIZA_GUN = 180;
/** Hafıza adreste (URL kodlu) bu kadar baytı geçmez; sunucu da 2400 harfte keser. */
const HAFIZA_ADRES_BOYU = 3000;
const HAFIZA_HARF = 2400;

/** Tek satır, tırnaksız, en çok n harf. */
function tekSatir(s: string, n: number): string {
  const m = s.replace(/\s+/g, " ").replace(/"/g, "'").trim();
  return m.length > n ? `${m.slice(0, n - 1).trimEnd()}…` : m;
}

/** Kaç gün önce (rehbere giden İngilizce yazı; takvim gününe göre). */
function onceYazisi(ms: number, simdi: number): string {
  const gun = (x: number) => new Date(new Date(x).getFullYear(), new Date(x).getMonth(), new Date(x).getDate()).getTime();
  const fark = Math.round((gun(simdi) - gun(ms)) / 86_400_000);
  if (fark <= 0) return "Earlier today";
  if (fark === 1) return "Yesterday";
  if (fark < 14) return `${fark} days ago`;
  if (fark < 60) return `${Math.round(fark / 7)} weeks ago`;
  return `${Math.round(fark / 30)} months ago`;
}

/** Bir okumanın hafıza satırı. kisa: yalnız tür, tarih ve bulunanlar (uzun satır sığmazsa). */
function hafizaSatiri(k: DefterKaydi, simdi: number, kisa = false): string {
  let bas = `- ${onceYazisi(k.zaman, simdi)}: ${TUR_ADI_EN[k.tur as OkumaTuru]}`;
  if (k.niyet && !kisa) bas += ` (they asked: "${tekSatir(k.niyet, 140)}")`;
  const p = [bas];
  if (k.kartlar?.length) p.push(`cards ${k.kartlar.slice(0, 6).map((c) => `${kartAdiEn(c.kart)}${c.ters ? " reversed" : ""}${c.pozisyon ? ` (${c.pozisyon})` : ""}`).join(", ")}`);
  if (k.cizgiler?.length === 6) {
    const ag = altigram(k.cizgiler as Cizgi[]);
    p.push(`hexagram ${ag.no} ${ag.ad}${ag.donusen ? `, changing to ${ag.donusen.no} ${ag.donusen.ad}` : ""}`);
  }
  if (k.semboller?.length) p.push(`symbols ${k.semboller.slice(0, 6).map((x) => tekSatir(x.ad, 40)).join(", ")}`);
  if (k.ozet && !kisa) p.push(`summary "${tekSatir(k.ozet, 260)}"`);
  if (k.not && !kisa) p.push(`their note afterwards "${tekSatir(k.not, 160)}"`);
  if (k.son && !kisa) p.push(`continued ${onceYazisi(k.son, simdi).toLowerCase()}`);
  return p.join("; ");
}

/** Rehberin hafızası: defterdeki son okumaların kısa notları, en yeni başta. haric: devam edilen okuma. */
export function hafizaMetni(haric?: string): string {
  if (kayit.ayar.hafiza === false) return "";
  const simdi = Date.now();
  const adaylar = defter()
    .filter((k) => okumaKaydiMi(k) && k.id !== haric && simdi - sonEtkinlik(k) <= HAFIZA_GUN * 86_400_000)
    .sort((a, b) => sonEtkinlik(b) - sonEtkinlik(a))
    .slice(0, HAFIZA_KAYIT);
  const satirlar: string[] = [];
  let bayt = 0;
  let harf = 0;
  for (const k of adaylar) {
    const sigar = (x: string) => bayt + encodeURIComponent(x).length + 3 <= HAFIZA_ADRES_BOYU && harf + x.length + 1 <= HAFIZA_HARF;
    let s = hafizaSatiri(k, simdi);
    if (!sigar(s)) s = hafizaSatiri(k, simdi, true);
    if (!sigar(s)) break;
    satirlar.push(s);
    bayt += encodeURIComponent(s).length + 3;
    harf += s.length + 1;
  }
  return satirlar.join("\n");
}

/** Rehber önceki okumaları hatırlıyor mu (ayar açık ve defterde okuma var). */
export const hafizaVar = () => kayit.ayar.hafiza !== false && defter().some(okumaKaydiMi);

/** Defterdeki okumaya devam edilebilir mi. */
export const devamEdilebilir = (k: DefterKaydi | null) => !!k && okumaKaydiMi(k);

/**
 * Defterdeki bir okumaya sonradan devam (süre sınırı yok): rehber o okumanın izini, bulunanlarını ve özetini
 * bilerek sürdürür; aynı defter kaydı güncellenir. Dokunuşun içinde çağrılır (iOS sesi ancak böyle açar).
 */
export function defterdenDevam(id: string) {
  const k = defter().find((x) => x.id === id);
  if (!k || !okumaKaydiMi(k)) return;
  // 30 dakikalık yarım okuma bu kayda aitse o (zamanlayıcılarıyla birlikte) sürer.
  if (devamKaydi()?.defterId === id) return okumayaDevam();
  const iz = (k.iz ?? []).slice(-12);
  if (k.ozet) iz.push(`- The summary saved at the end of that reading: "${tekSatir(k.ozet, 500)}"`);
  if (k.not) iz.push(`- The person's note about it afterwards: "${tekSatir(k.not, 200)}"`);
  const tohum: DevamKaydi = {
    kimlik: rastgeleId(),
    tur: k.tur as OkumaTuru,
    rehber: rehberBul(k.rehber ?? kayit.ayar.rehber).id,
    niyet: k.niyet ?? "",
    semboller: k.semboller ?? [],
    kartlar: k.kartlar ?? [],
    cizgiler: k.cizgiler ?? [],
    ...(k.bolumler?.length ? { bolumler: k.bolumler } : {}),
    // Özet ize girdi: rehber okumayı yeniden özetleyebilsin diye "bitti" sayılmaz.
    ozet: null,
    iz,
    zaman: [],
    dk: k.dk ?? 0,
    defterId: k.id,
    t: sonEtkinlik(k),
    bitti: true,
  };
  okumaBaslat(turBul(k.tur), { niyet: tohum.niyet, devam: tohum });
}

/** Ana sayfadaki "son okumana devam et" kartı: son 7 günün en yeni okuması (30 dk'lık yarım okuma yoksa, kapatılmadıysa). */
export function sonOkuma(): DefterKaydi | null {
  if (okuma.etkin || devamKaydi()) return null;
  const simdi = Date.now();
  let en: DefterKaydi | null = null;
  for (const k of defter()) {
    if (!okumaKaydiMi(k) || simdi - sonEtkinlik(k) > 7 * 86_400_000) continue;
    if (!en || sonEtkinlik(k) > sonEtkinlik(en)) en = k;
  }
  return en && en.id !== kayit.sonGizli ? en : null;
}

export function sonOkumayiGizle(id: string) {
  kayit.sonGizli = id;
  kaydet();
}

// ---------- defter ----------
export const defter = (): DefterKaydi[] => kayit.defter ?? [];
export const EN_COK_KAYIT = 300;
/** Konuşma izini taşıyan en yeni kayıt sayısı. */
const IZ_KAYIT = 40;
/** Yorumun tam metnini taşıyan en yeni kayıt sayısı. */
const BOLUM_KAYIT = 100;

/** Devam eden okumanın defter kaydı: bulunanlar ve süre yenilenir, yeni özet ve fotoğraf eskisinin yerine geçer. */
function defterGuncelle(id: string, s: Sonuc): string {
  const k = defter().find((x) => x.id === id);
  if (!k) return id;
  k.dk = Math.max(k.dk ?? 0, s.sureDk);
  k.son = Date.now();
  if (kayit.sonGizli === id) delete kayit.sonGizli; // yeniden sürdürüldü: kartı yine görünebilir
  if (s.ozet) k.ozet = s.ozet;
  if (s.iz.length) k.iz = s.iz;
  if (s.semboller.length) k.semboller = s.semboller;
  if (s.kartlar.length) k.kartlar = s.kartlar;
  if (s.cizgiler.length) k.cizgiler = s.cizgiler;
  if (s.bolumler.length) k.bolumler = s.bolumler;
  if (s.kare) {
    kareYaz(k.id, s.kare);
    k.foto = true;
  }
  kaydet();
  return id;
}

export function defterEkle(tur: OkumaTuru, s: Sonuc, niyet?: string, rehber?: string, zaman = Date.now()): string {
  const k: DefterKaydi = {
    id: rastgeleId(),
    tur,
    zaman,
    dk: s.sureDk,
    ...(s.ozet ? { ozet: s.ozet } : {}),
    ...(niyet?.trim() ? { niyet: niyet.trim().slice(0, 300) } : {}),
    ...(rehber ? { rehber } : {}),
    ...(s.iz.length ? { iz: s.iz } : {}),
    ...(s.semboller.length ? { semboller: s.semboller } : {}),
    ...(s.kartlar.length ? { kartlar: s.kartlar } : {}),
    ...(s.cizgiler.length ? { cizgiler: s.cizgiler } : {}),
    ...(s.bolumler.length ? { bolumler: s.bolumler } : {}),
    ...(s.kare ? { foto: true } : {}),
  };
  if (s.kare) kareYaz(k.id, s.kare);
  tasanHatirlatmalariIptal();
  kayit.defter = [k, ...defter()].slice(0, EN_COK_KAYIT);
  // Konuşma izi ve yorumun tam metni yalnız en yeni okumalarda durur (telefonun deposu dolmasın); eskilerde özet ve bulunanlar kalır.
  for (const x of kayit.defter.slice(IZ_KAYIT)) delete x.iz;
  for (const x of kayit.defter.slice(BOLUM_KAYIT)) delete x.bolumler;
  kaydet();
  return k.id;
}

/** zaman: geçmiş bir güne yazılan not (bakılmadan geçen niyet) defterde kendi gününde durur. */
export function notEkle(metin: string, zaman = Date.now()) {
  const m = metin.trim().slice(0, 2000);
  if (!m) return;
  tasanHatirlatmalariIptal();
  kayit.defter = [{ id: rastgeleId(), tur: "not", zaman, ozet: m } as DefterKaydi, ...defter()].sort((a, b) => b.zaman - a.zaman).slice(0, EN_COK_KAYIT);
  kaydet();
}

/** Günün kartı deftere: "günlük" türünde kayıt, kartı ve sözüyle. Kimliği döner. */
export function gunlukKartEkle(kart: { kart: string; ters: boolean }, soz: string): string {
  tasanHatirlatmalariIptal();
  const k: DefterKaydi = { id: rastgeleId(), tur: "gunluk", zaman: Date.now(), ozet: soz, kartlar: [kart] };
  kayit.defter = [k, ...defter()].slice(0, EN_COK_KAYIT);
  kaydet();
  return k.id;
}

export function kayitNotu(id: string, not: string) {
  const k = defter().find((x) => x.id === id);
  if (!k) return;
  k.not = not.trim().slice(0, 2000) || undefined;
  // Günü gelen kayda bakıldı ve yazıldı: hatırlatma kalkar. Günü gelmeyen yerinde durur.
  if (k.not && gunuGeldi(k, Date.now())) return geriBakKaldir(id);
  kaydet();
}

export function defterSil(id: string) {
  hatirlatmalariIptal(defter().filter((x) => x.id === id));
  kayit.defter = defter().filter((x) => x.id !== id);
  kareSil(id);
  kaydet();
  bildir(t("Deleted."));
}

// ---------- yedek ----------
/** Yedekten gelenler telefondakilere eklenir. Depoya sığmazsa hiçbir şey değişmez ve null döner. */
export function yedektenEkle(gelen: Yedek): Pick<ReturnType<typeof birlestir>, "yeniKayit" | "yeniKisi" | "sigmayan"> | null {
  const once = $state.snapshot({ defter: kayit.defter, kisiler: kayit.kisiler }) as Pick<Kayit, "defter" | "kisiler">;
  const r = birlestir({ defter: once.defter ?? [], kisiler: once.kisiler ?? [] }, gelen, { kayit: EN_COK_KAYIT, kisi: EN_COK_KISI });
  kayit.defter = r.defter;
  kayit.kisiler = r.kisiler;
  if (kaydet()) return r;
  kayit.defter = once.defter;
  kayit.kisiler = once.kisiler;
  return null;
}

// ---------- okumana geri bak ----------
// Tarih kayıtta durur, bildirim telefonda kurulur. Bildirim yoksa ya da izin verilmediyse günü gelen kayıt yine
// Defter'in üstünde görünür.
const hatirlatmalariIptal = (kayitlar: DefterKaydi[]) => void geriBakBildirimleriIptal(kayitlar.flatMap((k) => (k.geriBak ? [k.geriBak.no] : [])));
/** Yeni kayıt eklenince defterin sonundan düşecek kaydın bildirimi de gider. */
const tasanHatirlatmalariIptal = () => hatirlatmalariIptal(defter().slice(EN_COK_KAYIT - 1));

const geriBakYaz = (kayitlar: DefterKaydi[]) =>
  geriBakBildirimleriKur(
    kayitlar.map((k) => ({ no: k.geriBak!.no, zaman: new Date(k.geriBak!.t), kayitId: k.id })),
    t("Time to look back"),
    t("A reading in your journal is waiting for you."),
  );

/** Kaydın hatırlatmasını kurar ya da değiştirir. Dokunuşla çağrılır: bildirim izni ilk kez burada istenir. */
export async function geriBakKur(id: string, sure: GeriBakSuresi) {
  const k = defter().find((x) => x.id === id);
  if (!k) return;
  const zaman = geriBakZamani(sure, new Date()).getTime();
  k.geriBak = { t: zaman, no: k.geriBak?.no ?? bosNo(defter()) };
  kaydet();
  titres("hafif");
  if (!(await bildirimIzni())) return;
  // İzin sorulurken kayıt silinmiş ya da başka bir gün seçilmiş olabilir.
  const son = defter().find((x) => x.id === id);
  if (son?.geriBak?.t === zaman) await geriBakYaz([son]);
}

export function geriBakKaldir(id: string) {
  const k = defter().find((x) => x.id === id);
  if (!k?.geriBak) return;
  hatirlatmalariIptal([k]);
  delete k.geriBak;
  kaydet();
}

/** Geri bakma zamanı gelen kayıtlar (özellik kapalıysa hiç). */
export const geriBakilacaklar = (simdi: number) => (OZELLIKLER.geriBak ? gunuGelenler(defter(), simdi) : []);

/** Açılışta ve öne gelince: izin sonradan verildiyse ya da dil değiştiyse bekleyen bildirimler yeniden kurulur. Özellik
 *  kapatıldıysa önceden kurulanlar iptal edilir. */
async function geriBakEsitle() {
  const bekleyen = () => defter().filter((k) => k.geriBak && !gunuGeldi(k, Date.now() + 60_000));
  if (!bekleyen().length) return;
  if (!OZELLIKLER.geriBak) return hatirlatmalariIptal(bekleyen());
  if ((await bildirimDurumu()) === "acik") await geriBakYaz(bekleyen());
}

/** Hatırlatma bildirimine dokunuldu: kayıt, silinmişse defter açılır. Süren okuma bölünmez, kayıt Defter'in üstünde bekler. */
function geriBakAc(id: string) {
  if (okuma.etkin) return;
  if (!OZELLIKLER.geriBak || !defter().some((k) => k.id === id)) return git("defter");
  ui.kayitId = id;
  ui.sekme = "defter";
  git("kayit");
}

// ---------- gök takvimi ----------
/** Gök gününün adı ve kısa anlamı: "Full Moon · Leo", tutulmada "Total lunar eclipse · Leo". */
export function gokGunuYazisi(g: GokGunu): { ad: string; anlam: string } {
  if (g.tur === "donus") return { ad: t("Happy solar return!"), anlam: t("The Sun returns to its exact birth position on {0}. Your astrological new year.", tarihYaz(g.an.getTime())) };
  const cesit = g.tutulma && t(g.tutulma.cesit.charAt(0).toUpperCase() + g.tutulma.cesit.slice(1));
  const olay = !g.tutulma ? evreAdi(g.tur) : g.tutulma.tur === "solar" ? t("{0} solar eclipse", cesit!) : t("{0} lunar eclipse", cesit!);
  return { ad: t("{0} · {1}", olay, isaretAdi(g.isaret)), anlam: evreAnlami(g.tur) };
}

/** Günleri telefonun takvimine verir: .ics dosyası paylaşım menüsünden açılır, tarayıcıda iner. */
export async function takvimeEkle(gunler: GokGunu[]) {
  const olaylar = gunler.map((g) => {
    const y = gokGunuYazisi(g);
    return { kimlik: `${g.tur}-${icsAn(g.an).slice(0, 8)}`, an: g.an, baslik: y.ad, aciklama: `${y.anlam}\n\n${t("Mantia is for entertainment and self-reflection. Your guide is an AI.")}` };
  });
  const ad = gunler.length === 1 ? `mantia-${bugunTarih(gunler[0].an)}.ics` : "mantia-sky.ics";
  const sonuc = await gorselPaylas(new Blob([icsYaz(olaylar, "Mantia")], { type: "text/calendar" }), ad, "");
  if (sonuc === "paylasildi") titres("basari");
  else if (sonuc === "indirildi") bildir(t("Saved"));
  else if (sonuc === "olmadi") bildir(t("Couldn't share. Try again?"), 4500);
}

export const metniPaylas = (metin: string) => metinPaylas(metin);

// ---------- günlük bildirim ----------
export const bildirimMumkun = () => bildirimVar();

// Kurma ve iptal sırayla yürür: kapatılan hatırlatma, süren bir kurulumla geri gelmesin.
let bildirimSira: Promise<unknown> = Promise.resolve();

/** Önümüzdeki 7 gün için sabah bildirimleri: her günün Ay burcu ve evresiyle. Kapalıysa ya da izin yoksa false. */
export function gunlukBildirimKur(): Promise<boolean> {
  const is = bildirimSira.then(bildirimleriYaz);
  bildirimSira = is.catch(() => {});
  return is;
}

async function bildirimleriYaz(): Promise<boolean> {
  const b = kayit.bildirim;
  if (!b?.acik) {
    await planBildirimleriIptal();
    return false;
  }
  const liste = Array.from({ length: 7 }, (_, i) => {
    const z = new Date();
    z.setDate(z.getDate() + i);
    z.setHours(Math.floor(b.dk / 60), b.dk % 60, 0, 0);
    const a = ayDurumu(z);
    return { zaman: z, baslik: t("Your day with Mantia"), metin: t("Moon in {0}, {1}. Tap for your reading.", isaretAdi(a.isaret), kucuk(evreAdi(a.evre))), ek: { ekran: "bugun" } };
  });
  return planBildirimleriKur(liste);
}

/** İzin yalnız kişi hatırlatmayı açarken istenir. Verilmediyse nereden açılacağı söylenir. */
export async function gunlukBildirimAc(dk = 8 * 60): Promise<boolean> {
  const izin = await bildirimIzni();
  kayit.bildirim = { acik: izin, dk };
  kaydet();
  if (izin) await gunlukBildirimKur();
  else bildir(bildirimKapaliYazisi(), 6000);
  return izin;
}
export const bildirimKapaliYazisi = () => t("Notifications are off for Mantia. You can allow them in your phone's settings.");

/** Bugün'deki hatırlatma daveti: hatırlatmaya hiç dokunmamış kişiye tek bir gün görünür. */
export const hatirlatmaDavetiVar = () =>
  bildirimMumkun() && !kayit.bildirim && (!kayit.hatirlatmaDaveti || kayit.hatirlatmaDaveti === bugunTarih(new Date(ui.an)));
export function hatirlatmaDaveti(ne: "goruldu" | "kapat") {
  const yeni = ne === "kapat" ? "kapali" : bugunTarih();
  if (kayit.hatirlatmaDaveti === yeni) return;
  kayit.hatirlatmaDaveti = yeni;
  kaydet();
}

export async function gunlukBildirimKapat() {
  kayit.bildirim = { acik: false, dk: kayit.bildirim?.dk ?? 8 * 60 };
  kaydet();
  await gunlukBildirimKur();
}

// ---------- gök bildirimleri ----------
/** Yeni ay, dolunay ve Güneş dönüşü günlerini kurar: sabah hatırlatmasının saatinde (yoksa sekizde), en çok on iki gün;
 *  uygulama açıldıkça ileri kayar. Kapalıysa bekleyenler iptal edilir. İzin yoksa false. */
export function gokBildirimiKur(): Promise<boolean> {
  const is = bildirimSira.then(async () => {
    if (!OZELLIKLER.gokBildirimleri || !kayit.gokBildirimi) {
      await gokBildirimleriIptal();
      return false;
    }
    const bas = new Date();
    bas.setHours(0, 0, 0, 0); // bugünün olayı gece geçmişse de günü bugündür
    const gunler = kurulacakGunler(gokGunleri(bas, benimHaritam()?.harita), Date.now(), kayit.bildirim?.dk ?? 8 * 60, GOK_ADET);
    return gokBildirimleriKur(
      gunler.map(({ g, zaman }) => {
        const y = gokGunuYazisi(g);
        return { zaman, baslik: y.ad, metin: y.anlam, ek: { ekran: "bugun" } };
      }),
    );
  });
  bildirimSira = is.catch(() => {});
  return is;
}

let gokIstek = 0;
/** Bildirim izni yalnız burada, kişi açarken istenir. İzin beklenirken gelen son istek geçerlidir. */
export async function gokBildirimiDegistir(ac: boolean): Promise<boolean> {
  const no = ++gokIstek;
  const izin = ac && (await bildirimIzni());
  if (no !== gokIstek) return false;
  if (izin) kayit.gokBildirimi = true;
  else delete kayit.gokBildirimi;
  kaydet();
  await gokBildirimiKur();
  if (ac && !izin) bildir(bildirimKapaliYazisi(), 6000);
  return izin;
}

// ---------- açılış ----------
/** Onay metni değişince artar; eski onaylı cihazlar ilk açılış onayını yeniden görür. 1: 18+, eğlence ve
 *  yansıtma amaçlı, yapay zekâ bildirimi. */
export const ONAY_SURUM = 1;

export function onayVer() {
  kayit.onay = { t: Date.now(), surum: ONAY_SURUM };
  kaydet();
  if (!profilVar()) git("kurulum");
  void yasBak();
}

/** Mağazaya yaş aralığını sorar (yas.ts). Karşılama onaylanmadan, kapalı bölgede ve okuma sürerken sorulmaz. */
export async function yasBak() {
  if (!kayit.onay || bolgeKapali() || okuma.etkin) return;
  ui.yas = await yasDenetle();
}

export async function baslat() {
  geriTusu(geri);
  bildirimDokunusu((ek) => {
    // Süren okuma bildirimle yarıda bırakılmaz.
    if (ek.ekran === "bugun" && !okuma.etkin) git("bugun");
    if (ek.ekran === "kayit") geriBakAc(ek.kayit);
  });
  let gizliydi = document.hidden;
  document.addEventListener("visibilitychange", () => {
    // Çıkış olayı bazen ancak dönüşte geliyor (iOS 27), sayfa o an yeniden görünür: yine de çıkılmıştır, rehber bekler.
    if (!document.hidden && !gizliydi) okuma.etkin?.gorunurluk(true);
    gizliydi = document.hidden;
    okuma.etkin?.gorunurluk(document.hidden);
    if (document.hidden) return;
    anGuncelle();
    void acilisSay();
    void geriBakEsitle();
    // Bölge kapısı bellekte kalmış uygulamada takılı kalmasın: açık bir ülkeye dönen yeniden sorar.
    // Bağlantı kopmuştu ya da bilgi eskidi (yenilenen dakikalar, açılan servis) ise de sorulur.
    if (bolgeKapali() || ui.cevrimdisi || Date.now() - durumT > DURUM_ESKI_MS) void durumYenile();
    void yasBak();
  });
  const agDegisti = () => {
    if (!okuma.etkin) void durumYenile();
  };
  window.addEventListener("online", agDegisti);
  window.addEventListener("offline", agDegisti);
  void acilisSay();
  // Süresi geçen yarım okuma deftere geçer.
  if (kayit.devam && Date.now() - kayit.devam.t > DEVAM_MS) devamiBirak();
  window.setInterval(anGuncelle, 60_000);
  if (kayit.onay && !profilVar() && !kayit.dogumSonra) ui.ekran = "kurulum";
  void geriBakEsitle();
  await durumYenile();
  ui.yuklendi = true;
  void yasBak();
  if (kayit.bildirim?.acik) void gunlukBildirimKur();
  if (kayit.gokBildirimi) void gokBildirimiKur();
}

// ---------- günlük açılış sayacı ----------
let acilisGidiyor = false;

/** Açılışta ve uygulama öne gelince: bugün bildirilmediyse bir kez kimliksiz "açıldı" der. Gönderilemezse sonraki açılışta
 *  yeniden dener. "Yeni": bu kurulum hiç bildirmemiş ve karşılamayı onaylamamış (önceki sürümden güncelleyen yeni sayılmaz). */
export async function acilisSay() {
  const g = trGunu();
  if (acilisGidiyor || kayit.acilisGun === g) return;
  acilisGidiyor = true;
  try {
    if (await acilisBildir(!kayit.acilisGun && !kayit.onay)) {
      kayit.acilisGun = g;
      kaydet();
    }
  } finally {
    acilisGidiyor = false;
  }
}

const DURUM_ESKI_MS = 5 * 60_000;
let durumT = 0;
let durumZ = 0;
let yanitsiz = 0;
let abonelikBakildi = false;

/** Sunucudaki durumu okur. Yanıt gelmezse uygulama öndeyken aralıklarla kendiliğinden yeniden dener. */
export async function durumYenile(yokla = false) {
  const d = await durumGetir(kayit.cihaz, yokla);
  clearTimeout(durumZ);
  ui.cevrimdisi = !d;
  if (!d) {
    durumZ = window.setTimeout(() => {
      if (!document.hidden && !okuma.etkin) void durumYenile();
    }, yanitsiz++ ? 30_000 : 3000);
    return;
  }
  yanitsiz = 0;
  durumT = Date.now();
  Object.assign(durum, d);
  if (!abonelikBakildi) {
    abonelikBakildi = true;
    void abonelikTazele();
  }
}

/** İlk açılışta doğum bilgisi sonraya bırakıldı: kahve, tarot ve öteki okumalar onsuz da yapılır. */
export function dogumSonra() {
  kayit.dogumSonra = true;
  kaydet();
  donusYap();
}

/** Mağazada etkin abonelik var ama sunucu bilmiyorsa (yenilenme bildirimi gecikti) yeniden okutur. */
async function abonelikTazele() {
  if (aboneMi() || !satisMumkun()) return;
  if (!(await magaza.hazirla(durum.rc?.[PLATFORM as "ios" | "android"], kayit.cihaz))) return;
  if (await magaza.magazadaEtkin()) await durumYenile(true);
}

// ---------- abonelik ----------
export async function planBekle(durumYaz: (m: string) => void, dakikaMi = false): Promise<boolean> {
  // Mağaza onayından sonra sunucu planı RevenueCat'ten okur; kayıt birkaç saniyede düşer.
  const once = durum.kalan_sn ?? 0;
  for (let i = 0; i < 12; i++) {
    await durumYenile(true);
    if (dakikaMi ? (durum.kalan_sn ?? 0) > once : aboneMi()) {
      bildir(dakikaMi ? t("Minutes added. Enjoy your reading!") : t("{0} is active. Welcome!", planAdi(durum.plan)));
      // Kişi beklerken başka ekrana (ya da bir okumaya) geçtiyse yerinde kalır.
      if (ui.ekran === "abonelik") donusYap();
      else if (ui.panel === "dakika") ui.panel = null;
      return true;
    }
    await bekle(2500);
  }
  durumYaz(t("Payment received. It can take a few minutes to show up; if it doesn't, tap Restore purchases."));
  return false;
}

export async function abonelikYonet() {
  disAc(await magaza.yonetimAdresi());
}

// ---------- mağaza incelemesi ----------
/** Google Play incelemecisinin kod girişi: Android'de (ve yerel denemede); iPhone'da yok (Apple 3.1.1). */
export const incelemeGirisi = () => PLATFORM !== "ios" && !bolgeKapali();
/** Kapalı bölge ekranında da inceleme kodu girilebilir (Android; Play erişimi konumdan bağımsız ister, sunucu ayarı karar verir). */
export const kapaliIncelemeGirisi = () => PLATFORM === "android";

export async function incelemeKoduGir(kod: string): Promise<{ ok: boolean; neden?: string }> {
  const r = await incelemeKoduGonder(kayit.cihaz, kod);
  if (!r.ok) {
    const neden =
      r.kod === "yanlis" ? t("That code didn't work. Check it and try again.")
      : r.kod === "cok" ? t("Too many tries. Please try again tomorrow.")
      : r.kod === "ag" ? r.neden
      : t("Review access isn't available right now.");
    return { ok: false, neden };
  }
  const { ok: _ok, kod: _kod, neden: _neden, ...d } = r;
  Object.assign(durum, d);
  bildir(bolgeKapali() ? t("Review access is on, but Mantia stays closed in this region.") : t("Review access is on. Mantia Pro is unlocked on this phone."), 5000);
  return { ok: true };
}

// ---------- veriler ----------
export async function verileriSil() {
  await sunucudaSil(kayit.cihaz);
  hatirlatmalariIptal(defter());
  const yeni = yereliSil(kayit.cihaz, kayit.acilisGun);
  for (const a of Object.keys(kayit) as (keyof Kayit)[]) if (!(a in yeni)) delete kayit[a];
  void planBildirimleriIptal();
  void gokBildirimleriIptal();
  void geciciDosyaSil(YEDEK_DOSYASI);
  yasUnut();
  Object.assign(kayit, yeni);
  okuma.sonuc = null;
  onbellek = null;
  yarimNot.metin = null;
  kaydirmalar.clear();
  sonNotlar.length = 0;
  ui.sekme = "oku";
  ui.onayAdim = 1;
  git("kurulum");
  ui.donus = null;
  bildir(t("Your birth details, people, journal and photos were deleted."));
}

// ---------- dil ----------
/** Dil değişince uygulama yeniden açılır (sözlük ve tarih biçimleri baştan yüklenir). */
export function dilDegistir(kod: string) {
  if (kod === dil()) return;
  kayit.ayar.dil = kod;
  kaydet();
  location.reload();
}

/** Burç kimliği → ekrandaki ad. */
export const isaretAdi = (i: string) => t(i.charAt(0).toUpperCase() + i.slice(1));
export { ISARETLER };

// Yerel denemede (vite dev) ekran betikleri durumu buradan sürer; mağaza paketinde yoktur.
if (import.meta.env.DEV && typeof window !== "undefined") (window as unknown as { __mantia: unknown }).__mantia = { okuma, ui, kayit, durum, git, geri, hazirlikAc, okumaBaslat, profilKaydet, durumYenile, anGuncelle };
