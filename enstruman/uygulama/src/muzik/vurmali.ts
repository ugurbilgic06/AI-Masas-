// Vurmalı çalgılar: vuruş deseni (düm, tek, ka, şak), hazır ritimler, vuruş adları, el ipuçları ve sentez sesleri.
//
// Desen yazımı (hocanın araçları ve dersler): her karakter bir bölüm; bolum = bir vuruştaki bölüm sayısı
// (2: sekizlik, 4: on altılık; 9/8 gibi aksaklarda 1: her sekizlik bir vuruş).
//   D düm (pes: derinin ortası)   T tek (tiz: kenar, sağ el)   K ka (tiz: kenar, sol el)
//   S şak (slap)   H zil ya da hi-hat   - ya da . sus   | ölçü çizgisi (yok sayılır)
// Boşluklu yazımda her parça bir bölümdür ve aynı anda çalınan vuruşları birlikte yazar ("DH H TH H": bateride
// bas davul + hi-hat). Hazır ritmin adı da verilebilir ("maksum", "çiftetelli").
// Sentez saf işlevdir (Web Audio'da ve testlerde aynı ses).

import { t, turkceMi } from "../dil/dil";

export type VurusHarfi = "D" | "T" | "K" | "S" | "H";
const HARFLER = new Set<string>(["D", "T", "K", "S", "H"]);
/** Pes (derinin ortası) sayılan vuruş; gerisi tiz. */
export const pesMi = (h: string): boolean => h === "D";

export type VurmaliDesen = {
  /** Hazır ritmin kimliği ya da "ozel". */
  id: string;
  ad: string;
  /** Ekranda ölçü ("4/4", "9/8"); bilinmiyorsa boş. */
  olcu: string;
  /** Bir vuruştaki bölüm sayısı. */
  bolum: number;
  /** Bölümler: her biri o anda çalınan vuruşlar (boşsa sus). */
  bolmeler: VurusHarfi[][];
  /** Önerilen başlangıç temposu (vuruş/dk). */
  tempo: number;
};

type Hazir = { ad: string; en: string; olcu: string; bolum: number; desen: string; tempo: number };

/** Hazır ritimler: yaygın darbuka yazımları (temel biçim), başlangıç için yavaş tempoyla. */
export const HAZIR_DESENLER: Record<string, Hazir> = {
  dum: { ad: "Düm", en: "Doum", olcu: "4/4", bolum: 1, desen: "DDDD", tempo: 70 },
  "dum-tek": { ad: "Düm tek", en: "Doum tek", olcu: "4/4", bolum: 1, desen: "DTDT", tempo: 70 },
  "tek-ka": { ad: "Tek ka", en: "Tek ka", olcu: "4/4", bolum: 2, desen: "TKTKTKTK", tempo: 70 },
  maksum: { ad: "Maksum", en: "Maqsum", olcu: "4/4", bolum: 2, desen: "DT-TD-T-", tempo: 80 },
  baladi: { ad: "Baladi", en: "Baladi", olcu: "4/4", bolum: 2, desen: "DD-TD-T-", tempo: 80 },
  saidi: { ad: "Saidi", en: "Saidi", olcu: "4/4", bolum: 2, desen: "DT-DD-T-", tempo: 80 },
  malfuf: { ad: "Malfuf", en: "Malfuf", olcu: "2/4", bolum: 4, desen: "D--T--T-", tempo: 60 },
  ayyub: { ad: "Ayyub", en: "Ayyub", olcu: "2/4", bolum: 4, desen: "D--KD-T-", tempo: 60 },
  ciftetelli: { ad: "Çiftetelli", en: "Chiftetelli", olcu: "8/4", bolum: 2, desen: "D--T--T-D-D-T---", tempo: 90 },
  karsilama: { ad: "Karşılama", en: "Karsilama", olcu: "9/8", bolum: 1, desen: "D-T-D-TTT", tempo: 150 },
  roman: { ad: "Roman 9/8", en: "Roman 9/8", olcu: "9/8", bolum: 1, desen: "D-T-D-TT-", tempo: 150 },
  rock: { ad: "Rock", en: "Rock", olcu: "4/4", bolum: 2, desen: "DH H TH H DH H TH H", tempo: 80 },
};

