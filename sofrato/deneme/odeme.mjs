// Ödeme durumları denemesi (yerel düzen, tarayıcısız; mağaza ve RevenueCat taklittir): parasını ödeyen kişinin planı ve dakikaları
// bildirim aksayınca, RevenueCat yanıt vermeyince, yenileme gecikince ve pişirme sırasında ay dönünce de yerinde kalıyor mu.
// Önce: sofrato/deneme/baslat.sh. Çalıştırma: node sofrato/deneme/odeme.mjs [alim,bildirim,yenileme,erken,gecikme,yanitsiz,ay,dakika]
// Hepsi yaklaşık 2,5 dakika sürer; bölüm adı verilirse yalnız o bölümler. Değiştirdiği ayarları sonda eski hâline döndürür.
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";

const D = process.env.SOFRATO_DENEME || "/tmp/sofrato-deneme";
const S = "http://127.0.0.1:8787";
const MODEL = "http://127.0.0.1:8790";
const KOD = "yerel-test-kodu-1234";
const RC = `${D}/kayit/rc-durum.json`;
const GUN = 86400e3;
const SAAT = 3600e3;
const secim = (process.argv[2] || "").split(",").filter(Boolean);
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
const yeni = (ad) => `odeme-${ad}-${randomBytes(6).toString("hex")}`;
const sql = (komut) => execFileSync("npx", ["wrangler", "d1", "execute", "sofrato-db", "--local", "--command", komut], { cwd: `${D}/sunucu`, stdio: "ignore" });
const ozet = (d) => `plan ${d.plan}, plandan ${d.taban_kalan_sn} sn, ek ${d.paket_sn} sn`;

// ---------- sahte RevenueCat ----------
const eskiRc = JSON.parse(fs.existsSync(RC) ? fs.readFileSync(RC, "utf8") || "{}" : "{}");
const musteri = { ...eskiRc };
const rcYaz = (cihaz, m) => {
  musteri[cihaz] = { entitlements: {}, subscriptions: {}, non_subscriptions: {}, ...m };
  fs.writeFileSync(RC, JSON.stringify(musteri));
};
const iso = (ms) => new Date(ms).toISOString();
/** Etkin (ya da yeni bitmiş) abonelik: ek alanlar RevenueCat'in subscriptions kaydına girer. */
function abonelik({ urun = "sofrato_sef_aylik", bas, bitis, ek = {}, hak = {} }) {
  const plan = urun.includes("bassef") ? "bassef" : "sef";
  const ortak = { purchase_date: iso(bas), expires_date: bitis == null ? null : iso(bitis) };
  return {
    entitlements: { [plan]: { ...ortak, grace_period_expires_date: null, product_identifier: urun, ...hak } },
    subscriptions: { [urun]: { ...ortak, original_purchase_date: iso(bas), store: "app_store", is_sandbox: true, store_transaction_id: randomBytes(6).toString("hex"), unsubscribe_detected_at: null, billing_issues_detected_at: null, grace_period_expires_date: null, refunded_at: null, auto_resume_date: null, ...ek } },
  };
}
const ekAlim = (urun = "sofrato_ek_10") => ({ [urun]: [{ id: "rc_" + randomBytes(6).toString("hex"), purchase_date: iso(Date.now()), is_sandbox: true, store: "app_store" }] });
/** Takvime göre bir ay önce, aynı gün ve saat (abonelik ayı da böyle sayılır). Ay kısaysa (31 Mart gibi) o günü olan önceki aya gidilir. */
function ayOnce(ms, n = 1) {
  const t = new Date(ms);
  t.setUTCMonth(t.getUTCMonth() - n);
  return t.getUTCDate() === new Date(ms).getUTCDate() ? t.getTime() : ayOnce(ms, n + 1);
}
/** RevenueCat'in bildirimi; dönen HTTP kodu 200 değilse RevenueCat aynı olayı sonra yeniden gönderir. */
const bildir = async (alan) => {
  const olay = { id: "olay_" + randomBytes(8).toString("hex"), event_timestamp_ms: Date.now(), environment: "SANDBOX", store: "APP_STORE", ...alan };
  const r = await fetch(`${S}/api/odeme/revenuecat`, { method: "POST", body: JSON.stringify({ api_version: "1.0", event: olay }) });
  return { kod: r.status, olay };
};

