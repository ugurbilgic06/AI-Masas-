// Hocanın aracı çağırmak yerine söz gibi söylediği komut (sunucu/worker.js KOMUTLAR ile başlayan bölüm): yazısı ekrana gitmez,
// istenen araç ve parametreleri anlaşılır, olağan söz hiç kesilmez. Modelsiz ve ağsız.
//   node atolyem/deneme/komut.mjs [gurultu.mjs günlüğü ...]   günlük verilirse içindeki gerçek hoca sözlerinde iz aranır
import { readFileSync } from "node:fs";

const oku = (yol) => readFileSync(new URL("../" + yol, import.meta.url), "utf8");
const w = oku("sunucu/worker.js");
const kod = w.slice(w.indexOf("const KOMUTLAR ="), w.indexOf("// ---------- mikrofon kapısı:"));
const { komutBasi, gorunenSoz, komutOku, komuttanSonraSoz, komutAyni } = new Function(kod + "return { komutBasi, gorunenSoz, komutOku, komuttanSonraSoz, komutAyni };")();
const TEKNIKLER = JSON.parse(oku("web/teknikler.json")).teknikler.map((t) => t.id);

let gecti = 0, kaldi = 0;
const not = (ad, ok, ek = "") => {
  ok ? gecti++ : kaldi++;
  if (!ok || ek !== "") console.log(`${ok ? "GEÇTİ" : "KALDI"}  ${ad}${ek !== "" ? `  (${ek})` : ""}`);
};
/** Sunucudaki gibi: söz parça parça gelir, görünen kısmın yalnız yenisi yollanır. Yollanan geri alınamaz. */
function akit(ham, boy) {
  let gelen = "", giden = "";
  const yolla = (son) => {
    const x = gorunenSoz(gelen, son);
    if (x.length > giden.length) giden += x.slice(giden.length);
  };
  for (let i = 0; i < ham.length; i += boy) {
    gelen += ham.slice(i, i + boy);
    yolla(false);
  }
  yolla(true);
  return giden;
}
const duz = (liste) => JSON.stringify(liste.map(({ ad, arg }) => [ad, Object.entries(arg).filter(([, v]) => v !== undefined).sort()]));
/** ham: hocanın sözü; ekran: kullanıcının gördüğü; araclar: istenenler; sonra: komuttan sonra söz de var. */
function bak(ham, ekran, araclar, sonra = false) {
  const bas = komutBasi(ham), komut = bas < 0 ? "" : ham.slice(bas), bulunan = komutOku(komut, TEKNIKLER);
  const akan = [1, 3, 7, 16, 40].map((boy) => akit(ham, boy).trim());
  const ok = bas >= 0 && akan.every((x) => x === ekran) && duz(bulunan) === duz(araclar) && komuttanSonraSoz(komut) === sonra;
  not(JSON.stringify(ham), ok, ok ? "" : `başı ${bas}, akış ${JSON.stringify([...new Set(akan)])}, araç ${duz(bulunan)}, sonrasında söz ${komuttanSonraSoz(komut)}`);
}
const c = (ad, arg = {}) => ({ ad, arg });
const goster = (teknik, kare) => c("goster", { teknik, kare });

