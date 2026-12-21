// Şef karakterleri: her birinin yüzü (pakette), adı, sesi (sunucuda) ve konuşma tarzı var.
// Kullanıcı Hesap'tan ya da hazırlık ekranından seçer; seçim cihazda kalır ve canlı şefe ?sef= ile gider.
// Sunucudaki SEFLER tablosuyla aynı kimlikler kullanılır (ada, selim, deniz).

import { t, turkceMi } from "../dil/dil";

const dosyalar = import.meta.glob("../varliklar/sefler/*.jpg", { eager: true, query: "?url", import: "default" }) as Record<string, string>;
const YUZ: Record<string, string> = Object.fromEntries(
  Object.entries(dosyalar).map(([yol, adres]) => [yol.slice(yol.lastIndexOf("/") + 1, -4), adres]),
);

// Ses örnekleri: şefin canlı sesiyle (aynı ses adı) kısa bir tanışma cümlesi; Türkçe ve İngilizce.
const donguDosyalari = import.meta.glob("../varliklar/sefler/*.mp4", { eager: true, query: "?url", import: "default" }) as Record<string, string>;
const DONGU: Record<string, string> = Object.fromEntries(
  Object.entries(donguDosyalari).map(([yol, adres]) => [yol.slice(yol.lastIndexOf("/") + 1, -4), adres]),
);

const sesDosyalari = import.meta.glob("../varliklar/sefler/ses/*.mp3", { eager: true, query: "?url", import: "default" }) as Record<string, string>;
const SES: Record<string, string> = Object.fromEntries(
  Object.entries(sesDosyalari).map(([yol, adres]) => [yol.slice(yol.lastIndexOf("/") + 1, -4), adres]),
);

export type SefKimligi = "ada" | "selim" | "deniz";

export type Sef = {
  id: SefKimligi;
  ad: string;
  /** Kısa tanım: kartın altında tek satır. */
  unvan: () => string;
  /** Konuşma tarzı: seçim panelinde iki satır. */
  tarz: () => string;
  /** Kişiliğin rengi (yüzün arkasındaki halka). */
  ton: "vurgu" | "basari" | "uyari";
};

export const SEFLER: readonly Sef[] = [
  {
    id: "ada",
    ad: "Ada",
    unvan: () => t("Sabırlı ev şefi"),
    tarz: () => t("Sıcak ve sakin. Acele ettirmez, tereddüt ettiğinde cesaret verir, küçük başarıları kutlar."),
    ton: "vurgu",
  },
  {
    id: "selim",
    ad: "Selim",
    unvan: () => t("Deneyimli usta"),
    tarz: () => t("Az ve öz konuşur. Bir tekniği istediğinde nedenini tek cümleyle söyler."),
    ton: "basari",
  },
  {
    id: "deniz",
    ad: "Deniz",
    unvan: () => t("Neşeli genç şef"),
    tarz: () => t("Enerjik ve esprili. Tempoyu canlı tutar, ara sıra bir şakayla moral verir."),
    ton: "uyari",
  },
];

export const VARSAYILAN_SEF: SefKimligi = "ada";

export function sefBul(id?: string | null): Sef {
  return SEFLER.find((s) => s.id === id) ?? SEFLER.find((s) => s.id === VARSAYILAN_SEF)!;
}

/** Şefin yüzü (paketteki görsel); yoksa null, bileşen baş harfi gösterir. */
export const sefYuzu = (id: string): string | null => YUZ[id] ?? null;

/** Şefin 4 sn'lik sessiz döngüsü (nefes, göz kırpma); ilk ve son karesi yüz fotoğrafı. Yoksa null. */
export const sefDongusu = (id: string): string | null => DONGU[id] ?? null;

/** Şefin ses örneği: Türkçe arayüzde Türkçe, diğer dillerde İngilizce. Yoksa null. */
export const sefSesi = (id: string): string | null => SES[`${id}-${turkceMi() ? "tr" : "en"}`] ?? null;
