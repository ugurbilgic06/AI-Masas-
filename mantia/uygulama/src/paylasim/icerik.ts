// Ekranların paylaşım içeriği: okuma (okuma sonu ve defter), günün yorumu, uyum ve doğum haritası. Her biri hikâye
// kartını çizer ve kısa bir metin hazırlar (adres hedefePaylas'ta eklenir). Kişinin sorusu (niyet) karta yazılmaz:
// okumanın kendisi paylaşılır, kişinin özel sorusu değil.

import { t } from "../dil/dil";
import { tarih } from "../dil/tarih";
import { sayiDayanaklari, type YorumBolumu } from "../okuma/dayanak";
import { altigram, type Cizgi } from "../okuma/iching";
import { kartResmi } from "../okuma/deste";
import { kartAdi } from "../okuma/tarot";
import { sayiTasi } from "../tasarim/bilesenler/Nesne.svelte";
import { fincanMi } from "../okuma/turler";
import { hikayeKarti, type KartIcerigi } from "./kart";
import type { Paylasim } from "./paylas";

const gunAy = (z: number) => tarih(new Date(z), { day: "numeric", month: "long" });

async function hazirla(icerik: KartIcerigi, ad: string, metin: string): Promise<Paylasim> {
  // Kart çizilemezse (eski WebView, bellek) yalnız metin paylaşılır.
  const gorsel = await hikayeKarti(icerik).catch(() => null);
  return { gorsel, ad: `mantia-${ad}-${Date.now().toString(36)}.jpg`, metin };
}

export type OkumaOzu = {
  /** Dosya adı için tür kimliği (kahve, tarot...). */
  tur: string;
  turAd: string;
  zaman: number;
  ozet?: string | null;
  kartlar?: { kart: string; ters: boolean }[];
  cizgiler?: number[];
  semboller?: { ad: string }[];
  /** Rehberin bölüm bölüm anlattığı yorum: kapanış sözü kartın başına geçer. */
  bolumler?: YorumBolumu[];
  /** Okumanın fotoğrafı (data: adresi): fincan ya da son kare; yalnız kameralı okumalarda. */
  foto?: string | null;
};

/** Kartta okumanın nesnesi; numerolojide yorumda ilk anılan sayının taşı. */
function okumaNesnesi(o: OkumaOzu): string {
  if (o.tur !== "sayi") return o.tur;
  const sayi = (o.bolumler ?? []).flatMap((b) => sayiDayanaklari(b.yer)).find((x) => x.sayi && sayiTasi(x.sayi))?.sayi;
  return `sayi-${sayi ?? "soru"}`;
}

/**
 * Okuma kartı: kartlar, altıgram ya da sembollerin adı başlıkta, rehberin özeti gövdede. Bölüm bölüm anlatılan yorumda
 * başlığın yerinde rehberin kapanış sözü, altında kartların ya da altıgramın adı, etiketlerde bölümlerin başlıkları durur
 * (kişinin okuma sırasında sordukları girmez); fincanın fotoğrafı ya da tarot kartlarının resimleri özetin yerini alır.
 */
export function okumaPaylasimi(o: OkumaOzu): Promise<Paylasim> {
  const ag = o.cizgiler?.length === 6 ? altigram(o.cizgiler as Cizgi[]) : null;
  const kartlar = (o.kartlar ?? []).map((c) => kartAdi(c.kart) + (c.ters ? ` (${t("reversed")})` : ""));
  const resimler = (o.kartlar ?? []).flatMap((c) => {
    const resim = kartResmi(c.kart);
    return resim ? [{ resim, ters: c.ters }] : [];
  });
  const asil = (o.bolumler ?? []).filter((b) => !b.konu);
  const soz = asil.filter((b) => b.tip === "son").at(-1)?.metin.trim();
  if (asil.length) {
    const foto = soz && fincanMi(o.tur) ? o.foto : null;
    const gorselli = soz && (foto || resimler.length);
    return hazirla(
      {
        ust: t("{0} · {1}", o.turAd, gunAy(o.zaman)),
        baslik: o.turAd,
        soz,
        alt: kartlar.length ? kartlar.join(" · ") : ag ? `${ag.no}. ${t(ag.ad)}` : undefined,
        metin: (gorselli ? "" : (o.ozet ?? (soz ? "" : asil[0].metin))).trim() || undefined,
        etiketler: asil.flatMap((b) => (b.tip === "parca" && b.baslik ? [b.baslik] : [])).slice(-5),
        foto,
        cizgiler: ag ? o.cizgiler : undefined,
        kartlar: resimler,
        nesne: okumaNesnesi(o),
      },
      o.tur,
      `${soz ? t("{0}: {1}", o.turAd, soz) : o.turAd}\n${t("Read live with my AI guide on Mantia.")}`,
    );
  }
  const semboller = (o.semboller ?? []).map((s) => s.ad.trim()).filter(Boolean);
  let baslik = o.turAd;
  let alt: string | undefined;
  let etiketler: string[] = [];
  if (kartlar.length) {
    baslik = kartlar.join(" · ");
    etiketler = semboller;
  } else if (ag) {
    baslik = `${ag.no}. ${t(ag.ad)}`;
    if (ag.donusen) alt = t("Changing to {0}. {1}", ag.donusen.no, t(ag.donusen.ad));
    etiketler = semboller;
  } else if (semboller.length) {
    baslik = semboller.slice(0, 3).join(" · ");
    etiketler = semboller.slice(3);
  }
  const ilk = baslik === o.turAd ? o.turAd : t("{0}: {1}", o.turAd, baslik);
  return hazirla(
    {
      ust: t("{0} · {1}", o.turAd, gunAy(o.zaman)),
      baslik,
      alt,
      metin: o.ozet?.trim() || undefined,
      etiketler,
      // Altıgramda çizgiler fotoğraftan (paralar) daha çok şey söyler.
      // Elin fotoğrafı onay metnindeki söz gereği karta hiç konmaz.
      foto: ag || o.tur === "el" ? null : o.foto,
      cizgiler: ag ? o.cizgiler : undefined,
      kartlar: resimler,
      nesne: okumaNesnesi(o),
    },
    o.tur,
    `${ilk}\n${t("Read live with my AI guide on Mantia.")}`,
  );
}

