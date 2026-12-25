// Ders metinlerindeki sayılar tutuyor mu? Sunucusuz ve ağsız, bir saniyeden kısa sürer.
//   node atolyem/deneme/ders-sayi.mjs [kök klasör]
// 1. İlmek: örgü ve tığ derslerinde her turun ve sıranın ilmek sayısı bir öncekinden yeniden hesaplanır
//    ("2 sık, 1 arttırma, 6 kez" 18 ilmeği 24 yapar). Kalıba uymayan yerler (yaprak, kemer, sap, bere) aşağıda tek tek hesaplanır.
// 2. Malzeme: adımda geçen alet ve renk malzeme listesinde var mı, desendeki boncuk sayısı listeyle aynı mı.
// 3. Türkçe ve İngilizce: aynı dersler, adımlar, alanlar, süre ve sayılar. İngilizcedeki inç, ip numarası gibi ekler sayılmaz.
// Kapalı atölyelerin dersleri de okunur, ama yalnız uyarı yazar: onlar hâlâ değişiyor.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const KOK = process.argv[2] || join(dirname(fileURLToPath(import.meta.url)), "..");
const oku = (yol) => JSON.parse(readFileSync(join(KOK, yol), "utf8"));
let gecti = 0, kaldi = 0, uyari = 0, kapali = false;
// 25 Aralık 2026 toplu dersleri başka biçimde yazıldı (tek adımda birkaç tur, "cm / in"); bu betik onlarda yalnız uyarır.
const TOPLU = new Set(oku("deneme/toplu-25ara.json"));
const bak = (tamam, yer, ne) => {
  if (tamam) gecti++;
  else if (kapali || yer.split(" ").some((x) => TOPLU.has(x))) { uyari++; console.log("uyarı  " + yer + ": " + ne); }
  else { kaldi++; console.log("KALDI  " + yer + ": " + ne); }
};
const orgu = oku("web/projeler.json").projeler;

