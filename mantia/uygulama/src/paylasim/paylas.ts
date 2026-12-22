// Paylaşım düğmeleri: hikâye kartı görseli ve kısa metin seçilen uygulamaya (WhatsApp, Instagram, TikTok, Facebook, X)
// ya da telefonun paylaşım menüsüne gider. Android'de görsel doğrudan o uygulamada açılır (uygulama yoksa X ve
// Facebook web bağlantısıyla, ötekiler "telefonda yok" notuyla). iPhone'da görsel paylaşım menüsüyle gider, kişi
// listeden uygulamayı seçer (Apple bir uygulamaya doğrudan görsel göndermeye izin vermez). Tarayıcıda WhatsApp, X ve
// Facebook bağlantıyla açılır. Paylaşılan adres kanal başına sayılır (/i/p-wa ...) ve telefona göre mağazaya ya da siteye gider.

import { PLATFORM, SUNUCU } from "../cekirdek/ortam";
import { disAc, gorselPaylas, metinPaylas, uygulamayaPaylas, type PaylasimSonucu } from "../cekirdek/platform";
import { duz } from "../cekirdek/yardimci";
import type { HedefAdi } from "./markalar";

export type Hedef = HedefAdi | "diger";

export const HEDEFLER: { id: Hedef; ad: string }[] = [
  { id: "whatsapp", ad: "WhatsApp" },
  { id: "instagram", ad: "Instagram" },
  { id: "tiktok", ad: "TikTok" },
  { id: "facebook", ad: "Facebook" },
  { id: "x", ad: "X" },
  { id: "diger", ad: "" },
];

/** Android paket adları (ilk yüklü olan açılır). */
const PAKET: Record<HedefAdi, string[]> = {
  whatsapp: ["com.whatsapp", "com.whatsapp.w4b"],
  instagram: ["com.instagram.android"],
  tiktok: ["com.zhiliaoapp.musically", "com.ss.android.ugc.trill"],
  facebook: ["com.facebook.katana", "com.facebook.lite"],
  x: ["com.twitter.android"],
};

const KANAL: Record<Hedef, string> = { whatsapp: "wa", instagram: "ig", tiktok: "tt", facebook: "fb", x: "x", diger: "diger" };

export const paylasimAdresi = (h: Hedef) => `https://${SUNUCU}/i/p-${KANAL[h]}`;

/** Paylaşılacak olan: kart görseli (yoksa yalnız metin), dosya adı ve kısa metin (adres sona eklenir). */
export type Paylasim = { gorsel: Blob | null; ad: string; metin: string };
/** yok: uygulama bu telefonda yüklü değil (Android). */
export type HedefSonucu = PaylasimSonucu | "kopyalandi" | "yok";

/** menuyeGidiyor: paylaşım menüsü açılmadan hemen önce çağrılır (kişiye hangi uygulamayı seçeceği söylenir). */
export async function hedefePaylas(h: Hedef, p: Paylasim, menuyeGidiyor?: () => void): Promise<HedefSonucu> {
  const adres = paylasimAdresi(h);
  const oz = duz(p.metin);
  const metin = `${oz}\n\n${adres}`;
  const menu = async () => (p.gorsel ? gorselPaylas(p.gorsel, p.ad, metin) : metinPaylas(metin));
  if (h === "diger") return menu();
  if (PLATFORM === "ios" || ((h === "instagram" || h === "tiktok") && PLATFORM === "web")) {
    menuyeGidiyor?.();
    return menu();
  }
  const r = await uygulamayaPaylas(PAKET[h], metin, p.gorsel, p.ad);
  if (r !== "yok") return r;
  if (PLATFORM === "android" && (h === "whatsapp" || h === "instagram" || h === "tiktok")) return "yok";
  if (h === "whatsapp") {
    disAc(`https://wa.me/?text=${encodeURIComponent(metin)}`);
    return "paylasildi";
  }
  if (h === "x") {
    const kisa = oz.length > 200 ? `${oz.slice(0, 199).trimEnd()}…` : oz;
    disAc(`https://x.com/intent/post?text=${encodeURIComponent(kisa)}&url=${encodeURIComponent(adres)}`);
    return "paylasildi";
  }
  disAc(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(adres)}`);
  return "paylasildi";
}
