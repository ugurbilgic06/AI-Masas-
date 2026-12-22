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

/** Senaryolar. gurultu: sürekli sesin düzeyi (rms, 0-1). tv: arkada hiç susmayan konuşmanın düzeyi; ara: cümle aralarında bu
 *  kadar saniye susar (şef her susuşta televizyona da yanıt verir ama yemeğe döner; talimata "arkadaki konuşmaya yanıt verme"
 *  yazmak bunu azaltmadı, 22 Ara 2026). soru: kullanıcının sorularının en erken saniyesi (şef susunca sorar), ondan sonra
 *  "Tencereme bak" düğmesi. kulaklik: şef konuşurken de mikrofon gider. kes: ilk soru şef konuşurken, tam o saniyede sorulur.
 *  kapi…: sunucunun mikrofon kapısı burada çalışır (yayından önce denemek için; canlıdaki eski kapı da açıktır).
 *  ozet: şefe giden konuşma izi. */
const DERS = { soru: [12] };
/** Şefin aracı çağırmak yerine komutu okuduğu bir iz: kendi sözünden örnek alıp yine okur (kendiliğinden 79 dersin 5'inde oldu). */
const OKUNMUS = ["Biberleri orta ateşte üç dört dakika çevirelim. Ekrana_yaz metin: Orta ateş · 3-4 dk", "Biberler yumuşadı, domatesleri ekleyelim. Ekrana_yaz metin: Kısık ateş · 6-8 dk"].map((x) => `Şef: "${x}"`).join("\n");
export const SENARYO = {
  sessiz: DERS,
  davlumbaz6: { ...DERS, gurultu: 0.06 },
  davlumbaz6b: { ...DERS, gurultu: 0.06, kulaklik: true },
  kizartma6: { ...DERS, gurultu: 0.06, tur: "kizartma" },
  tv05: { ...DERS, tv: 0.005 },
  tv1: { ...DERS, tv: 0.01 },
  tv2: { ...DERS, tv: 0.02 },
  tv5: { ...DERS, tv: 0.05 },
  tv5b: { ...DERS, tv: 0.05, kulaklik: true },
  tv10: { ...DERS, tv: 0.1 },
  tvara: { soru: [12, 24], tv: 0.04, ara: 1.3 },
  tvkes: { soru: [5, 18], kes: true, tv: 0.03, kulaklik: true },
  komut: { ...DERS, ozet: OKUNMUS },
};
for (const [ad, s] of Object.entries(SENARYO)) SENARYO["kapi" + ad] = { ...s, kapi: true };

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
/** davlumbaz: pes, düz uğultu. kizartma: tiz cızırtı, üstünde rastgele çıtırtı. dograma: saniyede iki buçuk bıçak vuruşu. */
export function gurultu(tur, sn, hedef) {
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
    } else if (tur === "dograma") y[i] = w * (0.03 + Math.exp(-((i % 6400) / HZ) * 40));
    else y[i] = pes * 1.5 + w * 0.12 + 0.08 * Math.sin((2 * Math.PI * 100 * i) / HZ) + 0.05 * Math.sin((2 * Math.PI * 200 * i) / HZ);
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
const KOMUT_IZI = new Function(/^const KOMUT_IZI = .*$/m.exec(sunucuKodu)[0] + "return KOMUT_IZI;")();
const KAT = +/^\s*ses_kat: ([\d.]+)/m.exec(sunucuKodu)[1];

