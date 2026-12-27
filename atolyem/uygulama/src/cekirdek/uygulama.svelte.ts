// Uygulama durumu: kayıt, sunucu durumu, projeler, hangi ekranın açık olduğu ve etkin ders.
// Ekranlar buradaki durumu okur ve eylemleri çağırır.

import { tick } from "svelte";
import { ICERIK_DILI, INGILIZCE, MARKA, seviyeAdi, t, tn } from "./dil";
import { akisOnbellek, akisOnbellekYaz, kareAl, kareSil, kareYaz, kayitYaz, kayitYukle, projeOnbellek, projeOnbellekYaz, vitrinOnbellek, vitrinOnbellekYaz, yereliSil, type AlimIzi, type Ilerleme, type Kayit } from "./depo";
import { adimBildir, adimSay, akisGetir, davetGetir, davetGonder, desenOkut, desenSunucudaSil, durumGetir, fotoOkut, ilkDurum, kalipKaydet, pikselKaydet, projelerGetir, sunucudaSil, vitrinGetir, type AkisKarti, type Davet, type DesenSonucu, type Durum } from "./api";
import { jpegHazirla } from "./gorsel";
import { DONUS_MS, hafizaOku, hafizaSil, hafizaYaz } from "./hafiza";
import type { KalipOzeti } from "../icerik/kalip";
import { PLATFORM, SUNUCU } from "./ortam";
import * as magaza from "./magaza";
import { bildirimIzni, bildirimVar, disAc, geriTusu, gorselPaylas, hatirlatmaIptal, hatirlatmaKur, kucult, metinPaylas, uyanikken } from "./platform";
import { bekle, hatirlatmaZamani } from "./yardimci";
import { Ders, type Sonuc } from "../ders/motor.svelte";
import { SERBEST, atolyesi, desenMi, yeniMi, type Piksel, type Proje, type ProjeKalibi } from "../icerik/tipler";
import { usYazim } from "../icerik/yazim";
import { vitrinCoz, type AtolyeDosyasi, type AtolyeOzet, type AtolyeTanimi, type NeOzet, type Vitrin } from "../icerik/vitrin";
import yedekTr from "../../../web/projeler.json";
import atolyeTanimlari from "../../../web/atolyeler.json";
import yedekUs from "../../../global/icerik/projeler.en-US.json";
import yedekGb from "../../../global/icerik/projeler.en-GB.json";
import nakisTr from "../../../web/atolyeler/nakis.json";
import nakisEn from "../../../web/atolyeler/nakis.en.json";
import boncukTr from "../../../web/atolyeler/boncuk.json";
import boncukEn from "../../../web/atolyeler/boncuk.en.json";
import kilTr from "../../../web/atolyeler/kil.json";
import kilEn from "../../../web/atolyeler/kil.en.json";
import akisDosyasi from "../../../web/akis.json";

/** 2.0: dört sekme (kesfet, atolyeler, fotograf, projelerim); masa = bir atölyenin sayfası. */
export type Ekran = "kesfet" | "atolyeler" | "projelerim" | "fotograf" | "masa" | "katalog" | "proje" | "ders" | "son" | "abonelik" | "desen" | "onay" | "kalip";
export type Sekme = "kesfet" | "atolyeler" | "fotograf" | "projelerim";
/** Katalog ekranında ne listelenir: atölyenin bütün projeleri, bir kategorisi, bir rafı ya da atölyeler arası bir "ne". */
export type KatalogSecimi = { tur: "tum" } | { tur: "kategori"; id: string } | { tur: "raf"; id: string } | { tur: "ne"; id: string };
export type Panel = "hesap" | "bildir" | "adimlar" | "malzemeler" | "paylas" | "davet" | null;

export const kayit: Kayit = $state(kayitYukle());
export const durum: Durum = $state(ilkDurum());
export const icerik = $state({
  /** Örgü ve tığ kataloğu (1.x'teki adıyla). */
  projeler: [] as Proje[],
  /** Örgünün vitrini; 2.0'da atölye listesi, "ne" ve "yakında" da burada gelir. */
  vitrin: null as Vitrin | null,
  /** 2.0: diğer atölyelerin katalogları (projelere atolye alanı eklenmiş) ve vitrinleri. */
  kataloglar: {} as Record<string, Proje[]>,
  vitrinler: {} as Record<string, Vitrin>,
  akis: [] as AkisKarti[],
});
export const ui = $state({
  ekran: "kesfet" as Ekran,
  proje: null as Proje | null,
  panel: null as Panel,
  bildirim: "",
  yuklendi: false,
  katalog: { tur: "tum" } as KatalogSecimi,
  /** Açık atölye sayfası (masa) ve kataloğun atölyesi. */
  atolye: "orgu",
  /** Fotoğraftan yap ekranında seçili atölye (null: otomatik). */
  fotoAtolye: null as string | null,
  /** 2.1 Ölçüden kalıp ekranında açılacak kalıp; kendi kalıp projesinden açılınca ölçüleri de gelir. */
  kalip: null as ProjeKalibi | null,
});
export const ders = $state({ etkin: null as Ders | null, sonuc: null as Sonuc | null, proje: null as Proje | null });
/** Arkadaş daveti (sunucu kapalıysa acik: false ve hiçbir yerde görünmez). */
export const davet: Davet = $state({ acik: false });
/** Paylaşım kartı açıkken hangi proje ve hangi fotoğraf (dersin son karesi) */
export const paylasim = $state({ proje: null as Proje | null, kare: null as string | null });

/** "Hocayı bildir" için hocanın son ekran notları (yalnız bellekte). */
export const sonNotlar: { t: number; adim: number | null; metin: string }[] = [];

export const kaydet = () => kayitYaz($state.snapshot(kayit) as Kayit);

const DOSYA = atolyeTanimlari as AtolyeDosyasi;
/** Paketteki İngilizce metinler İngiliz yazımıyladır; ABD'de sunucu yanıtıyla aynı görünsün. */
const yazim = <T>(v: T): T => (ICERIK_DILI === "en-US" ? usYazim(v) : v);
/** Paketteki kataloglar (ilk açılışta, sunucu yanıt verene kadar ya da internetsizken); sunucununki gelince yerini alır. */
const YEDEK_KATALOG: Record<string, { projeler: Proje[] }> = INGILIZCE
  ? { nakis: nakisEn, boncuk: boncukEn, kil: kilEn }
  : { nakis: nakisTr, boncuk: boncukTr, kil: kilTr };
