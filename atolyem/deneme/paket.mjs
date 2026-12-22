// Ek dakika paketi denemesi (sunucu 0.9.0, yerel düzen): RevenueCat'teki tüketilebilir satın alma paket bakiyesine
// bir kez yazılır; ücretsiz ya da plan süresi bitince ders süresi paketten düşer; abone önce aylık dakikasını harcar.
// Önce: atolyem/deneme/baslat.sh. Çalıştırma: node atolyem/deneme/paket.mjs (yaklaşık 2,5 dakika sürer)
// Denemede ucretsiz_sn 40, satış açık, ağ ve gün tavanı yüksek olur; sonda bunlar varsayılana döner.
import fs from "node:fs";
import { randomBytes } from "node:crypto";

const D = process.env.ATOLYEM_DENEME || "/tmp/atolyem-deneme";
const S = "http://127.0.0.1:8787";
const KOD = "yerel-test-kodu-1234";
const RC = `${D}/kayit/rc-durum.json`;
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const sonuc = [];
const not = (ad, ok, ek = "") => {
  sonuc.push({ ad, ok });
  console.log(ok ? "GEÇTİ" : "KALDI", "·", ad, ek ? `· ${ek}` : "");
};
async function ayar(alanlar) {
  const r = await fetch(`${S}/yonetim/ayar?kod=${KOD}`, { method: "POST", body: new URLSearchParams(alanlar), redirect: "manual" });
  if (r.status !== 303) throw new Error("ayar kaydedilemedi: " + r.status);
}
const durum = async (cihaz, yokla = false) => (await fetch(`${S}/api/durum?cihaz=${cihaz}${yokla ? "&yokla=1" : ""}`)).json();
const rcYaz = (veri) => fs.writeFileSync(RC, JSON.stringify(veri));
// Satın alma kimliği sunucuda tekildir (paket.id): her çalıştırma kendi kimliklerini kullanır, yoksa önceki
// çalıştırmanın satın alması (harcanmış hâliyle) geri yükleme gibi yeni cihaza taşınır.
const CALISMA = randomBytes(4).toString("hex");
const satinAlma = (id, gunOnce = 0) => ({ id: `${id}-${CALISMA}`, purchase_date: new Date(Date.now() - gunOnce * 86400e3).toISOString(), is_sandbox: true, store: "app_store" });

// Canlı ders: sunucu her 30 sn'de ve sonda kullanımı yazar. Kapanınca kodu döner.
function ders(cihaz, sureMs) {
  return new Promise((coz) => {
    const ws = new WebSocket(`ws://127.0.0.1:8787/api/canli?cihaz=${cihaz}&proje=serbest&adim=0&platform=deneme`);
    let kod = null, hazir = null, nabiz;
    ws.onmessage = (m) => {
      let x = {};
      try { x = JSON.parse(m.data); } catch {}
      if (x.type === "atolyem.hazir") {
        hazir = x.kalan_sn;
        nabiz = setInterval(() => ws.send('{"type":"ping"}'), 2000); // susan telefonun süresi işlemez (0.13.9)
      }
      if (x.type === "atolyem.durdu") kod = x.kod;
    };
    const t = setTimeout(() => ws.close(1000, "bitti"), sureMs);
    ws.onclose = () => { clearTimeout(t); clearInterval(nabiz); setTimeout(() => coz({ kod, hazir }), 1500); };
  });
}

