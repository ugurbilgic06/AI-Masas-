// Uygulama durumu: kayıt, sunucu durumu, projeler, hangi ekranın açık olduğu ve etkin ders.
// Ekranlar buradaki durumu okur ve eylemleri çağırır.

import { tick } from "svelte";
import { ICERIK_DILI, INGILIZCE, MARKA, seviyeAdi, t, tn } from "./dil";
import { kareAl, kareSil, kareYaz, kayitYaz, kayitYukle, projeOnbellek, projeOnbellekYaz, vitrinOnbellek, vitrinOnbellekYaz, yereliSil, type Ilerleme, type Kayit } from "./depo";
import { davetGetir, davetGonder, desenOkut, desenSunucudaSil, durumGetir, ilkDurum, projelerGetir, sunucudaSil, vitrinGetir, type Davet, type Durum } from "./api";
import { jpegHazirla } from "./gorsel";
import { PLATFORM, SUNUCU } from "./ortam";
import * as magaza from "./magaza";
import { bildirimIzni, bildirimVar, disAc, durumCubugu, geriTusu, gorselPaylas, hatirlatmaIptal, hatirlatmaKur, kucult, metinPaylas, titres } from "./platform";
import { bekle, hatirlatmaZamani } from "./yardimci";
import { Ders, type Sonuc } from "../ders/motor.svelte";
import { SERBEST, yeniMi, type Proje } from "../icerik/tipler";
import { vitrinCoz, type AtolyeTanimi, type Vitrin } from "../icerik/vitrin";
import yedekTr from "../../../web/projeler.json";
import atolyeTanimlari from "../../../web/atolyeler.json";
import yedekUs from "../../../global/icerik/projeler.en-US.json";
import yedekGb from "../../../global/icerik/projeler.en-GB.json";

export type Ekran = "masa" | "katalog" | "proje" | "ders" | "son" | "abonelik" | "desen";
/** Katalog ekranında ne listelenir: bütün projeler, bir kategori ya da vitrindeki bir raf. */
export type KatalogSecimi = { tur: "tum" } | { tur: "kategori"; id: string } | { tur: "raf"; id: string };
export type Panel = "hesap" | "bildir" | "adimlar" | "paylas" | "davet" | null;

export const kayit: Kayit = $state(kayitYukle());
export const durum: Durum = $state(ilkDurum());
export const icerik = $state({ projeler: [] as Proje[], vitrin: null as Vitrin | null });
export const ui = $state({
  ekran: "masa" as Ekran,
  proje: null as Proje | null,
  panel: null as Panel,
  bildirim: "",
  yuklendi: false,
  katalog: { tur: "tum" } as KatalogSecimi,
  /** Proje ekranından geri dönülecek ekran (katalogdan açıldıysa katalog). */
  donus: "masa" as Ekran,
});
export const ders = $state({ etkin: null as Ders | null, sonuc: null as Sonuc | null, proje: null as Proje | null });
/** Arkadaş daveti (sunucu kapalıysa acik: false ve hiçbir yerde görünmez). */
export const davet: Davet = $state({ acik: false });
/** Paylaşım kartı açıkken hangi proje ve hangi fotoğraf (dersin son karesi) */
export const paylasim = $state({ proje: null as Proje | null, kare: null as string | null });

/** "Hocayı bildir" için hocanın son ekran notları (yalnız bellekte). */
export const sonNotlar: { t: number; adim: number | null; metin: string }[] = [];

export const kaydet = () => kayitYaz($state.snapshot(kayit) as Kayit);

/** Paketteki atölye tanımından ana sayfa (ilk açılış çevrimdışıysa). Koşullar Türkçe katalogla çözülür. */
function yerelVitrin(): Vitrin {
  const at = (atolyeTanimlari as { atolyeler: AtolyeTanimi[] }).atolyeler.find((a) => a.id === "orgu")!;
  return vitrinCoz(at, (yedekTr as { projeler: Proje[] }).projeler, INGILIZCE);
}

