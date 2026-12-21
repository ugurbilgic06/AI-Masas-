// Sunucudaki çevirileri (/api/ceviri/<dil>) denetleyip depoya yazar (enstruman-ceviri.yml çalıştırır):
//   uygulama/src/diller/<dil>.json   arayüz sözlüğü (eksik ya da bozuk satır İngilizceyle doldurulur)
//   web/ceviri/<dil>.json            katalog ve ders çevirisi (eşleşmeyen ders atlanır, uygulama İngilizceye düşer)
//   magaza/yerel/<dil>.json          mağaza metinleri, ürün adları, iPhone izin metinleri (sınır aşımı raporda)
//   store-kit: Android values-<dil>/strings.xml ve iOS <dil>.lproj/InfoPlist.strings (ana ekran adı, izin metinleri)
// Kullanım: node enstruman/araclar/ceviri-getir.mjs [dil...]   (dil yoksa sözlükteki hepsi)
// Çıkış kodu 0; rapor ceviri-raporu.md'ye ve ekrana yazılır. Elle düzenleme gerekmez; sözlük araclar/ceviri-sozluk.json.
import fs from "node:fs";
import path from "node:path";

const KOK = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const ALAN = process.env.ENSTRUMAN_ALAN || "https://enstruman.vardan.systems";
const oku = (y) => JSON.parse(fs.readFileSync(path.join(KOK, y), "utf8"));
const yaz = (y, v) => {
  fs.mkdirSync(path.dirname(path.join(KOK, y)), { recursive: true });
  fs.writeFileSync(path.join(KOK, y), typeof v === "string" ? v : JSON.stringify(v, null, 1) + "\n");
};

const sozluk = oku("araclar/ceviri-sozluk.json");
const kaynak = oku("uygulama/src/diller/kaynak.json").metinler;
const en = oku("uygulama/src/diller/en.json");
const katalog = oku("web/enstrumanlar.json");
const dersler = oku("web/dersler.json").dersler;
const magazaKaynak = oku("magaza/metinler-en.json");
const diller = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(sozluk.diller);

const yerTutucu = (s) => [...new Set(String(s).match(/\{\d+\}/g) || [])].sort().join(",");
const kalin = (s) => (String(s).match(/<\/?b>/g) || []).length;
const metinMi = (v) => typeof v === "string" && v.trim().length > 0;
const rapor = [];

function arayuzDenetle(dil, gelen) {
  const cikti = {};
  const eksik = [], bozuk = [];
  for (const { k } of kaynak) {
    const kay = en[k];
    const v = gelen ? gelen[k] : undefined;
    if (v == null) {
      eksik.push(k);
      if (kay != null) cikti[k] = kay;
      continue;
    }
    if (kay && typeof kay === "object") {
      const formlar = typeof v === "string" ? { other: v } : v;
      const iyi = formlar && metinMi(formlar.other) && Object.values(formlar).every((f) => metinMi(f) && yerTutucu(f) === yerTutucu(kay.other));
      if (iyi) cikti[k] = Object.fromEntries(Object.entries(formlar).filter(([c]) => ["zero", "one", "two", "few", "many", "other"].includes(c)));
      else (bozuk.push(k), (cikti[k] = kay));
      continue;
    }
    if (!metinMi(v) || yerTutucu(v) !== yerTutucu(k) || kalin(v) !== kalin(k)) {
      bozuk.push(k);
      if (kay != null) cikti[k] = kay;
      continue;
    }
    cikti[k] = v;
  }
  return { cikti, eksik, bozuk };
}

