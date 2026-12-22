#!/usr/bin/env node
/**
 * Hoca bir vuruşu gösterdikten sonra sorulan soru yanıt alıyor mu? Telefon gibi davranan, ekransız istemci.
 *
 * Uygulamayla aynı (uygulama/src/ders/canli.svelte.ts): hoca konuşurken ve gösterim sürerken mikrofon gitmez; gösterim hoca
 * susunca başlar (yanıt bitti, kuyruk boş, 350 ms), bitince sonucu (arac_bitti) gider.
 * ERKEN=1 sunucudaki uzun_test gibi davranır: gösterim, araç çağrısı geldiği andaki sese göre zamanlanır; hoca sözünü
 * sürdürürse sonuç o konuşurken gider.
 *
 * Kullanım: node gosterim-sonrasi.mjs
 *   ADRES  wss://enstruman.vardan.systems (varsayılan) ya da ws://127.0.0.1:8787
 *   ERKEN=1, UGULTU=1 (tam sessizlik yerine hafif oda gürültüsü), SAYI=8 (kaç soru), AD=etiket
 *   RAPOR  "dinle"ye verilen rapor (varsayılan: öğrenci çalmadı; yerel sahte model buna hep "dinle" der, orada olumlu yazılır)
 *   YANSIT=1 GitHub'da sonucu iş bildirimi olarak yazar (günlük indirmeden okunur)
 * Çıkış kodu her durumda 0: karar "SONUÇ:" satırındadır, GitHub hata postası gitmez.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";

const BURASI = dirname(fileURLToPath(import.meta.url));
const ADRES = process.env.ADRES || "wss://enstruman.vardan.systems";
const ERKEN = process.env.ERKEN === "1";
const UGULTU = process.env.UGULTU === "1";
const RAPOR = process.env.RAPOR || "Öğrenci çalışı başlatmadı ya da durdurdu; telefon değerlendirmedi.";
const AD = process.env.AD || (ERKEN ? "erken" : "uygulama");
const PARCA = 3200; // 100 ms, 16 kHz PCM16
const YANIT_BEKLE = 12000;
const SORULAR = [
  { no: 1, goster: true, metin: "Darbukam yok. Düm vuruşunu gösterir misin?" },
  { no: 2, metin: "Bu vuruşta hangi elimi kullanacağım?" },
  { no: 3, goster: true, metin: "Tek vuruşunu da gösterir misin?" },
  { no: 4, metin: "Parmaklarım açık mı kalacak?" },
  { no: 5, goster: true, metin: "Ka vuruşunu gösterir misin?" },
  { no: 6, metin: "Bu üç vuruştan önce hangisini çalışmalıyım?" },
  { no: 7, goster: true, metin: "Düm vuruşunu bir daha gösterir misin?" },
  { no: 8, metin: "Günde kaç dakika çalışmalıyım?" },
].slice(0, Number(process.env.SAYI) || 8);
for (const s of SORULAR) s.pcm = wavVerisi(readFileSync(join(BURASI, "sorular", `gosterim-${s.no}.wav`)));

function wavVerisi(b) {
  let i = 12;
  while (b.toString("latin1", i, i + 4) !== "data") i += 8 + b.readUInt32LE(i + 4);
  return b.subarray(i + 8, i + 8 + b.readUInt32LE(i + 4));
}
/** Mikrofonun 100 ms'lik sessizliği; UGULTU ile yaklaşık -60 dBFS oda gürültüsü. */
function sessizlik() {
  const b = Buffer.alloc(PARCA);
  if (UGULTU) for (let i = 0; i < PARCA; i += 2) b.writeInt16LE(Math.round((Math.random() - 0.5) * 110), i);
  return b;
}
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));

const q = new URLSearchParams({ cihaz: "oztest-" + randomUUID(), enstruman: "darbuka", ders: "tanis-darbuka", adim: "0", devam: "0", platform: "oztest", surum: "deneme", dil: "tr", seviye: "", el: "sag", gosterim: "1", rehber: "1", kamera: "0" });
const ws = new WebSocket(`${ADRES}/api/canli?${q}`);
const gonder = (x) => ws.readyState === 1 && ws.send(JSON.stringify(x));

let basla = 0, hazir = false, kapandi = false, durdu = null;
let motorBitis = 0; // hocanın sesi telefonda bu ana kadar çalar (24 kHz PCM16)
let yanitVar = false, yanitBitti = 0, soz = "";
let gosterim = false; // örnek, birlikte çalma ya da vuruş gösterimi sürüyor: mikrofon kapalı
let dinleme = false;
let sonucT = 0; // son arac_bitti; hocanın ardından konuşması beklenir
let sonucSonrasi = true; // o sonuçtan sonra hoca konuştu mu
let oncekiGosterim = false; // sıradaki sorudan önce hoca bir şey gösterdi mi
let konusan = null, bekleyen = null, sira = 0;
const iz = [], sorular = [], gosterimler = [], hatalar = [], olay = {};
const sn = (t = Date.now()) => ((t - basla) / 1000).toFixed(1);
const izle = (m) => iz.push(`${sn()} ${m}`);
const caliyor = () => Date.now() < motorBitis;

