// 320 × 568 pt pencerede her dilde bütün ekranlar: uygulamanın kendi deneme/pencere.mjs dosyası bütün dillerle çalıştırılır,
// üstüne iki denetim eklenir: kutusundan taşan ya da üç noktayla kesilen yazı ve sağdan sola dillerde sayfa yönü.
// Önce: <uygulama>/deneme/baslat.sh (üç uygulama aynı kapıları kullanır, tek tek açılır).
// Kullanım: NODE_PATH=$(npm root -g) node ceviri-denetim/ekran320.mjs sofrato|enstruman|atolyem [dil,dil...]
import { readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { KOK } from "./ortak.mjs";

const [uygulama, secilen] = process.argv.slice(2);
const diller = secilen
  ? secilen.split(",")
  : uygulama === "atolyem"
    ? ["tr", "en", "en-GB"]
    : ["tr", ...readdirSync(join(KOK, uygulama, "uygulama/src/diller")).filter((x) => x.endsWith(".json") && x !== "kaynak.json").map((x) => x.slice(0, -5))];

const EK = `
  for (const e of document.querySelectorAll("body *")) {
    const yazili = [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim());
    const g = getComputedStyle(e);
    if (!yazili || g.display === "inline" || g.visibility === "hidden" || !e.clientWidth || e.closest("[aria-hidden=true], .gizli, svg, .tarif-alt, .marka, .gorunmez")) continue;
    if (document.querySelector("dialog[open]") && !e.closest("dialog[open]")) continue;
    const fazla = e.scrollWidth - e.clientWidth;
    if (fazla > 1 && !/auto|scroll/.test(g.overflowX)) (kotu.add ? kotu.add.bind(kotu) : kotu.push.bind(kotu))(\`\${g.overflowX === "visible" ? "taşan" : "kesik"} yazı \${fazla} pt (.\${String(e.className).split(" ").filter((c) => !c.startsWith("s-") && !c.startsWith("svelte")).join(".") || e.tagName}): \${e.innerText.replace(/\\s+/g, " ").trim().slice(0, 50)}\`);
  }
  if (/^(ar|he)/.test(document.documentElement.lang) && getComputedStyle(document.documentElement).direction !== "rtl") (kotu.add ? kotu.add.bind(kotu) : kotu.push.bind(kotu))("sayfa sağdan sola değil");
`;
let s = readFileSync(join(KOK, uygulama, "deneme/pencere.mjs"), "utf8");
const degis = (a, b) => {
  const y = s.replace(a, b);
  if (y === s) throw new Error(`pencere.mjs'de beklenen satır yok: ${a}`);
  s = y;
};
degis(/const PENCERELER = \[[\s\S]*?\]\.filter\(.*\);/, `const PENCERELER = ${JSON.stringify(diller.map((d) => ["dar-320", d, 320, 568, [20, 0, 0, 0]]))};`);
degis(/\n  const (ekran = document\.querySelector\("\.ekran"\)|tasma = )/, (m) => EK + m);
// Kaydırınca görünen alt alan kusur değildir: yalnız erişilemeyen düğme yazılır.
s = s.replace(/k\.bottom > boy - alt \+ 1\)/g, (m) => `${m.slice(0, -1)} && k.bottom - boy + alt > (document.querySelector(".ekran") ? Math.max(0, ...[document.scrollingElement, ...document.querySelectorAll(".ekran, .ekran *")].filter((x) => x.contains(e)).map((x) => x.scrollHeight - x.clientHeight - x.scrollTop)) : 0))`);
// Tayca, Çince ve Japoncada sözcükler boşlukla ayrılmaz: satırın yazı içinde bölünmesi olağandır.
s = s.replace("kotu.add(`bölünen sözcük", "/^(th|zh|ja)/.test(document.documentElement.lang) || kotu.add(`bölünen sözcük");
s = s.replace(/bulunan\.slice\(0, \d+\)/, "[...new Set(bulunan)]");
if (uygulama === "atolyem") degis(/locale: dil === "tr" \? "tr-TR" : "en-US"/, `locale: { tr: "tr-TR", en: "en-US" }[dil] ?? dil`);
const gecici = join(KOK, uygulama, `deneme/.dar-${process.pid}.mjs`);
writeFileSync(gecici, s);
const r = spawnSync("node", [gecici], { stdio: "inherit" });
rmSync(gecici);
process.exit(r.status ?? 1);
