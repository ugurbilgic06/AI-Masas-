// Şef bir aracı çağırmak yerine adını ve yazısını sesli okursa ne olur (sunucu/worker.js komutAyikla, sozSuzgeci)?
// Modelsiz ve ağsız: gerçek şefin 22 Ara 2026'daki sözleri, ses düzeyleri ve yazısının geldiği anlar; bütün tarif metinleri.
//   node sofrato/deneme/komut.mjs
// "yerel" ile ayrıca sunucudan geçer: sahte şef komutu okur (~30 sn; önce sofrato/deneme/baslat.sh).
//   node sofrato/deneme/komut.mjs yerel
import { readFileSync, readdirSync } from "node:fs";

const yol = (ad) => new URL(ad, import.meta.url);
const kod = readFileSync(yol("../sunucu/worker.js"), "utf8");
const { KOMUT_IZI, komutAyikla, sozSuzgeci } = new Function(
  kod.slice(kod.indexOf("const KOMUT_IZI"), kod.indexOf("// ---------- Uzun pişirme denemesi")) + "return { KOMUT_IZI, komutAyikla, sozSuzgeci };"
)();
const sonuc = [];
const not = (ad, ok, ek = "") => {
  sonuc.push(!!ok);
  console.log(ok ? "GEÇTİ" : "KALDI", "·", ad, ek !== "" ? `· ${ek}` : "");
};

// ---------- 1. komutu sözden ayırma ----------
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

// ---------- 2. telefona giden ses ve yazı ----------
/** Bir yanıt. duzey: 50 ms'lik ses düzeyleri (# + söz, - . durak); yazilar: [sesin kaçıncı saniyesinde geldiği, metin]. */
function yanit(duzey, yazilar, { parca = 240, acik = 1 } = {}) {
  const suzgec = sozSuzgeci(acik), pcm = Buffer.alloc(duzey.length * 2400), kalan = [...yazilar];
  [...duzey].forEach((d, i) => {
    const genlik = { "#": 6000, "+": 1100, "-": 300, ".": 0 }[d];
    for (let j = 0; j < 1200; j++) pcm.writeInt16LE(Math.round(genlik * Math.sin(j / 5)), i * 2400 + j * 2);
  });
  let ses = 0, yazi = "";
  suzgec.yeni();
  for (let i = 0; i < pcm.length; i += parca * 48) {
    while (kalan[0]?.[0] * 48000 <= i) yazi += suzgec.yazi(kalan.shift()[1]);
    ses += (suzgec.ses(pcm.subarray(i, i + parca * 48).toString("base64")).length * 0.75) / 48000;
  }
  for (const [, m] of kalan) yazi += suzgec.yazi(m);
  return { ses: +ses.toFixed(2), yazi, ...suzgec.bitti() };
}
const ADIM = [
  ".#################.+.......#############-.############################..........####",
  [[0, "Ellerine sağlık, "], [0.82, "domatesler"], [1.82, " tam kıvamında"], [2.82, " olmuş.\n\nadimi_tamamla(not=\"Domatesler"], [3.82, " suyunu çekti\")"]],
];
for (const parca of [40, 120, 240, 440]) {
  const r = yanit(...ADIM, { parca });
  not(`cümle tam duyuluyor, komut duyulmuyor (${parca} ms'lik parçalar)`, r.ses >= 3.5 && r.ses < 4 && r.yazi === "Ellerine sağlık, domatesler tam kıvamında olmuş." && r.komut.arac === "adimi_tamamla", `${r.ses} sn "${r.yazi}"`);
}
{
  const r = yanit(".###+#############....#####.###########.....#-############+-.......", [[0, "Ekrana_yaz: Kısık ateş "], [0.82, "· 2-3"], [2.02, " dk."]]);
  not("komutla başlayan yanıt hiç duyulmuyor", r.ses === 0 && r.yazi === "" && r.soz === "" && r.komut.not === "Kısık ateş · 2-3 dk", JSON.stringify(r));
}
{
  // Virgüldeki kısa durak cümle sonu sayılmaz.
  const r = yanit("####################...##############........##########", [[0, "Kapağı kapat, iki dakika"], [0.8, " bekle. Ekrana_yaz: 2 dk"]]);
  not("kısa durakta kesilmiyor", r.ses >= 1.85 && r.ses < 2.3, `${r.ses} sn`);
}
{
  const [d, y] = ADIM, r = yanit(d, y, { acik: 0 });
  not("ayar kapalıyken her şey geçiyor", r.ses === d.length * 0.05 && r.yazi.includes("adimi_tamamla") && !r.komut, `${r.ses} sn`);
  const o = yanit(d, y.slice(0, 3).concat([[2.82, " olmuş. Şimdi yumurtaları kır."]]));
  not("olağan söz bütün geçiyor", o.ses === d.length * 0.05 && !o.komut && o.soz === o.yazi, `${o.ses} sn`);
}

