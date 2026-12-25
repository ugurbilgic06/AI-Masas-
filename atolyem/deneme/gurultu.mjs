// Gürültülü odada canlı hoca: gerçek sunucu ve gerçek modelle, uygulamanın yolladığı gibi 100 ms'lik ses ve kareler gider.
// Sorular: arkada televizyon ya da atölye sesi sürerken hoca selam veriyor mu, soruya ne kadar sürede yanıt veriyor?
// GitHub'da koşar (.github/workflows/atolyem-canli-deneme.yml); her senaryo canlı dersten ~40 saniye harcar (~3 sent). Dersler
// canlı kayda "gurultu-" ile başlayan cihazla düşer: iş bitince silinir (OKU.md).
//   node atolyem/deneme/gurultu.mjs [senaryo,senaryo...]      hepsi: SENARYO
//   SUNUCU=ws://127.0.0.1:8787 node atolyem/deneme/gurultu.mjs   yerel sunucu
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { HZ, KALABALIK, PARCA, SORU, TV, b64, gurultu, kapiKodu, rms, yol } from "./ses.mjs";

/** Hocanın sesli okuduğu komutun altyazıdaki izi: alt çizgili araç adı, süslü ayraç, etiket, kod ya da "goster". */
export const KOMUT_IZI = /[a-z]_[a-z]|[{}<>`]|\bgoster\b|\*/i;

const SUNUCU = process.env.SUNUCU || "wss://atolyem.vardan.systems";

/** Senaryolar. tv: arkada hiç susmayan konuşmanın düzeyi (rms, 0-1). kalabalik: aynı anda konuşan altı kişi. tur, gur: atölye
 *  sesi ve düzeyi. soru: öğrencinin sorusunun en erken saniyesi (hoca susunca sorar), bak: ondan sonra "İşime bak" düğmesi.
 *  kapi: sunucunun mikrofon kapısı burada çalışır (yayından önce denemek için). kulaklik: hoca konuşurken de mikrofon gider.
 *  kes: ilk soru hoca konuşurken, tam o saniyede sorulur. erken: "İşime bak"a hoca soruyu yanıtlarken dokunulur. */
const DERS = { soru: [12] };
export const SENARYO = {
  sessiz: DERS,
  tv05: { ...DERS, tv: 0.005 },
  tv1: { ...DERS, tv: 0.01 },
  tv2: { ...DERS, tv: 0.02 },
  tv5: { ...DERS, tv: 0.05 },
  tv5b: { ...DERS, tv: 0.05, kulaklik: true },
  kalabalik: { ...DERS, kalabalik: 0.04 },
  dikis: { ...DERS, tur: "dikis", gur: 0.06 },
  cekic: { ...DERS, tur: "cekic", gur: 0.06 },
  zimpara: { ...DERS, tur: "zimpara", gur: 0.06 },
  kes: { soru: [6, 18], kes: true, tv: 0.03, kulaklik: true },
  erken: { ...DERS, erken: true },
  erkentv: { ...DERS, erken: true, tv: 0.03 },
  erkentvb: { ...DERS, erken: true, tv: 0.03, kulaklik: true },
  ing: { ...DERS, dil: "en-US" },
};
for (const [ad, s] of Object.entries(SENARYO)) SENARYO["kapi" + ad] = { ...s, kapi: true };
const KARE = readFileSync(yol("../test/uzun/k03.jpg")).toString("base64");
const { mikrofonKapisi } = kapiKodu();

const soyledi = (y) => y.alt.map((a) => a[2]).join("").trim();
/** Bir ders. Uygulamanın ölçütleri motor.svelte.ts'ten (2.0): konuşma eşiği, hoca konuşurken kapanan mikrofon, kare aralığı. */
export function ders(ad, s) {
  return new Promise((coz) => {
    const q = new URLSearchParams({
      cihaz: "gurultu-" + Math.random().toString(36).slice(2, 12) + Math.random().toString(36).slice(2, 12),
      proje: s.proje || "tig-ilk-adim", adim: String(s.adim ?? 2), devam: "0", platform: "oztest", dil: s.dil || "tr", yetenek: "goster",
    });
    const ws = new WebSocket(`${SUNUCU}/api/canli?${q}`, { headers: { Origin: "https://localhost" } });
    const cizelge = [], olay = [], sayac = {}, soruSonu = [];
    const EN_COK = 60;
    const ses = gurultu(s.tur || "oda", EN_COK + 2, s.gur || 1e-6);
    const arka = s.kalabalik ? KALABALIK : TV, duzey = s.kalabalik || s.tv || 0;
    if (duzey) for (let i = 0; i < ses.length; i++) ses[i] += arka[i % arka.length] * (duzey / 0.1);
    let t0 = 0, z = 0, n = 0, calmaBitis = 0, yanitVar = false, altyazi = "", ilkSes = true, taban = 0.01, sonKonusma = 0, sonKare = 0, kareMs = 4000, giden = 0, durdu = null, sesli = 0;
    const kapi = s.kapi ? mikrofonKapisi(4000, 1.5) : null;
    const sorular = [...s.soru];
    let bak = 0, bitis = EN_COK * 1000;
    // Hocanın her yanıtı: altyazı parçaları [an, o ana dek gelen ses (sn), metin] ve toplam ses. Komut okursa ne kadarı duyuldu?
    const yanitlar = [];
    let suan = { alt: [], ses: 0 };
    const pcm = new Map(); // yanıt → ses parçaları (yalnız OLCUM açıkken): komut okunan yanıt günlüğe yazılır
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
      const okunan = [...pcm].filter(([y]) => KOMUT_IZI.test(soyledi(y))).map(([y, p]) => [y, Buffer.concat(p)]);
      coz({ ad, ...s, cizelge, olay, sayac, soruSonu, yanitlar, okunan, sesli: +sesli.toFixed(1), durdu });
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
            } else if (!sorular.length && !bak && (s.erken ? t > sonSoru + 3500 && Date.now() < calmaBitis - 500 : t > sonSoru + 6000 && sustu) || (!bak && t > sonSoru + 16000 && soruSonu.length === s.soru.length)) {
              bak = t;
              bitis = Math.min(bitis, t + 9000);
              yaz("bak");
              gonder({ type: "kontrol" });
              kapi?.iste(Date.now());
            }
            const p = ses.subarray(n * PARCA, (n + 1) * PARCA), r = rms(p);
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
            if (calmaBitis && Date.now() < calmaBitis + (yanitVar ? 2500 : 350) && !s.kulaklik) continue;
            for (const d of kapi ? kapi.parca(b64(p), Date.now()) : [b64(p)]) gonder({ type: "ses", d });
            sayac.ses = (sayac.ses || 0) + 1;
          }
        }, 50);
      } else if (x.type === "response.created") {
        yaz("yanıt");
        ilkSes = yanitVar = true;
        yanitlar.push((suan = { alt: [], ses: 0 }));
      } else if (x.type === "response.output_audio.delta" && x.delta) {
        const sn = (x.delta.length * 0.75) / 48000;
        sesli += sn;
        suan.ses += sn;
        if (process.env.OLCUM) pcm.set(suan, [...(pcm.get(suan) || []), Buffer.from(x.delta, "base64")]);
        calmaBitis = Math.max(calmaBitis, Date.now()) + sn * 1000;
        kapi?.calar(sn * 1000, Date.now());
        if (ilkSes) yaz("ses");
        ilkSes = false;
      } else if (x.type === "atolyem.altyazi") {
        altyazi += x.d;
        suan.alt.push([+((Date.now() - t0) / 1000).toFixed(2), +suan.ses.toFixed(2), x.d]);
      }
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
    const ortam = r.tv ? `televizyon ${r.tv}` : r.kalabalik ? `kalabalık ${r.kalabalik}` : r.tur ? `${r.tur} ${r.gur}` : "sessiz oda";
    console.log(`\n== ${r.ad} (${[ortam, r.kapi && "mikrofon kapısı", r.kulaklik && "kulaklık"].filter(Boolean).join(", ")}; soru ${r.soruSonu.map((t) => t.toFixed(1)).join(", ")}. saniyede bitti)`);
    console.log(`   hoca ${r.sesli} sn konuştu, ses ${r.sayac.ses || 0} parça, kare ${r.sayac.giden || 0}/${r.sayac.kare || 0}, yanıt ${r.sayac["response.created"] || 0}`);
    for (const c of r.cizelge) console.log("   " + c);
  }
  if (process.env.OLCUM)
    for (const r of sonuclar) {
      console.log(`OLCUM ${r.ad} ${JSON.stringify(r.yanitlar)}`);
      // Komut okunan yanıtın sesi, 24 kHz'ten 8 kHz'e indirilmiş 16 bit PCM: günlükten geri çevrilip dinlenir.
      for (const [y, p] of r.okunan || []) {
        const a = new Int16Array(p.buffer.slice(p.byteOffset, p.byteOffset + (p.length & ~1))), k = new Int16Array(Math.floor(a.length / 3));
        for (let i = 0; i < k.length; i++) k[i] = (a[3 * i] + a[3 * i + 1] + a[3 * i + 2]) / 3;
        const m = Buffer.from(k.buffer).toString("base64"), no = r.yanitlar.indexOf(y);
        for (let i = 0; i < m.length; i += 4000) console.log(`SES ${r.ad}-${no} ${i} ${m.slice(i, i + 4000)}`);
      }
    }
  const okunan = sonuclar.flatMap((r) => (r.yanitlar || []).map((y) => [r.ad, soyledi(y)])).filter(([, m]) => KOMUT_IZI.test(m));
  console.log(`\nhocanın sesli okuduğu komut: ${new Set(okunan.map(([ad]) => ad)).size} ders${okunan.map(([ad, m]) => `\n   ${ad}: ${m.slice(-160)}`).join("")}`);
  console.log("\nözet (saniye; yok: hoca konuşmadı)");
  const v = (x) => (x === null ? "yok" : String(x)).padEnd(6);
  for (const r of sonuclar) {
    const o = oku(r);
    console.log(`   ${r.ad.padEnd(14)} selam ${v(o.selam)} soruya yanıt ${o.yanitlar.map(v).join(" ")} işime bak ${v(o.bak)} yarıda kesilen ${o.kesik}`);
  }
}