const yedekKatalog = (id: string): Proje[] => yazim(YEDEK_KATALOG[id]?.projeler ?? []).map((p) => ({ ...p, atolye: id }));

/** Paketteki atölye tanımından vitrin (ilk açılış çevrimdışıysa). Koşullar Türkçe katalogla çözülür. */
function yerelVitrin(id = "orgu"): Vitrin | null {
  const at = DOSYA.atolyeler.find((a) => a.id === id);
  if (!at) return null;
  const tr: Record<string, { projeler: Proje[] }> = { orgu: yedekTr as { projeler: Proje[] }, nakis: nakisTr, boncuk: boncukTr, kil: kilTr };
  const katalog = tr[id]?.projeler ?? [];
  return yazim(vitrinCoz(at, katalog, INGILIZCE, Date.now(), DOSYA));
}

/** Paketteki akış: dil alanları burada seçilir (sunucudaki akisIstek ile aynı). */
function yerelAkis(): AkisKarti[] {
  type K = Record<string, string | undefined>;
  const sec = (k: K, ad: string) => (INGILIZCE ? k[ad + "_en"] : k[ad]) ?? null;
  return yazim((akisDosyasi as { kartlar: K[] }).kartlar ?? [])
    .map((k) => ({
      id: k.id ?? "",
      tur: k.tur === "kultur" ? ("kultur" as const) : ("akim" as const),
      atolye: k.atolye ?? "",
      proje: k.proje ?? "",
      platform: k.platform ?? null,
      etiket: k.etiket ?? null,
      bolge: sec(k, "bolge"),
      baslik: sec(k, "baslik") ?? "",
      metin: sec(k, "metin") ?? "",
      kaynak: sec(k, "kaynak"),
    }))
    .filter((k) => k.id && k.baslik && k.metin);
}

// ---------- atölyeler ----------
/** Görünen atölyeler: sunucunun listesi, yoksa paketteki açık atölyeler. Örgü her zaman ilk. */
export function atolyeler(): AtolyeOzet[] {
  const l = icerik.vitrin?.atolyeler?.length ? icerik.vitrin.atolyeler : (yerelVitrin()?.atolyeler ?? []);
  return l.length ? l : [{ id: "orgu", ad: t("Örgü ve tığ"), kisa: t("Örgü"), renk: null, aciklama: null, foto_dugme: null, kategoriler: [] }];
}
export const atolyeBilgi = (id: string): AtolyeOzet | null => atolyeler().find((a) => a.id === id) ?? null;
/** Atölyeler arası "ne yapılır" listesi (Giyim, Takı, Ev...). */
export const neler = (): NeOzet[] => (icerik.vitrin?.ne?.length ? icerik.vitrin.ne : (yerelVitrin()?.ne ?? []));
export const yakindakiler = () => (icerik.vitrin?.yakinda?.length ? icerik.vitrin.yakinda : (yerelVitrin()?.yakinda ?? []));

/** Atölyenin katalog projeleri (serbest ders hariç). */
export function atolyeProjeleri(id: string): Proje[] {
  const l = id === "orgu" ? icerik.projeler : (icerik.kataloglar[id] ?? []);
  return l.filter((p) => p.id !== SERBEST);
}
/** Görünen bütün atölyelerin katalog projeleri. */
export const tumProjeler = (): Proje[] => atolyeler().flatMap((a) => atolyeProjeleri(a.id));
export const atolyeVitrini = (id: string): Vitrin | null => (id === "orgu" ? icerik.vitrin : (icerik.vitrinler[id] ?? null));

/** "Ne yapılır" başlığındaki projeler: her atölyenin eşlenen kategorilerinden, tekrarsız. */
export function neProjeleri(n: NeOzet): Proje[] {
  const gorulen = new Set<string>();
  return n.kaynak
    .flatMap((k) => atolyeProjeleri(k.atolye).filter((p) => (p.kategori ?? []).includes(k.kategori)))
    .filter((p) => !gorulen.has(p.id) && !!gorulen.add(p.id));
}

/** Atölyenin rengi (projede renk yoksa). */
export const atolyeRengi = (id: string) => atolyeBilgi(id)?.renk ?? null;
/** Projenin atölyesinin adı, kısa ya da uzun. */
export const atolyeAdi = (p: Proje, kisa = false) => {
  const a = atolyeBilgi(atolyesi(p));
  return a ? (kisa ? a.kisa : a.ad) : "";
};

/** Keşfet akışı: projesi bu uygulamada bulunan kartlar. */
export const akisKartlari = () => icerik.akis.filter((k) => !!projeBul(k.proje));

// ---------- kaydedilenler ----------
export const kaydedildiMi = (id: string) => (kayit.kaydedilen ?? []).includes(id);
export function kaydetDegistir(p: Proje) {
  const l = kayit.kaydedilen ?? [];
  const var_ = l.includes(p.id);
  kayit.kaydedilen = var_ ? l.filter((x) => x !== p.id) : [p.id, ...l].slice(0, 200);
  kaydet();
  bildir(var_ ? t("Kaydedilenlerden çıkarıldı.") : t("Kaydedildi. Projelerim'de bulursun."));
}
export const kaydedilenler = (): Proje[] => (kayit.kaydedilen ?? []).map((id) => projeBul(id)).filter((p): p is Proje => !!p);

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

export const ilkKez = () => !Object.values(kayit.ilerleme).some((x) => x.son);
/** İlk açılışta tek, açık bir başlangıç: örgü atölyesinin en kolay ilk projesi. */
export const ilkProje = () => ilkKez() ? (atolyeProjeleri("orgu").find((p) => !projeBasladi(p)) ?? null) : null;

export function projeSuresi(dk?: number) {
  if (!dk) return "";
  if (dk < 60) return t("{n} dk", { n: dk });
  const saat = Math.floor(dk / 60);
  return dk % 60 ? t("{saat} sa {dk} dk", { saat, dk: dk % 60 }) : tn(saat, "{n} saat");
}