/** Canlı şef: bağlanır, sureMs sonra kapatır (kendisi kapanırsa beklemez). kod: kapanış nedeni, hazir: başta verilen süre. */
function ders(cihaz, sureMs) {
  return new Promise((coz) => {
    const ws = new WebSocket(`ws://127.0.0.1:8787/api/canli?cihaz=${cihaz}&tarif=serbest&adim=0&platform=deneme`);
    const d = { kod: null, hazir: null };
    const nabiz = setInterval(() => ws.readyState === 1 && ws.send('{"type":"ping"}'), 5000);
    const t = setTimeout(() => ws.close(1000, "bitti"), sureMs);
    ws.onmessage = (m) => {
      let x = {};
      try { x = JSON.parse(m.data); } catch {}
      if (x.type === "sofrato.hazir") d.hazir = x.kalan_sn;
      if (x.type === "sofrato.durdu") d.kod = x.kod;
    };
    ws.onclose = () => { clearTimeout(t); clearInterval(nabiz); setTimeout(() => coz(d), 1500); };
  });
}

const BOLUM = {
  // İlk satın alma: bildirimle ve uygulamanın sormasıyla
  async alim() {
    const A = yeni("abone"), E = yeni("ek"), O = yeni("omur");
    const simdi = Date.now();
    rcYaz(A, abonelik({ bas: simdi, bitis: simdi + 30 * GUN }));
    const b = await bildir({ type: "INITIAL_PURCHASE", app_user_id: A, product_id: "sofrato_sef_aylik", price: 1, currency: "TRY" });
    let d = await durum(A);
    not("abonelik bildirimle açılır", b.kod === 200 && d.plan === "sef" && d.taban_kalan_sn === 2700, `${b.kod}, ${ozet(d)}`);
    rcYaz(E, { non_subscriptions: ekAlim() });
    const n = await bildir({ type: "NON_RENEWING_PURCHASE", app_user_id: E, product_id: "sofrato_ek_10" });
    const n2 = await fetch(`${S}/api/odeme/revenuecat`, { method: "POST", body: JSON.stringify({ event: n.olay }) });
    d = await durum(E);
    not("ek dakika bildirimle bir kez yazılır (aynı bildirim iki kez gelse de)", n.kod === 200 && n2.status === 200 && d.paket_sn === 600, `${n.kod}, ${n2.status}, ${ozet(d)}`);
    not("sunucu kaç ek alım işlediğini söyler", d.paket_adet === 1, `paket_adet ${d.paket_adet}`);
    // Mağazada süresiz verilen yetki (hediye): ilk aydan sonra da sürer.
    rcYaz(O, abonelik({ urun: "rc_promo_sef_lifetime", bas: simdi - 40 * GUN, bitis: null, ek: { store: "promotional" } }));
    d = await durum(O, true);
    not("süresiz yetki bir ay sonra kapanmaz", d.plan === "sef", ozet(d));
  },

  // Bildirim geldiğinde RevenueCat okunamıyor: hak kaybolmamalı
  async bildirim() {
    const A = yeni("kesik"), B = yeni("eski"), C = yeni("yeni"), Y = yeni("hizli");
    rcYaz(A, { non_subscriptions: ekAlim(), _http: 503 });
    const b1 = await bildir({ type: "NON_RENEWING_PURCHASE", app_user_id: A, product_id: "sofrato_ek_10" });
    not("RevenueCat okunamazsa bildirim geri çevrilir (yeniden gönderilsin)", b1.kod >= 500, `yanıt ${b1.kod}`);
    delete musteri[A]._http;
    rcYaz(A, musteri[A]);
    if (b1.kod >= 500) await fetch(`${S}/api/odeme/revenuecat`, { method: "POST", body: JSON.stringify({ event: b1.olay }) });
    let d = await durum(A);
    not("yeniden gönderilen bildirimle dakikalar gelir", d.paket_sn === 600, ozet(d));

    // Abonelik eski telefondan yenisine geçti; eski telefonun kaydı okunamadı.
    const simdi = Date.now();
    rcYaz(B, abonelik({ bas: simdi - GUN, bitis: simdi + 29 * GUN }));
    await durum(B, true);
    await bekle(3200); // aynı cihaza RevenueCat sıklık sınırı (3 sn)
    rcYaz(C, abonelik({ bas: simdi - GUN, bitis: simdi + 29 * GUN }));
    rcYaz(B, { _http: 500 });
    const t = await bildir({ type: "TRANSFER", transferred_from: [B], transferred_to: [C] });
    d = await durum(C);
    not("iki cihazdan biri okunamazsa bildirim geri çevrilir, okunan cihazın aboneliği yine açılır", t.kod >= 500 && d.plan === "sef", `yanıt ${t.kod}, yeni telefon: ${ozet(d)}`);
    rcYaz(B, {});
    await bekle(3200);
    const t2 = await fetch(`${S}/api/odeme/revenuecat`, { method: "POST", body: JSON.stringify({ event: t.olay }) });
    not("yinelenen aktarım bildirimi iki cihazı da düzeltir", t2.status === 200 && (await durum(B)).plan === "ucretsiz" && (await durum(C)).plan === "sef", `yanıt ${t2.status}`);

    // Uygulama az önce sordu (3 sn sınırı), satın alma tam o arada düştü: bildirim yeniden okur.
    rcYaz(Y, abonelik({ bas: simdi - GUN, bitis: simdi + 29 * GUN }));
    await durum(Y, true);
    rcYaz(Y, { ...musteri[Y], non_subscriptions: ekAlim(), _http: 503 });
    const h = await bildir({ type: "NON_RENEWING_PURCHASE", app_user_id: Y, product_id: "sofrato_ek_10" });
    not("sıklık sınırına takılan bildirim de okunamazsa geri çevrilir", h.kod >= 500, `yanıt ${h.kod}`);
  },

  // Yenilendi ama bildirim hiç gelmedi
  async yenileme() {
    const A = yeni("sef"), B = yeni("bassef");
    let simdi = Date.now();
    const bitis = simdi + 5000;
    rcYaz(A, abonelik({ bas: ayOnce(bitis), bitis }));
    rcYaz(B, abonelik({ urun: "sofrato_bassef_aylik", bas: ayOnce(bitis), bitis }));
    const once = [await durum(A, true), await durum(B, true)];
    await bekle(bitis - Date.now() + 800);
    rcYaz(A, abonelik({ bas: bitis, bitis: bitis + 30 * GUN }));
    rcYaz(B, abonelik({ urun: "sofrato_bassef_aylik", bas: bitis, bitis: bitis + 30 * GUN }));
    const g = await ders(A, 2000);
    not("yenileme bildirimi gelmese de abone şefe bağlanır", once[0].plan === "sef" && g.hazir > 2600, `önce ${once[0].plan}, sonra ${g.hazir ?? g.kod}`);
    const d = await durum(B);
    not("yenileme bildirimi gelmese de uygulama açılınca plan ve günlük tarif okuma hakkı görünür", d.plan === "bassef" && d.desen?.sinirsiz === true, `${ozet(d)}, okuma ${JSON.stringify(d.desen)}`);
    await bekle(3200);
    // Dönem bitti ve gerçekten yenilenmedi: plan kapanır, ek dakika kalır.
    const C = yeni("biten");
    simdi = Date.now();
    rcYaz(C, { ...abonelik({ bas: ayOnce(simdi + 4000), bitis: simdi + 4000 }), non_subscriptions: ekAlim("sofrato_ek_30") });
    await durum(C, true);
    await bekle(4500);
    const c = await durum(C);
    not("yenilenmeyen abonelik kapanır, ek dakika kalır", c.plan === "ucretsiz" && c.paket_sn === 1800, ozet(c));
    // Dönemi günler önce bitmiş görünen, bu arada yenilenmiş abone uygulamayı haftalar sonra açıyor.
    const G = yeni("uzunara");
    simdi = Date.now();
    rcYaz(G, abonelik({ bas: simdi - 20 * GUN, bitis: simdi + 10 * GUN }));
    await durum(G, true);
    sql(`UPDATE cihaz SET plan_bitis = ${simdi - 20 * GUN}, plan_olay_ms = 0 WHERE id = '${G}'`);
    const u = await durum(G);
    not("yenilemesi haftalar önce kaçmış abonenin planı uygulama açılınca görünür", u.plan === "sef" && u.taban_kalan_sn === 2700, ozet(u));
  },

  // Apple yenilemenin parasını dönem başlamadan önce (24 saate kadar) alabilir: yeni dönemin başlangıcı bir süre gelecektedir
  async erken() {
    await ayar({ sef_dk: "1" }); // ayda 60 sn
    const A = yeni("erken"), bitis = Math.floor(Date.now() / 1000) * 1000 + 24000;
    rcYaz(A, abonelik({ bas: ayOnce(bitis), bitis }));
    await durum(A, true);
    await ders(A, 5000);
    const once = (await durum(A)).taban_kalan_sn;
    await bekle(3200);
    rcYaz(A, abonelik({ bas: bitis, bitis: bitis + 30 * GUN }));
    await bildir({ type: "RENEWAL", app_user_id: A, product_id: "sofrato_sef_aylik", purchased_at_ms: bitis });
    const ara = await durum(A);
    not("yenileme erken gelince süren ayın kalanı ve yenilenme günü değişmez", bitis > Date.now() && ara.plan === "sef" && ara.taban_kalan_sn === once && once < 58 && ara.yenilenme === bitis, `önce ${once}, sonra ${ozet(ara)}, yenilenmeye ${Math.round((ara.yenilenme - Date.now()) / 1000)} sn`);
    await ders(A, 3000);
    const son = (await durum(A)).taban_kalan_sn;
    await bekle(bitis - Date.now() + 500);
    const d = await durum(A);
    not("yeni ay başlayınca dakikaları tam gelir, önce harcanan ondan düşmez", son < 58 && d.plan === "sef" && d.taban_kalan_sn === 60, `ay başlamadan ${son}, başlayınca ${ozet(d)}`);
    await ayar({ sef_dk: "45" });
  },

  // Google'da dönem bitince yenileme saatler sonra bildirilebiliyor; o arada yetki boş görünür
  async gecikme() {
    const simdi = Date.now();
    const kur = async (ad, once, ek, hak) => {
      const c = yeni(ad);
      rcYaz(c, abonelik({ bas: ayOnce(simdi - once), bitis: simdi - once, ek, hak }));
      return durum(c, true);
    };
    let d = await kur("google", SAAT, { store: "play_store" });
    not("Google yenilemesi bir saat gecikince abonelik sürer", d.plan === "sef", ozet(d));
    d = await kur("google7", 7 * SAAT, { store: "play_store" });
    not("yedi saat geçince sürmez", d.plan === "ucretsiz", ozet(d));
    d = await kur("iptal", SAAT, { store: "play_store", unsubscribe_detected_at: iso(simdi - 5 * GUN) });
    not("iptal edilen abonelik dönem sonunda kapanır", d.plan === "ucretsiz", ozet(d));
    d = await kur("sorun", SAAT, { store: "play_store", billing_issues_detected_at: iso(simdi - SAAT) });
    not("ödemesi alınamayan abonelik ek süre yoksa kapanır", d.plan === "ucretsiz", ozet(d));
    d = await kur("askida", SAAT, { store: "play_store", auto_resume_date: iso(simdi + 20 * GUN) });
    not("duraklatılan abonelik kapanır", d.plan === "ucretsiz", ozet(d));
    d = await kur("iade", SAAT, { store: "play_store", refunded_at: iso(simdi - SAAT) });
    not("iade edilen abonelik kapanır", d.plan === "ucretsiz", ozet(d));
    d = await kur("apple", SAAT, { store: "app_store" });
    not("App Store'da böyle bir gecikme yok, kapanır", d.plan === "ucretsiz", ozet(d));
    d = await kur("eksure", SAAT, { store: "app_store", billing_issues_detected_at: iso(simdi - SAAT), grace_period_expires_date: iso(simdi + 2 * GUN) }, { grace_period_expires_date: iso(simdi + 2 * GUN) });
    not("mağazanın verdiği ek sürede plan sürer", d.plan === "sef", ozet(d));

    // Üst plan bitti, alt plana geçildi: ödenmiş plan sürer, bitenin yenilenmesi beklenmez.
    const G = yeni("gecis"), biten = abonelik({ urun: "sofrato_bassef_aylik", bas: ayOnce(simdi - SAAT), bitis: simdi - SAAT, ek: { store: "play_store" } });
    const yeniPlan = abonelik({ bas: simdi - SAAT, bitis: simdi - SAAT + 30 * GUN, ek: { store: "play_store" } });
    rcYaz(G, { entitlements: { ...biten.entitlements, ...yeniPlan.entitlements }, subscriptions: { ...biten.subscriptions, ...yeniPlan.subscriptions } });
    d = await durum(G, true);
    not("üst plan bitip alt plana geçilince ödenmiş yeni plan ve dakikası görünür", d.plan === "sef" && d.taban_kalan_sn === 2700, ozet(d));

    // Bekleme süresinde önceki ayın kalanı geçerli; yeni ayın dakikası yenileme kesinleşince gelir.
    await ayar({ sef_dk: "1" });
    const A = yeni("bekleyen"), bitis = Date.now() + 9000;
    rcYaz(A, abonelik({ bas: ayOnce(bitis), bitis, ek: { store: "play_store" } }));
    await durum(A, true);
    await ders(A, 5000);
    const harcanan = (await durum(A)).taban_kalan_sn;
    await bekle(bitis - Date.now() + 1000);
    const ara = await durum(A);
    not("gecikme sırasında önceki ayın kalanı sürer", ara.plan === "sef" && ara.taban_kalan_sn === harcanan && harcanan < 58, `önce ${harcanan}, arada ${ozet(ara)}`);
    await bekle(3200);
    rcYaz(A, abonelik({ bas: bitis, bitis: bitis + 30 * GUN, ek: { store: "play_store" } }));
    await bildir({ type: "RENEWAL", app_user_id: A, product_id: "sofrato_sef_aylik", store: "PLAY_STORE" });
    const son = await durum(A);
    not("yenileme gelince yeni ayın dakikası açılır", son.plan === "sef" && son.taban_kalan_sn === 60, ozet(son));
    await ayar({ sef_dk: "45" });
  },

  // RevenueCat hiç yanıt vermiyor
  async yanitsiz() {
    const A = yeni("asili"), B = yeni("kapida");
    rcYaz(A, { non_subscriptions: ekAlim(), _bekle: 25000 });
    const t0 = Date.now();
    const d = await Promise.race([durum(A, true), bekle(15000).then(() => null)]);
    not("RevenueCat susunca uygulama 10 saniye içinde yanıt alır", !!d && Date.now() - t0 < 10000, `${Date.now() - t0} ms`);
    const bitis = Date.now() + 4000;
    rcYaz(B, abonelik({ bas: ayOnce(bitis), bitis }));
    await durum(B, true);
    await bekle(4600);
    rcYaz(B, { _http: 503 });
    const g = await ders(B, 1500);
    not("dönem yeni bittiyse ve RevenueCat okunamıyorsa abone kapıda kalmaz", g.hazir > 2600, String(g.hazir ?? g.kod));
    rcYaz(B, { _bekle: 25000 });
    await bekle(3200);
    const t1 = Date.now();
    const y = await durum(B, true);
    not("dönem yeni bittiyse ve RevenueCat susuyorsa da uygulama 10 saniye içinde yanıt alır", Date.now() - t1 < 10000 && y.plan === "sef", `${Date.now() - t1} ms, ${ozet(y)}`);
  },

  // Pişirme sürerken abonelik ayı dönüyor (yıllık plan ya da yenilenmiş aylık)
  async ay() {
    await ayar({ sef_dk: "0.3" }); // ayda 18 sn
    const P = yeni("paketli"), Q = yeni("paketsiz");
    const donum = Date.now() + 24000;
    const yillik = (once = 0) => abonelik({ urun: "sofrato_sef_yillik", bas: ayOnce(donum) - once, bitis: donum - once + 330 * GUN }); // iki ayrı abone: biri 1 sn önce almış
    rcYaz(P, { ...yillik(), non_subscriptions: ekAlim() });
    rcYaz(Q, yillik(1000));
    await Promise.all([durum(P, true), durum(Q, true)]);
    const [p] = await Promise.all([ders(P, 40000), (async () => {
      await bekle(donum - Date.now() - 12000); // 18 sn'lik hak bitmeden 6 sn önce ay döner
      const q = await ders(Q, 25000);
      not("hak biterken ay döndüyse şef susmaz, uygulama yeniden bağlanır", q.kod === "yenile", `kapanış ${q.kod}`);
      const q2 = await durum(Q);
      not("yeni ayın dakikası yerinde", q2.plan === "sef" && q2.taban_kalan_sn >= 10, ozet(q2));
    })()]);
    const d = await durum(P);
    const paketten = 600 - d.paket_sn;
    not("ay dönünce önce yeni ayın dakikası harcanır, ek dakika korunur", p.hazir >= 600 && paketten >= 1 && paketten <= 14, `40 sn pişirmede ek dakikadan ${paketten} sn düştü`);
    await ayar({ sef_dk: "45" });
  },

  // Dakika yalnız şef bağlıyken ve bir kez düşer
  async dakika() {
    const A = yeni("sayim"), K = yeni("kapali");
    const simdi = Date.now();
    rcYaz(A, abonelik({ bas: simdi, bitis: simdi + 30 * GUN }));
    rcYaz(K, abonelik({ bas: simdi - 1000, bitis: simdi - 1000 + 30 * GUN }));
    await Promise.all([durum(A, true), durum(K, true)]);
    await fetch(`${MODEL}/red?durum=402&kac=1&govde=yok`);
    const k = await ders(K, 8000);
    let d = await durum(K);
    not("şef bağlanamazsa dakika düşmez", k.kod === "yogun" && d.taban_kalan_sn === 2700, `kapanış ${k.kod}, ${ozet(d)}`);
    // 34 sn: 30 sn'lik ara yazım ile kapanış yazımı birlikte bir kez sayılır.
    await ders(A, 34000);
    d = await durum(A);
    const dusen = 2700 - d.taban_kalan_sn;
    not("ara yazım ve kapanış yazımı süreyi iki kez saymaz", dusen >= 32 && dusen <= 35, `34 sn'de ${dusen} sn düştü`);
    // Aynı telefon yeniden bağlanınca eski oturum kapanır.
    const [e1, e2] = await Promise.all([ders(A, 9000), bekle(3000).then(() => ders(A, 6000))]);
    const d2 = await durum(A);
    const iki = d.taban_kalan_sn - d2.taban_kalan_sn;
    not("yeniden bağlanan telefonun eski oturumu kapanır, süre bir kez sayılır", e1.kod === "yeni_baglanti" && e2.hazir > 0 && iki >= 7 && iki <= 11, `eski ${e1.kod}, 9 sn'de ${iki} sn düştü`);
    // Verilerimi sil: ödenen plan ve ek dakika kalır.
    rcYaz(A, { ...musteri[A], non_subscriptions: ekAlim() });
    await durum(A, true);
    const once = await durum(A);
    await fetch(`${S}/api/sil`, { method: "POST", body: JSON.stringify({ cihaz: A }) });
    const sonra = await durum(A);
    not("verilerini silen kişinin planı ve kalan dakikası değişmez", once.paket_sn === 600 && sonra.plan === "sef" && sonra.kalan_sn === once.kalan_sn, `${ozet(once)} → ${ozet(sonra)}`);
  },
};

