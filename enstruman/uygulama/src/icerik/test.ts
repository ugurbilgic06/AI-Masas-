// "Sana uygun enstrümanı bul": 6 soruluk kısa test ve puanlama. Yanıtlar telefonda kalır.
// Her yanıt enstrümanların özelliklerine puan ekler; en yüksek üçü nedenleriyle önerilir.

import { dil, t } from "../dil/dil";
import type { Enstruman, Katalog } from "./tipler";

export type SoruId = "hedef" | "bolge" | "el" | "butce" | "yer" | "hiz";

export type Yanit = { id: string; ad: string; alt?: string; simge?: string };
export type Soru = { id: SoruId; soru: string; alt: string; yanitlar: Yanit[] };

const BOLGE_GRUP: Record<string, string[]> = {
  anadolu: ["anadolu"],
  dogu: ["arap", "iran"],
  asya: ["guney-asya", "cin", "japonya-kore", "guneydogu-asya"],
  bati: ["avrupa", "kuzey-amerika"],
  guney: ["latin", "afrika"],
};

const EL_AILE: Record<string, string[]> = {
  tel: ["telli"],
  yay: ["yayli"],
  tus: ["klavyeli", "kamisli"],
  ufle: ["tahta", "bakir", "kamisli"],
  vur: ["davul", "ezgili"],
  ses: ["ses"],
};

export function sorular(): Soru[] {
  return [
    {
      id: "hedef",
      soru: t("Ne çalmak istersin?"),
      alt: t("Aklındaki müziğe en yakın olanı seç."),
      yanitlar: [
        { id: "eslik", ad: t("Şarkılara eşlik"), alt: t("Akorlarla, şarkı söylerken"), simge: "eslik" },
        { id: "grup", ad: t("Grup ve sahne"), alt: t("Pop, rock, sahne"), simge: "grup" },
        { id: "klasik", ad: t("Klasik müzik"), alt: t("Eserler, nota, incelik"), simge: "klasik" },
        { id: "halk", ad: t("Halk ve gelenek"), alt: t("Türküler, dünyanın ezgileri"), simge: "halk" },
        { id: "caz", ad: t("Caz ve doğaçlama"), alt: t("Kendi cümlelerini kur"), simge: "caz" },
        { id: "rahat", ad: t("Rahatlamak için"), alt: t("Sakin, meditatif sesler"), simge: "rahat" },
        { id: "ritim", ad: t("Ritim tutmak"), alt: t("Davul ve vurmalılar"), simge: "ritim" },
      ],
    },
    {
      id: "bolge",
      soru: t("Hangi dünyanın sesi seni çekiyor?"),
      alt: t("Bir bölge seç ya da hepsine açık ol."),
      yanitlar: [
        { id: "anadolu", ad: t("Anadolu ve Kafkasya") },
        { id: "dogu", ad: t("Arap dünyası, İran ve Orta Asya") },
        { id: "asya", ad: t("Hindistan ve Uzak Doğu") },
        { id: "bati", ad: t("Avrupa ve Kuzey Amerika") },
        { id: "guney", ad: t("Latin Amerika ve Afrika") },
        { id: "hepsi", ad: t("Fark etmez, sürpriz olsun") },
      ],
    },
    {
      id: "el",
      soru: t("Ellerinle ne yapmayı seversin?"),
      alt: t("Çalarken en çok hoşuna gidecek hareket."),
      yanitlar: [
        { id: "tel", ad: t("Tellere dokunmak"), simge: "aile-telli" },
        { id: "yay", ad: t("Yay çekmek"), simge: "aile-yayli" },
        { id: "tus", ad: t("Tuşlara basmak"), simge: "aile-klavyeli" },
        { id: "ufle", ad: t("Üflemek"), simge: "aile-tahta" },
        { id: "vur", ad: t("Vurmak"), simge: "aile-davul" },
        { id: "ses", ad: t("Şarkı söylemek"), simge: "aile-ses" },
      ],
    },
    {
      id: "butce",
      soru: t("Çalgıya ne kadar ayırabilirsin?"),
      alt: t("Başlangıç için iyi bir çalgı yeter."),
      yanitlar: [
        { id: "1", ad: t("Az: 100 doların altı") },
        { id: "2", ad: t("Orta: birkaç yüz dolar") },
        { id: "3", ad: t("Fark etmez") },
      ],
    },
    {
      id: "yer",
      soru: t("Nerede çalışacaksın?"),
      alt: t("Komşular ve yol da önemli."),
      yanitlar: [
        { id: "sessiz", ad: t("Apartmanda, sessiz olmalı") },
        { id: "tasinir", ad: t("Yanımda taşımak istiyorum") },
        { id: "hepsi", ad: t("Fark etmez") },
      ],
    },
    {
      id: "hiz",
      soru: t("Nasıl ilerlemek istersin?"),
      alt: t("İkisi de güzel; dürüst ol."),
      yanitlar: [
        { id: "hemen", ad: t("Hemen bir şey çalabileyim"), alt: t("İlk hafta bir şarkı") },
        { id: "ders", ad: t("Hocayla baştan sona ders"), alt: t("Telefon dinlesin, hoca düzeltsin") },
        { id: "sabir", ad: t("Sabırla ustalaşırım"), alt: t("Zorluk beni korkutmaz") },
      ],
    },
  ];
}

