// Rehber karakterleri: adı, sesi (sunucuda) ve konuşma tarzı. Seçim cihazda kalır, canlı okumaya ?rehber= ile
// gider. Sunucudaki REHBERLER tablosuyla aynı kimlikler.

import { t } from "../dil/dil";

export type RehberKimligi = "selene" | "orion" | "nova";

export type Rehber = {
  id: RehberKimligi;
  ad: string;
  unvan: () => string;
  tarz: () => string;
  /** Simge: ay, yıldız, kuyruklu yıldız. */
  simge: "ay" | "yildiz" | "kuyruklu";
};

export const REHBERLER: readonly Rehber[] = [
  { id: "selene", ad: "Selene", unvan: () => t("Warm and intuitive"), tarz: () => t("Gentle and unhurried. Notices feelings, asks soft questions, leaves you with something kind to hold on to."), simge: "ay" },
  { id: "orion", ad: "Orion", unvan: () => t("Calm and grounded"), tarz: () => t("Clear and thoughtful. Explains the symbolism and tradition behind each sign, then gets practical."), simge: "yildiz" },
  { id: "nova", ad: "Nova", unvan: () => t("Playful and curious"), tarz: () => t("Bright and modern. Talks like a friend, keeps the energy up and isn't afraid of a little humor."), simge: "kuyruklu" },
];

export const VARSAYILAN_REHBER: RehberKimligi = "selene";
export const rehberBul = (id?: string | null): Rehber => REHBERLER.find((r) => r.id === id) ?? REHBERLER[0];
