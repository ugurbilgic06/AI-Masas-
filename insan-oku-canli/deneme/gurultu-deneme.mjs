// Arkada televizyon ya da uğultu varken koç: canlı sunucu ve gerçek modelle, sayfanın yolladığı gibi 100 ms'lik ses ve
// 2 saniyede bir kare gider. Koç kaç saniyede selam veriyor, kullanıcı susunca kaç saniyede yanıt veriyor?
// GitHub'da koşar (.github/workflows/insan-oku-canli-gurultu.yml); her senaryo koçtan yaklaşık bir dakika harcar (~5 sent).
//   node insan-oku-canli/deneme/gurultu-deneme.mjs [senaryo,senaryo...]     boş: hepsi
//   SUNUCU=ws://127.0.0.1:8787 node insan-oku-canli/deneme/gurultu-deneme.mjs   yerel sunucu
//   SES=klasor node … "sessiz*6"   aynı senaryo altı kez; koçun her yanıtı klasöre wav olarak yazılır, ses-yazi.py onları
//                                 yazıya çevirir (koç araç komutunu sesli okuyor mu?)
// Oturumlar canlı D1'e cihaz "oztest-gurul…", platform "oztest" diye yazılır (panelde sayılmaz); iş bitince silinir.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const SUNUCU = process.env.SUNUCU || "wss://canli.insanoku.com";
const yol = (ad) => new URL(ad, import.meta.url);
const HZ = 16000, PARCA = 1600; // 100 ms
const SOZ_DUZEYI = 0.1; // kullanıcının sesi (rms)
const BEKLE_SN = 20; // koçtan söz en çok bu kadar beklenir

/** tv: arkada hiç susmayan konuşmanın düzeyi (rms). ugultu: düz sesin düzeyi. soz: kullanıcının söylediği (sesler/).
 *  karne: sonunda karne istenir (yanıtları da kaydedilir).
 *  kapi: sunucunun mikrofon kapısı burada çalışır (yayından önce denemek için). */
const SENARYO = {
  sessiz: { soz: "yanit" },
  karneli: { soz: "yanit", karne: true },
  ugultu6: { ugultu: 0.06, soz: "yanit" },
  tv05: { tv: 0.005, soz: "yanit" },
  tv1: { tv: 0.01, soz: "yanit" },
  tv2: { tv: 0.02, soz: "yanit" },
  tv5: { tv: 0.05, soz: "yanit" },
  sunumsessiz: { soz: "sunum", prova: "sunum" },
  sunumtv2: { tv: 0.02, soz: "sunum", prova: "sunum" },
  kapisessiz: { soz: "yanit", kapi: true },
  kapiugultu6: { ugultu: 0.06, soz: "yanit", kapi: true },
  kapitv05: { tv: 0.005, soz: "yanit", kapi: true },
  kapitv1: { tv: 0.01, soz: "yanit", kapi: true },
  kapitv2: { tv: 0.02, soz: "yanit", kapi: true },
  kapitv5: { tv: 0.05, soz: "yanit", kapi: true },
  kapisunumtv2: { tv: 0.02, soz: "sunum", prova: "sunum", kapi: true },
};

// ---------- ses ----------
const pcm = (ad) => {
  const b = readFileSync(yol(`sesler/${ad}.pcm`));
  return Float32Array.from(new Int16Array(b.buffer, b.byteOffset, b.byteLength >> 1), (v) => v / 32768);
};
const duzeyle = (x, hedef) => {
  const k = hedef / Math.sqrt(x.reduce((t, v) => t + v * v, 0) / x.length);
  return x.map((v) => v * k);
};
const SOZ = { yanit: duzeyle(pcm("yanit-tr"), SOZ_DUZEYI), sunum: duzeyle(pcm("sunum-tr"), SOZ_DUZEYI) };
const TV = duzeyle(pcm("haber-tr"), 1);
/** 5 saniyelik pes uğultu (klima, davlumbaz); rms 1. */
const UGULTU = (() => {
  const y = new Float32Array(5 * HZ);
  let pes = 0;
  for (let i = 0; i < y.length; i++) {
    const w = Math.random() * 2 - 1;
    pes += (w - pes) * 0.12;
    y[i] = pes * 1.5 + w * 0.12 + 0.08 * Math.sin((2 * Math.PI * 100 * i) / HZ);
  }
  return duzeyle(y, 1);
})();
const b64 = (x) => {
  const b = Buffer.alloc(x.length * 2);
  x.forEach((v, i) => b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), i * 2));
  return b.toString("base64");
};
const KARE = readFileSync(yol("kare.jpg")).toString("base64");
/** Koçun bir yanıtı: 24 kHz wav ve altyazının hangi anda geldiği (o ana dek gelen sesin ms'si). */
const SES = process.env.SES || "";
if (SES) mkdirSync(SES, { recursive: true });
const sesYaz = (ad, parcalar, yazilar) => {
  const veri = Buffer.concat(parcalar), b = Buffer.alloc(44);
  b.write("RIFF"), b.writeUInt32LE(36 + veri.length, 4), b.write("WAVEfmt ", 8), b.writeUInt32LE(16, 16), b.writeUInt16LE(1, 20), b.writeUInt16LE(1, 22);
  b.writeUInt32LE(24000, 24), b.writeUInt32LE(48000, 28), b.writeUInt16LE(2, 32), b.writeUInt16LE(16, 34), b.write("data", 36), b.writeUInt32LE(veri.length, 40);
  writeFileSync(`${SES}/${ad}.wav`, Buffer.concat([b, veri]));
  writeFileSync(`${SES}/${ad}.json`, JSON.stringify(yazilar));
};

