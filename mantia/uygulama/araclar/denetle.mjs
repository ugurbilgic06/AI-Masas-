// Tasarım denetimi: yeni ekran eklendikçe arayüz dağılmasın diye birkaç kural.
//   · Hata (derlemeyi durdurur): emoji yok (simgeler src/tasarim/simgeler.ts'te, tek çizgi; burç ve gezegen
//     işaretleri metin biçiminde, U+FE0E ile); yazı ailesi yalnız --baslik, --govde ve --mono.
//   · Hata: renk, gradyan ve bulanık gölge yalnız temel.css değişkeni olarak tanımlanır (iki görünüm için);
//     bileşen stili var(--...) kullanır. Betik blokları (tuval çizimi, veri) bu üç kurala girmez.
//   · Hata: dvh birimini 108'den eski Android WebView tanımaz; her dvh satırının üstünde aynı satırın vh hâli durur.
// Çalıştırma: npm run denetle (CI'da derlemeden önce çalışır).
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const kok = new URL("../src/", import.meta.url).pathname;
const dosyalar = [];
(function gez(d) {
  for (const f of readdirSync(d)) {
    const y = join(d, f);
    if (statSync(y).isDirectory()) gez(y);
    else if (/\.(svelte|css)$/.test(f) && !y.endsWith("tasarim/temel.css")) dosyalar.push(y);
  }
})(kok);

const kurallar = [
  { ad: "renk temel.css'te tanımlanmalı", re: /#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/g, stil: true },
  { ad: "emoji kullanılmaz", re: /\p{Extended_Pictographic}/gu },
  { ad: "gradyan temel.css değişkeni olmalı", re: /(linear|radial|conic)-gradient\(/g, stil: true },
  { ad: "bulanık gölge temel.css değişkeni olmalı", re: /box-shadow:(?!\s*(inset\b|none\b|var\(--[a-z0-9-]+\)\s*(;|$)))/g, stil: true },
  { ad: "yazı ailesi yalnız var(--baslik), var(--govde) ya da var(--mono)", re: /font-family:(?!\s*var\(--(baslik|govde|mono)\))/g },
];

let hata = 0;
const uyarilar = new Map();
for (const f of dosyalar) {
  const satirlar = readFileSync(f, "utf8").split("\n");
  let betik = false;
  const yaz = (i, ad) => {
    hata++;
    console.log(`${relative(kok, f)}:${i + 1}  ${ad}\n    ${satirlar[i].trim()}`);
  };
  satirlar.forEach((s, i) => {
    if (/<script[\s>]/.test(s)) betik = true;
    const betikSatiri = betik;
    if (/<\/script>/.test(s)) betik = false;
    for (const k of kurallar) {
      if (k.stil && betikSatiri) continue;
      k.re.lastIndex = 0;
      if (!k.re.test(s)) continue;
      if (k.uyari) {
        uyarilar.set(k.ad, (uyarilar.get(k.ad) ?? 0) + 1);
        continue;
      }
      yaz(i, k.ad);
    }
    if (/\ddvh/.test(s) && satirlar[i - 1]?.replace(/(\d)vh/g, "$1dvh") !== s) yaz(i, "üstünde aynı satırın vh hâli olmalı");
  });
}
for (const [ad, n] of uyarilar) console.log(`uyarı: ${n} satır, ${ad}`);
if (hata) {
  console.log(`\n${hata} kural ihlali.`);
  process.exit(1);
}
console.log(`Tasarım denetimi geçti (${dosyalar.length} dosya).`);