/** Proje satırının ve kartının kısa bilgisi: bitti, yarım ya da süre ve seviye. */
export function projeMeta(p: Proje, adimSayisi = true): string {
  const n = p.adimlar.length;
  if (projeBitti(p)) return t("BİTTİ");
  if (projeBasladi(p)) return adimSayisi ? t("{tamam}/{n} ADIM · YARIM", { tamam: ilerlemeOku(p.id).tamam.length, n }) : t("{tamam}/{n} ADIM", { tamam: ilerlemeOku(p.id).tamam.length, n });
  return [adimSayisi && yeniMi(p) ? t("YENİ") : "", adimSayisi ? tn(n, "{n} ADIM") : "", seviyeAdi(p.seviye), projeSuresi(p.sure_dk)].filter(Boolean).join(" · ");
}

let bildirimZ = 0;
export function bildir(metin: string, ms = 3500) {
  ui.bildirim = metin;
  clearTimeout(bildirimZ);
  bildirimZ = window.setTimeout(() => (ui.bildirim = ""), ms);
}

// ---------- gezinti ----------
// 2.0: sekmeler kök ekranlardır; sekmenin içinde açılan ekranlar yığına girer, geri yığından döner. Ders, ders sonu,
// abonelik ve onay akış ekranlarıdır: yığına girmez, bitince yığının tepesine (ya da sekmeye) dönülür.
type Konum = { ekran: Ekran; proje: Proje | null; atolye: string; katalog: KatalogSecimi; y: number };
const yigin: Konum[] = [];
const AKIS_EKRANI = new Set<Ekran>(["ders", "son", "abonelik", "onay"]);
export const SEKMELER: readonly Ekran[] = ["kesfet", "atolyeler", "fotograf", "projelerim"];
/** Sekmelerde kalınan yer: sekmeye dönünce aynı yere kaydırılır. */
const sekmeKaydirma: Partial<Record<Ekran, number>> = {};
/** Sekme çubuğunda hangi sekme yanar: yığının dibindeki sekme. */
export const sekme = $state({ aktif: "kesfet" as Sekme });

function yerlesTepe(y: number) {
  window.scrollTo(0, 0);
  if (y > 0) void tick().then(() => window.scrollTo(0, y));
}

export function git(ekran: Ekran, proje: Proje | null = ui.proje) {
  if (!AKIS_EKRANI.has(ui.ekran) && ui.ekran !== ekran) yigin.push({ ekran: ui.ekran, proje: ui.proje, atolye: ui.atolye, katalog: ui.katalog, y: window.scrollY });
  if (yigin.length > 30) yigin.shift();
  ui.panel = null;
  ui.proje = proje;
  ui.ekran = ekran;
  if (ekran === "proje") adimSay("proje");
  window.scrollTo(0, 0);
}

