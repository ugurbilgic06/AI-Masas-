// Arkada televizyon, konuşma ya da uğultu varken rehber: gerçek sunucu ve gerçek modelle, uygulamanın yolladığı gibi 100 ms'lik
// mikrofon sesi gider. Sorular: rehber selam veriyor mu, yorumun bölümlerini sesle anlatıyor mu, soruya ne kadar sürede yanıt veriyor?
// GitHub'da koşar (.github/workflows/mantia-gurultu.yml); her senaryo canlı rehberden 1,5 dakika harcar (~7 sent).
//   node mantia/deneme/gurultu.mjs [senaryo,senaryo...]          hepsi: SENARYO
//   SUNUCU=ws://127.0.0.1:8787 node mantia/deneme/gurultu.mjs    yerel sunucu (sahte model konuşmayı ses düzeyinden anlar)
// Adın sonuna + konursa (tv05b+) mikrofon sesi önce depodaki mikrofonKapisi'nden geçer: kapının yayında olmayan hâli gerçek
// modelle denenir. Sunucunun söz istediği an buradan görünmediği için rehberin sesi bitince istenmiş sayılır.
import { readFileSync } from "node:fs";

const SUNUCU = process.env.SUNUCU || "wss://mantia.vardan.systems";
const kapiKodu = () => {
  const kod = readFileSync(new URL("../sunucu/worker.js", import.meta.url), "utf8");
  return new Function(kod.slice(kod.indexOf("const SESSIZ_PARCA"), kod.indexOf("function topla(hedef, k) {")) + "return mikrofonKapisi;")();
};
const HZ = 16000, PARCA = 1600; // 100 ms

/** Senaryolar. oda: düz uğultunun düzeyi (rms, 0-1). tv: hiç susmayan konuşmanın düzeyi. soru: kişinin sorusu (saniye);
 *  hoparlörde o andan sonra rehber bir soru sorup susunca 0,6 sn sonra (hemen yanıt veren kişi) ya da üç saniye sustuğu ilk
 *  aralıkta sorulur, kulaklıkta tam o anda (araya girer).
 *  kulaklik: rehber konuşurken de mikrofon gider (uygulamanın kulaklık ayarı); değilse telefon hoparlöründeki gibi susar. */
export const SENARYO = {
  sessiz: { oda: 0.002, soru: [25], sure: 90 },
  ugultu3: { oda: 0.03, soru: [25], sure: 90 },
  tv05: { oda: 0.002, tv: 0.005, soru: [25], sure: 90 },
  tv1: { oda: 0.002, tv: 0.01, soru: [25], sure: 90 },
  tv2: { oda: 0.002, tv: 0.02, soru: [25], sure: 90 },
  tv5: { oda: 0.002, tv: 0.05, soru: [25], sure: 90 },
  tv2b: { oda: 0.002, tv: 0.02, soru: [45], sure: 90, kulaklik: true },
  tv05b: { oda: 0.002, tv: 0.005, soru: [45], sure: 90, kulaklik: true },
  tv1b: { oda: 0.002, tv: 0.01, soru: [45], sure: 90, kulaklik: true },
  sessizb: { oda: 0.002, soru: [45], sure: 90, kulaklik: true },
};

// ---------- ses ----------
const pcm = (ad) => {
  const b = readFileSync(new URL(ad, import.meta.url));
  return Float32Array.from(new Int16Array(b.buffer, b.byteOffset, b.byteLength >> 1), (v) => v / 32768);
};
const rms = (x) => Math.sqrt(x.reduce((t, v) => t + v * v, 0) / (x.length || 1));
const duzeyle = (x, hedef) => {
  const k = hedef / (rms(x) || 1);
  return x.map((v) => v * k);
};
/** Tekrarlanabilir rastgele sayı (mulberry32): iki denemede aynı uğultu. */
const rastgele = (t) => () => {
  t = (t + 0x6d2b79f5) | 0;
  let r = Math.imul(t ^ (t >>> 15), 1 | t);
  r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
  return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
};
function ugultu(sn, hedef) {
  const r = rastgele(7), y = new Float32Array(sn * HZ);
  let pes = 0;
  for (let i = 0; i < y.length; i++) {
    const w = r() * 2 - 1;
    pes += (w - pes) * 0.12;
    y[i] = pes * 1.5 + w * 0.12;
  }
  return duzeyle(y, hedef);
}
const pcmB64 = (x) => {
  const b = Buffer.alloc(x.length * 2);
  for (let i = 0; i < x.length; i++) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, x[i])) * 32767), i * 2);
  return b.toString("base64");
};
const TV = duzeyle(pcm("girdi/ses/haber-en.pcm"), 1), SORU = duzeyle(pcm("girdi/ses/soru-en.pcm"), 0.1);

