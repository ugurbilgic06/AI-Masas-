// Dakika paketi denemesi (yerel düzen): RevenueCat'teki tüketilebilir satın alma paket bakiyesine
// bir kez yazılır; ücretsiz ya da plan süresi bitince canlı okuma süresi paketten düşer; abone önce aylık dakikasını harcar.
// Önce: mantia/deneme/baslat.sh. Çalıştırma: node mantia/deneme/paket.mjs (yaklaşık 2,5 dakika sürer)
// Denemede ucretsiz_sn 40, satış açık, ağ ve gün tavanı yüksek olur; sonda bunlar varsayılana döner.
import fs from "node:fs";
import { randomBytes } from "node:crypto";

const D = process.env.MANTIA_DENEME || "/tmp/mantia-deneme";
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
// Satın alma kimliği her çalıştırmada yeni: aynı kimlik yeniden kullanılırsa sunucu bunu geri yükleme sayar ve önceki
// denemeden kalan süreyi taşır.
const NO = randomBytes(4).toString("hex");
const satinAlma = (id, gunOnce = 0) => ({ id: `${id}_${NO}`, purchase_date: new Date(Date.now() - gunOnce * 86400e3).toISOString(), is_sandbox: true, store: "app_store" });

// Canlı okuma (sesli harita sohbeti): sunucu her 30 sn'de ve sonda kullanımı yazar. Kapanınca kodu döner.
function okuma(cihaz, sureMs) {
  return new Promise((coz) => {
    const ws = new WebSocket(`ws://127.0.0.1:8787/api/canli?cihaz=${cihaz}&tur=harita&rehber=orion&platform=deneme`);
    let kod = null, hazir = null;
    ws.onmessage = (m) => {
      let x = {};
      try { x = JSON.parse(m.data); } catch {}
      if (x.type === "mantia.hazir") hazir = x.kalan_sn;
      if (x.type === "mantia.durdu") kod = x.kod;
    };
    const t = setTimeout(() => ws.close(1000, "bitti"), sureMs);
    ws.onclose = () => { clearTimeout(t); setTimeout(() => coz({ kod, hazir }), 1500); };
  });
}