// Kapının kendisi (sunucu/worker.js): deneme yayına gidecek kodu kullanır.
const sunucuKodu = readFileSync(yol("../sunucu/worker.js"), "utf8");
const mikrofonKapisi = new Function(
  sunucuKodu.slice(sunucuKodu.indexOf("const SESSIZ_PARCA"), sunucuKodu.indexOf("// ---------- Oturum: tek prova")) + "return mikrofonKapisi;"
)();

// ---------- bir prova ----------
function prova(ad, s) {
  return new Promise((coz) => {
    const q = new URLSearchParams({
      uye: "", dil: "tr", senaryo: s.prova || "gorusme", cihaz: "oztest-gurultu-" + Math.random().toString(36).slice(2, 12) + Math.random().toString(36).slice(2, 8),
      platform: "oztest", surum: "oztest", devam: "0", izin: "3",
    });
    const ws = new WebSocket(`${SUNUCU}/api/canli?${q}`, { headers: { Origin: "https://localhost" } });
    const cizelge = [], ozet = { selam: null, araya: 0, yanit: null, kontrol: null, karne: null, sesli: 0, ipucu: 0 }, soz = SOZ[s.soz];
    const kapi = s.kapi ? mikrofonKapisi(4000, 0.45) : null;
    let t0 = 0, z = 0, n = 0, sonKare = -1e9, calmaBitis = 0, yanitVar = false, sesVar = false, altyazi = "", bitti = false;
    let yanitNo = 0, parcalar = [], yazilar = [], sesMs = 0;
    let asama = "selam", asamaT = 0, sozBas = 0; // asama: selam, soz, yanit, kontrol, karne
    const an = () => ((Date.now() - t0) / 1000).toFixed(1);
    const yaz = (x) => cizelge.push(`${an()} ${x}`);
    const gonder = (x) => ws.readyState === 1 && ws.send(JSON.stringify(x));
    const bit = () => {
      if (bitti) return;
      bitti = true;
      clearInterval(z);
      if (altyazi.trim()) yaz(`"${altyazi.trim()}"`);
      gonder({ type: "bitir" });
      setTimeout(() => ws.close(), 300);
      coz({ ad, ...s, ozet, cizelge });
    };
    /** Koçun ilk sesi: hangi adımda, kaç saniye sonra? */
    const kocBasladi = () => {
      if (asama === "soz") {
        ozet.araya++;
        return yaz("koç söze girdi");
      }
      const sn = +((Date.now() - asamaT) / 1000).toFixed(1);
      if (ozet[asama] == null) ozet[asama] = sn;
      yaz(`koçun sesi (${sn} sn sonra)`);
    };
    const gec = (yeni) => {
      asama = yeni;
      asamaT = Date.now();
    };
    const adim = () => {
      const t = Date.now();
      // Sayfadaki gibi: koçun sesi çalarken ve bittikten az sonrasına dek mikrofon gitmez.
      const calan = t < calmaBitis + (yanitVar ? 2500 : 350);
      if (asama === "soz") {
        if (t >= sozBas + (soz.length / HZ) * 1000) {
          yaz("kullanıcı sustu");
          gec("yanit");
        }
      } else if (t - asamaT > BEKLE_SN * 1000 && ozet[asama] == null) {
        yaz(`koç ${BEKLE_SN} saniyede konuşmadı`);
        ozet[asama] = "yok";
      } else if (ozet[asama] != null && !yanitVar && t > calmaBitis + (asama === "karne" ? 6000 : 2000)) {
        if (asama === "selam") {
          sozBas = t;
          yaz("kullanıcı konuşuyor");
          gec("soz");
        } else if (asama === "yanit") {
          yaz("Nasıl görünüyorum?");
          kapi?.iste(t);
          gonder({ type: "kontrol" });
          gec("kontrol");
        } else if (asama === "kontrol" && s.karne) {
          yaz("karne istendi");
          gonder({ type: "karne" });
          gec("karne");
        } else return bit();
      }
      if (t - sonKare >= 2000) {
        sonKare = t;
        gonder({ type: "kare", d: KARE });
      }
      // Zamanlayıcı kayarsa geride kalan parçalar da gider: ses gerçek zamanlı akar.
      for (; n * 100 <= t - t0; n++) {
        if (calan) continue;
        const p = new Float32Array(PARCA), bas = n * PARCA, sozI = sozBas ? bas - Math.round(((sozBas - t0) / 1000) * HZ) : -1;
        for (let i = 0; i < PARCA; i++)
          p[i] = (s.tv || 0) * TV[(bas + i) % TV.length] + (s.ugultu || 0.001) * UGULTU[(bas + i) % UGULTU.length] + (sozI + i >= 0 && sozI + i < soz.length && sozBas ? soz[sozI + i] : 0);
        for (const d of kapi ? kapi.parca(b64(p), t) : [b64(p)]) gonder({ type: "ses", d });
      }
    };
    ws.onmessage = (e) => {
      const x = JSON.parse(e.data);
      if (bitti) return;
      if (x.type === "io.hazir") {
        t0 = Date.now();
        cizelge.push(`sunucu ${x.surum}`);
        gec("selam");
        kapi?.iste(t0);
        z = setInterval(adim, 50);
      } else if (x.type === "response.created") {
        yanitVar = true;
        sesVar = false;
        parcalar = [];
        yazilar = [];
        sesMs = 0;
      } else if (x.type === "response.output_audio.delta" && x.delta) {
        const ms = (x.delta.length * 0.75) / 48;
        sesMs += ms;
        if (SES) parcalar.push(Buffer.from(x.delta, "base64"));
        calmaBitis = Math.max(calmaBitis, Date.now() + 80) + ms;
        kapi?.calar(ms, Date.now());
        if (!sesVar) {
          ozet.sesli++;
          kocBasladi();
        }
        sesVar = true;
      } else if (x.type === "io.altyazi") {
        altyazi += x.d;
        yazilar.push([Math.round(sesMs), x.d]);
      }
      else if (x.type === "response.done") {
        yanitVar = false;
        kapi?.bitti();
        if (altyazi.trim()) yaz(`"${altyazi.trim()}"`);
        else yaz(sesVar ? `altyazısız ses (${(sesMs / 1000).toFixed(1)} sn)` : "sessiz yanıt");
        if (SES && parcalar.length) sesYaz(`${ad}-${String(++yanitNo).padStart(2, "0")}`, parcalar, yazilar);
        altyazi = "";
        parcalar = [];
        if (x.status !== "completed") yaz(`yanıt ${x.status}`);
      } else if (x.type === "speech_started") yaz("model: söz başladı");
      else if (x.type === "io.not") {
        ozet.ipucu++;
        yaz(`ekran: ${x.metin}`);
      } else if (x.type === "io.karne") {
        yaz(`karne: ${JSON.stringify(x.karne)}`);
      } else if (x.type === "io.durdu" || x.type === "io.hata") {
        yaz(`${x.type} ${x.kod}`);
        if (x.type === "io.durdu") bit();
      }
    };
    ws.onerror = () => cizelge.push("bağlantı hatası");
    ws.onclose = () => bit();
    setTimeout(() => t0 || bit(), 30000);
  });
}