const BOS: Ilerleme = Object.freeze({ adim: 0, tamam: [] }) as Ilerleme;
/** Okuma için (ekranlarda): kayıt yoksa boş ilerleme döner, kayda yazmaz. */
export const ilerlemeOku = (id: string): Ilerleme => kayit.ilerleme[id] ?? BOS;
/** Yazma için (eylemlerde): yoksa oluşturur. */
function ilerlemeAl(id: string): Ilerleme {
  kayit.ilerleme[id] ??= { adim: 0, tamam: [] };
  return kayit.ilerleme[id];
}

export const aboneMi = () => !!durum.plan && durum.plan !== "ucretsiz";
export const satisMumkun = () => !!(durum.satis && magaza.magazaVar() && durum.rc?.[PLATFORM as "ios" | "android"]);
/** Ek dakika paketi satılabilir mi: satış açık ve sunucu paket haritasını gönderiyor (0.9.0). */
export const ekSatisMumkun = () => satisMumkun() && !!durum.paketler && Object.keys(durum.paketler).length > 0;
/** Ek dakika bakiyesi (dk), yoksa 0. */
export const ekDkKalan = () => Math.floor((durum.paket_sn ?? 0) / 60);
export const planAdi = (p?: string) => (p === "usta" ? t("Usta") : p === "hoca" ? t("Hoca") : t("Ücretsiz"));

// ---------- proje durumu (ekranlar için) ----------
export const projeBitti = (p: Proje) => ilerlemeOku(p.id).tamam.length >= p.adimlar.length;
export function projeBasladi(p: Proje) {
  const il = ilerlemeOku(p.id);
  return il.tamam.length > 0 || il.adim > 0 || !!il.son;
}

/** Proje satırının ve kartının kısa bilgisi: bitti, yarım ya da süre ve seviye. */
export function projeMeta(p: Proje, adimSayisi = true): string {
  const n = p.adimlar.length;
  if (projeBitti(p)) return t("BİTTİ");
  if (projeBasladi(p)) return adimSayisi ? t("{tamam}/{n} ADIM · YARIM", { tamam: ilerlemeOku(p.id).tamam.length, n }) : t("{tamam}/{n} ADIM", { tamam: ilerlemeOku(p.id).tamam.length, n });
  return [adimSayisi && yeniMi(p) ? t("YENİ") : "", adimSayisi ? tn(n, "{n} ADIM") : "", p.sure_dk ? t("{n} DK", { n: p.sure_dk }) : "", seviyeAdi(p.seviye)].filter(Boolean).join(" · ");
}

let bildirimZ = 0;
export function bildir(metin: string, ms = 3500) {
  ui.bildirim = metin;
  clearTimeout(bildirimZ);
  bildirimZ = window.setTimeout(() => (ui.bildirim = ""), ms);
}

// ---------- gezinti ----------
/** Masa ve katalogda kalınan yer: geri dönünce aynı yere kaydırılır. */
const kaydirma: Partial<Record<Ekran, number>> = {};

export function git(ekran: Ekran, proje: Proje | null = ui.proje, geriDonus = false) {
  if (ui.ekran === "masa" || ui.ekran === "katalog") kaydirma[ui.ekran] = window.scrollY;
  if (ekran === "proje" && ui.ekran !== "proje") ui.donus = ui.ekran === "katalog" ? "katalog" : "masa";
  ui.panel = null;
  ui.proje = proje;
  ui.ekran = ekran;
  durumCubugu(ekran === "ders");
  window.scrollTo(0, 0);
  const y = geriDonus ? (kaydirma[ekran] ?? 0) : 0;
  if (y > 0) void tick().then(() => window.scrollTo(0, y));
}

export function katalogAc(secim: KatalogSecimi) {
  ui.katalog = secim;
  git("katalog", null);
}

export function panelAc(p: Panel) {
  ui.panel = p;
}