// ---------- 1. İlmek sayıları ----------
const ILMEK = "(?:sık iğne|yarım çubuk|uzun çubuk|çubuk|ilmek|sık)";
const ilkSayi = (metin, kalip) => { const m = new RegExp(kalip).exec(metin || ""); return m ? Number(m[1]) : null; };
let kural = 0;
for (const p of orgu) {
  let s = null, govde = null; // şişteki ya da turdaki ilmek; küçük bir parça araya girince gövdeninki
  p.adimlar.forEach((a, i) => {
    if (govde != null) { s = govde; govde = null; }
    if (/^(?:Gaga|Yapraklar)$/.test(a.baslik)) govde = s;
    const yer = p.id + " " + (i + 1), metin = a.baslik + ". " + a.anlatim;
    if (/sihirli halka|zincir çek\. Tığı ilk zincire|ilmek at\b/i.test(a.anlatim)) s = null;
    // Başlangıç zinciri: "26 zincir", "tığdan itibaren 2. zincire": 25 ilmek
    const once = i ? p.adimlar[i - 1].anlatim : "";
    const sira = /[Tt]ığdan (?:itibaren|sayarak) (\d)\. zincir/.exec(a.anlatim);
    const zincir = ilkSayi(a.anlatim, "(\\d+) zincir çek") ?? ilkSayi(once, "(\\d+) zincir çek");
    const soz = ilkSayi(a.anlatim, ": (\\d+) ilmek") ?? ilkSayi(a.anlatim, "\\((\\d+)\\)") ?? ilkSayi(a.hedef, "(\\d+) (?:sık iğne|yarım çubuk|ilmek)");
    if (sira && zincir && soz && !/kol|yaprak|oval|^Uç:/i.test(a.baslik)) { kural++; bak(zincir - Number(sira[1]) + 1 === soz, yer, `${zincir} zincirden ${zincir - sira[1] + 1} ilmek çıkar, ${soz} yazıyor`); s = soz; return; }
    // Halkaya ilk tur: "halkaya 6 sık iğne"; "3 zincir ... 11 çubuk daha" 12 eder
    const halka = new RegExp("[Hh]alka(?:ya|nın içine) (\\d+) " + ILMEK + "( daha)?").exec(metin) || new RegExp("içine (\\d+) " + ILMEK).exec(metin);
    if (halka && !/uzun çubuk|grup|1\. tur: dört/.test(metin)) s = Number(halka[1]) + (halka[2] ? 1 : 0);
    // Turlar: "4. tur: 2 sık, 1 arttırma, 6 kez (24)"; tek turlu adımda sonuç hedefte
    const parca = a.anlatim.split(/(?=\d+(?:-\d+)?(?:\.,? |\. )tur(?:lar)?:)/).filter((x) => /^\d/.test(x));
    for (const x of parca.length ? parca : [metin]) {
      if (/^\d+\., /.test(x)) continue;
      const kez = ilkSayi(x, "(\\d+) kez"), yaz = ilkSayi(x, "\\((\\d+)\\)") ?? (parca.length > 1 ? null : ilkSayi(a.hedef, "(\\d+) (?:ilmek|sık iğne|çubuk)") ?? ilkSayi(a.hedef, "Her turda (\\d+)"));
      const kalip = new RegExp("(\\d+)(?: " + ILMEK + ")?(?: iğne)?(?:,| ve|, sonraki ilmeğe) 1 (arttırma|eksiltme)").exec(x);
      let yeni = null, neden = "";
      if (kalip) {
        const n = Number(kalip[1]), art = kalip[2] === "arttırma", grup = n + (art ? 1 : 2);
        if (s == null) continue;
        kural++; bak(s % grup === 0 && (kez == null || kez === s / grup), yer, `${s} ilmekte "${n}, 1 ${kalip[2]}" ${s / grup} kez yapılır, ${kez} yazıyor`);
        yeni = (s / grup) * (n + (art ? 2 : 1)); neden = kalip[0];
      } else if (/(?:her ilmeğe|[Hh]er ilmeğe) (?:arttırma|2 (?:sık iğne|çubuk|yarım çubuk))|[Ii]lmeğe 1 çubuk daha yap\. Sonra her ilmeğe 2/.test(x)) { yeni = s == null ? null : s * 2; neden = "her ilmeğe 2"; }
      else if (/^(?:[^.]*\. )?(?:\d+\. tur ve kapatma\. )?(\d+) eksiltme/.test(x) || /\. (\d+) eksiltme (?:yap|ör)/.test(x)) { const n = Number(/(\d+) eksiltme (?:yap|ör)/.exec(x)[1]); kural++; bak(s === 2 * n, yer, `${n} eksiltme ${2 * n} ilmek ister, turda ${s} var`); yeni = n; neden = n + " eksiltme"; }
      else if (/[Hh]er ilmeğe (?:1|yalnız|gevşek)|[Hh]er ilmeğin yalnız arka/.test(x) && !/ilk ilmeğe 2/.test(x)) { yeni = s; neden = "her ilmeğe 1"; }
      if (yeni != null && yaz != null) { kural++; bak(yeni === yaz, yer, `"${neden}" ile ${s} ilmek ${yeni} olur, ${yaz} yazıyor`); }
      if (yeni != null) s = yeni;
    }
    const son = ilkSayi(a.hedef, "^(\\d+) (?:ilmek|sık iğne|yarım çubuk|çubuk)"); if (son != null && !/hedefte/.test(a.hedef)) s = son;
  });
}

