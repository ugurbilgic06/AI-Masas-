// Tariflerin kendi içinde tutarlılığı (ağsız, modelsiz, bir saniye): gıda güvenliği sıcaklıkları, alerjen, diyet, malzeme ile adım uyumu ve
// 40 çevirinin Türkçeyle aynı sayıları söylemesi. Sayıların kaynağı: ABD Tarım Bakanlığı'nın en düşük iç sıcaklık tablosu (kümes
// hayvanı 74, kıyma 71, balık ve bütün et 63 °C), ev konserveciliği merkezi NCHFP (reçel kavanozu ters çevrilmez, kaynar suda işlenir).
// Çalıştırma: node sofrato/deneme/tarif-denetle.mjs [--bozma]   (--bozma: tarifleri bilerek bozar, denetimin yakaladığını gösterir)
import fs from "node:fs";

const WEB = new URL("../web/", import.meta.url);
const oku = (y) => JSON.parse(fs.readFileSync(new URL(y, WEB), "utf8"));
const tr = oku("tarifler.json").tarifler;
const diller = fs.readdirSync(new URL("diller/", WEB)).filter((d) => fs.existsSync(new URL(`diller/${d}/tarifler.json`, WEB)));
const ceviri = Object.fromEntries(diller.map((d) => [d, new Map(oku(`diller/${d}/tarifler.json`).tarifler.map((t) => [t.id, t]))]));

const kucuk = (s) => String(s || "").toLocaleLowerCase("tr");
const adimYazi = (a) => [a.baslik, a.anlatim, a.kontrol, a.hedef, ...(a.kurtarma || [])].filter(Boolean).join(" ");
const metin = (t) => kucuk([...(t.adimlar || []).map(adimYazi), ...(t.guvenlik || [])].join(" "));

// Malzemede geçen söz -> alerjen. Soya sosu buğdayla mayalanır, bu yüzden gluten de sayılır.
const ALERJEN = [
  ["gluten", /(^|[ ,])(un|unu|bulgur|makarna|spagetti|ekmek|irmik|bisküvi|kedi dili|galeta|yufka|erişte)( |$|,)|soya sosu|buğday/, /pirinç unu|pirinç eriştesi|mısır unu/],
  ["süt", /(^|[ ,])(süt|sütü|tereyağı|yoğurt|krema|peynir|peyniri|kaşar|parmesan|pecorino|labne|mascarpone|kaymak|mozzarella|beyaz peynir)( |$|,)/, /hindistan cevizi süt/],
  ["yumurta", /yumurta/],
  ["balık", /palamut|levrek|somon|balık|hamsi|ançüez/],
  ["susam", /susam|tahin/],
  ["soya", /soya/],
  ["yer fıstığı", /yer fıstığı/],
  ["kuruyemiş", /ceviz|badem|fındık|antep fıstığı|dolmalık fıstık|çam fıstığı|kaju/],
];
const ET = /tavuk|dana|kuzu|kıyma|antrikot|ördek|sucuk|pastırma|guanciale|pancetta|palamut|levrek|balık|et suyu/;
const HAYVANSAL = new RegExp(ET.source + "|yumurta|süt|tereyağı|yoğurt|peynir|krema|bal( |$)");