// 22 Aralık 2026'da gerçek hocayla görülenler.
bak("Hedefe ulaştın, şimdi ilk sıraya geçebiliriz. adimi_tamamla{}", "Hedefe ulaştın, şimdi ilk sıraya geçebiliriz.", [c("adimi_tamamla")]);
bak("Şimdi adımı tamamlayıp bir sonrakine geçelim. *(adimi_tamamla)*", "Şimdi adımı tamamlayıp bir sonrakine geçelim.", [c("adimi_tamamla")]);
bak('Önce hareketi göstereyim. <tool_call> <tool:goster kare="1" teknik="zincir"/> </tool_call>', "Önce hareketi göstereyim.", [goster("zincir", 1)]);
bak("İpi parmağına dola. *goster*", "İpi parmağına dola.", [goster()]);
bak('Şimdi sıradaki adıma geçebiliriz.\n\nadimi_tamamla{not:"15 zincir tamamlandı."', "Şimdi sıradaki adıma geçebiliriz.", [c("adimi_tamamla", { not: "15 zincir tamamlandı." })]);
// Aynı modelin Müzik Hocam'da söylediği biçimler, Atölyem'in araçlarıyla.
bak("Bak, böyle yapılıyor.\n\ngoster(teknik=zincir, kare=2)", "Bak, böyle yapılıyor.", [goster("zincir", 2)]);
bak("Bak, böyle yapılıyor.\n\n (teknik=sik-igne)", "Bak, böyle yapılıyor.", [goster("sik-igne")]);
bak("Şöyle:\n```tool_code\nprint(default_api.goster(teknik='sik-igne', kare=1))\n```", "Şöyle:", [goster("sik-igne", 1)]);
bak("Şöyle: print(goster(teknik='cubuk'))", "Şöyle:", [goster("cubuk")]);
bak("{metin:12 zincir ✓}", "", [c("ekrana_yaz", { metin: "12 zincir ✓" })]);
bak('ekrana_yaz(metin="12 zincir (tamam)") Şimdi ilk sıraya geçiyoruz.', "", [c("ekrana_yaz", { metin: "12 zincir (tamam)" })], true);
bak("Tamam.\n\nyakin_cekim_iste{neden: \"ilmekleri sayacağım\"}", "Tamam.", [c("yakin_cekim_iste", { neden: "ilmekleri sayacağım" })]);
bak("Yaz bakalım. sayac_guncelle(sira=4, ilmek=7)", "Yaz bakalım.", [c("sayac_guncelle", { sira: 4, ilmek: 7 })]);
bak('Geçiyoruz. <function_calls><tool_call>goster{teknik:"zincir", kare: 1}</tool_call>', "Geçiyoruz.", [goster("zincir", 1)]);
bak('Bak. {goster(teknik="zincir")}\n\nİpi tığın arkasından öne doğru at.', "Bak.", [goster("zincir")], true);
bak('Bak. <invoke name="goster"><parameter name="teknik">zincir</parameter><parameter name="kare">2</parameter></invoke>', "Bak.", [goster("zincir", 2)]);
bak('<tool_call name="ekrana_yaz"><args><metin>12 zincir tamamlandı, elinize sağlık</metin></args></tool_call> Şimdi ilk sıraya geçiyoruz.', "", [c("ekrana_yaz", { metin: "12 zincir tamamlandı, elinize sağlık" })], true);
bak('Bak. <goster teknik="sik-igne" kare="3"/>', "Bak.", [goster("sik-igne", 3)]);
bak("Bak. goster(teknik='zincir', kare=1) sayac_guncelle(sira=1)", "Bak.", [goster("zincir", 1), c("sayac_guncelle", { sira: 1 })]);
bak("Peki.\n\n{function_call}", "Peki.", []);
bak('Tamam. {"name": "goster", "arguments": {"teknik": "zincir", "kare": 3}}', "Tamam.", [goster("zincir", 3)]);
// Olabilecek öbür biçimler: düz söz, Türkçe harfli ad, kapanmamış ayraç, İngilizce ders.
bak("Tamam. function call goster zincir 2", "Tamam.", [goster("zincir", 2)]);
bak("Bir bakayım. yakın_çekim_iste(neden='ilmekleri sayacağım')", "Bir bakayım.", [c("yakin_cekim_iste", { neden: "ilmekleri sayacağım" })]);
bak('Bir daha. goster(teknik="cubuk"', "Bir daha.", [goster("cubuk")]);
bak("Bak. göster()", "Bak.", [goster()]);
bak("Great, that's fifteen chains. adimi_tamamla{not: \"15 chains done\"}", "Great, that's fifteen chains.", [c("adimi_tamamla", { not: "15 chains done" })]);
bak("Watch the screen. *goster(teknik='sik-igne', kare=1)* Insert the hook under both loops.", "Watch the screen.", [goster("sik-igne", 1)], true);
bak("*goster* Şimdi ipi tığın üstünden dola.", "", [goster()], true);

