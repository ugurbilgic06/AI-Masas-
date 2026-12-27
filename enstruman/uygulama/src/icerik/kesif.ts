// Keşif: hızlı süzgeçler, raflar, koleksiyonlar (bölge, aile, hedef), ayrıntılı süzgeç ve sıralama.
// Ekranlar yalnız buradaki saf işlevleri kullanır; metinler t() ile dile göre gelir.

import { dil, t } from "../dil/dil";
import { altTur, calgiTuru } from "./gruplar";
import { enstrumanAdi, sade } from "./katalog";
import type { Enstruman, Katalog, Katman, Secenek } from "./tipler";

const tr = () => dil() === "tr";

export const secenekKisa = (s: Secenek | undefined) => (s ? (tr() ? s.kisa || s.ad : s.kisa_en || s.en) : "");
export const secenekAcik = (s: Secenek | undefined) => (s ? (tr() ? s.acik : s.acik_en) || "" : "");

// ---------- hızlı süzgeçler (Keşfet'in üstündeki çipler) ----------
export type Hizli = "tam" | "kolay" | "uygun" | "sessiz" | "yukselen";
export const HIZLI: Hizli[] = ["tam", "kolay", "uygun", "sessiz", "yukselen"];

export function hizliAdi(h: Hizli): string {
  switch (h) {
    case "tam":
      return t("Tam kurs");
    case "kolay":
      return t("Kolay başlangıç");
    case "uygun":
      return t("Uygun bütçe");
    case "sessiz":
      return t("Sessiz çalışma");
    case "yukselen":
      return t("Yükselen");
  }
}

export function hizliUyar(e: Enstruman, h: Hizli): boolean {
  switch (h) {
    case "tam":
      return e.katman === "tam";
    case "kolay":
      return e.zorluk === 1;
    case "uygun":
      return e.butce === 1;
    case "sessiz":
      return e.sessiz;
    case "yukselen":
      return e.etiket.includes("yukselen");
  }
}

// ---------- ayrıntılı süzgeç ----------
export type Suzgec = {
  arama?: string;
  altTur?: string;
  ulke?: string;
  hizli?: Hizli[];
  aile?: string[];
  bolge?: string[];
  sistem?: string[];
  katman?: Katman[];
  hedef?: string[];
  zorluk?: number[];
  butce?: number[];
  sessiz?: boolean;
  tasinir?: boolean;
};

const icinde = <T>(liste: T[] | undefined, x: T) => !liste?.length || liste.includes(x);

/** Aramada bakılan metinler: iki dildeki ad, alt satır, bölge ve aile adı, ülke adları. */
function aramaMetni(k: Katalog, e: Enstruman): string {
  const b = k.bolgeler.find((x) => x.id === e.bolge);
  const a = k.aileler.find((x) => x.id === e.aile);
  const tur = calgiTuru(e);
  return sade([tur && t(tur.ad), e.ad, e.en, e.alt, e.alt_en, b?.ad, b?.en, a?.ad, a?.en, ...e.ulke.map((u) => ulkeAdi(u))].filter(Boolean).join(" | "));
}

export function uyar(k: Katalog, e: Enstruman, s: Suzgec): boolean {
  if (s.hizli?.length && !s.hizli.every((h) => hizliUyar(e, h))) return false;
  if (s.altTur && calgiTuru(e)?.id !== s.altTur) return false;
  if (s.ulke && !e.ulke.includes(s.ulke)) return false;
  if (!icinde(s.aile, e.aile)) return false;
  if (!icinde(s.bolge, e.bolge)) return false;
  if (!icinde(s.sistem, e.sistem)) return false;
  if (!icinde(s.katman, e.katman)) return false;
  if (s.hedef?.length && !s.hedef.some((h) => e.hedef.includes(h))) return false;
  if (!icinde(s.zorluk, e.zorluk)) return false;
  if (!icinde(s.butce, e.butce)) return false;
  if (s.sessiz && !e.sessiz) return false;
  if (s.tasinir && !e.tasinir) return false;
  const q = sade(s.arama ?? "").trim();
  if (q && !q.split(/\s+/).every((p) => aramaMetni(k, e).includes(p))) return false;
  return true;
}

