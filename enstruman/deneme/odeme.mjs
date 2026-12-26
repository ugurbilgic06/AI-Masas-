// Satın alma denemesi, sunucu tarafı (yerel, tarayıcısız): mağaza bildirimi, RevenueCat arızası, yenileme, bölge ve dakika sayımı.
// Alıcının ekranı satin-alma.mjs'de, telefondaki kodlar uygulama/test/odeme.test.ts'de denenir.
// Önce: enstruman/deneme/baslat.sh. Çalıştırma: node enstruman/deneme/odeme.mjs (yaklaşık 2 dakika). Tek başına koşar.
// Yalnız bir bölüm: node enstruman/deneme/odeme.mjs bildirim (bölümler: bildirim, bolge, yenileme, sure, silme)
import { createRequire } from "node:module";
import { readFileSync, writeFileSync, rmSync } from "node:fs";
import { randomUUID } from "node:crypto";
const D = process.env.ENSTRUMAN_DENEME || "/tmp/enstruman-deneme";
const WebSocket = createRequire(D + "/package.json")("ws");
const S = "http://127.0.0.1:8787", MODEL = "http://127.0.0.1:8790", KOD = "yerel-test-kodu-1234";
const RC = `${D}/kayit/rc-durum.json`, ARIZA = `${D}/kayit/rc-hata.txt`;
const GUN = 86400e3, DK = 60e3;
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
let kalan = 0, gecen = 0;
const not = (ad, ok, ek = "") => {
  ok ? gecen++ : kalan++;
  console.log(ok ? "GEÇTİ" : "KALDI", "·", ad, ek ? `· ${ek}` : "");
};
const bolumler = process.argv.slice(2);
const bolum = (ad) => !bolumler.length || bolumler.includes(ad);

