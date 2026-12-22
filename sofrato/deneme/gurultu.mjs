// Gürültülü mutfakta canlı şef: gerçek sunucu ve gerçek modelle, uygulamanın yolladığı gibi 100 ms'lik ses ve kareler gider.
// Sorular: davlumbaz ya da kızartma sesi sürerken şef dönüşte konuşuyor mu, soruya ne kadar sürede yanıt veriyor?
// GitHub'da koşar (.github/workflows/sofrato-canli-deneme.yml); her senaryo canlı şeften ~1 dakika harcar (~4 sent).
//   node sofrato/deneme/gurultu.mjs [senaryo,senaryo...]      hepsi: SENARYO
//   SUNUCU=ws://127.0.0.1:8787 node sofrato/deneme/gurultu.mjs   yerel sunucu
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const SUNUCU = process.env.SUNUCU || "wss://sofrato.vardan.systems";
const yol = (ad) => new URL(ad, import.meta.url);
const HZ = 16000, PARCA = 1600; // 100 ms

/** Senaryolar. gurultu: sürekli sesin düzeyi (rms, 0-1). tv: arkada hiç susmayan konuşmanın düzeyi. soru: kullanıcının sorusunun,
 *  bak: "Tencereme bak" düğmesinin saniyeleri. kapi: sunucunun mikrofon kapısı burada çalışır (yayından önce denemek için).
 *  ara: televizyondaki konuşma cümle aralarında bu kadar saniye susar (şef televizyona yanıt veriyor mu?). not: şefe
 *  "arkadaki konuşma sana değil" denir (hafıza notu yolundan; talimata girmeden önce denemek için).
 *  kulaklik: şef konuşurken de mikrofon gider; kapikes'te kullanıcı 5. saniyede şefin sözünü keser. */
export const SENARYO = {
  sessiz: { gurultu: 0, soru: [16], sure: 34 },
  davlumbaz3: { gurultu: 0.03, soru: [16], sure: 40 },
  davlumbaz6: { gurultu: 0.06, soru: [16], sure: 40 },
  davlumbaz6b: { gurultu: 0.06, soru: [16], sure: 40, kulaklik: true },
  kizartma6: { gurultu: 0.06, tur: "kizartma", soru: [16], sure: 40 },
  kizartma6b: { gurultu: 0.06, tur: "kizartma", soru: [16], sure: 40, kulaklik: true },
  tv2: { tv: 0.02, soru: [16], bak: [28], sure: 40 },
  tv5: { tv: 0.05, soru: [16], bak: [28], sure: 40 },
  tv10: { tv: 0.1, soru: [16], bak: [28], sure: 40 },
  tv5b: { tv: 0.05, soru: [16], bak: [28], sure: 40, kulaklik: true },
  kapisessiz: { gurultu: 0, soru: [16], bak: [30], sure: 42, kapi: true },
  kapidavlumbaz6: { gurultu: 0.06, soru: [16], bak: [30], sure: 42, kapi: true },
  kapitv2: { tv: 0.02, soru: [16], bak: [30], sure: 42, kapi: true },
  kapitv5: { tv: 0.05, soru: [16], bak: [30], sure: 42, kapi: true },
  kapitv5b: { tv: 0.05, soru: [16], bak: [30], sure: 42, kapi: true, kulaklik: true },
  kapitv10: { tv: 0.1, soru: [16], bak: [30], sure: 42, kapi: true },
  kapidavlumbaz6b: { gurultu: 0.06, soru: [16], bak: [30], sure: 42, kapi: true, kulaklik: true },
  tvara: { tv: 0.04, ara: 1.3, soru: [44], sure: 54 },
  tvaranot: { tv: 0.04, ara: 1.3, soru: [44], sure: 54, not: true },
  kapitvara: { tv: 0.04, ara: 1.3, soru: [44], sure: 54, kapi: true },
  kapitvaranot: { tv: 0.04, ara: 1.3, soru: [44], sure: 54, kapi: true, not: true },
  kapikes: { tv: 0.03, soru: [5, 20], bak: [32], sure: 44, kapi: true, kulaklik: true },
};

// ---------- ses ----------
const pcm = (ad) => {
  const b = readFileSync(yol(ad));
  return Float32Array.from(new Int16Array(b.buffer, b.byteOffset, b.byteLength >> 1), (v) => v / 32768);
};
const rms = (x) => Math.sqrt(x.reduce((t, v) => t + v * v, 0) / (x.length || 1));
const duzeyle = (x, hedef) => {
  const k = hedef / (rms(x) || 1);
  return x.map((v) => v * k);
};
/** Tekrarlanabilir rastgele sayı (mulberry32): iki denemede aynı gürültü. */
const rastgele = (t) => () => {
  t = (t + 0x6d2b79f5) | 0;
  let r = Math.imul(t ^ (t >>> 15), 1 | t);
  r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
  return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
};
/** davlumbaz: pes, düz uğultu. kizartma: tiz cızırtı, üstünde rastgele çıtırtı. */
function gurultu(tur, sn, hedef) {
  const r = rastgele(7), n = sn * HZ, y = new Float32Array(n);
  let pes = 0, tiz = 0, citir = 0;
  for (let i = 0; i < n; i++) {
    const w = r() * 2 - 1;
    pes += (w - pes) * 0.12;
    tiz = w - pes;
    if (tur === "kizartma") {
      if (r() < 0.0015) citir = 1;
      citir *= 0.985;
      y[i] = tiz * (0.6 + 1.6 * citir);
    } else y[i] = pes * 1.5 + w * 0.12 + 0.08 * Math.sin((2 * Math.PI * 100 * i) / HZ) + 0.05 * Math.sin((2 * Math.PI * 200 * i) / HZ);
  }
  return duzeyle(y, hedef);
}
const pcmB64 = (x) => {
  const b = Buffer.alloc(x.length * 2);
  for (let i = 0; i < x.length; i++) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, x[i])) * 32767), i * 2);
  return b.toString("base64");
};

