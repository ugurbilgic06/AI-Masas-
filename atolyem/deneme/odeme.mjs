// Satın alma ve dakika hakkı denemesi (yerel düzen, tarayıcısız): mağazada olan her şey sunucuda doğru görünüyor mu.
// RevenueCat taklidi (sahte-rc.mjs) müşteri kaydını dosyadan okur; bildirimler RevenueCat'in biçimiyle gönderilir.
// Arayüz tarafı ek.mjs'te, tavanlar tavan.mjs'te, paketten düşme sırası ayrıntısıyla paket.mjs'te.
// Önce: atolyem/deneme/baslat.sh. Çalıştırma: node atolyem/deneme/odeme.mjs (yaklaşık 1 dakika). Tek başına koşar.
// Sonda ayarlar ve RevenueCat taklidinin kaydı eski hâline döner.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { randomBytes, randomInt } from "node:crypto";

const D = process.env.ATOLYEM_DENEME || "/tmp/atolyem-deneme";
const S = "http://127.0.0.1:8787", MODEL = "http://127.0.0.1:8790", KOD = "yerel-test-kodu-1234";
const RC = `${D}/kayit/rc-durum.json`;
const GUN = 86400e3, SAAT = 3600e3;
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const sonuc = [];
const not = (ad, ok, ek = "") => {
  sonuc.push(!!ok);
  console.log(ok ? "GEÇTİ" : "KALDI", "·", ad, ek !== "" ? `· ${ek}` : "");
};
async function ayar(alanlar) {
  const r = await fetch(`${S}/yonetim/ayar?kod=${KOD}`, { method: "POST", body: new URLSearchParams(alanlar), redirect: "manual" });
  if (r.status !== 303) throw new Error("ayar kaydedilemedi: " + r.status);
}
const sql = (komut) => execFileSync("npx", ["wrangler", "d1", "execute", "atolyem-db", "--local", "--json", "--command", komut], { cwd: `${D}/sunucu`, stdio: ["ignore", "ignore", "ignore"] });

// Her cihaz kendi ağında (cf-connecting-ip): ağ başına sınırlar bu denemenin konusu değil.
const aglar = new Map();
const satirlar = []; // daha önce ders yapmış cihazlar (veritabanında satırı olan); başta tek seferde yazılır
/** kullanilan verilirse cihaz daha önce o kadar saniye ders yapmıştır; verilmezse uygulamayı yeni kurmuştur. */
const cihaz = (ad, kullanilan = null) => {
  const c = `odeme-${ad}-${randomBytes(6).toString("hex")}`;
  aglar.set(c, `198.51.${randomInt(256)}.${randomInt(256)}`);
  if (kullanilan != null) satirlar.push(`('${c}', 1, ${Date.now()}, ${kullanilan})`);
  return c;
};
const baslik = (c) => ({ "cf-connecting-ip": aglar.get(c) });
const durum = async (c, yokla = false) => (await fetch(`${S}/api/durum?cihaz=${c}${yokla ? "&yokla=1" : ""}`, { headers: baslik(c) })).json();
const ozet = (d) => JSON.stringify({ plan: d.plan, taban: d.taban_kalan_sn, paket: d.paket_sn, kalan: d.kalan_sn });