const istenen = (process.argv[2] || Object.keys(SENARYO).join(",")).split(",").filter(Boolean);
const liste = istenen.flatMap((x) => {
  const [ad, kez] = x.split("*");
  return SENARYO[ad] ? Array.from({ length: +kez || 1 }, (_, i) => [kez ? `${ad}${i + 1}` : ad, SENARYO[ad]]) : [];
});
const sn = (x) => (typeof x === "number" ? `${x} sn` : x ?? "bakılmadı");
const sonuclar = [];
// İkişer ikişer: canlı oturum sınırı bütün uygulamalar için ortak.
for (let i = 0; i < liste.length; i += 2) sonuclar.push(...(await Promise.all(liste.slice(i, i + 2).map(([ad, s]) => prova(ad, s)))));
for (const r of sonuclar) {
  console.log(`\n== ${r.ad} (${r.tv ? `televizyon ${r.tv}` : r.ugultu ? `uğultu ${r.ugultu}` : "sessiz oda"}, ${r.soz}${r.kapi ? ", mikrofon kapısı" : ""})`);
  for (const c of r.cizelge) console.log("   " + c);
}
// Sesli yanıt beklenenden çoksa koç istenmeden konuşmuştur (ya da sözü bölünmüştür).
console.log("\nSENARYO        SELAM      SÖZE GİRME  CEVAPTAN SONRA  NASIL GÖRÜNÜYORUM  SESLİ YANIT / BEKLENEN  İPUCU");
for (const { ad, ozet: o, karne } of sonuclar) console.log(`${ad.padEnd(14)} ${sn(o.selam).padEnd(10)} ${String(o.araya).padEnd(11)} ${sn(o.yanit).padEnd(15)} ${sn(o.kontrol).padEnd(18)} ${`${o.sesli} / ${karne ? 4 : 3}`.padEnd(23)} ${o.ipucu}`);