// Kapının kendisi (sunucu/worker.js): deneme yayındakiyle aynı kodu kullanır.
const sunucuKodu = readFileSync(yol("../sunucu/worker.js"), "utf8");
const bas = sunucuKodu.indexOf("const SESSIZ_PARCA"), son = sunucuKodu.indexOf("// ---------- Uzun pişirme denemesi");
const mikrofonKapisi = new Function(sunucuKodu.slice(bas, son) + "return mikrofonKapisi;")();

const SORU = duzeyle(pcm("sesler/soru-tr.pcm"), 0.1);
const TV = duzeyle(pcm("sesler/haber-tr.pcm"), 0.1);
const NOT = "Mutfakta televizyon açık olabilir ya da başkaları konuşabilir. Bu konuşmalar sana değil: yanıt verme, yorum yapma, anladığını söyleme; hiçbir şey söylemeden bekle. Yemekle ilgili ya da sana söylenen söze yanıt ver; emin değilsen yanıt ver.";
/** Cümle aralarına sn kadar sessizlik koyar: en az 3,5 saniyede bir, konuşmanın kısıldığı ilk yerde. */
function aralikli(x, sn) {
  const parcalar = [];
  let bas = 0;
  for (let i = PARCA; i + PARCA <= x.length; i += PARCA)
    if (i - bas >= 3.5 * HZ && rms(x.subarray(i, i + PARCA)) < 0.03) {
      parcalar.push(x.subarray(bas, i), new Float32Array(sn * HZ));
      bas = i;
    }
  parcalar.push(x.subarray(bas), new Float32Array(sn * HZ));
  const y = new Float32Array(parcalar.reduce((t, p) => t + p.length, 0));
  parcalar.reduce((t, p) => (y.set(p, t), t + p.length), 0);
  return y;
}
const KARE = readFileSync(yol("kareler/mutfak-menemen-640.jpg")).toString("base64");