const sayfa = await (await fetch(`${S}/yonetim?kod=${KOD}`)).text();
const once = Object.fromEntries(["satis_acik", "rc_ios", "ucretsiz_sn", "ip_gunluk_sn", "gunluk_tavan_sn", "odemeli_tavan_sn", "sef_dk", "bassef_dk", "desen_acik", "inceleme_bitis"]
  .map((k) => [k, (sayfa.match(new RegExp(`name="${k}" value="([^"]*)"`)) || [])[1]]).filter(([, v]) => v !== undefined));
try {
  // Ücretsiz süre 0: şefe yalnız parası ödenmiş dakikayla girilir.
  await ayar({ satis_acik: "1", rc_ios: "appl_yerel_deneme", ucretsiz_sn: "0", ip_gunluk_sn: "100000", gunluk_tavan_sn: "100000", odemeli_tavan_sn: "1000000", sef_dk: "45", bassef_dk: "65", desen_acik: "1", inceleme_bitis: "2020-01-01T00:00:00Z" });
  for (const ad of secim.length ? secim : Object.keys(BOLUM)) {
    console.log(`— ${ad}`);
    await BOLUM[ad]().catch((e) => not(`${ad} hatasız bitti`, false, String((e && e.stack) || e)));
  }
} catch (e) {
  not("deneme hatasız bitti", false, String((e && e.stack) || e));
} finally {
  fs.writeFileSync(RC, JSON.stringify(eskiRc));
  await fetch(`${MODEL}/red?durum=429&kac=0`).catch(() => {});
  await ayar(once).catch(() => {});
}
const kalan = sonuc.filter((x) => !x.ok).length;
console.log(`ÖZET: ${sonuc.length - kalan}/${sonuc.length} geçti`);
process.exit(kalan ? 1 : 0);
