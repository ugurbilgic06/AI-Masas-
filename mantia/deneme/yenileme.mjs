// Arka planda model bağlantısı yenilemesi (yenile_sn): uygulama gibi davranan bir istemciyle yerel deneme.
// Önce: mantia/deneme/baslat.sh. Çalıştırma: node mantia/deneme/yenileme.mjs [süre_sn=75] [yenile_sn=20]
// İstemci 12 sn'de bir 1,5 sn yüksek sesle "konuşur", 2 sn'de bir kare gönderir. Beklenen: oturum kopmadan
// (mantia.durdu yok) model bağlantısı en az iki kez yenilenir; yeni bağlantı özetle ve selamlamadan açılır;
// yenilemeden sonra da yanıtlar gelir; oturumun maliyeti bağlantıların birikimli maliyetlerinin toplamıdır.
// Sonra karşılıklı konuşmada yenilemenin kişinin sözünü bölmediğine bakılır.
import { readFileSync } from "node:fs";
import { ayarla, bekle, canli, d1, kok, kontrol, MODEL, modelGunlugu, ozet } from "./ortak.mjs";

const SURE = Number(process.argv[2] || 75);
const YENILE = Number(process.argv[3] || 20);

await ayarla({ yenile_sn: String(YENILE), ip_gunluk_sn: "90000", gunluk_tavan_sn: "900000" });
const gunlukOnce = (await modelGunlugu()).length;

// 100 ms'lik PCM16 16 kHz: yüksek ton (konuşma) ya da sessizlik.
const ornek = 1600;
const tonPcm = (gurultu) => {
  const b = Buffer.alloc(ornek * 2);
  for (let i = 0; i < ornek; i++) b.writeInt16LE(gurultu ? Math.round(8000 * Math.sin((2 * Math.PI * 440 * i) / 16000)) : 0, i * 2);
  return b.toString("base64");
};
const SES = tonPcm(true), SESSIZ = tonPcm(false);
const KARE = Buffer.alloc(6000, 7).toString("base64");

const cihaz = "yenileme-deneme-" + kok;
const q = new URLSearchParams({ cihaz, tur: "harita", rehber: "orion", niyet: "work", devam: "0", platform: "deneme" });
const ws = new WebSocket(`ws://127.0.0.1:8787/api/canli?${q}`);
const olay = {};
let durdu = null, hazirT = 0, sonYanitT = 0;
const yanitZamanlari = [];
ws.onmessage = (e) => {
  let x;
  try { x = JSON.parse(e.data); } catch { return; }
  olay[x.type] = (olay[x.type] || 0) + 1;
  if (x.type === "mantia.hazir") hazirT = Date.now();
  if (x.type === "response.done") yanitZamanlari.push((sonYanitT = Date.now()));
  if (x.type === "mantia.durdu") durdu = x;
};
await new Promise((c, h) => { ws.onopen = c; ws.onerror = h; });
while (!hazirT && !durdu) await bekle(100);
kontrol("oturum açıldı", !!hazirT, durdu ? JSON.stringify(durdu) : "");
const t0 = Date.now();
let kareZ = 0;
while (Date.now() - t0 < SURE * 1000 && !durdu) {
  const t = (Date.now() - t0) % 12000;
  ws.send(JSON.stringify({ type: "ses", d: t > 2000 && t < 3500 ? SES : SESSIZ }));
  if (Date.now() - kareZ > 2000) {
    kareZ = Date.now();
    ws.send(JSON.stringify({ type: "kare", d: KARE }));
  }
  await bekle(100);
}
// Son yenilemeden sonra en az bir yanıt gelene dek (en çok 15 sn) konuşmayı sürdür.
const saat = (satir) => {
  const [h, m, sn] = satir.slice(0, 12).split(":");
  const g = new Date();
  g.setUTCHours(+h, +m, +sn, 0);
  return g.getTime();
};
const sonNot = (await modelGunlugu()).slice(gunlukOnce - 1).filter((l) => l.includes("yenileme-notu")).at(-1);
const sonYenileme = sonNot ? saat(sonNot) : 0;
const t1 = Date.now();
while (!durdu && Date.now() - t1 < 15000 && !yanitZamanlari.some((t) => t > sonYenileme + 1000)) {
  const t = (Date.now() - t1) % 12000;
  ws.send(JSON.stringify({ type: "ses", d: t < 1500 ? SES : SESSIZ }));
  await bekle(100);
}
kontrol("oturum kopmadı (mantia.durdu gelmedi)", !durdu, durdu ? JSON.stringify(durdu) : "");
ws.send(JSON.stringify({ type: "bitir" }));
for (let i = 0; i < 30 && !durdu; i++) await bekle(100);
await bekle(1500);