/** Android geri tuşu ve ekranlardaki geri düğmesi. */
export function geri() {
  if (ui.panel) return void (ui.panel = ui.panel === "bildir" && ders.etkin ? "adimlar" : null);
  if (ui.ekran === "ders" && ders.etkin) return ders.etkin.bitir(null, "kullanici");
  if (ui.ekran === "abonelik") return git(ders.sonuc ? "son" : "masa");
  if (ui.ekran === "proje" && ui.donus === "katalog") return git("katalog", null, true);
  if (ui.ekran === "proje" || ui.ekran === "katalog") return git("masa", null, true);
  if (ui.ekran !== "masa") return git("masa");
  kucult();
}

// ---------- paylaşım ----------
/** Proje kartını açar. Fotoğraf olarak dersin son karesi; kullanıcı başka fotoğraf seçebilir. */
export function paylasimAc(p: Proje, kare?: string | null) {
  paylasim.proje = p;
  paylasim.kare = kare ?? kareAl(p.id);
  panelAc("paylas");
}

/** Kartla birlikte giden yazı (WhatsApp ve mesajlarda görünür; tanıtım bağlantısı "paylas" koduyla sayılır). */
export function paylasimMetni(p: Proje, bitti: boolean): string {
  const adres = `https://${SUNUCU}/i/paylas${INGILIZCE ? "?dil=en" : ""}`;
  return bitti
    ? t("Bitirdim: {proje}. Canlı örgü ve tığ hocam Atölyem ile: {adres}", { proje: p.baslik, adres })
    : t("{proje} üzerinde çalışıyorum. Canlı örgü ve tığ hocam Atölyem ile: {adres}", { proje: p.baslik, adres });
}

export async function kartPaylas(gorsel: Blob, p: Proje, bitti: boolean) {
  const sonuc = await gorselPaylas(gorsel, `${INGILIZCE ? "my-workshop" : "atolyem"}-${p.id}.jpg`, paylasimMetni(p, bitti));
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
    bildir(t("Davet ödülün geldi: +{n} dk canlı ders.", { n: davetDk() }), 5000);
    void durumYenile();
  }
}

export function davetMetni(): string {
  const dk = davetDk();
  const esik = Math.max(1, Math.round((davet.esik_sn ?? 120) / 60));
  return t(
    "Atölyem'de canlı örgü ve tığ hocası var: kameranı açıyorsun, işine bakıp sesle adım adım anlatıyor. Uygulamada Hesap > Davet kodum var kısmına {kod} yaz; ilk {esik} dakikandan sonra ikimize de {dk}'ar dakika eklenir. {adres}",
    { kod: davet.kod ?? "", esik, dk, adres: `https://${SUNUCU}/i/davet${INGILIZCE ? "?dil=en" : ""}` },
  );
}

export async function davetPaylas() {
  if (!davet.kod) return;
  const s = await metinPaylas(davetMetni());
  if (s === "kopyalandi") bildir(t("Davet yazısı kopyalandı. İstediğin yere yapıştırabilirsin."));
  else if (s === "olmadi") bildir(t("Paylaşılamadı. Kodunu elle yazabilirsin: {kod}", { kod: davet.kod }), 5000);
}

/** Davet kodunu kullanır; sonuç yazısı panelde gösterilir. */
export async function davetKullan(kod: string): Promise<{ ok: boolean; mesaj: string }> {
  const r = await davetGonder(kayit.cihaz, kod);
  if (!r) return { ok: false, mesaj: t("Bağlanılamadı. İnternetini kontrol edip tekrar dener misin?") };
  const { ok, neden, verildi, ...d } = r;
  if (d.acik !== undefined) Object.assign(davet, d);
  if (!ok) return { ok: false, mesaj: neden || t("Kod kullanılamadı.") };
  titres("basari");
  if (verildi) {
    kayit.davet_odul = odulSayisi(davet);
    kaydet();
    void durumYenile();
    return { ok: true, mesaj: t("Kod kabul edildi. İkinize de {n} dakika eklendi.", { n: davetDk() }) };
  }
  const esikDk = Math.max(1, Math.round((davet.esik_sn ?? 120) / 60));
  return { ok: true, mesaj: t("Kod kabul edildi. {esik} dakika ders yapınca ikinize de {n} dakika eklenecek.", { esik: esikDk, n: davetDk() }) };
}

