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
 *   TV=0.03     arkada hiç susmayan konuşma (televizyon), düzeyi rms olarak 0-1 (soru yaklaşık 0,13)
 *   MUZIK=0.03  arkada hiç susmayan gitar (başkası çalıyor ya da kayıt açık)
 *   CALGI=0.1   öğrenci her sorudan önce 5 sn çalar, hemen ardından sorar
 *   CALIS=keman çalınan ses: gitar, keman, flut, piyano, darbuka (sorular/calis-*.wav); boşsa üretilen gitar
 *   SES=fettah  soruların sesi: fettah ya da fahrettin (doğal ses); boşsa espeak. SES_DUZEY=0.03 düzeyi (varsayılan 0,09)
 *               TV'nin sesi de buna uyar: SES varsa doğal ses (tv-tr.wav, fahrettin), yoksa espeak (haber-tr.pcm)
 *   Çare denemeleri: ARA=5 (çalma ile soru arasında saniye, varsayılan 0,3), DOLGU=4 (çalma bitince bir anda giden sessizlik, sn),
 *   SUSTUR=1 (çalınan ve arkadaki ses yerine sessizlik; soru sürerken arkadaki ses kalır), DURT=1 (2,5 sn yanıt gelmezse uygulama
 *   hocaya öğrencinin konuştuğunu yazar)
 *   SUS=0.7     soru, hoca sustuktan bu kadar saniye sonra başlar (boşsa sırayla 4 ve 2 sn)
 *   KAPI=1      sunucunun mikrofon kapısı burada çalışır (sunucu/worker.js mikrofonKapisi; yayından önce denemek için).
 *               1'den başka sayı ses_tepe_kat ayarıdır
 *   ALTYAZI=1   yazı sesten ne kadar önce geliyor: her yanıtta yazının ve sesin aktığı süre iz satırına yazılır
 *   DUZELT="…"  hoca aracı yazıyla çağırınca (cagri "yazili-…") gösterim yerine bu metin hata olarak gider (en çok 200 harf; boşluk yerine _)
 *   RAPOR  "dinle"ye verilen rapor (varsayılan: öğrenci çalmadı; yerel sahte model buna hep "dinle" der, orada olumlu yazılır)
 *   YANSIT=1 GitHub'da sonucu iş bildirimi olarak yazar (günlük indirmeden okunur)
 * Çıkış kodu her durumda 0: karar "SONUÇ:" satırındadır, GitHub hata postası gitmez.
 */
import { randomUUID } from "node:crypto";
import { dalga, duzeyle, gitar, kapiKodu, sesOku } from "./ses-araclari.mjs";

const ADRES = process.env.ADRES || "wss://enstruman.vardan.systems";
const ERKEN = process.env.ERKEN === "1";
const UGULTU = process.env.UGULTU === "1";
const TV = Number(process.env.TV) || 0;
const MUZIK = Number(process.env.MUZIK) || 0;
const CALGI = Number(process.env.CALGI) || 0;
const ARA = Number(process.env.ARA) || 0.3;
const DOLGU = Number(process.env.DOLGU) || 0;
const SUSTUR = process.env.SUSTUR === "1";
const DURT = process.env.DURT === "1";
const SUS = Number(process.env.SUS) || 0;
const KAPI = process.env.KAPI === "1" ? 1.5 : Number(process.env.KAPI) || 0;
const RAPOR = process.env.RAPOR || "Öğrenci çalışı başlatmadı ya da durdurdu; telefon değerlendirmedi.";
const ALTYAZI = process.env.ALTYAZI === "1", DUZELT = (process.env.DUZELT || "").replaceAll("_", " ");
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
for (const s of SORULAR) {
  s.pcm = sesOku(`${process.env.SES || "gosterim"}-${s.no}.wav`);
  if (process.env.SES_DUZEY) s.pcm = Buffer.from(Int16Array.from(duzeyle(dalga(s.pcm)), (v) => Math.max(-1, Math.min(1, v * process.env.SES_DUZEY)) * 32767).buffer);
}