function icerikDenetle(dil, p) {
  const c = { dil, surum: 1, secenek: {}, enstruman: {}, akort: {}, ders: {} };
  const sorun = [];
  const kat = p.katalog || {};
  const ens = new Map(katalog.enstrumanlar.map((e) => [e.id, e]));
  for (const [id, v] of Object.entries(kat.enstruman || {})) {
    if (!ens.has(id) || !v || typeof v !== "object") continue;
    const o = {};
    for (const a of ["ad", "alt", "tanit"]) if (metinMi(v[a])) o[a] = v[a].trim();
    if (Object.keys(o).length) c.enstruman[id] = o;
  }
  const secenekler = new Set();
  for (const [tur, alan] of [["aile", "aileler"], ["bolge", "bolgeler"], ["sistem", "sistemler"], ["hedef", "hedefler"], ["katman", "katmanlar"]])
    for (const x of katalog[alan] || []) secenekler.add(`${tur}:${x.id}`);
  for (const [id, v] of Object.entries(kat.secenek || {})) {
    if (!secenekler.has(id) || !v || typeof v !== "object") continue;
    const o = {};
    for (const a of ["ad", "kisa", "acik"]) if (metinMi(v[a])) o[a] = v[a].trim();
    if (Object.keys(o).length) c.secenek[id] = o;
  }
  const akortlar = new Map();
  for (const e of katalog.enstrumanlar) for (const a of e.akortlar || []) akortlar.set(`${e.id}/${a.id}`, a);
  for (const [id, v] of Object.entries(kat.akort || {})) {
    const a = akortlar.get(id);
    if (!a || !v || typeof v !== "object") continue;
    const o = {};
    if (metinMi(v.ad)) o.ad = v.ad.trim();
    if (metinMi(v.not)) o.not = v.not.trim();
    if (Array.isArray(v.adlar) && a.adlar && v.adlar.length === a.adlar.length && v.adlar.every(metinMi)) o.adlar = v.adlar.map((x) => x.trim());
    if (Object.keys(o).length) c.akort[id] = o;
  }
  if (dil !== "en") {
    const eksikEns = katalog.enstrumanlar.filter((e) => !c.enstruman[e.id] || !c.enstruman[e.id].ad).map((e) => e.id);
    if (eksikEns.length) sorun.push(`katalog: ${eksikEns.length} enstrümanın adı yok (${eksikEns.slice(0, 8).join(", ")})`);
    const eksikSec = [...secenekler].filter((s) => !c.secenek[s]);
    if (eksikSec.length) sorun.push(`katalog: ${eksikSec.length} seçenek yok (${eksikSec.slice(0, 8).join(", ")})`);
  }
  const alanlar = ["baslik", "anlatim", "bak", "kurtarma", "ipucu", "yer"];
  for (const d of dersler) {
    let v = null;
    for (const parca of ["ders-1", "ders-2", "ders-3"]) if (p[parca] && p[parca][d.id]) v = p[parca][d.id];
    if (dil === "en") continue;
    if (!v) {
      sorun.push(`ders yok: ${d.id}`);
      continue;
    }
    if (!Array.isArray(v.adimlar) || v.adimlar.length !== d.adimlar.length) {
      sorun.push(`ders adım sayısı tutmuyor: ${d.id} (${Array.isArray(v.adimlar) ? v.adimlar.length : "yok"} / ${d.adimlar.length})`);
      continue;
    }
    const o = { adimlar: [] };
    if (metinMi(v.baslik)) o.baslik = v.baslik.trim();
    if (metinMi(v.alt)) o.alt = v.alt.trim();
    v.adimlar.forEach((a, i) => {
      const x = {};
      for (const k of alanlar) if (a && metinMi(a[k]) && (k === "yer" ? d.adimlar[i].hedef?.yer : d.adimlar[i][k])) x[k] = a[k].trim();
      o.adimlar.push(x);
    });
    c.ders[d.id] = o;
  }
  return { c, sorun };
}

const SINIR = { appstore: { name: 30, subtitle: 30, promo: 170, keywords: 100, description: 4000 }, play: { title: 30, short: 80, full: 4000 } };
function magazaDenetle(dil, m) {
  const sorun = [];
  if (!m || !m.appstore || !m.play) return { m: null, sorun: ["mağaza metni yok"] };
  for (const [bolum, alanlar] of Object.entries(SINIR))
    for (const [a, n] of Object.entries(alanlar)) {
      const v = m[bolum] && m[bolum][a];
      if (!metinMi(v)) sorun.push(`${bolum}.${a} boş`);
      else if ([...v].length > n) sorun.push(`${bolum}.${a} ${[...v].length}/${n}`);
    }
  if (m.appstore && /,\s/.test(m.appstore.keywords || "")) sorun.push("keywords: virgülden sonra boşluk");
  for (const [u, x] of Object.entries(magazaKaynak.urunler)) {
    if (u === "grup") {
      if (!metinMi(m.urunler && m.urunler.grup) || [...m.urunler.grup].length > 30) sorun.push("urunler.grup");
      continue;
    }
    const y = m.urunler && m.urunler[u];
    if (!y || !metinMi(y.ad) || [...y.ad].length > 30) sorun.push(`${u}.ad`);
    if (!y || !metinMi(y.aciklama) || [...y.aciklama].length > 45) sorun.push(`${u}.aciklama ${y && y.aciklama ? [...y.aciklama].length : 0}/45`);
  }
  if (!m.izinler || !metinMi(m.izinler.kamera) || !metinMi(m.izinler.mikrofon)) sorun.push("izinler eksik");
  return { m, sorun };
}