async function hocaSussun(enCok = 15000) {
  const son = Date.now() + enCok;
  let sessiz = 0;
  while (Date.now() < son && !durdu && !kapandi) {
    if (caliyor() || yanitVar) sessiz = 0;
    else if (!sessiz) sessiz = Date.now();
    else if (Date.now() - sessiz >= 350) return;
    await bekle(60);
  }
}
async function goster(x) {
  gosterim = true;
  const g = { ad: x.ad, vurus: x.vurus || null, cagri: sn(), devamSesi: 0, sonucYanitSurerken: false };
  gosterimler.push(g);
  const sure = x.ad === "birlikte" ? 9 : x.ad === "vurus" ? Math.max(1, x.tekrar || 3) + 0.45 : 5;
  if (ERKEN) await bekle(Math.max(0, motorBitis - Date.now()) + 400);
  else await hocaSussun();
  await bekle(sure * 1000);
  g.sonucYanitSurerken = yanitVar || caliyor();
  g.sonuc = sn();
  gonder({ type: "arac_bitti", ad: x.ad, cagri: x.cagri, sure, ozet: x.ad === "vurus" ? `${x.vurus} vuruşu resimli rehberde gösterildi ve ${x.tekrar || 3} kez çalındı` : "Örnek çalındı" });
  izle(`${x.ad} bitti, sonuç gitti${g.sonucYanitSurerken ? " (HOCA KONUŞURKEN)" : ""}`);
  gosterim = false;
  sonucT = Date.now();
  sonucSonrasi = false;
  oncekiGosterim = true;
}
async function dinle() {
  dinleme = true;
  await hocaSussun();
  await bekle(6000);
  dinleme = false;
  gonder({ type: "rapor", metin: RAPOR });
  izle("rapor gitti");
  sonucT = Date.now();
  sonucSonrasi = false;
}
/** Sorunun yanıtı: hoca söze soru bitmeden girdiyse de sayılır (süre eksi çıkar). */
function yanitGeldi(nasil) {
  const s = bekleyen || (konusan && konusan.i > 0 ? konusan : null);
  if (!s || s.yanit) return;
  s.yanit = nasil;
  s.ms = bekleyen ? Date.now() - s.bitti : ((s.i - s.pcm.length) / 32000) * 1000;
}

ws.addEventListener("message", (e) => {
  let x;
  try { x = JSON.parse(e.data); } catch { return; }
  olay[x.type] = (olay[x.type] || 0) + 1;
  switch (x.type) {
    case "hoca.hazir":
      hazir = true;
      basla = Date.now();
      break;
    case "response.created":
      yanitVar = true;
      soz = "";
      izle("yanıt+");
      break;
    case "response.output_audio.delta":
      if (!caliyor()) izle("ses+");
      motorBitis = Math.max(motorBitis, Date.now()) + ((x.delta.length * 0.75) / 48000) * 1000;
      if (gosterim && gosterimler.length) gosterimler.at(-1).devamSesi++;
      sonucSonrasi = true;
      yanitGeldi("ses");
      break;
    case "hoca.altyazi":
      soz += x.d || "";
      break;
    case "response.done":
      yanitVar = false;
      yanitBitti = Date.now();
      izle(`yanıt- ${x.status || ""} (ses ${Math.max(0, (motorBitis - Date.now()) / 1000).toFixed(1)} sn daha) ${soz.trim().slice(0, 160)}`);
      if (sorular.length && !sorular.at(-1).soz) sorular.at(-1).soz = soz.trim().slice(0, 160);
      break;
    case "speech_started":
      izle("duydu (VAD)");
      if (konusan) konusan.duydu = true;
      else if (bekleyen) bekleyen.duydu = true;
      break;
    case "hoca.arac":
      izle(`araç ${x.ad}${x.vurus ? ` ${x.vurus}` : ""}${yanitVar ? " (yanıt açık)" : ""}`);
      yanitGeldi(x.ad);
      if (x.ad === "ornek" || x.ad === "birlikte" || x.ad === "vurus") void goster(x);
      else if (x.ad === "dinle") void dinle();
      break;
    case "hoca.durdu":
      durdu = { kod: x.kod, neden: x.neden || null };
      izle(`DURDU ${x.kod}`);
      break;
    case "hoca.hata":
    case "error":
      hatalar.push(JSON.stringify(x).slice(0, 160));
      break;
  }
});
ws.addEventListener("close", () => (kapandi = true));
ws.addEventListener("error", (e) => hatalar.push(`bağlantı: ${e.message || e.type}`));

