// Süre tavanları denemesi (sunucu 0.15.1 ve sonrası, yerel düzen): ağ tavanı ve ücretsiz günlük tavan yalnız ücretsiz denemeleri
// durdurur; abone ve ek dakikası olan aynı ağda da pişirir, ücretli süre ücretsiz sayaçlara yazılmaz. Şefin OpenRouter bütçesi
// azalınca da (0.16.2) yalnız ücretsiz kullanım durur.
// Önce: sofrato/deneme/baslat.sh. Çalıştırma: node sofrato/deneme/tavan.mjs (yaklaşık 1 dakika sürer)
// Değiştirdiği ayarları sonda eski hâline döndürür.
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";

const D = process.env.SOFRATO_DENEME || "/tmp/sofrato-deneme";
const S = "http://127.0.0.1:8787";
const MODEL = "http://127.0.0.1:8790";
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
const yeni = (ad) => `tavan-${ad}-${randomBytes(6).toString("hex")}`;

// Yerel veritabanı: bugünün ücretsiz sayaçları (ağların her biri ve "*" toplamı) ile bütün canlı süre.
function sayaclar() {
  const cikti = execFileSync("npx", ["wrangler", "d1", "execute", "sofrato-db", "--local", "--json", "--command",
    "SELECT (SELECT COALESCE(SUM(sn), 0) FROM ip_gun WHERE ip <> '*' AND gun = g.gun) AS ag, (SELECT COALESCE(SUM(sn), 0) FROM ip_gun WHERE ip = '*' AND gun = g.gun) AS ucretsiz, (SELECT COALESCE(SUM(sn), 0) FROM gunluk WHERE gun = g.gun) AS toplam FROM (SELECT MAX(gun) AS gun FROM gunluk) g"],
    { cwd: `${D}/sunucu`, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  return JSON.parse(cikti.slice(cikti.indexOf("[")))[0].results[0];
}

/** Son ret yanıtındaki odemeli alanı: uygulama planları yalnız true iken gösterir. */
let odemeli;
// Şefle pişirmeye girmeyi dener: "hazir" ya da ret kodu. sureMs verilirse o kadar açık kalır.
function gir(cihaz, sureMs = 0, platform = "deneme") {
  return new Promise((coz) => {
    const ws = new WebSocket(`ws://127.0.0.1:8787/api/canli?cihaz=${cihaz}&tarif=serbest&adim=0&platform=${platform}`);
    let cevap = null;
    const sinir = setTimeout(() => ws.close(), 15_000 + sureMs);
    ws.onmessage = (m) => {
      let x = {};
      try { x = JSON.parse(m.data); } catch {}
      if (cevap || (x.type !== "sofrato.hazir" && x.type !== "sofrato.durdu")) return;
      cevap = x.type === "sofrato.hazir" ? "hazir" : x.kod;
      if (x.type === "sofrato.durdu") odemeli = x.odemeli;
      setTimeout(() => ws.close(1000, "bitti"), cevap === "hazir" ? sureMs : 0);
    };
    ws.onclose = () => { clearTimeout(sinir); setTimeout(() => coz(cevap || "yanıt yok"), 1200); };
  });
}

const sayfa = await (await fetch(`${S}/yonetim?kod=${KOD}`)).text();
const once = Object.fromEntries(["satis_acik", "rc_ios", "ucretsiz_sn", "ip_gunluk_sn", "gunluk_tavan_sn", "odemeli_tavan_sn", "butce_pay_usd", "inceleme_bitis", "magaza_ios", "magaza_android", "desen_acik"]
  .map((k) => [k, (sayfa.match(new RegExp(`name="${k}" value="([^"]*)"`)) || [])[1]]).filter(([, v]) => v !== undefined));
const eskiRc = JSON.parse(fs.existsSync(RC) ? fs.readFileSync(RC, "utf8") || "{}" : "{}");
try {
  const paketli = yeni("paket"), abone = yeni("abone");
  fs.writeFileSync(RC, JSON.stringify({
    ...eskiRc,
    [paketli]: { entitlements: {}, subscriptions: {}, non_subscriptions: { sofrato_ek_10: [{ id: "rc_" + paketli, purchase_date: new Date().toISOString(), is_sandbox: true, store: "app_store" }] } },
    [abone]: {
      entitlements: { sef: { expires_date: new Date(Date.now() + 20 * 86400e3).toISOString(), purchase_date: new Date(Date.now() - 10 * 86400e3).toISOString(), product_identifier: "sofrato_sef_aylik" } },
      subscriptions: { sofrato_sef_aylik: { is_sandbox: true } }, non_subscriptions: {},
    },
  }));
  const GENIS = { gunluk_tavan_sn: "100000", odemeli_tavan_sn: "180000" };
  await ayar({ satis_acik: "1", rc_ios: "appl_yerel_deneme", ucretsiz_sn: "600", ip_gunluk_sn: "100000", desen_acik: "1", ...GENIS }); // tarif okuma kapalıyken bütçe sınırı sınanamaz
  const p0 = await durum(paketli, true), a0 = await durum(abone, true);
  not("satın almalar okundu", p0.plan === "ucretsiz" && p0.paket_sn === 600 && a0.plan === "sef", `paketli ${p0.plan} + ${p0.paket_sn} sn, abone ${a0.plan}`);

  // 1) Ağın ücretsiz süresi doldu: ücretsiz deneme durur, ek dakikası olan ve abone girer
  await ayar({ ip_gunluk_sn: "0" });
  const agYeni = yeni("yeni");
  const agd = [await durum(agYeni), await durum(paketli), await durum(abone)].map((x) => `${x.ag_dolu} ${x.satin_alinca}`);
  not("ağ dolu: ana sayfaya yalnız ücretsizde, ödeyene açık olduğuyla bildirilir", agd.join() === "true true,false false,false false", agd.join());
  const ag = { ucretsiz: await gir(agYeni), paketli: await gir(paketli), abone: await gir(abone) };
  not("ağ dolu: ücretsiz deneme durur, ödeyene açık olduğu yazar", ag.ucretsiz === "ip_tavan" && odemeli === true, `${ag.ucretsiz}, ödemeli ${odemeli}`);
  not("ağ dolu: ek dakikası olan girer", ag.paketli === "hazir", ag.paketli);
  not("ağ dolu: abone girer", ag.abone === "hazir", ag.abone);

  // 2) Ücretsiz denemelerin günlük bütçesi doldu: parası ödenmiş dakika bundan etkilenmez
  await ayar({ ip_gunluk_sn: "100000", gunluk_tavan_sn: "0" });
  const bos = yeni("yeni");
  const [d1, d2, d3] = [await durum(bos), await durum(paketli), await durum(abone)];
  not("gün dolu: şef yalnız ücretsize kapalı görünür", d1.servis === false && d1.servis_neden === "yogun" && d2.servis === true && d3.servis === true, `ücretsiz ${d1.servis}, paketli ${d2.servis}, abone ${d3.servis}`);
  not("gün dolu: ödeyene açık olduğu yalnız ücretsizde yazar", [d1, d2, d3].map((x) => x.satin_alinca).join() === "true,false,false", [d1, d2, d3].map((x) => x.satin_alinca).join());
  const gunDolu = { ucretsiz: await gir(bos), paketli: await gir(paketli), abone: await gir(abone) };
  not("gün dolu: ücretsiz deneme durur, ödeyene açık olduğu yazar", gunDolu.ucretsiz === "gunluk_tavan" && odemeli === true && d1.ag_dolu === false, `${gunDolu.ucretsiz}, ödemeli ${odemeli}`);
  not("gün dolu: ek dakikası olan ve abone girer", gunDolu.paketli === "hazir" && gunDolu.abone === "hazir", `${gunDolu.paketli}, ${gunDolu.abone}`);

  // 3) Sayaçlar: abonelik ve ek dakika yalnız günün toplamına, ücretsiz süre ağ ve ücretsiz toplamına da yazılır
  await ayar({ ...GENIS, ucretsiz_sn: "0" }); // ek dakikası olanın ücretsiz süresi kalmasın: harcama yalnız paketten
  let s0 = sayaclar();
  const g1 = await gir(paketli, 4000), g2 = await gir(abone, 4000);
  let s1 = sayaclar();
  const paketKalan = (await durum(paketli)).paket_sn;
  not("ek dakika paketten düşer", g1 === "hazir" && paketKalan < 600 && paketKalan >= 585, `${paketKalan} sn kaldı`);
  not("ücretli süre ücretsiz sayaçlara yazılmaz", g2 === "hazir" && s1.toplam - s0.toplam >= 7 && s1.ag === s0.ag && s1.ucretsiz === s0.ucretsiz, `toplam +${s1.toplam - s0.toplam}, ağ +${s1.ag - s0.ag}, ücretsiz +${s1.ucretsiz - s0.ucretsiz}`);
  await ayar({ ucretsiz_sn: "600" });
  s0 = sayaclar();
  const g3 = await gir(yeni("yeni"), 4000);
  s1 = sayaclar();
  not("ücretsiz süre üç sayaca da yazılır", g3 === "hazir" && s1.ag - s0.ag >= 3 && s1.ucretsiz - s0.ucretsiz === s1.ag - s0.ag && s1.toplam - s0.toplam === s1.ag - s0.ag, `toplam +${s1.toplam - s0.toplam}, ağ +${s1.ag - s0.ag}, ücretsiz +${s1.ucretsiz - s0.ucretsiz}`);

  // 4) Olağandışı kullanıma karşı güvenlik tavanı ücretli sürede de geçerli
  await ayar({ odemeli_tavan_sn: "0" });
  const guvenlik = { paketli: await gir(paketli), abone: await gir(abone), ucretsiz: await gir(yeni("yeni")) };
  not("güvenlik tavanı ücretliyi durdurur, ücretsizi etkilemez", guvenlik.paketli === "gunluk_tavan" && guvenlik.abone === "gunluk_tavan" && guvenlik.ucretsiz === "hazir", JSON.stringify(guvenlik));

  odemeli = undefined;
  await gir(abone);
  const ikisi = [odemeli];
  await ayar({ gunluk_tavan_sn: "0" });
  await gir(yeni("yeni"));
  ikisi.push(odemeli);
  not("güvenlik tavanı da dolu: ret yanıtı ödeyene kapalı der", ikisi.join() === "false,false", ikisi.join());
  const ikisiD = [await durum(abone), await durum(yeni("yeni"))].map((x) => `${x.servis_neden} ${x.satin_alinca}`);
  not("güvenlik tavanı da dolu: durum da ödeyene kapalı der", ikisiD.join() === "yogun false,yogun false", ikisiD.join());

  // 5) Şefin bütçesi azaldı (anahtarda 5 dolardan az kaldı): ücretsiz kullanım durur, parası ödenmiş dakika sürer
  const GECMIS = "2020-01-01T00:00:00Z";
  await ayar({ ...GENIS, butce_pay_usd: "5", inceleme_bitis: GECMIS, magaza_ios: "0", magaza_android: "0" });
  const olc = async (kalan) => { // zamanlanmış ölçüm: her onluğun 3. dakikası
    await fetch(`${MODEL}/butce${kalan == null ? "" : `?kalan=${kalan}`}`);
    await fetch(`${S}/cdn-cgi/handler/scheduled?cron=*+*+*+*+*&time=${Math.floor(Date.now() / 600e3) * 600e3 + 180e3}`);
    await bekle(800);
    return (await (await fetch(`${S}/api/panel-ozet`)).json()).butce;
  };
  const RESIM = "data:image/jpeg;base64,/9j/4AAQ";
  const istekler = (cihaz, koken) => Promise.all(Object.entries({
    "/api/desen": { gorseller: [RESIM] }, "/api/gor": { tur: "yemek", gorseller: [RESIM] }, "/api/dolap/oneri": { malzemeler: ["yumurta", "domates"] }, "/api/dolap/foto": { gorseller: [RESIM] },
  }).map(async ([yol, govde]) => {
    const r = await fetch(S + yol, { method: "POST", headers: { "Content-Type": "application/json", ...(koken ? { Origin: koken } : {}) }, body: JSON.stringify({ cihaz, dil: "tr", ...govde }) });
    return `${r.status} ${(await r.json()).kod || "ok"}`;
  }));
  const o1 = await olc(3.2);
  not("bütçe on dakikada bir ölçülür, panel özetinde görünür", o1?.kalan_usd === 3.2 && o1.limit_usd === 40 && Date.now() - o1.olcum_ts < 60e3, JSON.stringify(o1));
  const b0 = yeni("yeni");
  const bd = [await durum(b0), await durum(paketli), await durum(abone)];
  not("bütçe az: şef yalnız ücretsize kapalı görünür", bd[0].servis === false && bd[0].servis_neden === "yogun" && bd[1].servis === true && bd[2].servis === true, bd.map((x) => x.servis).join(", "));
  const az = { ucretsiz: await gir(b0), paketli: await gir(paketli), abone: await gir(abone) };
  not("bütçe az: ücretsiz deneme durur, ek dakikası olan ve abone girer", az.ucretsiz === "gunluk_tavan" && odemeli === true && az.paketli === "hazir" && az.abone === "hazir", JSON.stringify({ ...az, odemeli }));
  await olc(0.4);
  await gir(yeni("yeni"));
  not("bütçe bitmek üzere: ret yanıtı ödeyene kapalı der", odemeli === false, String(odemeli));
  await olc(3.2);
  const i0 = await istekler(b0), i1 = await istekler(abone);
  not("bütçe az: ücretsizin tarif okuma ve dolap istekleri modele gitmez", i0.every((x) => x === "429 yogun"), i0.join(", "));
  not("bütçe az: abonenin istekleri sürer", i1.every((x) => !x.startsWith("429")), i1.join(", "));
  await ayar({ inceleme_bitis: new Date(Date.now() + 3600e3).toISOString() });
  const inceleme = await gir(yeni("yeni"));
  not("bütçe az ama mağaza incelemesi sürüyor: incelemeci girer", inceleme === "hazir", inceleme);
  await ayar({ magaza_android: "1" });
  const b1 = yeni("yeni");
  const ayri = { android: await gir(b1, 0, "android"), ios: await gir(yeni("yeni"), 0, "ios") };
  const ayriIstek = await istekler(b1, "https://localhost"), iosIstek = await istekler(yeni("yeni"), "capacitor://localhost");
  not("bütçe az, Play'de yayında: Android'de ücretsiz durur, iPhone incelemecisi girer",
    ayri.android === "gunluk_tavan" && ayri.ios === "hazir" && ayriIstek.every((x) => x === "429 yogun") && iosIstek.every((x) => !x.startsWith("429")), JSON.stringify({ ...ayri, ayriIstek, iosIstek }));
  await ayar({ magaza_android: "0", inceleme_bitis: GECMIS, satis_acik: "0" });
  const satisKapali = await gir(yeni("yeni"));
  not("satış kapalıyken pay ayrılmaz: deneyenler girer", satisKapali === "hazir", satisKapali);
  await ayar({ ip_gunluk_sn: "0" });
  const kapaliRet = await gir(yeni("yeni"));
  const kapaliD = await durum(yeni("yeni"));
  not("satış kapalıyken ret yanıtı da durum da plan göstertmez", kapaliRet === "ip_tavan" && odemeli === false && kapaliD.ag_dolu === true && kapaliD.satin_alinca === false, `${kapaliRet}, ödemeli ${odemeli}, durum ${kapaliD.satin_alinca}`);
  await ayar({ satis_acik: "1", butce_pay_usd: "0", ip_gunluk_sn: "100000" });
  const kapaliPay = await gir(yeni("yeni"));
  not("pay 0 iken bütçe kimseyi durdurmaz", kapaliPay === "hazir", kapaliPay);
  await ayar({ butce_pay_usd: "5" });
  const o2 = await olc();
  const donus = await gir(yeni("yeni"));
  not("sınır yükselince ücretsiz deneme yeniden açılır", o2?.kalan_usd > 5 && donus === "hazir", `${o2?.kalan_usd} $, ${donus}`);
} catch (e) {
  not("deneme hatasız bitti", false, String((e && e.stack) || e));
} finally {
  fs.writeFileSync(RC, JSON.stringify(eskiRc));
  await fetch(`${MODEL}/butce`).catch(() => {});
  await ayar(once).catch(() => {});
  await bekle(200);
}
const kalan = sonuc.filter((x) => !x.ok).length;
console.log(`ÖZET: ${sonuc.length - kalan}/${sonuc.length} geçti`);
process.exit(kalan ? 1 : 0);
