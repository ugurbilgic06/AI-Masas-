// Sözlükleri denetler: eksik anahtar, bozulan yer tutucu ve <b>, eksik çoğul biçimi, boş ya da kaynağın dilinde
// kalmış yazı, sözcük içinde yabancı harf, görünmez karakter, değişen yasal metin.
// Kullanım: node ceviri-denetim/denetle.mjs [--taban=<commit>] [--dil=de] [--duzeltme=<dosya>]
//   --taban     yasal metinler o commit'tekiyle karşılaştırılır
//   --duzeltme  henüz işlenmemiş düzeltme dosyasını (duzeltmeler/<dil>.json biçimi) üstüne koyup öyle denetler
// Hata varsa çıkış kodu 1.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { JSON_UYGULAMALAR, KILITLI, KOK, atolyemSozlugu, atolyemSunucuIletileri, bicimler, dilleri, iosYazilari, oku } from "./ortak.mjs";

const sec = (ad) => process.argv.find((x) => x.startsWith(`--${ad}=`))?.slice(ad.length + 3);
const yalniz = sec("dil");
const taban = sec("taban");
const ustune = sec("duzeltme") ? JSON.parse(readFileSync(sec("duzeltme"), "utf8")).duzeltme : [];
const hatalar = [];
const uyarilar = [];
let bakilan = 0;

// Yineleme serbest: Macarca ve Hintçede "10'ar dakika" sayının yinelenmesiyle söylenir ("{0}-{0} perc").
const tutucular = (s) => [...new Set(s.match(/\{\w+\}/g) ?? [])].sort().join(" ");
const etiketler = (s) => (s.match(/<\/?\w+[^>]*>/g) ?? []).join("");
const YAZI = { ru: "Cyrillic", uk: "Cyrillic", bg: "Cyrillic", el: "Greek", ar: "Arabic", he: "Hebrew", hi: "Devanagari", mr: "Devanagari", bn: "Bengali", ta: "Tamil", te: "Telugu", th: "Thai" };
const TURKCE_HARF = /[ğışİĞŞ]/;

function biri(yer, dil, k, v) {
  const hata = (x) => hatalar.push(`${yer} ${dil}: ${x} · ${k.slice(0, 70)}`);
  if (v == null) return hata("çeviri yok");
  const kural = new Intl.PluralRules(dil);
  const gereken = new Map(); // biçim → 0-200 arasında kaç sayı
  for (let i = 0; i <= 200; i++) gereken.set(kural.select(i), (gereken.get(kural.select(i)) ?? 0) + 1);
  const bilinen = new Set(kural.resolvedOptions().pluralCategories);
  if (typeof v !== "string") {
    // Azerbaycancada sayıdan sonra ad değişmez: "other" yeter. İbranicede "many" eski Android'lerin (CLDR 41) biçimidir.
    for (const b of gereken.keys()) if (!(b in v) && dil !== "az") hata(`"${b}" çoğul biçimi yok`);
    for (const b of Object.keys(v)) if (!bilinen.has(b) && b !== "other" && !(dil === "he" && b === "many")) hata(`"${b}" bu dilde yok`);
  }
  for (const [b, s] of bicimler(v)) {
    bakilan++;
    if (typeof s !== "string" || !s.trim()) { hata("boş"); continue; }
    if (s !== s.trim() && k === k.trim()) hata("başta ya da sonda boşluk");
    if (/ {2,}/.test(s)) hata("çift boşluk");
    // Tek sayıya karşılık gelen biçim sayıyı sözcükle yazabilir ("une minute").
    const tek = b && (gereken.get(b) ?? 0) <= 1;
    const sayisiz = tutucular(k).split(" ").filter((x) => x !== "{0}" && x !== "{n}").join(" ");
    if (tutucular(s) !== tutucular(k) && !(tek && tutucular(s) === sayisiz)) hata(`yer tutucu: "${tutucular(k)}" → "${tutucular(s)}"`);
    if (/\{(?!\w+\})|(?<!\{\w+)\}/.test(s)) hata("bozuk süslü ayraç");
    if (etiketler(s).replace(/ .*?>/g, ">") !== etiketler(k).replace(/ .*?>/g, ">")) hata(`etiket: ${etiketler(k)} → ${etiketler(s)}`);
    if (/[\uFFFD\u200B\uFEFF\u202A-\u202E]/.test(s)) hata("görünmez ya da bozuk karakter");
    if (dil !== "az" && dil !== "ro" && TURKCE_HARF.test(s.replace(/Vardan|Atölyem|Türkçe/g, ""))) hata(`Türkçe harf: ${s.slice(0, 60)}`);
    if (dil === "ro" && /[şţŞŢ]/.test(s)) hata("Rumencede sedilli ş/ţ (virgüllü ș/ț olmalı)");
    const yz = YAZI[dil];
    if (yz) {
      const karisik = s.match(new RegExp(`\\p{Script=${yz}}\\p{Script=Latin}|\\p{Script=Latin}\\p{Script=${yz}}`, "u"));
      if (karisik) (/\p{Script=Latin}{2,}/u.test(s) ? uyarilar : hatalar).push(`${yer} ${dil}: sözcükte iki yazı "${karisik[0]}" · ${s.slice(0, 60)}`);
    }
    const sayilar = (x) => (x.replace(/\{\w+\}/g, "").match(/\p{Nd}+/gu) ?? []).sort().join(" ");
    if (!b && sayilar(s) !== sayilar(k)) uyarilar.push(`${yer} ${dil}: sayı "${sayilar(k)}" → "${sayilar(s)}" · ${k.slice(0, 60)}`);
  }
}

