// Mantia'nın bütün özellikleri gerçek kullanıcı gibi dokunularak denenir; her adımda ekrana değil sonuca bakılır: kayıt oluştu mu,
// yeniden açınca duruyor mu, sayı ve tarih doğru mu, iki kez dokununca, boş ya da bozuk girdide ve gün dönünce ne oluyor.
// Önce: mantia/deneme/baslat.sh. Çalıştırma: node mantia/deneme/ozellik.mjs [bölüm,bölüm] (bölümsüz: hepsi sırayla)
// Bölümler dosyanın sonunda; her biri bir dakikadan kısa sürer ve öbürlerinden bağımsızdır. Hatada ekran: /tmp/mantia-deneme/ozellik.
// EKRAN_ADRES başka sürümü açar (varsayılan 5173). Günü önemli bölümlerde saat Playwright'ın saatiyle kurulur.
// Sunucunun abonelik, bölge ve servis hâlleri /api/durum yanıtı değiştirilerek verilir: ortak sunucunun ayarına dokunulmaz.
import { createRequire } from "node:module";
import { mkdirSync, readFileSync } from "node:fs";
import { ayarla, bekle, D, kok, kontrol, MODEL, ozet } from "./ortak.mjs";
const require = createRequire("/opt/");
let chromium;
try { ({ chromium } = require("playwright")); } catch { ({ chromium } = await import("playwright")); }

const ADRES = process.env.EKRAN_ADRES || "http://127.0.0.1:5173/";
const CIKTI = `${D}/ozellik`;
mkdirSync(CIKTI, { recursive: true });

// Ava: 21 Ağustos 1994 07:45 (yaz saati), Londra. O gün 06:47 UTC'de dolunay vardı: Güneş Aslan'ın, Ay Kova'nın sonunda.
const LONDRA = { ad: "London", ulke: "GB", enlem: 51.5074, boylam: -0.1278, tz: "Europe/London" };
const NEWYORK = { ad: "New York", ulke: "US", eyalet: "NY", enlem: 40.7128, boylam: -74.006, tz: "America/New_York" };
const AVA = { ad: "Ava", dogum: { tarih: "1994-08-21", saat: "07:45", yer: LONDRA } };
const SAM = { id: "k1", ad: "Sam", iliski: "partner", dogum: { tarih: "1992-03-02", saat: "21:10", yer: NEWYORK } };
const GUN = 86_400_000;
const nesne = (t, ek) => ({ zaman: t, ...ek });

let tarayici;
let no = 0;
/** Yeni telefon. kayit: başlangıç kaydına eklenen alanlar (null: ilk açılış). an: kurulacak saat. durum: sunucu yanıtına eklenenler. */
async function telefon({ kayit = {}, an = null, dil = "en", durum = null, yorum = false, kabuk = null, en = 390, dilim = "Europe/London", izin = [], hareketAz = true } = {}) {
  const ctx = await tarayici.newContext({ viewport: { width: en, height: 844 }, isMobile: true, hasTouch: true, locale: dil === "en" ? "en-US" : dil, timezoneId: dilim, acceptDownloads: true, permissions: izin, reducedMotion: hareketAz ? "reduce" : "no-preference" });
  if (an) await ctx.clock.install({ time: new Date(an) });
  const cihaz = `ozellik-${kok}-${++no}`;
  const t0 = an ? +new Date(an) : Date.now();
  const ilk = kayit && { cihaz, ayar: { kamera: "environment", kulaklik: false, rehber: "selene", dil }, onay: { t: t0, surum: 1 }, profil: AVA, ...kayit };
  await ctx.addInitScript((k) => { if (k && !localStorage.getItem("mantia")) localStorage.setItem("mantia", JSON.stringify(k)); }, ilk);
  if (kabuk) await ctx.addInitScript(kabuk);
  const d = { ek: durum, kapali: false };
  await ctx.route("**/api/durum**", async (r) => {
    if (d.kapali) return r.abort();
    const y = await r.fetch().catch(() => null);
    if (!y) return r.abort();
    return r.fulfill({ response: y, json: { ...(await y.json()), ...d.ek } });
  });
  // Günlük yorum: saat kurulmuş telefonda sunucu o günü bilmez.
  const istek = [];
  if (an || yorum)
    await ctx.route("**/api/gunluk**", (r) => {
      if (d.kapali) return r.abort();
      const q = new URL(r.request().url()).searchParams;
      istek.push(`${q.get("isaret")} ${q.get("tarih")}`);
      return r.fulfill({ json: { ok: true, baslik: `Day ${q.get("tarih")}`, metin: `Reading for ${q.get("isaret")} on ${q.get("tarih")}. ${"A calm line of text. ".repeat(12)}`, tarih: q.get("tarih") } });
    });
  const s = await ctx.newPage();
  const hatalar = [];
  s.on("pageerror", (e) => hatalar.push(e.message));
  await s.goto(ADRES);
  await s.waitForFunction(() => window.__mantia, null, { timeout: 30000 });
  await s.waitForFunction(() => window.__mantia.ui.yuklendi || !navigator.onLine, null, { timeout: 15000 }).catch(() => {});
  const x = {
    ctx, s, d, istek, hatalar, cihaz,
    bul: (q, o) => s.locator(q, o),
    dugme: (ad, tam = true) => s.getByRole("button", { name: ad, exact: tam }),
    yazi: (m, tam = false) => s.getByText(m, { exact: tam }),
    dokun: async (l, ms = 250) => { await (typeof l === "string" ? s.locator(l) : l).first().tap({ timeout: 8000 }); await bekle(ms); },
    git: async (e, ek = {}) => { await s.evaluate(([e, ek]) => { Object.assign(window.__mantia.ui, ek); window.__mantia.git(e); }, [e, ek]); await bekle(300); },
    sekme: async (ad) => { await s.locator(".alt-menu .sekme", { hasText: ad }).first().tap(); await bekle(300); },
    ekran: () => s.evaluate(() => window.__mantia.ui.ekran),
    kayit: () => s.evaluate(() => JSON.parse(localStorage.getItem("mantia"))),
    say: (q) => s.locator(q).count(),
    ic: async (q) => (await s.locator(q).first().innerText({ timeout: 5000 })).replace(/\s+/g, " ").trim(),
    yenile: async () => { await s.reload(); await s.waitForFunction(() => window.__mantia?.ui.yuklendi, null, { timeout: 20000 }); await bekle(200); },
    geri: async () => { await s.evaluate(() => window.__mantia.geri()); await bekle(300); },
    /** Saat ileri: uygulama arkadan öne gelmiş gibi. */
    saat: async (z) => { await s.clock.setSystemTime(new Date(z)); await s.evaluate(() => document.dispatchEvent(new Event("visibilitychange"))); await bekle(500); },
    bildirim: () => s.evaluate(() => window.__mantia.ui.bildirim),
    kapat: async (ad) => { kontrol(`${ad}: sayfada hata yok`, !hatalar.length, hatalar.slice(0, 3).join(" | ")); await ctx.close(); },
    inen: async (l) => { const bekleyen = s.waitForEvent("download", { timeout: 25000 }); await x.dokun(l, 0); const i = await bekleyen; const yol = await i.path(); return { ad: i.suggestedFilename(), yol, metin: () => readFileSync(yol, "utf8") }; },
  };
  acik = x;
  return x;
}
let acik = null;

/** Bildirim eklentisi taklidi: kurulan ve iptal edilen numaralar window.__bildirim'de. */
const BILDIRIM = () => {
  const b = (window.__bildirim = { izin: localStorage.getItem("deneme-izin") || "prompt", verilecek: "granted", kurulu: {}, soruldu: 0, dinle: null });
  window.Capacitor = {
    getPlatform: () => "web",
    Plugins: {
      LocalNotifications: {
        checkPermissions: async () => ({ display: b.izin }),
        requestPermissions: async () => { b.soruldu++; b.izin = b.verilecek; localStorage.setItem("deneme-izin", b.izin); return { display: b.izin }; },
        schedule: async (o) => { for (const n of o.notifications) b.kurulu[n.id] = { ...n, at: +new Date(n.schedule.at) }; },
        cancel: async (o) => { for (const n of o.notifications) delete b.kurulu[n.id]; },
        addListener: async (_, f) => { b.dinle = f; },
      },
    },
  };
};
const kurulu = (x, a, b) => x.s.evaluate(([a, b]) => Object.values(window.__bildirim.kurulu).filter((n) => n.id >= a && n.id < b).sort((p, q) => p.at - q.at), [a, b]);

const TAROT = (t, id = "t1", ek = {}) => nesne(t, { id, tur: "tarot", dk: 9, rehber: "selene", niyet: "Should I take the new job?", ozet: "The Star after the Tower: a hopeful rebuild. Trust the slow path.", kartlar: [{ kart: "tower", ters: false, pozisyon: "past" }, { kart: "star", ters: false, pozisyon: "present" }, { kart: "three-of-cups", ters: true, pozisyon: "future" }], ...ek });

