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
bak("*(vurus=\"D\", tekrar=2)* Dinle.", "Dinle.", [vurus("D", { tekrar: "2" })]);
bak("Şöyle:\n\nadi_araci(vurus='T')", "Şöyle:", [vurus("T")]);
bak("Şöyle:\n```tool_code\nprint(default_api.vurus_goster(vurus='D'))\n```", "Şöyle:", [vurus("D")]);
bak("{vurus:D} Bir de tek. {\"vurus\":\"T\",\"tekrar\":3}", "Bir de tek.", [vurus("D"), vurus("T", { tekrar: "3" })]);
bak("{vurus:D} Bir de tek vuruşuna bak. *(vurus=\"T\")*", "Bir de tek vuruşuna bak.", [vurus("D"), vurus("T")]);
bak("{metin:Düm vuruşu} {vurus:D}", "", [vurus("D")]);
bak("Ekrandan takip et.\n\nornek_cal(desen=\"DTDT\", baslik=\"Dum-Tek\")", "Ekrandan takip et.", [{ ad: "ornek_cal", arg: { desen: "DTDT", baslik: "Dum-Tek" } }]);
bak("Watch the screen.\n\nornek_cal(notalar='E2 A2 D3 G3 B3 E4', tempo=60)", "Watch the screen.", [{ ad: "ornek_cal", arg: { notalar: "E2 A2 D3 G3 B3 E4", tempo: "60" } }]);
bak("Şimdi tek başına.\n\ndinle(baslik=\"Dum-Tek\",desen=\"DTDT\")", "Şimdi tek başına.", [{ ad: "dinle", arg: { baslik: "Dum-Tek", desen: "DTDT" } }]);
bak("Şimdi tek başına. dinle()", "Şimdi tek başına.", [{ ad: "dinle", arg: {} }]);
bak("ekrana_yaz(metin=\"Düm (sağ el)\") Bak.", "Bak.", [{ ad: "ekrana_yaz", arg: { metin: "Düm (sağ el)" } }]);
bak("{metin:Düm (sağ el) vuruşu}", "", [{ ad: "ekrana_yaz", arg: { metin: "Düm (sağ el) vuruşu" } }]);
// Olağan söz değişmez.
for (const t of ["Sağ elinle (ortaya) vur.", "Önce dinle, sonra sen çal.", "Metronom açık, dinle", "Din dersi değil bu (şaka).", "Tempo 60 (yavaş) olsun; 3 = üçlü ölçü.", "İki vuruş (düm ve tek"]) bak(t, t, []);
console.log(`\n${gecti} geçti, ${kaldi} kaldı`);
process.exitCode = kaldi ? 1 : 0;