const BAGLAM = `Numbers (calculated by the app):
Life Path 7, Birthday 3. Expression 5, Soul Urge 9, Personality 5 (from their full birth name).
Personal year 3 (2026), personal month 6, personal day 1 (today).
Name: Ava
Western: Sun 28° Leo H12, Moon 3° Pisces H7, Mercury 6° Virgo H12, Venus 12° Libra H2, Mars 2° Cancer H11; Ascendant 14° Virgo.
Numerology: Life Path 7, Birthday 3, Expression 5, Soul Urge 9.`;

// ---------- bir okuma ----------
export function okuma(ad, s) {
  return new Promise((coz) => {
    const q = new URLSearchParams({
      cihaz: "gurultu-" + Math.random().toString(36).slice(2, 12) + Math.random().toString(36).slice(2, 12),
      tur: "sayi", rehber: "selene", devam: "0", platform: "oztest", surum: "1.0.0", dil: "en", baglam: BAGLAM,
    });
    const ws = new WebSocket(`${SUNUCU}/api/canli?${q}`);
    const cizelge = [], sayac = {}, soruSonu = [];
    const ses = ugultu(s.sure + 2, s.oda || 1e-6);
    if (s.tv) for (let i = 0; i < ses.length; i++) ses[i] += TV[i % TV.length] * s.tv;
    const sorulacak = [...s.soru];
    let soru = -1, yanitBekle = 0; // süren sorunun yeri; son sorunun bittiği an
    let t0 = 0, z = 0, n = 0, calmaBitis = 0, altyazi = "", sonSoz = "", ilkSes = true, durdu = null, sesli = 0, bitti = false;
    const bolum = []; // ekrana gelen bölümler: sesli söylendi mi
    const kapi = s.kapi && kapiKodu()(4000, 1.5);
    let istendi = true; // rehberin son sözünden sonra yeni söz istendi mi
    const an = (t = Date.now()) => ((t - t0) / 1000).toFixed(1);
    const yaz = (x) => cizelge.push(`${an()} ${x}`);
    const gonder = (x) => ws.readyState === 1 && ws.send(JSON.stringify(x));
    const bit = () => {
      if (bitti) return;
      bitti = true;
      clearInterval(z);
      if (altyazi) yaz(`"${altyazi.trim()}"`);
      coz({ ad, ...s, cizelge, sayac, soruSonu, sorulmayan: sorulacak.length, yanitsiz: !!yanitBekle, sesli: +sesli.toFixed(1), bolum, durdu });
    };
    ws.onmessage = (e) => {
      const x = JSON.parse(e.data);
      sayac[x.type] = (sayac[x.type] || 0) + 1;
      if (x.type === "mantia.hazir") {
        t0 = Date.now();
        kapi && kapi.iste(t0);
        z = setInterval(() => {
          if (kapi && !istendi && Date.now() > calmaBitis + 500) kapi.iste(Date.now()), (istendi = true);
          // Zamanlayıcı kayarsa geride kalan parçalar da gider: ses gerçek zamanlı akar.
          while (n * 100 <= Date.now() - t0) {
            if (n * 100 >= s.sure * 1000) {
              gonder({ type: "bitir" });
              setTimeout(() => ws.close(), 300);
              return bit();
            }
            const p = ses.subarray(n * PARCA, (n + 1) * PARCA);
            if (soru < 0 && n / 10 >= sorulacak[0] && (s.kulaklik || Date.now() > calmaBitis + (/[?？]["”»'’\s]*$/.test(sonSoz) ? 600 : 3000))) {
              sorulacak.shift();
              soru = 0;
              yaz("SORU");
            }
            if (soru >= 0) {
              for (let i = 0; i < p.length; i++) p[i] += SORU[soru + i] || 0;
              soru += PARCA;
              if (soru >= SORU.length) {
                soru = -1;
                yanitBekle = Date.now();
                yaz("SORU bitti");
              }
            }
            n++;
            // Telefon hoparlöründe rehber konuşurken ve sesi bittikten 0,35 sn sonrasına dek mikrofon gitmez (motor.svelte.ts).
            if (Date.now() < calmaBitis + 350 && calmaBitis && !s.kulaklik) continue;
            for (const d of kapi ? kapi.parca(pcmB64(p), Date.now()) : [pcmB64(p)]) gonder({ type: "ses", d }), (sayac.ses = (sayac.ses || 0) + 1);
          }
        }, 50);
      } else if (x.type === "response.created") {
        yaz("yanıt");
        ilkSes = true;
      } else if (x.type === "response.output_audio.delta" && x.delta) {
        const sn = (x.delta.length * 0.75) / 48000;
        kapi && kapi.calar(sn * 1000, Date.now());
        sesli += sn;
        calmaBitis = Math.max(calmaBitis, Date.now()) + sn * 1000;
        if (ilkSes) yaz("ses");
        if (ilkSes && yanitBekle) soruSonu.push(+((Date.now() - yanitBekle) / 1000).toFixed(1)), (yanitBekle = 0);
        ilkSes = false;
        if (bolum.length) bolum.at(-1).sn += sn;
      } else if (x.type === "mantia.altyazi") altyazi += x.d;
      else if (x.type === "mantia.yorum") {
        if (x.an === "bolum") bolum.push({ t: +an(), tip: x.tip, sn: 0 });
        yaz(`yorum ${x.an}${x.tip ? " " + x.tip : ""}${x.baslik ? ` "${x.baslik}"` : ""}`);
      } else if (x.type === "response.done") {
        kapi && kapi.bitti();
        istendi = false;
        if (altyazi) yaz(`"${altyazi.trim()}"`);
        sonSoz = altyazi || sonSoz;
        altyazi = "";
        yaz(`bitti${x.status && x.status !== "completed" ? " " + x.status : ""} (çalma ${((calmaBitis - Date.now()) / 1000).toFixed(1)})`);
      } else if (x.type === "mantia.arac") yaz(`araç ${x.ad}`);
      else if (x.type === "speech_started") {
        yaz("söz başladı");
        kapi && kapi.kesildi();
        if (s.kulaklik) calmaBitis = 0; // uygulama kulaklıkta rehberi susturur
      } else if (x.type === "mantia.durdu") (durdu = x.kod), yaz(`durdu ${x.kod}`);
      else if (x.type === "error") yaz(`hata ${JSON.stringify(x).slice(0, 160)}`);
    };
    ws.onerror = () => t0 && yaz("bağlantı hatası");
    ws.onclose = () => (t0 ? bit() : coz({ ad, ...s, cizelge: ["bağlanmadı" + (durdu ? " " + durdu : "")], sayac, soruSonu, sesli: 0, bolum, durdu }));
    setTimeout(() => !t0 && ws.close(), 25000);
  });
}

const istenen = (process.argv[2] || "").split(",").filter(Boolean);
const liste = (istenen.length ? istenen : Object.keys(SENARYO)).filter((ad) => SENARYO[ad.replace("+", "")]).map((ad) => [ad, { ...SENARYO[ad.replace("+", "")], kapi: ad.endsWith("+") }]);
const sonuclar = [];
for (let i = 0; i < liste.length; i += 3) sonuclar.push(...(await Promise.all(liste.slice(i, i + 3).map(([ad, s]) => okuma(ad, s)))));
for (const r of sonuclar) {
  const ilk = r.cizelge.find((c) => c.endsWith(" ses"));
  const sesliBolum = r.bolum.filter((b) => b.sn > 1).length;
  console.log(`\n== ${r.ad} (${r.tv ? `televizyon ${r.tv}` : `oda ${r.oda}`}${r.kulaklik ? ", kulaklık" : ""})`);
  console.log(`   ilk ses ${ilk ? ilk.split(" ")[0] + " sn" : "YOK"}; rehber ${r.sesli} sn konuştu; bölüm ${r.bolum.length}, sesli ${sesliBolum}; soruya yanıt ${r.sorulmayan ? "sorulamadı" : r.yanitsiz || !r.soruSonu.length ? "YOK" : r.soruSonu.map((x) => x + " sn").join(", ")}; söz başladı ${r.sayac.speech_started || 0}; ses ${r.sayac.ses || 0} parça`);
  for (const c of r.cizelge) console.log("   " + c);
}
