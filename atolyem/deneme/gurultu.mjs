// Gürültülü odada canlı hoca: gerçek sunucu ve gerçek modelle, uygulamanın yolladığı gibi 100 ms'lik ses ve kareler gider.
// Sorular: arkada televizyon ya da atölye sesi sürerken hoca selam veriyor mu, soruya ne kadar sürede yanıt veriyor?
// GitHub'da koşar (.github/workflows/atolyem-canli-deneme.yml); her senaryo canlı dersten ~40 saniye harcar (~3 sent). Dersler
// canlı kayda "gurultu-" ile başlayan cihazla düşer: iş bitince silinir (OKU.md).
//   node atolyem/deneme/gurultu.mjs [senaryo,senaryo...]      hepsi: SENARYO
//   SUNUCU=ws://127.0.0.1:8787 node atolyem/deneme/gurultu.mjs   yerel sunucu
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { HZ, PARCA, SORU, TV, b64, gurultu, kapiKodu, rms, yol } from "./ses.mjs";

const SUNUCU = process.env.SUNUCU || "wss://atolyem.vardan.systems";

/** Senaryolar. tv: arkada hiç susmayan konuşmanın düzeyi (rms, 0-1). tur, gur: atölye sesi ve düzeyi. soru: öğrencinin sorusunun,
 *  bak: "İşime bak" düğmesinin saniyeleri. kapi: sunucunun mikrofon kapısı burada çalışır (yayından önce denemek için).
 *  kulaklik: hoca konuşurken de mikrofon gider; kapikes'te kullanıcı 6. saniyede hocanın sözünü keser. */
export const SENARYO = {
  sessiz: { soru: [18], bak: [31], sure: 43 },
  tv2: { tv: 0.02, soru: [18], bak: [31], sure: 43 },
  tv5: { tv: 0.05, soru: [18], bak: [31], sure: 43 },
  tv5b: { tv: 0.05, soru: [18], bak: [31], sure: 43, kulaklik: true },
  dikis: { tur: "dikis", gur: 0.06, soru: [18], bak: [31], sure: 43 },
  cekic: { tur: "cekic", gur: 0.06, soru: [18], bak: [31], sure: 43 },
  zimpara: { tur: "zimpara", gur: 0.06, soru: [18], bak: [31], sure: 43 },
  kapisessiz: { soru: [18], bak: [31], sure: 43, kapi: true },
  kapitv2: { tv: 0.02, soru: [18], bak: [31], sure: 43, kapi: true },
  kapitv5: { tv: 0.05, soru: [18], bak: [31], sure: 43, kapi: true },
  kapitv5b: { tv: 0.05, soru: [18], bak: [31], sure: 43, kapi: true, kulaklik: true },
  kapikes: { tv: 0.03, soru: [6, 22], bak: [34], sure: 46, kapi: true, kulaklik: true },
  kapidikis: { tur: "dikis", gur: 0.06, soru: [18], bak: [31], sure: 43, kapi: true },
};
const KARE = readFileSync(yol("../test/uzun/k03.jpg")).toString("base64");
const { mikrofonKapisi } = kapiKodu();

