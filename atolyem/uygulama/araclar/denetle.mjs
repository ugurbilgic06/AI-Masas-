// Tasarım denetimi: yeni ekran eklendikçe arayüz dağılmasın diye birkaç kesin kural.
//   · Renk yalnız src/tasarim/temel.css'te tanımlanır; bileşenler var(--...) kullanır.
//   · Emoji yok (simgeler src/tasarim/simgeler.ts'te, tek çizgi).
//   · Ürün sahnesinde gradyan ve yumuşak gölge serbest.
//   · Yazı ailesi yalnız --baslik ve --govde.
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
  { ad: "renk yalnız temel.css'te tanımlanır", re: /#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/g },
  { ad: "emoji kullanılmaz", re: /\p{Extended_Pictographic}/gu },
  { ad: "yazı ailesi yalnız var(--govde) ya da var(--baslik)", re: /font-family:(?!\s*var\(--(govde|baslik)\))/g },
];

let hata = 0;
for (const f of dosyalar) {
  const satirlar = readFileSync(f, "utf8").split("\n");
  satirlar.forEach((s, i) => {
    for (const k of kurallar) {
      k.re.lastIndex = 0;
      if (k.re.test(s)) {
        hata++;
        console.log(`${relative(kok, f)}:${i + 1}  ${k.ad}\n    ${s.trim()}`);
      }
    }
  });
}
if (hata) {
  console.log(`\n${hata} kural ihlali.`);
  process.exit(1);
}
console.log(`Tasarım denetimi temiz (${dosyalar.length} dosya).`);