// ---------- açılış ----------
export async function baslat() {
  const yedek = ICERIK_DILI === "en-GB" ? yedekGb : ICERIK_DILI === "en-US" ? yedekUs : yedekTr;
  icerik.projeler = projeOnbellek() ?? (yedek as { projeler: Proje[] }).projeler;
  icerik.vitrin = vitrinOnbellek() ?? yerelVitrin();
  geriTusu(geri);
  document.addEventListener("visibilitychange", () => ders.etkin?.gorunurluk(document.hidden));
  const [p, v] = await Promise.all([projelerGetir(), vitrinGetir(), durumYenile(), davetYenile()]);
  if (p) {
    icerik.projeler = p;
    projeOnbellekYaz(p);
  }
  if (v) {
    icerik.vitrin = v;
    vitrinOnbellekYaz(v);
  }
  ui.yuklendi = true;
  void abonelikTazele();
}

export async function durumYenile(yokla = false) {
  const d = await durumGetir(kayit.cihaz, yokla);
  if (d) Object.assign(durum, d);
}

/** Mağazada etkin abonelik var ama sunucu bilmiyorsa (yenilenme bildirimi gecikti) yeniden okutur. */
async function abonelikTazele() {
  if (aboneMi() || !satisMumkun()) return;
  if (!(await magaza.hazirla(durum.rc?.[PLATFORM as "ios" | "android"], kayit.cihaz))) return;
  if (await magaza.magazadaEtkin()) await durumYenile(true);
}

/** Rıza metninin sürümü. 2: yalnız 18 yaş üstü (Google Gemini şartı); daha eski rıza ilk açılışta yeniden sorulur. */
export const ONAY_SURUMU = 2;
export const onayGecerli = () => (kayit.onay?.surum ?? 0) >= ONAY_SURUMU;

export function onayVer() {
  kayit.onay = { t: Date.now(), surum: ONAY_SURUMU };
  kaydet();
  window.scrollTo(0, 0);
}

// ---------- ders ----------
export function projeBul(id?: string | null) {
  return icerik.projeler.find((p) => p.id === id) ?? desenler().find((p) => p.id === id) ?? null;
}

// ---------- kendi desenin ----------
/** Desen okuma sunucuda açık mı (hak bitmiş olsa da giriş görünür; ekran planı anlatır). */
export const desenAcik = () => !!durum.desen?.acik;
export const desenOnayli = () => !!kayit.desen_onay;
export function desenOnayVer() {
  kayit.desen_onay = Date.now();
  kaydet();
}
/** Kendi desenlerin, en yenisi başta. */
export const desenler = (): Proje[] => kayit.desenler ?? [];

export type DesenOkuma = { ok: true; proje: Proje; belirsiz: string[] } | { ok: false; kod: string; neden: string };

/** Seçilen fotoğrafları telefonda küçültür, okutur; başarılıysa deseni "Kendi işin"e kaydeder. */
export async function desenOku(dosyalar: Blob[]): Promise<DesenOkuma> {
  let gorseller: string[];
  let kapak: string | null = null;
  try {
    gorseller = await Promise.all(dosyalar.slice(0, 3).map((f) => jpegHazirla(f, 1600, 0.85)));
    kapak = await jpegHazirla(dosyalar[0], 480, 0.8).catch(() => null);
  } catch {
    return { ok: false, kod: "gorsel", neden: t("Fotoğraflardan biri açılamadı. Başka bir fotoğraf seçer misin?") };
  }
  const r = await desenOkut(kayit.cihaz, gorseller);
  if (r.hak) durum.desen = r.hak;
  if (!r.ok || !r.proje) return { ok: false, kod: r.kod ?? "sunucu", neden: r.neden ?? t("Desen okunamadı. Bir daha dener misin?") };
  const p: Proje = { ...r.proje, desen: true };
  kayit.desenler = [p, ...desenler().filter((x) => x.id !== p.id)];
  kaydet();
  // Listede deseni tanıtan kapak: ilk dersten sonra yerini işinin son karesi alır.
  if (kapak) kareYaz(p.id, kapak);
  titres("basari");
  return { ok: true, proje: p, belirsiz: r.belirsiz ?? [] };
}

