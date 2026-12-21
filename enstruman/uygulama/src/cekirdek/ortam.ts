// Uygulamanın nerede çalıştığı ve sunucunun adresi. Ekranlar bu dosyayı doğrudan kullanmaz.

export const SURUM = "1.0.0";
export const SUNUCU = "enstruman.vardan.systems";

type Capacitor = {
  getPlatform?: () => string;
  Plugins?: Record<string, unknown>;
};

const cap = (): Capacitor | undefined => (globalThis as { Capacitor?: Capacitor }).Capacitor;

export type Platform = "ios" | "android" | "web";
const p = cap()?.getPlatform?.();
export const PLATFORM: Platform = p === "ios" || p === "android" ? p : "web";

// Geliştirmede (vite) ve yerel denemede (127.0.0.1) istekler aynı kökene gider; vite onları yerel sunucuya
// yönlendirir. Mağaza uygulamasında (capacitor://localhost, https://localhost) tam adres.
// Testler (node) location olmadan da bu dosyayı yükleyebilsin.
const yer = globalThis.location as Location | undefined;
const YEREL = import.meta.env.DEV || yer?.hostname === "127.0.0.1";
export const API = YEREL ? "" : `https://${SUNUCU}`;
export const WS = YEREL ? `${yer?.protocol === "https:" ? "wss" : "ws"}://${yer?.host ?? "127.0.0.1:5173"}` : `wss://${SUNUCU}`;

/** Yerel Capacitor eklentisi (StatusBar, App, Haptics). Web'de yoktur. */
export function eklenti<T>(ad: string): T | undefined {
  return cap()?.Plugins?.[ad] as T | undefined;
}

/** Destek sayfası (gizlilik ve koşullar mağaza öncesi ayrı onayla yayımlanır). */
export const destekAdresi = (tr: boolean) => `https://${SUNUCU}/${tr ? "destek" : "support"}`;
/** Gizlilik politikası ve kullanım koşulları (yayımı Mirac'ın onayıyla açılır). */
export const yasalAdres = (tur: "gizlilik" | "kosullar", tr: boolean) =>
  `https://${SUNUCU}/${tur === "gizlilik" ? (tr ? "gizlilik" : "privacy") : tr ? "kosullar" : "terms"}`;