const BOLUM = {
  // ---------- ilk açılış, kurulum ----------
  async acilis() {
    const x = await telefon({ kayit: null });
    kontrol("ilk açılış: karşılama, üç ücretsiz dakika yazıyor", /Your first \d+ live minutes are free/.test(await x.ic(".alt-alan small")));
    await x.dokun(x.dugme(/^Language/, false));
    kontrol("dil paneli açılır", (await x.s.getByRole("dialog").isVisible()) && (await x.say('dialog [role="radio"]')) > 30);
    await x.dokun(x.s.getByRole("dialog").getByRole("button", { name: "Close" }), 400);
    await x.dokun(x.dugme("Begin"));
    kontrol("kutular boşken onay düğmesi kapalı", await x.dugme("Agree and continue").isDisabled());
    await x.dokun(".riza .kare");
    kontrol("yalnız 18+ kutusuyla da kapalı", await x.dugme("Agree and continue").isDisabled());
    await x.geri();
    kontrol("geri tuşu ilk adıma döner, onay verilmedi", (await x.dugme("Begin").isVisible()) && !(await x.kayit()).onay);
    await x.dokun(x.dugme("Begin"));
    for (const i of [0, 1]) if (!(await x.bul(".riza input").nth(i).isChecked())) await x.dokun(x.bul(".riza .kare").nth(i));
    await x.dokun(x.dugme("Agree and continue"));
    kontrol("onay kaydedildi, doğum formu açıldı", (await x.kayit()).onay?.surum === 1 && (await x.ekran()) === "kurulum");
    const kaydetD = x.dugme("See my chart");
    kontrol("boş formda düğme kapalı, eksik yazıyor", (await kaydetD.isDisabled()) && /Add your date of birth/.test(await x.ic(".alt-alan .bag")));
    const tarih = x.bul('input[type="date"]');
    await tarih.fill("2999-01-01");
    kontrol("gelecek tarih reddedilir", /between 1900 and today|in the future/.test(await x.ic(".form .hata")));
    await tarih.fill("1850-05-05");
    kontrol("1900 öncesi reddedilir", /between 1900 and today/.test(await x.ic(".form .hata")));
    await tarih.fill("1994-08-21");
    kontrol("doğru tarihte hata kalkar", (await x.say(".form .hata")) === 0);
    await x.bul('input[type="time"]').fill("07:45");
    const yer = x.bul('.arama input[type="search"]');
    await yer.fill("zzqqxx");
    await x.yazi("No city found").waitFor({ timeout: 6000 });
    kontrol("olmayan şehir: açıklama yazar, form ilerlemez", await kaydetD.isDisabled());
    await yer.fill("londo");
    await x.bul(".sonuclar button").first().waitFor();
    await x.dokun(x.bul(".sonuclar button", { hasText: "United Kingdom" }));
    kontrol("Londra seçildi, saat dilimi doğru", /London.*Europe\/London/.test(await x.ic(".form .secili")));
    await x.dokun(kaydetD, 600);
    const uclu = await x.ic(".uclu");
    kontrol("büyük üçlü: Aslan, Kova, Başak", /Leo Sun.*Aquarius Moon.*Virgo Rising/.test(uclu), uclu);
    await x.dokun(".acilir-dugme", 400);
    const diger = await x.ic(".diger");
    kontrol("Çin burcu ağaç köpek, yaşam yolu 7", /Wood Dog/.test(diger) && /Life Path 7/.test(diger), diger);
    await x.dokun(x.dugme("Enter Mantia"));
    kontrol("Oku açıldı", (await x.ekran()) === "oku");
    await x.yenile();
    const k = await x.kayit();
    kontrol("yeniden açınca onay ve doğum bilgisi duruyor", (await x.ekran()) === "oku" && k.profil.dogum.tarih === "1994-08-21" && k.profil.dogum.saat === "07:45" && k.profil.dogum.yer.tz === "Europe/London");
    await x.kapat("ilk açılış");

    const y = await telefon({ kayit: { profil: undefined } });
    kontrol("doğum bilgisi yoksa açılışta sorulur", (await y.ekran()) === "kurulum");
    await y.dokun(y.dugme("Not now"));
    await y.yenile();
    kontrol("\"Not now\" hatırlanır", (await y.ekran()) === "oku" && (await y.yazi("Add your birth details").count()) === 1);
    await y.dokun(y.dugme(/Add your birth details/, false));
    await y.bul('input[type="date"]').fill("1994-08-21");
    await y.dokun(y.dugme("I don't know"));
    await y.bul(".arama input").fill("New York");
    await y.dokun(y.bul(".sonuclar button"));
    await y.dokun(y.dugme("See my chart"), 600);
    const u = await y.ic(".uclu");
    kontrol("saatsiz doğum: yükselen bilinmiyor, Güneş Aslan", /Leo Sun/.test(u) && /Unknown Rising/.test(u), u);
    kontrol("saatsiz kayıt saat: null", (await y.kayit()).profil.dogum.saat === null);
    await y.kapat("doğum bilgisi olmadan");

    const z = await telefon({ kayit: { bozuk: 1 } });
    await z.s.evaluate(() => localStorage.setItem("mantia", "{bozuk"));
    await z.s.reload();
    await z.bul(".giris").waitFor({ timeout: 10000 });
    kontrol("bozuk kayıtta uygulama karşılamadan açılır", true);
    await z.kapat("bozuk kayıt");
  },

  // ---------- Oku ----------
  async oku() {
    const an = "2026-11-12T08:30:00Z";
    const t = Date.parse(an);
    const x = await telefon({ an, kayit: { defter: [TAROT(t - 2 * 3600e3)] } });
    kontrol("yedi okuma nesnesi", (await x.say(".masa li")) === 7);
    kontrol("selam ve ad: sabah", (await x.ic("h1")) === "Good morning, Ava", await x.ic("h1"));
    kontrol("tarih November 12", /November 12/i.test(await x.ic(".bas .ust-yazi")), await x.ic(".bas .ust-yazi"));
    const dk = await x.ic("button.dakika");
    kontrol("kalan ücretsiz süre yazıyor", /^\d+ free min$/.test(dk), dk);
    for (const [ad, tur] of [["Coffee cup", "kahve"], ["Tarot", "tarot"], ["Palm reading", "el"], ["I Ching coins", "iching"], ["Tea leaves", "cay"], ["Talk about my chart", "harita"], ["Numerology", "sayi"]]) {
      await x.dokun(x.bul(".masa li button", { hasText: ad }));
      const acilan = await x.s.evaluate(() => [window.__mantia.ui.ekran, window.__mantia.ui.tur?.id].join());
      kontrol(`${ad} kendi hazırlığını açar`, acilan === `hazirlik,${tur}` && (await x.ic("h1")) === ad, acilan);
      await x.geri();
    }
    kontrol("geri tuşu Oku'ya döner", (await x.ekran()) === "oku");
    await x.dokun(".gok");
    kontrol("Ay satırı Bugün'ü açar", (await x.ekran()) === "bugun");
    await x.geri();
    kontrol("son okuma fişi", (await x.yazi("Pick up your last reading").count()) === 1);
    await x.dokun(x.dugme("Dismiss"));
    await x.yenile();
    kontrol("kapatılan fiş geri gelmez, okuma defterde durur", (await x.yazi("Pick up your last reading").count()) === 0 && (await x.kayit()).defter.length === 1);
    await x.saat("2026-11-13T00:00:30Z");
    kontrol("gece yarısı: tarih ve selam döner", /November 13/i.test(await x.ic(".bas .ust-yazi")) && /Good night/.test(await x.ic("h1")), await x.ic(".bas"));
    for (const [ad, e] of [["Today", "bugun"], ["Chart", "harita"], ["Journal", "defter"], ["You", "sen"], ["Read", "oku"]]) {
      await x.sekme(ad);
      const etkin = await x.ic('.alt-menu [aria-current="page"]');
      kontrol(`alt menü: ${ad}`, (await x.ekran()) === e && etkin === ad);
    }
    await x.kapat("Oku");

    const y = await telefon({ durum: { bolge: { ulke: "US", eyalet: "TX", kapali: false, ucretli_kapali: false, el_kapali: true } } });
    kontrol("el falı kapalı bölge: masada altı okuma, el falı yok", (await y.say(".masa li")) === 6 && (await y.say(".masa li.el")) === 0);
    // Bölge okuma öncesinde değişirse (uçak indi) hazırlıktaki el falı da başlamaz.
    await y.s.evaluate(() => window.__mantia.hazirlikAc("el"));
    await bekle(300);
    kontrol("kapalı bölgede el falı hazırlığı başlatmaz", (await y.dugme("Start live reading").isDisabled()) && (await y.say(".el-onay input")) === 0);
    await y.kapat("el falı kapalı bölge");

    const z = await telefon({ durum: { bolge: { ulke: "US", eyalet: "PA", kapali: false, ucretli_kapali: true, el_kapali: false } } });
    kontrol("ücretli bölüm kapalı bölge: iletisi yazar, dakika düğmesi kapalı", /aren't available in your area/.test(await z.ic(".servis")) && (await z.bul("button.dakika").isDisabled()));
    await z.git("abonelik");
    kontrol("orada satış yok", (await z.say(".satin-al")) === 0 && (await z.yazi("Paid readings aren't available where you are").count()) === 1);
    await z.kapat("ücretli kapalı bölge");

    const w = await telefon({ durum: { bolge: { ulke: "TR", kapali: true } } });
    kontrol("kapalı ülkede uygulama kapalı, menü yok", (await w.yazi("Mantia isn't available in your region").count()) === 1 && (await w.say(".alt-menu")) === 0);
    w.d.ek = {};
    await w.s.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
    await w.bul(".masa").waitFor({ timeout: 5000 });
    kontrol("açık ülkeye dönünce kendiliğinden açılır", true);
    await w.kapat("kapalı ülke");
  },

  // ---------- hazırlık ----------
  async hazirlik() {
    const x = await telefon({ kayit: { profil: undefined, dogumSonra: true }, hareketAz: false });
    const ac = async (tur) => { await x.s.evaluate((t) => { window.__mantia.git("oku"); window.__mantia.hazirlikAc(t); }, tur); await bekle(500); };
    await ac("iching");
    kontrol("I Ching: paralar masada, uçuş yok", (await x.say(".atis")) === 0);
    await x.dokun(x.s.getByRole("radio", { name: "Throw for me" }), 120);
    kontrol("I Ching: üç para havalanır", (await x.say(".atis .para")) === 3);
    await x.bul(".atis .para").first().waitFor({ state: "detached", timeout: 6000 });
    kontrol("I Ching: paralar düşer, masada durur", (await x.bul(".atis .duran").isVisible()) && !/ucuyor/.test(await x.bul(".atis .duran").getAttribute("class")));
    await x.dokun(x.s.getByRole("radio", { name: "I have coins" }));
    kontrol("I Ching: seçim geri alınır", (await x.say(".atis")) === 0);
    await ac("tarot");
    await x.dokun(x.s.getByRole("radio", { name: "One card" }));
    await x.dokun(x.s.getByRole("radio", { name: "Draw for me" }));
    kontrol("Tarot: tek kart ve çek seçili", (await x.bul('.segment [aria-checked="true"]').allInnerTexts()).join() === "One card,Draw for me");
    for (const o of ["Love and relationships", "Just curious"]) await x.dokun(x.dugme(o));
    kontrol("öneri soruya yazılır, sonuncusu kalır", (await x.bul("#hz-niyet").inputValue()) === "Just curious");
    await x.dokun(x.bul(".rehber").getByRole("button", { name: "Change" }), 500);
    await x.dokun(x.s.getByRole("dialog").getByRole("radio", { name: /^Orion/ }));
    await x.dokun(x.s.getByRole("dialog").getByRole("button", { name: "Done" }), 400);
    kontrol("rehber değişti ve kaydedildi", (await x.ic(".rehber b")) === "Orion" && (await x.kayit()).ayar.rehber === "orion");
    await ac("sayi");
    await x.bul("#hz-niyet").fill("What does this year hold?");
    kontrol("numeroloji doğum bilgisi ister", (await x.dugme("Start conversation").count()) === 0);
    await x.dokun(x.bul(".alt-alan").getByRole("button", { name: "Add your birth details" }));
    kontrol("doğum formu açıldı", (await x.ekran()) === "kurulum");
    await x.geri();
    kontrol("geri dönünce yazılan soru duruyor", (await x.ekran()) === "hazirlik" && (await x.bul("#hz-niyet").inputValue()) === "What does this year hold?");
    await ac("el");
    kontrol("el falı onaysız başlamaz", await x.dugme("Start live reading").isDisabled());
    await x.dokun(".el-onay .kare");
    kontrol("onay kutusuyla açılır, daha kaydedilmez", (await x.dugme("Start live reading").isEnabled()) && !(await x.kayit()).elOnay);
    await ac("kahve");
    await ac("el");
    kontrol("başlatılmadan çıkılan onay sayılmaz", await x.dugme("Start live reading").isDisabled());
    await x.kapat("hazırlık");

    const y = await telefon({ kayit: { elOnay: Date.UTC(2026, 10, 3, 12) } });
    await y.s.evaluate(() => window.__mantia.hazirlikAc("el"));
    await bekle(400);
    kontrol("verilmiş onayın günü yazar, okuma açılabilir", /You agreed on November 3/.test(await y.ic(".el-verildi")) && (await y.dugme("Start live reading").isEnabled()));
    await y.dokun(y.dugme("Withdraw"));
    kontrol("onay geri alınır ve silinir", (await y.dugme("Start live reading").isDisabled()) && !("elOnay" in (await y.kayit())));
    await y.kapat("el falı onayı");

    const z = await telefon({ durum: { kalan_sn: 0 } });
    await z.s.evaluate(() => window.__mantia.hazirlikAc("kahve"));
    await bekle(400);
    kontrol("dakikası bitmiş (ücretsiz): başlatılamaz, nedeni yazar", (await z.dugme("Start live reading").isDisabled()) && /free minutes are used up/.test(await z.ic(".alt-alan .servis")));
    z.d.ek = { plan: "plus", kalan_sn: 0 };
    await z.s.evaluate(() => window.__mantia.durumYenile());
    await bekle(500);
    kontrol("dakikası bitmiş (abone): bu ayın dakikaları yazar", /This month's live minutes are used up/.test(await z.ic(".alt-alan .servis")) && (await z.dugme("Start live reading").isDisabled()));
    z.d.ek = { servis: false, servis_neden: "yogun" };
    await z.s.evaluate(() => window.__mantia.durumYenile());
    await bekle(500);
    kontrol("günün ücretsizleri dolu: yarın açılacağı yazar", /all taken. New ones open tomorrow/.test(await z.ic(".alt-alan .servis")));
    await z.kapat("dakikası bitmiş");
  },

  // ---------- canlı okuma: uygulamanın attığı para ve çektiği kart, deftere kayıt ----------
  async canli() {
    await ayarla({ ip_gunluk_sn: "100000", ucretsiz_sn: "600" });
    await fetch(`${MODEL}/ayar?bekle=0`).catch(() => {});
    try {
      const x = await telefon({ izin: ["camera", "microphone"] });
      // Rehber çağrılmadan vazgeçilen okuma deftere girmez (kartlar önceden çekilmiş olsa da).
      await x.dokun(x.bul(".masa li button", { hasText: "Tarot" }));
      await x.dokun(x.s.getByRole("radio", { name: "Draw for me" }));
      await x.dokun(x.dugme("Start conversation").or(x.dugme("Start live reading")).first(), 1500);
      const cagri = await x.bul(".canli .ana-dugme").count();
      await x.geri();
      await bekle(500);
      kontrol("rehber çağrılmadan çıkınca deftere boş okuma yazılmaz", cagri === 1 && !(await x.kayit()).defter?.length && !(await x.kayit()).devam && (await x.s.evaluate(() => window.__mantia.okuma.sonuc.kartlar.length)) === 0, JSON.stringify([cagri, (await x.kayit()).defter, (await x.kayit()).devam]));
      for (const [tur, ad, secim] of [["iching", "I Ching coins", "Throw for me"], ["tarot", "Tarot", "Draw for me"]]) {
        await x.git("oku");
        await x.dokun(x.bul(".masa li button", { hasText: ad }));
        await x.dokun(x.s.getByRole("radio", { name: secim }));
        await x.bul("#hz-niyet").fill(`A question for ${tur}`);
        // Çift dokunuş tek okuma açar ve rehberi çağırmaz: hazırlık durur, süre işlemez.
        await x.dugme("Start conversation").or(x.dugme("Start live reading")).first().dblclick({ delay: 40 });
        await x.bul(".canli .ana-dugme:not(:disabled)").waitFor({ timeout: 20000 }).catch(() => {});
        await bekle(1000);
        kontrol(`${tur}: çift dokunuş hazırlığı atlamaz`, (await x.s.evaluate(() => window.__mantia.okuma.etkin?.hal)) === "hazirlik");
        await x.dokun(".canli .ana-dugme", 0);
        // Sahte mikrofonun bip sesi rehberin sözünü keser: kapatılır.
        await x.dokun(x.dugme("Turn mic off"), 0);
        await x.s.waitForFunction((t) => { const o = window.__mantia.okuma.etkin; return o?.hal === "canli" && (t === "iching" ? o.cizgiler.length === 6 : o.kartlar.length >= 1); }, tur, { timeout: 25000 });
        await bekle(1500);
        if (tur === "tarot") kontrol("Tarot: rehberin söylediği kart masada dönüp açılır", await x.bul(".canli .kart:not(.kapali) img").first().waitFor({ timeout: 20000 }).then(() => true, () => false));
        await x.geri();
        await x.s.waitForFunction(() => window.__mantia.ui.ekran === "son", null, { timeout: 10000 });
        await bekle(500);
        const k = (await x.kayit()).defter[0];
        kontrol(`${tur}: okuma deftere soru ve süreyle yazıldı`, k.tur === tur && k.niyet === `A question for ${tur}` && (await x.kayit()).defter.length === (tur === "iching" ? 1 : 2), JSON.stringify([k.tur, k.niyet, k.dk]));
        if (tur === "iching") {
          kontrol("I Ching: altı geçerli çizgi, ekranda aynı altıgram", k.cizgiler.length === 6 && k.cizgiler.every((c) => [6, 7, 8, 9].includes(c)) && /\d+\. /.test(await x.ic(".altigram-ad")));
        } else kontrol("Tarot: çekilen kartlar kayıtta, yinelenmez", k.kartlar.length >= 1 && new Set(k.kartlar.map((c) => c.kart)).size === k.kartlar.length, JSON.stringify(k.kartlar));
        kontrol(`${tur}: eğlence ve yapay zekâ bildirimi`, /entertainment and self-reflection. Your guide is an AI/.test(await x.ic(".eglence-notu")));
        kontrol(`${tur}: soru başlıkta`, (await x.ic("h1")) === `A question for ${tur}`);
        if (tur === "iching") {
          await x.bul(".yaprakta textarea").fill("It felt true.");
          await x.geri();
          kontrol("Kaydet'e basmadan çıkınca not kaybolmaz", (await x.kayit()).defter[0].not === "It felt true.");
        }
      }
      await x.dokun(x.bul(".geri-bak").getByRole("button", { name: "In 1 week" }), 500);
      const gb = (await x.kayit()).defter[0].geriBak;
      kontrol("bir hafta sonrasına hatırlatma", Math.round((gb.t - Date.now()) / GUN) === 7 || Math.round((gb.t - Date.now()) / GUN) === 6, new Date(gb.t).toString());
      await x.dokun(x.dugme("Open journal"));
      kontrol("defterde iki okuma", (await x.say(".bas-kayit")) + (await x.say(".kayit")) === 2);
      await x.kapat("canlı okuma");
    } finally {
      await ayarla({ ip_gunluk_sn: "900", ucretsiz_sn: "180" });
      await fetch(`${MODEL}/ayar?bekle=1`).catch(() => {});
    }
  },

  // ---------- Bugün ----------
  async bugun() {
    /** Bugün'ün tek kâğıdındaki kapalı satır. */
    const satir = (x, ad) => x.bul(".ayrintilar > .acilir > button", { hasText: ad });
    const x = await telefon({ an: "2026-11-12T09:00:00Z" });
    await x.sekme("Today");
    await x.bul(".yorum p").first().waitFor();
    kontrol("başlık kişinin burcu, yorum bugünün", (await x.ic(".yorum-ust h2")) === "Leo today" && x.istek[0] === "leo 2026-11-12", x.istek.join());
    await x.dokun(x.dugme("Read it all"));
    kontrol("yorum açılır ve kapanır", (await x.say(".yorum p.kisa")) === 0 && (await x.dugme("Show less").count()) === 1);
    await x.dokun(x.dugme("Show less"));
    await x.dokun(".buyuk-ay", 400);
    kontrol("Ay'ın ayrıntısı: yüzde ve sonraki burç", /\d+\s?%/.test(await x.ic(".ay-alt")) && /Enters \w+/.test(await x.ic(".ay-alt")), await x.ic(".ay-alt"));
    kontrol("ayrıntılar kapalı gelir", (await x.say(".ayrintilar > .acilir")) === 4 && (await x.say(".ayrintilar .ic")) === 0);
    for (const ad of ["Your numbers today", "Eclipses ahead", "Seeing a number?"]) await x.dokun(satir(x, ad), 400);
    kontrol("numaralar: 12 Kasım 2026 kişisel yıl 3, ay 5, gün 8", (await x.bul(".taslar dd .yalniz-okuyucu").allInnerTexts()).join() === "8,5,3", (await x.bul(".taslar dd .yalniz-okuyucu").allInnerTexts()).join());
    await x.bul(".serit button").first().waitFor();
    kontrol("önündeki 31 gün yarından başlar", (await x.say(".serit button")) === 31 && /November 13/.test(await x.bul(".serit button").first().getAttribute("aria-label")));
    const yeni = x.bul('.serit button[aria-label*="November 20"]');
    await x.dokun(yeni);
    kontrol("seçilen günün tarihi yazar", /November 20/i.test(await x.ic(".gun .ust-yazi")));
    kontrol("dolunay 24 Kasım'da", /Full Moon/.test(await x.bul('.serit button[aria-label*="November 24"]').getAttribute("aria-label")), await x.bul('.serit button[aria-label*="November 24"]').getAttribute("aria-label"));
    const melek = x.bul(".melek-alan");
    await melek.fill("abc");
    kontrol("melek sayısı: harfte yorum yok", (await x.say(".melek")) === 0);
    await melek.fill("11:11");
    kontrol("melek sayısı: 11:11 okunur", /Often read as a sign of/.test(await x.ic(".melek")));
    await melek.fill("7");
    kontrol("melek sayısı: tek rakamda yorum yok", (await x.say(".melek")) === 0);
    await x.dokun(x.bul(".tutulmalar button").nth(1));
    kontrol("tutulma seçilir, adı ve günü yazar", /eclipse.*2027/i.test(await x.ic(".tutulma-ad")), await x.ic(".tutulma-ad"));
    await x.saat("2026-11-13T00:01:00Z");
    await x.bul(".yorum p").first().waitFor();
    await bekle(400);
    kontrol("gün dönünce gün, yorum ve sayılar yenilenir", (await x.ic(".gun-sayi")) === "13" && x.istek.at(-1) === "leo 2026-11-13" && (await x.bul(".taslar dd .yalniz-okuyucu").first().innerText()) === "9", x.istek.join());
    const once = x.istek.length;
    await x.sekme("Read");
    await x.sekme("Today");
    kontrol("aynı gün yorum yeniden istenmez", x.istek.length === once);
    await x.kapat("Bugün");

    const y = await telefon({ an: "2026-11-12T09:00:00Z", kayit: { profil: undefined, dogumSonra: true } });
    await y.sekme("Today");
    kontrol("doğum bilgisi yok: 12 burç, yorum istenmez", (await y.say(".isaretler button")) === 12 && y.istek.length === 0);
    await y.dokun(y.s.getByRole("radio", { name: "Virgo" }), 500);
    kontrol("seçilen burcun yorumu gelir", y.istek.join() === "virgo 2026-11-12" && (await y.ic(".yorum-ust h2")) === "Virgo today");
    await y.yenile();
    await y.sekme("Today");
    kontrol("burç hatırlanır", (await y.ic(".yorum-ust h2")) === "Virgo today");
    kontrol("kişisel bölümler yok, doğum bilgisi daveti var", (await y.say(".taslar")) === 0 && (await y.yazi("Make Today about you").count()) === 1);
    await y.kapat("Bugün, doğum bilgisi yok");

    // Güneş dönüşü: Ava'nın Güneş'i 21 Ağustos 2027'de doğum yerine döner.
    const z = await telefon({ an: "2027-08-20T06:00:00Z" });
    await z.sekme("Today");
    await satir(z, "Transits to your chart").waitFor();
    kontrol("kapalı satırda dönüşün özeti", /Solar return tomorrow/.test(await satir(z, "Transits to your chart").innerText()));
    await z.dokun(satir(z, "Transits to your chart"), 400);
    const yarin = await z.ic(".transitler");
    kontrol("Güneş dönüşüne bir gün kala", /Solar return tomorrow/.test(yarin), yarin.slice(-120));
    await z.s.evaluate(() => [...document.querySelectorAll(".transitler .acilir")].at(-1).querySelector("button").click());
    await bekle(400);
    const gun = await z.ic(".transitler .acilir:last-child .ic");
    kontrol("dönüş günü 21 Ağustos", /August 21/.test(gun), gun);
    for (const saat of ["01:00", "21:00"]) {
      await z.saat(`2027-08-21T${saat}:00Z`);
      await bekle(400);
      kontrol(`doğum gününde saat ${saat}: kutlama yazar`, /Happy solar return!/.test(await z.ic(".transitler")), (await z.ic(".transitler")).slice(-120));
    }
    await z.saat("2027-08-22T12:00:00Z");
    await bekle(400);
    kontrol("ertesi gün bir yıl sonrası yazar", /Solar return in 36\d days/.test(await z.ic(".transitler")), (await z.ic(".transitler")).slice(-120));
    await z.kapat("Güneş dönüşü");
  },

  // ---------- günün kartı ----------
  async kart() {
    const x = await telefon({ an: "2026-11-12T09:00:00Z", hareketAz: false });
    await x.sekme("Today");
    const yer = x.bul(".gunun-karti .kart-yeri");
    kontrol("kart kapalı gelir, adı görünmez", (await x.say(".gunun-karti .kart.kapali")) === 1 && (await x.say(".gunun-karti .soz")) === 0);
    await yer.dblclick();
    await bekle(1100);
    const ad = await x.ic(".gunun-karti p.kart-adi");
    const govde = await x.s.evaluate(() => { const e = document.querySelector(".gunun-karti .kart .govde"); return [getComputedStyle(e).transform, !!document.querySelector(".gunun-karti .kart:not(.kapali)")]; });
    kontrol("dokununca döner, adı ve sözü yazar", !!ad && govde[1] && (await x.ic(".gunun-karti .soz")).length > 10, ad + govde[0]);
    await x.yenile();
    await x.sekme("Today");
    kontrol("yeniden açınca aynı kart açık", (await x.ic(".gunun-karti p.kart-adi")) === ad && (await yer.isDisabled()));
    await x.bul(".gunun-karti").getByRole("button", { name: "Save" }).dblclick();
    await bekle(300);
    let d = (await x.kayit()).defter ?? [];
    kontrol("iki kez dokununca deftere bir kayıt", d.length === 1 && d[0].tur === "gunluk" && d[0].kartlar.length === 1, `${d.length} kayıt`);
    await x.sekme("Journal");
    await x.dokun(".bas-kayit");
    kontrol("defterde kart ve sözü", (await x.ekran()) === "kayit" && (await x.ic(".ekran")).includes(ad), ad);
    await x.dokun(x.dugme("Delete"), 750);
    await x.dokun(x.dugme("Tap again to delete"));
    await x.sekme("Today");
    kontrol("kayıt silinince yeniden kaydedilebilir", (await x.bul(".gunun-karti").getByRole("button", { name: "Save" }).count()) === 1);
    await x.saat("2026-11-12T23:59:30Z");
    kontrol("gece yarısından önce kart açık", (await x.say(".gunun-karti .soz")) === 1);
    const gorulen = new Set([ad]);
    let kapali = true;
    for (let i = 1; i < 6; i++) {
      await x.saat(Date.parse("2026-11-12T00:00:20Z") + i * GUN);
      kapali &&= (await x.say(".gunun-karti .kart.kapali")) === 1 && (await x.say(".gunun-karti .soz")) === 0;
      await x.dokun(yer, 200);
      gorulen.add(await x.ic(".gunun-karti p.kart-adi"));
    }
    kontrol("her gün yeni kapalı kart gelir, yinelenmez", kapali && gorulen.size === 6, [...gorulen].join());
    d = (await x.kayit()).gununKarti;
    kontrol("dünün kaydı bugünün kartına bağlı kalmaz", d.tarih === "2026-11-17" && !d.kayitId, JSON.stringify(d));
    await x.kapat("günün kartı");
  },

  // ---------- yeni ay niyeti: yeni ay 9 Ara 2026 00:52, dolunay 24 Ara 01:28; yeni ay 7 Oca 2027 20:24, dolunay 22 Oca (UTC) ----------
  async niyet() {
    const x = await telefon({ an: "2026-12-08T10:00:00Z" });
    await x.sekme("Today");
    const alan = x.bul("#ya-niyet");
    kontrol("yeni aydan önce niyet görünmez", (await alan.count()) === 0);
    await x.saat("2026-12-09T08:00:00Z");
    kontrol("yeni ay günü yazma kâğıdı gelir", (await alan.count()) === 1);
    kontrol("boş niyet kaydedilmez", await x.bul(".niyet button").isDisabled());
    await alan.fill("   ");
    kontrol("yalnız boşluk da kaydedilmez", await x.bul(".niyet button").isDisabled());
    await alan.fill("Walk every morning");
    await x.dokun(".niyet button");
    kontrol("niyet kaydedildi, satır oldu", (await x.kayit()).niyet?.metin === "Walk every morning" && /Walk every morning/.test(await x.ic(".satir-niyet")));
    await x.dokun(x.bul(".satir-niyet").getByRole("button", { name: "Edit" }));
    kontrol("düzenlemede yazı duruyor", (await alan.inputValue()) === "Walk every morning");
    await alan.fill("Walk <b>every</b> evening");
    await x.dokun(".niyet button");
    await x.yenile();
    await x.sekme("Today");
    kontrol("düzenlenen niyet yeniden açınca duruyor, işaret yazı olarak kalır", /Walk <b>every<\/b> evening/.test(await x.ic(".satir-niyet")) && !((await x.kayit()).defter ?? []).length);
    await x.saat("2026-12-15T10:00:00Z");
    kontrol("ara günde satır durur, düzenlenmez", (await x.say(".satir-niyet")) === 1 && (await x.say(".satir-niyet button")) === 0);
    await x.saat("2026-12-24T10:00:00Z");
    kontrol("dolunayda geri bakış", /Walk <b>every<\/b> evening/.test(await x.ic(".niyet.bak blockquote")));
    kontrol("boş not kaydedilmez", await x.bul(".niyet.bak button").isDisabled());
    await x.bul("#ya-not").fill("Most evenings.");
    await x.bul(".niyet.bak button").dblclick();
    await bekle(300);
    let k = await x.kayit();
    kontrol("not niyetle birlikte deftere bir kez geçti", k.defter?.length === 1 && k.defter[0].tur === "not" && k.defter[0].ozet === "Walk <b>every</b> evening\n\nMost evenings.", JSON.stringify(k.defter));
    kontrol("bakılan niyet kalkar", (await x.say(".niyet, .satir-niyet")) === 0);
    await x.saat("2027-01-08T10:00:00Z");
    kontrol("sonraki yeni ayda boş kâğıt", (await alan.count()) === 1 && (await alan.inputValue()) === "");
    await alan.fill("Call my sister");
    await x.dokun(".niyet button");
    k = await x.kayit();
    kontrol("bakılmış niyet deftere ikinci kez yazılmaz", k.defter.length === 1 && k.niyet.metin === "Call my sister" && !k.niyet.bakildi);
    // Dolunayda uygulama açılmadı: sonraki yeni ayda (6 Şubat 2027) yeni niyet yazılınca eskisi deftere geçer.
    await x.saat("2027-02-07T10:00:00Z");
    kontrol("bakılmayan niyet: yeni ayda yeni kâğıt", (await alan.count()) === 1);
    await alan.fill("Rest more");
    await x.dokun(".niyet button");
    k = await x.kayit();
    kontrol("bakılmayan niyet kaybolmaz, deftere geçer", k.defter.length === 2 && k.defter.some((d) => d.tur === "not" && /Call my sister/.test(d.ozet)) && k.niyet.metin === "Rest more", JSON.stringify(k.defter.map((d) => d.ozet)));
    const eski = k.defter.find((d) => /Call my sister/.test(d.ozet));
    kontrol("deftere kendi ayının günüyle yazılır", new Date(eski?.zaman).toISOString().slice(0, 7) === "2027-01" && k.defter.every((d, i, l) => !i || l[i - 1].zaman >= d.zaman), new Date(eski?.zaman ?? 0).toISOString());
    await x.kapat("yeni ay niyeti");
  },

  // ---------- Harita ve yıl ----------
  async harita() {
    const x = await telefon({ kayit: { profil: { ...AVA, dogumAdi: "Ava Marie Collins" } } });
    await x.sekme("Chart");
    kontrol("başlık ve doğum bilgisi", /Ava's chart/.test(await x.ic("h1")) && /August 21, 1994, 7:45\s?AM, London/.test(await x.ic(".dogum")), await x.ic(".dogum"));
    const uclu = await x.ic(".uc-ad");
    kontrol("Batı: Aslan, Kova, Başak", /Leo/.test(uclu) && /Aquarius/.test(uclu) && /Virgo/.test(uclu), uclu);
    await x.dokun(x.bul(".uc-ad button").nth(1));
    kontrol("Ay'a dokununca kâğıtta Ay Kova", /Moon.*Aquarius/.test(await x.ic(".secilen")), await x.ic(".secilen"));
    await x.dokun(x.bul(".secilen .oklar button").last());
    kontrol("oklar sıradaki gezegene geçer", !/^Moon/.test(await x.ic(".secilen h2")));
    await x.dokun(x.dugme("Planets"), 500);
    const gezegenler = await x.ic(".ayrintilar .acilir.acik");
    kontrol("gezegen listesi: ev sistemi, evler, AC ve MC", /Placidus/i.test(gezegenler) && /House 12/.test(gezegenler) && /AC/.test(gezegenler) && /MC/.test(gezegenler), gezegenler.slice(0, 160));
    await x.dokun(x.dugme("Your balance"), 500);
    const sayilar = (await x.bul(".denge .cubuk-satir b").allInnerTexts()).map(Number);
    kontrol("element dengesi toplamı on gezegen (ve yükselen)", [10, 11, 12].includes(sayilar.reduce((a, b) => a + b, 0)), sayilar.join());
    await x.dokun(x.s.getByRole("tab", { name: "Vedic" }), 500);
    kontrol("Vedik: nakşatra ve bugünü içeren daşa", /Your nakshatra/i.test(await x.ic(".konak")) && (await x.say(".serit .su")) === 1, await x.ic(".konak"));
    kontrol("Vedik: dokuz dönem", (await x.say(".serit button")) === 9);
    await x.dokun(x.s.getByRole("tab", { name: "Chinese" }), 500);
    const cin = await x.ic(".dosya");
    kontrol("Çin: 1994 yılı 甲戌", /甲/.test(cin) && /戌/.test(cin));
    await x.dokun(x.s.getByRole("tab", { name: "Numerology" }), 500);
    const diger = await x.ic(".dosya");
    kontrol("Numeroloji: yaşam yolu 7, Maya 2 Akʼbal, pazar kırmızısı, fındık", /Life Path 7/.test(diger) && /2 Ak/.test(diger) && /red/i.test(diger) && /Hazel/i.test(diger), diger.slice(0, 400));
    kontrol("ad sayıları var, ad daveti yok", (await x.say(".taslar button")) === 5 && (await x.say(".ad-ekle")) === 0, String(await x.say(".taslar button")));
    // Açık bölgede davetsiz portre: sahte model yazar, telefonda saklanır.
    // Ağ başına günlük portre sınırı sınama boyunca yükseltilir.
    await ayarla({ portre_ag_gunluk: "100000" });
    try {
      await x.dokun(x.s.getByRole("tab", { name: "Western" }), 300);
      await x.dokun(x.dugme("Write my portrait"), 0);
      await x.bul(".portre.acik").waitFor({ timeout: 30000 });
    } finally {
      await ayarla({ portre_ag_gunluk: "15" });
    }
    kontrol("portre yazıldı: beş bölüm", (await x.kayit()).portre?.veri.bolumler.length === 5);
    const pb = await x.ic(".portre h3");
    await x.yenile();
    await x.sekme("Chart");
    kontrol("portre yeniden açınca duruyor", (await x.ic(".portre h3")) === pb);
    await x.dokun(".dogum");
    await x.bul('input[type="time"]').fill("19:45");
    await x.dokun(x.dugme("Save"), 500);
    await x.dokun(x.dugme("Done"));
    kontrol("saat değişince harita değişir, eski portre kalkar", (await x.ekran()) === "harita" && !/Virgo/.test(await x.ic(".uc-ad")) && (await x.say(".portre.acik")) === 0, await x.ic(".uc-ad"));
    await x.dokun(x.bul(".paylasim").last().locator(".acilir-dugme"), 600);
    const kart = await x.inen(x.bul(".paylasim").last().getByRole("button", { name: "More" }));
    kontrol("paylaşım kartı iner", /^mantia-.*\.(jpg|jpeg|png)$/.test(kart.ad), kart.ad);
    await x.dokun(x.dugme("Your year ahead"), 1500);
    await x.bul(".ay-dugme").first().waitFor({ timeout: 8000 });
    // Bugünden bir yıl sonrasına: ayın ortasında başlarsa aynı ay iki uçta da durur (13).
    const aylar = await x.bul(".ay-dugme").evaluateAll((l) => l.map((b) => b.getAttribute("aria-label")));
    const b = new Date();
    const beklenen = aylar.map((_, n) => new Intl.DateTimeFormat("en", { month: "long", year: "numeric" }).format(new Date(b.getFullYear(), b.getMonth() + n, 1)));
    kontrol("önündeki yıl: bu aydan başlar, aylar sırayla ve eksiksiz", [12, 13].includes(aylar.length) && aylar.join() === beklenen.join(), aylar.join());
    await x.dokun(x.bul(".ay-dugme").nth(5));
    kontrol("dokunulan ay açılır", (await x.ic(".ayin h2")) === (await x.bul(".ay-dugme").nth(5).getAttribute("aria-label")));
    await x.geri();
    kontrol("yıldan geri: Harita", (await x.ekran()) === "harita");
    await x.kapat("Harita");

    const y = await telefon({ kayit: { profil: { ad: "Ava", dogum: { ...AVA.dogum, saat: null } } } });
    await y.sekme("Chart");
    kontrol("saatsiz: yükselen ?, doğum bilgisinde yazar", /\?/.test(await y.ic(".uc-ad")) && /time unknown/.test(await y.ic(".dogum")), await y.ic(".uc-ad"));
    await y.dokun(y.bul(".uc-ad button").nth(2));
    kontrol("saatsiz: yükselen saat ister", /Needs your birth time/.test(await y.ic(".secilen")));
    await y.dokun(y.s.getByRole("tab", { name: "Chinese" }), 400);
    kontrol("saatsiz: dördüncü sütun ?", (await y.say(".sutun .bos")) === 1);
    await y.git("yil");
    await y.bul(".ay-dugme").first().waitFor({ timeout: 10000 });
    kontrol("saatsiz: yılda ev yok, notu var", (await y.yazi("Birth time unknown").count()) === 1 && (await y.dugme("Now").count()) === 0);
    await y.kapat("saatsiz harita");

    const z = await telefon({ kayit: { profil: undefined, dogumSonra: true } });
    await z.sekme("Chart");
    kontrol("doğum bilgisi yok: davet, sekme yok", (await z.say('[role="tab"]')) === 0);
    await z.dokun(z.dugme("Add birth details"));
    await z.geri();
    kontrol("formdan geri: Harita", (await z.ekran()) === "harita");
    await z.git("yil");
    kontrol("yıl: önce doğum bilgisi ister", (await z.yazi("Add your birth details first.").count()) === 1);
    await z.kapat("haritasız");
  },

  // ---------- yıldız haritası ----------
  async gokyuzu() {
    const x = await telefon({ kayit: { kisiler: [{ ...SAM, dogum: { ...SAM.dogum, saat: null } }] } });
    await x.sekme("You");
    await x.dokun(x.dugme("Your star map"));
    await x.bul("svg .takim").first().waitFor({ timeout: 15000 });
    kontrol("yıldızlar, adlar ve çizgiler çizildi", (await x.say(".kat circle")) + (await x.bul(".sonuk").evaluateAll((l) => l.reduce((n, p) => n + p.getAttribute("d").split("M").length - 1, 0))) > 300 && (await x.say(".adlar text")) > 5);
    kontrol("başlık, yer ve tarih", /The night you were born/.test(await x.ic("figcaption")) && /London.*August 21, 1994/.test(await x.ic("figcaption")));
    kontrol("takımyıldız adı en çok altı, gökteki yazı en az 13 px", (await x.say(".takim-ad")) <= 6 && (await x.bul(".adlar text").evaluateAll((l) => Math.min(...l.map((e) => parseFloat(getComputedStyle(e).fontSize) * e.ownerSVGElement.getScreenCTM().a)))) >= 12.9);
    await x.s.waitForTimeout(700);
    const mars = await x.bul(".gezegen-ad", { hasText: "Mars" }).boundingBox();
    await x.s.touchscreen.tap(mars.x + mars.width / 2, mars.y + mars.height / 2);
    kontrol("dokunulan gezegenin adı büyük yazar", (await x.ic(".bulunan")) === "Mars");
    await x.dokun(x.dugme("Constellation lines"));
    await x.dokun(x.dugme("Names"));
    kontrol("çizgiler ve adlar kapanır", (await x.say("svg .takim")) === 0 && (await x.say(".adlar text")) === 0);
    await x.dokun(x.dugme("Names"));
    kontrol("üst çubukta ikinci paylaş düğmesi yok", (await x.say(".ust-cubuk button")) === 1);
    await x.dokun(x.bul(".paylasim").locator(".acilir-dugme"), 600);
    const kart = await x.inen(x.bul(".paylasim").getByRole("button", { name: "More" }));
    kontrol("alttaki paylaşımdan harita iner", kart.ad === "mantia-star-map.png" && readFileSync(kart.yol).length > 50_000, kart.ad);
    await x.dokun(x.s.getByRole("radio", { name: "Sam" }), 800);
    kontrol("öteki kişinin göğü, saatsiz notu 10 PM", /The night Sam was born/.test(await x.ic("figcaption")) && /shows 10 PM/.test(await x.ic(".not")));
    await x.dokun(x.bul(".acilir-dugme", { hasText: "More" }), 400);
    kontrol("saat ve koordinat", /40\.71° N, 74\.01° W/.test(await x.ic(".ayrinti")), await x.ic(".ayrinti"));
    await x.geri();
    kontrol("Sen'den açılan yıldız haritasından geri: Sen", (await x.ekran()) === "sen", await x.ekran());
    await x.sekme("Chart");
    await x.dokun(x.dugme("The sky the night you were born", false));
    await x.geri();
    kontrol("Harita'dan açılandan geri: Harita", (await x.ekran()) === "harita");
    await x.kapat("yıldız haritası");
    const y = await telefon({ kayit: { profil: undefined, dogumSonra: true } });
    await y.git("gokyuzu");
    kontrol("kişi yokken davet", (await y.dugme("Add birth details").count()) === 1);
    await y.kapat("yıldız haritası, kişi yok");
  },

  // ---------- Uyum, kişi ve ikinizin takvimi ----------
  async uyum() {
    const x = await telefon({ an: "2026-11-12T09:00:00Z" });
    await x.sekme("You");
    await x.dokun(x.dugme(/People and compatibility/, false));
    await x.dokun(x.dugme("Add someone"));
    const k = x.bul(".alt-alan .dugme");
    kontrol("boş kişi kaydedilmez, eksik yazar", (await k.isDisabled()) && /Add their name/.test(await x.ic(".alt-alan small")));
    await x.geri();
    kontrol("kişi formundan geri: Uyum", (await x.ekran()) === "uyum", await x.ekran());
    await x.dokun(x.dugme("Add someone"));
    await x.bul("#ks-ad").fill("Sam");
    await x.dokun(x.s.getByRole("radio", { name: "Friend" }));
    await x.bul('input[type="date"]').fill("2030-01-01");
    kontrol("gelecek doğum tarihi reddedilir", (await k.isDisabled()) && (await x.say(".hata")) === 1);
    await x.bul('input[type="date"]').fill("1992-03-02");
    await x.bul('input[type="time"]').fill("21:10");
    await x.bul(".arama input").fill("New York");
    await x.dokun(x.bul(".sonuclar button"));
    await x.dokun(k, 500);
    kontrol("kişi kaydedildi, uyum açıldı", (await x.ekran()) === "uyum" && (await x.kayit()).kisiler[0].iliski === "friend" && /Sam/.test(await x.ic(".adlar")) && /Leo/.test(await x.ic(".adlar")) && /Pisces/.test(await x.ic(".adlar")), await x.ic(".adlar"));
    const boncuk = await x.say(".boncuk");
    kontrol("ipte 1-7 açı boncuğu", boncuk >= 1 && boncuk <= 7, String(boncuk));
    const ilkAci = await x.ic(".secilen h2");
    kontrol("açılışta ilk boncuk seçili, sözü kâğıtta", (await x.bul(".boncuk").first().getAttribute("aria-pressed")) === "true" && /^Your .* their /.test(ilkAci) && (await x.ic(".secilen .ust-yazi")).length > 3, await x.ic(".secilen"));
    await x.dokun(x.bul(".ton"));
    const genel = await x.ic(".secilen h2");
    kontrol("ipin ortasındaki tona dokununca genel söz gelir", genel === (await x.ic(".ton")) && genel !== ilkAci && (await x.say('.boncuk[aria-pressed="true"]')) === 0, genel);
    const son = x.bul(".boncuk").last();
    await x.dokun(son);
    const aci = await x.ic(".secilen h2");
    kontrol("boncuğa dokununca açı yazar", aci !== genel && aci === (await son.getAttribute("aria-label")), aci);
    await x.dokun(son);
    kontrol("yeniden dokununca genel söze döner", (await x.ic(".secilen h2")) === genel);

    const gunler = x.bul(".iki-takvim .cetvel button");
    const n = await gunler.count();
    const adlar = await gunler.evaluateAll((l) => l.map((e) => e.getAttribute("aria-label")));
    const uzak = adlar.map((a) => Math.round((Date.parse(`${a} ${/January/.test(a) ? 2027 : 2026} 00:00 UTC`) - Date.UTC(2026, 10, 12)) / GUN));
    kontrol("ikinizin takvimi: 1-5 gün, 30 gün içinde, en az dört gün arayla", n >= 1 && n <= 5 && uzak.every((u, i) => u >= 0 && u < 30 && (!i || u - uzak[i - 1] >= 4)), adlar.join());
    await x.dokun(gunler.last());
    kontrol("dokunulan gün seçilir, cümlesi yazar", (await x.ic(".iki-takvim .cumle")).startsWith(adlar.at(-1)) && /touches your .* and their /.test(await x.ic(".iki-takvim .cumle")), await x.ic(".iki-takvim .cumle"));
    await x.saat(Date.UTC(2026, 10, 12 + uzak[0] + 1, 9));
    const sonra = await gunler.evaluateAll((l) => l.map((e) => e.getAttribute("aria-label")));
    kontrol("geçen gün takvimden düşer", !sonra.includes(adlar[0]) && sonra.length >= 1, sonra.join());

    kontrol("abone değil: uzun yorum aboneliğe götürür", (await x.dugme("Your full compatibility reading").count()) === 1);
    x.d.ek = { plan: "plus", kalan_sn: 1200 };
    await x.s.evaluate(() => window.__mantia.durumYenile());
    await x.ctx.route("**/api/uyum", (r) => r.fulfill({ json: { ok: false, kod: "yogun", neden: "Too many readings right now." } }));
    await x.dokun(x.dugme("Write our compatibility reading"), 500);
    kontrol("abone: hata yazar, düğme kalır", /Too many readings/.test(await x.ic(".uzun")) && (await x.dugme("Write our compatibility reading").isEnabled()));
    await x.ctx.unroute("**/api/uyum");
    await x.ctx.route("**/api/uyum", async (r) => { const g = r.request().postDataJSON(); await r.fulfill({ json: { ok: true, baslik: "Two weathers", metin: `Reading for ${g.iliski}.` } }); });
    await x.dokun(x.dugme("Write our compatibility reading"), 500);
    kontrol("abone: yorum gelir, ilişki gönderilir", /Two weathers/.test(await x.ic(".uzun")) && /friend/.test(await x.ic(".uzun")));

    await x.dokun(x.dugme("Edit"));
    kontrol("düzenlemede bilgiler dolu", (await x.bul("#ks-ad").inputValue()) === "Sam" && (await x.bul('input[type="time"]').inputValue()) === "21:10");
    await x.bul("#ks-ad").fill("Samuel");
    await x.dokun(x.dugme("Save"), 400);
    kontrol("kaydedince aynı çifte dönülür", (await x.ekran()) === "uyum" && /Samuel/.test(await x.ic(".ekran")) && (await x.kayit()).kisiler.length === 1, await x.ekran());
    await x.geri();
    kontrol("geri tuşu: çiftten kişi listesine", (await x.ekran()) === "uyum" && (await x.say(".sofra .kisi")) === 1, await x.ekran());
    await x.yenile();
    await x.git("uyum");
    kontrol("kişi yeniden açınca duruyor", /Samuel/.test(await x.ic(".sofra")));
    await x.dokun(".sofra .kisi", 400);
    await x.dokun(x.dugme("Edit"));
    const sil = x.bul(".sil");
    await sil.dblclick();
    await bekle(150);
    kontrol("hızlı çift dokunuş silmez", (await x.kayit()).kisiler.length === 1);
    await bekle(600);
    await x.dokun(sil);
    kontrol("ikinci dokunuş siler, listeye döner", (await x.kayit()).kisiler.length === 0 && (await x.ekran()) === "uyum" && (await x.dugme("Add someone").count()) === 1);
    await x.kapat("Uyum");

    const cok = Array.from({ length: 30 }, (_, i) => ({ ...SAM, id: `k${i}`, ad: `Person ${i}` }));
    const w = await telefon({ kayit: { kisiler: cok } });
    await w.git("uyum");
    await w.dokun(w.dugme("Add someone"));
    await w.bul("#ks-ad").fill("Newest");
    await w.bul('input[type="date"]').fill("1990-01-01");
    await w.dokun(w.dugme("I don't know"));
    await w.bul(".arama input").fill("London");
    await w.dokun(w.bul(".sonuclar button"));
    await w.dokun(w.bul(".alt-alan .dugme"), 500);
    const l = (await w.kayit()).kisiler;
    kontrol("otuz birinci kişi eklenince kimse silinmez", l.length === 31 && l.some((p) => p.ad === "Person 29"), String(l.length));
    kontrol("saatsiz kişiyle uyum: yükselen notu", (await w.dugme("Where your charts meet").count()) === 1);
    await w.kapat("kalabalık liste");

    const z = await telefon({ kayit: { profil: undefined, dogumSonra: true, kisiler: [SAM] } });
    await z.git("uyum", { kisiId: "k1" });
    kontrol("doğum bilgisi yokken önce kendi haritası istenir", (await z.yazi("Start with your own chart").count()) === 1 && (await z.say(".iki-takvim")) === 0);
    await z.kapat("Uyum, doğum bilgisi yok");
  },

  // ---------- Defter ve kayıt ----------
  async defter() {
    const t = Date.now();
    const kayitlar = [
      TAROT(t - 3600e3, "t1"),
      nesne(t - 2 * GUN, { id: "n1", tur: "not", ozet: "Dreamt of İzmir again." }),
      nesne(t - 9 * GUN, { id: "h1", tur: "kahve", dk: 7, ozet: "A bird near the rim.", semboller: [{ ad: "Bird", anlam: "news" }, { ad: "Ring" }], geriBak: { t: t - 60e3, no: 7000 } }),
      ...Array.from({ length: 45 }, (_, i) => TAROT(t - (20 + i * 8) * GUN, `e${i}`, { niyet: `Old question ${i}`, kartlar: [{ kart: i % 2 ? "star" : "moon", ters: false }] })),
    ];
    const x = await telefon({ kayit: { defter: kayitlar } });
    await x.sekme("Journal");
    kontrol("üstteki sayı listedeki bütün kayıtlar", (await x.ic(".bas .ust-yazi")).toLowerCase() === "48 entries", await x.ic(".bas .ust-yazi"));
    kontrol("günü gelen okuma üstte", /A bird near the rim/.test(await x.ic(".bakma")));
    await x.dokun(x.dugme("Search your journal"));
    const ara = x.bul(".arama input");
    await ara.fill("IZMIR");
    kontrol("aksansız arama bulur", (await x.say(".kayit")) === 1);
    await ara.fill("three of cups job");
    kontrol("kart adı ve soruyla bulur", (await x.say(".kayit")) === 1);
    await ara.fill("zzz");
    kontrol("bulunamayınca söyler", (await x.yazi("Nothing found in your journal.").count()) === 1);
    await ara.fill("bird");
    await x.dokun(".kayit");
    kontrol("bulunan kayıt açılır", (await x.ekran()) === "kayit" && /Bird/.test(await x.ic(".ekran")));
    kontrol("kayıtta geri bakma sorusu ve bildirim", (await x.say(".geri-bakma")) === 1 && /Your guide is an AI/.test(await x.ic(".eglence-notu")));
    await x.bul("#ky-not").fill("The letter came.");
    await x.geri(); // Android geri tuşu: alandan çıkmadan
    let k = (await x.kayit()).defter.find((d) => d.id === "h1");
    kontrol("yazılan not geri tuşunda da kaydolur, hatırlatma kalkar", k.not === "The letter came." && !k.geriBak, JSON.stringify([k.not, k.geriBak]));
    kontrol("dönünce arama duruyor", (await ara.inputValue()) === "bird");
    await x.dokun(x.dugme("Clear search"));
    await x.dokun(x.s.getByRole("radio", { name: "Notes" }));
    kontrol("süzgeç: yalnız not", (await x.say(".kayit")) === 1);
    await x.dokun(x.bul(".oruntu .mini").first());
    const uyan = Number((await x.ic(".oruntu .mini.sec b")));
    kontrol("örüntüye dokununca yalnız onun kayıtları", uyan > 5 && (await x.ic('p.kucuk-not[role="status"]')) === `${uyan} entries`, `${uyan}`);
    await x.dokun(x.bul(".bas-dugmeler button").first());
    kontrol("araçlar kapanınca liste tam", (await x.say(".bas-kayit")) === 1);
    await x.s.evaluate(async () => { const e = document.querySelector(".ekran"); for (let i = 0; i < 12; i++) { e.scrollTop = e.scrollHeight; await new Promise((c) => setTimeout(c, 60)); } });
    kontrol("uzun liste kaydırdıkça tamamlanır", (await x.say(".kayit")) === 47, String(await x.say(".kayit")));

    await x.s.evaluate(() => { document.querySelector(".ekran").scrollTop = 0; });
    await x.dokun(x.dugme("Write a note"));
    kontrol("boş not kaydedilmez", await x.bul(".yazi-alt .dugme").isDisabled());
    await x.bul("#df-not").fill("A <i>quiet</i> day");
    await x.sekme("Read");
    await x.sekme("Journal");
    kontrol("yarım not sekme değişince durur", (await x.bul("#df-not").inputValue()) === "A <i>quiet</i> day");
    await x.bul(".yazi-alt .dugme").dblclick();
    await bekle(300);
    k = (await x.kayit()).defter;
    kontrol("not bir kez eklenir", k.length === 49 && k[0].ozet === "A <i>quiet</i> day", String(k.length));
    await x.dokun(x.dugme("Write a note"));
    await x.bul("#df-not").fill("vazgeç");
    await x.dokun(x.dugme("Cancel"));
    kontrol("vazgeçilen not eklenmez", (await x.kayit()).defter.length === 49);

    await x.git("kayit", { kayitId: "t1" });
    kontrol("tarot kaydı: soru, üç kart, ters kart", (await x.ic("h1")) === "Should I take the new job?" && (await x.say(".kartlar .kart")) === 3 && (await x.say(".kartlar .kart.ters")) === 1);
    kontrol("hatırlatma sorusunda zil simgesi yok", (await x.say(".geri-bak svg")) === 0);
    await x.dokun(x.dugme("In 1 month"), 400);
    const gb = (await x.kayit()).defter.find((d) => d.id === "t1").geriBak;
    const beklenen = new Date(); beklenen.setDate(1); beklenen.setMonth(beklenen.getMonth() + 1);
    kontrol("bir ay sonrası, 10.00-20.00 arasında", new Date(gb.t).getMonth() === beklenen.getMonth() && +new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hour12: false, timeZone: "Europe/London" }).format(gb.t) >= 10 && +new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hour12: false, timeZone: "Europe/London" }).format(gb.t) <= 20, new Date(gb.t).toISOString());
    await x.dokun(x.dugme("Remove reminder"));
    kontrol("hatırlatma kalkar", !(await x.kayit()).defter.find((d) => d.id === "t1").geriBak);
    await x.dokun(x.bul(".paylasim").locator(".acilir-dugme"), 600);
    const kart = await x.inen(x.bul(".paylasim").getByRole("button", { name: "More" }));
    kontrol("paylaşım kartı iner", /^mantia-tarot/.test(kart.ad), kart.ad);
    const sil = x.bul(".eylemler .sil");
    await sil.dblclick();
    await bekle(150);
    kontrol("hızlı çift dokunuş silmez", (await x.kayit()).defter.some((d) => d.id === "t1"));
    await bekle(600);
    await x.dokun(sil, 400);
    kontrol("ikinci dokunuş siler, deftere döner", !(await x.kayit()).defter.some((d) => d.id === "t1") && (await x.ekran()) === "defter");
    await x.git("kayit", { kayitId: "t1" });
    kontrol("silinmiş kayıt yazısı", (await x.yazi("This entry was deleted.").count()) === 1);
    await x.git("kayit", { kayitId: "e3" });
    await x.dokun(x.dugme("New reading"));
    kontrol("yeni okuma hazırlığı aynı türle", (await x.s.evaluate(() => window.__mantia.ui.tur.id)) === "tarot" && (await x.ekran()) === "hazirlik");
    await x.kapat("Defter");

    const y = await telefon();
    await y.sekme("Journal");
    kontrol("boş defter", (await y.yazi("Your journal is empty").count()) === 1);
    await y.dokun(y.dugme("Start a reading"));
    kontrol("boş defterden kahve hazırlığı", (await y.s.evaluate(() => window.__mantia.ui.tur.id)) === "kahve");
    await y.kapat("boş defter");
  },

  // ---------- defter yedeği ----------
  async yedek() {
    const t = Date.now();
    const x = await telefon({ kayit: { kisiler: [SAM], defter: [TAROT(t - 3600e3, "t1", { iz: ["gizli iz"], not: "my note" }), nesne(t - GUN, { id: "n1", tur: "not", ozet: "A note" })] } });
    await x.sekme("Journal");
    await x.dokun(x.dugme("Journal backup"), 500);
    const dosya = await x.inen(x.dugme("Back up"));
    const y = JSON.parse(dosya.metin());
    kontrol("yedek dosyası: iki kayıt, bir kişi", dosya.ad === "mantia-journal.json" && y.defter.length === 2 && y.kisiler[0].ad === "Sam", dosya.ad);
    kontrol("yedekte cihaz, konuşma izi ve kendi doğum bilgisi yok", !dosya.metin().includes(x.cihaz) && !/gizli iz/.test(dosya.metin()) && !/1994-08-21/.test(dosya.metin()));
    const ver = async (ad, icerik) => { await x.bul('.yedek input[type="file"]').setInputFiles({ name: ad, mimeType: "application/json", buffer: Buffer.from(icerik) }); await bekle(400); return x.ic(".yedek .ileti"); };
    kontrol("aynı yedek ikinci kez eklenmez", /already here/.test(await ver("a.json", dosya.metin())) && (await x.kayit()).defter.length === 2);
    for (const [ad, ic] of [["boş dosya", ""], ["bozuk", dosya.metin().slice(0, 80)], ["başka json", "{\"a\":1}"], ["dizi", "[]"]])
      kontrol(`${ad} reddedilir, hiçbir şey değişmez`, /isn't a Mantia backup/.test(await ver("b.json", ic)) && (await x.kayit()).defter.length === 2);
    kontrol("çok büyük dosya reddedilir", /too large/.test(await ver("c.json", "x".repeat(4_000_001))));
    await x.sekme("You");
    const sil = x.bul(".sil .bag");
    await sil.dblclick();
    await bekle(150);
    kontrol("verileri sil: hızlı çift dokunuş silmez", (await x.kayit()).defter.length === 2);
    await bekle(600);
    await x.dokun(sil, 1200);
    let k = await x.kayit();
    kontrol("verileri sil: her şey gitti, cihaz kimliği kaldı", !k.profil && !k.defter && !k.kisiler && !k.onay && k.cihaz === x.cihaz, Object.keys(k).join());
    await x.s.evaluate((t) => { const m = window.__mantia; m.kayit.onay = { t, surum: 1 }; m.kayit.dogumSonra = true; m.git("defter"); }, t);
    await bekle(300);
    await x.dokun(x.dugme("Journal backup"), 500);
    kontrol("boş defterde yedekleme düğmesi kapalı", await x.dugme("Back up").isDisabled());
    kontrol("geri yükleme sayıları", /New entries: 2. New people: 1/.test(await ver("mantia-journal.json", dosya.metin())));
    await x.yenile();
    k = await x.kayit();
    kontrol("geri yüklenen kayıtlar yeniden açınca duruyor", k.defter.length === 2 && k.defter[0].not === "my note" && k.defter[0].kartlar.length === 3 && k.kisiler[0].dogum.yer.tz === "America/New_York");
    await x.sekme("Journal");
    await x.dokun(".bas-kayit");
    kontrol("geri yüklenen okuma açılır", (await x.ic("h1")) === "Should I take the new job?");
    await x.kapat("yedek");

    const z = await telefon({ kayit: { defter: [nesne(t, { id: "n9", tur: "not", ozet: "x" })] } });
    await z.sekme("Journal");
    await z.dokun(z.dugme("Write a note"));
    await z.bul("#df-not").fill("Unsaved private draft");
    // Doğum bilgisi eklemeye giderken saklanan soru.
    await z.s.evaluate(() => { const m = window.__mantia; window.__profil = m.kayit.profil; m.kayit.profil = undefined; m.hazirlikAc("sayi"); });
    await bekle(300);
    await z.bul("#hz-niyet").fill("Private question");
    await z.dokun(".alt-alan .dugme", 400);
    await z.git("oku");
    await z.sekme("You");
    await z.dokun(".sil .bag", 750);
    await z.dokun(".sil .bag", 1200);
    await z.s.evaluate((t) => { const m = window.__mantia; m.kayit.onay = { t, surum: 1 }; m.kayit.dogumSonra = true; m.git("defter"); }, t);
    await bekle(300);
    kontrol("verileri sil yarım kalan notu da siler", (await z.say("#df-not")) === 0);
    await z.s.evaluate(() => window.__mantia.hazirlikAc("sayi"));
    await bekle(300);
    kontrol("verileri sil saklanan soruyu da siler", (await z.bul("#hz-niyet").inputValue()) === "");
    await z.kapat("verileri sil");
  },

  // ---------- Sen: ayarlar, bildirimler ----------
  async sen() {
    const x = await telefon({ an: "2026-11-12T09:00:00Z", kabuk: BILDIRIM });
    await x.sekme("You");
    await x.dokun(x.dugme("Settings"), 500);
    await x.dokun(x.s.getByRole("radio", { name: "Night" }));
    kontrol("görünüm: gece", (await x.s.evaluate(() => document.documentElement.dataset.gorunum)) === "koyu");
    for (const [ad, alan, deger] of [["Guide remembers your readings", "hafiza", false], ["I use headphones", "kulaklik", true]]) {
      await x.dokun(x.s.getByRole("switch", { name: ad }));
      kontrol(`${ad}: anahtar kaydedilir`, (await x.kayit()).ayar[alan] === deger);
    }
    const sabah = x.s.getByRole("switch", { name: "Morning reading reminder" });
    await x.dokun(sabah, 600);
    let b = await kurulu(x, 6100, 6200);
    kontrol("sabah hatırlatması: izin istenir, yedi gün 08.00", (await x.s.evaluate(() => window.__bildirim.soruldu)) === 1 && b.length === 7 && new Date(b[0].at).toISOString() === "2026-11-13T08:00:00.000Z" || (b.length === 6 && new Date(b[0].at).toISOString() === "2026-11-13T08:00:00.000Z"), `${b.length} ${b[0] && new Date(b[0].at).toISOString()}`);
    await x.bul("input.saat").fill("21:30");
    await x.bul("input.saat").dispatchEvent("change");
    await bekle(600);
    b = await kurulu(x, 6100, 6200);
    kontrol("saat değişince bugünden başlar", b.length === 7 && new Date(b[0].at).toISOString() === "2026-11-12T21:30:00.000Z", b[0] && new Date(b[0].at).toISOString());
    const gok = x.s.getByRole("switch", { name: "Sky alerts" });
    await x.dokun(gok, 900);
    b = await kurulu(x, 6200, 6300);
    const gunler = b.map((n) => `${new Date(n.at).toISOString().slice(0, 16)} ${n.title}`);
    kontrol("gök bildirimleri: on iki gün, ilki 24 Kasım dolunayı, sabah hatırlatmasının saatinde", b.length === 12 && /^2026-11-24T21:30 Full Moon/.test(gunler[0]) && /^2026-12-09T21:30 New Moon/.test(gunler[1]) && /^2026-12-24T21:30 Full Moon/.test(gunler[2]), gunler.slice(0, 3).join(" | "));
    await x.dokun(sabah, 600);
    kontrol("sabah hatırlatması kapanınca yalnız onunkiler silinir", (await kurulu(x, 6100, 6200)).length === 0 && (await kurulu(x, 6200, 6300)).length === 12);
    await x.yenile();
    await bekle(700);
    kontrol("yeniden açınca gök bildirimleri kurulu", (await kurulu(x, 6200, 6300)).length === 12);
    await x.s.evaluate(() => window.__bildirim.dinle?.({ notification: { extra: { ekran: "bugun" } } }));
    await bekle(300);
    kontrol("bildirime dokununca Bugün", (await x.ekran()) === "bugun");
    await x.sekme("You");
    await x.dokun(x.dugme("Settings"), 500);
    await x.dokun(gok, 600);
    kontrol("kapatınca hepsi iptal", (await kurulu(x, 6200, 6300)).length === 0 && !(await x.kayit()).gokBildirimi);
    await gok.dblclick();
    await bekle(900);
    kontrol("hızlı iki dokunuşta anahtar ile kurulanlar uyuşur", ((await gok.getAttribute("aria-checked")) === "true") === ((await kurulu(x, 6200, 6300)).length > 0), await gok.getAttribute("aria-checked"));
    await x.dokun(x.dugme("Chart settings"), 500);
    await x.dokun(x.s.getByRole("radio", { name: "Whole sign" }));
    await x.dokun(x.s.getByRole("switch", { name: "BaZi: true solar time" }));
    await x.yenile();
    const a = (await x.kayit()).ayar;
    kontrol("ayarlar yeniden açınca duruyor", a.gorunum === "koyu" && a.evSistemi === "whole" && a.gunesSaati === false && a.hafiza === false && a.kulaklik === true, JSON.stringify(a));
    await x.sekme("You");
    await x.dokun(x.dugme("Help and legal"), 500);
    await x.dokun(x.dugme("Report a problem"), 400);
    const p = x.s.getByRole("dialog");
    kontrol("bildir: neden seçilmeden gönderilmez", await p.getByRole("button", { name: "Send report" }).isDisabled());
    await x.dokun(p.getByRole("radio", { name: "Technical problem" }));
    await x.dokun(p.getByRole("button", { name: "Send report" }), 1200);
    kontrol("bildir: sunucuya ulaşır", /Your report reached us/.test(await x.bildirim()), await x.bildirim());
    await x.dokun(x.dugme("Review access"), 400);
    await x.bul("dialog input").fill("wrong-code");
    await x.dokun(x.dugme("Unlock"), 1000);
    kontrol("inceleme: yanlış kod açmaz", (await x.say("dialog .hata")) === 1);
    await x.geri();
    kontrol("geri tuşu paneli kapatır", (await x.say("dialog")) === 0 && (await x.ekran()) === "sen");
    await x.kapat("Sen");

    const y = await telefon({ an: "2026-11-12T09:00:00Z", kabuk: BILDIRIM });
    await y.s.evaluate(() => { window.__bildirim.verilecek = "denied"; });
    await y.sekme("You");
    await y.dokun(y.dugme("Settings"), 500);
    await y.dokun(y.s.getByRole("switch", { name: "Sky alerts" }), 600);
    kontrol("izin verilmezse anahtar kapalı kalır, nedeni yazar", (await y.s.getByRole("switch", { name: "Sky alerts" }).getAttribute("aria-checked")) === "false" && /Notifications are off/.test(await y.bildirim()));
    await y.sekme("Today");
    kontrol("Bugün'de sabah daveti", (await y.yazi("Morning reading reminder").count()) === 1);
    await y.dokun(y.dugme("Dismiss"));
    await y.yenile();
    await y.sekme("Today");
    kontrol("kapatılan davet geri gelmez", (await y.yazi("Morning reading reminder").count()) === 0);
    await y.kapat("bildirim izni yok");

    const z = await telefon({ durum: { plan: "pro", inceleme: true, kalan_sn: 1500 } });
    await z.sekme("You");
    kontrol("inceleme erişimi: kalan dakika yazar, satın alma ve yönetim yok", /Review access · 25 min left today/.test(await z.ic(".bilet")) && (await z.say(".bilet button")) === 0, await z.ic(".bilet"));
    await z.dokun(z.dugme("Help and legal"), 500);
    kontrol("inceleme erişimi açıkken girişi yok", (await z.dugme("Review access").count()) === 0);
    await z.kapat("inceleme erişimi");
  },

  // ---------- gök takvimi ve .ics ----------
  async takvim() {
    const x = await telefon({ an: "2026-11-12T09:00:00Z" });
    await x.sekme("You");
    await x.bul(".yaprak:not(.bos)").first().waitFor({ timeout: 8000 });
    const adlar = await x.bul(".yaprak").evaluateAll((l) => l.map((e) => e.getAttribute("aria-label")));
    kontrol("on iki ayın günleri, ilki 24 Kasım dolunayı", adlar.length >= 25 && adlar.length <= 27 && /^November 24: Full Moon/.test(adlar[0]) && /^December 9: New Moon/.test(adlar[1]), `${adlar.length} ${adlar.slice(0, 2).join(" | ")}`);
    kontrol("21 Ağustos'ta Güneş dönüşü", adlar.some((a) => /^August 21: Happy solar return/.test(a)), adlar.filter((a) => /August/.test(a)).join());
    kontrol("2 Ağustos 2027 tam Güneş tutulması", adlar.some((a) => /^August 2: Total solar eclipse/.test(a)), adlar.filter((a) => /eclipse/.test(a)).join());
    await x.dokun(x.bul(".yaprak").nth(1));
    const tek = await x.inen(x.dugme("Add to calendar"));
    const m = tek.metin();
    kontrol("tek gün: 9 Aralık 00.51-00.53 UTC, bir olay", tek.ad === "mantia-2026-12-09.ics" && /DTSTART:20261209T005[123]\d\dZ/.test(m) && m.split("BEGIN:VEVENT").length === 2 && /SUMMARY:New Moon · Sagittarius/.test(m), tek.ad + m.slice(0, 300));
    await bekle(300);
    const hep = await x.inen(x.dugme("Add all 12 months"));
    const h = hep.metin();
    const kimlik = [...h.matchAll(/UID:(.*)/g)].map((a) => a[1]);
    kontrol("hepsi: bütün günler, kimlikler ayrı", kimlik.length === adlar.length && new Set(kimlik).size === kimlik.length, `${kimlik.length}`);
    kontrol("dosya kurallı: CRLF, 75 sekizli, eğlence notu", h.split("\r\n").every((s) => Buffer.byteLength(s) <= 75) && !/[^\r]\n/.test(h) && /entertainment/.test(h.replace(/\r\n /g, "")) && h.startsWith("BEGIN:VCALENDAR\r\n") && h.endsWith("END:VCALENDAR\r\n"));
    await x.saat("2026-11-25T09:00:00Z");
    kontrol("gün geçince takvimin başı ilerler", /^December 9/.test(await x.bul(".yaprak").first().getAttribute("aria-label")), await x.bul(".yaprak").first().getAttribute("aria-label"));
    await x.kapat("gök takvimi");
    const y = await telefon({ an: "2026-11-12T09:00:00Z", kayit: { profil: undefined, dogumSonra: true }, dilim: "Pacific/Auckland" });
    await y.sekme("You");
    await y.bul(".yaprak:not(.bos)").first().waitFor({ timeout: 8000 });
    const l = await y.bul(".yaprak").evaluateAll((l) => l.map((e) => e.getAttribute("aria-label")));
    kontrol("doğum bilgisi yok: Güneş dönüşü yok; Auckland'da dolunay 25 Kasım", !l.some((a) => /solar return/.test(a)) && /^November 25/.test(l[0]), l[0]);
    await y.kapat("gök takvimi, doğum bilgisi yok");
  },

  // ---------- abonelik ----------
  async abonelik() {
    const x = await telefon();
    await x.dokun("button.dakika");
    kontrol("tarayıcıda satış açılamaz, karşılaştırma tablosu var", (await x.yazi("Plans can't be opened on this device").count()) === 1 && (await x.say(".karsilastir tbody")) === 6);
    await x.dokun(x.bul(".karsilastir .ipuclu").first());
    kontrol("tabloda satırın açıklaması açılır", (await x.say(".karsilastir small")) === 1);
    await x.geri();
    kontrol("geldiği ekrana döner", (await x.ekran()) === "oku");
    const yarin = Date.UTC(2027, 0, 20, 12);
    x.d.ek = { plan: "plus", kalan_sn: 754, yenilenme: yarin };
    await x.s.evaluate(() => window.__mantia.durumYenile());
    await bekle(500);
    kontrol("abone: Oku'da plan ve 12 dk", (await x.ic("button.dakika")) === "Mantia Plus · 12 min", await x.ic("button.dakika"));
    await x.sekme("You");
    kontrol("abone: bilet, yenilenme günü ve yönetim", /12 min Mantia Plus renews January 20/.test(await x.ic(".bilet")) && (await x.dugme("Manage or cancel subscription").count()) === 1, await x.ic(".bilet"));
    await x.kapat("abonelik");

    // Mağaza taklidi: ilk alım vazgeçilir, ikincisi hata, üçüncüsü geçer ve sunucu planı görür.
    const y = await telefon({
      durum: { satis: true, rc: { ios: "appl_yerel_sahte" }, kalan_sn: 0 },
      kabuk: () => {
        const paket = (id, tur, fiyat, ay) => ({ identifier: id, packageType: tur, product: { identifier: id, priceString: fiyat, pricePerMonthString: ay } });
        const liste = [paket("mantia_pro_yillik", "ANNUAL", "$89.99", "$7.50"), paket("mantia_plus_aylik", "MONTHLY", "$6.99"), paket("mantia_plus_yillik", "ANNUAL", "$44.99", "$3.75"), paket("mantia_pro_aylik", "MONTHLY", "$14.99")];
        window.__alim = [];
        window.__sonuc = [{ userCancelled: true }, { code: "2" }, { code: "20" }];
        window.Capacitor = { getPlatform: () => "ios", Plugins: { Purchases: {
          configure: async () => {},
          getOfferings: async () => ({ current: { availablePackages: liste }, all: { dakika: { availablePackages: [paket("mantia_dk_15", "CUSTOM", "$3.99"), paket("mantia_dk_45", "CUSTOM", "$9.99")] } } }),
          purchasePackage: async (o) => { window.__alim.push(o.aPackage.identifier); const h = window.__sonuc.shift(); if (h) throw h; },
          restorePurchases: async () => ({}), getCustomerInfo: async () => ({}),
        } } };
      },
    });
    kontrol("dakikası bitmiş: Get minutes", (await y.ic("button.dakika")) === "Get minutes");
    await y.s.evaluate(() => window.__mantia.hazirlikAc("tarot"));
    await bekle(300);
    await y.bul("#hz-niyet").fill("Keep this question");
    await y.dokun(y.bul(".alt-alan").getByRole("button", { name: "Get minutes" }));
    const al = y.bul(".satin-al");
    await al.waitFor({ timeout: 8000 });
    kontrol("aylık Plus seçili, düğmede fiyat ve dönem", /\$6\.99\/month/.test(await al.innerText()) && (await y.say(".plan")) === 2);
    await y.dokun(y.bul(".donem label", { hasText: "Yearly" }));
    kontrol("yıllıkta Plus seçili kalır, aylık karşılığı yazar", /\$44\.99\/year/.test(await al.innerText()) && /\$3\.75 a month/.test(await y.ic(".planlar")));
    await y.dokun(al, 500);
    kontrol("vazgeçince ileti yok, düğme açık", (await al.isEnabled()) && !/didn't go through/.test(await y.ic(".teklif")));
    await y.dokun(al, 500);
    kontrol("mağaza hatası yazar", /didn't go through/.test(await y.ic(".teklif")));
    await y.dokun(al, 500);
    kontrol("onay bekleyen ödeme yazar", /waiting for approval/.test(await y.ic(".teklif")));
    await y.dokun(y.dugme("Restore purchases"), 500);
    kontrol("geri yükleme: abonelik yoksa söyler", /No active Mantia subscription/.test(await y.ic(".teklif")));
    y.d.ek = { ...y.d.ek, plan: "plus", kalan_sn: 1200 };
    await al.dblclick();
    await y.s.waitForFunction(() => window.__mantia.ui.ekran === "hazirlik", null, { timeout: 8000 });
    kontrol("alım geçince plan açılır, sorusuyla hazırlığa dönülür, çift dokunuş tek alımdır", (await y.bul("#hz-niyet").inputValue()) === "Keep this question" && (await y.s.evaluate(() => window.__alim.join())) === Array(4).fill("mantia_plus_yillik").join(), await y.s.evaluate(() => window.__alim.join()));
    await y.sekme("You").catch(async () => { await y.git("sen"); });
    await y.dokun(y.dugme("Add minutes"), 800);
    await y.dokun(y.bul("dialog .plan", { hasText: "45" }));
    kontrol("dakika paketi seçilir", /\$9\.99/.test(await y.bul("dialog .satin-al").innerText()));
    await y.kapat("satın alma");
  },

  // ---------- çevrimdışı ----------
  async cevrimdisi() {
    const x = await telefon({ yorum: true, kayit: { kisiler: [SAM], defter: [TAROT(Date.now() - GUN)] } });
    x.d.kapali = true;
    await x.ctx.setOffline(true);
    await bekle(1200);
    kontrol("Oku'da bağlantı iletisi", /Check your internet/.test(await x.ic(".servis")));
    await x.dokun(x.bul(".masa li button", { hasText: "Coffee cup" }));
    kontrol("okuma başlamaz, yeniden dene var", (await x.dugme("Start live reading").count()) === 0 && (await x.dugme("Try again").isVisible()));
    await x.geri();
    await x.sekme("Today");
    await x.dugme("Try again").waitFor({ timeout: 8000 });
    await x.dokun(x.bul(".ayrintilar > .acilir > button", { hasText: "Your numbers today" }), 400);
    kontrol("Bugün: Ay, kart ve sayılar çevrimdışı çalışır, yorum hatası yazar", (await x.say(".gunun-karti")) === 1 && (await x.say(".taslar dd")) === 3 && /Couldn't connect/.test(await x.ic(".yorum")));
    await x.dokun(".gunun-karti .kart-yeri");
    kontrol("günün kartı çevrimdışı açılır", (await x.say(".gunun-karti .soz")) === 1);
    await x.sekme("Chart");
    kontrol("harita çevrimdışı açılır", /Leo/.test(await x.ic(".uc-ad")));
    await x.git("uyum", { kisiId: "k1" });
    kontrol("uyum ve takvimi çevrimdışı açılır", (await x.say(".iki-takvim .cetvel button")) >= 1);
    await x.sekme("Journal").catch(async () => x.git("defter"));
    kontrol("defter çevrimdışı açılır", (await x.say(".bas-kayit")) === 1);
    x.d.kapali = false;
    await x.ctx.setOffline(false);
    await x.git("bugun");
    await x.s.waitForFunction(() => !window.__mantia.ui.cevrimdisi, null, { timeout: 8000 });
    await x.bul(".yorum p").first().waitFor({ timeout: 8000 });
    await x.s.waitForFunction(() => /Reading for leo/.test(document.querySelector(".yorum")?.innerText ?? ""), null, { timeout: 8000 });
    kontrol("bağlantı gelince yorum ve servis kendiliğinden döner", true);
    await x.kapat("çevrimdışı");
  },

  // ---------- sağdan sola ve dar ekran ----------
  async rtl() {
    for (const [dil, en] of [["he", 390], ["de", 320]]) {
      const x = await telefon({ dil, en, an: "2026-12-09T09:00:00Z", kayit: { kisiler: [SAM], defter: [TAROT(Date.parse("2026-12-08T09:00:00Z"))] } });
      kontrol(`${dil}: yön`, (await x.s.evaluate(() => document.documentElement.dir)) === (dil === "he" ? "rtl" : "ltr"));
      const tasan = [];
      for (const [e, ek] of [["oku", {}], ["bugun", {}], ["harita", {}], ["yil", {}], ["gokyuzu", {}], ["uyum", { kisiId: null }], ["uyum", { kisiId: "k1" }], ["kisi", { kisiId: "k1" }], ["defter", {}], ["kayit", { kayitId: "t1" }], ["sen", {}], ["abonelik", {}], ["kurulum", {}]]) {
        await x.git(e, ek);
        await bekle(500);
        const f = await x.s.evaluate(() => { const k = document.querySelector(".ekran"); return Math.max(k.scrollWidth - k.clientWidth, document.documentElement.scrollWidth - innerWidth); });
        if (f > 1) tasan.push(`${e} ${f}`);
      }
      kontrol(`${dil} ${en}: 13 ekran yana taşmaz`, !tasan.length, tasan.join());
      await x.git("bugun");
      await x.dokun(".gunun-karti .kart-yeri", 400);
      await x.bul("#ya-niyet").fill(dil === "he" ? "ללכת כל בוקר" : "Jeden Morgen gehen");
      await x.dokun(".niyet button");
      const k = await x.kayit();
      kontrol(`${dil}: kart açılır, niyet kaydedilir`, k.gununKarti?.tarih === "2026-12-09" && !!k.niyet?.metin && (await x.say(".satir-niyet")) === 1);
      // Cetvelde bugün baştadır: İbranicede sağda.
      await x.git("uyum", { kisiId: "k1" });
      const c = await x.s.evaluate(() => { const k = document.querySelector(".cetvel").getBoundingClientRect(), b = document.querySelector(".cetvel i.bugun").getBoundingClientRect(); return (b.x + b.width / 2 - k.x) / k.width; });
      kontrol(`${dil}: ikinizin takvimi doğru yönde`, dil === "he" ? c > 0.9 : c < 0.1, c.toFixed(2));
      await x.git("harita");
      const sekmeler = x.bul('[role="tab"]');
      await sekmeler.first().focus();
      await x.s.keyboard.press(dil === "he" ? "ArrowLeft" : "ArrowRight");
      await bekle(300);
      kontrol(`${dil}: ileri oku ikinci sekmeye geçer`, (await sekmeler.nth(1).getAttribute("aria-selected")) === "true", (await sekmeler.evaluateAll((l) => l.map((e) => e.getAttribute("aria-selected")))).join());
      await x.kapat(`${dil} ${en}`);
    }
    const y = await telefon();
    await y.sekme("You");
    await y.dokun(y.dugme("Settings"), 500);
    await y.dokun(y.dugme(/^Language/, false), 400);
    await y.dokun(y.s.getByRole("radio", { name: "Türkçe" }), 2500);
    kontrol("dil değişince uygulama o dilde açılır, kayıt durur", (await y.s.evaluate(() => document.documentElement.lang)) === "tr" && (await y.kayit()).ayar.dil === "tr" && (await y.kayit()).profil.ad === "Ava");
    await y.kapat("dil");
  },
};

const secilen = process.argv[2] ? process.argv[2].split(",") : Object.keys(BOLUM);
for (const ad of secilen) if (!BOLUM[ad]) { console.error(`bölüm yok: ${ad} (${Object.keys(BOLUM).join(", ")})`); process.exit(2); }
tarayici = await chromium.launch({ args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-video-capture=${D}/kamera.y4m`, "--autoplay-policy=no-user-gesture-required"] });
for (const ad of secilen) {
  console.log(`\n== ${ad}`);
  const t = Date.now();
  try {
    await BOLUM[ad]();
  } catch (e) {
    kontrol(`${ad}: akış tamamlanır`, false, e.message.split("\n").slice(0, 3).join(" "));
    await acik?.s.screenshot({ path: `${CIKTI}/${ad}.png` }).catch(() => {});
    if (acik?.hatalar.length) console.log("  sayfa hatası:", acik.hatalar.slice(0, 3).join(" | "));
    await acik?.ctx.close().catch(() => {});
  }
  console.log(`  ${Math.round((Date.now() - t) / 1000)} sn`);
}
await tarayici.close();
ozet();