/** Bir ders. Uygulamanın ölçütleri motor.svelte.ts'ten (2.0): konuşma eşiği, hoca konuşurken kapanan mikrofon, kare aralığı. */
export function ders(ad, s) {
  return new Promise((coz) => {
    const q = new URLSearchParams({
      cihaz: "gurultu-" + Math.random().toString(36).slice(2, 12) + Math.random().toString(36).slice(2, 12),
      proje: s.proje || "tig-ilk-adim", adim: String(s.adim ?? 2), devam: "0", platform: "oztest", dil: s.dil || "tr", yetenek: "goster",
    });
    const ws = new WebSocket(`${SUNUCU}/api/canli?${q}`, { headers: { Origin: "https://localhost" } });
    const cizelge = [], olay = [], sayac = {}, soruSonu = [];
    const ses = gurultu(s.tur || "oda", s.sure + 2, s.gur || 1e-6);
    if (s.tv) for (let i = 0; i < ses.length; i++) ses[i] += TV[i % TV.length] * (s.tv / 0.1);
    for (const sn of s.soru) {
      SORU.forEach((v, i) => (ses[sn * HZ + i] += v));
      soruSonu.push(sn + SORU.length / HZ);
    }
    let t0 = 0, z = 0, n = 0, calmaBitis = 0, yanitVar = false, altyazi = "", ilkSes = true, taban = 0.01, sonKonusma = 0, sonKare = 0, kareMs = 4000, giden = 0, durdu = null, sesli = 0;
    const kapi = s.kapi ? mikrofonKapisi(4000, 2.5) : null;
    const baklar = [...(s.bak || [])];
    const yaz = (tur, ek = "") => {
      const t = +((Date.now() - t0) / 1000).toFixed(1);
      olay.push({ t, tur });
      cizelge.push(`${t.toFixed(1)} ${tur}${ek ? " " + ek : ""}`);
    };
    const soz = () => {
      if (altyazi.trim()) cizelge.push(`     "${altyazi.replace(/\s+/g, " ").trim()}"`);
      altyazi = "";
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
      if (x.type === "atolyem.hazir") {
        t0 = Date.now();
        kareMs = x.kare_ms || 4000;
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
            if (r > Math.max(0.018, taban * 3)) sonKonusma = t;
            else taban = taban * 0.97 + r * 0.03;
            if (t - sonKare >= (t - sonKonusma < 2500 ? 1000 : kareMs) || !sonKare) {
              sonKare = t || 1;
              sayac.kare = (sayac.kare || 0) + 1;
              if (!(kapi?.gurultulu(Date.now()) && Date.now() - giden < kareMs - 500)) {
                giden = Date.now();
                gonder({ type: "kare", d: KARE });
                sayac.giden = (sayac.giden || 0) + 1;
              }
            }
            if (baklar.length && t >= baklar[0] * 1000) {
              baklar.shift();
              yaz("bak");
              gonder({ type: "kontrol" });
              kapi?.iste(Date.now());
            }
            if (calmaBitis && Date.now() < calmaBitis + (yanitVar ? 2500 : 350) && !s.kulaklik) continue;
            for (const d of kapi ? kapi.parca(b64(p), Date.now()) : [b64(p)]) gonder({ type: "ses", d });
            sayac.ses = (sayac.ses || 0) + 1;
          }
        }, 50);
      } else if (x.type === "response.created") {
        yaz("yanıt");
        ilkSes = yanitVar = true;
      } else if (x.type === "response.output_audio.delta" && x.delta) {
        const sn = (x.delta.length * 0.75) / 48000;
        sesli += sn;
        calmaBitis = Math.max(calmaBitis, Date.now()) + sn * 1000;
        kapi?.calar(sn * 1000, Date.now());
        if (ilkSes) yaz("ses");
        ilkSes = false;
      } else if (x.type === "atolyem.altyazi") altyazi += x.d;
      else if (x.type === "response.done") {
        soz();
        yanitVar = false;
        yaz(x.status && x.status !== "completed" ? "kesildi" : "bitti", `(${x.status}, çalma ${Math.max(0, (calmaBitis - Date.now()) / 1000).toFixed(1)} sn)`);
        kapi?.bitti();
      } else if (x.type === "atolyem.arac") {
        kapi?.iste(Date.now()); // sunucu aracın sonucunu verdi: sözün devamı bekleniyor
        yaz("araç", [x.ad, x.metin || x.teknik || ""].join(" ").trim());
      } else if (x.type === "speech_started") {
        yaz("söz");
        kapi?.kesildi();
        if (s.kulaklik) calmaBitis = 0; // uygulama kulaklıkta hocayı susturur
      } else if (x.type === "atolyem.durdu") {
        durdu = x.kod;
        if (t0) yaz("durdu", x.kod);
      } else if (x.type === "atolyem.hata") yaz("hata", JSON.stringify(x).slice(0, 160));
    };
    ws.onerror = () => t0 && yaz("bağlantı hatası");
    ws.onclose = () => t0 && !durdu && bit();
    setTimeout(() => !t0 && coz({ ad, ...s, cizelge: [`hazır gelmedi ${durdu ?? ""}`], olay, sayac, soruSonu, durdu }), 25000);
  });
}

/** Selamın, sorudan ve "İşime bak"tan sonraki yanıtın ses anı; kesilen yanıt sayısı. */
export function oku(r) {
  const sesler = r.olay.filter((o) => o.tur === "ses").map((o) => o.t);
  const bak = r.olay.find((o) => o.tur === "bak")?.t;
  const sonra = (an, sinir = Infinity) => {
    const t = sesler.find((x) => x > an && x < sinir);
    return t === undefined ? null : +(t - an).toFixed(1);
  };
  const ilkSoru = r.soruSonu[0] ?? Infinity;
  return {
    selam: sonra(0, ilkSoru),
    yanitlar: r.soruSonu.map((an, i) => sonra(an - 0.6, r.soruSonu[i + 1] ?? bak ?? Infinity)).map((x) => (x === null ? null : +(x - 0.6).toFixed(1))),
    bak: bak === undefined ? null : sonra(bak),
    kesik: r.olay.filter((o) => o.tur === "kesildi").length,
  };
}

const dogrudan = process.argv[1] === fileURLToPath(import.meta.url); // değilse arka-ses.mjs yalnız ders ve oku'yu kullanıyor
if (dogrudan) {
  const istenen = (process.argv[2] || "").split(",").filter(Boolean);
  const liste = (istenen.length ? istenen : Object.keys(SENARYO)).filter((ad) => SENARYO[ad]);
  const sonuclar = [];
  for (let i = 0; i < liste.length; i += 3) sonuclar.push(...(await Promise.all(liste.slice(i, i + 3).map((ad) => ders(ad, SENARYO[ad])))));
  for (const r of sonuclar) {
    console.log(`\n== ${r.ad} (${[r.tv ? `televizyon ${r.tv}` : r.tur ? `${r.tur} ${r.gur}` : "sessiz oda", r.kapi && "mikrofon kapısı", r.kulaklik && "kulaklık"].filter(Boolean).join(", ")}; soru ${r.soruSonu.map((t) => t.toFixed(1)).join(", ")}. saniyede bitti)`);
    console.log(`   hoca ${r.sesli} sn konuştu, ses ${r.sayac.ses || 0} parça, kare ${r.sayac.giden || 0}/${r.sayac.kare || 0}, yanıt ${r.sayac["response.created"] || 0}`);
    for (const c of r.cizelge) console.log("   " + c);
  }
  console.log("\nözet (saniye; yok: hoca konuşmadı)");
  const v = (x) => (x === null ? "yok" : String(x)).padEnd(6);
  for (const r of sonuclar) {
    const o = oku(r);
    console.log(`   ${r.ad.padEnd(12)} selam ${v(o.selam)} soruya yanıt ${o.yanitlar.map(v).join(" ")} işime bak ${v(o.bak)} yarıda kesilen ${o.kesik}`);
  }
}