/** Deseni telefondan ve sunucudan siler; ilerlemesi de gider. */
export function desenKaldir(p: Proje) {
  kayit.desenler = desenler().filter((x) => x.id !== p.id);
  delete kayit.ilerleme[p.id];
  if (kayit.son_proje === p.id) delete kayit.son_proje;
  kaydet();
  kareSil(p.id);
  void desenSunucudaSil(kayit.cihaz, p.id);
  git("masa", null);
  bildir(t("Desen silindi."));
}

/** Dokunuşun içinde çağrılır (iOS sesi ancak böyle açar). */
export function dersBaslat(p: Proje) {
  if (ders.etkin) return;
  ders.proje = p;
  if (durum.kalan_sn != null && durum.kalan_sn < 15) {
    ders.sonuc = { kod: "kota", neden: null, sureDk: 0, ilerlenen: 0, projeBitti: false, kare: null, sonNot: null };
    return git("son", p);
  }
  if (p.id === SERBEST) kayit.ilerleme[SERBEST] = { adim: 0, tamam: [] }; // her serbest ders baştan
  const il = ilerlemeAl(p.id);
  kayit.son_proje = p.id;
  kaydet();
  // Ders sürerken hatırlatma gelmesin; ders bitince yenisi kurulur.
  if (kayit.hatirlatma) void hatirlatmaIptal();
  const d = new Ders(p, {
    cihaz: kayit.cihaz,
    ayar: kayit.ayar,
    ilerleme: il,
    kalanSn: durum.kalan_sn ?? durum.hak_sn ?? 600,
    kaydet,
    bitti: dersBitti,
    notEkle: (metin, adim) => {
      sonNotlar.push({ t: Date.now(), adim, metin });
      if (sonNotlar.length > 10) sonNotlar.shift();
    },
  });
  d.sesiAc();
  ders.sonuc = null;
  ders.etkin = d;
  git("ders", p);
}

function dersBitti(s: Sonuc) {
  const p = ders.proje;
  const d = ders.etkin;
  if (s.kare && p) kareYaz(p.id, s.kare);
  // Sunucunun kesin sayısı birazdan gelir; o zamana dek masada eski süre görünmesin.
  if (s.kod === "kota") durum.kalan_sn = 0;
  else if (d && durum.kalan_sn != null) durum.kalan_sn = Math.min(durum.kalan_sn, Math.round(d.kalan));
  ders.etkin = null;
  ders.sonuc = s;
  git("son", p);
  if (kayit.hatirlatma) void hatirlatmaGuncelle(p);
  window.setTimeout(() => {
    void durumYenile();
    // Davetli eşiği bu derste geçtiyse ödül sunucuda verilmiştir.
    if (davet.girdigi === "bekliyor") void davetYenile();
  }, 1500);
}

// ---------- hatırlatma ----------
/** Telefonda bildirim kurulabiliyor mu (mağaza uygulaması). Tarayıcıda yok. */
export const hatirlatmaMumkun = () => bildirimVar();

/** Ders sonunda bir kez sorulur: telefon destekliyorsa, henüz sorulmadıysa ve proje yarımsa. */
export const hatirlatmaSor = (p: Proje | null) => hatirlatmaMumkun() && kayit.hatirlatma === undefined && !!hatirlatilacak(p);

/** Hatırlatılacak proje: başlanmış, bitmemiş, serbest ders değil. */
function hatirlatilacak(p: Proje | null): Proje | null {
  if (!p || p.id === SERBEST) return null;
  const il = ilerlemeOku(p.id);
  return il.tamam.length < p.adimlar.length ? p : null;
}