const TAKMA: Record<string, string> = {
  maqsum: "maksum", maqsoum: "maksum", maksoum: "maksum", maqsom: "maksum",
  beledi: "baladi", balady: "baladi", masmoudi: "baladi",
  "sa-idi": "saidi", saiidi: "saidi",
  malfouf: "malfuf", malfoof: "malfuf",
  ayoub: "ayyub", ayub: "ayyub", ayyoub: "ayyub",
  chiftetelli: "ciftetelli", chiftitelli: "ciftetelli", ciftitelli: "ciftetelli",
  "roman-havasi": "roman", romani: "roman",
  doum: "dum", "doum-tek": "dum-tek",
};

/** Ad sadeleştirme: küçük harf, Türkçe harfler ve aksanlar düz, boşluk tire. */
function sade(s: string): string {
  return s
    .toLocaleLowerCase("tr")
    .replace(/ı/g, "i")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/['’]/g, "-")
    .replace(/\s+/g, "-")
    .trim();
}

/** Desen metnini bölümlere ayırır; tanınmayan harf varsa null. */
export function bolumle(desen: string): VurusHarfi[][] | null {
  const m = desen.trim().toUpperCase();
  const parcalar = /\s/.test(m) ? m.split(/\s+/) : [...m];
  const out: VurusHarfi[][] = [];
  for (const p of parcalar) {
    if (!p || p === "|") continue;
    if (p === "-" || p === "." || p === "_") {
      out.push([]);
      continue;
    }
    const harfler = [...p].filter((c) => c !== "|");
    if (!harfler.length) continue;
    if (harfler.some((c) => !HARFLER.has(c))) return null;
    out.push([...new Set(harfler)] as VurusHarfi[]);
  }
  return out;
}

/** Hazır ritmin kimliği (tanınmazsa null). */
export function hazirKimligi(ad: string): string | null {
  const k = sade(ad);
  const id = TAKMA[k] ?? k;
  return HAZIR_DESENLER[id] ? id : null;
}

/**
 * Hazır ritim adı ya da desen yazımı → desen. bolum ve olcu yalnız yazılmış desende kullanılır.
 * Boş, tanınmayan ya da çok uzun (64 bölümden fazla) desende null.
 */
export function desenCoz(metin: string | null | undefined, ek: { bolum?: number | null; olcu?: string | null; ad?: string | null } = {}): VurmaliDesen | null {
  const m = String(metin ?? "").trim();
  if (!m) return null;
  const id = hazirKimligi(m);
  if (id) {
    const h = HAZIR_DESENLER[id];
    return { id, ad: turkceMi() ? h.ad : h.en, olcu: h.olcu, bolum: h.bolum, bolmeler: bolumle(h.desen)!, tempo: h.tempo };
  }
  const bolmeler = bolumle(m);
  if (!bolmeler || !bolmeler.length || bolmeler.length > 64 || bolmeler.every((b) => !b.length)) return null;
  const bolum = Math.max(1, Math.min(8, Math.round(Number(ek.bolum) || 2)));
  const vurus = bolmeler.length / bolum;
  const olcu = ek.olcu && /^\d{1,2}\/\d{1,2}$/.test(ek.olcu) ? ek.olcu : Number.isInteger(vurus) && bolum <= 4 ? `${vurus}/4` : "";
  return { id: "ozel", ad: String(ek.ad ?? "").trim().slice(0, 40) || t("Hocanın deseni"), olcu, bolum, bolmeler, tempo: 70 };
}

/** Desenin bir turundaki vuruş (beat) sayısı. */
export const desenVurusu = (d: VurmaliDesen): number => d.bolmeler.length / d.bolum;

/** Ölçü başı vurgusu için bir ölçüdeki vuruş sayısı ("9/8" ve bolum 1 → 9; "4/4" → 4; "2/4" → 2). */
export function olcuVurusu(d: VurmaliDesen): number {
  const m = /^(\d+)\/(\d+)$/.exec(d.olcu);
  if (m) {
    const ust = parseInt(m[1], 10);
    const alt = parseInt(m[2], 10);
    // 9/8 bolum 1: her sekizlik bir vuruş; 8/4: dört vuruşluk iki yarım.
    if (alt === 8 && d.bolum === 1) return ust;
    if (alt === 4) return ust > 4 && ust % 4 === 0 ? 4 : ust;
  }
  const v = desenVurusu(d);
  return Number.isInteger(v) && v <= 9 ? v : 4;
}

/** Desenin yazımı ("DT-TD-T-"; çok vuruşlu bölüm varsa boşluklu). */
export function desenYazimi(d: VurmaliDesen): string {
  const coklu = d.bolmeler.some((b) => b.length > 1);
  const p = d.bolmeler.map((b) => (b.length ? b.join("") : "-"));
  return coklu ? p.join(" ") : p.join("");
}

// ---------------------------------------------------------------- adlar ve ipuçları

export type Takim = "kadeh" | "cerceve" | "davul" | "el" | "kutu" | "bateri" | "hint" | "kudum";

const TAKIMLAR: Record<string, Takim> = {
  darbuka: "kadeh", tombak: "kadeh", dholak: "kadeh",
  bendir: "cerceve", def: "cerceve", riq: "cerceve", daf: "cerceve", bodhran: "cerceve", janggu: "cerceve",
  davul: "davul", taiko: "davul",
  djembe: "el", konga: "el", bongo: "el", udu: "el", "konusan-davul": "el",
  cajon: "kutu",
  bateri: "bateri",
  tabla: "hint", mridangam: "hint",
  kudum: "kudum",
};
const ZILLI = new Set(["def", "riq", "daf"]);
const takim = (enstId?: string): Takim => TAKIMLAR[enstId ?? ""] ?? "kadeh";
/** Enstrümanın vuruş ailesi (resimli rehberin çizimi buna göre). */
export const vurusTakimi = takim;
/** Çerçevesinde zil olan enstrüman (def, rık, daf). */
export const zilliMi = (enstId?: string): boolean => ZILLI.has(enstId ?? "");

/** Vuruşun bu enstrümandaki adı (ekranda ve hocanın raporunda). */
export function vurusAdi(h: string, enstId?: string): string {
  const k = takim(enstId);
  if (k === "bateri") return ({ D: t("Bas davul"), T: t("Trampet"), K: t("Trampet (hafif)"), S: t("Zil"), H: t("Hi-hat") } as Record<string, string>)[h] ?? h;
  if (k === "el") return ({ D: t("Bas"), T: t("Ton"), K: t("Ton"), S: t("Şak"), H: t("Zil") } as Record<string, string>)[h] ?? h;
  if (k === "kutu") return ({ D: t("Bas"), T: t("Tiz"), K: t("Tiz"), S: t("Şak"), H: t("Zil") } as Record<string, string>)[h] ?? h;
  if (k === "hint") return ({ D: t("Pes"), T: t("Tiz"), K: t("Tiz"), S: t("Şak"), H: t("Zil") } as Record<string, string>)[h] ?? h;
  return ({ D: t("Düm"), T: t("Tek"), K: t("Ka"), S: t("Şak"), H: t("Zil") } as Record<string, string>)[h] ?? h;
}

/** Bölümdeki vuruşların adı ("Bas davul + Hi-hat"). */
export const bolmeAdi = (b: string[], enstId?: string): string => b.map((h) => vurusAdi(h, enstId)).join(" + ");

/** Bir vuruşun tarifi: hangi el (ya da ayak), elin neresi, enstrümanın neresi ve kısa bir not (resimli rehberin yazısı). */
export type VurusTarifi = { el: string; nasil: string; nerede: string; not: string };

/** Vuruşun resimli rehberdeki tarifi; solak çalanda sağ ve sol yer değiştirir. */
export function vurusTarifi(h: string, enstId?: string, solak = false): VurusTarifi | null {
  const k = takim(enstId);
  const SAG = solak ? t("Sol el") : t("Sağ el");
  const SOL = solak ? t("Sağ el") : t("Sol el");
  const SAG_KENAR = solak ? t("Sol kenar") : t("Sağ kenar");
  const SOL_KENAR = solak ? t("Sağ kenar") : t("Sol kenar");
  const tablo: Partial<Record<Takim, Partial<Record<string, VurusTarifi>>>> = {
    kadeh: {
      D: { el: SAG, nasil: t("Parmaklar bitişik ve düz"), nerede: t("Derinin ortasıyla kenarı arası"), not: t("Vur ve eli hemen kaldır, ses çınlasın.") },
      T: { el: SAG, nasil: t("Yüzük parmağı"), nerede: t("{0}: derinin çembere değdiği yer", SAG_KENAR), not: t("Parmak ucuyla şaklat, hemen kaldır.") },
      K: { el: SOL, nasil: t("Yüzük parmağı"), nerede: t("{0}: derinin çembere değdiği yer", SOL_KENAR), not: t("Tek'in aynısı, öbür elle ve biraz daha hafif.") },
      S: { el: SAG, nasil: t("Avuç hafif çukur, parmaklar bitişik"), nerede: t("Ortaya yakın"), not: t("Eli deride bırak: ses kuru ve boğuk çıksın.") },
    },
    cerceve: {
      D: { el: SAG, nasil: t("Parmaklar bitişik ve düz"), nerede: t("Derinin ortasına yakın"), not: t("Vur ve kaldır: derin, yuvarlak ses.") },
      T: { el: SAG, nasil: t("Parmak uçları"), nerede: t("Kenar, çemberin hemen içi"), not: t("Kuru ve tiz ses.") },
      K: { el: SOL, nasil: t("Tutan elin parmak uçları"), nerede: t("Kenar, çemberin hemen içi"), not: t("Hafif dokun, el çerçeveyi bırakmasın.") },
      S: { el: SAG, nasil: t("Avuç"), nerede: t("Kenara yakın"), not: t("Şaklatarak vur.") },
      H: { el: SAG, nasil: t("Çerçeveyi salla ya da kenara vur"), nerede: t("Ziller"), not: t("Zillerin şıngırdaması.") },
    },
    el: {
      D: { el: SAG, nasil: t("Avuç düz"), nerede: t("Derinin ortası"), not: t("Avuçla ortaya vur ve kaldır: derin bas.") },
      T: { el: SAG, nasil: t("Parmaklar bitişik ve düz"), nerede: t("Kenar: parmaklar derinin üstünde, avuç çemberde"), not: t("Dolgun, açık ses.") },
      K: { el: SOL, nasil: t("Parmaklar bitişik ve düz"), nerede: t("Kenar: parmaklar derinin üstünde, avuç çemberde"), not: t("Ton'un aynısı, öbür elle.") },
      S: { el: SAG, nasil: t("Parmak uçları gevşek"), nerede: t("Kenar"), not: t("Kırbaç gibi: parmak uçları deriye çarpsın, keskin ses.") },
    },
    kutu: {
      D: { el: SAG, nasil: t("Avuç"), nerede: t("Ön yüzün ortası, biraz yukarısı"), not: t("Derin bas ses.") },
      T: { el: SAG, nasil: t("Parmaklar"), nerede: t("Ön yüzün üst kenarı"), not: t("Keskin, tiz ses.") },
      K: { el: SOL, nasil: t("Parmaklar"), nerede: t("Ön yüzün üst kenarı"), not: t("Tiz'in aynısı, öbür elle.") },
      S: { el: SAG, nasil: t("Parmak uçları gevşek"), nerede: t("Üst köşe"), not: t("Şaklatarak vur.") },
    },
    davul: {
      D: { el: SAG, nasil: t("Kalın tokmak"), nerede: t("Ön yüzün ortası"), not: t("Kolu bırakarak vur: derin düm.") },
      T: { el: SOL, nasil: t("İnce çubuk"), nerede: t("Arka yüz"), not: t("Bilekten, kısa ve kuru.") },
      K: { el: SOL, nasil: t("İnce çubuk"), nerede: t("Arka yüz"), not: t("Tek'in hafifi.") },
    },
    bateri: {
      D: { el: solak ? t("Sol ayak") : t("Sağ ayak"), nasil: t("Pedal"), nerede: t("Bas davul"), not: t("Pedala bas ve bırak.") },
      T: { el: SOL, nasil: t("Baget"), nerede: t("Trampetin ortası"), not: t("Sert ve net.") },
      K: { el: SOL, nasil: t("Baget"), nerede: t("Trampet"), not: t("Hafif vuruş.") },
      S: { el: SAG, nasil: t("Baget"), nerede: t("Zil"), not: t("Zilin kenarına vur.") },
      H: { el: SAG, nasil: t("Baget"), nerede: t("Kapalı hi-hat"), not: t("Bağetin ucuyla, kısa.") },
    },
    hint: {
      D: { el: SOL, nasil: t("Avuç ve parmaklar"), nerede: t("Büyük davul (pes)"), not: t("Derin, yuvarlak ses.") },
      T: { el: SAG, nasil: t("Parmaklar"), nerede: t("Küçük davulun kenarı (tiz)"), not: t("Çınlayan tiz ses.") },
      K: { el: SAG, nasil: t("Parmaklar"), nerede: t("Küçük davul (tiz)"), not: t("Kısa tiz ses.") },
    },
    kudum: {
      D: { el: SAG, nasil: t("Zahme (çubuk)"), nerede: t("Pes kudüm"), not: t("Derin düm.") },
      T: { el: SOL, nasil: t("Zahme (çubuk)"), nerede: t("Tiz kudüm"), not: t("Kuru tek.") },
      K: { el: SOL, nasil: t("Zahme (çubuk)"), nerede: t("Tiz kudüm"), not: t("Tek'in hafifi.") },
    },
  };
  return tablo[k]?.[h] ?? null;
}

/** Hangi el nereye: desenin altında tek satır (bilinmeyen enstrümanda boş). */
export function elIpucu(enstId?: string): string {
  switch (enstId) {
    case "darbuka":
    case "tombak":
      return t("Düm: sağ el, derinin ortası · Tek: sağ el, kenar · Ka: sol el, kenar");
    case "bendir":
    case "def":
    case "daf":
    case "riq":
    case "bodhran":
      return t("Düm: derinin ortasına yakın · Tek ve ka: parmak uçları, kenar");
    case "davul":
      return t("Düm: sağ elde tokmak · Tek: sol elde ince çubuk");
    case "djembe":
    case "konga":
    case "bongo":
      return t("Bas: avuç ortaya · Ton: parmaklar kenara, düz · Şak: parmak uçları kenara, gevşek");
    case "cajon":
      return t("Bas: avuç ön yüzün ortasına · Tiz: parmaklar üst kenara");
    case "bateri":
      return t("Bas davul: sağ ayak · Trampet: sol el · Hi-hat: sağ el");
    default:
      return "";
  }
}

// ---------------------------------------------------------------- sentez

type Ayar = {
  /** Gövde: f0'dan f1'e hızla inen sinüs (derinin ana titreşimi). */
  f0: number;
  f1: number;
  sonum: number;
  govde: number;
  /** Bant geçirenden geçmiş gürültü (vuruşun çıtırtısı). */
  gurultu: number;
  alt: number;
  ust: number;
  gSonum: number;
  /** Çınlama (kenar vuruşunun tını sesi). */
  ton?: number;
  tSonum?: number;
  tGuc?: number;
  /** Zil (def, rık, daf). */
  zil?: number;
  /** Bu vuruşun göreli gücü. */
  guc?: number;
};

const TEK_KADEH: Ayar = { f0: 430, f1: 390, sonum: 0.03, govde: 0.15, gurultu: 1, alt: 1500, ust: 6000, gSonum: 0.025, ton: 900, tSonum: 0.04, tGuc: 0.35 };

function ayarBul(h: string, enstId?: string): Ayar {
  const k = takim(enstId);
  const zil = ZILLI.has(enstId ?? "");
  switch (k) {
    case "cerceve":
      if (h === "D") return { f0: 115, f1: 72, sonum: 0.32, govde: 1, gurultu: 0.2, alt: 60, ust: 500, gSonum: 0.015, zil: zil ? 0.22 : 0 };
      if (h === "H") return { f0: 0, f1: 0, sonum: 0.01, govde: 0, gurultu: 0.2, alt: 3000, ust: 7000, gSonum: 0.01, zil: 1 };
      return { ...TEK_KADEH, ton: 650, zil: zil ? 0.55 : 0, guc: h === "K" ? 0.75 : 1 };
    case "davul":
      if (enstId === "taiko") {
        if (h === "D") return { f0: 68, f1: 47, sonum: 0.6, govde: 1, gurultu: 0.3, alt: 50, ust: 300, gSonum: 0.03 };
        return { f0: 0, f1: 0, sonum: 0.01, govde: 0, gurultu: 1, alt: 2000, ust: 6000, gSonum: 0.01, ton: 1800, tSonum: 0.015, tGuc: 0.4, guc: 0.8 };
      }
      if (h === "D") return { f0: 78, f1: 52, sonum: 0.45, govde: 1, gurultu: 0.35, alt: 50, ust: 400, gSonum: 0.03 };
      return { f0: 0, f1: 0, sonum: 0.01, govde: 0, gurultu: 1, alt: 2500, ust: 7000, gSonum: 0.012, ton: 1500, tSonum: 0.02, tGuc: 0.3, guc: 0.8 };
    case "el": {
      const tonF = enstId === "konga" ? 260 : enstId === "bongo" ? 480 : 340;
      if (h === "D") return { f0: enstId === "udu" ? 125 : 100, f1: enstId === "udu" ? 112 : 76, sonum: enstId === "udu" ? 0.3 : 0.18, govde: 1, gurultu: 0.15, alt: 60, ust: 400, gSonum: 0.01 };
      if (h === "S") return { f0: 0, f1: 0, sonum: 0.01, govde: 0, gurultu: 1, alt: 1200, ust: 6000, gSonum: 0.04, ton: 700, tSonum: 0.05, tGuc: 0.4 };
      return { f0: tonF, f1: tonF * 0.94, sonum: 0.12, govde: 0.8, gurultu: 0.25, alt: 600, ust: 3000, gSonum: 0.012, guc: h === "K" ? 0.8 : 1 };
    }
    case "kutu":
      if (h === "D") return { f0: 95, f1: 62, sonum: 0.16, govde: 1, gurultu: 0.3, alt: 60, ust: 400, gSonum: 0.012 };
      return { f0: 220, f1: 200, sonum: 0.04, govde: 0.3, gurultu: 1, alt: 1500, ust: 7000, gSonum: 0.09, guc: h === "K" ? 0.75 : 1 };
    case "bateri":
      if (h === "D") return { f0: 140, f1: 50, sonum: 0.18, govde: 1, gurultu: 0.2, alt: 1000, ust: 5000, gSonum: 0.004 };
      if (h === "H") return { f0: 0, f1: 0, sonum: 0.01, govde: 0, gurultu: 1, alt: 6000, ust: 10000, gSonum: 0.035, guc: 0.45 };
      if (h === "S") return { f0: 0, f1: 0, sonum: 0.01, govde: 0, gurultu: 1, alt: 3500, ust: 9000, gSonum: 0.7, guc: 0.6 };
      return { f0: 230, f1: 190, sonum: 0.08, govde: 0.6, gurultu: 1, alt: 1500, ust: 8000, gSonum: 0.12, guc: h === "K" ? 0.4 : 1 };
    case "hint":
      if (h === "D") return { f0: 125, f1: 88, sonum: 0.25, govde: 1, gurultu: 0.15, alt: 60, ust: 400, gSonum: 0.01 };
      return { f0: 0, f1: 0, sonum: 0.01, govde: 0, gurultu: 0.3, alt: 1500, ust: 5000, gSonum: 0.01, ton: 420, tSonum: 0.3, tGuc: 1, guc: h === "K" ? 0.75 : 1 };
    case "kudum":
      if (h === "D") return { f0: 190, f1: 150, sonum: 0.14, govde: 1, gurultu: 0.2, alt: 100, ust: 800, gSonum: 0.01 };
      return { f0: 390, f1: 345, sonum: 0.08, govde: 0.8, gurultu: 0.4, alt: 1200, ust: 4000, gSonum: 0.01, guc: h === "K" ? 0.75 : 1 };
    default:
      if (h === "D") return { f0: 160, f1: 105, sonum: 0.2, govde: 1, gurultu: 0.25, alt: 80, ust: 600, gSonum: 0.015 };
      if (h === "S") return { f0: 260, f1: 220, sonum: 0.05, govde: 0.3, gurultu: 1, alt: 900, ust: 5000, gSonum: 0.05, ton: 520, tSonum: 0.06, tGuc: 0.3 };
      if (h === "H") return { f0: 0, f1: 0, sonum: 0.01, govde: 0, gurultu: 1, alt: 6000, ust: 10000, gSonum: 0.03, guc: 0.4 };
      return { ...TEK_KADEH, ...(h === "K" ? { ton: 820, guc: 0.75 } : {}) };
  }
}

/** Tekrarlanabilir rastgele (-1..1). */
function rastgele(tohum: number) {
  let s = tohum >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) / 0xffffffff) * 2 - 1;
  };
}