// ---------- bir ders ----------
export function ders(ad, s) {
  return new Promise((coz) => {
    const q = new URLSearchParams({
      cihaz: "gurultu-" + Math.random().toString(36).slice(2, 12) + Math.random().toString(36).slice(2, 12),
      tarif: "menemen", adim: String(s.adim ?? 2), devam: "1", dondu: "0", platform: "oztest", surum: "1.0.0", dil: s.dil || "tr", olcu: "metrik", sef: "ada", gosterim: "1",
      ...(s.not ? { hafiza: NOT } : {}),
    });
    const ws = new WebSocket(`${SUNUCU}/api/canli?${q}`, { headers: { Origin: "https://localhost" } });
    const cizelge = [], sayac = {}, soruSonu = [];
    const ses = gurultu(s.tur || "davlumbaz", s.sure + 2, s.gurultu || 1e-6);
    const tv = s.ara ? aralikli(TV, s.ara) : TV;
    if (s.tv) for (let i = 0; i < ses.length; i++) ses[i] += tv[i % tv.length] * (s.tv / 0.1);
    for (const sn of s.soru) {
      SORU.forEach((v, i) => (ses[sn * HZ + i] += v));
      soruSonu.push(sn * 1000 + (SORU.length / HZ) * 1000);
    }
    let t0 = 0, z = 0, n = 0, calmaBitis = 0, altyazi = "", ilkSes = true, taban = 0.01, sonKonusma = 0, sonKare = 0, giden = 0, durdu = null, sesli = 0;
    const kapi = s.kapi ? mikrofonKapisi(4000, 2.5) : null;
    const baklar = [...(s.bak || [])];
    const an = () => ((Date.now() - t0) / 1000).toFixed(1);
    const yaz = (x) => cizelge.push(`${an()} ${x}`);
    const gonder = (x) => ws.readyState === 1 && ws.send(JSON.stringify(x));
    const bit = () => {
      clearInterval(z);
      if (altyazi) yaz(`"${altyazi.trim()}"`);
      coz({ ad, ...s, cizelge, sayac, soruSonu, sesli: +sesli.toFixed(1), durdu });
    };
    ws.onmessage = (e) => {
      const x = JSON.parse(e.data);
      sayac[x.type] = (sayac[x.type] || 0) + 1;
      if (x.type === "sofrato.hazir") {
        t0 = Date.now();
        kapi?.iste(t0);
        z = setInterval(() => {
          // Zamanlayıcı kayarsa geride kalan parçalar da gider: ses gerçek zamanlı akar.
          while (n * 100 <= Date.now() - t0) {
            if (n * 100 >= s.sure * 1000) {
              gonder({ type: "bitir" });
              ws.close();
              return bit();
            }
            const p = ses.subarray(n * PARCA, (n + 1) * PARCA), r = rms(p), t = n * 100;
            n++;
            // Uygulamadaki ölçüt (motor.svelte.ts, 1.0.0): eşiği aşan ses "konuşma" sayılır, taban yalnız sessizken öğrenilir.
            if (r > Math.max(0.018, taban * 3)) sonKonusma = t;
            else taban = taban * 0.97 + r * 0.03;
            if (t - sonKare >= (t - sonKonusma < 2500 ? 1000 : 4000) || !sonKare) {
              sonKare = t || 1;
              sayac.kare = (sayac.kare || 0) + 1;
              if (!(kapi?.gurultulu(Date.now()) && Date.now() - giden < 3500)) {
                giden = Date.now();
                gonder({ type: "kare", d: KARE });
                sayac.giden = (sayac.giden || 0) + 1;
              }
            }
            if (baklar.length && t >= baklar[0] * 1000) {
              baklar.shift();
              yaz("Tencereme bak");
              gonder({ type: "kontrol" });
              kapi?.iste(Date.now());
            }
            if (Date.now() < calmaBitis && !s.kulaklik) continue;
            for (const d of kapi ? kapi.parca(pcmB64(p), Date.now()) : [pcmB64(p)]) gonder({ type: "ses", d });
            sayac.ses = (sayac.ses || 0) + 1;
          }
        }, 50);
      } else if (x.type === "response.created") {
        yaz("yanıt");
        ilkSes = true;
      } else if (x.type === "response.output_audio.delta" && x.delta) {
        const sn = (x.delta.length * 0.75) / 48000;
        sesli += sn;
        calmaBitis = Math.max(calmaBitis, Date.now()) + sn * 1000;
        kapi?.calar(sn * 1000, Date.now());
        if (ilkSes) yaz("ses");
        ilkSes = false;
      } else if (x.type === "sofrato.altyazi") altyazi += x.d;
      else if (x.type === "response.done") {
        if (altyazi) yaz(`"${altyazi.trim()}"`);
        altyazi = "";
        yaz(`bitti${x.status && x.status !== "completed" ? " " + x.status : ""} (çalma ${((calmaBitis - Date.now()) / 1000).toFixed(1)})`);
        kapi?.bitti();
      } else if (x.type === "sofrato.arac") {
        kapi?.iste(Date.now()); // sunucu aracın sonucunu verdi: sözün devamı bekleniyor
        yaz(`araç ${x.ad}`);
      }
      else if (x.type === "speech_started") {
        yaz("söz başladı");
        kapi?.kesildi();
        if (s.kulaklik) calmaBitis = 0; // uygulama kulaklıkta şefi susturur
      }
      else if (x.type === "sofrato.durdu") (durdu = x.kod), yaz(`durdu ${x.kod}`);
      else if (x.type === "sofrato.hata" || x.type === "error") yaz(`hata ${JSON.stringify(x).slice(0, 160)}`);
    };
    ws.onerror = () => yaz("bağlantı hatası");
    ws.onclose = () => t0 && !durdu && bit();
    setTimeout(() => !t0 && coz({ ad, ...s, cizelge: ["hazır gelmedi"], sayac, soruSonu, durdu }), 25000);
  });
}

const istenen = (process.argv[2] || "").split(",").filter(Boolean);
const dogrudan = process.argv[1] === fileURLToPath(import.meta.url); // değilse başka bir deneme yalnız ders'i kullanıyor
const liste = dogrudan ? (istenen.length ? istenen : Object.keys(SENARYO)).filter((ad) => SENARYO[ad]).map((ad) => [ad, SENARYO[ad]]) : [];
const sonuclar = [];
for (let i = 0; i < liste.length; i += 3) sonuclar.push(...(await Promise.all(liste.slice(i, i + 3).map(([ad, s]) => ders(ad, s)))));
for (const r of sonuclar) {
  const soru = r.soruSonu.map((t) => (t / 1000).toFixed(1)).join(", ");
  console.log(`\n== ${r.ad} (${r.tv ? `televizyon ${r.tv}${r.ara ? ` aralıklı` : ""}${r.not ? ", notlu" : ""}` : `gürültü ${r.gurultu}${r.tur ? " " + r.tur : ""}`}${r.kapi ? ", mikrofon kapısı" : ""}${r.kulaklik ? ", kulaklık" : ""}; soru ${soru}. saniyede bitti)`);
  console.log(`   şef ${r.sesli} sn konuştu, ses ${r.sayac.ses || 0} parça, kare ${r.sayac.giden || 0}/${r.sayac.kare || 0}, yanıt ${r.sayac["response.created"] || 0}`);
  for (const c of r.cizelge) console.log("   " + c);
}