const TV_SES = TV ? duzeyle(dalga(sesOku(process.env.SES ? "tv-tr.wav" : "haber-tr.pcm"))) : null;
const GITAR = process.env.CALIS ? duzeyle(dalga(sesOku(`calis-${process.env.CALIS}.wav`))) : MUZIK || CALGI ? gitar(32) : null;
let parcaNo = 0; // gerçek zamanda akan 100 ms'lik parça: arkadaki ses mikrofon kapalıyken de sürer
/** Mikrofonun 100 ms'liği: öğrencinin sözü (ya da çaldığı) ile arkadaki sesler. UGULTU ile yaklaşık -60 dBFS oda gürültüsü. */
function mikrofon(soz, calan) {
  const b = Buffer.alloc(PARCA);
  for (let i = 0; i < PARCA / 2; i++) {
    let v = soz && i * 2 + 1 < soz.length ? soz.readInt16LE(i * 2) / 32768 : 0;
    if (UGULTU) v += (Math.random() - 0.5) * 0.0034;
    if (SUSTUR && !soz) {
      b.writeInt16LE(Math.round(v * 32767), i * 2);
      continue;
    }
    if (TV) v += TV_SES[(parcaNo * 1600 + i) % TV_SES.length] * TV;
    if (MUZIK) v += GITAR[(parcaNo * 1600 + i) % GITAR.length] * MUZIK;
    if (calan) v += GITAR[(parcaNo * 1600 + i) % GITAR.length] * CALGI;
    b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), i * 2);
  }
  return b;
}
const kapi = KAPI ? kapiKodu().mikrofonKapisi(4000, KAPI) : null;
function sesGonder(b) {
  const d = b.toString("base64");
  for (const p of kapi ? kapi.parca(d, Date.now()) : [d]) gonder({ type: "ses", d: p });
}
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));

const q = new URLSearchParams({ cihaz: "oztest-" + randomUUID(), enstruman: "darbuka", ders: "tanis-darbuka", adim: "0", devam: "0", platform: "oztest", surum: "deneme", dil: "tr", seviye: "", el: "sag", gosterim: "1", rehber: "1", kamera: "0" });
const ws = new WebSocket(`${ADRES}/api/canli?${q}`);
const gonder = (x) => ws.readyState === 1 && ws.send(JSON.stringify(x));