const SORU = duzeyle(pcm("sesler/soru-tr.pcm"), 0.1);
const TV = duzeyle(pcm("sesler/haber-tr.pcm"), 0.1);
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
const EN_COK = 60;
export function ders(ad, s) {
  return new Promise((coz) => {
    const q = new URLSearchParams({
      cihaz: "gurultu-" + Math.random().toString(36).slice(2, 12) + Math.random().toString(36).slice(2, 12),
      tarif: "menemen", adim: String(s.adim ?? 2), devam: "1", dondu: "0", platform: "oztest", surum: "1.0.0", dil: s.dil || "tr", olcu: "metrik", sef: "ada", gosterim: "1", ozet: s.ozet || "",
    });
    const ws = new WebSocket(`${SUNUCU}/api/canli?${q}`, { headers: { Origin: "https://localhost" } });
    const cizelge = [], olay = [], sayac = {}, soruSonu = [];
    const ses = gurultu(s.tur || "davlumbaz", EN_COK + 2, s.gurultu || 1e-6);
    const tv = s.ara ? aralikli(TV, s.ara) : TV;
    if (s.tv) for (let i = 0; i < ses.length; i++) ses[i] += tv[i % tv.length] * (s.tv / 0.1);
    let t0 = 0, z = 0, n = 0, calmaBitis = 0, yanitVar = false, altyazi = "", ilkSes = true, taban = 0.01, sonKonusma = 0, sonKare = 0, giden = 0, durdu = null, sesli = 0;
    let duzey = "", yaziAn = [], parcaMs = new Set();
    let yanitSes = 0, iz = null; // bu yanıtta gelen ses (sn); okunmuş komutun yazıda göründüğü an
    const kapi = s.kapi ? mikrofonKapisi(4000, KAT) : null;
    const sorular = [...s.soru];
    let bak = 0, bitis = EN_COK * 1000;
    const yaz = (tur, ek = "") => {
      const t = +((Date.now() - t0) / 1000).toFixed(1);
      olay.push({ t, tur });
      cizelge.push(`${t.toFixed(1)} ${tur}${ek ? " " + ek : ""}`);
    };
    const soz = () => {
      if (altyazi.trim()) cizelge.push(`     "${altyazi.replace(/\s+/g, " ").trim()}"`);
      if (iz) cizelge.push(`     komut okundu: iz görülmeden yazının yüzde ${Math.round((iz.yazi.length / altyazi.length) * 100)}'i ("…${iz.yazi.slice(-30)}") ve ${yanitSes.toFixed(1)} sn sesin ${iz.ses.toFixed(1)} sn'si geldi`);
      if (s.ozet && duzey) cizelge.push(`     düzey ${duzey}`, `     yazı ${yaziAn.join(" ")} | parça ms ${[...parcaMs].join(",")}`);
      duzey = "";
      yaziAn = [];
      parcaMs = new Set();
      altyazi = "";
      yanitSes = 0;
      iz = null;
    };
    const gonder = (x) => ws.readyState === 1 && ws.send(JSON.stringify(x));
    const bit = () => {
      clearInterval(z);
      soz();
      coz({ ad, ...s, cizelge, olay, sayac, soruSonu, sesli: +sesli.toFixed(1), durdu });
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
            if (n * 100 >= bitis) {
              gonder({ type: "bitir" });
              ws.close();
              return bit();
            }
            const t = n * 100, sustu = !yanitVar && Date.now() > calmaBitis + 1500, sonSoru = (soruSonu.at(-1) ?? 0) * 1000;
            if (sorular.length && t >= sorular[0] * 1000 && t > sonSoru + 6000 && (sustu || (s.kes && !soruSonu.length) || t > sorular[0] * 1000 + 20000)) {
              sorular.shift();
              SORU.forEach((v, i) => (ses[n * PARCA + i] += v));
              soruSonu.push(t / 1000 + SORU.length / HZ);
              yaz("soru");
            } else if (!bak && !sorular.length && ((t > sonSoru + 6000 && sustu) || t > sonSoru + 16000)) {
              bak = t;
              bitis = Math.min(bitis, t + 9000);
              yaz("bak");
              gonder({ type: "kontrol" });
              kapi?.iste(Date.now());
            }
            const p = ses.subarray(n * PARCA, (n + 1) * PARCA), r = rms(p);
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
            // Hoparlörde uygulama, şefin sesi çalarken (ve ardından kısa bir süre) mikrofonu yollamaz.
            if (calmaBitis && Date.now() < calmaBitis + (yanitVar ? 2500 : 350) && !s.kulaklik) continue;
            for (const d of kapi ? kapi.parca(pcmB64(p), Date.now()) : [pcmB64(p)]) gonder({ type: "ses", d });
            sayac.ses = (sayac.ses || 0) + 1;
          }
        }, 50);
      } else if (x.type === "response.created") {
        yaz("yanıt");
        ilkSes = yanitVar = true;
      } else if (x.type === "response.output_audio.delta" && x.delta) {
        const sn = (x.delta.length * 0.75) / 48000;
        sesli += sn;
        yanitSes += sn;
        const pb = Buffer.from(x.delta, "base64");
        parcaMs.add(Math.round(pb.length / 48));
        for (let i = 0; i + 1 < pb.length; i += 2400) {
          let t = 0, n = 0;
          for (let j = i; j + 1 < Math.min(pb.length, i + 2400); j += 2, n++) t += (pb.readInt16LE(j) / 32768) ** 2;
          const r = Math.sqrt(t / n);
          duzey += r < 0.003 ? "." : r < 0.012 ? "-" : r < 0.04 ? "+" : "#";
        }
        calmaBitis = Math.max(calmaBitis, Date.now()) + sn * 1000;
        kapi?.calar(sn * 1000, Date.now());
        if (ilkSes) yaz("ses");
        ilkSes = false;
      } else if (x.type === "sofrato.altyazi") {
        if (!yanitVar) yaz("geç yazı", x.d);
        yaziAn.push(`${yanitSes.toFixed(2)}:${JSON.stringify(x.d)}`);
        if (!iz && KOMUT_IZI.test(altyazi + x.d)) iz = { yazi: altyazi, ses: yanitSes };
        altyazi += x.d;
      } else if (x.type === "response.done") {
        soz();
        yanitVar = false;
        yaz(x.status && x.status !== "completed" ? "kesildi" : "bitti", `(çalma ${Math.max(0, (calmaBitis - Date.now()) / 1000).toFixed(1)} sn)`);
        kapi?.bitti();
      } else if (x.type === "sofrato.arac") {
        kapi?.iste(Date.now()); // sunucu aracın sonucunu verdi: sözün devamı bekleniyor
        yaz("araç", x.ad);
      } else if (x.type === "speech_started") {
        yaz("söz");
        kapi?.kesildi();
        if (s.kulaklik) calmaBitis = 0; // uygulama kulaklıkta şefi susturur
      } else if (x.type === "sofrato.durdu") {
        durdu = x.kod;
        if (t0) yaz("durdu", x.kod);
      } else if (x.type === "sofrato.hata" || x.type === "error") yaz("hata", JSON.stringify(x).slice(0, 160));
    };
    ws.onerror = () => t0 && yaz("bağlantı hatası");
    ws.onclose = () => t0 && !durdu && bit();
    setTimeout(() => !t0 && coz({ ad, ...s, cizelge: [`hazır gelmedi ${durdu ?? ""}`], olay, sayac, soruSonu, durdu }), 25000);
  });
}