// Yankı: az önce çalışan aracın adı yeniden söylenir, araç ikinci kez çalışmaz. Başka kare yankı değildir.
not("yankı: parametresiz ad", komutAyni(goster(), goster("zincir", 1)) && komutAyni(c("adimi_tamamla", { not: "a" }), c("adimi_tamamla", { not: "b" })));
not("yankı: aynı kare, birinci kare yazılmasa da", komutAyni(goster("zincir", 1), c("goster", { teknik: "zincir" })) && komutAyni(goster("zincir", 2), goster("zincir", "2")));
not("yankı değil: başka kare, teknik, yazı", !komutAyni(goster("zincir", 2), goster("zincir", 1)) && !komutAyni(goster("cubuk"), goster("zincir")) && !komutAyni(c("ekrana_yaz", { metin: "a" }), c("ekrana_yaz", { metin: "b" })));

// Olağan söz: iz yok, akarken de sonunda da harfi harfine aynı, en çok son kelime bekler.
const temiz = (t) => komutBasi(t) < 0 && gorunenSoz(t) === t && [1, 16].every((boy) => akit(t, boy) === t);
for (const t of [
  "Bana göster, sonra devam edelim. Göster bakalım (biraz yaklaştır).",
  "Ekranda \"Zincir\" yazıyor; 2. kareye geç: ipi tığın ağzıyla yakala.",
  "Adımı tamamladın! Ekrana yazdım: 12 zincir. Sayaç 3. sırada, 18 ilmek.",
  "Tığı (4 mm) al, ipi sol eline dola...",
  "Tool'u değil, tığı tut. Fonksiyonu yok bunun, print de değil.",
  "Pick up your tool, the pattern calls for a 5 mm hook (US H-8).",
  "Show me your work, then we'll do step 3 together: 1 sc, 2 inc.",
  "Not al: ilmek sayısı 15, sıra 4. Neden mi? Kare düzgün çıksın diye.",
]) not(JSON.stringify(t), temiz(t));
// 25 Aralık 2026'da gerçek hocayla görülen: modelin iç metni yazıya karıştı. Kullanıcı onu görmez.
const ICLI = "Hedef: 2. uçta 6<ctrl94>thought\n and called `ekrana_yaz`.";
not("iç metin altyazıya gitmez", [1, 3, 16].every((boy) => akit(ICLI, boy).trim() === "Hedef: 2. uçta 6") && akit("Güzel. <thought>bakalım</thought>", 1).trim() === "Güzel.");
not("ses işareti ekrana yazılmaz", akit("{pause} Merhaba, <noise> başlayalım.", 1).replace(/\s+/g, " ").trim() === "Merhaba, başlayalım.");
{
  const metinler = new Set();
  const gez = (x) => {
    if (typeof x === "string") x.includes(" ") && metinler.add(x);
    else if (x && typeof x === "object") for (const [k, v] of Object.entries(x)) if (k !== "not" && k !== "sayim") gez(v); // ikisi söz değil: geliştiriciye not, hocaya araç talimatı
  };
  for (const yol of ["web/projeler.json", "web/teknikler.json", "web/atolyeler.json", "web/akis.json", "global/icerik/projeler.en-US.json", "global/icerik/projeler.en-GB.json"]) gez(JSON.parse(oku(yol)));
  const yanlis = [...metinler].filter((t) => !temiz(t));
  not("proje, teknik ve atölye metinlerinin hiçbiri komut sanılmaz", metinler.size > 1000 && !yanlis.length, `${metinler.size} Türkçe ve İngilizce metin${yanlis.length ? ", yanlış: " + JSON.stringify(yanlis.slice(0, 5)) : ""}`);
}
if (process.argv.length > 2) {
  const sozler = process.argv.slice(2).flatMap((f) => readFileSync(f, "utf8").split("\n")).filter((s) => !/^(OLCUM|SES) /.test(s)).map((s) => (s.match(/^\s+"(.*)"\s*$/) || [])[1]).filter(Boolean);
  const izli = sozler.filter((t) => komutBasi(t) >= 0), bozuk = sozler.filter((t) => komutBasi(t) < 0 && !temiz(t));
  not("gerçek derslerdeki hoca sözleri", !bozuk.length, `${sozler.length} söz, ${izli.length} komut`);
  for (const t of izli) console.log(`       ${JSON.stringify(t)} → ${JSON.stringify(gorunenSoz(t).trim())} ${duz(komutOku(t.slice(komutBasi(t)), TEKNIKLER))}`);
}
console.log(`\n${gecti} geçti, ${kaldi} kaldı`);
process.exitCode = kaldi ? 1 : 0;
