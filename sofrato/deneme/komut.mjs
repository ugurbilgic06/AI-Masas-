// Şef ekran notunu aracıyla yollamak yerine sesli okursa ne olur (sunucu/worker.js komutAyikla)?
// 1. Modelsiz ve ağsız: gerçek şefin 22 Ara 2026'da söylediği cümleler ayıklanır; olağan sözde ve tarif metinlerinde iz aranmaz.
// 2. Yerel düzende: sahte şef komutu okur; ses ve yazı izde kesilir, not ekrana gelir, bağlantı temiz özetle yenilenir.
// Önce (yalnız 2 için): sofrato/deneme/baslat.sh. Çalıştırma: node sofrato/deneme/komut.mjs [yerel] (~40 sn; "yerel" yoksa yalnız 1)
import { readFileSync, readdirSync } from "node:fs";

const yol = (ad) => new URL(ad, import.meta.url);
const kod = readFileSync(yol("../sunucu/worker.js"), "utf8");
const { KOMUT_IZI, komutAyikla } = new Function(
  kod.slice(kod.indexOf("const KOMUT_IZI"), kod.indexOf("// ---------- Mikrofon kapısı")) + "return { KOMUT_IZI, komutAyikla };"
)();
const sonuc = [];
const not = (ad, ok, ek = "") => {
  sonuc.push(!!ok);
  console.log(ok ? "GEÇTİ" : "KALDI", "·", ad, ek !== "" ? `· ${ek}` : "");
};

// ---------- 1. ayıklama ----------
/** [şefin sözü, komutsuz söz, ekran notu, komuttan sonraki söz, öbür araç] */
const SOZLER = [
  // Gerçek şefin söyledikleri
  ["Şimdi yumurtaların beyazları pişene dek iki üç dakika daha kısık ateşte tutalım. ekrana_yaz: Yumurtalar pişene dek · 2-3 dk", "Şimdi yumurtaların beyazları pişene dek iki üç dakika daha kısık ateşte tutalım.", "Yumurtalar pişene dek · 2-3 dk"],
  ["Tuzunu ekleyip suyunu çekene kadar pişirelim. Ekrana_yaz metin: \"6-8 dk · Orta ateş\"", "Tuzunu ekleyip suyunu çekene kadar pişirelim.", "6-8 dk · Orta ateş"],
  ["Karıştırarak pişirelim. Kısık ateş · 6-8 dk ekran_yaz metni olmalı. Gözüm üzerinde, hadi başlayalım.", "Karıştırarak pişirelim. Gözüm üzerinde, hadi başlayalım.", "Kısık ateş · 6-8 dk", "Gözüm üzerinde, hadi başlayalım."],
  ["Kıvama gelene kadar 2-3 dakika daha pişirelim. Kısık ateş · 2-3 dk", "Kıvama gelene kadar 2-3 dakika daha pişirelim.", "Kısık ateş · 2-3 dk"],
  ["Pişirmeye devam ediyoruz. *Domatesler · 6-8 dk*", "Pişirmeye devam ediyoruz.", "Domatesler · 6-8 dk"],
  ["Suyunu çekene dek pişirelim. \u200d🍳 Domatesler suyunu çekene dek · 6-8 dk", "Suyunu çekene dek pişirelim.", "Domatesler suyunu çekene dek · 6-8 dk"],
  // Müzik Hocam'da görülen biçimler
  ["Hadi. ekrana_yaz(metin=\"Kısık ateş · 20 dk\")", "Hadi.", "Kısık ateş · 20 dk"],
  ["{\"name\": \"ekrana_yaz\", \"arguments\": {\"metin\": \"Fırın · 180 °C\"}} Şimdi tepsiyi koy.", "Şimdi tepsiyi koy.", "Fırın · 180 °C", "Şimdi tepsiyi koy."],
  ["ekrana_yaz{metin: 2,5 su bardağı su}", "", "2,5 su bardağı su"],
  ["Süre başladı. zamanlayici_kur dakika: 10, etiket: Pilav", "Süre başladı.", "", "", "zamanlayici_kur"],
  ["Çok güzel oldu! adimi_tamamla() Sıradaki adıma geçelim.", "Çok güzel oldu! Sıradaki adıma geçelim.", "", "Sıradaki adıma geçelim.", "adimi_tamamla"],
  // Başka diller
  ["Lower the heat now. ekrana_yaz metin: Low heat · 20 min", "Lower the heat now.", "Low heat · 20 min"],
  ["火を弱めましょう。ekrana_yaz: 弱火 · 20分", "火を弱めましょう。", "弱火 · 20分"],
  ["आँच धीमी करो। ekrana_yaz: धीमी आँच · 20 मिनट की", "आँच धीमी करो।", "धीमी आँच · 20 मिनट की"],
  ["Dondurucuya koy. Dondurucu · -18 °C", "Dondurucuya koy.", "Dondurucu · -18 °C"],
  // Not çıkmayanlar: ne istendiği belirsiz ya da not olamayacak kadar uzun
  ["Bakalım. ekrana_yaz", "Bakalım.", ""],
  ["şimdi domatesleri tavaya ekleyip tuzunu atalım ve ara ara karıştırarak suyunu çekene kadar pişirelim sonra altını kısalım kısık ateş · 6 dk", "", ""],
];
for (const [t, soz, ekran, sonra = "", arac = ""] of SOZLER) {
  const k = komutAyikla(t);
  const ok = k && k.soz === soz && k.not === ekran && k.sonra === sonra && k.arac === arac;
  not(`ayıklandı: ${t.slice(0, 60)}`, ok, ok ? "" : JSON.stringify(k));
}

// Olağan söz: orta nokta Korece, Yunanca ve Katalancada kelimenin parçasıdır.
for (const t of [
  "Harika görünüyor, şimdi 2-3 dakika daha karıştır. Hazır olunca söyle!", "Ekrana bak: fotoğraftaki gibi tut.", "Fırını 180 °C'ye ayarla, 20 dakika pişsin.",
  "고기·생선·채소를 준비하세요.", "Βάλε το αλάτι· μετά ανακάτεψε.", "Afegeix la col·liflor i remena.", "Un œuf, deux œufs… et voilà !",
]) not(`iz yok: ${t}`, komutAyikla(t) === null);

// Şefin okuduğu bütün tarif metinleri, bütün dillerde
let metin = 0;
const izli = [];
const gez = (x) => {
  if (typeof x === "string") {
    metin++;
    if (KOMUT_IZI.test(x)) izli.push(x);
  } else if (x && typeof x === "object") Object.values(x).forEach(gez);
};
const klasor = (ad) => {
  for (const d of readdirSync(yol(ad), { withFileTypes: true }))
    if (d.isDirectory()) klasor(`${ad}${d.name}/`);
    else if (d.name.endsWith(".json")) gez(JSON.parse(readFileSync(yol(ad + d.name), "utf8")));
};
gez(JSON.parse(readFileSync(yol("../web/tarifler.json"), "utf8")));
klasor("../web/diller/");
not("tarif ve arayüz metinlerinde iz yok", metin > 100000 && !izli.length, `${metin} metin ${izli.slice(0, 3).join(" | ")}`);

console.log(`\n${sonuc.filter(Boolean).length} geçti, ${sonuc.filter((x) => !x).length} kaldı`);
process.exitCode = sonuc.every(Boolean) ? 0 : 1;