/** Günün yorumu: burç ve tarih üstte, yorumun başlığı ve metni, Ay'ın evresi ve burcu etiketlerde. */
export function gunlukPaylasimi(o: { isaretAd: string; baslik?: string; metin: string; kisisel: boolean; evre: string; ay: string }): Promise<Paylasim> {
  const bugun = t("{0} today", o.isaretAd);
  const baslik = o.baslik?.trim() || bugun;
  return hazirla(
    {
      ust: t("{0} · {1}", o.kisisel ? t("My daily reading") : o.isaretAd, gunAy(Date.now())),
      baslik,
      alt: o.kisisel ? o.isaretAd : undefined,
      metin: o.metin,
      etiketler: [o.evre, o.ay],
      nesne: "harita",
    },
    "today",
    // Yorum gelmemişse başlık zaten "Taurus today": iki kez yazılmaz.
    `${baslik === bugun ? bugun : t("{0}: {1}", bugun, baslik)}\n${t("My daily reading on Mantia.")}`,
  );
}

/** Uyum kartı: iki ad, uyumun tonu, yorum (abonelerde uzun yorum) ve burç etiketleri. */
export function uyumPaylasimi(o: { ben: string; o: string; ton: string; metin: string; etiketler: string[] }): Promise<Paylasim> {
  const baslik = `${o.ben} & ${o.o}`;
  return hazirla(
    { ust: t("Compatibility"), baslik, alt: o.ton, metin: o.metin, etiketler: o.etiketler, nesne: "harita" },
    "compatibility",
    `${t("{0}: {1}", baslik, o.ton)}\n${t("Our compatibility on Mantia.")}`,
  );
}

/** Doğum haritası kartı: Güneş, Ay ve yükselen; yaşam yolu ve Çin burcu etiketlerde. */
export function haritaPaylasimi(o: { gunes: string; ay: string; yukselen: string | null; yasamYolu: number; yasamAnlami: string; cin: string }): Promise<Paylasim> {
  const uclu = [t("{0} Sun", o.gunes), t("{0} Moon", o.ay), ...(o.yukselen ? [t("{0} Rising", o.yukselen)] : [])];
  return hazirla(
    {
      ust: t("My birth chart"),
      baslik: uclu.join(" · "),
      alt: t("Life Path {0}", o.yasamYolu),
      metin: o.yasamAnlami,
      etiketler: [o.cin],
      nesne: "harita",
    },
    "chart",
    `${uclu.join(" · ")}\n${t("My birth chart on Mantia.")}`,
  );
}

/** Yazılı portrenin kartı: kişinin kendi ağzından imza cümlesi, altında portrenin başlığı; büyük üçlü etiketlerde. */
export function portrePaylasimi(o: { baslik: string; imza: string; gunes: string; ay: string; yukselen: string | null }): Promise<Paylasim> {
  return hazirla(
    {
      ust: t("My birth chart"),
      baslik: o.baslik,
      soz: o.imza,
      alt: o.baslik,
      etiketler: [t("{0} Sun", o.gunes), t("{0} Moon", o.ay), ...(o.yukselen ? [t("{0} Rising", o.yukselen)] : [])],
      nesne: "harita",
    },
    "portrait",
    `${o.imza}\n${t("My birth chart on Mantia.")}`,
  );
}