export function denetle(tarifler, cev) {
  const hata = [], uyari = [];
  for (const t of tarifler) {
    const m = metin(t), ml = (t.malzemeler || []).map((x) => (typeof x === "string" ? { ad: x } : x));
    const adlar = ml.map((x) => kucuk(x.ad)), hepsi = adlar.join(" | ");
    const ekle = (l, s) => l.push(`${t.id}: ${s}`);
    // 1. Güvenli iç sıcaklık
    if (/tavuk (göğsü|but|baget)|bütün tavuk|tavuk pirzola|ördek göğsü/.test(hepsi) && !/74/.test(m)) ekle(hata, "kümes hayvanı var, 74 °C yok");
    if (/palamut|levrek|somon/.test(hepsi) && !/63/.test(m)) ekle(hata, "balık var, 63 °C yok");
    for (const a of t.adimlar || []) {
      const y = kucuk(adimYazi(a));
      if (/ördek|tavuk/.test(hepsi) && /(\d+) °c(?: ve üstü)? tam pişmiş/.test(y) && +y.match(/(\d+) °c(?: ve üstü)? tam pişmiş/)[1] < 74) ekle(hata, "kümes hayvanı 74 °C altında 'tam pişmiş' sayılıyor");
      if (/palamut|levrek|somon/.test(hepsi)) for (const [, d] of y.matchAll(/(\d+)(?:-\d+)? °c/g)) if (+d >= 45 && +d < 63) ekle(hata, `balık için ${d} °C yazıyor`);
      if (/kavanoz/.test(y) && /ters çevir/.test(y)) ekle(hata, "reçel kavanozu ters çevriliyor");
      if (/(çiğ )?tavuğu (bol suda |suyla )?yıka/.test(y)) ekle(hata, "çiğ tavuk yıkatılıyor");
    }
    // 2. Bekletme ve bal uyarısı
    if (/oda sıcaklığın(d|a)[^.;]*soğu|tencerede soğumaya bırak|oda sıcaklığına gelince/.test(m) && !/2 saat/.test(m)) ekle(hata, "oda sıcaklığında soğutuyor, 2 saat sınırı yok");
    if (adlar.some((a) => /^bal( |$)/.test(a)) && !/1 yaşından küçük/.test(m)) ekle(hata, "bal var, 1 yaş altı uyarısı yok");
    // 3. Alerjen: malzemede olan listede de olsun
    for (const [al, var_, yok] of ALERJEN) {
      const olan = adlar.find((a) => var_.test(a) && !(yok && yok.test(a) && !var_.test(a.replace(yok, ""))));
      const listede = (t.alerjen || []).includes(al);
      if (olan && !listede) ekle(hata, `"${olan}" var, alerjen listesinde ${al} yok`);
      if (!olan && listede && t.id !== "serbest") ekle(uyari, `alerjen listesinde ${al} var, malzemede bulunamadı`);
    }
    // 4. Diyet etiketi
    if ((t.diyet || []).includes("vejetaryen")) for (const a of adlar) if (ET.test(a)) ekle(ET.test(a.split(" ya da ")[0]) ? hata : uyari, `vejetaryen deniyor, malzemede "${a}" var`);
    if ((t.diyet || []).includes("vegan")) for (const a of adlar) if (HAYVANSAL.test(a)) ekle(hata, `vegan deniyor, malzemede "${a}" var`);
    // 5. Malzeme adımlarda geçiyor mu (sözcüğün ilk dört harfi yeter: "domates" / "domatesleri")
    const yazi = kucuk((t.adimlar || []).map(adimYazi).join(" "));
    for (const x of ml) {
      // Toplu anılanlar ("yağları ısıt", "baharatlarla") ve yalnız servis için ya da isteğe bağlı olanlar aranmaz.
      if (/servis için|isteğe bağlı/.test(kucuk(x.not)) || (/yağ/.test(kucuk(x.ad)) && /yağ/.test(yazi)) || (/baharat/.test(yazi) && /tarçın|biber|kekik|yenibahar|kimyon/.test(kucuk(x.ad))) || /hamur malzemelerini/.test(yazi)) continue;
      const s = kucuk(x.ad).replace(/[(),]/g, " ").split(/\s+/).filter((k) => k.length > 2 && !/^(ya|da|veya|taze|kuru|kırmızı|beyaz|yeşil|sıvı|toz|sıcak|soğuk|olgun)$/.test(k));
      if (s.length && !s.some((k) => yazi.includes(k.slice(0, Math.min(4, k.length))))) ekle(uyari, `"${x.ad}" listede var, adımlarda geçmiyor`);
    }
    // 6. Çeviriler: sayı ve liste boyu Türkçeyle aynı, sıcaklıklar tutuyor
    const derece = (s) => [...String(s).normalize("NFKC").replace(/[০-৯]/g, (c) => c.charCodeAt(0) - 0x9e6).replace(/[०-९]/g, (c) => c.charCodeAt(0) - 0x966).matchAll(/\d+/g)].map((x) => x[0]);
    for (const [d, liste] of Object.entries(cev)) {
      const c = liste.get(t.id);
      if (!c) { ekle(hata, `${d}: çevirisi yok`); continue; }
      for (const k of ["adimlar", "malzemeler", "guvenlik"]) if ((c[k] || []).length !== (t[k] || []).length) ekle(hata, `${d}: ${k} sayısı ${(c[k] || []).length}, Türkçede ${(t[k] || []).length}`);
      const bak = (yer, a, b) => {
        const var_ = new Set(derece(b));
        for (const [, x, y] of String(a || "").matchAll(/(\d+)(?:-(\d+))? °C/g)) for (const n of [x, y]) if (n && !var_.has(n)) ekle(hata, `${d}: ${yer}: ${n} °C yok`);
      };
      (t.adimlar || []).forEach((a, i) => { for (const k of ["anlatim", "hedef"]) bak(`${i + 1}. adım`, a[k], (c.adimlar || [])[i]?.[k]); });
      (t.guvenlik || []).forEach((g, i) => bak("güvenlik", g, (c.guvenlik || [])[i]));
    }
  }
  return { hata, uyari };
}