// ---------- yerel düzen ----------
const ayar = async (alanlar) => {
  const r = await fetch(`${S}/yonetim/ayar?kod=${KOD}`, { method: "POST", body: new URLSearchParams(alanlar), redirect: "manual" });
  if (r.status !== 303) throw new Error("ayar " + r.status);
};
/** Yerel D1 (wrangler dev'in kendi inceleme ucu). */
const sql = async (metin) => {
  const r = await fetch("http://localhost:8787/cdn-cgi/local/explorer/api/d1/database/yerel-db/raw", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ sql: metin }) }).then((r) => r.json());
  if (!r.success) throw new Error("sql: " + JSON.stringify(r).slice(0, 300));
  const { columns = [], rows = [] } = r.result[0].results || {};
  return rows.map((s) => Object.fromEntries(columns.map((k, i) => [k, s[i]])));
};
const iso = (t) => new Date(t).toISOString();
const cihazAc = (ad) => `odeme-${ad}-${randomUUID().slice(0, 13)}`;
const rcOku = () => { try { return JSON.parse(readFileSync(RC, "utf8")); } catch { return {}; } };
/** RevenueCat'teki müşteri kaydı. ab: { plan, urun, bas, bit, magaza, iptal, sorun, ek süre }, ek: [{ id, urun, zaman }]. */
const sira = [];
function musteri(cihaz, { ab = null, ek = [] } = {}) {
  if (!sira.includes(cihaz)) sira.push(cihaz); // her alıcının aboneliği ayrı saniyede başlar
  const k = { entitlements: {}, subscriptions: {}, non_subscriptions: {} };
  if (ab) {
    const { plan = "hoca", urun = "enstruman_hoca_aylik", bit, magaza = "app_store", iptal = null, sorun = null, durdu = null, ekSure = null, tam = false } = ab, bas = ab.bas - (tam ? 0 : sira.indexOf(cihaz) * 1000), ilk = ab.ilk ?? bas;
    k.entitlements[plan] = { expires_date: iso(bit), grace_period_expires_date: ekSure && iso(ekSure), purchase_date: iso(bas), product_identifier: urun };
    k.subscriptions[urun] = { expires_date: iso(bit), grace_period_expires_date: ekSure && iso(ekSure), purchase_date: iso(bas), original_purchase_date: iso(ilk), store: magaza, is_sandbox: true, unsubscribe_detected_at: iptal && iso(iptal), billing_issues_detected_at: sorun && iso(sorun), auto_resume_date: durdu && iso(durdu), refunded_at: null };
  }
  for (const x of ek) (k.non_subscriptions[x.urun || "enstruman_ek_10"] ??= []).push({ id: x.id, purchase_date: iso(x.zaman || Date.now()), store: ab?.magaza || "app_store", is_sandbox: true });
  writeFileSync(RC, JSON.stringify({ ...rcOku(), [cihaz]: k }));
}
const ariza = (tur) => (tur ? writeFileSync(ARIZA, tur) : rmSync(ARIZA, { force: true }));
let olayNo = 0;
const olay = (cihaz, type, ek = {}) => ({ id: `odeme-${Date.now()}-${++olayNo}`, type, app_user_id: cihaz, product_id: "enstruman_hoca_aylik", currency: "TRY", country_code: "TR", price: 8, price_in_purchased_currency: 349.99, store: "APP_STORE", environment: "SANDBOX", event_timestamp_ms: Date.now(), ...ek });
// Deneme hızını sınırla.
let dakika = 0, soru = 0;
const sirada = async () => {
  if (dakika === Math.floor(Date.now() / DK) && ++soru > 25) await bekle(DK - (Date.now() % DK) + 200);
  if (dakika !== Math.floor(Date.now() / DK)) (dakika = Math.floor(Date.now() / DK)), (soru = 1);
};
const bildir = async (event, ms = 30_000) => {
  await sirada();
  const t = Date.now();
  const r = await fetch(`${S}/api/odeme/revenuecat`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ event }), signal: AbortSignal.timeout(ms) }).catch((e) => ({ status: 0, hata: String(e) }));
  return { durum: r.status, ms: Date.now() - t };
};
const durum = (cihaz, yokla = false) => fetch(`${S}/api/durum?cihaz=${cihaz}${yokla ? "&yokla=1" : ""}`, { signal: AbortSignal.timeout(30_000) }).then((r) => r.json(), () => ({}));
const kullanim = async (cihaz) => {
  const [c = {}] = await sql(`SELECT kullanilan_sn, donem_sn0 FROM cihaz WHERE id = '${cihaz}'`);
  const [p = {}] = await sql(`SELECT COALESCE(SUM(harcanan), 0) AS harcanan FROM paket WHERE cihaz = '${cihaz}'`);
  const [o = {}] = await sql(`SELECT COALESCE(SUM(sure_sn), 0) AS sure FROM oturum WHERE cihaz = '${cihaz}'`);
  return { taban: c.kullanilan_sn ?? 0, ek: p.harcanan, ders: o.sure };
};
/** Canlı ders açar; hazır olunca ya da geri çevrilince döner. */
function dersAc(cihaz, { yokla = true } = {}) {
  return new Promise((coz) => {
    const d = { kod: "yok", acik: true, bas: 0 };
    const ws = (d.ws = new WebSocket(`ws://127.0.0.1:8787/api/canli?cihaz=${cihaz}&enstruman=gitar&ders=gitar-1&adim=0&platform=ios&dil=tr`, { headers: { Origin: "capacitor://localhost" } }));
    d.gonder = (x) => ws.readyState === 1 && ws.send(JSON.stringify(x));
    const nabiz = setInterval(() => d.sus || !yokla || d.gonder({ type: "ping" }), 2000);
    const t = setTimeout(() => coz(d), 20_000);
    d.kapandi = new Promise((c) => (d.kapanis = c));
    d.bitir = async () => { d.gonder({ type: "bitir" }); await Promise.race([d.kapandi, bekle(3000)]); await bekle(500); };
    ws.on("message", (v) => {
      let x = {};
      try { x = JSON.parse(v.toString()); } catch {}
      if (x.type === "hoca.hazir") { d.kod = "hazir"; d.bas = Date.now(); d.kalan = x.kalan_sn; d.gonder({ type: "ping" }); clearTimeout(t); coz(d); }
      if (x.type === "hoca.durdu") { d.durdu = x.kod; if (d.kod !== "hazir") d.kod = x.kod; clearTimeout(t); coz(d); }
    });
    ws.on("error", () => coz(d));
    ws.on("close", () => { d.acik = false; clearInterval(nabiz); clearTimeout(t); d.kapanis(); coz(d); });
  });
}