// Apple, aboneliği olan uygulamanın açıklamasında kullanım koşulları bağlantısı ister. Çeviriye bağlantı girmez (sunucu istemi
// "Do not add prices or links" der); App Store açıklamasının sonuna her çalışmada burada eklenir.
const YASAL = "https://enstruman.vardan.systems";
const YASAL_ETIKET = {
  en: ["Terms of Use", "Privacy Policy"],
  de: ["Nutzungsbedingungen", "Datenschutzerklärung"],
  es: ["Términos de uso", "Política de privacidad"],
  fr: ["Conditions d'utilisation", "Politique de confidentialité"],
  id: ["Ketentuan Penggunaan", "Kebijakan Privasi"],
  it: ["Termini d'uso", "Informativa sulla privacy"],
  ja: ["利用規約", "プライバシーポリシー"],
  ko: ["이용약관", "개인정보 처리방침"],
  pt: ["Termos de Uso", "Política de Privacidade"],
};
function yasalEkle(dil, m) {
  const a = m && m.appstore && m.appstore.description;
  if (!metinMi(a) || a.includes(`${YASAL}/terms`)) return m;
  const [kosul, gizlilik] = YASAL_ETIKET[dil] || YASAL_ETIKET.en;
  return { ...m, appstore: { ...m.appstore, description: `${a.trimEnd()}\n\n${kosul}: ${YASAL}/terms\n${gizlilik}: ${YASAL}/privacy` } };
}

// Android kaynak klasörü eski ISO kodunu ister: Endonezce values-in (values-id bazı sürümlerde eşleşmez).
const ANDROID_DIL = { id: "in", he: "iw" };
const xml = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/'/g, "\\'").replace(/"/g, '\\"');
const plistMetni = (s) => String(s).replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, " ");

for (const dil of diller) {
  let j;
  try {
    const r = await fetch(`${ALAN}/api/ceviri/${dil}`, { headers: { "User-Agent": "enstruman-ceviri-getir" } });
    j = await r.json();
  } catch (e) {
    rapor.push(`## ${dil}\n- alınamadı: ${String(e).slice(0, 120)}`);
    continue;
  }
  const p = (j && j.parcalar) || {};
  const satirlar = [`## ${dil}`, `- parçalar: ${Object.keys(p).sort().join(", ") || "yok"}`];
  const terim = (sozluk.diller[dil] && sozluk.diller[dil].terimler) || {};
  if (dil !== "en" && p.arayuz) {
    const { cikti, eksik, bozuk } = arayuzDenetle(dil, p.arayuz);
    yaz(`uygulama/src/diller/${dil}.json`, cikti);
    satirlar.push(`- arayüz: ${Object.keys(cikti).length} satır; eksik ${eksik.length}, bozuk ${bozuk.length} (İngilizceyle dolduruldu)`);
    for (const k of [...eksik, ...bozuk].slice(0, 12)) satirlar.push(`  - ${k}`);
  }
  if (p.katalog || p["ders-1"] || p["ders-2"] || p["ders-3"]) {
    const { c, sorun } = icerikDenetle(dil, p);
    yaz(`web/ceviri/${dil}.json`, c);
    satirlar.push(`- içerik: ${Object.keys(c.enstruman).length} enstrüman, ${Object.keys(c.secenek).length} seçenek, ${Object.keys(c.akort).length} akort, ${Object.keys(c.ders).length} ders`);
    for (const s of sorun) satirlar.push(`  - ${s}`);
  }
  if (dil !== "en" && p.magaza) {
    const { m, sorun } = magazaDenetle(dil, yasalEkle(dil, p.magaza));
    if (m) {
      yaz(`magaza/yerel/${dil}.json`, m);
      if (m.izinler && terim.home_screen_name) {
        const kisa = terim.home_screen_name;
        yaz(
          `store-kit/android/app/src/main/res/values-${ANDROID_DIL[dil] || dil}/strings.xml`,
          `<?xml version='1.0' encoding='utf-8'?>\n<resources>\n    <string name="app_name">${xml(kisa)}</string>\n    <string name="title_activity_main">${xml(kisa)}</string>\n</resources>\n`
        );
        yaz(
          `store-kit/ios/App/App/${dil}.lproj/InfoPlist.strings`,
          `/* Ana ekrandaki ad ve izin metinleri (araclar/ceviri-getir.mjs yazar) */\n"CFBundleDisplayName" = "${plistMetni(kisa)}";\n"NSCameraUsageDescription" = "${plistMetni(m.izinler.kamera)}";\n"NSMicrophoneUsageDescription" = "${plistMetni(m.izinler.mikrofon)}";\n`
        );
      }
    }
    satirlar.push(`- mağaza: ${sorun.length ? sorun.join("; ") : "sınırlar içinde"}`);
  }
  rapor.push(satirlar.join("\n"));
}

const metin = `# Çeviri raporu (${new Date().toISOString().slice(0, 16)} UTC)\n\n${rapor.join("\n\n")}\n`;
yaz("araclar/ceviri-raporu.md", metin);
console.log(metin);