const eskisi = (yol) => {
  try {
    return JSON.parse(execFileSync("git", ["-C", KOK, "show", `${taban}:${yol}`], { encoding: "utf8", maxBuffer: 1 << 26, stdio: ["ignore", "pipe", "ignore"] }));
  } catch {
    return null;
  }
};

for (const [uyg, klasor] of Object.entries(JSON_UYGULAMALAR)) {
  const anahtarlar = oku(`${klasor}/uygulama/src/diller/kaynak.json`).metinler.map((x) => x.k);
  const kume = new Set(anahtarlar);
  for (const dil of dilleri(klasor)) {
    if (yalniz && dil !== yalniz) continue;
    const yol = `${klasor}/uygulama/src/diller/${dil}.json`;
    const s = oku(yol);
    for (const d of ustune) if (d.uygulama === uyg) s[d.anahtar] = d.yeni;
    for (const k of anahtarlar) biri(uyg, dil, k, s[k]);
    for (const k of Object.keys(s)) if (!kume.has(k)) uyarilar.push(`${uyg} ${dil}: kaynakta yok · ${k.slice(0, 70)}`);
    const e = taban && eskisi(yol);
    if (e) for (const k of anahtarlar) if (KILITLI.test(k) && e[k] !== undefined && JSON.stringify(e[k]) !== JSON.stringify(s[k])) hatalar.push(`${uyg} ${dil}: yasal metin değişmiş · ${k.slice(0, 70)}`);
  }
  const kac = Object.entries(iosYazilari(klasor)).filter(([d]) => !yalniz || d === yalniz);
  for (const [d, y] of kac) for (const [k, v] of Object.entries(y)) if (!v.trim()) hatalar.push(`${uyg}/ios ${d}: ${k} boş`);
}
if (!yalniz || yalniz === "en") {
  const { EN, EN_UK } = await atolyemSozlugu();
  for (const d of ustune) if (d.uygulama === "atolyem") EN[d.anahtar] = d.yeni; else if (d.uygulama === "atolyem/uk") EN_UK[d.anahtar] = d.yeni;
  for (const [k, v] of Object.entries(EN)) biri("atolyem", "en", k, v);
  for (const [k, v] of Object.entries(EN_UK)) biri("atolyem/uk", "en", k, v);
  for (const [k, v] of Object.entries(atolyemSunucuIletileri())) biri("atolyem/sunucu", "en", k, v);
}
for (const dil of dilleri("sofrato")) {
  if (yalniz && dil !== yalniz) continue;
  const s = oku(`sofrato/web/diller/${dil}/malzemeler.json`);
  for (const k of oku("sofrato/web/diller/kaynak/malzemeler.json").malzemeler) if (!s[k]?.ad?.trim()) hatalar.push(`sofrato/malzemeler ${dil}: ${k} yok`);
}

if (!process.argv.includes("--sessiz")) for (const x of uyarilar) console.log("uyarı", x);
for (const x of hatalar) console.log("HATA ", x);
console.log(`\n${bakilan} metin, ${hatalar.length} hata, ${uyarilar.length} uyarı`);
process.exit(hatalar.length ? 1 : 0);
