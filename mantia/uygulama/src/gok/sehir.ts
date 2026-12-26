// Doğum yeri arama: nüfusu 15.000'i geçen yaklaşık 34.000 şehir (GeoNames cities15000, CC BY 4.0).
// Veri ilk aramada ayrı parça olarak yüklenir (~590 KB sıkıştırılmış). Sonuçlar nüfusa göre sıralıdır.

export type Sehir = {
  ad: string;
  /** ISO ülke kodu (US, GB...). */
  ulke: string;
  /** ABD'de eyalet kodu (NY...); başka ülkelerde boş. */
  eyalet: string;
  enlem: number;
  boylam: number;
  /** IANA saat dilimi (America/New_York). */
  tz: string;
  /** Nüfus (bin). */
  nufus: number;
};

type Ham = { kaynak: string; tz: string[]; s: [string, string, string, number, number, number, number][] };
type Dizin = { sehirler: Sehir[]; adlar: string[] };

let yukleniyor: Promise<Dizin> | null = null;

/** Aksanları ve noktalamayı atar: "São Paulo" → "sao paulo". */
export const sadelestir = (s: string) =>
  s.toLowerCase().replace(/ß/g, "ss").replace(/ı/g, "i").replace(/ł/g, "l").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();

function dizinKur(h: Ham): Dizin {
  const sehirler = h.s.map(([ad, ulke, eyalet, enlem, boylam, tz, nufus]) => ({ ad, ulke, eyalet, enlem, boylam, tz: h.tz[tz], nufus }));
  return { sehirler, adlar: sehirler.map((s) => sadelestir(s.ad)) };
}

export function sehirVerisi(): Promise<Dizin> {
  return (yukleniyor ??= import("./veri/sehirler.json").then((m) => dizinKur(m.default as unknown as Ham)));
}

/** Ülke adı (ekran dilinde); bilinmiyorsa kod. */
export function ulkeAdi(kod: string, dil = "en"): string {
  try {
    const ad = (d: string) => new Intl.DisplayNames([d], { type: "region" }).of(kod) ?? kod;
    // Android WebView bazı dillerin ülke adlarını taşımaz, kodu verir ("GB"): o zaman İngilizcesi.
    return [ad(dil), ad("en")].find((a) => a !== kod) ?? kod;
  } catch {
    return kod;
  }
}

/** "Paris", "springfield, il", "london ca", "São Paulo" gibi aramalar. Virgülden sonrası (ya da son kelime)
 *  ülke kodu, ülke adı ya da ABD eyalet koduyla eşleşirse süzer. */
export async function sehirAra(sorgu: string, sinir = 8, dil = "en"): Promise<Sehir[]> {
  const q = sadelestir(sorgu);
  if (q.length < 2) return [];
  const d = await sehirVerisi();
  return sehirBul(d, sorgu, sinir, dil);
}

/** Her arama kutusu kendi sırasını tutar. Kısa veya boş sorgu da yoldaki yanıtı geçersiz kılar. */
export function sehirAramasi(goster: (sonuclar: Sehir[]) => void) {
  let sira = 0;
  let zamanlayici: ReturnType<typeof setTimeout>;
  return (sorgu: string, dil: string) => {
    const no = ++sira;
    clearTimeout(zamanlayici);
    const s = sorgu.trim();
    if (s.length < 2) return false;
    zamanlayici = setTimeout(async () => {
      const r = await sehirAra(s, 8, dil).catch(() => []);
      if (no === sira) goster(r);
    }, 140);
    return true;
  };
}

export function sehirBul(d: Dizin, sorgu: string, sinir = 8, dil = "en"): Sehir[] {
  const [adKismi, ...geri] = sorgu.split(",");
  const ad = sadelestir(adKismi);
  const suzgec = sadelestir(geri.join(" "));
  const yer = (s: Sehir, f: string) =>
    s.ulke.toLowerCase() === f || s.eyalet.toLowerCase() === f || sadelestir(ulkeAdi(s.ulke, dil)).startsWith(f) || sadelestir(ulkeAdi(s.ulke, "en")).startsWith(f);

  const ara = (ad: string, suzgec: string) => {
    const tam: Sehir[] = [], bas: Sehir[] = [], kelime: Sehir[] = [], icinde: Sehir[] = [];
    for (let i = 0; i < d.adlar.length; i++) {
      const a = d.adlar[i];
      if (!a.includes(ad)) continue;
      const s = d.sehirler[i];
      if (suzgec && !yer(s, suzgec)) continue;
      if (a === ad) tam.push(s);
      else if (a.startsWith(ad)) bas.push(s);
      else if (a.includes(" " + ad)) kelime.push(s);
      else icinde.push(s);
      if (tam.length >= sinir) break;
    }
    return [...tam, ...bas, ...kelime, ...icinde].slice(0, sinir);
  };

  let sonuc = ara(ad, suzgec);
  // "london ca" gibi virgülsüz ülke ya da eyalet: son kelimeyi süzgeç olarak dene.
  if (!suzgec && ad.includes(" ")) {
    const k = ad.lastIndexOf(" ");
    const ikinci = ara(ad.slice(0, k), ad.slice(k + 1));
    if (ikinci.length && (!sonuc.length || sadelestir(sonuc[0].ad) !== ad)) sonuc = ikinci;
  }
  return sonuc;
}

/** Listede gösterilecek ad: "Springfield, IL, United States" ya da "Paris, France". */
export const sehirEtiketi = (s: Sehir, dil = "en") => [s.ad, s.eyalet, ulkeAdi(s.ulke, dil)].filter(Boolean).join(", ");
