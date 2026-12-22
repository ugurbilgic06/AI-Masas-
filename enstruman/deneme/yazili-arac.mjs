// Hocanın yazıyla yazdığı araç çağrıları (sunucu/worker.js konusmaTemizle, yaziliAraclar): öğrencinin ekranına gitmez, istenen gösterim
// yine yapılır. Metinler gerçek derslerden. Çalıştırma: node enstruman/deneme/yazili-arac.mjs (modelsiz, ağsız)
import { readFileSync } from "node:fs";

const w = readFileSync(new URL("../sunucu/worker.js", import.meta.url), "utf8");
const kod = w.slice(w.indexOf("const ARAC_ADI ="), w.indexOf("// ---------- içerik: enstrümanlar"));
const { konusmaTemizle, yaziliAraclar } = new Function(kod + "return { konusmaTemizle, yaziliAraclar };")();
let gecti = 0, kaldi = 0;
/** ham: hocanın sözü; ekran: öğrencinin gördüğü; araclar: çalıştırılanlar. Söz harf harf aksa da aynı metin görünmeli. */
function bak(ham, ekran, araclar) {
  let giden = "";
  for (let i = 1; i <= ham.length + 1; i++) {
    const temiz = konusmaTemizle(ham.slice(0, i), i > ham.length);
    if (temiz.startsWith(giden)) giden = temiz;
  }
  const duz = (x) => x.replace(/\s+/g, " ").trim(), a = JSON.stringify(yaziliAraclar(ham));
  const tamam = duz(konusmaTemizle(ham, true)) === ekran && duz(giden) === ekran && a === JSON.stringify(araclar);
  tamam ? gecti++ : kaldi++;
  console.log(`${tamam ? "GEÇTİ" : "KALDI"}  ${JSON.stringify(ham)}${tamam ? "" : `  ekran ${JSON.stringify(duz(konusmaTemizle(ham, true)))}, akış ${JSON.stringify(duz(giden))}, araç ${a}`}`);
}
const vurus = (v, ek) => ({ ad: "vurus_goster", arg: { vurus: v, ...ek } });
bak("Bak, böyle yapılıyor.\n\nvurus_goster(vurus=D)", "Bak, böyle yapılıyor.", [vurus("D")]);
bak("Bak, böyle yapılıyor.\n\n (vurus=D)", "Bak, böyle yapılıyor.", [vurus("D")]);
bak("*(vurus=\"D\", tekrar=2)* Dinle.", "Dinle.", [vurus("D", { tekrar: 2 })]);
bak("Şöyle:\n\nadi_araci(vurus='T')", "Şöyle:", [vurus("T")]);
bak("Şöyle:\n```tool_code\nprint(default_api.vurus_goster(vurus='D'))\n```", "Şöyle:", [vurus("D")]);
bak("{vurus:D} Bir de tek. {\"vurus\":\"T\",\"tekrar\":3}", "Bir de tek.", [vurus("D"), vurus("T", { tekrar: 3 })]);
bak("{vurus:D} Bir de tek vuruşuna bak. *(vurus=\"T\")*", "Bir de tek vuruşuna bak.", [vurus("D"), vurus("T")]);
bak("{metin:Düm vuruşu} {vurus:D}", "", [vurus("D")]);
bak("Ekrandan takip et.\n\nornek_cal(desen=\"DTDT\", baslik=\"Dum-Tek\")", "Ekrandan takip et.", [{ ad: "ornek_cal", arg: { desen: "DTDT", baslik: "Dum-Tek" } }]);
bak("Watch the screen.\n\nornek_cal(notalar='E2 A2 D3 G3 B3 E4', tempo=60)", "Watch the screen.", [{ ad: "ornek_cal", arg: { notalar: "E2 A2 D3 G3 B3 E4", tempo: 60 } }]);
bak("Şimdi tek başına.\n\ndinle(baslik=\"Dum-Tek\",desen=\"DTDT\")", "Şimdi tek başına.", [{ ad: "dinle", arg: { baslik: "Dum-Tek", desen: "DTDT" } }]);
bak("Şimdi tek başına. dinle()", "Şimdi tek başına.", [{ ad: "dinle", arg: {} }]);
bak("ekrana_yaz(metin=\"Düm (sağ el)\") Bak.", "Bak.", [{ ad: "ekrana_yaz", arg: { metin: "Düm (sağ el)" } }]);
bak("{metin:Düm (sağ el) vuruşu}", "", [{ ad: "ekrana_yaz", arg: { metin: "Düm (sağ el) vuruşu" } }]);
// 22 Aralık akşamı canlı derslerde görülen biçimler.
bak("Bak, şöyle diyelim:\n\nvurus_goster{vurus: \"D\"}", "Bak, şöyle diyelim:", [vurus("D")]);
bak("Şimdi tiz Tek sesine bakalım.\n\n{vurus_goster(vurus=\"T\")}\n\nAvucunun kenarıyla vur.", "Şimdi tiz Tek sesine bakalım. Avucunun kenarıyla vur.", [vurus("T")]);
bak("Tabii.\n\nvurus_goster(vurus='T', tekrar=3)", "Tabii.", [vurus("T", { tekrar: 3 })]);
bak("Çıkartıyoruz. <function_calls><tool_call>vurus_goster{vurus:\"D\"}</tool_call>", "Çıkartıyoruz.", [vurus("D")]);
bak("Şimdi tek başına.\n\ndinle{baslik: \"Düm Çalışması\",desen: \"dum\", tekrar: 1, tempo: 80}", "Şimdi tek başına.", [{ ad: "dinle", arg: { baslik: "Düm Çalışması", desen: "dum", tekrar: 1, tempo: 80 } }]);
bak("Sıra sende, görelim.\n\ndinle(baslik='Maksum', desen='DT-TD-T-', bolum=2, tempo=90)", "Sıra sende, görelim.", [{ ad: "dinle", arg: { baslik: "Maksum", desen: "DT-TD-T-", bolum: 2, tempo: 90 } }]);
bak("Şimdi birlikte.\n\n{birlikte_cal(baslik=\"Dum-Tek Ritmi\", desen=\"DTDT\", bolum=2)}", "Şimdi birlikte.", [{ ad: "birlikte_cal", arg: { baslik: "Dum-Tek Ritmi", desen: "DTDT", bolum: 2 } }]);
bak("Dinleyelim.\n\nornek_cal(baslik='Düm Tek', desen='DTDT', tempo=100, tekrar=2) vurus_goster(vurus=T, tekrar=3)", "Dinleyelim.", [{ ad: "ornek_cal", arg: { baslik: "Düm Tek", desen: "DTDT", tempo: 100, tekrar: 2 } }, vurus("T", { tekrar: 3 })]);
bak("Pes sestir.\n\n{function_call}", "Pes sestir.", []);
// Olabilecek öbür biçimler: JSON, Türkçe harfli ad, kesme işareti, dizi, adım araçları.
bak("Tamam. {\"name\": \"dinle\", \"arguments\": {\"tempo\": 80, \"tekrar\": 2}}", "Tamam.", [{ ad: "dinle", arg: { tempo: 80, tekrar: 2 } }]);
bak("Bak: vuruş_göster(vuruş='Düm')", "Bak:", [vurus("D")]);
bak("Dinle. ornek_cal(baslik='Maksum'u duy', notalar=[\"C4\", \"D4\"], sureler=[1, 2])", "Dinle.", [{ ad: "ornek_cal", arg: { baslik: "Maksum'u duy", notalar: "C4 D4", sureler: "1 2" } }]);
bak("Şimdi birlikte çalalım. {desen: \"DT\", tempo: 60}", "Şimdi birlikte çalalım.", [{ ad: "birlikte_cal", arg: { desen: "DT", tempo: 60 } }]);
bak("Harika, tamam. adimi_tamamla()", "Harika, tamam.", [{ ad: "adimi_tamamla", arg: {} }]);
bak("Metronomu açıyorum. metronom(acik=true, tempo=70)", "Metronomu açıyorum.", [{ ad: "metronom", arg: { acik: true, tempo: 70 } }]);
bak("Kapattım. metronom{acik: false}", "Kapattım.", [{ ad: "metronom", arg: { acik: false } }]);
bak("Bir daha. vurus_goster(vurus=\"K\"", "Bir daha.", [vurus("K")]);
bak("{pause} Merhaba, başlayalım.", "Merhaba, başlayalım.", []);
// Etiketle yazılanlar (ilki 22 Aralık, canlı ders): parametreleri de okunur.
bak('Şimdi birleştirelim.<function_calls><tool_call name="ornek_cal"><args><baslik>Dum-Tek</baslik><bolum>2</bolum><desen>DTDT</desen></args></tool_call></function_calls>', "Şimdi birleştirelim.", [{ ad: "ornek_cal", arg: { baslik: "Dum-Tek", bolum: 2, desen: "DTDT" } }]);
bak('Bak:\n<function_calls>\n<invoke name="vurus_goster">\n<parameter name="vurus">D</parameter>\n<parameter name="tekrar">2</parameter>\n</invoke>\n</function_calls>', "Bak:", [vurus("D", { tekrar: 2 })]);
bak("Bak: <tool_call><name>vurus_goster</name><vurus>T</vurus></tool_call>", "Bak:", [vurus("T")]);
bak("Bak: <vurus_goster><vurus>K</vurus></vurus_goster>", "Bak:", [vurus("K")]);
bak('Bak: <vurus_goster vurus="D" tekrar="3"/>', "Bak:", [vurus("D", { tekrar: 3 })]);
bak('<tool_call name="vurus_goster"><args><vurus>D</vurus></args></tool_call> Bir de tek. <tool_call name="vurus_goster"><args><vurus>T</vurus></args></tool_call>', "Bir de tek.", [vurus("D"), vurus("T")]);
bak('Bak: <tool_call name="vurus_goster"><args><vurus>X</vurus></args></tool_call>', "Bak:", []);
bak('Önce ben çalayım.\n<invoke_call>\n  <tool_name>ornek_cal</tool_name>\n  <parameters>\n    {"tempo": 70, "baslik": "Yazılı"}\n  </parameters>\n</invoke_call>', "Önce ben çalayım.", [{ ad: "ornek_cal", arg: { tempo: 70, baslik: "Yazılı" } }]);
// Olağan söz değişmez.
for (const t of ["Sağ elinle (ortaya) vur.", "Önce dinle, sonra sen çal.", "Metronom açık, dinle", "Din dersi değil bu (şaka).", "Tempo 60 (yavaş) olsun; 3 = üçlü ölçü.", "İki vuruş (düm ve tek", "Yavaş çal (tempo: 60) olsun.", "Şunu unutma (not: sol el gevşek).", "Önce dinle (dikkatle), sonra çal.", "Maksum'u \"düm\" ile başlat (sağ el)."]) bak(t, t, []);
console.log(`\n${gecti} geçti, ${kaldi} kaldı`);
process.exitCode = kaldi ? 1 : 0;
