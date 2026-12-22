#!/usr/bin/env node
// iPhone izin pencerelerinin (kamera, mikrofon, fotoğraf) açıklamalarını uygulamanın sözlüklerinden her dil için
// ios/App/App/<dil>.lproj/InfoPlist.strings olarak yazar ve Xcode projesine (InfoPlist.strings çeşit grubu, Resources,
// knownRegions) ekler. İngilizcesi Info.plist'te durur (geliştirme dili en); çeviri anahtarları
// uygulama/src/cekirdek/izinler.ts'teki İngilizce metinlerdir. Çevirisi eksik dil atlanır (iPhone o dilde İngilizce gösterir).
// Yeniden çalıştırılabilir: önceki üretimi silip baştan yazar. Çalıştırma: node store-kit/scripts/izin-metinleri.mjs
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const STORE = join(dirname(fileURLToPath(import.meta.url)), "..");
const DILLER = process.env.IZIN_DILLER || join(STORE, "..", "uygulama", "src", "diller");
const APP = join(STORE, "ios", "App", "App");
const PROJE = join(STORE, "ios", "App", "App.xcodeproj", "project.pbxproj");

const xmlCoz = (s) => s.replace(/&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const plist = readFileSync(join(APP, "Info.plist"), "utf8");
const izinler = [...plist.matchAll(/<key>(NS\w+UsageDescription)<\/key>\s*<string>([^<]*)<\/string>/g)].map((m) => [m[1], xmlCoz(m[2])]);
if (!izinler.length) throw new Error("Info.plist'te izin açıklaması bulunamadı");

// Uygulama yazılarındaki görünmez satır işaretleri (U+00AD, U+2060) izin penceresine geçmez.
const kacir = (s) => s.replace(/[\u00ad\u2060]/g, "").replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, "\\n");
// Xcode'un yazdığı gibi: harf, rakam, _ . / dışında karakter içeren değer tırnaklı.
const deger = (s) => (/^[A-Za-z0-9_./]+$/.test(s) ? s : `"${s}"`);
// Kimlikler her çalıştırmada aynı çıksın (fark yalnız gerçek değişiklikte görünsün).
const kimlik = (s) => createHash("md5").update("mantia-infoplist-" + s).digest("hex").slice(0, 24).toUpperCase();

const yazilan = [];
const atlanan = [];
for (const dosya of readdirSync(DILLER).filter((f) => f.endsWith(".json") && f !== "kaynak.json").sort()) {
  const dil = dosya.slice(0, -5);
  const sozluk = JSON.parse(readFileSync(join(DILLER, dosya), "utf8"));
  const satirlar = izinler.map(([anahtar, ingilizce]) => (typeof sozluk[ingilizce] === "string" && sozluk[ingilizce].trim() ? `"${anahtar}" = "${kacir(sozluk[ingilizce])}";` : null));
  if (satirlar.includes(null)) {
    atlanan.push(dil);
    continue;
  }
  mkdirSync(join(APP, `${dil}.lproj`), { recursive: true });
  writeFileSync(
    join(APP, `${dil}.lproj`, "InfoPlist.strings"),
    `/* Üretildi: store-kit/scripts/izin-metinleri.mjs (kaynak uygulama/src/diller/${dosya}). Elle değiştirmeyin. */\n${satirlar.join("\n")}\n`,
  );
  yazilan.push(dil);
}

let p = readFileSync(PROJE, "utf8");
const grup = kimlik("grup");
const yapi = kimlik("yapi");
// Önceki üretimi temizle.
p = p.replace(new RegExp(`\\t\\t${grup} /\\* InfoPlist\\.strings \\*/ = \\{[\\s\\S]*?\\n\\t\\t\\};\\n`), "");
p = p
  .split("\n")
  .filter((s) => !/\.lproj\/InfoPlist\.strings"?; sourceTree/.test(s) && !s.includes("/* InfoPlist.strings in Resources */") && !s.includes(`${grup} /* InfoPlist.strings */,`))
  .join("\n");

if (yazilan.length) {
  const ekle = (isaret, metin) => {
    if (!p.includes(isaret)) throw new Error("project.pbxproj'da bulunamadı: " + isaret);
    p = p.replace(isaret, metin + isaret);
  };
  ekle("/* End PBXBuildFile section */", `\t\t${yapi} /* InfoPlist.strings in Resources */ = {isa = PBXBuildFile; fileRef = ${grup} /* InfoPlist.strings */; };\n`);
  ekle(
    "/* End PBXFileReference section */",
    yazilan.map((d) => `\t\t${kimlik("dosya-" + d)} /* ${d} */ = {isa = PBXFileReference; lastKnownFileType = text.plist.strings; name = ${deger(d)}; path = ${deger(`${d}.lproj/InfoPlist.strings`)}; sourceTree = "<group>"; };\n`).join(""),
  );
  ekle(
    "/* End PBXVariantGroup section */",
    `\t\t${grup} /* InfoPlist.strings */ = {\n\t\t\tisa = PBXVariantGroup;\n\t\t\tchildren = (\n` +
      yazilan.map((d) => `\t\t\t\t${kimlik("dosya-" + d)} /* ${d} */,\n`).join("") +
      `\t\t\t);\n\t\t\tname = InfoPlist.strings;\n\t\t\tsourceTree = "<group>";\n\t\t};\n`,
  );
  const plistSatiri = "\t\t\t\t504EC3131FED79650016851F /* Info.plist */,\n";
  if (!p.includes(plistSatiri)) throw new Error("App grubunda Info.plist satırı bulunamadı");
  p = p.replace(plistSatiri, plistSatiri + `\t\t\t\t${grup} /* InfoPlist.strings */,\n`);
  const kaynaklar = /(isa = PBXResourcesBuildPhase;\n\t\t\tbuildActionMask = \d+;\n\t\t\tfiles = \(\n)/;
  if (!kaynaklar.test(p)) throw new Error("Resources aşaması bulunamadı");
  p = p.replace(kaynaklar, `$1\t\t\t\t${yapi} /* InfoPlist.strings in Resources */,\n`);
}

// knownRegions: üretilen diller eklenir, var olanlar kalır.
p = p.replace(/(knownRegions = \(\n)([\s\S]*?)(\t\t\t\);)/, (_, bas, govde, son) => {
  const var_ = new Set([...govde.matchAll(/^\s*"?([^",\s]+)"?,$/gm)].map((m) => m[1]));
  const yeni = yazilan.filter((d) => !var_.has(d)).map((d) => `\t\t\t\t${deger(d)},\n`).join("");
  return bas + govde + yeni + son;
});
writeFileSync(PROJE, p);

console.log(`InfoPlist.strings: ${yazilan.length} dil yazıldı${yazilan.length ? ` (${yazilan.join(", ")})` : ""}`);
if (atlanan.length) console.log(`Çevirisi eksik, atlandı: ${atlanan.join(", ")}`);