// ---------- 3. sunucudan geçerek ----------
if (process.argv[2] === "yerel") {
  const S = "127.0.0.1:8787", MODEL = "http://127.0.0.1:8790", KOD = "yerel-test-kodu-1234";
  const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
  const kadar = async (olduMu, sn) => {
    for (let i = 0; i < sn * 10 && !(await olduMu()); i++) await bekle(100);
    return olduMu();
  };
  const ayar = (alanlar) => fetch(`http://${S}/yonetim/ayar?kod=${KOD}`, { method: "POST", body: new URLSearchParams(alanlar), redirect: "manual" });
  const oku = (t) => fetch(`${MODEL}/ayar?oku=${encodeURIComponent(t)}`);
  const gunluk = async () => (await (await fetch(`${MODEL}/gunluk`)).text()).split("\n");
  const bas = (await gunluk()).length;
  const yeni = async (aranan) => (await gunluk()).slice(bas).filter((l) => l.includes(aranan));
  const SOZ = 'Soğanı pembeleşene dek kavuralım.| Ekrana_yaz metin: "Orta ateş · 3-4 dk" Hazır olunca söyle.';
  const SES = (SOZ.length - 1) * 0.07 + 0.4;
  /** Şefin ilk sözü SOZ olan ders. */
  async function ders() {
    await oku(SOZ);
    const d = { ses: 0, yazi: "", arac: [], iz: [], yanit: 0 };
    const q = new URLSearchParams({ cihaz: "komut-deneme-" + Math.random().toString(36).slice(2, 12), tarif: "mercimek-corbasi", adim: "1", devam: "0", platform: "deneme" });
    d.ws = new WebSocket(`ws://${S}/api/canli?${q}`);
    d.ws.onmessage = (e) => {
      const x = JSON.parse(e.data);
      if (x.type === "response.output_audio.delta") d.ses += (x.delta.length * 0.75) / 48000;
      else if (x.type === "sofrato.altyazi") d.yazi += x.d;
      else if (x.type === "sofrato.arac") d.arac.push(x);
      else if (x.type === "sofrato.iz") d.iz.push(x.satir);
      else if (x.type === "response.done") d.yanit++;
    };
    await kadar(() => d.yanit, 15);
    return d;
  }
  await ayar({ komut_kes: "1" });
  const d = await ders();
  not("yazıda komut yok, gerisi var", d.yazi === "Soğanı pembeleşene dek kavuralım. Hazır olunca söyle.", d.yazi);
  not("ses cümlenin sonundaki durakta kesildi", d.ses > 33 * 0.07 && d.ses < 33 * 0.07 + 0.4, `${d.ses.toFixed(2)} sn (tamamı ${SES.toFixed(1)})`);
  not("not ekrana yazıldı", d.arac.length === 1 && d.arac[0].ad === "yaz" && d.arac[0].metin === "Orta ateş · 3-4 dk", JSON.stringify(d.arac));
  not("telefonun sakladığı izde komut yok", d.iz.length === 2 && !d.iz.some((x) => x.includes("_")), d.iz.join(" | "));
  const yenilendi = await kadar(async () => (await yeni("yenileme-notu")).length, 20);
  const notu = (await yeni("yenileme-notu"))[0] || "";
  not("bağlantı sessiz anda temiz izle yenilendi", yenilendi && notu.includes("kavuralım") && !notu.includes("_yaz"), notu.slice(13, 240));
  await bekle(500);
  await oku("Süre tamam.| zamanlayici_kur dakika: 10, etiket: Pilav");
  d.ws.send(JSON.stringify({ type: "kontrol" }));
  not("okunan zamanlayıcı için şeften aracı çağırması istendi", await kadar(async () => (await yeni("Az önce bir aracı")).length === 1, 12));
  not("şef ardından konuştu", await kadar(() => d.yanit >= 3, 8), `${d.yanit} yanıt`);
  d.ws.close();
  try {
    await ayar({ komut_kes: "0" });
    const k = await ders();
    k.ws.close();
    not("ayar kapalıyken komut duyuluyor (deneme kusuru görüyor)", k.yazi.includes("Ekrana_yaz") && k.ses > SES - 0.2 && !k.arac.length, `${k.ses.toFixed(1)} sn "${k.yazi}"`);
  } finally {
    await ayar({ komut_kes: "1" });
  }
}

console.log(`\n${sonuc.filter(Boolean).length} geçti, ${sonuc.filter((x) => !x).length} kaldı`);
process.exitCode = sonuc.every(Boolean) ? 0 : 1;