const gunluk = (await modelGunlugu()).slice(gunlukOnce - 1);
const ayarSay = gunluk.filter((l) => l.includes(" session.update ")).length;
const notlar = gunluk.filter((l) => l.includes("yenileme-notu"));
const yenilendi = gunluk.filter((l) => / kapandi baglanti=\d+ 1000 yenilendi/.test(l)).length;
const selam = gunluk.filter((l) => l.includes("response.create") && l.includes("Greet the person")).length;
console.log("  model bağlantıları:", ayarSay, "| yenileme notları:", notlar.length, "| yanıtlar:", olay["response.done"] || 0);
notlar.forEach((n) => console.log("   ", n.slice(13, 260)));
const bekleneYenileme = Math.floor((SURE - 5) / (YENILE + 12));
kontrol(`en az ${bekleneYenileme} yenileme`, notlar.length >= bekleneYenileme && ayarSay === notlar.length + 1, `${notlar.length} not, ${ayarSay} bağlantı`);
kontrol("yenilenen bağlantıya özet gitti", notlar.length > 0 && notlar.every((n) => /ozet=[1-9]\d*satir/.test(n)));
kontrol("eski bağlantılar 'yenilendi' ile kapandı", yenilendi === notlar.length, `${yenilendi}`);
kontrol("yalnız ilk bağlantıda selamlama istendi", selam === 1, `${selam}`);
kontrol("son yenilemeden sonra da yanıt geldi", yanitZamanlari.some((t) => t > sonYenileme + 1000), `son yanıt ${new Date(sonYanitT).toISOString().slice(11, 19)}`);

const satir = d1(`SELECT kullanim, kapanis, okuma FROM oturum WHERE cihaz = '${cihaz}' ORDER BY basla DESC LIMIT 1`)[0] || {};
const k = JSON.parse(satir.kullanim || "{}");
console.log("  oturum kaydı:", satir.kapanis, "okuma", satir.okuma, "yenileme", k.yenileme, "maliyet_son", k.maliyet_son);
kontrol("oturum kaydında yenileme sayısı", k.yenileme === notlar.length, `${k.yenileme}`);
const beklenenMaliyet = +(0.003 * (olay["response.done"] || 0)).toFixed(4);
kontrol("maliyet bağlantıların toplamı", Math.abs((k.maliyet_son || 0) - beklenenMaliyet) < 0.0005, `${k.maliyet_son} / beklenen ${beklenenMaliyet}`);
const kayit = d1(`SELECT COUNT(*) n FROM kayit WHERE tur = 'yenileme' AND instr(veri, (SELECT id FROM oturum WHERE cihaz = '${cihaz}' LIMIT 1)) > 0`)[0];
kontrol("yenileme kayıtları", kayit && kayit.n === notlar.length, JSON.stringify(kayit));

