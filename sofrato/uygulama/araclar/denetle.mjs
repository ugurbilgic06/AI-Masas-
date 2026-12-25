// Tasarım denetimi: yeni ekran eklendikçe arayüz dağılmasın diye birkaç kesin kural.
//   · Renk yalnız src/tasarim/temel.css'te tanımlanır; bileşenler var(--...) kullanır.
//   · Emoji yok (simgeler src/tasarim/simgeler.ts'te, tek çizgi).
//   · Gradyan ve bulanık gölge yok; ayrım çizgiyle yapılır.
//   · Yazı ailesi yalnız --baslik, --govde ve --mono.
// Çalıştırma: npm run denetle (CI'da derlemeden önce çalışır).
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const kok = fileURLToPath(new URL("../src/", import.meta.url));
const dosyalar = [];
(function gez(d) {
  for (const f of readdirSync(d)) {
    const y = join(d, f);
    if (statSync(y).isDirectory()) gez(y);
    else if (/\.(svelte|css)$/.test(f) && relative(kok, y).split(sep).join("/") !== "tasarim/temel.css") dosyalar.push(y);
  }
})(kok);

const kurallar = [
  { ad: "renk yalnız temel.css'te tanımlanır", re: /#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/g },
  { ad: "emoji kullanılmaz", re: /\p{Extended_Pictographic}/gu },
  { ad: "gradyan kullanılmaz", re: /(linear|radial|conic)-gradient\(/g },
  { ad: "bulanık gölge kullanılmaz (yalnız inset çizgi)", re: /box-shadow:(?!\s*(inset|none)\b)/g },
  { ad: "yazı ailesi yalnız var(--baslik), var(--govde) ya da var(--mono)", re: /font-family:(?!\s*var\(--(baslik|govde|mono)\))/g },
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