const eskiRc = (() => { try { return readFileSync(RC, "utf8"); } catch { return "{}"; } })();
// Küçük dakikalar: Türkiye 1 dk, dışarısı 2 dk (Hoca); Usta 3 ve 5 dk.
await ayar({ satis_acik: "1", satis_android: "1", rc_ios: "appl_yerel_deneme", rc_android: "goog_yerel_deneme", hoca_dk: "1", hoca_dk_dis: "2", usta_dk: "3", usta_dk_dis: "5", ip_gunluk_sn: "100000", ucretsiz_sn: "600", kopuk_sn: "30" });
ariza("");
try {
  // ---------- mağaza bildirimi ----------
  if (bolum("bildirim")) {
    const simdi = Date.now();
    const ab = { bas: simdi - DK, bit: simdi + 30 * GUN };
    // İlk satın alma: bildirim gelince plan açılır.
    const a = cihazAc("ilk");
    musteri(a, { ab });
    const r1 = await bildir(olay(a, "INITIAL_PURCHASE"));
    const d1 = await durum(a);
    not("ilk abonelik: bildirimle açılır", r1.durum === 200 && d1.plan === "hoca" && d1.kalan_sn === 60, `${r1.durum}, ${d1.plan}, ${d1.kalan_sn} sn`);

    // Ek dakika: RevenueCat aynı bildirimi yineleyebilir.
    const e = cihazAc("ek");
    musteri(e, { ek: [{ id: "p-" + e }] });
    const ekOlay = olay(e, "NON_RENEWING_PURCHASE", { product_id: "enstruman_ek_10" });
    await bildir(ekOlay);
    await bildir(ekOlay);
    await durum(e, true);
    not("ek dakika: bildirimle eklenir, yinelenen bildirimde bakiye değişmez", (await durum(e)).paket_sn === 600, `${(await durum(e)).paket_sn} sn`);

    // RevenueCat hata veriyor: bildirim "alındı" sayılmaz, yinelenince hak gelir.
    const b = cihazAc("ariza"), c = cihazAc("arizaek");
    musteri(b, { ab });
    musteri(c, { ek: [{ id: "p-" + c }] });
    const bo = olay(b, "INITIAL_PURCHASE"), co = olay(c, "NON_RENEWING_PURCHASE", { product_id: "enstruman_ek_10" });
    ariza("500");
    const [rb, rc] = [await bildir(bo), await bildir(co)];
    ariza("");
    not("RevenueCat hata verirken gelen bildirim yeniden istenir (abonelik)", rb.durum >= 500, `yanıt ${rb.durum}`);
    not("RevenueCat hata verirken gelen bildirim yeniden istenir (ek dakika)", rc.durum >= 500, `yanıt ${rc.durum}`);
    await bekle(3200);
    if (rb.durum >= 500) await bildir(bo); // RevenueCat yalnız 200 dışında yanıt alınca yineler
    if (rc.durum >= 500) await bildir(co);
    const [db, dc] = [await durum(b), await durum(c)];
    const kayit = await sql(`SELECT id FROM odeme WHERE id = '${bo.id}'`);
    not("arızadan sonra yinelenen bildirim hakkı getirir, kayıt tektir", db.plan === "hoca" && dc.paket_sn === 600 && kayit.length === 1, `${db.plan}, ek ${dc.paket_sn} sn, ${kayit.length} kayıt`);

    // RevenueCat hiç yanıt vermiyor: bildirim de alıcının sorusu da asılı kalmaz.
    const f = cihazAc("asili");
    musteri(f, { ab });
    ariza("asili");
    const [rf, tf] = await Promise.all([bildir(olay(f, "INITIAL_PURCHASE"), 14_000), (async () => { const t = Date.now(); await fetch(`${S}/api/durum?cihaz=${cihazAc("soran")}&yokla=1`, { signal: AbortSignal.timeout(14_000) }).catch(() => {}); return Date.now() - t; })()]);
    ariza("");
    not("RevenueCat yanıtsızken bildirim 503 alır, uygulamanın sorusu yanıtlanır", rf.durum === 503 && tf < 13_000, `bildirim ${rf.durum || "yanıtsız"} (${rf.ms} ms), soru ${tf} ms`);

    // Uygulama satın almadan hemen önce sormuş, bildirim geldiğinde RevenueCat arızalı.
    const g = cihazAc("hemen");
    musteri(g, { ab: { bas: simdi - 40 * GUN, bit: simdi - 9 * GUN, iptal: simdi - 20 * GUN } });
    await bildir(olay(g, "EXPIRATION"));
    await sql(`INSERT OR IGNORE INTO cihaz (id, ilk, son) VALUES ('${g}', ${simdi}, ${simdi})`);
    await bekle(3100);
    await durum(g, true);
    musteri(g, { ab });
    const go = olay(g, "RENEWAL");
    ariza("500");
    const rg = await bildir(go);
    await bekle(4500);
    ariza("");
    const rg2 = rg.durum >= 500 ? await bildir(go) : null, dg = await durum(g);
    not("az önce sorulmuş cihazın bildirimi de arızada kaybolmaz", rg2?.durum === 200 && dg.plan === "hoca", `${rg.durum}, yinelenince ${rg2?.durum ?? "yok"}, ${dg.plan}`);

    // Satın almadan önce başlayan soru yavaş döner; o sırada bildirim aboneliği açmıştır.
    const y = cihazAc("yavas");
    await sql(`INSERT INTO cihaz (id, ilk, son) VALUES ('${y}', ${simdi}, ${simdi})`);
    ariza("yavas");
    let dondu = false;
    const eskiSoru = durum(y, true).finally(() => (dondu = true));
    await bekle(500);
    ariza("");
    musteri(y, { ab });
    await bildir(olay(y, "INITIAL_PURCHASE"));
    const yOnce = (await durum(y)).plan, sirali = !dondu, ySonra = (await eskiSoru).plan;
    const [satir] = await sql(`SELECT plan FROM cihaz WHERE id = '${y}'`);
    not("yavaş dönen eski yanıt, arada açılan aboneliği kapatmaz", sirali && yOnce === "hoca" && ySonra === "hoca" && satir.plan === "hoca", `${yOnce} → ${ySonra}, kayıt ${satir.plan}`);

    // İade: abonelik biter.
    const i = cihazAc("iade");
    musteri(i, { ab });
    await bildir(olay(i, "INITIAL_PURCHASE"));
    const once = (await durum(i)).plan;
    musteri(i, { ab: { ...ab, bit: Date.now() - 1000, iptal: Date.now() } });
    await bildir(olay(i, "CANCELLATION", { cancel_reason: "CUSTOMER_SUPPORT", price: -8, price_in_purchased_currency: -349.99 }));
    await bekle(4000);
    not("abonelik iade edilince biter", once === "hoca" && (await durum(i)).plan === "ucretsiz", `${once} → ${(await durum(i)).plan}`);

    // İptal: dönem sonuna kadar sürer.
    const j = cihazAc("iptal");
    musteri(j, { ab: { ...ab, iptal: Date.now() } });
    await bildir(olay(j, "CANCELLATION", { cancel_reason: "UNSUBSCRIBE" }));
    not("iptal edilen abonelik dönem sonuna kadar sürer", (await durum(j)).plan === "hoca");

    // Mağazada henüz satın alma görünmüyor.
    const u = cihazAc("bos");
    const ru = await bildir(olay(u, "INITIAL_PURCHASE")), du = await durum(u);
    not("mağazada satın alma yoksa durum değişmez", ru.durum === 200 && du.plan === "ucretsiz" && du.paket_sn === 0 && !(await sql(`SELECT id FROM odeme WHERE cihaz = '${u}'`)).length, `${ru.durum}, ${du.plan}`);
  }

  // ---------- bölge: dakika, aboneliğin ödendiği para birimine göre ----------
  if (bolum("bolge")) {
    const simdi = Date.now(), ab = { bas: simdi - DK, bit: simdi + 30 * GUN };
    const sonuc = async (ad, ...olaylar) => {
      const c = cihazAc(ad);
      musteri(c, { ab, ek: [{ id: "p-" + c }] });
      for (const [i, [tur, ek]] of olaylar.entries()) await bildir(olay(c, tur, { ...ek, event_timestamp_ms: simdi + i * 1000 }));
      return durum(c);
    };
    let d = await sonuc("dolar-tr", ["INITIAL_PURCHASE", { currency: "USD", country_code: "TR" }]);
    not("dolarla ödeyen Türkiye'deyken de dış dakikayı alır", d.bolge === "dis" && d.hak_sn === 120, `${d.bolge}, ${d.hak_sn} sn`);
    d = await sonuc("tl-de", ["INITIAL_PURCHASE", { currency: "TRY", country_code: "DE" }]);
    not("TL ile ödeyen yurt dışındayken Türkiye dakikasını alır", d.bolge === "tr" && d.hak_sn === 60, `${d.bolge}, ${d.hak_sn} sn`);
    d = await sonuc("ek-tl", ["INITIAL_PURCHASE", { currency: "EUR", country_code: "DE" }], ["NON_RENEWING_PURCHASE", { product_id: "enstruman_ek_10", currency: "TRY", country_code: "DE" }]);
    not("sonradan TL ile alınan ek dakika aboneliğin dakikasını düşürmez", d.bolge === "dis" && d.hak_sn === 120, `${d.bolge}, ${d.hak_sn} sn`);
    d = await sonuc("para-bos", ["INITIAL_PURCHASE", { currency: "USD", country_code: "US" }], ["CANCELLATION", { currency: null, country_code: "TR", cancel_reason: "UNSUBSCRIBE" }], ["CANCELLATION", { currency: "", country_code: "TR", cancel_reason: "UNSUBSCRIBE" }]);
    not("para birimi boş gelen iptal bildirimi bölgeyi değiştirmez", d.bolge === "dis" && d.hak_sn === 120, `${d.bolge}, ${d.hak_sn} sn`);
  }

  // ---------- yenileme ----------
  if (bolum("yenileme")) {
    const simdi = Date.now(), AY = 30 * GUN;
    const ayOnce = (t) => { const x = new Date(t); x.setUTCMonth(x.getUTCMonth() - 1); return x.getTime(); };
    // Aboneliği dönem sonuna yaklaşmış kur, sunucudaki dönem sonunu geçmişe al (yenileme bildirimi hiç gelmedi). Ücretsiz süresi de bitmiş.
    const kur = async (ad, ab, gec = 60_000) => {
      const c = cihazAc(ad);
      musteri(c, { ab: { bas: simdi - AY, bit: simdi + 5 * DK, ...ab } });
      await bildir(olay(c, "INITIAL_PURCHASE"));
      await durum(c);
      await sql(`UPDATE cihaz SET kullanilan_sn = kullanilan_sn + 600, plan_bitis = ${simdi - gec}, plan_olay_ms = 0 WHERE id = '${c}'`);
      return c;
    };
    const yeni = { bas: simdi - DK, bit: simdi + AY, ilk: simdi - AY };
    const a = await kur("yenilendi"), b = await kur("ders");
    musteri(a, { ab: yeni });
    musteri(b, { ab: yeni });
    const da = await durum(a);
    not("yenileme bildirimi gelmese de uygulama açılınca abonelik görünür", da.plan === "hoca" && da.taban_kalan_sn === 60, `${da.plan}, ${da.taban_kalan_sn} sn`);
    const ders = await dersAc(b);
    not("yenilenen abone derse girer, 'süren doldu' denmez", ders.kod === "hazir" && ders.kalan > 0, `${ders.kod}, kalan ${ders.kalan ?? 0} sn`);
    if (ders.kod === "hazir") await ders.bitir();
    // Aynı dönemde yeniden sorulunca kalan dakika aynıdır.
    await sql(`UPDATE cihaz SET kullanilan_sn = kullanilan_sn + 20 WHERE id = '${a}'`);
    await bekle(3100);
    const da2 = await durum(a, true);
    not("aynı dönemde yeniden sorulunca kalan dakika değişmez", da2.taban_kalan_sn === 40, `${da2.taban_kalan_sn} sn`);

    // Yenileme geç göründü: ilk soruda bitmiş, sonra yenilenmiş.
    const c = await kur("gec");
    musteri(c, { ab: { bas: simdi - AY, bit: simdi - DK } });
    const ilkSoru = (await durum(c)).plan;
    musteri(c, { ab: yeni });
    await bekle(3100);
    const dc = await durum(c);
    not("yenileme sonradan görünürse abonelik kendiliğinden açılır", ilkSoru === "ucretsiz" && dc.plan === "hoca", `${ilkSoru} → ${dc.plan}`);

    // Uygulamayı uzun süre açmamış abone: arada yenilenmiş, bildirimleri gelmemiş.
    const uzun = await kur("uzun", {}, 9 * GUN);
    musteri(uzun, { ab: yeni });
    const du = await durum(uzun);
    not("abonelik haftalar önce yenilenmişse de uygulama açılınca görünür", du.plan === "hoca" && du.taban_kalan_sn === 60, `${du.plan}, ${du.taban_kalan_sn} sn`);

    // Dönemi yeni bitmiş alıcı satın alma ekranında beklerken RevenueCat yanıtsız: uygulama 12 saniye bekler.
    const bekleyen = await kur("bekleyen");
    ariza("asili");
    const bt = Date.now();
    await durum(bekleyen, true);
    ariza("");
    not("RevenueCat yanıtsızken alıcının sorusu uygulamanın bekleme süresi içinde döner", Date.now() - bt < 11_000, `${Date.now() - bt} ms`);

    // Apple yenilemeyi dönem başlamadan (en çok 24 saat önce) tahsil edebilir, başlangıç gelecekte görünür.
    const erken = cihazAc("erken"), donum = simdi + 20 * 60 * DK;
    musteri(erken, { ab: { bas: ayOnce(donum), bit: donum, tam: true } });
    await bildir(olay(erken, "INITIAL_PURCHASE"));
    await durum(erken);
    await sql(`UPDATE cihaz SET kullanilan_sn = kullanilan_sn + 25 WHERE id = '${erken}'`);
    musteri(erken, { ab: { bas: donum, bit: donum + AY, ilk: ayOnce(donum), tam: true } });
    await bekle(3100);
    await bildir(olay(erken, "RENEWAL"));
    const e1 = await durum(erken);
    await sql(`UPDATE cihaz SET kullanilan_sn = kullanilan_sn + 30 WHERE id = '${erken}'`);
    const e2 = await durum(erken);
    not("erken tahsil edilen yenilemede eski ayın kalanı dönem başına kadar sürer", e1.taban_kalan_sn === 35 && e2.taban_kalan_sn === 5 && Math.abs(e1.yenilenme - donum) < 1000, `35 + 30 kullanım: ${e1.taban_kalan_sn} → ${e2.taban_kalan_sn} sn`);
    // Dönem başladı (saat ileri alınamadığı için kayıt geriye kaydırılır).
    musteri(erken, { ab: { bas: simdi - DK, bit: simdi + AY, ilk: simdi - AY, tam: true } });
    await bekle(3100);
    await bildir(olay(erken, "RENEWAL"));
    const e3 = await durum(erken);
    not("erken tahsil edilen yenilemede yeni ayın hakkı dönem başında tam gelir", e3.taban_kalan_sn === 60, `${e3.taban_kalan_sn} sn`);

    // Google dönem sonunu geç uzatır: yenilenmesi açık abone o arada derssiz kalmaz, yeni ayın hakkı yenileme görününce gelir.
    const g = cihazAc("google");
    const google = { bas: ayOnce(simdi + 5 * DK), bit: simdi + 5 * DK, magaza: "play_store", urun: "enstruman_hoca" };
    musteri(g, { ab: google });
    await bildir(olay(g, "INITIAL_PURCHASE", { product_id: "enstruman_hoca:aylik", store: "PLAY_STORE" }));
    await durum(g);
    // 25 saniye kullanıldı, sonra dönem 10 dakika önce bitti: saat ileri alınamadığı için dönem 15 dakika geriye kaydırılır.
    await sql(`UPDATE cihaz SET kullanilan_sn = kullanilan_sn + 25, donem_bas = donem_bas - ${15 * DK}, plan_olay_ms = 0 WHERE id = '${g}'`);
    google.bas -= 15 * DK;
    google.bit -= 15 * DK;
    musteri(g, { ab: google });
    const dg = await durum(g, true);
    not("Google yenilemeyi geç bildirirken abone kalan dakikasıyla sürer", dg.plan === "hoca" && dg.taban_kalan_sn === 35, `${dg.plan}, ${dg.taban_kalan_sn} sn`);
    musteri(g, { ab: { ...google, ...yeni } });
    await bildir(olay(g, "RENEWAL", { product_id: "enstruman_hoca:aylik", store: "PLAY_STORE" }));
    const dg2 = await durum(g);
    not("yenileme görününce yeni ayın hakkı bir kez gelir", dg2.plan === "hoca" && dg2.taban_kalan_sn === 60, `${dg2.taban_kalan_sn} sn`);
    const bitenler = [];
    for (const [ad, ek] of [["iptal", { iptal: simdi - 5 * GUN }], ["sorun", { sorun: simdi - DK }], ["duraklatma", { durdu: simdi + 30 * GUN }]]) {
      const x = cihazAc(ad);
      musteri(x, { ab: { ...google, ...ek } });
      await bildir(olay(x, "EXPIRATION", { product_id: "enstruman_hoca:aylik" }));
      bitenler.push(`${ad}: ${(await durum(x, true)).plan}`);
    }
    not("iptal edilen, ödenmeyen ya da duraklatılan abonelik dönem sonunda biter", bitenler.every((x) => x.endsWith("ucretsiz")), bitenler.join(", "));

    // Plan yükseltme: yeni planın hakkı açılır; düşürme mağazada dönem sonunda işler, yeni dönem küçük planla başlar.
    const z = cihazAc("yukselt");
    musteri(z, { ab: { bas: simdi - 10 * GUN, bit: simdi + 20 * GUN } });
    await bildir(olay(z, "INITIAL_PURCHASE"));
    await durum(z);
    await sql(`UPDATE cihaz SET kullanilan_sn = kullanilan_sn + 40 WHERE id = '${z}'`);
    await bekle(3100);
    musteri(z, { ab: { plan: "usta", urun: "enstruman_usta_aylik", bas: simdi, bit: simdi + 30 * GUN } });
    await bildir(olay(z, "PRODUCT_CHANGE", { new_product_id: "enstruman_usta_aylik" }));
    const z1 = await durum(z);
    await bekle(3100);
    musteri(z, { ab: { bas: Date.now(), bit: simdi + 60 * GUN } });
    await bildir(olay(z, "RENEWAL"));
    const z2 = await durum(z);
    not("plan yükseltme ve düşürme yeni planın hakkını açar", z1.plan === "usta" && z1.taban_kalan_sn === 180 && z2.plan === "hoca" && z2.taban_kalan_sn === 60, `${z1.plan} ${z1.taban_kalan_sn} sn → ${z2.plan} ${z2.taban_kalan_sn} sn`);

    // Mağazanın ek süresi (ödeme sorunu): erişim sürer.
    const e = cihazAc("eksure");
    musteri(e, { ab: { bas: simdi - AY, bit: simdi - DK, sorun: simdi - DK, ekSure: simdi + 10 * GUN } });
    await bildir(olay(e, "BILLING_ISSUE"));
    not("mağazanın ek süresinde abonelik sürer", (await durum(e, true)).plan === "hoca");

    // Yıllık plan: her ay yeni hak.
    const y = cihazAc("yillik");
    musteri(y, { ab: { urun: "enstruman_hoca_yillik", bas: simdi - 45 * GUN, bit: simdi + 320 * GUN } });
    await bildir(olay(y, "INITIAL_PURCHASE", { product_id: "enstruman_hoca_yillik" }));
    await durum(y);
    await sql(`UPDATE cihaz SET kullanilan_sn = kullanilan_sn + 50 WHERE id = '${y}'`);
    const dy = await durum(y);
    await sql(`UPDATE cihaz SET donem_bas = donem_bas - ${31 * GUN} WHERE id = '${y}'`);
    const dy2 = await durum(y);
    not("yıllık planda hak her ay yenilenir", dy.taban_kalan_sn === 10 && dy2.taban_kalan_sn === 60 && dy2.yenilenme > Date.now() && dy2.yenilenme < Date.now() + 32 * GUN, `${dy.taban_kalan_sn} → ${dy2.taban_kalan_sn} sn`);
  }

  // ---------- dakika sayımı ----------
  if (bolum("sure")) {
    const simdi = Date.now(), ab = { bas: simdi - DK, bit: simdi + 30 * GUN };
    const kur = async (ad, kullanilan, ek = {}) => {
      const c = cihazAc(ad);
      musteri(c, { ab: { ...ab, ...ek }, ek: [{ id: "p-" + c }] });
      await bildir(olay(c, "INITIAL_PURCHASE", { product_id: ek.urun || "enstruman_hoca_aylik" }));
      await durum(c);
      await sql(`UPDATE cihaz SET kullanilan_sn = kullanilan_sn + ${kullanilan} WHERE id = '${c}'`);
      return c;
    };
    // Hoca bağlanamazsa süre işlemez (tek başına: sahte model sıradaki bağlantıları geri çevirir).
    const h = await kur("hocasiz", 0);
    await fetch(`${MODEL}/red?durum=503&kac=3`);
    const dh = await dersAc(h);
    await bekle(500);
    const kh = await kullanim(h);
    not("hoca bağlanamazsa dakika düşmez", dh.kod !== "hazir" && kh.taban === 0 && kh.ek === 0, `${dh.kod}, ${kh.taban} + ${kh.ek} sn`);
    await fetch(`${MODEL}/red?kac=0`);

    // Ay, dersin 12. saniyesinden sonra dolacak biçimde: dönem başı bir ay öncesinin 12 saniye sonrası (yıllık plan).
    const donum = new Date(Date.now() + 14_000);
    donum.setUTCMonth(donum.getUTCMonth() - 1);
    await Promise.all([
      (async () => {
        // Plan biter, ek dakika sürer: ikisinin toplamı dersin süresi kadardır (30 saniyelik yazım + kapanış yazımı).
        const c = await kur("gecis", 40), d = await dersAc(c);
        await bekle(36_000);
        await d.bitir();
        const k = await kullanim(c);
        not("plan bitince ek dakikaya geçilir, saniye iki kez sayılmaz", k.taban === 60 && Math.abs(k.taban - 40 + k.ek - k.ders) <= 1 && k.ders >= 35 && k.ders <= 39, `plan ${k.taban - 40} + ek ${k.ek} = ders ${k.ders} sn`);
      })(),
      (async () => {
        // Mola: ders kapanır, arada süre işlemez.
        const c = await kur("mola", 0);
        const d1 = await dersAc(c);
        await bekle(4000);
        await d1.bitir();
        await bekle(12_000);
        const d2 = await dersAc(c);
        await bekle(4000);
        await d2.bitir();
        const k = await kullanim(c);
        not("molada süre işlemez", d2.kod === "hazir" && k.taban >= 7 && k.taban <= 13 && k.ek === 0, `${k.taban} sn`);
      })(),
      (async () => {
        // Bağlantı kopar: telefon 30 saniye susunca ders kapanır; duyulmayan sürenin (dersin onda birine kadar) karşılığı düşülmez.
        const c = await kur("kopma", 0), d = await dersAc(c);
        await bekle(20_000);
        d.sus = true;
        const sustu = Date.now();
        await Promise.race([d.kapandi, bekle(40_000)]);
        const gecenSn = (Date.now() - d.bas) / 1000, sessizSn = (Date.now() - sustu) / 1000;
        await bekle(500);
        const k = await kullanim(c), toplam = k.taban + k.ek;
        not("kopan bağlantıda duyulmayan süre düşülmez", d.durdu === "kopuk" && sessizSn > 25 && toplam <= gecenSn - 3.5 && toplam >= gecenSn - 7, `ders ${gecenSn.toFixed(0)} sn, son ${sessizSn.toFixed(0)} saniyesi kopuk, düşen ${toplam} sn`);
      })(),
      (async () => {
        // Kısa kopma: telefon geri dönerse süre kesintisiz sayılır.
        const c = await kur("donen", 0), d = await dersAc(c);
        await bekle(5000);
        d.sus = true;
        await bekle(14_000);
        d.sus = false;
        await bekle(6000);
        await d.bitir();
        const k = await kullanim(c);
        not("kısa susup dönen telefonda süre kesintisiz sayılır", Math.abs(k.taban - k.ders) <= 1 && k.ders >= 25 && k.ders <= 28, `${k.taban} sn, ders ${k.ders} sn`);
      })(),
      (async () => {
        // Ay ders sürerken yenilenir: ek dakika değil yeni ayın dakikası harcanır.
        const c = await kur("donum", 0, { urun: "enstruman_hoca_yillik", bas: donum.getTime(), bit: donum.getTime() + 365 * GUN, tam: true });
        await sql(`UPDATE cihaz SET kullanilan_sn = kullanilan_sn + 58 WHERE id = '${c}'`);
        const d = await dersAc(c);
        await bekle(64_000);
        await d.bitir();
        const k = await kullanim(c);
        not("ay ders sürerken yenilenince yeni ayın dakikası harcanır, ek dakika değil", d.kod === "hazir" && k.ek > 0 && k.ek <= 30 && Math.abs(k.taban - 58 + k.ek - k.ders) <= 1 && k.taban - 58 >= 32, `plan ${k.taban - 58}, ek ${k.ek}, ders ${k.ders} sn`);
      })(),
    ]);
  }

  // ---------- "Verilerimi sil" ----------
  if (bolum("silme")) {
    const simdi = Date.now(), c = cihazAc("sil");
    musteri(c, { ab: { bas: simdi - DK, bit: simdi + 30 * GUN }, ek: [{ id: "p-" + c }] });
    await durum(c, true);
    await sql(`UPDATE cihaz SET kullanilan_sn = 20 WHERE id = '${c}'`);
    await sql(`UPDATE paket SET harcanan = 100 WHERE cihaz = '${c}'`);
    const once = await durum(c);
    await fetch(`${S}/api/sil`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ cihaz: c }) });
    await bekle(3100);
    const sonra = await durum(c, true);
    not("verilerini silen, ödediği dakikayı kaybetmez", sonra.plan === "hoca" && sonra.taban_kalan_sn === once.taban_kalan_sn && sonra.paket_sn === 500, `${once.taban_kalan_sn} + ${once.paket_sn} → ${sonra.taban_kalan_sn} + ${sonra.paket_sn} sn`);
  }
} finally {
  ariza("");
  writeFileSync(RC, eskiRc);
  await ayar({ satis_acik: "0", satis_android: "0", hoca_dk: "45", hoca_dk_dis: "60", usta_dk: "65", usta_dk_dis: "150", ip_gunluk_sn: "2400" }).catch(() => {});
}
console.log(`\n${gecen} geçti, ${kalan} kaldı`);
process.exit(kalan ? 1 : 0);