const { hata, uyari } = denetle(tr, ceviri);
for (const u of uyari) console.log("uyarı ", u);
for (const h of hata) console.log("KALDI ", h);
console.log(`\n${tr.length} tarif, ${diller.length} çeviri: ${hata.length} yanlış, ${uyari.length} uyarı`);
process.exitCode = hata.length ? 1 : 0;

if (process.argv.includes("--bozma")) {
  const kopya = () => structuredClone(tr), bul = (l, id) => l.find((t) => t.id === id);
  const yaz = (t, a, b) => { for (const x of t.adimlar) for (const k of ["anlatim", "hedef"]) if (x[k]) x[k] = x[k].replace(a, b); t.guvenlik = (t.guvenlik || []).map((g) => g.replace(a, b)); };
  const bozma = {
    "tavuk 74 → 64": (l) => yaz(bul(l, "firinda-tavuk-patates"), /74/g, "64"),
    "ördek 74 → 65": (l) => yaz(bul(l, "ordek-gogsu"), /74/g, "65"),
    "levrek 63 → 60": (l) => yaz(bul(l, "citir-derili-levrek"), /63/g, "60"),
    "kavanoz ters": (l) => (bul(l, "ayva-receli").adimlar[5].anlatim += " Kavanozu ters çevir."),
    "bal uyarısı silinir": (l) => (bul(l, "balli-susamli-tavuk").guvenlik = ["Tavuk 74 °C"]),
    "2 saat silinir": (l) => yaz(bul(l, "sutlac"), /2 saat/g, "uzun süre"),
    "gluten silinir": (l) => (bul(l, "tavuklu-pad-thai").alerjen = ["soya", "balık", "yumurta", "yer fıstığı"]),
    "vegan yemeğe tereyağı": (l) => bul(l, "zeytinyagli-taze-fasulye").malzemeler.push({ ad: "tereyağı" }),
    "bir çeviride eksik uyarı": (l) => bul(l, "menemen").guvenlik = ["Yeni not"],
  };
  let n = 0;
  for (const [ad, f] of Object.entries(bozma)) {
    const l = kopya(); f(l);
    const y = denetle(l, ceviri).hata.length > hata.length; n += y;
    console.log(y ? "yakalandı " : "KAÇTI     ", ad);
  }
  console.log(`${n}/${Object.keys(bozma).length} bozma yakalandı`);
}