/** Yarım kalan proje için ertesi güne bildirim kurar; proje bittiyse bekleyeni kaldırır. Kurulan saati döndürür. */
export async function hatirlatmaGuncelle(p: Proje | null): Promise<Date | null> {
  const h = hatirlatilacak(p);
  if (!h) {
    await hatirlatmaIptal();
    return null;
  }
  const kalan = h.adimlar.length - ilerlemeOku(h.id).tamam.length;
  const zaman = hatirlatmaZamani(new Date());
  const ok = await hatirlatmaKur(zaman, MARKA, tn(kalan, "{proje} yarım kaldı: {n} adım daha. Kaldığın yerden devam etmek için dokun.", { proje: h.baslik }));
  return ok ? zaman : null;
}

/** Kullanıcı ders sonunda "Gerek yok" dedi: bir daha sorulmaz, Hesap'tan açılabilir. */
export function hatirlatmaIstemedi() {
  kayit.hatirlatma = false;
  kaydet();
}

/** Kullanıcı hatırlatmayı açtı: izin ister, verilirse son yarım proje için kurar. */
export async function hatirlatmaAc(p: Proje | null): Promise<{ izin: boolean; zaman: Date | null }> {
  const izin = await bildirimIzni();
  kayit.hatirlatma = izin;
  kaydet();
  if (!izin) return { izin, zaman: null };
  return { izin, zaman: await hatirlatmaGuncelle(p ?? projeBul(kayit.son_proje)) };
}

export async function hatirlatmaKapat() {
  kayit.hatirlatma = false;
  kaydet();
  await hatirlatmaIptal();
}

/** Projenin kalan süresi (dakika): adımların eşit sürdüğü varsayımıyla. */
export function kalanDk(p: Proje): number {
  const il = ilerlemeOku(p.id);
  const n = p.adimlar.length || 1;
  return Math.max(5, Math.round(((p.sure_dk || 0) * (n - il.tamam.length)) / n / 5) * 5);
}

export function ilerlemeSifirla(p: Proje) {
  kayit.ilerleme[p.id] = { adim: 0, tamam: [] };
  kaydet();
}

// ---------- abonelik ----------
export async function planBekle(durumYaz: (m: string) => void): Promise<boolean> {
  // Mağaza onayından sonra sunucu planı RevenueCat'ten okur; kayıt birkaç saniyede düşer.
  for (let i = 0; i < 12; i++) {
    await durumYenile(true);
    if (aboneMi()) {
      bildir(t("{plan} aboneliğin etkin. İyi çalışmalar!", { plan: planAdi(durum.plan) }));
      git("masa");
      return true;
    }
    await bekle(2500);
  }
  durumYaz(t("Ödemen alındı, abonelik birkaç dakika içinde görünür. Görünmezse Satın alımları geri yükle'ye dokun."));
  return false;
}

/** Ek dakika alındıktan sonra sunucu satın almayı RevenueCat'ten okur; bakiye artınca döner. */
export async function ekBekle(onceki: number, durumYaz: (m: string) => void): Promise<boolean> {
  for (let i = 0; i < 12; i++) {
    await durumYenile(true);
    const yeni = durum.paket_sn ?? 0;
    if (yeni > onceki) {
      bildir(tn(Math.round((yeni - onceki) / 60), "{n} dakika eklendi. İyi çalışmalar!"));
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
  await sunucudaSil(kayit.cihaz);
  const yeni = yereliSil(kayit.cihaz);
  delete kayit.onay;
  delete kayit.son_proje;
  delete kayit.hatirlatma;
  delete kayit.desenler;
  delete kayit.desen_onay;
  void hatirlatmaIptal();
  Object.assign(kayit, yeni);
  ders.sonuc = null;
  git("masa", null);
  bildir(desenVardi ? t("Ders geçmişin, ilerlemen, desenlerin ve fotoğrafların silindi.") : t("Ders geçmişin, ilerlemen ve fotoğrafların silindi."));
}