/** Süzgeçte seçili kaç ölçüt var (arama ve hızlı çipler hariç). */
export const suzgecSayisi = (s: Suzgec) =>
  [s.aile, s.bolge, s.sistem, s.katman, s.hedef, s.zorluk, s.butce].reduce((n, l) => n + (l?.length ?? 0), 0) + (s.sessiz ? 1 : 0) + (s.tasinir ? 1 : 0);

// ---------- sıralama ----------
export type Siralama = "onerilen" | "ad" | "kolay";

const KATMAN_SIRA: Record<Katman, number> = { tam: 0, ders: 0.5, baslangic: 1, tanis: 2 };

/** Önerilen: derslisi önce, sonra dünyada yaygın ve yükselen, sonra kolaydan zora, sonra ad. */
const onerilenPuan = (e: Enstruman) =>
  KATMAN_SIRA[e.katman] * 10 - (e.etiket.includes("dunya") ? 2 : 0) - (e.etiket.includes("yukselen") ? 1 : 0) + e.zorluk * 0.5;

export function sirala(liste: Enstruman[], s: Siralama = "onerilen"): Enstruman[] {
  const yerel = dil();
  const ad = (a: Enstruman, b: Enstruman) => enstrumanAdi(a).localeCompare(enstrumanAdi(b), yerel);
  const l = liste.slice();
  if (s === "ad") return l.sort(ad);
  if (s === "kolay") return l.sort((a, b) => a.zorluk - b.zorluk || KATMAN_SIRA[a.katman] - KATMAN_SIRA[b.katman] || ad(a, b));
  return l.sort((a, b) => onerilenPuan(a) - onerilenPuan(b) || ad(a, b));
}

export function suz(k: Katalog, s: Suzgec, sira: Siralama = "onerilen"): Enstruman[] {
  return sirala(
    k.enstrumanlar.filter((e) => uyar(k, e, s)),
    sira,
  );
}

// ---------- raflar ----------
/** Dersli enstrümanlar talep sırasıyla (Google Trends): gitar her yerde ilk; Türkçede bağlama ikinci. */
const TAM_SIRA = ["gitar", "piyano", "keman", "ukulele", "bas-gitar", "baglama"];
const TAM_SIRA_TR = ["gitar", "baglama", "piyano", "keman", "ukulele", "bas-gitar"];
export const tamOkul = (k: Katalog) => {
  const sira = tr() ? TAM_SIRA_TR : TAM_SIRA;
  const yer = (id: string) => (sira.indexOf(id) + 1 || 99);
  return k.enstrumanlar.filter((e) => e.katman === "tam").sort((a, b) => yer(a.id) - yer(b.id));
};
export const yukselenler = (k: Katalog) => sirala(k.enstrumanlar.filter((e) => e.etiket.includes("yukselen")));
export const bolgeSayisi = (k: Katalog, id: string) => k.enstrumanlar.filter((e) => e.bolge === id).length;
export const aileSayisi = (k: Katalog, id: string) => k.enstrumanlar.filter((e) => e.aile === id).length;
export const hedefSayisi = (k: Katalog, id: string) => k.enstrumanlar.filter((e) => e.hedef.includes(id)).length;

/** Bölge kutusunda gösterilen tanınmış enstrümanlar (derslisi ve yaygını önce). */
export const bolgeOrnekleri = (k: Katalog, id: string, n = 3) => sirala(k.enstrumanlar.filter((e) => e.bolge === id)).slice(0, n);

// ---------- koleksiyonlar ----------
export type Koleksiyon =
  | { tur: "bolge"; id: string }
  | { tur: "ulke"; id: string; bolge: string }
  | { tur: "aile"; id: string; tumu?: boolean; altTur?: string }
  | { tur: "hedef"; id: string }
  | { tur: "hizli"; id: Hizli }
  | { tur: "tumu" };

export function koleksiyonSuzgeci(c: Koleksiyon): Suzgec {
  switch (c.tur) {
    case "bolge":
      return { bolge: [c.id] };
    case "ulke":
      return { ulke: c.id };
    case "aile":
      return { aile: [c.id], altTur: c.altTur };
    case "hedef":
      return { hedef: [c.id] };
    case "hizli":
      return { hizli: [c.id] };
    case "tumu":
      return {};
  }
}