let basla = 0, hazir = false, kapandi = false, durdu = null;
let motorBitis = 0; // hocanın sesi telefonda bu ana kadar çalar (24 kHz PCM16)
let yanitVar = false, yanitBitti = 0, soz = "", yaziAkis = [], sesAkis = [0, 0, 0]; // sesAkis: ilk, son, toplam ms
let gosterim = false; // örnek, birlikte çalma ya da vuruş gösterimi sürüyor: mikrofon kapalı
let dinleme = false;
let sonucT = 0; // son arac_bitti; hocanın ardından konuşması beklenir
let sonucSonrasi = true; // o sonuçtan sonra hoca konuştu mu
let oncekiGosterim = false; // sıradaki sorudan önce hoca bir şey gösterdi mi
let konusan = null, bekleyen = null, sira = 0;
let calis = null; // öğrenci sorudan önce çalıyor: { kalan, kesildi }; kesildi: hoca o sırada söze girdi
const calislar = [];
let selam = 0, kendi = 0; // hocanın ilk sesi; soru, araç sonucu ya da selam olmadan başlayan yanıtlar (arkadaki sese yanıt)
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
  if (DUZELT && /^yazili-/.test(x.cagri || "")) {
    izle(`YAZIYLA ÇAĞRI: ${x.ad}, düzeltme gitti`);
    kapi?.iste(Date.now());
    gonder({ type: "arac_bitti", ad: x.ad, cagri: x.cagri, hata: DUZELT });
    sonucT = Date.now();
    sonucSonrasi = false;
    return;
  }
  gosterim = true;
  const g = { ad: x.ad, vurus: x.vurus || null, cagri: sn(), devamSesi: 0, sonucYanitSurerken: false };
  gosterimler.push(g);
  const sure = x.ad === "birlikte" ? 9 : x.ad === "vurus" ? Math.max(1, x.tekrar || 3) + 0.45 : 5;
  if (ERKEN) await bekle(Math.max(0, motorBitis - Date.now()) + 400);
  else await hocaSussun();
  await bekle(sure * 1000);
  g.sonucYanitSurerken = yanitVar || caliyor();
  g.sonuc = sn();
  kapi?.iste(Date.now());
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
  kapi?.iste(Date.now());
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
      kapi?.iste(basla);
      break;
    case "response.created":
      yanitVar = true;
      soz = "";
      yaziAkis = [];
      sesAkis = [0, 0, 0];
      if (selam && sonucSonrasi && !bekleyen && !konusan) kendi++;
      izle("yanıt+");
      break;
    case "response.output_audio.delta":
      if (!caliyor()) izle("ses+");
      if (!selam) selam = Date.now();
      sesAkis = [sesAkis[0] || Date.now(), Date.now(), sesAkis[2] + (x.delta.length * 0.75) / 48];
      if (calis && !calis.kesildi) calis.kesildi = true;
      kapi?.calar((x.delta.length * 0.75) / 48, Date.now());
      motorBitis = Math.max(motorBitis, Date.now()) + ((x.delta.length * 0.75) / 48000) * 1000;
      if (gosterim && gosterimler.length) gosterimler.at(-1).devamSesi++;
      sonucSonrasi = true;
      yanitGeldi("ses");
      break;
    case "hoca.altyazi":
      soz += x.d || "";
      yaziAkis.push([Date.now(), soz.length]);
      break;
    case "response.done":
      yanitVar = false;
      yanitBitti = Date.now();
      kapi?.bitti();
      izle(`yanıt- ${x.status || ""} (ses ${Math.max(0, (motorBitis - Date.now()) / 1000).toFixed(1)} sn daha) ${soz.trim().slice(0, 160)}`);
      if (ALTYAZI && sesAkis[0]) izle(`  akış: ses ${((sesAkis[1] - sesAkis[0]) / 1000).toFixed(1)} sn içinde ${(sesAkis[2] / 1000).toFixed(1)} sn geldi; yazı ${yaziAkis.filter((_, i) => i % 3 === 0 || i === yaziAkis.length - 1).map(([t, n]) => `${((t - sesAkis[0]) / 1000).toFixed(1)}:${n}`).join(" ")}`);
      if (sorular.length && !sorular.at(-1).soz) sorular.at(-1).soz = soz.trim().slice(0, 160);
      break;
    case "speech_started":
      izle("duydu (VAD)");
      kapi?.kesildi();
      if (konusan) konusan.duydu = true;
      else if (bekleyen) bekleyen.duydu = true;
      break;
    case "hoca.arac":
      izle(`araç ${x.ad}${x.vurus ? ` ${x.vurus}` : ""}${/^yazili-/.test(x.cagri || "") ? " (yazıyla)" : ""}${yanitVar ? " (yanıt açık)" : ""}`);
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
    parcaNo++;
    // Uygulama gibi: hoca konuşurken (sesi bittikten 350 ms, yanıt açıksa 2,5 sn sonrasına kadar), gösterimde ve çalışta ses gitmez.
    const kapali = gosterim || dinleme || t0 < motorBitis + (yanitVar ? 2500 : 350);
    if (konusan) {
      // Soru sürerken hoca söze girerse kalan ses telefonda da gitmez.
      if (!kapali) sesGonder(mikrofon(konusan.pcm.subarray(konusan.i, konusan.i + PARCA)));
      konusan.i += PARCA;
      if (konusan.i >= konusan.pcm.length) {
        bekleyen = konusan;
        bekleyen.bitti = Date.now();
        konusan = null;
        izle("soru bitti");
      }
    } else if (calis && calis.kalan) {
      if (!kapali) sesGonder(mikrofon(null, true));
      calis.kalan = calis.kesildi ? 0 : calis.kalan - 1;
      if (!calis.kalan) {
        calis.bitti = Date.now();
        for (let i = 0; i < DOLGU * 10 && !kapali; i++) gonder({ type: "ses", d: Buffer.alloc(PARCA).toString("base64") });
        izle(calis.kesildi ? "öğrenci sustu (hoca söze girdi)" : "öğrenci çalmayı bitirdi");
      }
    } else if (!kapali) sesGonder(mikrofon());

    const bos = !yanitVar && !gosterim && !dinleme && !caliyor();
    if (DURT && bekleyen && !bekleyen.yanit && !bekleyen.durt && t0 - bekleyen.bitti > 2500) {
      bekleyen.durt = true;
      gonder({ type: "rapor", metin: "Öğrenci az önce hocaya konuştu ama yanıt almadı. Son söylediğini şimdi yanıtla; duymadıysan tekrar etmesini iste." });
      izle("dürtüldü");
    }
    if (bekleyen && ((bekleyen.yanit && bos && t0 - Math.max(yanitBitti, motorBitis) > Math.min(1000, SUS * 1000 || 1000)) || (!bekleyen.yanit && t0 - bekleyen.bitti > YANIT_BEKLE))) {
      if (!bekleyen.yanit) izle("YANIT GELMEDİ");
      bekleyen = null;
    }
    // Sıradaki soru: hoca susalı 2 sn (tek sayılı soruda) ya da 4 sn olduysa; gösterimin sonucundan sonra hocanın sözü 7 sn beklenir.
    // Hoca 12 saniyede selam vermediyse öğrenci yine de sorar.
    if (!konusan && !bekleyen && !(calis && calis.kalan) && bos && (yanitBitti || t0 - basla > 12000)) {
      if (sira >= SORULAR.length) break;
      const s = SORULAR[sira];
      const sessizMs = t0 - Math.max(yanitBitti, motorBitis, sonucT);
      const sakin = (sonucSonrasi || t0 - sonucT > 7000) && sessizMs > (SUS * 1000 || (s.no % 2 ? 4000 : 2000));
      if (CALGI && !calis) {
        if (sakin) {
          calis = { kalan: 50, kesildi: false, basladi: sn() };
          calislar.push(calis);
          izle("öğrenci çalıyor");
        }
      } else if (CALGI ? t0 - Math.max(calis.bitti, motorBitis) > ARA * 1000 : sakin) {
        sira++;
        calis = null;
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

const satir = (s) => `${s.basladi.padStart(6)} sn  ${s.gosterimdenSonra ? "gösterimden sonra" : "                 "} ${s.duydu ? "duydu " : "DUYMADI"} ${s.yanit ? `${(s.ms / 1000).toFixed(1)} sn (${s.yanit}${s.durt ? ", dürtülünce" : ""})` : "YANITSIZ"}  ${s.metin} → ${s.soz || "-"}`;
const gs = sorular.filter((s) => s.gosterimdenSonra), ot = sorular.filter((s) => !s.gosterimdenSonra);
const yok = (l) => l.filter((s) => !s.yanit).length;
const sonuc = [
  `${AD}: ${sorular.length} soru, ${gosterimler.length} gösterim (${gosterimler.filter((g) => g.sonucYanitSurerken).length} sonuç hoca konuşurken gitti)${durdu ? `, durdu: ${durdu.kod}` : ""}${hazir ? "" : ", BAĞLANMADI"}`,
  `selam ${selam ? `${((selam - basla) / 1000).toFixed(1)}. saniyede` : "GELMEDİ"}, kendiliğinden söz ${kendi}${CALGI ? `, öğrenci ${calislar.length} kez çaldı, ${calislar.filter((c) => c.kesildi).length} kez hoca söze girdi` : ""}`,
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