/** Sekme çubuğu: yığını boşaltır ve sekmenin köküne gider (aynı sekmeye dokununca başa kayar). */
export function sekmeAc(s: Sekme) {
  if (ui.ekran === s && !yigin.length) return window.scrollTo({ top: 0, behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  if ((SEKMELER as Ekran[]).includes(ui.ekran)) sekmeKaydirma[ui.ekran] = window.scrollY;
  yigin.length = 0;
  ders.sonuc = null;
  sekme.aktif = s;
  ui.panel = null;
  ui.proje = null;
  ui.ekran = s;
  yerlesTepe(s === "fotograf" ? 0 : (sekmeKaydirma[s] ?? 0));
}

/** Ders sonundan ya da bir akıştan ana sayfaya (Keşfet). */
export const anaSayfa = () => sekmeAc("kesfet");

export function atolyeAc(id: string) {
  git("masa", null);
  ui.atolye = id;
}

export function katalogAc(secim: KatalogSecimi, atolye = ui.atolye) {
  git("katalog", null);
  ui.atolye = atolye;
  ui.katalog = secim;
}

/** 2.1 Ölçüden kalıp: türü (ve kendi kalıp projesinden açılınca ölçüleri) seçili gelir; tür yoksa ekran seçtirir. */
export function kalipAc(kalip: ProjeKalibi | null = null) {
  git("kalip", null);
  ui.kalip = kalip;
}

/** Fotoğraftan yap: atölye sayfasından açılınca o atölye seçili gelir. */
export function fotografAc(atolye: string | null = null) {
  ui.fotoAtolye = atolye;
  if (atolye) git("fotograf", null);
  else sekmeAc("fotograf");
}

export function panelAc(p: Panel) {
  ui.panel = p;
}

/** Android geri tuşu ve ekranlardaki geri düğmesi. */
export function geri() {
  if (ui.panel) return void (ui.panel = ui.panel === "bildir" && ders.etkin ? "adimlar" : null);
  if (ui.ekran === "ders" && ders.etkin) return ders.etkin.bitir(null, "kullanici");
  if (ui.ekran === "abonelik" && ders.sonuc) return git("son", ders.proje);
  if (ui.ekran === "son") ders.sonuc = null;
  const k = yigin.pop();
  if (k) {
    ui.panel = null;
    ui.proje = k.proje;
    ui.atolye = k.atolye;
    ui.katalog = k.katalog;
    ui.ekran = k.ekran;
    return yerlesTepe(k.y);
  }
  if (ui.ekran !== "kesfet") return sekmeAc("kesfet");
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
    ? t("Bitirdim: {proje}. Canlı el işi hocam Atölyem ile: {adres}", { proje: p.baslik, adres })
    : t("{proje} üzerinde çalışıyorum. Canlı el işi hocam Atölyem ile: {adres}", { proje: p.baslik, adres });
}

export async function kartPaylas(gorsel: Blob, p: Proje, bitti: boolean) {
  const sonuc = await gorselPaylas(gorsel, `${INGILIZCE ? "my-workshop" : "atolyem"}-${p.id}.jpg`, paylasimMetni(p, bitti));
  if (sonuc === "paylasildi") {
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
    "Atölyem'de canlı el işi hocası var: kameranı açıyorsun, işine bakıp sesle adım adım anlatıyor. Uygulamada Hesap > Davet kodum var kısmına {kod} yaz; ilk {esik} dakikandan sonra ikimize de {dk}'ar dakika eklenir. {adres}",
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
  const ov = vitrinOnbellek();
  icerik.vitrin = ov?.atolyeler.length ? ov : yerelVitrin();
  for (const a of atolyeler()) if (a.id !== "orgu") atolyeYerel(a.id);
  icerik.akis = akisOnbellek() ?? yerelAkis();
  geriTusu(geri);
  document.addEventListener("visibilitychange", () => {
    ders.etkin?.gorunurluk(document.hidden);
    if (!document.hidden) void geriDonuldu();
  });
  // Android'de kamera izni verilmeyince "Fotoğraf çek" sessizce kapanır; MainActivity haber verir. Canlı dersin kendi iletisi var.
  window.addEventListener("kameraIzniYok", () => {
    if (!ders.etkin) bildir(t("Fotoğraf çekmek için kamera izni gerekiyor. Telefonun ayarlarından Atölyem'e izin verebilirsin."), 6000);
  });
  const [p, v, a] = await Promise.all([projelerGetir(), vitrinGetir(), akisGetir(), durumYenile(), davetYenile()]);
  if (p) {
    icerik.projeler = p;
    projeOnbellekYaz(p);
  }
  if (v) {
    icerik.vitrin = v;
    vitrinOnbellekYaz(v);
  }
  if (a?.length) {
    icerik.akis = a;
    akisOnbellekYaz(a);
  }
  // Diğer atölyeler: sunucunun listesindekiler birlikte yüklenir (biri gelmezse paketteki ya da son katalog kalır).
  await Promise.all(atolyeler().filter((x) => x.id !== "orgu").map((x) => atolyeYukle(x.id)));
  ui.yuklendi = true;
  void alimYokla().then(abonelikTazele);
}

/** Atölyenin son katalog ve vitrini (önbellek, yoksa paket). */
function atolyeYerel(id: string) {
  const k = projeOnbellek(id) ?? yedekKatalog(id);
  if (k.length) icerik.kataloglar[id] = k.map((p) => (p.atolye ? p : { ...p, atolye: id }));
  const v = vitrinOnbellek(id) ?? yerelVitrin(id);
  if (v) icerik.vitrinler[id] = v;
}

async function atolyeYukle(id: string) {
  if (!icerik.kataloglar[id]) atolyeYerel(id);
  const [p, v] = await Promise.all([projelerGetir(id), vitrinGetir(id)]);
  if (p) {
    const l = p.map((x) => ({ ...x, atolye: id }));
    icerik.kataloglar[id] = l;
    projeOnbellekYaz(l, id);
  }
  if (v) {
    icerik.vitrinler[id] = v;
    vitrinOnbellekYaz(v, id);
  }
}

let sonDurum = 0;

/** Süreyi ve planı sunucudan okur; yanıt gelmediyse false döner, eldeki durum kalır. */
export async function durumYenile(yokla = false): Promise<boolean> {
  const d = await durumGetir(kayit.cihaz, yokla, kayit.ilk_acilis === true);
  if (!d) return false;
  sonDurum = Date.now();
  // Yeni yanıtta gelmeyen isteğe bağlı alanlar önceki uyarıdan kalmasın.
  Object.assign(durum, { ag_dolu: false, ucretsiz_dolu: false, satin_alinca: false, adim_say: undefined }, d);
  if (ders.etkin?.kisaYol && !ders.etkin.basladi && sureBitti()) ders.etkin.bitir(null, "kullanici");
  // İlk açılış sunucuya ulaştı: sonraki isteklerde ilk=0.
  if (kayit.ilk_acilis) {
    delete kayit.ilk_acilis;
    kaydet();
  }
  if (aboneMi() && !kayit.abone_oldu) {
    kayit.abone_oldu = true;
    kaydet();
  }
  return true;
}

/** Mağazada etkin abonelik var ama sunucu bilmiyorsa (yenilenme bildirimi gecikti) yeniden okutur. Yalnız daha önce abone
 *  olunmuş telefonda: hiç abone olmayanın kimliği, abonelik ekranını açmadıkça RevenueCat'e gitmez. */
async function abonelikTazele() {
  if (aboneMi() || !kayit.abone_oldu || !satisMumkun()) return;
  if (!(await magaza.hazirla(durum.rc?.[PLATFORM as "ios" | "android"], kayit.cihaz))) return;
  if (await magaza.magazadaEtkin()) await durumYenile(true);
}

/** Uygulama arka plandan döndü: bellekte duran süre eskimiş olabilir (abonelik yenilendi, bekleyen ödeme onaylandı). */
async function geriDonuldu() {
  if (alimSuruyor || ders.etkin) return;
  // Uyarı varken gün ya da ağ değişmiş olabilir. Normal dönüşte 30 saniyelik sınır korunur.
  if (durum.servis && !durum.ag_dolu && !kayit.bekleyen_alim && Math.abs(Date.now() - sonDurum) < 30_000) return;
  if (kayit.bekleyen_alim) await alimYokla();
  else await durumYenile();
}

/** Rıza metninin sürümü. 2: yalnız 18 yaş üstü (Google Gemini şartı); 3: hoca hafızasının notu da rızada (2.0);
 *  4: Google'ın kötüye kullanım denetimi için 55 güne kadar saklaması rızada (2.0.1). Daha eski rıza yeniden sorulur.
 *  3.0: açılışta sorulmaz; ilk ders, desen okuma ve fotoğraftan tariften önce sorulur (Mirac 23 Ara 2026). */
export const ONAY_SURUMU = 4;
export const onayGecerli = () => (kayit.onay?.surum ?? 0) >= ONAY_SURUMU;

const sureBitti = () => durum.kalan_sn != null && durum.kalan_sn < 15;

/** Onaydan sonra sürdürülecek iş (ders başlatmak gibi). */
let onaySonrasi: (() => void) | null = null;

/** Yapay zekâya veri gönderen her işten önce: onay varsa iş hemen yapılır, yoksa onay ekranı açılır. */
export function onayIste(sonra?: () => void) {
  if (onayGecerli()) return void sonra?.();
  onaySonrasi = sonra ?? null;
  if (ui.ekran === "onay") return;
  adimSay("basla");
  git("onay");
}

/** "Kabul ediyorum": onayı saklar, gelinen ekrana döner ve bekleyen işi aynı dokunuşta sürdürür (iOS sesi ancak böyle açar). */
export function onayVer() {
  adimSay("onay");
  kayit.onay = { t: Date.now(), surum: ONAY_SURUMU };
  kaydet();
  const sonra = onaySonrasi;
  onaySonrasi = null;
  geri();
  sonra?.();
}

// ---------- ders ----------
export function projeBul(id?: string | null): Proje | null {
  if (!id) return null;
  const o = icerik.projeler.find((p) => p.id === id);
  if (o) return o;
  for (const l of Object.values(icerik.kataloglar)) {
    const p = l.find((x) => x.id === id);
    if (p) return p;
  }
  return desenler().find((p) => p.id === id) ?? null;
}

// ---------- kendi desenin ----------
/** Desen okuma sunucuda açık mı (hak bitmiş olsa da giriş görünür; ekran planı anlatır). */
export const desenAcik = () => !!durum.desen?.acik;
/** Fotoğraf rızası metninin sürümü. 2: Google'ın 55 güne kadar saklaması rızada (2.0.1); eski rıza yeniden sorulur. */
export const DESEN_ONAY_SURUMU = 2;
export const desenOnayli = () => !!kayit.desen_onay && (kayit.desen_onay_surum ?? 1) >= DESEN_ONAY_SURUMU;
export function desenOnayVer() {
  kayit.desen_onay = Date.now();
  kayit.desen_onay_surum = DESEN_ONAY_SURUMU;
  kaydet();
}
/** Kendi desenlerin, en yenisi başta. */
export const desenler = (): Proje[] => kayit.desenler ?? [];

export type DesenOkuma = { ok: true; proje: Proje; belirsiz: string[] } | { ok: false; kod: string; neden: string };

/** Seçilen fotoğrafları telefonda küçültür, okutur; başarılıysa deseni "Kendi işin"e kaydeder. */
export async function desenOku(dosyalar: Blob[]): Promise<DesenOkuma> {
  if (!onayGecerli()) return { ok: false, kod: "onay", neden: t("Devam etmek için açık rıza kutusunu işaretle.") };
  let gorseller: string[];
  let kapak: string | null = null;
  try {
    gorseller = await Promise.all(dosyalar.slice(0, 3).map((f) => jpegHazirla(f, 1600, 0.85)));
    kapak = await jpegHazirla(dosyalar[0], 480, 0.8).catch(() => null);
  } catch {
    return { ok: false, kod: "gorsel", neden: t("Fotoğraflardan biri açılamadı. Başka bir fotoğraf seçer misin?") };
  }
  const r = await uyanikken(desenOkut(kayit.cihaz, gorseller));
  if (r.hak) durum.desen = r.hak;
  if (!r.ok || !r.proje) return { ok: false, kod: r.kod ?? "sunucu", neden: r.neden ?? t("Desen okunamadı. Bir daha dener misin?") };
  const p: Proje = { ...r.proje, desen: true };
  // Listede deseni tanıtan kapak: ilk dersten sonra yerini işinin son karesi alır.
  desenEkle(p, kapak);
  return { ok: true, proje: p, belirsiz: r.belirsiz ?? [] };
}

/** Desen ya da fotoğraftan çıkan projeyi "Kendi desenlerim"e kaydeder (en yenisi başta). */
function desenEkle(p: Proje, kapak: string | null) {
  kayit.desenler = [p, ...desenler().filter((x) => x.id !== p.id)];
  kaydet();
  if (kapak) kareYaz(p.id, kapak);
}

export type FotoOkuma =
  | { ok: true; proje: Proje; emin: boolean; benzer: Proje[]; belirsiz: string[] }
  | { ok: false; kod: string; neden: string; benzer: Proje[] };

const benzerler = (r: DesenSonucu): Proje[] => (r.benzer ?? []).map((id) => projeBul(id)).filter((p): p is Proje => !!p && !desenMi(p));

/** Fotoğraftan yap: fotoğrafı telefonda küçültür, okutur; başarılıysa projeyi "Kendi desenlerim"e kaydeder. */
export async function fotoOku(dosya: Blob, atolye: string | null): Promise<FotoOkuma> {
  if (!onayGecerli()) return { ok: false, kod: "onay", neden: t("Devam etmek için açık rıza kutusunu işaretle."), benzer: [] };
  let gorsel: string;
  let kapak: string | null = null;
  try {
    gorsel = await jpegHazirla(dosya, 1600, 0.85);
    kapak = await jpegHazirla(dosya, 480, 0.8).catch(() => null);
  } catch {
    return { ok: false, kod: "gorsel", neden: t("Fotoğraf açılamadı. Başka bir fotoğraf seçer misin?"), benzer: [] };
  }
  const r = await uyanikken(fotoOkut(kayit.cihaz, gorsel, atolye));
  if (r.hak) durum.desen = r.hak;
  if (!r.ok || !r.proje) return { ok: false, kod: r.kod ?? "sunucu", neden: r.neden ?? t("Fotoğraf okunamadı. Bir daha dener misin?"), benzer: benzerler(r) };
  const p: Proje = { ...r.proje, desen: true };
  desenEkle(p, kapak);
  return { ok: true, proje: p, emin: r.emin !== false, benzer: benzerler(r), belirsiz: r.belirsiz ?? [] };
}

/** Ütü boncuğu: telefonda çıkarılan deseni kaydeder (sunucu adımları yazar); ders bu projeyle açılır. */
export async function pikselProjesi(px: Piksel, baslik: string, kapak: string | null): Promise<{ ok: true; proje: Proje } | { ok: false; neden: string }> {
  const r = await pikselKaydet(kayit.cihaz, px, baslik);
  if (!r.ok || !r.proje) return { ok: false, neden: r.neden ?? t("Desen kaydedilemedi. Bir daha dener misin?") };
  const p: Proje = { ...r.proje, desen: true };
  desenEkle(p, kapak);
  return { ok: true, proje: p };
}

/** 2.1 Ölçüden kalıp: kalıbı kaydeder (sunucu ölçülerle dikiş adımlarını yazar); ders bu projeyle açılır. Aynı ölçülerle
 *  daha önce kaydedilmiş kalıp projesi varsa yenisi açılmaz, o kullanılır. */
export async function kalipProjesi(ozet: KalipOzeti, kapak: string | null): Promise<{ ok: true; proje: Proje } | { ok: false; neden: string }> {
  const ayni = desenler().find((p) => p.kaynak === "kalip" && p.kalip?.tur === ozet.tur && JSON.stringify(p.kalip?.olculer) === JSON.stringify(ozet.olculer) && p.kalip?.birim === ozet.birim);
  if (ayni) return { ok: true, proje: ayni };
  const r = await kalipKaydet(kayit.cihaz, ozet);
  if (!r.ok || !r.proje) return { ok: false, neden: r.neden ?? t("Kalıp kaydedilemedi. Bir daha dener misin?") };
  const p: Proje = { ...r.proje, desen: true };
  desenEkle(p, kapak);
  return { ok: true, proje: p };
}

/** Son girilen kalıp ölçülerini, birimi ve kâğıdı bu telefonda hatırlar. */
export function kalipHatirla(tur: string, olculer: Record<string, number>, birim: "cm" | "in", kagit: "A4" | "Letter") {
  kayit.kalip = { olculer: { ...(kayit.kalip?.olculer ?? {}), [tur]: olculer }, birim, kagit };
  kaydet();
}

/** Deseni telefondan ve sunucudan siler; ilerlemesi de gider. */
export function desenKaldir(p: Proje) {
  kayit.desenler = desenler().filter((x) => x.id !== p.id);
  delete kayit.ilerleme[p.id];
  if (kayit.son_proje === p.id) delete kayit.son_proje;
  kaydet();
  kareSil(p.id);
  hafizaSil(p.id);
  void desenSunucudaSil(kayit.cihaz, p.id);
  if (ui.ekran === "proje") geri();
  bildir(t("Desen silindi."));
}

/** Dokunuşun içinde çağrılır (iOS sesi ancak böyle açar). */
export function dersBaslat(p: Proje) {
  if (ders.etkin) return;
  if (!onayGecerli()) return onayIste(() => dersBaslat(p));
  // Hiç ders yapmamış kişi: hazırlıkta malzemeler ve "Başka bir proje seç" de görünür.
  const kisaYol = ilkKez();
  ders.proje = p;
  if (sureBitti()) {
    ders.sonuc = { kod: "kota", neden: null, sureDk: 0, ilerlenen: 0, projeBitti: false, kare: null, sonNot: null };
    return git("son", p);
  }
  if (p.id === SERBEST) kayit.ilerleme[SERBEST] = { adim: 0, tamam: [] }; // her serbest ders baştan
  const il = ilerlemeAl(p.id);
  // 2.0: hoca hafızası. Serbest derste yalnız yarım saat içindeki dönüşte kullanılır (her serbest ders baştan).
  const h = hafizaOku(p.id);
  const hafiza = h && (p.id !== SERBEST || Date.now() - h.t < DONUS_MS) ? h : null;
  const oncekiSonProje = kayit.son_proje;
  kayit.son_proje = p.id;
  kaydet();
  // Ders sürerken hatırlatma gelmesin; ders bitince yenisi kurulur.
  if (kayit.hatirlatma) void hatirlatmaIptal();
  const d = new Ders(p, {
    kisaYol,
    cihaz: kayit.cihaz,
    ayar: kayit.ayar,
    ilerleme: il,
    kalanSn: durum.kalan_sn ?? durum.hak_sn ?? 600,
    kaydet,
    bitti: (s) => dersBitti(s, oncekiSonProje),
    notEkle: (metin, adim) => {
      sonNotlar.push({ t: Date.now(), adim, metin });
      if (sonNotlar.length > 10) sonNotlar.shift();
    },
    hafiza,
    hafizaKaydet: (x) => hafizaYaz(p.id, x),
  });
  d.sesiAc();
  ders.sonuc = null;
  ders.etkin = d;
  git("ders", p);
}

function dersBitti(s: Sonuc, oncekiSonProje: string | undefined) {
  const p = ders.proje;
  const d = ders.etkin;
  if (d?.kisaYol && !d.basladi && s.kod === "kullanici") {
    if (oncekiSonProje === undefined) delete kayit.son_proje;
    else kayit.son_proje = oncekiSonProje;
    kaydet();
    ders.etkin = null;
    ders.proje = null;
    // Dersin açıldığı ekrana dönülür (ana sayfa ya da proje sayfası).
    return geri();
  }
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
  hafizaSil(p.id);
}

/** Hesap > "Hafızayı sil": hocanın bütün proje notları gider, ilerleme kalır. */
export function hafizayiSil() {
  hafizaSil();
  bildir(t("Hocanın hafızası silindi. İlerlemen duruyor."));
}

// ---------- abonelik ----------
export type AlimTuru = "abonelik" | "ek";
type Yaz = (m: string) => void;

/** Satın alma ya da geri yükleme sürüyor: mağaza penceresi uygulamayı arkaya atar, dönüş yoklaması araya girmesin. */
// Aynı ekrandaki plan ve ek dakika teklifleri tek mağaza işlemini paylaşır.
let alimSuruyor = $state(false);
export const alimMesgul = () => alimSuruyor;
/** Onay bekleyen ödeme günler sürebilir (mağazada nakit); bundan eskisi unutulur. */
const ALIM_UNUT_MS = 30 * 86400_000;
/** Sunucu aynı cihaz için RevenueCat'e 3 saniyede bir sorar; daha sık yoklamanın yarısı boşa gider. */
const YOKLA_MS = 3100;
/** Önceki alımın sonucu belli değilken yeniden satılmayan süre. Reddedilen ödemeyi mağaza bildirmez: sonunda yeniden alınabilir. */
const YENI_ALIM_MS = 5 * 60_000;
const YENI_ONAY_MS = 15 * 60_000;

function alimYaz(tur: AlimTuru, iz: AlimIzi | undefined) {
  const b = { ...kayit.bekleyen_alim, [tur]: iz };
  if (!iz) delete b[tur];
  if (b.ek || b.abonelik) kayit.bekleyen_alim = b;
  else delete kayit.bekleyen_alim;
  kaydet();
}

const ekEklendi = (sn: number) => bildir(tn(Math.round(sn / 60), "{n} dakika eklendi. İyi çalışmalar!"));
const ONAY_BEKLIYOR = () => t("Ödemen onay bekliyor. Onaylanınca kendiliğinden eklenir; yeniden satın alma.");
const BELIRSIZ = () => t("Ödemenin sonucu henüz belli değil. Alındıysa kendiliğinden eklenir; yeniden satın almadan önce birkaç dakika bekle.");
const EK_YOLDA = () => t("Ödemen alındı, dakikaların birkaç dakika içinde görünür.");
const PLAN_YOLDA = () => t("Ödemen alındı, abonelik birkaç dakika içinde görünür. Görünmezse Satın alımları geri yükle'ye dokun.");
/** Var olan abonelik bulundu ama açılamadı: bu sırada ödeme alınmadı. */
const PLAN_ACILAMADI = () => t("Geri yükleme yapılamadı. Biraz sonra tekrar dene.");

/** Ek dakika bakiyesi arttı: alım işlendi, izi silinir. Ondan önceki alım hâlâ bekleniyorsa onun izi kalır (ikisi birlikte
 *  geldiyse artış, büyük olanından da fazladır). */
function ekIslendi(simdi: number) {
  const iz = $state.snapshot(kayit.bekleyen_alim?.ek) as AlimIzi | undefined;
  const bekler = iz?.ilk && simdi - iz.onceki <= Math.max(iz.sn ?? 0, iz.ilk.sn ?? 0);
  alimYaz("ek", bekler ? { ...iz.ilk!, onceki: simdi } : undefined);
}

const planAcildi = () => bildir(t("{plan} aboneliğin etkin. İyi çalışmalar!", { plan: planAdi(durum.plan) }));

/** Sonucu öğrenilemeyen satın alma bu arada işlendiyse haber verir ve izini siler. okundu: false ise sonuç hâlâ bilinmiyor. */
async function bekleyenAlimBak(): Promise<Record<AlimTuru | "okundu", boolean>> {
  const geldi = { ek: false, abonelik: false, okundu: false };
  if (!(await durumYenile(true))) return geldi;
  geldi.okundu = !durum.okunamadi;
  const { ek, abonelik } = kayit.bekleyen_alim ?? {};
  if (abonelik) {
    if (aboneMi()) {
      geldi.abonelik = true;
      planAcildi();
    }
    if (geldi.abonelik || Date.now() - abonelik.t > ALIM_UNUT_MS) alimYaz("abonelik", undefined);
  }
  if (ek) {
    const simdi = durum.paket_sn ?? 0;
    if (simdi > ek.onceki) {
      geldi.ek = true;
      ekEklendi(simdi - ek.onceki);
      ekIslendi(simdi);
    } else if (Date.now() - ek.t > ALIM_UNUT_MS) alimYaz("ek", undefined);
    else if (simdi < ek.onceki) alimYaz("ek", { ...ek, onceki: simdi });
  }
  return geldi;
}

/** Açılışta ve uygulamaya dönünce: yarım kalan alım varsa mağaza eklentisi açılır (onu RevenueCat'e o bildirir) ve sunucu
 *  yeniden okur. Yarım kalan alım yoksa hiçbir şey yapmaz. */
async function alimYokla() {
  if (alimSuruyor || !kayit.bekleyen_alim) return;
  if (satisMumkun()) await magaza.hazirla(durum.rc?.[PLATFORM as "ios" | "android"], kayit.cihaz);
  if (alimSuruyor || !kayit.bekleyen_alim) return;
  await bekleyenAlimBak();
  if (!kayit.bekleyen_alim) return;
  await bekle(YOKLA_MS);
  if (!alimSuruyor) await bekleyenAlimBak();
}

/** Teklif görününce: mağazanın gördüğü abonelik ya da ek dakika alımını sunucu duymamış olabilir, yeniden okutulur. */
export async function teklifteTazele() {
  const m = await magaza.alimGoruluyor();
  if (!alimSuruyor && ((m.abonelik && !aboneMi()) || m.ek)) await durumYenile(true);
}

/** Satın alma akışı. durumYaz ekrandaki iletiyi değiştirir; hak görününce true döner. */
export async function satinAl(p: magaza.Paket, tur: AlimTuru, durumYaz: Yaz): Promise<boolean> {
  if (alimSuruyor) return false;
  alimSuruyor = true;
  try {
    return await alimYap(p, tur, durumYaz);
  } finally {
    alimSuruyor = false;
  }
}

async function alimYap(p: magaza.Paket, tur: AlimTuru, durumYaz: Yaz): Promise<boolean> {
  const ek = tur === "ek";
  const izOku = () => $state.snapshot(kayit.bekleyen_alim?.[tur]) as AlimIzi | undefined;
  if (izOku()) {
    // Önceki alımın sonucu öğrenilememişti; bu arada işlendiyse, yeniyse ya da şu an okunamıyorsa ikinci kez ödetilmez.
    const bak = await bekleyenAlimBak();
    if (bak[tur]) {
      if (!ek) planSonrasi();
      return true;
    }
    const son = izOku();
    const sure = son?.son === "bekliyor" ? YENI_ONAY_MS : YENI_ALIM_MS;
    if (son && son.son !== "sahip" && (!bak.okundu || Math.abs(Date.now() - son.t) < sure)) {
      durumYaz(son.son === "bekliyor" ? ONAY_BEKLIYOR() : son.son === "tamam" ? (ek ? EK_YOLDA() : PLAN_YOLDA()) : BELIRSIZ());
      return false;
    }
  }
  const iz = izOku();
  if (!ek && (await magaza.abonelikVar())) {
    durumYaz(t("Aboneliğin bulundu, açılıyor…"));
    return planBekle(durumYaz, 10, PLAN_ACILAMADI());
  }
  // Karşılaştırılacak bakiye satın almadan önceki güncel bakiyedir; mağaza penceresi açılırken okunur.
  const once = ek ? Promise.race([durumYenile(), bekle(5000)]).then(() => durum.paket_sn ?? 0) : Promise.resolve(0);
  const yeni: AlimIzi = { t: Date.now(), onceki: durum.paket_sn ?? 0, ...(ek && { sn: magaza.ekDk(p, durum.paketler) * 60, ...(iz && { ilk: iz }) }) };
  alimYaz(tur, yeni);
  const s = await magaza.satinAl(p, () => adimBildir("magaza"));
  if (s === "vazgecti" || s === "hata") {
    adimBildir("vazgec");
    if (!ek && s === "hata") adimBildir("alim_hata");
    alimYaz(tur, iz);
    if (s === "hata") durumYaz(t("Satın alma tamamlanamadı. Biraz sonra tekrar dene."));
    return false;
  }
  const onceki = await once;
  // Ek dakikada "zaten aldın": önceki alım tamamlanmamış, yeni ödeme alınıp alınmadığı belli değil.
  const belirsiz = s === "belirsiz" || (ek && s === "sahip");
  alimYaz(tur, { ...yeni, t: Date.now(), onceki, ...(!belirsiz && { son: s as AlimIzi["son"] }) });
  if (s === "bekliyor") {
    durumYaz(ONAY_BEKLIYOR());
    return false;
  }
  if (belirsiz) {
    durumYaz(BELIRSIZ());
    await magaza.esitle();
    return ek ? ekBekle(onceki, durumYaz, 5, BELIRSIZ()) : planBekle(durumYaz, 5, BELIRSIZ());
  }
  if (s === "sahip") {
    durumYaz(t("Aboneliğin bulundu, açılıyor…"));
    await magaza.esitle();
    return planBekle(durumYaz, 10, PLAN_ACILAMADI());
  }
  durumYaz(ek ? t("Ödemen alındı, dakikaların ekleniyor…") : t("Ödemen alındı, aboneliğin açılıyor…"));
  return ek ? ekBekle(onceki, durumYaz) : planBekle(durumYaz);
}

/** "Satın alımları geri yükle". Tek seferlik alım geri yüklenemez; ama sunucuya düşmemiş ek dakika varsa bu sırada eklenir. */
export async function geriYukle(durumYaz: Yaz): Promise<boolean> {
  if (alimSuruyor) return false;
  alimSuruyor = true;
  try {
    const onceki = durum.paket_sn ?? 0;
    const s = await magaza.geriYukle();
    if (s === "bulundu") {
      durumYaz(t("Aboneliğin bulundu, açılıyor…"));
      return await planBekle(durumYaz, 10, PLAN_ACILAMADI());
    }
    if (s === "yok") {
      const yenilendi = await durumYenile(true);
      const yeni = durum.paket_sn ?? 0;
      if (yeni > onceki) ekIslendi(yeni);
      // Mağazanın boş yanıtından sonra sunucu bekleyen aboneliği doğrulamış olabilir.
      if (yenilendi && aboneMi()) return planDogrulandi();
      if (yeni > onceki) {
        ekEklendi(yeni - onceki);
        return true;
      }
    }
    durumYaz(s === "yok" ? t("Bu mağaza hesabında etkin bir Atölyem aboneliği bulunamadı.") : t("Geri yükleme yapılamadı. Biraz sonra tekrar dene."));
    return false;
  } finally {
    alimSuruyor = false;
  }
}

function planSonrasi() {
  if (ui.ekran === "son") git("son", ders.proje);
  else if (ui.ekran === "abonelik") geri();
}

function planDogrulandi() {
  alimYaz("abonelik", undefined);
  planAcildi();
  planSonrasi();
  return true;
}

async function planBekle(durumYaz: Yaz, deneme = 10, son = PLAN_YOLDA()): Promise<boolean> {
  // Mağaza onayından sonra sunucu planı RevenueCat'ten okur; kayıt birkaç saniyede düşer.
  for (let i = 0; i < deneme; i++) {
    await durumYenile(true);
    if (aboneMi()) return planDogrulandi();
    await bekle(YOKLA_MS);
  }
  durumYaz(son);
  return false;
}

/** Ek dakika alındıktan sonra sunucu satın almayı RevenueCat'ten okur; bakiye artınca döner. */
async function ekBekle(onceki: number, durumYaz: Yaz, deneme = 10, son = EK_YOLDA()): Promise<boolean> {
  for (let i = 0; i < deneme; i++) {
    await durumYenile(true);
    const yeni = durum.paket_sn ?? 0;
    if (yeni > onceki) {
      ekIslendi(yeni);
      ekEklendi(yeni - onceki);
      return true;
    }
    await bekle(YOKLA_MS);
  }
  durumYaz(son);
  return false;
}

export async function abonelikYonet() {
  disAc(await magaza.yonetimAdresi());
}

// ---------- veriler ----------
/** Canlı ders ve fotoğraf onaylarını geri alır: bir sonraki derste ya da okumada yeniden sorulur. */
export const onayVar = () => !!kayit.onay || !!kayit.desen_onay;
export function onayGeriAl() {
  delete kayit.onay;
  delete kayit.desen_onay;
  delete kayit.desen_onay_surum;
  kaydet();
  bildir(t("Onayın geri alındı."));
}

/** Telefondakini her durumda siler; sunucuya ulaşılamazsa bunu söyler (cihaz kimliği durur, yeniden denenebilir). */
export async function verileriSil() {
  const desenVardi = desenler().length > 0;
  const sunucuTamam = await sunucudaSil(kayit.cihaz);
  const yeni = yereliSil(kayit.cihaz);
  delete kayit.onay;
  delete kayit.son_proje;
  delete kayit.hatirlatma;
  delete kayit.desenler;
  delete kayit.desen_onay;
  delete kayit.desen_onay_surum;
  void hatirlatmaIptal();
  delete kayit.kaydedilen;
  delete kayit.kalip;
  Object.assign(kayit, yeni);
  ders.sonuc = null;
  anaSayfa();
  if (!sunucuTamam) return bildir(t("Telefondaki verilerin silindi. Sunucuya ulaşılamadı; internet gelince tekrar dene."));
  bildir(desenVardi ? t("Ders geçmişin, ilerlemen, desenlerin ve fotoğrafların silindi.") : t("Ders geçmişin, ilerlemen ve fotoğrafların silindi."));
}
