// Yerel deneme: Uğur'un darbuka senaryosu (önce deneme/baslat.sh). Darbukayla tanışma dersinde sahte hoca
// "önce ben çalayım" deyip maksum desenini gösterir (ornek_cal), sonra birlikte çalar (birlikte_cal), sonra dinler.
// Denetlenen: desen ekranda "Hocanın alıştırması" olarak açılır, imleç ilerler, örnek gerçekten çalar; araç çıktısı
// çalma bitince gider (hoca o zamana kadar susar); bu sırada mikrofon modele gitmez; telefon deseni ölçüp rapor yollar.
// 0.3.3: örnekten önce hoca vuruşu resimli rehberde gösterir (vurus_goster); bölge yanar, ses çalar, mikrofon kapalı kalır.
// Sonra ders ekranında "Dinle · Birlikte · Sen çal" sırası. Kullanım: node enstruman/deneme/canli-gosterim.mjs
import { createRequire } from "node:module";
import { mkdirSync, writeFileSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");

const ADRES = process.env.ADRES || "http://127.0.0.1:5173/";
const MODEL = process.env.MODEL || "http://127.0.0.1:8790";
const CIKTI = process.env.CIKTI || "/tmp/enstruman-deneme/gosterim";
mkdirSync(CIKTI, { recursive: true });

let ses = process.env.SES;
if (!ses) {
  ses = `${CIKTI}/sessiz.wav`;
  const n = 48000 * 30, b = Buffer.alloc(44 + n * 2);
  b.write("RIFF", 0); b.writeUInt32LE(36 + n * 2, 4); b.write("WAVEfmt ", 8); b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(48000, 24); b.writeUInt32LE(96000, 28);
  b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write("data", 36); b.writeUInt32LE(n * 2, 40);
  writeFileSync(ses, b);
}

let gecen = 0, kalan = 0;
const sonuc = (ad, ok, ayrinti = "") => { ok ? gecen++ : kalan++; console.log(`${ok ? "GEÇTİ" : "KALDI"}  ${ad}${ayrinti ? "  " + ayrinti : ""}`); };

const tarayici = await chromium.launch({ args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-audio-capture=${ses}`, "--autoplay-policy=no-user-gesture-required"] });
const ctx = await tarayici.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, locale: "tr-TR", permissions: ["microphone", "camera"] });
await ctx.addInitScript(() => {
  const w = window;
  w.__ws = [];
  const Asil = w.WebSocket;
  w.WebSocket = class extends Asil {
    constructor(u, p) {
      super(u, p);
      w.__ws.push({ y: "ac", t: performance.now(), u: String(u) });
      this.addEventListener("message", (e) => {
        try { const x = JSON.parse(e.data); w.__ws.push({ y: "al", t: performance.now(), tip: x.type, ad: x.ad, ek: x.ek, cagri: x.cagri, vurus: x.vurus, tekrar: x.tekrar }); } catch {}
      });
      this.addEventListener("close", (e) => w.__ws.push({ y: "kapandi", t: performance.now(), kod: e.code }));
    }
    send(d) {
      try { const x = JSON.parse(d); w.__ws.push({ y: "gon", t: performance.now(), tip: x.type, ad: x.ad, metin: x.metin, sure: x.sure, ozet: x.ozet, hata: x.hata, cagri: x.cagri }); } catch {}
      return super.send(d);
    }
  };
  // Hoparlöre giden ses: örnek gerçekten çalıyor mu (AudioBufferSourceNode.start sayısı).
  w.__calinan = 0;
  const asilBasla = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (...a) { w.__calinan++; return asilBasla.apply(this, a); };
});
const s = await ctx.newPage();
const hatalar = [];
s.on("pageerror", (e) => hatalar.push(String(e)));
s.on("console", (m) => { if (m.type() === "error") hatalar.push(m.text()); });
const ws = () => s.evaluate(() => window.__ws);
const bekle = async (ad, kosul, sn = 20) => {
  const son = Date.now() + sn * 1000;
  while (Date.now() < son) { const k = (await ws()).find(kosul); if (k) return k; await s.waitForTimeout(100); }
  sonuc(ad, false, "zaman aşımı"); return null;
};
const sahneYazi = () => s.evaluate(() => document.querySelector(".sahne")?.innerText || "");
const modelGunluk = async () => (await (await fetch(`${MODEL}/gunluk`)).text()).split("\n");
const ilkGunluk = (await modelGunluk()).length;

await s.goto(ADRES);
await s.getByRole("button", { name: "Başla" }).click();
await s.getByRole("button", { name: /^Gitar/ }).click();
await s.waitForFunction(() => window.__enstruman?.ui.ekran.ad === "calis", null, { timeout: 15000 });

// Darbukayla tanış (Enstrüman ekranındaki gibi canlı hocayla açılır).
await s.evaluate(() => window.__enstruman.ui.git({ ad: "ders", id: "tanis-darbuka", canli: true }));
await s.getByRole("button", { name: "18 yaşından büyüğüm, kabul ediyorum" }).click();
const cagir = s.getByRole("button", { name: "Hocayı çağır" });
if (await cagir.count()) await cagir.click();
sonuc("hoca hazır", !!(await bekle("hoca hazır", (k) => k.y === "al" && k.tip === "hoca.hazir")));

// 0) Vuruşu resimle göster (vurus_goster): rehberde Düm bölgesi yanar, ses çalar, bitince araç sonucu döner.
const vurus = await bekle("hoca vuruşu resimle göstermek istedi (vurus_goster)", (k) => k.y === "al" && k.tip === "hoca.arac" && k.ad === "vurus");
if (vurus) {
  sonuc("hoca vuruşu resimle göstermek istedi (vurus_goster)", vurus.vurus === "D" && !!vurus.cagri, JSON.stringify({ vurus: vurus.vurus, tekrar: vurus.tekrar }));
  const calinan0 = await s.evaluate(() => window.__calinan);
  const yandi = await s
    .waitForFunction(() => {
      const r = document.querySelector(".rehber");
      return !!r && !!r.querySelector(".bolge.yan.b-D") && /Düm/.test(r.innerText) && /Sağ el/.test(r.innerText);
    }, null, { timeout: 6000 })
    .then(() => true)
    .catch(() => false);
  const rehberYazi = await s.evaluate(() => document.querySelector(".rehber")?.innerText || "");
  sonuc("rehberde Düm bölgesi yandı, el ve yer yazıyor", yandi, JSON.stringify(rehberYazi.replace(/\s+/g, " ").slice(0, 120)));
  await s.waitForTimeout(700); // yumuşak kaydırma bitsin
  await s.screenshot({ path: `${CIKTI}/0-vurus-ekran.png` }).catch(() => {});
  const ortulu = await s.evaluate(() => {
    const a = document.querySelector(".sahne")?.getBoundingClientRect();
    const r = document.querySelector(".rehber")?.getBoundingClientRect();
    return a && r ? Math.round(a.bottom - r.top) : null;
  });
  sonuc("rehber canlı şeridin altında görünüyor", ortulu != null && ortulu <= 0, `örtüşme ${ortulu} px`);
  const bitti0 = await bekle("uygulama vuruş gösteriminin bittiğini bildirdi", (k) => k.y === "gon" && k.tip === "arac_bitti" && k.ad === "vurus", 15);
  if (bitti0) {
    sonuc("vuruş gösterimi bitince araç sonucu döndü", bitti0.cagri === vurus.cagri && !bitti0.hata && bitti0.t - vurus.t >= 1500, `${Math.round(bitti0.t - vurus.t)} ms sonra`);
    const calinan1 = await s.evaluate(() => window.__calinan);
    sonuc("vuruşun sesi de çaldı", calinan1 - calinan0 >= 2, `${calinan1 - calinan0} ses`);
    const arada0 = (await ws()).filter((k) => k.y === "gon" && k.tip === "ses" && k.t > vurus.t && k.t < bitti0.t).length;
    sonuc("vuruş gösterilirken mikrofon modele gitmedi", arada0 === 0, `${arada0} ses parçası`);
  }
}

// 1) Göster
const ornek = await bekle("hoca örnek çalmak istedi (ornek_cal)", (k) => k.y === "al" && k.tip === "hoca.arac" && k.ad === "ornek");
if (ornek) sonuc("hoca örnek çalmak istedi (ornek_cal)", !!ornek.cagri && ornek.ek?.desen === "maksum", JSON.stringify(ornek.ek));
await s.waitForSelector(".vurus-deseni", { timeout: 8000 }).catch(() => null);
const kart = await s.evaluate(() => document.querySelector(".hocadan")?.innerText || "");
sonuc("desen ekranda 'Hocanın alıştırması' olarak açıldı", /Hocanın alıştırması/.test(kart) && /Maksum/.test(kart), JSON.stringify(kart.slice(0, 90)));
// İmleç: çalma sırasında etkin bölme ilerlemeli.
const etkinler = new Set();
const son = Date.now() + 12000;
let gosterYazi = "";
while (Date.now() < son) {
  const d = await s.evaluate(() => {
    const b = [...document.querySelectorAll(".vurus-deseni .bolme")];
    return { i: b.findIndex((x) => x.classList.contains("etkin")), sahne: document.querySelector(".sahne")?.innerText || "" };
  });
  if (d.i >= 0) etkinler.add(d.i);
  if (/Hoca çalıyor/.test(d.sahne)) gosterYazi = d.sahne;
  if (etkinler.size >= 4) await s.screenshot({ path: `${CIKTI}/1-gosteriyor.png` }).then(() => {}).catch(() => {});
  if ((await ws()).some((k) => k.y === "gon" && k.tip === "arac_bitti" && k.ad === "ornek")) break;
  await s.waitForTimeout(60);
}
sonuc("imleç desende ilerledi", etkinler.size >= 4, `etkin bölmeler: ${[...etkinler].sort((a, b) => a - b).join(",")}`);
sonuc("canlı şerit 'Hoca çalıyor' dedi", !!gosterYazi, JSON.stringify(gosterYazi.slice(0, 80)));
const calinan = await s.evaluate(() => window.__calinan);
sonuc("örnek gerçekten çaldı (hoparlöre ses gitti)", calinan >= 6, `${calinan} ses parçası`);
const bitti1 = await bekle("uygulama örneğin bittiğini bildirdi", (k) => k.y === "gon" && k.tip === "arac_bitti" && k.ad === "ornek", 20);
if (ornek && bitti1) {
  sonuc("arac_bitti aynı çağrıya ve süreyle", bitti1.cagri === ornek.cagri && bitti1.sure >= 2 && !bitti1.hata, JSON.stringify({ sure: bitti1.sure, ozet: bitti1.ozet }));
  sonuc("örnek bitmeden araç sonucu dönmedi", bitti1.t - ornek.t >= 2600, `${Math.round(bitti1.t - ornek.t)} ms sonra`);
  const arada = (await ws()).filter((k) => k.y === "gon" && k.tip === "ses" && k.t > ornek.t && k.t < bitti1.t).length;
  sonuc("örnek çalarken mikrofon modele gitmedi", arada === 0, `${arada} ses parçası`);
  const erken = (await ws()).find((k) => k.y === "al" && k.tip === "hoca.arac" && k.ad === "birlikte" && k.t < bitti1.t);
  sonuc("hoca örnek bitene kadar sustu (sonraki araç örnekten sonra)", !erken);
}

// 2) Birlikte
const birlikte = await bekle("hoca birlikte çalmak istedi (birlikte_cal)", (k) => k.y === "al" && k.tip === "hoca.arac" && k.ad === "birlikte", 15);
if (birlikte) sonuc("hoca birlikte çalmak istedi (birlikte_cal)", true);
let birlikteYazi = "";
const son2 = Date.now() + 15000;
while (birlikte && Date.now() < son2) {
  const y = await sahneYazi();
  if (/Birlikte çalıyorsunuz/.test(y)) { birlikteYazi = y; await s.screenshot({ path: `${CIKTI}/2-birlikte.png` }); break; }
  await s.waitForTimeout(100);
}
sonuc("canlı şerit 'Birlikte çalıyorsunuz' dedi", !!birlikteYazi, JSON.stringify(birlikteYazi.slice(0, 80)));
const bitti2 = await bekle("birlikte çalma bitti", (k) => k.y === "gon" && k.tip === "arac_bitti" && k.ad === "birlikte", 25);
if (birlikte && bitti2) {
  sonuc("birlikte çalma süresi sayım dahil", bitti2.sure >= 4 && !bitti2.hata, JSON.stringify({ sure: bitti2.sure }));
  const arada = (await ws()).filter((k) => k.y === "gon" && k.tip === "ses" && k.t > birlikte.t && k.t < bitti2.t).length;
  sonuc("birlikte çalarken mikrofon modele gitmedi", arada === 0, `${arada} ses parçası`);
}

// 3) Sen çal: telefon deseni ölçer, rapor hocaya gider.
const dinle = await bekle("hoca dinle dedi", (k) => k.y === "al" && k.tip === "hoca.arac" && k.ad === "dinle", 15);
if (dinle) sonuc("hoca dinle dedi", true);
const rapor = await bekle("ölçüm raporu gitti", (k) => k.y === "gon" && k.tip === "rapor", 30);
// Mikrofon sessiz (SES verilmediyse): telefon "ses duymadı" der; SES ile vurmalı ölçüm raporu gelir. İkisinde de alıştırmanın adı geçer.
if (rapor) sonuc("rapor hocanın alıştırmasını anlatıyor", /Maksum|DT-TD-T-/.test(rapor.metin || "") && (process.env.SES ? /Vurmalı alıştırma/ : /Vurmalı alıştırma|ses duymadı/).test(rapor.metin || ""), JSON.stringify((rapor.metin || "").slice(0, 200)));
await s.waitForTimeout(600);
await s.screenshot({ path: `${CIKTI}/3-sonuc.png` });

// Sunucu araç çıktısını yalnız çalma bitince yolladı (sahte modelin günlüğü).
const gunluk = (await modelGunluk()).slice(ilkGunluk - 1);
const cikti = gunluk.filter((l) => /arac_cikti/.test(l));
sonuc("sunucu örnek ve birlikte çıktısını yolladı", cikti.some((l) => /calindi/.test(l)) && cikti.some((l) => /"bitti"/.test(l)), cikti.map((l) => l.slice(13, 110)).join(" | "));
const talimat = gunluk.find((l) => /session.update/.test(l)) || "";
sonuc("talimatta göster-birlikte düzeni ve vurmalı bilgisi var", /Önce ben çalayım/.test(talimat) && /Bu bir vurmalı enstrüman/.test(talimat) && /Bu bir tanışma dersi/.test(talimat), talimat.slice(13, 200));

await s.getByRole("button", { name: "Canlı hocayı bitir" }).click();
sonuc("bağlantı kapandı", !!(await bekle("bağlantı kapandı", (k) => k.y === "kapandi", 8)));

// Ders ekranı (canlı hocasız): üç adım sırası ve kendi "Birlikte" düğmesi.
await s.evaluate(() => window.__enstruman.ui.git({ ad: "ders", id: "gitar-1", adim: 3 }));
await s.waitForTimeout(500);
const yol = await s.evaluate(() => [...document.querySelectorAll(".yol .yol-adim")].map((b) => b.innerText.replace(/\s+/g, " ").trim()));
sonuc("ders ekranında Dinle · Birlikte · Sen çal", yol.length === 3 && /Dinle/.test(yol[0]) && /Birlikte/.test(yol[1]) && /Sen çal/.test(yol[2]), JSON.stringify(yol));
await s.screenshot({ path: `${CIKTI}/4-ders-uc-adim.png` });
await s.getByRole("button", { name: /Birlikte/ }).click();
await s.waitForTimeout(400);
const durum = await s.evaluate(() => document.querySelector(".birlikte-not")?.innerText || "");
sonuc("öğrencinin kendi 'Birlikte' turu başladı", /Birlikte çalıyoruz/.test(durum), JSON.stringify(durum));
await s.screenshot({ path: `${CIKTI}/5-kendi-birlikte.png` });
await s.getByRole("button", { name: "Durdur" }).click();
await s.waitForTimeout(400);
const geri = await s.evaluate(() => document.querySelectorAll(".yol .yol-adim").length);
sonuc("durdurunca üç adım sırası geri geldi", geri === 3);

sonuc("sayfada hata yok", hatalar.length === 0, JSON.stringify(hatalar.slice(0, 5)));
console.log(`\n${gecen} geçti, ${kalan} kaldı. Ekran görüntüleri: ${CIKTI}`);
await tarayici.close();
process.exit(kalan ? 1 : 0);