const eski = JSON.parse(fs.existsSync(RC) ? fs.readFileSync(RC, "utf8") || "{}" : "{}");
try {
  await ayar({ satis_acik: "1", rc_ios: "appl_yerel_deneme", ucretsiz_sn: "40", oturum_max_sn: "600", paket_gun: "0", hoca_dk: "45", usta_dk: "65", ip_gunluk_sn: "100000", gunluk_tavan_sn: "100000" });
  const A = "paket-" + randomBytes(8).toString("hex");
  const B = "paket-" + randomBytes(8).toString("hex");

  // 1) Satın almadan önce: yalnız ücretsiz süre
  let d = await durum(A);
  not("paketsiz durum", d.paket_sn === 0 && d.kalan_sn === 40 && d.taban_kalan_sn === 40, JSON.stringify({ kalan: d.kalan_sn, taban: d.taban_kalan_sn, paket: d.paket_sn }));
  not("ürün listesi", d.paketler && d.paketler.atolyem_ek_10 === 10 && d.paketler.atolyem_ek_30 === 30 && d.paket_gun === 0, JSON.stringify(d.paketler));

  // 2) 10 dk paket alındı: yoklamada bir kez yazılır, ikinci yoklama çift yazmaz
  rcYaz({ ...eski, [A]: { entitlements: {}, subscriptions: {}, non_subscriptions: { atolyem_ek_10: [satinAlma("rc_p_a1")] } } });
  d = await durum(A, true);
  not("paket yazıldı", d.paket_sn === 600 && d.kalan_sn === 640 && d.paket_bitis === null, JSON.stringify({ kalan: d.kalan_sn, paket: d.paket_sn, bitis: d.paket_bitis }));
  await bekle(3600); // aynı cihaza RevenueCat sıklık sınırı (3 sn)
  d = await durum(A, true);
  not("ikinci yoklama çift yazmaz", d.paket_sn === 600, String(d.paket_sn));

  // 3) 75 sn ders: ilk 40 sn ücretsiz süreden, kalanı paketten
  const r1 = await ders(A, 75_000);
  d = await durum(A);
  const paketten = 600 - d.paket_sn;
  not("ders açıldı (toplam süreyle)", r1.hazir === 640, `hazir kalan_sn ${r1.hazir}, kapanış ${r1.kod}`);
  not("ücretsiz süre bitti", d.taban_kalan_sn === 0, String(d.taban_kalan_sn));
  not("aşan süre paketten düştü", paketten >= 30 && paketten <= 40, `paketten ${paketten} sn, kalan ${d.paket_sn}`);

  // 4) Paketsiz, süresi bitmiş cihaz derse giremez
  const r2 = await ders(B, 40_000);
  d = await durum(B);
  not("B ücretsiz süresini bitirdi", d.taban_kalan_sn <= 5, `taban ${d.taban_kalan_sn}, kapanış ${r2.kod}`);
  const r3 = await ders(B, 3000);
  const bKota = r3.kod === "kota" || d.kalan_sn >= 15;
  not("süresi biten cihaz (paketsiz) kota alır ya da birkaç sn kalır", bKota, `kod ${r3.kod}, kalan ${d.kalan_sn}`);

  // 5) Abone: önce aylık dakika, paket dokunulmaz; iki paket (10 + 30) toplanır
  rcYaz({
    ...eski,
    [B]: {
      entitlements: { hoca: { expires_date: new Date(Date.now() + 20 * 86400e3).toISOString(), purchase_date: new Date(Date.now() - 10 * 86400e3).toISOString(), product_identifier: "atolyem_hoca_aylik" } },
      subscriptions: { atolyem_hoca_aylik: { is_sandbox: true } },
      non_subscriptions: { atolyem_ek_10: [satinAlma("rc_p_b1")], atolyem_ek_30: [satinAlma("rc_p_b2")] },
    },
  });
  d = await durum(B, true);
  not("abone + iki paket", d.plan === "hoca" && d.paket_sn === 2400 && d.taban_kalan_sn === 45 * 60 && d.kalan_sn === 45 * 60 + 2400, JSON.stringify({ plan: d.plan, taban: d.taban_kalan_sn, paket: d.paket_sn, kalan: d.kalan_sn }));
  const r4 = await ders(B, 35_000);
  d = await durum(B);
  not("abone dersi aylık dakikadan düştü", d.paket_sn === 2400 && d.taban_kalan_sn < 45 * 60, `taban ${d.taban_kalan_sn}, paket ${d.paket_sn}, kapanış ${r4.kod}`);

  // 6) Geri yükleme: A'nın satın alması B'ye aktarılırsa kalan süresi B'ye geçer
  rcYaz({
    ...eski,
    [A]: { entitlements: {}, subscriptions: {}, non_subscriptions: {} },
    [B]: { entitlements: {}, subscriptions: {}, non_subscriptions: { atolyem_ek_10: [satinAlma("rc_p_a1"), satinAlma("rc_p_b1")], atolyem_ek_30: [satinAlma("rc_p_b2")] } },
  });
  await bekle(3600);
  const oncekiA = (await durum(A)).paket_sn;
  d = await durum(B, true);
  const sonA = (await durum(A)).paket_sn;
  not("aktarılan paket yeni cihaza geçti", sonA === 0 && d.paket_sn === 2400 + oncekiA, `A ${oncekiA} → ${sonA}, B ${d.paket_sn}`);
} catch (e) {
  not("deneme hatasız bitti", false, String(e && e.stack || e));
} finally {
  rcYaz(eski);
  await ayar({ satis_acik: "0", ucretsiz_sn: "600", ip_gunluk_sn: "2400", gunluk_tavan_sn: "18000" }).catch(() => {});
}
const kalan = sonuc.filter((x) => !x.ok).length;
console.log(`ÖZET: ${sonuc.length - kalan}/${sonuc.length} geçti`);
process.exit(kalan ? 1 : 0);
