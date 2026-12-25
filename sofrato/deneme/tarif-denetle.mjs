// Tariflerin kendi içinde tutarlılığı (ağsız, modelsiz, bir saniye): gıda güvenliği sıcaklıkları, alerjen, diyet, malzeme ile adım uyumu ve
// 40 çevirinin Türkçeyle aynı sayıları (derece, dakika, saat) ve alerjenleri söylemesi. Bakılan alerjenler: gluten, süt, yumurta, balık,
// susam, soya, yer fıstığı, kuruyemiş; kereviz, hardal, sülfit, kabuklular, yumuşakça ve acı bakla aranmaz. Sayıların kaynağı: ABD Tarım Bakanlığı'nın en düşük iç sıcaklık tablosu (kümes
// hayvanı 74, kıyma 71, balık ve bütün et 63 °C), ev konserveciliği merkezi NCHFP (reçel kavanozu ters çevrilmez, kaynar suda en az 10,
// 300 metreden yüksekte 15, 1.800 metreden yüksekte 20 dakika işlenir).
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
    if (/antrikot/.test(hepsi) && !/63 °c/.test(kucuk((t.guvenlik || []).join(" ")))) ekle(hata, "bütün et var, güvenlik notunda 63 °C yok");
    if (/köfte/.test(kucuk(t.baslik)) && /kıyma/.test(hepsi) && !/71 °c/.test(m)) ekle(hata, "kıymalı köfte, 71 °C yok");
    if (/reçel/.test(kucuk(t.baslik))) {
      if (!/kaynar suda 1\d dakika/.test(m)) ekle(hata, "reçel kavanozu kaynar suda en az 10 dakika tutulmuyor");
      if (!/300 metreden[^.]*15[^.]*1\.800 metreden[^.]*20 dakika/.test(m)) ekle(hata, "reçelde yükseklik süreleri (15 ve 20 dakika) yok");
    }
    if (/filizi/.test(hepsi) && !/filiz[^.]*, 2 dakika/.test(m)) ekle(hata, "fasulye filizi en az 2 dakika pişmiyor");
    for (const a of t.adimlar || []) {
      const y = kucuk(adimYazi(a));
      // Adımdaki tek sıcaklık hedefi: kümes hayvanı 74, kıyma 71 altında olamaz (fırın ayarları 100 °C üstünde kalır; ördeğin pembe seçeneği uyarıyla durur).
      for (const [, d] of y.matchAll(/(\d+)(?:-\d+)? °c/g)) {
        if (/tavuk (göğsü|but|baget)|bütün (tavuk|piliç)/.test(hepsi) && +d >= 45 && +d < 74) ekle(hata, `tavuk için ${d} °C yazıyor`);
        if (/kıyma/.test(hepsi) && +d >= 45 && +d < 71) ekle(hata, `kıyma için ${d} °C yazıyor`);
      }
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
    // 6. Çeviriler: alerjen, diyet ve liste boyu Türkçeyle aynı; Türkçedeki her derece, dakika ve saat sayısı çeviride de var
    const sayilar = (s) => [...String(s || "").normalize("NFKC").replace(/[০-৯]/g, (c) => c.charCodeAt(0) - 0x9e6).replace(/[०-९]/g, (c) => c.charCodeAt(0) - 0x966).matchAll(/\d+/g)].map((x) => x[0]);
    for (const [d, liste] of Object.entries(cev)) {
      const c = liste.get(t.id);
      if (!c) { ekle(hata, `${d}: çevirisi yok`); continue; }
      for (const k of ["alerjen", "diyet"]) if (JSON.stringify(c[k] || []) !== JSON.stringify(t[k] || [])) ekle(hata, `${d}: ${k} Türkçedekinden farklı`);
      for (const k of ["adimlar", "malzemeler", "guvenlik"]) if ((c[k] || []).length !== (t[k] || []).length) ekle(hata, `${d}: ${k} sayısı ${(c[k] || []).length}, Türkçede ${(t[k] || []).length}`);
      const bak = (yer, a, b) => {
        const var_ = sayilar(b), fazla = d !== "en" && var_.some((n) => !sayilar(a).includes(n));
        for (const [, x, y, birim] of String(a || "").matchAll(/(\d+)(?:-(\d+))? (°C|dakika|dk|saat|saniye|sn)/g)) for (const n of [x, y]) if (n && !var_.includes(n)) {
          // 1 ve 2 birçok dilde sözcükle yazılır ("ساعتين"): yerine başka bir sayı gelmişse yanlış sayılır.
          if (birim === "°C" || +n > 2 || fazla) ekle(hata, `${d}: ${yer}: ${n} ${birim} yok`);
        }
      };
      (t.adimlar || []).forEach((a, i) => { for (const k of ["anlatim", "hedef", "kontrol"]) bak(`${i + 1}. adım`, a[k], (c.adimlar || [])[i]?.[k]); });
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
    "çeviride eksik uyarı": (l) => bul(l, "menemen").guvenlik.push("Yeni not"),
    "kadınbudu kıyma 71 → 50": (l) => yaz(bul(l, "kadinbudu-kofte"), /71/g, "50"),
    "antrikot 63 → 45": (l) => yaz(bul(l, "tereyagli-antrikot"), /63/g, "45"),
    "yalnız adımda tavuk 74 → 60": (l) => { for (const a of bul(l, "tavuk-sote").adimlar) for (const k of ["anlatim", "hedef", "kontrol"]) if (a[k]) a[k] = a[k].replace(/74/g, "60"); },
    "reçelde kaynar su silinir": (l) => (bul(l, "ayva-receli").adimlar[5].anlatim = "Kavanozları kapat, soğut."),
    "filiz 2 dakika → 10 saniye": (l) => yaz(bul(l, "tavuklu-pad-thai"), /2 dakika çevir/g, "10 saniye çevir"),
    "Almancada reçel 10 → 1 dakika": (l, c) => { const a = c.de.get("ayva-receli").adimlar[5]; a.anlatim = a.anlatim.replace("10 Minuten", "1 Minute"); },
    "Almancada 2 → 12 saat": (l, c) => { const t = c.de.get("sutlac"); t.guvenlik = t.guvenlik.map((g) => g.replace("2 Stunden", "12 Stunden")); },
    "İngilizcede alerjen silinir": (l, c) => (c.en.get("tabaga-sunum").alerjen = []),
  };
  let n = 0;
  for (const [ad, f] of Object.entries(bozma)) {
    const l = kopya(), c = structuredClone(ceviri); f(l, c);
    const y = denetle(l, c).hata.length > hata.length; n += y;
    console.log(y ? "yakalandı " : "KAÇTI     ", ad);
  }
  console.log(`${n}/${Object.keys(bozma).length} bozma yakalandı`);
}