export function koleksiyonBasligi(k: Katalog, c: Koleksiyon): { baslik: string; alt: string } {
  const sec = (l: Secenek[], id: string) => l.find((x) => x.id === id);
  switch (c.tur) {
    case "bolge": {
      const b = sec(k.bolgeler, c.id);
      return { baslik: b ? (tr() ? b.ad : b.en) : "", alt: secenekAcik(b) };
    }
    case "ulke":
      return { baslik: ulkeAdi(c.id), alt: "" };
    case "aile": {
      const tur = c.altTur && altTur(c.altTur);
      if (tur) return { baslik: t(tur.ad), alt: "" };
      const a = sec(k.aileler, c.id);
      return { baslik: a ? (tr() ? a.ad : a.en) : "", alt: secenekAcik(a) };
    }
    case "hedef": {
      const h = sec(k.hedefler, c.id);
      return { baslik: h ? (tr() ? h.ad : h.en) : "", alt: secenekAcik(h) };
    }
    case "hizli":
      return { baslik: hizliAdi(c.id), alt: hizliAcik(c.id) };
    case "tumu":
      return { baslik: t("Bütün enstrümanlar"), alt: t("Dünyanın {0} enstrümanı, A'dan Z'ye.", k.enstrumanlar.length) };
  }
}

function hizliAcik(h: Hizli): string {
  switch (h) {
    case "tam":
      return t("Baştan sona dersleri olanlar: telefon dinler, canlı hoca düzeltir.");
    case "kolay":
      return t("İlk gün bile hoş bir ses çıkaranlar.");
    case "uygun":
      return t("Başlangıç çalgısı yaklaşık 100 doların altında olanlar.");
    case "sessiz":
      return t("Apartmanda komşuyu rahatsız etmeden çalışılanlar.");
    case "yukselen":
      return t("Dünyada şu sıralar en çok merak edilenler.");
  }
}

// ---------- kart bilgileri ----------
let ulkeAdlari: Intl.DisplayNames | null = null;
let ulkeDili = "";
/** Ülke kodundan dile göre ülke adı ("TR" → "Türkiye" / "Türkiye"). */
export function ulkeAdi(kod: string): string {
  const d = dil();
  try {
    if (!ulkeAdlari || ulkeDili !== d) {
      ulkeAdlari = new Intl.DisplayNames([d], { type: "region" });
      ulkeDili = d;
    }
    return ulkeAdlari.of(kod) || kod;
  } catch {
    return kod;
  }
}

/** Seçili ülke, seçim yoksa ilk ülke veya bölge, ardından ailenin kısa adı. */
export function koken(k: Katalog, e: Enstruman, ulke?: string): string {
  const kod = ulke && e.ulke.includes(ulke) ? ulke : e.ulke[0];
  const yer = kod ? ulkeAdi(kod) : secenekKisa(k.bolgeler.find((b) => b.id === e.bolge));
  const aile = secenekKisa(k.aileler.find((a) => a.id === e.aile));
  return [yer, aile].filter(Boolean).join(" · ");
}

export function zorlukAdi(z: number): string {
  return z === 1 ? t("Kolay başlangıç") : z === 2 ? t("Orta") : t("Sabır ister");
}

export function butceAdi(b: number): string {
  return b === 1 ? t("Uygun bütçe") : b === 2 ? t("Orta bütçe") : t("Yüksek bütçe");
}

/** Katman rozeti: "Tam kurs · 6 ders", "Başlangıç · yakında", "Hocayla tanış". */
export function katmanRozeti(k: Katalog, e: Enstruman): string {
  if (e.katman === "ders") return t("Dersleri hazır");
  if (e.katman === "tam") {
    const n = k.dersler.filter((d) => d.enstruman === e.id).length;
    return n ? t("Tam kurs · {0} ders", n) : t("Tam kurs");
  }
  return e.katman === "baslangic" ? t("Başlangıç · yakında") : t("Hocayla tanış");
}

/** Telefon bu enstrümanı iyi duyar mı (akor, tek ses ya da vuruş ölçümü). */
export const telefonDuyar = (e: Enstruman) => !e.puansiz && (e.dinleme === "cok" || e.dinleme === "tek" || e.dinleme === "vurmali");