// Kalıba uymayan yerler: sayılar metinden okunur, hesap burada
const adim = (id, n) => { const p = orgu.find((x) => x.id === id), a = p && p.adimlar[n - 1]; if (!a) { bak(false, id + " " + n, "adım yok"); return { t: "", k: "", h: "" }; } return { t: a.anlatim, k: a.kontrol, h: a.hedef || "" }; };
const say = (metin, kalip) => [...metin.matchAll(new RegExp(kalip, "g"))].map((m) => Number(m[1]));
const top = (l) => l.reduce((a, b) => a + b, 0);
const esit = (id, n, ne, a, b) => { kural++; bak(a === b, id + " " + n, `${ne}: ${a} ve ${b}`); };
{
  // Yıldız: 4 zincirin 3'üne 3 ilmek; halkada her kol 2 ilmek ilerler, 5 kol 10 eder
  const kol = ilkSayi(adim("tig-yilbasi-yildizi", 3).t, "(\\d+) zincir"), halka = ilkSayi(adim("tig-yilbasi-yildizi", 2).h, "(\\d+)"), kac = 1 + 4;
  esit("tig-yilbasi-yildizi", 3, "kolun zinciri ve ilmekleri", kol - 1, top(say(adim("tig-yilbasi-yildizi", 6).t, "(\\d+) (?:sık iğne|yarım çubuk|çubuk)")));
  esit("tig-yilbasi-yildizi", 6, "kolların tuttuğu ilmek ve halka", kac * (ilkSayi(adim("tig-yilbasi-yildizi", 6).t, "halkada (\\d+) ilmek atla") + 1), halka);
  // Çiçek: bir ilmeğe yaprak, bir ilmeğe kör ilmek
  esit("tig-cicek-motifi", 4, "yaprakların tuttuğu ilmek ve halka", 2 * ilkSayi(adim("tig-cicek-motifi", 4).t, "(\\d+) kez"), ilkSayi(adim("tig-cicek-motifi", 2).h, "(\\d+)"));
  // Kalp: iki kanat aynı
  const sag = adim("tig-kalp-anahtarlik", 5).h; esit("tig-kalp-anahtarlik", 5, "iki kanat", ilkSayi(sag, "(\\d+) çubuk") * 10 + ilkSayi(sag, "(\\d+) uzun"), ilkSayi(adim("tig-kalp-anahtarlik", 3).h, "(\\d+)") * 10 + ilkSayi(adim("tig-kalp-anahtarlik", 2).h, "(\\d+)"));
  // Büyükanne karesi: her turda 4 grup artar
  [3, 5, 6].forEach((n, i) => esit("tig-buyukanne-karesi", n, "tur sonundaki grup", ilkSayi(adim("tig-buyukanne-karesi", n).h, "(\\d+) grup"), 4 * (i + 1)));
  esit("tig-granny-canta", 1, "4. turda grup", ilkSayi(adim("tig-granny-canta", 1).h, "(\\d+)"), 16);
  esit("tig-granny-canta", 8, "sapın zinciri ve ilmeği", ilkSayi(adim("tig-granny-canta", 8).t, "(\\d+) zincir") - 1, ilkSayi(adim("tig-granny-canta", 8).t, "\\((\\d+)\\)"));
  // Lale: yaprak ucu 8 ilmeğe oturur, 3 uç 24 ilmek; yeşil yaprak zincirin iki yüzünde aynı
  const uc = adim("tig-lale", 5).t.split(". Bu")[0].replace(/1 çubuk-2 zincir-1 çubuk/, ""), ucSayi = top(say(uc, "(\\d+) (?:kör ilmek|sık|yarım çubuk|çubuk)")) + 1;
  esit("tig-lale", 5, "yaprak ucunun ilmeği", ucSayi, ilkSayi(adim("tig-lale", 5).t, "Bu (\\d+) ilmeklik")); esit("tig-lale", 5, "uçlar ve tur", ucSayi * ilkSayi(adim("tig-lale", 5).t, "(\\d+) kez"), ilkSayi(adim("tig-lale", 4).h, "(\\d+)"));
  const [on, arka] = adim("tig-lale", 8).t.split("Son zincire"), d = (x) => say(x, "(\\d+) (?:kör ilmek|sık(?! iğne)|yarım çubuk|çubuk)");
  esit("tig-lale", 8, "zincir ve ilk yüz", ilkSayi(on, "(\\d+) zincir") - 1, top(d(on)) + 1); bak(d(on).join() === d(arka).reverse().join(), "tig-lale 8", "iki yüz ayna değil: " + d(on) + " / " + d(arka));
  // Ahtapot: 8 kol, aralarında 2 ilmek: 12. turun 16 ilmeği
  esit("amigurumi-ahtapot", 8, "kolların tuttuğu ilmek ve tur", ilkSayi(adim("amigurumi-ahtapot", 8).t, "Sonraki (\\d+) ilmeğe") * ilkSayi(adim("amigurumi-ahtapot", 8).t, "(\\d+) kez"), ilkSayi(adim("amigurumi-ahtapot", 7).h, "(\\d+)"));
  // Çilek yaprağı: 4 zincir, 3 kör ilmek
  esit("amigurumi-cilek", 10, "yaprak zinciri", ilkSayi(adim("amigurumi-cilek", 10).t, "(\\d+) zincir") - 1, ilkSayi(adim("amigurumi-cilek", 10).t, "(\\d+) kör ilmek"));
  // Sepet ve çanta sapları: atlanan kadar zincir, tur toplamı
  const sepet = adim("tig-penye-sepet", 6).t; esit("tig-penye-sepet", 6, "atlananla birlikte tur", top(say(sepet, "(\\d+) sık")) + top(say(sepet, "(\\d+) ilmek atla")), 36); esit("tig-penye-sepet", 7, "sap turu", top(say(sepet, "(\\d+) (?:sık|zincir)")), ilkSayi(adim("tig-penye-sepet", 7).h, "(\\d+)"));
  const canta = adim("tig-pazar-cantasi", 8).t, bant = ilkSayi(adim("tig-pazar-cantasi", 7).h, "(\\d+)"); esit("tig-pazar-cantasi", 8, "atlananla birlikte tur", top(say(canta, "(\\d+) sık")) + top(say(canta, "(\\d+) ilmek atla")), bant); esit("tig-pazar-cantasi", 9, "sap turu", top(say(canta, "(\\d+) (?:sık|zincir)")), ilkSayi(adim("tig-pazar-cantasi", 9).h, "(\\d+)"));
  const kemer = ilkSayi(adim("tig-pazar-cantasi", 4).h, "(\\d+)"); esit("tig-pazar-cantasi", 4, "kemer sayısı", kemer, ilkSayi(adim("tig-pazar-cantasi", 3).h, "(\\d+)") / (ilkSayi(adim("tig-pazar-cantasi", 4).t, "(\\d+) ilmek atla") + 1)); esit("tig-pazar-cantasi", 6, "ağız", kemer * ilkSayi(adim("tig-pazar-cantasi", 6).t, "(\\d+) sık"), ilkSayi(adim("tig-pazar-cantasi", 6).h, "(\\d+)"));
  // Telefon çantası: 15 zincirin bir yüzünde 14 + 3, dönüşte 13 + 2
  const oval = ilkSayi(adim("tig-telefon-cantasi", 2).h, "(\\d+)"); esit("tig-telefon-cantasi", 2, "oval tur", oval - 2 + 3 + (oval - 3) + 2, ilkSayi(adim("tig-telefon-cantasi", 2).h, "(\\d+) ilmek"));
  // Bandana: her sırada iki uçta birer ilmek artar
  const uc3 = ilkSayi(adim("tig-bandana", 1).h, "(\\d+)"); esit("tig-bandana", 2, "2. sıra", uc3 + 2, ilkSayi(adim("tig-bandana", 2).h, "(\\d+)")); const b = /(\d+)\. sırada (\d+)/.exec(adim("tig-bandana", 3).h); esit("tig-bandana", 3, b[1] + ". sıra", uc3 + 2 * (b[1] - 1), Number(b[2]));
  // Siper: 80'den başlayıp üç turda onar artar
  const siper = adim("tig-kova-sapka", 8).t; let n = ilkSayi(siper, "(\\d+) ilmekte"); for (const m of siper.matchAll(/(\d+) ve 1 arttırma \((\d+)\)/g)) { esit("tig-kova-sapka", 8, "arttırma aralığı", n / 10 - 1, Number(m[1])); n += 10; esit("tig-kova-sapka", 8, "siper turu", n, Number(m[2])); }
  // Bulaşık bezi: her sırada 1 artar, sonra 1 azalır
  esit("sis-bulasik-bezi", 2, "arttırma", ilkSayi(adim("sis-bulasik-bezi", 1).h, "(\\d+)") + 1, ilkSayi(adim("sis-bulasik-bezi", 2).h, "(\\d+)")); esit("sis-bulasik-bezi", 5, "eksiltme", ilkSayi(adim("sis-bulasik-bezi", 4).h, "(\\d+)") - 1, ilkSayi(adim("sis-bulasik-bezi", 5).h, "(\\d+)"));
  // Bere: 2 düz 2 ters + 2 düz; 4'te 1, sonra 3'te 1, sonra 2'de 1 azalır
  const x = ilkSayi(adim("sis-bere", 1).h, "(\\d+)"); esit("sis-bere", 2, "2'ye 2 lastik 2 düzle biter", x % 4, 2); const y = x - (x - 2) / 4, z = y - (y - 2) / 3 - 1, w = Math.floor(z / 2) + (z % 2);
  esit("sis-bere", 5, "1. eksiltme", y, ilkSayi(adim("sis-bere", 5).h, "(\\d+)")); esit("sis-bere", 7, "2. eksiltme", z, ilkSayi(adim("sis-bere", 7).h, "(\\d+)")); esit("sis-bere", 8, "3. eksiltme", w, ilkSayi(adim("sis-bere", 8).h, "(\\d+)"));
  // Lastik örgüde ilmek çift
  for (const id of ["sis-lastik-orgu", "sis-kulaklik-bandi"]) esit(id, 1, "1'e 1 lastik çift sayı ister", ilkSayi(adim(id, 1).h, "(\\d+)") % 2, 0);
}
// Hocanın baktığı "kontrol" sayısı adımın kendisinde ya da komşu adımda geçmeli
const ekKontrol = { "tig-yuvarlak-lif 4": [3 * ilkSayi(adim("tig-yuvarlak-lif", 3).h, "(\\d+)")] }; // her ilmeğe 3 çubuk
for (const p of orgu) p.adimlar.forEach((a, i) => {
  const yakin = [i - 1, i, i + 1].map((n) => p.adimlar[n]).filter(Boolean).map((x) => x.anlatim + " " + (x.hedef || "")).join(" ");
  const var_ = new Set([...say(yakin, "(\\d+)"), ...(ekKontrol[p.id + " " + (i + 1)] || [])]);
  const k = a.kontrol.replace(/%\d+|\d+'(?:er|ar|erli|arlı)|(?:yaklaşık|en az) \d+ cm/g, "");
  for (const n of say(k, "(\\d+)")) if (n > 1) { kural++; bak(var_.has(n), p.id + " " + (i + 1), `kontrolde ${n} yazıyor, adımda yok`); }
});
console.log(`ilmek: ${orgu.length} ders, ${kural} hesap`);

// ---------- 2. Malzeme listesi ----------
const ALET = [["işaretleyici", /işaretleyici/, /işaretleyici/], ["yün iğnesi", /yün iğne/, /yün iğne/], ["elyaf", /elyaf/, /elyaf/], ["mezura", /(?:çevresini|uzunluğu|telefonu|boyunu|bileğini|enini) ölç|mezura|(?:taban|kare|çanta|duvar)[^.]* yaklaşık \d+ cm (?:ol|yüksel)/, /mezura|cetvel/], ["makas", /\bkesip?\b/, /makas|bıça|keski|kalıbı/], ["tığ", /(?:^|[^\p{L}])tığ(?:la|ı|ın)?(?!\p{L})/u, /tığ/], ["şiş", /(?:^|[^\p{L}])(?:sağ|sol) şiş/u, /şiş/],
  ["kurdele", /kurdele/, /kurdele/], ["yapıştırıcı", /yapıştırıcı/, /yapıştırıcı/], ["kürdan", /kürdan/, /kürdan/], ["sünger", /sünger/, /sünger/], ["fırça", /fırça/, /fırça/], ["pense", /pense/, /pense|2 pense/], ["cila", /(?:^|[^\p{L}])cila/u, /cila/], ["cetvel", /cetvel/, /cetvel|mezura/], ["bant", /bantla/, /ban[td]/], ["zımpara", /zımpara/, /zımpara/], ["toplu iğne", /toplu iğne/, /toplu iğne/], ["ütü", /(?:^|[^\p{L}])ütü(?:yü|le)|buharla/u, /ütü/], ["havlu", /havlu/, /havlu/],
  ...["kırmızı", "yeşil", "siyah", "turuncu", "krem"].map((r) => [r + " renk", new RegExp("(?:^|[^\\p{L}])" + r + " (?:iple|ip|mulina|iplik|boya)", "u"), new RegExp(r + "|renk")])];
const kucuk = (t) => t.replaceAll("I", "ı").replaceAll("İ", "i").toLowerCase();
const malzeme = (liste) => { for (const p of liste) { const m = kucuk(p.malzemeler.join(" ; ")), t = kucuk(p.adimlar.map((a) => a.anlatim).join(" ")); for (const [ad, gecen, listede] of ALET) if (gecen.test(t)) bak(listede.test(m), p.id, `adımlarda ${ad} geçiyor, malzeme listesinde yok`); } };

// ---------- 3. Türkçe ve İngilizce ----------
const SOZ = { once: 1, twice: 2, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, eight: 8, eights: 8, half: 2 }, SOZTR = { bir: 1, iki: 2, üç: 3, dört: 4, beş: 5, altı: 6, sekiz: 8, yarı: 2 };
const sayilar = (t) => (t.replace(/(\d)[x×](?=\d)/g, "$1 x ").match(/(?<![\p{L}\d.,])\d+(?:[.,]\d+)?/gu) || []).map((x) => Number(x.replace(",", ".")));
const cok = (x) => x !== 1; // 1 iki dilde de yazılmadan geçer ("bir sık iğne", "an increase")
const eksik = (a, b) => { const k = [...b]; return a.filter((x) => { const i = k.indexOf(x); if (i < 0) return true; k.splice(i, 1); return false; }); };
const sozler = (t, l) => (kucuk(t).match(/\p{L}+/gu) || []).map((w) => l[w]).filter(Boolean);
function cift(ad, tr, en) {
  const E = new Map(en.map((p) => [p.id, p]));
  bak(tr.map((p) => p.id).join() === en.map((p) => p.id).join(), ad, "İngilizcede dersler ya da sıraları başka");
  for (const p of tr) { const q = E.get(p.id); if (!q) continue;
    bak(p.adimlar.length === q.adimlar.length && p.malzemeler.length === q.malzemeler.length, p.id, `adım ${p.adimlar.length}/${q.adimlar.length}, malzeme ${p.malzemeler.length}/${q.malzemeler.length}`);
    bak(p.sure_dk === q.sure_dk, p.id, `süre ${p.sure_dk}/${q.sure_dk} dk`);
    const satir = [...p.malzemeler.map((x, i) => ["malzeme " + (i + 1), x, q.malzemeler[i] || ""]), ...p.adimlar.flatMap((a, i) => ["anlatim", "kontrol", "hedef"].map((k) => [i + 1 + " " + k, a[k] || "", (q.adimlar[i] || {})[k] || ""]))];
    for (const [yer, a, b] of satir) { bak(!a === !b, p.id + " " + yer, "bir dilde boş");
      // Türkçedeki her sayı İngilizcede de olmalı: rakamla ya da sözle ("2 ilmeği birlikte": k2tog)
      const hep = sayilar((a.match(/\d+'(?:er|ar|şer|şar)/g) || []).join(" ")); // "2'şer": İngilizcede iki kez yazılabilir
      const yok = eksik(sayilar(a).filter(cok), [...sayilar(b), ...sozler(b, SOZ), ...say(b, "\\b[kp](\\d)tog")]); const fazla = eksik(sayilar(b.replace(/\(?\b[A-Z](?:\/[A-Z])?-\d+\)?|\d+(?:[.,]\d+)?[½¼¾⅓]?(?:[-–]\d+)? ?(?:in\b|inch|°F|oz|ft|yd)|[½¼¾]|\((?:about )?[^)]*(?:in|°F|oz)\)/g, "")), [...sayilar(a), ...sozler(a, SOZTR)]).filter((x) => cok(x) && !hep.includes(x));
      bak(!yok.length, p.id + " " + yer, "İngilizcede olmayan sayı: " + yok.join(", ")); if (!yer.startsWith("malzeme")) bak(!fazla.length, p.id + " " + yer, "yalnız İngilizcede olan sayı: " + fazla.join(", ")); } }
}
// ABD metnindeki inç, yanındaki santimle aynı ölçü mü ("6½ in (17 cm)"): yuvarlama payı 0,8 cm ya da yüzde 6
const KESIR = { "¼": 0.25, "⅓": 1 / 3, "½": 0.5, "⅔": 2 / 3, "¾": 0.75, "⅛": 0.125 }, inc = (t) => (t ? Number(/\d+/.exec(t)?.[0] || 0) + (KESIR[t.slice(-1)] || 0) : null);
let olcu = 0;
for (const p of oku("global/icerik/projeler.en-US.json").projeler) for (const m of JSON.stringify(p).matchAll(/(\d*[¼⅓½⅔¾⅛]?)(?:[-–](\d+[¼⅓½⅔¾⅛]?))?[ -]in(?:ch(?:es)?)? \((\d+(?:\.\d+)?)(?:[-–](\d+))? cm\)/g))
  for (const [i, c] of [[inc(m[1]), m[3]], [inc(m[2]), m[4]]]) if (i && c) { olcu++; bak(Math.abs(i * 2.54 - c) <= Math.max(0.8, c * 0.06), p.id, "inç ve santim ayrı: " + m[0]); }
console.log(`inç ve santim: ${olcu} ölçü`);
malzeme(orgu);
for (const d of ["US", "GB"]) cift("örgü en-" + d, orgu, oku(`global/icerik/projeler.en-${d}.json`).projeler);
for (const a of oku("web/atolyeler.json").atolyeler) { if (!a.projeler) continue; kapali = a.durum !== "acik"; const tr = oku(a.projeler).projeler; malzeme(tr); cift(a.id, tr, oku(a.projeler_en).projeler);
  for (const p of tr) if (p.piksel) for (const [harf, renk] of Object.entries(p.piksel.palet)) { const n = p.piksel.satirlar.join("").split(harf).length - 1; bak(new RegExp("(?:^|\\D)" + n + " " + renk.ad.toLocaleLowerCase("tr")).test(p.malzemeler.join(" ").toLocaleLowerCase("tr")), p.id, `desende ${n} ${renk.ad} boncuk var, malzeme listesi başka söylüyor`); } }
console.log(`${gecti} geçti, ${kaldi} kaldı` + (uyari ? `, kapalı atölyelerde ${uyari} uyarı` : "")); process.exit(kaldi ? 1 : 0);