export type Yanitlar = Partial<Record<SoruId, string>>;
export type Oneri = { e: Enstruman; puan: number; nedenler: string[] };

/** Yanıtlara göre enstrüman puanları; en uygun n tanesi, uyuşma nedenleriyle. */
export function oner(k: Katalog, y: Yanitlar, n = 3): Oneri[] {
  const hedef = k.hedefler.find((h) => h.id === y.hedef);
  return k.enstrumanlar
    .map((e) => {
      let puan = 0;
      const nedenler: string[] = [];
      if (hedef && e.hedef.includes(hedef.id)) {
        puan += 3;
        nedenler.push(sozcuk(hedef.ad, hedef.en));
      }
      const bolgeler = y.bolge && y.bolge !== "hepsi" ? BOLGE_GRUP[y.bolge] : null;
      if (bolgeler?.includes(e.bolge)) {
        puan += 2.5;
        const b = k.bolgeler.find((x) => x.id === e.bolge);
        if (b) nedenler.push(sozcuk(b.kisa || b.ad, b.kisa_en || b.en));
      }
      const aileler = y.el ? EL_AILE[y.el] : null;
      if (aileler?.includes(e.aile)) {
        puan += 3.5;
        const a = k.aileler.find((x) => x.id === e.aile);
        if (a) nedenler.push(sozcuk(a.kisa || a.ad, a.kisa_en || a.en));
      } else if (aileler) puan -= 1;
      if (y.butce === "1") {
        puan += e.butce === 1 ? 2 : e.butce === 3 ? -3 : 0;
        if (e.butce === 1) nedenler.push(t("Uygun bütçe"));
      } else if (y.butce === "2" && e.butce === 3) puan -= 1;
      if (y.yer === "sessiz") {
        puan += e.sessiz ? 2 : -2;
        if (e.sessiz) nedenler.push(t("Sessiz çalışma"));
      } else if (y.yer === "tasinir") {
        puan += e.tasinir ? 2 : -1.5;
        if (e.tasinir) nedenler.push(t("Taşınır"));
      }
      if (y.hiz === "hemen") {
        puan += e.zorluk === 1 ? 2 : e.zorluk === 3 ? -1.5 : 0.5;
        if (e.zorluk === 1) nedenler.push(t("Kolay başlangıç"));
      } else if (y.hiz === "ders") {
        puan += e.katman === "tam" ? 3 : e.katman === "baslangic" ? 1 : 0;
      } else if (y.hiz === "sabir" && e.zorluk === 3) puan += 1;
      // Dersleri hazır olana ve dünyada yaygın olana küçük bir artı: hemen başlanabilir.
      puan += e.katman === "tam" || e.katman === "ders" ? 1.5 : e.katman === "baslangic" ? 0.5 : 0;
      if (e.etiket.includes("dunya")) puan += 0.4;
      if (e.etiket.includes("yukselen")) puan += 0.3;
      if (e.katman === "tam" || e.katman === "ders") nedenler.push(t("Dersleri hazır"));
      return { e, puan, nedenler: [...new Set(nedenler)].slice(0, 4) };
    })
    .sort((a, b) => b.puan - a.puan || a.e.zorluk - b.e.zorluk)
    .slice(0, n);
}

/** Uygun yüzdesi (gösterim için): en yüksek olası puana göre, 55-98 arası. */
export function uyumYuzdesi(puan: number): number {
  const enCok = 3 + 2.5 + 3.5 + 2 + 2 + 3 + 1.5 + 0.7;
  return Math.max(55, Math.min(98, Math.round((puan / enCok) * 100)));
}

const sozcuk = (trAd: string, enAd: string) => (dil() === "tr" ? trAd : enAd);