// ---------- RevenueCat müşteri kaydı ----------
const eski = fs.existsSync(RC) ? fs.readFileSync(RC, "utf8") || "{}" : "{}";
const kayit = JSON.parse(eski);
const rc = (degisen) => {
  Object.assign(kayit, degisen);
  // Tek adımda değişir: taklit, yarısı yazılmış kaydı okuyup müşteriyi boş sanmasın.
  fs.writeFileSync(RC + ".yeni", JSON.stringify(kayit));
  fs.renameSync(RC + ".yeni", RC);
};
const iso = (ms) => (ms == null ? null : new Date(ms).toISOString());
const islem = () => "GPA." + randomInt(1e9);
/** Abonelik: başlangıç ve bitiş (ms), gerekiyorsa ek süre, iptal ya da ödeme sorunu. */
function abonelik({ plan = "hoca", urun = `atolyem_${plan}_aylik`, bas = Date.now(), bitis = bas + 30 * GUN, ek_sure = null, ...x } = {}) {
  return {
    entitlements: { [plan]: { expires_date: iso(bitis), grace_period_expires_date: iso(ek_sure), purchase_date: iso(bas), product_identifier: urun } },
    subscriptions: {
      [urun]: {
        expires_date: iso(bitis), grace_period_expires_date: iso(ek_sure), purchase_date: iso(bas), original_purchase_date: iso(bas), is_sandbox: true, store: "play_store",
        store_transaction_id: islem(), unsubscribe_detected_at: null, billing_issues_detected_at: null, refunded_at: null, period_type: "normal", ...x,
      },
    },
    non_subscriptions: {},
  };
}
const alim = (zaman = Date.now()) => ({ id: "rc_o_" + randomBytes(6).toString("hex"), purchase_date: iso(zaman), is_sandbox: true, store: "app_store" });
const bos = () => ({ entitlements: {}, subscriptions: {}, non_subscriptions: {} });
const ekli = (...alimlar) => ({ ...bos(), non_subscriptions: { atolyem_ek_10: alimlar } });
/** RevenueCat bildirimi; yanıtın durum kodunu döner. */
async function bildirim(type, app_user_id, ek = {}) {
  const event = { id: randomBytes(12).toString("hex"), type, app_user_id, event_timestamp_ms: Date.now(), environment: "SANDBOX", store: "PLAY_STORE", ...ek };
  const r = await fetch(`${S}/api/odeme/revenuecat`, { method: "POST", body: JSON.stringify({ api_version: "1.0", event }) });
  return r.status;
}

/** Canlı ders: hazır olunca sureMs kadar sürer. Hazır olmazsa ret kodunu döner. */
function ders(c, sureMs = 800, kapat = "") {
  return new Promise((coz) => {
    const ws = new WebSocket(`ws://127.0.0.1:8787/api/canli?cihaz=${c}&proje=serbest&adim=0&platform=deneme`, { headers: baslik(c) });
    let kod = "yok", nabiz;
    ws.onmessage = (m) => {
      let x = {};
      try { x = JSON.parse(m.data); } catch {}
      if (x.type === "atolyem.hazir") {
        kod = "hazir";
        nabiz = setInterval(() => ws.readyState === 1 && ws.send('{"type":"ping"}'), 2000);
        setTimeout(() => (kapat ? ws.send(kapat) : ws.close(1000, "bitti")), sureMs);
      }
      if (x.type === "atolyem.durdu" && kod !== "hazir") kod = x.kod;
    };
    const t = setTimeout(() => ws.close(1000, "bitti"), sureMs + 15_000);
    ws.onclose = () => { clearTimeout(t); clearInterval(nabiz); setTimeout(() => coz(kod), 1200); };
  });
}
const ARALIK = 3200; // sunucu aynı cihaz için RevenueCat'e üç saniyede bir sorar

// Yeni kurulumların (satırı olmayan cihaz) RevenueCat sorgusu dakikada sınırlı: çoğu cihaz "daha önce ders yapmış" olur.
const C = {
  ...Object.fromEntries(["yenile", "iptal", "eksure", "iade", "durakla", "yillik", "suresiz", "yukselt", "cokalim", "asili", "kopuk", "hocayok", "yazilamadi", "gecikti", "bosluk", "erken", "erkenyeni", "eskiabone", "eskiders", "beklet", "okunmaz"].map((ad) => [ad, cihaz(ad, 0)])),
  dersegiren: cihaz("dersegiren", 600), // ücretsiz süresi bitmiş
  gecis: cihaz("gecis", 580),
};

