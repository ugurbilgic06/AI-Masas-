// Üç uygulamanın arayüz sözlüklerinin yeri ve biçimi. Öteki betikler buradan okur.
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

export const KOK = fileURLToPath(new URL("..", import.meta.url));
export const oku = (yol) => JSON.parse(readFileSync(join(KOK, yol), "utf8"));

/** Sözlüğü <dil>.json olan uygulamalar (kaynak metin Türkçe, anahtar metnin kendisi). */
export const JSON_UYGULAMALAR = { "muzik-hocam": "enstruman", sofrato: "sofrato" };

export const dilleri = (klasor) =>
  readdirSync(join(KOK, klasor, "uygulama/src/diller"))
    .filter((f) => f.endsWith(".json") && f !== "kaynak.json")
    .map((f) => f.slice(0, -5))
    .sort();

/** Atölyem'in sözlüğü TypeScript dosyasıdır; Node 22 türleri atıp içe aktarır. */
export const atolyemSozlugu = () => import(join(KOK, "atolyem/uygulama/src/cekirdek/en.ts"));

/** iPhone izin yazıları: { dil: { anahtar: metin } } (dil adı klasörün adıdır: zh-Hans, zh-Hant, id...). */
export function iosYazilari(klasor) {
  const kok = join(KOK, klasor, "store-kit/ios/App/App");
  const c = {};
  for (const d of readdirSync(kok).filter((x) => x.endsWith(".lproj"))) {
    const yol = join(kok, d, "InfoPlist.strings");
    if (!existsSync(yol)) continue;
    c[d.slice(0, -6)] = Object.fromEntries([...readFileSync(yol, "utf8").matchAll(/^"([^"]+)"\s*=\s*"((?:[^"\\]|\\.)*)";/gm)].map((m) => [m[1], m[2].replace(/\\(.)/g, "$1")]));
  }
  return c;
}

/** Android'de telefonun gösterdiği yazılar (uygulama adı): { "values-de": { app_name } }. */
export function androidYazilari(klasor) {
  const kok = join(KOK, klasor, "store-kit/android/app/src/main/res");
  const c = {};
  for (const d of readdirSync(kok).filter((x) => x.startsWith("values"))) {
    const yol = join(kok, d, "strings.xml");
    if (!existsSync(yol)) continue;
    c[d] = Object.fromEntries([...readFileSync(yol, "utf8").matchAll(/<string name="([^"]+)">([^<]*)<\/string>/g)].map((m) => [m[1], m[2]]));
  }
  return c;
}

/** Sözlük değeri: düz yazı ya da çoğul biçimleri. [[biçim, yazı], ...] */
export const bicimler = (v) => (typeof v === "string" ? [["", v]] : Object.entries(v ?? {}));

/** Atölyem sunucusunun İngilizce telefona gönderdiği hata ve durum iletileri (worker.js, EN_METIN). */
export function atolyemSunucuIletileri() {
  const w = readFileSync(join(KOK, "atolyem/sunucu/worker.js"), "utf8");
  const bas = w.indexOf("const EN_METIN = {");
  const govde = w.slice(bas, w.indexOf("\n};", bas));
  return Object.fromEntries([...govde.matchAll(/^\s*("(?:[^"\\]|\\.)*"):\s*("(?:[^"\\]|\\.)*"),?$/gm)].map((m) => [JSON.parse(m[1]), JSON.parse(m[2])]));
}

/** Onaylı yasal metin (rıza, aydınlatma, yaş beyanı, izin, yenilenme koşulu): çevirisi değişmez, yalnız öneri yazılır. */
export const KILITLI = /rıza|yurt dışı|OpenRouter|Gemini|55 güne|kaydetmez|kaydedilmez|KVKK|ydınlatma metn|18 yaşından büyüğüm|kendiliğinden yenilenir|saklanmaz|saklamaz|Şefle pişirirken şef kameradan|paylaşım kartını istersen fotoğraflarına/;
