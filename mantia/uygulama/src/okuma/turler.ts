// Okuma türleri: kamerayla bakılanlar (kahve, çay yaprağı, kendi tarot destesi, I Ching paraları, el falı), sesli
// harita sohbeti ve sesli numeroloji. Her tür sunucudaki aynı kimlikli talimatla eşleşir (?tur=). Metinler İngilizce kaynak, t().

import { t } from "../dil/dil";
import type { OkumaTuru } from "../cekirdek/depo";
import type { SimgeAdi } from "../tasarim/simgeler";

export type TurBilgisi = {
  id: OkumaTuru;
  ad: () => string;
  /** Kartın altındaki tek satır. */
  kisa: () => string;
  /** Hangi gelenekten (saygıyla anılır). */
  gelenek: () => string;
  /** Kamera gerekir mi (harita sohbetinde isteğe bağlı). */
  kamera: boolean;
  /** Ortalama süre (dakika), kartta. */
  dk: number;
  /** Hazırlık adımları. */
  hazirlik: () => string[];
  /** Vurgu rengi. */
  renk: string;
  simge: SimgeAdi;
  /** Yorum net bir fotoğraftan yapılır (avuç, fincan): fotoğraf okuma sürerken ekranda durur, anlatılan yer aydınlanır. */
  netFoto?: boolean;
  /** Okumanın fotoğrafı alınmaz (deftere, okuma sonuna ve paylaşım kartına girmez): el falı. */
  kareSaklanmaz?: boolean;
};

export const TURLER: readonly TurBilgisi[] = [
  {
    id: "kahve",
    ad: () => t("Coffee cup"),
    kisa: () => t("Show your cup and saucer; your guide reads the shapes with you."),
    gelenek: () => t("From Turkish, Greek, Armenian and Arab coffee traditions"),
    kamera: true,
    dk: 8,
    hazirlik: () => [
      t("Brew finely ground coffee the traditional way (cezve or briki) and drink it slowly, leaving the grounds."),
      t("Hold a question or wish in mind, swirl the cup three times and turn it upside down onto the saucer."),
      t("Let it rest 5 to 10 minutes until cool. Your guide can set a timer for you."),
      t("Find good light. You'll show the inside of the cup from a few angles, then the saucer."),
    ],
    renk: "#C88D62",
    simge: "fincan",
    netFoto: true,
  },
  {
    id: "cay",
    ad: () => t("Tea leaves"),
    kisa: () => t("Loose-leaf tea, a light-colored cup and a few quiet minutes."),
    gelenek: () => t("Tasseography, from British, Irish and Russian tea tables"),
    kamera: true,
    dk: 7,
    hazirlik: () => [
      t("Brew loose-leaf tea without a strainer in a plain, light-colored cup."),
      t("Drink until only a spoonful of tea is left with the leaves."),
      t("Swirl three times with your left hand, then turn the cup over onto the saucer and let it drain."),
      t("Turn it upright. Your guide reads from the handle around the rim and down to the bottom."),
    ],
    renk: "#89A979",
    simge: "yaprak",
    netFoto: true,
  },
  {
    id: "tarot",
    ad: () => t("Tarot"),
    kisa: () => t("Draw from your own deck and show each card, or let Mantia draw for you."),
    gelenek: () => t("European cartomancy, 18th century onward"),
    kamera: true,
    dk: 8,
    hazirlik: () => [
      t("Shuffle your deck while you think about your question."),
      t("Choose one card for guidance, or three for past, present and future."),
      t("Lay them face down. You'll turn them over one by one in front of the camera."),
      t("No deck? Choose “Draw for me” and Mantia draws the cards."),
    ],
    renk: "#A18BC5",
    simge: "kart",
  },
  {
    id: "iching",
    ad: () => t("I Ching coins"),
    kisa: () => t("Six throws of three coins build your hexagram."),
    gelenek: () => t("The Book of Changes, ancient China"),
    kamera: true,
    dk: 9,
    hazirlik: () => [
      t("Take three identical coins. Heads count 3, tails 2."),
      t("Hold your question, then throw all three coins on a flat surface six times."),
      t("Show each throw to the camera. Your guide records the line and builds the hexagram from the bottom up."),
      t("No coins? Choose “Throw for me”."),
    ],
    renk: "#D1AC70",
    simge: "para",
  },
  {
    id: "el",
    ad: () => t("Palm reading"),
    kisa: () => t("Show your open hand; your guide reads your lines and mounts with you."),
    gelenek: () => t("Palmistry from India, China and Europe"),
    kamera: true,
    dk: 8,
    hazirlik: () => [
      t("Find good, even light. Daylight from a window is best."),
      t("Hold your open hand flat towards the camera, about a forearm's length away."),
      t("Use the hand you write with: in palmistry it shows what you have made of your life. Your other hand shows what you were born with, and you can show it afterwards."),
      t("Only your hand is needed. Keep your face and other people out of view."),
    ],
    renk: "#D59A86",
    simge: "el",
    netFoto: true,
    kareSaklanmaz: true,
  },
  {
    id: "harita",
    ad: () => t("Talk about my chart"),
    kisa: () => t("A voice conversation about your birth chart and today's sky."),
    gelenek: () => t("Western astrology with Vedic and Chinese perspectives"),
    kamera: false,
    dk: 10,
    hazirlik: () => [
      t("Find a quiet place. This one is voice only; you can turn the camera on anytime."),
      t("Your guide knows your chart and today's transits. Ask about anything: love, work, timing, a decision."),
    ],
    renk: "#7799CA",
    simge: "sohbet",
  },
  {
    id: "sayi",
    ad: () => t("Numerology"),
    kisa: () => t("A voice reading of your life path, name numbers and this year's cycle."),
    gelenek: () => t("Pythagorean numerology"),
    kamera: false,
    dk: 8,
    hazirlik: () => [
      t("Find a quiet place. This one is voice only."),
      t("Mantia calculates your numbers from your birth date and full birth name. Your guide reads them with you."),
      t("Ask about this year, love, work or a decision, or just let your guide walk you through your core numbers."),
    ],
    renk: "#C98AB0",
    simge: "sayi",
  },
];

/** Fincana bakılan okumalar: kişi fincanı önceden hazırlamış olabilir. */
export const fincanMi = (id: string) => id === "kahve" || id === "cay";

export const turBul = (id?: string | null): TurBilgisi => TURLER.find((x) => x.id === id) ?? TURLER[0];