/** RBJ bant geçiren (0 dB tepe), yerinde. */
function bantGecir(x: Float32Array, sr: number, alt: number, ust: number) {
  const ustS = Math.min(ust, sr * 0.45);
  const altS = Math.min(alt, ustS * 0.8);
  const f = Math.sqrt(altS * ustS);
  const q = Math.max(0.3, f / Math.max(1, ustS - altS));
  const w = (2 * Math.PI * f) / sr;
  const al = Math.sin(w) / (2 * q);
  const a0 = 1 + al;
  const b0 = al / a0;
  const b2 = -al / a0;
  const a1 = (-2 * Math.cos(w)) / a0;
  const a2 = (1 - al) / a0;
  let x1 = 0;
  let x2 = 0;
  let y1 = 0;
  let y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const v = x[i];
    const y = b0 * v + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1;
    x1 = v;
    y2 = y1;
    y1 = y;
    x[i] = y;
  }
}

function tekVurus(h: string, sr: number, enstId: string | undefined, tohum: number): Float32Array {
  const a = ayarBul(h, enstId);
  const sure = Math.min(1.2, Math.max(0.12, a.sonum * 5, a.gSonum * 5, (a.tSonum ?? 0) * 5, a.zil ? 0.35 : 0));
  const n = Math.max(1, Math.floor(sure * sr));
  const y = new Float32Array(n);
  const r = rastgele(tohum);
  // Gövde.
  if (a.govde > 0 && a.f0 > 0) {
    let faz = 0;
    for (let i = 0; i < n; i++) {
      const tt = i / sr;
      const f = a.f1 + (a.f0 - a.f1) * Math.exp(-tt / 0.03);
      faz += (2 * Math.PI * f) / sr;
      const zarf = Math.min(1, tt / 0.001) * Math.exp(-tt / a.sonum);
      y[i] += a.govde * zarf * Math.sin(faz);
    }
  }
  // Gürültü (vuruşun çıtırtısı).
  if (a.gurultu > 0) {
    const g = new Float32Array(n);
    for (let i = 0; i < n; i++) g[i] = r();
    bantGecir(g, sr, a.alt, a.ust);
    bantGecir(g, sr, a.alt, a.ust);
    let m = 0;
    for (let i = 0; i < Math.min(n, Math.floor(0.02 * sr)); i++) m = Math.max(m, Math.abs(g[i]));
    const k = m > 0 ? 1 / m : 1;
    for (let i = 0; i < n; i++) {
      const tt = i / sr;
      y[i] += a.gurultu * k * g[i] * Math.min(1, tt / 0.0005) * Math.exp(-tt / a.gSonum);
    }
  }
  // Çınlama.
  if (a.ton && a.tGuc) {
    for (let i = 0; i < n; i++) {
      const tt = i / sr;
      y[i] += a.tGuc * Math.exp(-tt / (a.tSonum ?? 0.05)) * Math.sin(2 * Math.PI * a.ton * tt);
    }
  }
  // Ziller: üç küçük zilin kısa gecikmeli çınlaması.
  if (a.zil) {
    const z = new Float32Array(n);
    for (let i = 0; i < n; i++) z[i] = r();
    bantGecir(z, sr, 5000, 9500);
    for (const [gec, guc] of [[0.004, 1], [0.017, 0.6], [0.031, 0.4]] as const) {
      const bas = Math.floor(gec * sr);
      for (let i = bas; i < n; i++) {
        const tt = (i - bas) / sr;
        y[i] += a.zil * guc * 2.2 * z[i] * Math.exp(-tt / 0.09) * (1 + 0.5 * Math.sin(2 * Math.PI * 6800 * tt));
      }
    }
  }
  return y;
}