// ---------- bölümler (birlikte koşar, her biri kendi cihazlarıyla) ----------
const bolumler = {
  async "ilk satın alma ve yinelenen bildirim"() {
    const a = cihaz("ilk"), b = cihaz("ek");
    rc({ [a]: abonelik(), [b]: ekli(alim()) });
    const [k1, k2] = [await bildirim("INITIAL_PURCHASE", a, { product_id: "atolyem_hoca_aylik" }), await bildirim("NON_RENEWING_PURCHASE", b, { product_id: "atolyem_ek_10" })];
    const d1 = await durum(a), d2 = await durum(b);
    not("abonelik bildirimi planı açar", k1 === 200 && d1.plan === "hoca" && d1.kalan_sn === 2700, `${k1} ${ozet(d1)}`);
    not("ek dakika bildirimi dakikayı ekler", k2 === 200 && d2.paket_sn === 600, `${k2} ${ozet(d2)}`);
    await bildirim("NON_RENEWING_PURCHASE", b, { product_id: "atolyem_ek_10" });
    await Promise.all([durum(b, true), durum(b, true), durum(b, true)]);
    const d3 = await durum(b);
    not("aynı satın alma bir kez sayılır (yinelenen bildirim, birlikte gelen istekler)", d3.paket_sn === 600, ozet(d3));
    // "Verilerimi sil" satın alınanı götürmez, kimlik aynı kaldığı için yeni alım da aynı yere yazılır.
    await fetch(`${S}/api/sil`, { method: "POST", headers: baslik(b), body: JSON.stringify({ cihaz: b }) });
    kayit[b].non_subscriptions.atolyem_ek_10.push(alim());
    rc({});
    const d4 = await durum(b, true);
    not("verilerini silen, ödediği dakikayı kaybetmez; sonraki alımı da işlenir", d4.paket_sn === 1200, ozet(d4));
  },

  async "RevenueCat okunamazken gelen bildirim"() {
    const a = cihaz("ariza"), eskiTel = cihaz("eskitel"), yeniTel = cihaz("yenitel"), c = cihaz("azonce");
    rc({ [a]: { ...ekli(alim()), _yanit: 503 }, [eskiTel]: { ...bos(), _yanit: 503 }, [yeniTel]: abonelik(), [c]: abonelik() });
    const k1 = await bildirim("NON_RENEWING_PURCHASE", a, { product_id: "atolyem_ek_10" });
    not("RevenueCat okunamadıysa bildirim yeniden istenir (5xx)", k1 >= 500, k1);
    // Eski telefon okunamasa da yeni telefonun planı açılır; bildirim yine yinelensin.
    const k2 = await bildirim("TRANSFER", undefined, { transferred_from: [eskiTel], transferred_to: [yeniTel] });
    const d2 = await durum(yeniTel);
    not("bir kimlik okunamazken öbürünün hakkı işlenir", k2 >= 500 && d2.plan === "hoca", `${k2} ${ozet(d2)}`);
    // Uygulama az önce sormuşken gelen bildirim: ikinci okuma da başarısızsa yeniden istenir.
    await durum(c, true);
    kayit[c].non_subscriptions = { atolyem_ek_10: [alim()] };
    kayit[c]._yanit = 503;
    rc({});
    const k3 = await bildirim("NON_RENEWING_PURCHASE", c, { product_id: "atolyem_ek_10" });
    not("az önce okunmuş cihazda da bildirim kaybolmaz", k3 >= 500, k3);
    for (const x of [a, eskiTel, c]) delete kayit[x]._yanit;
    rc({});
    await bekle(ARALIK);
    const k4 = [await bildirim("NON_RENEWING_PURCHASE", a, { product_id: "atolyem_ek_10" }), await bildirim("NON_RENEWING_PURCHASE", a, { product_id: "atolyem_ek_10" }), await bildirim("NON_RENEWING_PURCHASE", c, { product_id: "atolyem_ek_10" })];
    const [d4, d5] = [await durum(a), await durum(c)];
    not("yinelenen bildirim hakkı bir kez yazar", k4.every((k) => k === 200) && d4.paket_sn === 600 && d5.paket_sn === 600, `${k4} ${ozet(d4)}`);
  },

  async "RevenueCat hiç yanıt vermezken"() {
    const a = C.asili, b = C.kopuk;
    rc({ [a]: { ...abonelik(), _yanit: "asili" }, [b]: { ...abonelik(), _yanit: "kopuk" } });
    const t = Date.now();
    const d = await Promise.race([durum(a, true), bekle(15_000).then(() => null)]);
    not("RevenueCat yanıt vermese de uygulama durumunu alır", !!d && d.ok, `${d ? d.plan : "yanıt yok"}, ${Math.round((Date.now() - t) / 1000)} sn`);
    const k = await bildirim("INITIAL_PURCHASE", b, { product_id: "atolyem_hoca_aylik" });
    not("bağlantı kopunca bildirim yeniden istenir", k >= 500, k);
  },

  async "yenileme, iptal, ödeme sorunu, iade"() {
    const { yenile: y, iptal: ip, eksure: od, iade: ia, durakla: du } = C;
    const simdi = Date.now();
    rc({
      [y]: abonelik({ bas: simdi - 29 * GUN, bitis: simdi + GUN }),
      [ip]: abonelik({ bas: simdi - 29 * GUN, bitis: simdi + 9000, unsubscribe_detected_at: iso(simdi - GUN) }),
      [od]: abonelik({ bas: simdi - 30 * GUN, bitis: simdi - SAAT, ek_sure: simdi + 5 * GUN, billing_issues_detected_at: iso(simdi - SAAT) }),
      [ia]: abonelik(),
      [du]: abonelik({ bas: simdi - GUN, bitis: simdi + 29 * GUN, auto_resume_date: iso(simdi + 60 * GUN) }),
    });
    const d = await Promise.all([y, ip, od, ia, du].map((c) => durum(c, true)));
    not("iptal edilmiş ama dönemi süren abone derse devam eder", d[1].plan === "hoca" && d[1].kalan_sn === 2700, ozet(d[1]));
    not("ödeme sorununda mağazanın tanıdığı ek sürede plan açık kalır", d[2].plan === "hoca", ozet(d[2]));
    not("duraklatma planlanan abonelikte dönem sonuna dek plan açık", d[4].plan === "hoca", ozet(d[4]));
    await ders(y, 6000);
    const once = await durum(y);
    // Yenileme: yeni dönem yeni satın alma tarihiyle gelir, dakikalar bir kez tazelenir.
    rc({ [y]: abonelik({ bas: Date.now(), bitis: Date.now() + 30 * GUN }) });
    await bildirim("RENEWAL", y, { product_id: "atolyem_hoca_aylik" });
    const yeni = await durum(y);
    await ders(y, 5000);
    await bekle(ARALIK);
    await bildirim("RENEWAL", y, { product_id: "atolyem_hoca_aylik" });
    const son = await durum(y);
    not("yenilenince aylık dakika bir kez tazelenir", once.kalan_sn < 2697 && yeni.kalan_sn === 2700 && son.kalan_sn < 2698 && son.kalan_sn > 2685, `${once.kalan_sn} → ${yeni.kalan_sn} → ${son.kalan_sn}`);
    // İade: mağaza yetkiyi kaldırır.
    rc({ [ia]: { ...abonelik({ bitis: Date.now() - 1000, refunded_at: iso(Date.now()) }) } });
    await bildirim("CANCELLATION", ia, { product_id: "atolyem_hoca_aylik", cancel_reason: "CUSTOMER_SUPPORT" });
    const d2 = await durum(ia);
    not("iade edilen abonelik kapanır, uygulama ücretsiz plana döner", d2.plan === "ucretsiz", ozet(d2));
    await bekle(Math.max(0, simdi + 9500 - Date.now()));
    const d3 = await durum(ip);
    not("iptal edilen abonelik dönem sonunda kapanır", d3.plan === "ucretsiz", ozet(d3));
  },

  async "yenilenme bildirimi gecikince"() {
    const a = C.gecikti, b = C.dersegiren, c = C.bosluk;
    const bas = Date.now() - 30 * GUN, bitis = Date.now() + 5000;
    rc({ [a]: abonelik({ bas, bitis }), [b]: abonelik({ bas, bitis }), [c]: abonelik({ bas, bitis }) });
    const d0 = await Promise.all([durum(a, true), durum(b, true), durum(c, true)]);
    rc({ [a]: abonelik({ bas: bitis }), [b]: abonelik({ bas: bitis }) }); // mağaza yeniledi, bildirim gelmedi
    await bekle(Math.max(0, bitis + 500 - Date.now()));
    const d1 = await durum(a);
    not("yenilenen abone uygulamayı açınca planını hemen görür", d0[0].plan === "hoca" && d1.plan === "hoca" && d1.kalan_sn === 2700, `${ozet(d0[0])} → ${ozet(d1)}`);
    // Mağaza bu abonenin yenilenmesini henüz işlemedi: arada süre verilmez, işlenince ilk açılışta görünür.
    const c1 = await durum(c);
    const k = await ders(b);
    not("yenilenen abone derse girebilir", k === "hazir", k);
    rc({ [c]: abonelik({ bas: bitis }) });
    await bekle(ARALIK);
    const c2 = await durum(c);
    not("mağaza yenilenmeyi geç işlerse plan sonraki açılışta açılır", c1.plan === "ucretsiz" && c2.plan === "hoca" && c2.kalan_sn === 2700, `${ozet(c1)} → ${ozet(c2)}`);
  },

  // App Store yenilemeyi dönem başlamadan bir güne kadar önce tahsil edebilir: o arada kayıtta gelecekte başlayan dönem durur.
  async "önceden tahsil edilen yenileme"() {
    const a = C.erken, b = C.erkenyeni;
    const yeniBas = Date.now() + 22_000, ilkA = iso(yeniBas - 30 * GUN), ilkB = iso(yeniBas - 61 * GUN);
    const yeni = { bas: yeniBas, bitis: yeniBas + 30 * GUN, store: "app_store", original_purchase_date: ilkA };
    rc({ [a]: abonelik({ bas: yeniBas - 30 * GUN, bitis: yeniBas, store: "app_store" }), [b]: abonelik({ ...yeni, original_purchase_date: ilkB }) });
    await durum(a, true);
    await ders(a, 4000);
    const once = await durum(a);
    rc({ [a]: abonelik(yeni) });
    await bildirim("RENEWAL", a, { product_id: "atolyem_hoca_aylik", store: "APP_STORE" });
    const ara = await durum(a), ilk = await durum(b, true);
    not("yenileme önceden tahsil edilince eski ayın dakikaları dönem başına dek sürer", once.kalan_sn < 2700 && ara.plan === "hoca" && ara.kalan_sn === once.kalan_sn && ara.yenilenme === yeniBas, `${once.kalan_sn} → ${ozet(ara)}, yenilenme ${ara.yenilenme === yeniBas ? "yeni dönemin başı" : iso(ara.yenilenme)}`);
    not("dönemi az sonra başlayacak yeni telefonda da plan açık", ilk.plan === "hoca" && ilk.kalan_sn === 2700, ozet(ilk));
    await ders(a, 3000);
    const son = await durum(a);
    await bekle(Math.max(0, yeniBas + 500 - Date.now()));
    const tam = await durum(a);
    not("yeni dönem tam dakikayla başlar", son.kalan_sn < once.kalan_sn && tam.kalan_sn === 2700, `${son.kalan_sn} → ${tam.kalan_sn}`);
  },

  async "bildirimleri kaybolmuş abone"() {
    const a = C.eskiabone, b = C.eskiders; // kayıtta planı 20 gün önce bitmiş; mağazada abonelik sürüyor
    rc({ [a]: abonelik({ bas: Date.now() - 20 * GUN }), [b]: abonelik({ bas: Date.now() - 20 * GUN }) });
    const d = await durum(a), k = await ders(b), d2 = await durum(b);
    not("planı haftalar önce bitmiş görünen abone uygulamayı açınca planını görür", d.plan === "hoca" && d.kalan_sn === 2700, ozet(d));
    not("planı haftalar önce bitmiş görünen abone derse planıyla girer", k === "hazir" && d2.plan === "hoca", `${k} ${ozet(d2)}`);
  },

  async "satın alma yoklaması"() {
    const a = C.beklet, b = C.okunmaz; // a'nın kayıttaki planı yeni bitmiş
    rc({ [a]: { ...abonelik(), _yanit: "asili" }, [b]: { ...abonelik(), _yanit: 503 } });
    const t = Date.now();
    const [d, d1] = await Promise.all([durum(a, true), durum(b, true)]);
    const sn = (Date.now() - t) / 1000;
    not("yoklama RevenueCat'i bir kez bekler", d.ok && sn < 9.5, `${sn.toFixed(1)} sn`);
    delete kayit[b]._yanit;
    rc({});
    await bekle(ARALIK);
    const d2 = await durum(b, true), d3 = await durum(b);
    not("satın alma okunamadıysa uygulamaya söylenir", d.okunamadi === true && d1.okunamadi === true && d2.okunamadi === false && d2.plan === "hoca" && d3.okunamadi === false, [d, d1, d2, d3].map((x) => x.okunamadi).join(", "));
  },

  async "yıllık ve süresiz yetki"() {
    const yil = C.yillik, sur = C.suresiz;
    const bas = Date.now() - 40 * GUN;
    rc({ [yil]: abonelik({ urun: "atolyem_hoca_yillik", bas, bitis: bas + 365 * GUN }), [sur]: abonelik({ bas, bitis: null }) });
    const d = await durum(yil, true);
    not("yıllık planda dakikalar ay ay yenilenir", d.plan === "hoca" && d.kalan_sn === 2700 && d.yenilenme > Date.now() && d.yenilenme < Date.now() + 31 * GUN, `${ozet(d)}, yenilenme ${iso(d.yenilenme)?.slice(0, 10)}`);
    const d2 = await durum(sur, true);
    not("bitiş tarihi olmayan yetki bir ay sonra da geçerli", d2.plan === "hoca", ozet(d2));
  },

  async "telefon değiştirme"() {
    const a = cihaz("tel1"), b = cihaz("tel2"), ab = abonelik(), x = alim();
    rc({ [a]: { ...ab, non_subscriptions: { atolyem_ek_10: [x] } } });
    const d0 = await durum(a, true);
    await bekle(ARALIK);
    rc({ [a]: bos(), [b]: { ...ab, non_subscriptions: { atolyem_ek_10: [x] } } });
    const k = await bildirim("TRANSFER", undefined, { transferred_from: [a], transferred_to: [b] });
    const [da, db] = [await durum(a), await durum(b)];
    not("geri yüklenen abonelik ve ek dakika yeni telefona geçer", k === 200 && d0.paket_sn === 600 && db.plan === "hoca" && db.paket_sn === 600 && da.plan === "ucretsiz" && da.paket_sn === 0, `${k}, eski ${ozet(da)}, yeni ${ozet(db)}`);
  },

  async "plan yükseltme"() {
    const a = C.yukselt, hoca = abonelik({ bas: Date.now() - 10 * GUN });
    rc({ [a]: hoca });
    await durum(a, true);
    await bekle(ARALIK);
    const usta = abonelik({ plan: "usta" });
    rc({ [a]: { ...usta, entitlements: { ...hoca.entitlements, ...usta.entitlements } } });
    await bildirim("PRODUCT_CHANGE", a, { product_id: "atolyem_hoca_aylik", new_product_id: "atolyem_usta_aylik" });
    const d = await durum(a);
    not("Usta'ya geçince Usta'nın dakikası açılır", d.plan === "usta" && d.kalan_sn === 65 * 60, ozet(d));
  },

  async "çok sayıda ek dakika alımı"() {
    const a = C.cokalim, eskiler = Array.from({ length: 50 }, (_, i) => alim(Date.now() - (i + 2) * GUN));
    rc({ [a]: ekli(...eskiler) });
    const once = await durum(a, true);
    kayit[a].non_subscriptions.atolyem_ek_10.unshift(alim()); // RevenueCat'in sırası belgede yok: yenisi başta da olabilir
    rc({});
    await bekle(ARALIK);
    const sonra = await durum(a, true);
    not("51. alım da eklenir", once.paket_sn === 30_000 && sonra.paket_sn === 30_600, `${once.paket_sn} → ${sonra.paket_sn}`);
  },

  async "dakikanın düşmesi"() {
    // Ücretsiz sürenin son 20 saniyesi: ders ek dakikaya geçer, toplam düşen süre dersin süresi kadardır.
    const a = C.gecis;
    rc({ [a]: ekli(alim()) });
    const once = await durum(a, true);
    const k = await ders(a, 26_000, '{"type":"bitir"}');
    const son = await durum(a);
    const dusen = once.kalan_sn - son.kalan_sn;
    not("ücretsizden ek dakikaya geçişte süre bir kez düşer", k === "hazir" && once.kalan_sn === 620 && son.taban_kalan_sn === 0 && dusen >= 26 && dusen <= 30, `${k}, ${ozet(once)} → ${ozet(son)}`);
  },
};