// Karşılıklı konuşmada yenileme: kişi rehber sustuktan ne kadar sonra söze başlarsa başlasın sözü iki bağlantıya bölünmez,
// yanıtsız kalmaz, yenileme de gecikmez. Yeni bağlantılardan üçü geri çevrilir, ikisi geç açılır: konuşma eskisiyle sürer.
// Sahte model burada gerçeği gibi dinler: kişinin konuştuğunu ancak söz bitince bildirir.
{
  const SORULAR = ["aile", "is", "para", "kart"].map((ad) => readFileSync(new URL(`girdi/ses/soru-${ad}-en.pcm`, import.meta.url)));
  /** Sesli 100 ms'lik parça sayısı (sahte modelin sayımıyla aynı ölçüt). */
  const sesli = (b) => {
    let n = 0;
    for (let i = 0; i < b.length; i += 3200) {
      let t = 0;
      const p = b.subarray(i, i + 3200);
      for (let j = 0; j + 1 < p.length; j += 2) t += p.readInt16LE(j) ** 2;
      if (Math.sqrt(t / (p.length / 2)) > 250) n++;
    }
    return n;
  };
  await fetch(MODEL + "/ayar?dinle=1");
  await ayarla({ yenile_sn: "3", not_acik: "0" });
  const sohbet = async (ara) => {
    const niyet = `after ${ara} ms`, cihaz = `yenileme-sohbet-${ara}-${kok}`;
    const c = await canli({ cihaz, tur: "sayi", rehber: "selene", niyet });
    await c.bekleYanit(1);
    const beklenen = [];
    let yanitsiz = 0;
    for (const bas = Date.now(); Date.now() - bas < 40000 && !c.durdu; ) {
      await bekle(ara);
      const soru = SORULAR[beklenen.length % SORULAR.length], once = c.yanit;
      beklenen.push(sesli(soru));
      c.konus(soru);
      await bekle(soru.length / 32);
      if (!(await c.bekleYanit(once + 1, 6000))) yanitsiz++;
    }
    const durdu = c.durdu;
    await c.kapat();
    const duyulan = (await modelGunlugu()).filter((l) => l.includes("dinle soz bitti") && l.includes(`"${niyet}"`)).map((l) => +l.match(/parca=(\d+)/)[1]);
    return { ara, cihaz, beklenen, duyulan, yanitsiz, durdu };
  };
  const aksat = async () => {
    await bekle(12000);
    await fetch(MODEL + "/red?durum=429&kac=3");
    await bekle(10000);
    await fetch(MODEL + "/red?ms=5000&kac=2");
  };
  const gunlukBas = (await modelGunlugu()).length;
  const [hepsi] = await Promise.all([Promise.all([300, 800, 1500, 3000, 6000].map(sohbet)), aksat()]);
  const aksayan = (await modelGunlugu()).slice(gunlukBas - 1).filter((l) => / red 429| gec aciliyor/.test(l)).length;
  kontrol("deneme sırasında beş yeni bağlantı aksadı", aksayan === 5, `${aksayan}`);
  const satirlar = d1(`SELECT cihaz, json_extract(kullanim, '$.yenileme') n FROM oturum WHERE cihaz LIKE 'yenileme-sohbet-%-${kok}'`);
  for (const r of hepsi) {
    const n = satirlar.find((x) => x.cihaz === r.cihaz)?.n || 0;
    kontrol(`kişi ${r.ara / 1000} sn sonra konuşuyor: soruları bölünmedi, hepsi yanıtlandı`, !r.durdu && !r.yanitsiz && r.duyulan.length === r.beklenen.length && r.beklenen.every((x, i) => r.duyulan[i] >= x - 2), JSON.stringify(r));
    kontrol(`kişi ${r.ara / 1000} sn sonra konuşuyor: bağlantı en az iki kez yenilendi`, n >= 2, `${r.beklenen.length} soru, ${n} yenileme`);
    console.log(`    ${r.beklenen.length} soru, ${n} yenileme`);
  }
  await fetch(MODEL + "/ayar?dinle=0");
}

await ayarla({ yenile_sn: "300", not_acik: "1", ip_gunluk_sn: "900", gunluk_tavan_sn: "18000" });
ozet();