const onbellek = new Map<string, Float32Array>();

/** Bir bölümün sesi (aynı anda birkaç vuruş olabilir); tepe ~guc. Aynı istek önbellekten gelir. */
export function vurusSesi(harfler: string[], sr: number, enstId?: string, guc = 0.7, tohum = 5): Float32Array {
  const anahtar = `${enstId ?? ""}|${harfler.join("")}|${sr}|${guc}|${tohum}`;
  const var_ = onbellek.get(anahtar);
  if (var_) return var_;
  const parcalar = harfler.map((h, i) => {
    const s = tekVurus(h, sr, enstId, tohum + i * 31);
    const g = ayarBul(h, enstId).guc ?? 1;
    let m = 0;
    for (let j = 0; j < s.length; j++) m = Math.max(m, Math.abs(s[j]));
    if (m > 0) for (let j = 0; j < s.length; j++) s[j] *= g / m;
    return s;
  });
  const n = Math.max(1, ...parcalar.map((p) => p.length));
  const y = new Float32Array(n);
  for (const p of parcalar) for (let i = 0; i < p.length; i++) y[i] += p[i];
  let m = 0;
  for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(y[i]));
  // Hafif vuruşlar (ka, hi-hat) göreli olarak daha sessiz kalsın: en güçlü parçanın gücüne göre ölçekle.
  const enGuc = Math.max(...harfler.map((h) => ayarBul(h, enstId).guc ?? 1));
  const k = m > 0 ? (guc * enGuc) / m : 0;
  const son = Math.min(n, Math.floor(0.01 * sr));
  for (let i = 0; i < n; i++) y[i] *= k * (i >= n - son ? (n - i) / son : 1);
  if (onbellek.size > 64) onbellek.clear();
  onbellek.set(anahtar, y);
  return y;
}