for (let i = 0; i < 200 && !hazir && !kapandi && !durdu; i++) await bekle(100);
if (hazir) {
  const son = Date.now() + 420_000;
  while (Date.now() < son && !durdu && !kapandi) {
    const t0 = Date.now();
    // Uygulama gibi: hoca konuşurken (sesi bittikten 350 ms, yanıt açıksa 2,5 sn sonrasına kadar), gösterimde ve çalışta ses gitmez.
    const kapali = gosterim || dinleme || t0 < motorBitis + (yanitVar ? 2500 : 350);
    if (konusan) {
      // Soru sürerken hoca söze girerse kalan ses telefonda da gitmez.
      if (!kapali) gonder({ type: "ses", d: konusan.pcm.subarray(konusan.i, konusan.i + PARCA).toString("base64") });
      konusan.i += PARCA;
      if (konusan.i >= konusan.pcm.length) {
        bekleyen = konusan;
        bekleyen.bitti = Date.now();
        konusan = null;
        izle("soru bitti");
      }
    } else if (!kapali) gonder({ type: "ses", d: sessizlik().toString("base64") });

    const bos = !yanitVar && !gosterim && !dinleme && !caliyor();
    if (bekleyen && ((bekleyen.yanit && bos && t0 - Math.max(yanitBitti, motorBitis) > 1000) || (!bekleyen.yanit && t0 - bekleyen.bitti > YANIT_BEKLE))) {
      if (!bekleyen.yanit) izle("YANIT GELMEDİ");
      bekleyen = null;
    }
    // Sıradaki soru: hoca susalı 2 sn (tek sayılı soruda) ya da 4 sn olduysa; gösterimin sonucundan sonra hocanın sözü 7 sn beklenir.
    if (!konusan && !bekleyen && bos && yanitBitti) {
      if (sira >= SORULAR.length) break;
      const s = SORULAR[sira];
      const sessizMs = t0 - Math.max(yanitBitti, motorBitis, sonucT);
      if ((sonucSonrasi || t0 - sonucT > 7000) && sessizMs > (s.no % 2 ? 4000 : 2000)) {
        sira++;
        konusan = { ...s, i: 0, duydu: false, yanit: null, ms: null, soz: "", gosterimdenSonra: oncekiGosterim, sonucSozsuz: !sonucSonrasi, erkenSonuc: oncekiGosterim && !!gosterimler.at(-1)?.sonucYanitSurerken, basladi: sn() };
        sorular.push(konusan);
        oncekiGosterim = false;
        izle(`soru ${s.no}: ${s.metin}`);
      }
    }
    await bekle(Math.max(0, 100 - (Date.now() - t0)));
  }
  gonder({ type: "bitir" });
  await bekle(1500);
}
try { ws.close(); } catch {}

const satir = (s) => `${s.basladi.padStart(6)} sn  ${s.gosterimdenSonra ? "gösterimden sonra" : "                 "} ${s.duydu ? "duydu " : "DUYMADI"} ${s.yanit ? `${(s.ms / 1000).toFixed(1)} sn (${s.yanit})` : "YANITSIZ"}  ${s.metin} → ${s.soz || "-"}`;
const gs = sorular.filter((s) => s.gosterimdenSonra), ot = sorular.filter((s) => !s.gosterimdenSonra);
const yok = (l) => l.filter((s) => !s.yanit).length;
const sonuc = [
  `${AD}: ${sorular.length} soru, ${gosterimler.length} gösterim (${gosterimler.filter((g) => g.sonucYanitSurerken).length} sonuç hoca konuşurken gitti)${durdu ? `, durdu: ${durdu.kod}` : ""}${hazir ? "" : ", BAĞLANMADI"}`,
  ...sorular.map(satir),
  ...hatalar.slice(0, 4).map((h) => `hata: ${h}`),
  `SONUÇ: gösterimden sonra ${gs.length} sorunun ${yok(gs)} tanesi yanıtsız, öbür ${ot.length} sorunun ${yok(ot)} tanesi yanıtsız`,
];
console.log(iz.join("\n"));
console.log("\n" + sonuc.join("\n"));
if (process.env.YANSIT) {
  const kac = (m) => m.replace(/%/g, "%25").replace(/\r/g, "%0D").replace(/\n/g, "%0A");
  console.log(`::notice title=${AD}::${kac(sonuc.join("\n"))}`);
  console.log(`::notice title=${AD} izi::${kac(iz.join("\n").slice(0, 12000))}`);
}
process.exit(0);