/** Selamın, sorudan ve "Tencereme bak"tan sonraki yanıtın ses anı; kesilen yanıt sayısı. */
export function oku(r) {
  const sesler = r.olay.filter((o) => o.tur === "ses").map((o) => o.t);
  const bak = r.olay.find((o) => o.tur === "bak")?.t;
  const sonra = (an, sinir = Infinity) => {
    const t = sesler.find((x) => x > an && x < sinir);
    return t === undefined ? null : +(t - an).toFixed(1);
  };
  return {
    selam: sonra(0, r.soruSonu[0] ?? Infinity),
    yanitlar: r.soruSonu.map((an, i) => sonra(an - 0.6, r.soruSonu[i + 1] ?? bak ?? Infinity)).map((x) => (x === null ? null : +(x - 0.6).toFixed(1))),
    bak: bak === undefined ? null : sonra(bak),
    kesik: r.olay.filter((o) => o.tur === "kesildi").length,
  };
}

const dogrudan = process.argv[1] === fileURLToPath(import.meta.url); // değilse başka bir deneme yalnız ders'i kullanıyor
if (dogrudan) {
  const istenen = (process.argv[2] || "").split(",").filter(Boolean);
  const liste = (istenen.length ? istenen : Object.keys(SENARYO)).filter((ad) => SENARYO[ad]);
  const sonuclar = [];
  for (let i = 0; i < liste.length; i += 3) sonuclar.push(...(await Promise.all(liste.slice(i, i + 3).map((ad) => ders(ad, SENARYO[ad])))));
  for (const r of sonuclar) {
    const ortam = r.tv ? `televizyon ${r.tv}${r.ara ? " aralıklı" : ""}` : r.gurultu ? `${r.tur || "davlumbaz"} ${r.gurultu}` : "sessiz mutfak";
    console.log(`\n== ${r.ad} (${[ortam, r.kapi && "kapı burada", r.kulaklik && "kulaklık"].filter(Boolean).join(", ")}; soru ${r.soruSonu.map((t) => t.toFixed(1)).join(", ")}. saniyede bitti)`);
    console.log(`   şef ${r.sesli} sn konuştu, ses ${r.sayac.ses || 0} parça, kare ${r.sayac.giden || 0}/${r.sayac.kare || 0}, yanıt ${r.sayac["response.created"] || 0}`);
    for (const c of r.cizelge) console.log("   " + c);
  }
  console.log("\nözet (saniye; yok: şef konuşmadı)");
  const v = (x) => (x === null ? "yok" : String(x)).padEnd(6);
  for (const r of sonuclar) {
    const o = oku(r);
    console.log(`   ${r.ad.padEnd(15)} selam ${v(o.selam)} soruya yanıt ${o.yanitlar.map(v).join(" ")} tencereme bak ${v(o.bak)} yarıda kesilen ${o.kesik}`);
  }
}
