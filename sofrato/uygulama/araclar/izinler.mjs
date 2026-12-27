// iPhone izin yazılarını çevirir: src/icerik/izinMetinleri.ts'teki Türkçe yazıların src/diller/<dil>.json çevirilerini
// store-kit/ios/App/App/<dil>.lproj/InfoPlist.strings dosyalarına yazar ve Xcode projesine (InfoPlist.strings çeşit
// grubu, Resources, knownRegions) ekler. Çevirisi olmayan dil atlanır (telefon İngilizceye düşer). Info.plist'teki
// yazılar da Türkçe kaynakla eşitlenir. Çalıştırma: node araclar/izinler.mjs (çeviri işi dala indikten sonra).
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";

const KOK = fileURLToPath(new URL("..", import.meta.url));
const IOS = join(KOK, "..", "store-kit", "ios", "App");
const APP = join(IOS, "App");
const PROJE = join(IOS, "App.xcodeproj", "project.pbxproj");

// Uygulama dil kodu → iOS yerelleştirme klasörü (telefon "zh-Hans-CN" için zh-Hans'ı, "pt-PT" ve "pt-BR" için pt'yi seçer).
const IOS_KOD = { zh: "zh-Hans", "zh-Hant": "zh-Hant" };

const kaynak = readFileSync(join(KOK, "src", "icerik", "izinMetinleri.ts"), "utf8");
const izinler = [...kaynak.matchAll(/(NS\w+UsageDescription):\s*t\("((?:[^"\\]|\\.)*)"\)/g)].map((m) => ({ anahtar: m[1], tr: JSON.parse(`"${m[2]}"`) }));
if (izinler.length < 3) throw new Error("izinMetinleri.ts okunamadı");

const kac = (s) => s.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, "\\n");
const diller = ["tr", ...readdirSync(join(KOK, "src", "diller")).filter((f) => f.endsWith(".json") && f !== "kaynak.json").map((f) => f.slice(0, -5))];
const yazilan = [];
const eksik = [];
for (const dil of diller) {
  const sozluk = dil === "tr" ? null : JSON.parse(readFileSync(join(KOK, "src", "diller", `${dil}.json`), "utf8"));
  const satirlar = [];
  for (const { anahtar, tr } of izinler) {
    const v = dil === "tr" ? tr : sozluk[tr];
    if (typeof v !== "string" || !v.trim()) break;
    satirlar.push(`"${anahtar}" = "${kac(v.trim())}";`);
  }
  if (satirlar.length !== izinler.length) {
    eksik.push(dil);
    continue;
  }
  const kod = IOS_KOD[dil] ?? dil;
  mkdirSync(join(APP, `${kod}.lproj`), { recursive: true });
  writeFileSync(join(APP, `${kod}.lproj`, "InfoPlist.strings"), `/* araclar/izinler.mjs üretir; elle değiştirme. */\n${satirlar.join("\n")}\n`);
  yazilan.push(kod);
}

// Info.plist: Türkçe kaynakla eşit (yerelleştirme bulunamazsa görünen yazı).
let plist = readFileSync(join(APP, "Info.plist"), "utf8");
for (const { anahtar, tr } of izinler) {
  const kalip = new RegExp(`(<key>${anahtar}</key>\\s*<string>)[^<]*(</string>)`);
  if (!kalip.test(plist)) throw new Error(`Info.plist'te ${anahtar} yok`);
  plist = plist.replace(kalip, (_, a, b) => a + tr.replace(/&/g, "&amp;").replace(/</g, "&lt;") + b);
}
writeFileSync(join(APP, "Info.plist"), plist);

// Xcode projesi: kimlikler dil kodundan türetilir (her çalıştırmada aynı), var olan girdi yinelenmez.
const kimlik = (s) => createHash("sha1").update("sofrato-izin-" + s).digest("hex").slice(0, 24).toUpperCase();
const GRUP = kimlik("grup");
const DOSYA = kimlik("derleme");
let p = readFileSync(PROJE, "utf8");
const ekle = (bolum, satir) => {
  if (p.includes(satir.trim())) return;
  const i = p.indexOf(`/* End ${bolum} section */`);
  if (i < 0) throw new Error(`${bolum} bölümü yok`);
  p = p.slice(0, i) + satir + p.slice(i);
};
ekle("PBXBuildFile", `\t\t${DOSYA} /* InfoPlist.strings in Resources */ = {isa = PBXBuildFile; fileRef = ${GRUP} /* InfoPlist.strings */; };\n`);
for (const kod of yazilan)
  ekle("PBXFileReference", `\t\t${kimlik(kod)} /* ${kod} */ = {isa = PBXFileReference; lastKnownFileType = text.plist.strings; name = ${kod}; path = ${kod}.lproj/InfoPlist.strings; sourceTree = "<group>"; };\n`);
// Çeşit grubu her çalıştırmada yeniden yazılır (dil listesi değişebilir).
p = p.replace(new RegExp(`\\t\\t${GRUP} /\\* InfoPlist.strings \\*/ = \\{[\\s\\S]*?\\n\\t\\t\\};\\n`), "");
ekle(
  "PBXVariantGroup",
  `\t\t${GRUP} /* InfoPlist.strings */ = {\n\t\t\tisa = PBXVariantGroup;\n\t\t\tchildren = (\n${yazilan.map((k) => `\t\t\t\t${kimlik(k)} /* ${k} */,\n`).join("")}\t\t\t);\n\t\t\tname = InfoPlist.strings;\n\t\t\tsourceTree = "<group>";\n\t\t};\n`,
);
const listeyeEkle = (baslangic, liste, satir) => {
  const i = p.indexOf(baslangic);
  if (i < 0) throw new Error(`${baslangic} yok`);
  const j = p.indexOf(`${liste} = (\n`, i);
  const k = p.indexOf("\n\t\t\t);", j);
  if (j < 0 || k < 0) throw new Error(`${baslangic}: ${liste} listesi yok`);
  if (p.slice(j, k).includes(satir.trim())) return;
  p = p.slice(0, k) + "\n" + satir + p.slice(k);
};
listeyeEkle("504EC3061FED79650016851F /* App */ = {", "children", `\t\t\t\t${GRUP} /* InfoPlist.strings */,`);
listeyeEkle("504EC3021FED79650016851F /* Resources */ = {", "files", `\t\t\t\t${DOSYA} /* InfoPlist.strings in Resources */,`);
const bolgeler = p.match(/knownRegions = \(\n([\s\S]*?)\n\t\t\t\);/);
const mevcut = new Set(bolgeler[1].split("\n").map((s) => s.trim().replace(/,$/, "").replace(/^"|"$/g, "")).filter(Boolean));
const tum = [...mevcut, ...yazilan.filter((k) => !mevcut.has(k))];
p = p.replace(bolgeler[0], `knownRegions = (\n${tum.map((k) => `\t\t\t\t${/^[A-Za-z0-9]+$/.test(k) ? k : `"${k}"`},`).join("\n")}\n\t\t\t);`);
writeFileSync(PROJE, p);

console.log(`${yazilan.length} dil yazıldı: ${yazilan.join(" ")}`);
if (eksik.length) console.log(`Çevirisi eksik (atlandı): ${eksik.join(" ")}`);