const eski = JSON.parse(fs.existsSync(RC) ? fs.readFileSync(RC, "utf8") || "{}" : "{}");
try {
  await ayar({ satis_acik: "1", rc_ios: "appl_yerel_deneme", ucretsiz_sn: "40", oturum_max_sn: "600", paket_gun: "0", plus_dk: "55", pro_dk: "80", ip_gunluk_sn: "100000", gunluk_tavan_sn: "100000" });
  const A = "paket-" + randomBytes(8).toString("hex");
  const B = "paket-" + randomBytes(8).toString("hex");

  // 1) Satın almadan önce: yalnız ücretsiz süre
  let d = await durum(A);
  not("paketsiz durum", d.paket_sn === 0 && d.kalan_sn === 40 && d.taban_kalan_sn === 40, JSON.stringify({ kalan: d.kalan_sn, taban: d.taban_kalan_sn, paket: d.paket_sn }));
  not("ürün listesi", d.paketler && d.paketler.mantia_dk_15 === 15 && d.paketler.mantia_dk_45 === 45 && d.paket_gun === 0, JSON.stringify(d.paketler));

  // 2) 15 dk paket alındı: yoklamada bir kez yazılır, ikinci yoklama çift yazmaz
  rcYaz({ ...eski, [A]: { entitlements: {}, subscriptions: {}, non_subscriptions: { mantia_dk_15: [satinAlma("rc_p_a1")] } } });
  d = await durum(A, true);
  not("paket yazıldı", d.paket_sn === 900 && d.kalan_sn === 940 && d.paket_bitis === null, JSON.stringify({ kalan: d.kalan_sn, paket: d.paket_sn, bitis: d.paket_bitis }));
  await bekle(3600); // aynı cihaza RevenueCat sıklık sınırı (3 sn)
  d = await durum(A, true);
  not("ikinci yoklama çift yazmaz", d.paket_sn === 900, String(d.paket_sn));

  // 3) 75 sn okuma: ilk 40 sn ücretsiz süreden, kalanı paketten
  const r1 = await okuma(A, 75_000);
  d = await durum(A);
  const paketten = 900 - d.paket_sn;
  not("okuma açıldı (toplam süreyle)", r1.hazir === 940, `hazir kalan_sn ${r1.hazir}, kapanış ${r1.kod}`);
  not("ücretsiz süre bitti", d.taban_kalan_sn === 0, String(d.taban_kalan_sn));
  not("aşan süre paketten düştü", paketten >= 30 && paketten <= 40, `paketten ${paketten} sn, kalan ${d.paket_sn}`);

  // 4) Paketsiz, süresi bitmiş cihaz okumaya giremez
  const r2 = await okuma(B, 40_000);
  d = await durum(B);
  not("B ücretsiz süresini bitirdi", d.taban_kalan_sn <= 5, `taban ${d.taban_kalan_sn}, kapanış ${r2.kod}`);
  const r3 = await okuma(B, 3000);
  const bKota = r3.kod === "kota" || d.kalan_sn >= 15;
  not("süresi biten cihaz (paketsiz) kota alır ya da birkaç sn kalır", bKota, `kod ${r3.kod}, kalan ${d.kalan_sn}`);

  // 5) Abone: önce aylık dakika, paket dokunulmaz; iki paket (15 + 45) toplanır
  rcYaz({
    ...eski,
    [B]: {
      entitlements: { plus: { expires_date: new Date(Date.now() + 20 * 86400e3).toISOString(), purchase_date: new Date(Date.now() - 10 * 86400e3).toISOString(), product_identifier: "mantia_plus_aylik" } },
      subscriptions: { mantia_plus_aylik: { is_sandbox: true } },
      non_subscriptions: { mantia_dk_15: [satinAlma("rc_p_b1")], mantia_dk_45: [satinAlma("rc_p_b2")] },
    },
  });
  d = await durum(B, true);
  not("abone + iki paket", d.plan === "plus" && d.paket_sn === 3600 && d.taban_kalan_sn === 55 * 60 && d.kalan_sn === 55 * 60 + 3600, JSON.stringify({ plan: d.plan, taban: d.taban_kalan_sn, paket: d.paket_sn, kalan: d.kalan_sn }));
  const r4 = await okuma(B, 35_000);
  d = await durum(B);
  not("abone okuması aylık dakikadan düştü", d.paket_sn === 3600 && d.taban_kalan_sn < 55 * 60, `taban ${d.taban_kalan_sn}, paket ${d.paket_sn}, kapanış ${r4.kod}`);

  // 6) Geri yükleme: A'nın satın alması B'ye aktarılırsa kalan süresi B'ye geçer
  rcYaz({
    ...eski,
    [A]: { entitlements: {}, subscriptions: {}, non_subscriptions: {} },
    [B]: { entitlements: {}, subscriptions: {}, non_subscriptions: { mantia_dk_15: [satinAlma("rc_p_a1"), satinAlma("rc_p_b1")], mantia_dk_45: [satinAlma("rc_p_b2")] } },
  });
  await bekle(3600);
  const oncekiA = (await durum(A)).paket_sn;
  d = await durum(B, true);
  const sonA = (await durum(A)).paket_sn;
  not("aktarılan paket yeni cihaza geçti", sonA === 0 && d.paket_sn === 3600 + oncekiA, `A ${oncekiA} → ${sonA}, B ${d.paket_sn}`);
} catch (e) {
  not("deneme hatasız bitti", false, String(e && e.stack || e));
} finally {
  rcYaz(eski);
  await ayar({ satis_acik: "0", ucretsiz_sn: "180", ip_gunluk_sn: "900", gunluk_tavan_sn: "18000", oturum_max_sn: "1800", plus_dk: "20", pro_dk: "60" }).catch(() => {});
}
const kalan = sonuc.filter((x) => !x.ok).length;
console.log(`ÖZET: ${sonuc.length - kalan}/${sonuc.length} geçti`);
process.exit(kalan ? 1 : 0);