try {
  await ayar({ satis_acik: "1", rc_ios: "appl_yerel_deneme", ucretsiz_sn: "600", oturum_max_sn: "600", paket_gun: "0", hoca_dk: "45", usta_dk: "65", ip_gunluk_sn: "100000", gunluk_tavan_sn: "1000000", odemeli_tavan_sn: "1000000" });
  sql(`INSERT INTO cihaz (id, ilk, son, kullanilan_sn) VALUES ${satirlar.join(", ")};
    UPDATE cihaz SET plan = 'hoca', plan_bas = ${Date.now() - 50 * GUN}, plan_bitis = CASE id WHEN '${C.beklet}' THEN ${Date.now() - SAAT} ELSE ${Date.now() - 20 * GUN} END WHERE id IN ('${C.eskiabone}', '${C.eskiders}', '${C.beklet}')`);
  await Promise.all(Object.entries(bolumler).map(([ad, f]) => f().catch((e) => not(ad + " bölümü bitti", false, String((e && e.stack) || e).slice(0, 300)))));

  // Hoca bağlanamayınca süre düşmez (model bağlantısı herkes için kapalıyken, tek başına).
  const h = C.hocayok;
  rc({ [h]: abonelik() });
  await durum(h, true);
  await fetch(`${MODEL}/ret/9/402/openrouter_credits`);
  const k = await ders(h, 3000);
  await fetch(`${MODEL}/ret/0/429/`);
  const d = await durum(h);
  not("hoca bağlanamayınca abonenin dakikası düşmez", k !== "hazir" && d.kalan_sn === 2700, `${k}, ${ozet(d)}`);

  // Veritabanı o an yazamazsa (tablo geçici olarak yok) bildirim yeniden istenir.
  const v = C.yazilamadi;
  rc({ [v]: ekli(alim()) });
  sql("ALTER TABLE paket RENAME TO paket_deneme");
  let k1;
  try {
    k1 = await bildirim("NON_RENEWING_PURCHASE", v, { product_id: "atolyem_ek_10" });
  } finally {
    sql("ALTER TABLE paket_deneme RENAME TO paket");
  }
  await bekle(ARALIK);
  const k2 = await bildirim("NON_RENEWING_PURCHASE", v, { product_id: "atolyem_ek_10" });
  const dv = await durum(v);
  not("dakika yazılamadıysa bildirim yeniden istenir, sonra eklenir", k1 >= 500 && k2 === 200 && dv.paket_sn === 600, `${k1}, ${k2}, ${ozet(dv)}`);
} catch (e) {
  not("deneme hatasız bitti", false, String((e && e.stack) || e));
} finally {
  fs.writeFileSync(RC, eski);
  await ayar({ satis_acik: "0", ucretsiz_sn: "600", ip_gunluk_sn: "2400", gunluk_tavan_sn: "18000", odemeli_tavan_sn: "180000" }).catch(() => {});
}
const kalan = sonuc.filter((x) => !x).length;
console.log(`ÖZET: ${sonuc.length - kalan}/${sonuc.length} geçti`);
process.exit(kalan ? 1 : 0);
