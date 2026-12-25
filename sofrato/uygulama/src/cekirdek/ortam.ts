// Uygulamanın nerede çalıştığı ve sunucunun adresi. Ekranlar bu dosyayı doğrudan kullanmaz.

import { turkceMi } from "../dil/dil";

export const SURUM = "1.0.1";
export const SUNUCU = "sofrato.vardan.systems";

type Capacitor = {
  getPlatform?: () => string;
  Plugins?: Record<string, unknown>;
};

const cap = (): Capacitor | undefined => (globalThis as { Capacitor?: Capacitor }).Capacitor;

export type Platform = "ios" | "android" | "web";
const p = cap()?.getPlatform?.();
export const PLATFORM: Platform = p === "ios" || p === "android" ? p : "web";

// Geliştirmede (vite) ve yerel denemede (127.0.0.1) istekler aynı kökene gider; vite onları yerel
// sunucuya yönlendirir. Mağaza uygulamasında (capacitor://localhost, https://localhost) tam adres.
// Testler (node) location olmadan da bu dosyayı yükleyebilsin.
const yer = globalThis.location as Location | undefined;
const YEREL = import.meta.env.DEV || yer?.hostname === "127.0.0.1";
export const API = YEREL ? "" : `https://${SUNUCU}`;
export const WS = YEREL ? `${yer?.protocol === "https:" ? "wss" : "ws"}://${yer?.host ?? "127.0.0.1:5173"}` : `wss://${SUNUCU}`;

/** Yerel Capacitor eklentisi (StatusBar, App, Purchases, Haptics). Web'de yoktur. */
export function eklenti<T>(ad: string): T | undefined {
  return cap()?.Plugins?.[ad] as T | undefined;
}

export type YasalSayfa = "gizlilik" | "kosullar" | "destek";
const INGILIZCE: Record<YasalSayfa, string> = { gizlilik: "privacy", kosullar: "terms", destek: "support" };
/** Türkçe dışındaki dillerde İngilizce yasal sayfalar açılır. */
export const yasalAdres = (s: YasalSayfa) => `https://${SUNUCU}/${turkceMi() ? s : INGILIZCE[s]}`;
