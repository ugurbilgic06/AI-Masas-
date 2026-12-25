// Kullanıcının gördüğü bütün metinleri koddan toplar: uygulama, dil, anahtar, metin.
// Kullanım: node ceviri-denetim/topla.mjs <çıktı klasörü> [--dil=de]
//   <çıktı>/<dil>.json (denetleyen için: Türkçe, nerede geçtiği, çeviri) ve <çıktı>/metinler.tsv
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { JSON_UYGULAMALAR, androidYazilari, atolyemSozlugu, atolyemSunucuIletileri, bicimler, dilleri, iosYazilari, oku } from "./ortak.mjs";

const cikti = process.argv[2];
if (!cikti || cikti.startsWith("--")) throw new Error("Çıktı klasörünü ver: node ceviri-denetim/topla.mjs <klasör>");
const yalniz = process.argv.find((x) => x.startsWith("--dil="))?.slice(6);
mkdirSync(cikti, { recursive: true });

const diller = {}; // dil → uygulama → [{ k, n, v }]
const ekle = (dil, uyg, x) => ((diller[dil] ??= {})[uyg] ??= []).push(x);

for (const [uyg, klasor] of Object.entries(JSON_UYGULAMALAR)) {
  const kaynak = oku(`${klasor}/uygulama/src/diller/kaynak.json`).metinler;
  for (const { k, n } of kaynak) ekle("tr", uyg, { k, n, v: k });
  const bilinen = new Map(kaynak.map((x) => [x.k, x.n]));
  for (const dil of dilleri(klasor)) {
    const s = oku(`${klasor}/uygulama/src/diller/${dil}.json`);
    for (const [k, n] of bilinen) ekle(dil, uyg, { k, n, v: s[k] ?? null });
    for (const k of Object.keys(s)) if (!bilinen.has(k)) ekle(dil, uyg, { k, n: "kaynakta artık yok", v: s[k] });
  }
  const IOS = { "zh-Hans": "zh" };
  for (const [d, y] of Object.entries(iosYazilari(klasor))) for (const [k, v] of Object.entries(y)) ekle(IOS[d] ?? d, `${uyg}/ios`, { k, v });
  const AND = { values: "en", "values-in": "id" };
  for (const [d, y] of Object.entries(androidYazilari(klasor))) if (y.app_name) ekle(AND[d] ?? d.replace("values-", ""), `${uyg}/android`, { k: "app_name", v: y.app_name });
}
for (const dil of dilleri("sofrato")) {
  const s = oku(`sofrato/web/diller/${dil}/malzemeler.json`);
  for (const [k, v] of Object.entries(s)) ekle(dil, "sofrato/malzemeler", { k, v: v.ad, es: v.es ?? [] });
}
const { EN, EN_UK } = await atolyemSozlugu();
for (const [k, v] of Object.entries(EN)) {
  ekle("tr", "atolyem", { k, v: k });
  ekle("en", "atolyem", { k, v, ...(EN_UK[k] ? { uk: EN_UK[k] } : {}) });
}
for (const [k, v] of Object.entries(atolyemSunucuIletileri())) ekle("en", "atolyem/sunucu", { k, v });
for (const [d, y] of Object.entries(iosYazilari("atolyem"))) for (const [k, v] of Object.entries(y)) ekle(d, "atolyem/ios", { k, v });

const satir = ["uygulama\tdil\tanahtar\tbiçim\tmetin"];
const tek = (x) => String(x).replace(/[\t\n]/g, " ");
let toplam = 0;
for (const [dil, u] of Object.entries(diller).sort()) {
  if (yalniz && dil !== yalniz) continue;
  writeFileSync(join(cikti, `${dil}.json`), JSON.stringify(u, null, 1) + "\n");
  for (const [uyg, dizi] of Object.entries(u)) for (const x of dizi) for (const [b, v] of bicimler(x.v)) (toplam++, satir.push([uyg, dil, x.k, b, v].map(tek).join("\t")));
}
writeFileSync(join(cikti, "metinler.tsv"), satir.join("\n") + "\n");
console.log(`${Object.keys(diller).length} dil, ${toplam} metin → ${cikti}`);
for (const uyg of ["muzik-hocam", "sofrato", "atolyem"]) console.log(`  ${uyg}: ${Object.values(diller).filter((u) => u[uyg]).length} dil, ${diller.tr[uyg].length} kaynak metin`);
