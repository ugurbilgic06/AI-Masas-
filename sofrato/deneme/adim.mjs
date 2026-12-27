// Kimliksiz adım sayacı (yerel düzen): kapalıyken hiçbir adım gönderilmez ve yazılmaz; açıkken her adım kurulum başına bir kez,
// yalnız platform ve adım adıyla gider, dis/biz/robot ayrımı doğrudur; tablolar yokken uygulama ve sunucu aynı çalışır.
// Önce: sofrato/deneme/baslat.sh. Çalıştırma: NODE_PATH=$(npm root -g) node sofrato/deneme/adim.mjs
// Değiştirdiği ayarları, sahte ekip ağını ve tabloları sonda eski hâline döndürür.
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const D = process.env.SOFRATO_DENEME || "/tmp/sofrato-deneme";
const S = "http://127.0.0.1:8787";
const ADRES = "http://127.0.0.1:5173/";
const KOD = "yerel-test-kodu-1234";
const EKIP = "203.0.113.0/24"; // belgeleme adresleri: gerçek bir ağ değil
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const sonuc = [];
const not = (ad, ok, ek = "") => {
  sonuc.push(ok);
  console.log(ok ? "GEÇTİ" : "KALDI", "·", ad, ek ? `· ${ek}` : "");
};
const ayar = async (alanlar) => {
  const r = await fetch(`${S}/yonetim/ayar?kod=${KOD}`, { method: "POST", body: new URLSearchParams(alanlar), redirect: "manual" });
  if (r.status !== 303) throw new Error("ayar kaydedilemedi: " + r.status);
};
const sql = (komut) => execFileSync("npx", ["wrangler", "d1", "execute", "sofrato-db", "--local", "--command", komut], { cwd: `${D}/sunucu`, stdio: "ignore" });
/** Sınıfsız günlük toplamların toplamı (panel_adim). */
const toplam = () => {
  const c = execFileSync("npx", ["wrangler", "d1", "execute", "sofrato-db", "--local", "--json", "--command", "SELECT COALESCE(SUM(sayi), 0) AS n FROM panel_adim"], { cwd: `${D}/sunucu`, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  return JSON.parse(c.slice(c.indexOf("[")))[0].results[0].n;
};
const durum = async () => (await fetch(`${S}/api/durum?cihaz=adim-${randomUUID()}`)).json();
const gonder = async (govde, basliklar = {}) => (await fetch(`${S}/api/acilis`, { method: "POST", headers: { "Content-Type": "application/json", ...basliklar }, body: JSON.stringify(govde) })).status;
const bugun = async () => (await (await fetch(`${S}/api/panel-ozet`)).json()).gunler.at(-1);
const monitor = async () => (await (await fetch(`${S}/yonetim/monitor.json?kod=${KOD}`)).json()).adimlar;
const sayi = (g, adim, sinif, p) => g.adimlar?.[adim]?.[sinif]?.[p] ?? 0;
/** Canlı bağlantı açar, ret kodunu ya da "hazir" döndürür. */
const gir = (basliklar, cihaz = `adim-${randomUUID()}`) =>
  new Promise((coz) => {
    const ws = new WebSocket(`ws://127.0.0.1:8787/api/canli?cihaz=${cihaz}&tarif=serbest&adim=0&platform=android`, { headers: basliklar });
    let cevap = "yanıt yok";
    ws.onmessage = (m) => {
      const x = JSON.parse(m.data);
      if (x.type === "sofrato.hazir") cevap = "hazir";
      else if (x.type === "sofrato.durdu") cevap = x.kod;
      else return;
      ws.close(1000);
    };
    ws.onclose = () => setTimeout(() => coz(cevap), 800);
  });

const tarayici = await chromium.launch({ args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required"] });
/** Yeni kurulum: ilk ekrandan satın almaya bütün adımlar. */
async function yuru(page) {
  await page.goto(ADRES);
  await page.getByRole("button", { name: /Başlayalım/ }).click();
  await page.locator("label.kutu").nth(0).click({ position: { x: 12, y: 18 } });
  await page.locator("label.kutu").nth(1).click({ position: { x: 12, y: 18 } });
  await page.getByRole("button", { name: "Kabul ediyorum" }).click();
  await page.getByRole("button", { name: /^Devam et$/ }).click();
  await page.getByRole("button", { name: /^Şimdilik atla$/ }).click();
  await page.waitForFunction(() => window.__sofrato.ui.yuklendi);
  await dolas(page);
}
/** İlk açılıştan sonraki adımlar: tarif, Şefe sor, planlar, satın alma, ürün gelmemesi, bağlantı, izin ve süre. */
async function dolas(page) {
  const sor = async (kosul) => {
    await page.evaluate(() => window.__sofrato.sorBaslat());
    if (await page.evaluate(() => window.__sofrato.ui.panel === "aktarim")) {
      await page.getByRole("button", { name: "Kabul ediyorum" }).click();
    }
    await page.waitForFunction(kosul, null, { timeout: 20000 });
  };
  await page.evaluate(() => { const s = window.__sofrato; s.git("tarif", s.tarifBul("menemen")); });
  await sor(() => window.__sofrato.sohbet.etkin?.hal === "canli");
  await page.evaluate(() => window.__sofrato.sohbet.etkin.bitir());
  await page.evaluate(() => window.__sofrato.git("abonelik", null));
  await page.locator(".satin-al").first().waitFor();
  const oncekiIz = await page.evaluate(() => localStorage.getItem("sofrato-adim"));
  for (const yanit of ["bekliyor", "vazgec", "hata"]) {
    await page.evaluate((y) => (window.__magaza.yanit = y), yanit);
    await page.locator(".satin-al").first().click();
    await page.waitForFunction(() => !document.querySelector(".satin-al")?.disabled);
    if (yanit === "bekliyor") {
      const iz = await page.evaluate(() => JSON.parse(localStorage.getItem("sofrato-adim") || "{}"));
      const once = JSON.parse(oncekiIz || "{}");
      not("bekleyen ödeme hata ya da vazgeçme sayılmaz", ["vazgec", "alim_hata"].every((k) => (k in iz) === (k in once)));
    }
  }
  await page.evaluate(() => { window.__magaza.teklifYok = true; window.__sofrato.git("mutfak", null); });
  await page.evaluate(() => window.__sofrato.git("abonelik", null));
  await page.locator("section.teklif .tekrar").first().waitFor();
  await page.evaluate(() => { const A = window.WebSocket; window.__ws = A; window.WebSocket = class extends A { constructor() { super("ws://127.0.0.1:59999/"); } }; });
  await sor(() => window.__sofrato.sohbet.son?.kod === "baglanti");
  await page.evaluate(() => { window.WebSocket = window.__ws; navigator.mediaDevices.getUserMedia = async () => { throw new Error("izin yok"); }; });
  await sor(() => window.__sofrato.sohbet.son?.kod === "izin");
  await page.evaluate(() => (window.__sofrato.durum.kalan_sn = 0));
  await sor(() => window.__sofrato.sohbet.son?.kod === "kota");
  await bekle(500);
}
async function telefon() {
  const ctx = await tarayici.newContext({ viewport: { width: 390, height: 844 }, locale: "tr-TR", timezoneId: "Europe/Istanbul", permissions: ["camera", "microphone"] });
  await ctx.addInitScript(() => {
    const paket = (identifier, packageType, id, subscriptionPeriod) => ({ identifier, packageType, product: { identifier: id, price: 1, currencyCode: "TRY", priceString: "₺1", pricePerMonthString: "₺1", subscriptionPeriod } });
    const planlar = { availablePackages: [paket("$rc_monthly", "MONTHLY", "sofrato_sef_aylik", "P1M")] };
    const ek = { availablePackages: [paket("$rc_custom_ek_10", "CUSTOM", "sofrato_ek_10", null)] };
    window.__magaza = { yanit: "vazgec", teklifYok: false };
    // Dış ağı kapalı makinede tarayıcı kendini çevrimdışı sanar: denemede hangisi olduğu buradan söylenir.
    window.__cevrimici = true;
    Object.defineProperty(navigator, "onLine", { get: () => window.__cevrimici });
    window.Capacitor = {
      getPlatform: () => "ios",
      Plugins: {
        Purchases: {
          configure: async () => {},
          getOfferings: async () => {
            if (window.__magaza.teklifYok) throw new Error("ağ yok");
            return { current: planlar, all: { default: planlar, ek_dakika: ek } };
          },
          purchasePackage: async () => { throw window.__magaza.yanit === "vazgec" ? { code: "1", userCancelled: true } : { code: window.__magaza.yanit === "bekliyor" ? "20" : "3" }; },
          restorePurchases: async () => ({ customerInfo: { entitlements: { active: {} } } }),
          getCustomerInfo: async () => ({ customerInfo: { entitlements: { active: {} } } }),
        },
      },
    };
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(15_000);
  page.on("pageerror", (e) => not("sayfa hatasız", false, e.message));
  // Bu iki adımın yalnız istemcisi burada sınanır. Yerel sunucu henüz tanımıyor.
  await page.route("**/api/acilis", (r) => r.request().method() === "POST" && YENI.includes(r.request().postDataJSON().a)
    ? r.fulfill({ json: { ok: true } }) : r.continue());
  const istek = [];
  page.on("request", (r) => {
    if (!r.url().includes("/api/acilis") || r.method() !== "POST") return;
    const g = JSON.parse(r.postData());
    if ("a" in g) istek.push(g);
  });
  const isaret = () => page.evaluate(() => localStorage.getItem("sofrato-adim"));
  return { ctx, page, istek, isaret };
}
const ABONE = `adim-abone-${randomUUID()}`;
const YENI = ["magaza", "odeme_ekrani"];
const HEPSI = ["alim_hata", "baglanamadi", "basla", "izin", "izin_yok", "riza", "satin_al", "secim", "sure_bitti", "teklif", "urun_yok", "vazgec"];

const sayfa = await (await fetch(`${S}/yonetim?kod=${KOD}`)).text();
const once = Object.fromEntries(["adim_say", "satis_acik", "rc_ios", "ucretsiz_sn", "ip_gunluk_sn", "gunluk_tavan_sn", "odemeli_tavan_sn"].map((k) => [k, (sayfa.match(new RegExp(`name="${k}" value="([^"]*)"`)) || [])[1]]).filter(([, v]) => v));
try {
  sql(`INSERT INTO panel_ekip (ag, ad) VALUES ('${EKIP}', 'deneme') ON CONFLICT DO NOTHING`);
  await ayar({ adim_say: "0", satis_acik: "1", rc_ios: "appl_yerel_deneme", ucretsiz_sn: "600", ip_gunluk_sn: "1000000", gunluk_tavan_sn: "1000000" });

  console.log("Kapalı");
  let g0 = JSON.stringify((await bugun()).adimlar);
  not("durum alanı bildirmez", !("adim_say" in (await durum())));
  not("sunucu gelen adımı yazmaz", (await gonder({ p: "ios", a: "basla" })) === 403);
  {
    const { ctx, page, istek, isaret } = await telefon();
    await yuru(page);
    not("uygulama ne gönderir ne işaretler", istek.length === 0 && (await isaret()) === null, `${istek.length} istek, işaret ${await isaret()}`);
    await ctx.close();
  }
  await ayar({ gunluk_tavan_sn: "0" });
  not("geri çevrilen bağlantı yazılmaz", (await gir()) === "gunluk_tavan" && JSON.stringify((await bugun()).adimlar) === g0);

  console.log("Açık: sunucu");
  await ayar({ adim_say: "1" });
  not("durum alanı bildirir", (await durum()).adim_say === 1);
  let a = await bugun();
  const kodlar = [await gonder({ p: "ios", a: "basla", cihaz: "saklanmamali-1234567890abcdef" }), await gonder({ p: "ios", a: "basla" }, { "CF-Connecting-IP": "203.0.113.7" }), await gonder({ p: "ios", a: "basla" }, { "MF-CF-Blob": JSON.stringify({ asn: 15169 }) })];
  let b = await bugun();
  not("sınıf ayrımı: dış, biz, robot birer artar", kodlar.join() === "200,200,200" && ["dis", "biz", "robot"].every((s) => sayi(b, "basla", s, "ios") - sayi(a, "basla", s, "ios") === 1), JSON.stringify(b.adimlar?.basla));
  not("bilinmeyen adım, platform ve telefondan gelen tavan 400", [await gonder({ p: "ios", a: "yok" }), await gonder({ p: "x", a: "basla" }), await gonder({ p: "ios", a: "tavan" })].join() === "400,400,400");
  not("açılış sayısı değişmez", JSON.stringify([a.aktif, a.yeni, a.ayrim]) === JSON.stringify([b.aktif, b.yeni, b.ayrim]));
  a = b;
  const ret = [await gir(), await gir({ "CF-Connecting-IP": "203.0.113.7" })];
  b = await bugun();
  not("geri çevrilen bağlantı sunucuda sayılır, sınıfıyla", ret.join() === "gunluk_tavan,gunluk_tavan" && sayi(b, "tavan", "dis", "android") - sayi(a, "tavan", "dis", "android") === 1 && sayi(b, "tavan", "biz", "android") - sayi(a, "tavan", "biz", "android") === 1, JSON.stringify(b.adimlar?.tavan));
  sql(`INSERT INTO cihaz (id, ilk, son, kullanilan_sn, plan, plan_bas, plan_bitis) VALUES ('${ABONE}', ${Date.now()}, ${Date.now()}, 0, 'sef', ${Date.now()}, ${Date.now() + 86400e3})`);
  await ayar({ odemeli_tavan_sn: "0" });
  const aboneRet = await gir(undefined, ABONE);
  await ayar({ odemeli_tavan_sn: once.odemeli_tavan_sn || "180000" });
  not("yalnız ücretsiz sınırdan geri çevrilen sayılır: abone sayılmaz", aboneRet === "gunluk_tavan" && JSON.stringify((await bugun()).adimlar.tavan) === JSON.stringify(b.adimlar.tavan), aboneRet);
  await ayar({ gunluk_tavan_sn: "1000000" });

  console.log("Açık: uygulama");
  {
    const { ctx, page, istek, isaret } = await telefon();
    a = await bugun();
    await yuru(page);
    not("her adım bir kez gider", istek.map((x) => x.a).sort().join() === [...HEPSI, ...YENI].sort().join(), istek.map((x) => x.a).join(" "));
    not("istekte yalnız platform ve adım var", istek.every((x) => Object.keys(x).sort().join() === "a,p" && x.p === "ios"), JSON.stringify(istek[0]));
    b = await bugun();
    not("yerel sunucunun desteklediği her adım bir artar", HEPSI.every((x) => sayi(b, x, "dis", "ios") - sayi(a, x, "dis", "ios") === 1));
    const n = istek.length;
    await page.reload();
    await page.waitForFunction(() => window.__sofrato?.ui?.yuklendi);
    await dolas(page);
    not("uygulama yeniden açılınca aynı adımlar gitmez", istek.length === n, `${istek.length - n} yeni istek; ${await isaret()}`);
    await ctx.close();
  }
  {
    const { ctx, page, istek } = await telefon();
    await ctx.addInitScript(() => localStorage.setItem("sofrato", JSON.stringify({ cihaz: "adim-pisirme-1234567890", ilerleme: {}, ayar: { dil: "tr" }, onay: { t: Date.now(), surum: 2 } })));
    await page.goto(ADRES);
    await page.waitForFunction(() => window.__sofrato?.ui?.yuklendi);
    await page.evaluate(() => { const s = window.__sofrato; s.git("tarif", s.tarifBul("menemen")); });
    await page.locator("button.pisir").click();
    await page.getByRole("button", { name: /Pişirmeye başla/ }).click();
    await page.locator(".alt-eylem .ana-dugme").click();
    await page.waitForFunction(() => window.__sofrato.ders.etkin?.hal === "canli", null, { timeout: 20000 });
    await bekle(500);
    not("pişirme: tarif ve izin sayılır", istek.map((x) => x.a).join() === "secim,izin", istek.map((x) => x.a).join(" "));
    await ctx.close();
  }
  {
    const { ctx, page, istek, isaret } = await telefon();
    await ctx.addInitScript(() => localStorage.setItem("sofrato", JSON.stringify({ cihaz: "adim-cevrimdisi-1234567890", ilerleme: {}, ayar: { dil: "tr" }, onay: { t: Date.now(), surum: 2 } })));
    await page.goto(ADRES);
    await page.waitForFunction(() => window.__sofrato?.ui?.yuklendi);
    await page.evaluate(() => { window.__cevrimici = false; window.__magaza.teklifYok = true; window.__sofrato.git("abonelik", null); });
    await page.locator("section.teklif .tekrar").first().waitFor();
    await bekle(300);
    const cevrimdisi = [istek.length, await isaret()];
    await page.evaluate(() => (window.__cevrimici = true));
    await page.locator("section.teklif .tekrar").first().click();
    await bekle(500);
    not("çevrimdışıyken ürün gelmemesi sayılmaz, çevrimiçiyken sayılır", cevrimdisi[0] === 1 && istek.map((x) => x.a).join() === "odeme_ekrani,urun_yok", `${cevrimdisi[0]} istek, sonra ${istek.map((x) => x.a).join(" ")}`);
    await ctx.close();
  }
  const m = await monitor();
  const html = await (await fetch(`${S}/yonetim?kod=${KOD}`)).text();
  not("yönetim: son 7 günün tablosu", HEPSI.every((x) => m[x].dis >= 1) && m.basla.biz >= 1 && m.basla.robot >= 1 && html.includes("İlk ekranda Başlayalım") && html.includes("Sayaç açık"), JSON.stringify(m.basla));
  not("özette cihaz kimliği ya da IP yok", !/[0-9a-f]{8}-[0-9a-f]{4}|\b\d{1,3}(\.\d{1,3}){3}\b|saklanmamali/.test(JSON.stringify([b, m])));

  console.log("Tablolar yok");
  sql("ALTER TABLE panel_ekip RENAME TO panel_ekip_saklanan");
  try {
    a = await bugun();
    const toplam0 = toplam();
    const kod = await gonder({ p: "ios", a: "basla" });
    await ayar({ gunluk_tavan_sn: "0" });
    const ret2 = await gir();
    await ayar({ gunluk_tavan_sn: "1000000" });
    not("ekip tablosu yokken adım sınıfsız yazılmaz (503), açılış sayılır", kod === 503 && ret2 === "gunluk_tavan" && (await gonder({ p: "ios", ilk: false })) === 200 && toplam() === toplam0 && JSON.stringify((await bugun()).adimlar) === JSON.stringify(a.adimlar), `${kod}, toplam ${toplam0} → ${toplam()}`);
  } finally {
    sql("ALTER TABLE panel_ekip_saklanan RENAME TO panel_ekip");
  }
  const TABLOLAR = ["panel_adim", "panel_adim_ayrim"];
  sql(TABLOLAR.map((t) => `ALTER TABLE ${t} RENAME TO ${t}_saklanan`).join(";"));
  try {
    not("adım yazılamaz (503), açılış sayılır", (await gonder({ p: "ios", a: "basla" })) === 503 && (await gonder({ p: "ios", ilk: false })) === 200);
    not("özet ve yönetim açılır", (await bugun()).adimlar === null && (await monitor()) === null && (await (await fetch(`${S}/yonetim?kod=${KOD}`)).text()).includes("goc-adim.sql"));
    const { ctx, page, isaret } = await telefon();
    await yuru(page);
    not("uygulama aynı çalışır, adımlar sonraki açılışa kalır", Object.values(JSON.parse(await isaret())).every((x) => x === 0), await isaret());
    await ayar({ gunluk_tavan_sn: "0" });
    not("geri çevrilen bağlantı yanıtını alır", (await gir()) === "gunluk_tavan");
    await ctx.close();
  } finally {
    sql(TABLOLAR.map((t) => `ALTER TABLE ${t}_saklanan RENAME TO ${t}`).join(";"));
  }
} catch (e) {
  not("deneme hatasız bitti", false, String((e && e.stack) || e));
} finally {
  sql(`DELETE FROM panel_ekip WHERE ag = '${EKIP}'; DELETE FROM cihaz WHERE id = '${ABONE}'`);
  await ayar({ ...once, adim_say: once.adim_say || "0" }).catch(() => {});
  await tarayici.close();
}
const kalan = sonuc.filter((x) => !x).length;
console.log(`ÖZET: ${sonuc.length - kalan}/${sonuc.length} geçti`);
process.exit(kalan ? 1 : 0);
