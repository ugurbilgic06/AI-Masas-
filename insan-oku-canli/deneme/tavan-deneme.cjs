// Süre ve harcama tavanları denemesi (0.3.7): yerel wrangler dev + sahte model + sahte RevenueCat.
// NODE_PATH=<ws paketinin node_modules'u> WRANGLER=<wrangler> node tavan-deneme.cjs   (hafiza-deneme.cjs'ten sonra)
// Kural: ağ, gün ve bütçe tavanları yalnız ödenmemiş süreyi (erişim kodları ve ücretsiz dakikalar) sayar ve yalnız onu
// durdurur. Üyeliği ya da ek paketi olan kişi yalnız koç kapalıyken ya da anahtarın kendi sınırı bitince giremez.
// Yerel D1'deki gunluk ve gunluk_havuz satırlarını siler: yalnız yerel denemede kullanılır.
const WebSocket = require("ws");
const { execFileSync } = require("child_process");
const TABAN = "http://127.0.0.1:8787";
const MODEL = "http://127.0.0.1:8790";
const WRANGLER = process.env.WRANGLER || "wrangler";
const sonuc = [];
const yaz = (ad, ok, ek = "") => {
  const s = `${ok ? "GEÇTİ" : "KALDI"}  ${ad}${ek ? "  | " + ek : ""}`;
  sonuc.push(s);
  console.log(s);
};
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
const gun = (t = Date.now()) => new Date(t + 3 * 3600e3).toISOString().slice(0, 10);
const rast = () => "tv" + Math.random().toString(16).slice(2) + Math.random().toString(16).slice(2);
let ipSay = 0;
const yeniIp = () => `10.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}.${++ipSay}`;
const d1 = (sql) => {
  const cikti = execFileSync(WRANGLER, ["d1", "execute", "DB", "--local", "--json", "--command", sql], { cwd: __dirname, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  const j = JSON.parse(cikti.slice(cikti.indexOf("[")));
  return (j[j.length - 1] || {}).results || [];
};
const ayar = async (alanlar) => (await fetch(`${TABAN}/yonetim/ayar?kod=yerel`, { method: "POST", body: new URLSearchParams(alanlar), redirect: "manual" })).status;
// Anahtarın harcaması ve sınırı; yönetim sayfası sunucunun 60 sn'lik önbelleğini tazeler.
const anahtar = async (usd, sinir, suskun = 0) => {
  await fetch(`${MODEL}/harcama?usd=${usd}&sinir=${sinir}&suskun=${suskun}`);
  return (await fetch(`${TABAN}/yonetim?kod=yerel`)).text();
};
// Bugünün ve geçmişin süreleri: gunluk = bütün süre, gunluk_havuz = uygulama havuzları.
const sureler = (hepsi, havuzlar = {}, g = gun()) =>
  d1(
    `INSERT INTO gunluk (gun, sn, oturum) VALUES ('${g}', ${hepsi}, 0) ON CONFLICT(gun) DO UPDATE SET sn = excluded.sn; ` +
      `DELETE FROM gunluk_havuz WHERE gun = '${g}'; ` +
      Object.entries(havuzlar).map(([h, sn]) => `INSERT INTO gunluk_havuz (gun, havuz, sn) VALUES ('${g}', '${h}', ${sn}); `).join("") +
      "SELECT 1"
  );
const hak = async ({ cihaz = rast(), uye = "", ip = yeniIp(), dil = "tr" }) => (await fetch(`${TABAN}/api/hak?cihaz=${cihaz}&uye=${uye}&platform=ios&dil=${dil}`, { headers: { "CF-Connecting-IP": ip } })).json();
const kodSor = async () => (await fetch(`${TABAN}/api/kod?k=TAVAN1&dil=tr`)).json();
function baglan({ cihaz = rast(), uye = "", kod = "", ip = yeniIp() }) {
  const ws = new WebSocket(`ws://127.0.0.1:8787/api/canli?${kod ? "k=" + kod : "uye=" + uye}&dil=tr&senaryo=gorusme&cihaz=${cihaz}&platform=ios&surum=tavan-deneme&izin=3`, { headers: { "CF-Connecting-IP": ip } });
  const b = { ws, cihaz, uye, ip, olaylar: [], kapandi: false, t: Date.now() };
  ws.on("message", (d) => {
    try { b.olaylar.push(JSON.parse(d.toString())); } catch {}
  });
  ws.on("close", () => (b.kapandi = true));
  ws.on("error", () => (b.kapandi = true));
  return b;
}
const bul = (b, tur) => b.olaylar.find((o) => o.type === tur);
async function acildi(b, ms = 8000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms && !bul(b, "io.hazir") && !bul(b, "io.durdu")) await bekle(60);
  return !!bul(b, "io.hazir");
}
const bitir = async (b) => {
  if (b.ws.readyState === 1) b.ws.send(JSON.stringify({ type: "bitir" }));
  const t0 = Date.now();
  while (!b.kapandi && Date.now() - t0 < 4000) await bekle(50);
  await bekle(300);
};
const durum = (b) => JSON.stringify(bul(b, "io.durdu") || (bul(b, "io.hazir") ? "açık" : "yanıt yok")).slice(0, 170);
const PRO = "test-pro-aylik-0001", EK = "test-ek-0001", ULTRA = "test-ultra-yillik-0001", PLAY = "test-play-pro-0001";

(async () => {
  await ayar({ uygulama_acik: 1, satis_acik: 1, acik: 1, rc_ios: "appl_yerel", kodlar: "TEST01:12:Yerel,TAVAN1:600:Tavan", ucretsiz_sn: 300, ag_ucretsiz_sn: 900, ucretsiz_gunluk_sn: 7200, gunluk_tavan_sn: 10800, harcama_tavan_usd: 20 });
  // Plan ve ek paket dakikaları tam olsun (önceki denemeler harcamış olabilir)
  d1("DELETE FROM gunluk; DELETE FROM gunluk_havuz; DELETE FROM donem; UPDATE ek_paket SET kalan_sn = sn; SELECT 1");
  await anahtar(1, 100);

  // ---- dakikalık denetim için uzun provalar (sonda bakılır) ----
  const uzun = { uye: baglan({ uye: ULTRA }), karisik: baglan({ uye: PLAY }), ucretsiz: baglan({}), kod: baglan({ kod: "TAVAN1" }) };
  for (const [ad, b] of Object.entries(uzun)) yaz(`uzun prova açıldı: ${ad}`, await acildi(b), durum(b));

  // ---- 1. ağın ücretsiz hakkı dolu ----
  await ayar({ ag_ucretsiz_sn: 0 });
  let j = await hak({ uye: EK });
  yaz("ağ dolu: ek paketi olan girebilir (hak)", j.kod === null && j.toplam_kalan_sn >= 1800, `${j.kod} ${j.toplam_kalan_sn}`);
  let b = baglan({ uye: EK });
  yaz("ağ dolu: ek paketi olan prova açar", await acildi(b), durum(b));
  await bitir(b);
  j = await hak({ uye: PRO });
  yaz("ağ dolu: üye girebilir", j.kod === null && j.toplam_kalan_sn === 900, `${j.kod} ${j.toplam_kalan_sn}`);
  j = await hak({});
  yaz("ağ dolu: ücretsiz deneme durur (ag_tavan)", j.kod === "ag_tavan", j.kod);
  await ayar({ ag_ucretsiz_sn: 300 });

  // ---- 2. ödenmiş süre ağın ücretsiz hakkından düşmez ----
  const ip = yeniIp();
  const cihaz = rast();
  d1(`INSERT INTO hesap (id, tur, ilk, son, ucretsiz_sn) VALUES ('c:${cihaz}', 'cihaz', 1, ${Date.now()}, 300); SELECT 1`); // bu cihazın ücretsiz hakkı bitmiş
  b = baglan({ uye: EK, cihaz, ip });
  await acildi(b);
  await bekle(4000);
  await bitir(b);
  j = await hak({ ip });
  const ekKalan = d1("SELECT SUM(kalan_sn) AS sn FROM ek_paket WHERE uye = 'test-ek-0001'")[0].sn;
  yaz("ödenmiş süre ağın hakkını azaltmaz", j.ucretsiz_kalan_sn === 300 && ekKalan < 2400, `ağda kalan ${j.ucretsiz_kalan_sn}, ek paket ${ekKalan}`);
  b = baglan({ ip });
  await acildi(b);
  await bekle(3000);
  await bitir(b);
  j = await hak({ ip });
  yaz("ücretsiz süre ağın hakkını azaltır", j.ucretsiz_kalan_sn < 300 && j.ucretsiz_kalan_sn > 280, String(j.ucretsiz_kalan_sn));
  await ayar({ ag_ucretsiz_sn: 900 });

  // ---- 3. günlük tavan (10800 sn) ----
  sureler(20000, { pro_aylik: 12000, ek: 8000 });
  j = await hak({ uye: PRO });
  yaz("bugün 20000 sn ödenmiş: üye girebilir", j.kod === null, String(j.kod));
  j = await hak({ uye: EK });
  yaz("bugün 20000 sn ödenmiş: ek paketi olan girebilir", j.kod === null, String(j.kod));
  j = await hak({});
  yaz("bugün 20000 sn ödenmiş: ücretsiz deneme sürer", j.kod === null && j.ucretsiz_kalan_sn === 300, `${j.kod} ${j.ucretsiz_kalan_sn}`);
  let k = await kodSor();
  yaz("bugün 20000 sn ödenmiş: erişim kodu çalışır", k.ok && k.servis === true, JSON.stringify(k).slice(0, 160));
  sureler(31000, { pro_aylik: 12000, ek: 8000, ucretsiz: 3000 }); // ödenmemiş: 8000 kod + 3000 ücretsiz
  j = await hak({ uye: PRO });
  b = baglan({ uye: PRO });
  yaz("ödenmemiş süre tavanda: üye prova açar", j.kod === null && (await acildi(b)), `${j.kod} ${durum(b)}`);
  await bitir(b);
  j = await hak({});
  yaz("ödenmemiş süre tavanda: ücretsiz deneme durur", j.kod === "ucretsiz_tavan" && /Daha sonra/.test(j.neden || ""), `${j.kod} ${j.neden}`);
  k = await kodSor();
  yaz("ödenmemiş süre tavanda: erişim kodu durur", k.ok && k.servis === false && /bugünkü/.test(k.neden || ""), JSON.stringify(k).slice(0, 200));

  // ---- 4. deneme bütçesi (20 $), anahtarın sınırı uzakta ----
  sureler(1000, { ucretsiz: 400 });
  await anahtar(50, 100);
  j = await hak({ uye: PRO });
  b = baglan({ uye: EK });
  yaz("bütçe dolu: üye ve ek paketi olan girebilir", j.kod === null && (await acildi(b)), `${j.kod} ${durum(b)}`);
  await bitir(b);
  j = await hak({});
  yaz("bütçe dolu: ücretsiz deneme durur", j.kod === "ucretsiz_tavan" && j.ucretsiz_kalan_sn === 0, `${j.kod} ${j.neden}`);
  k = await kodSor();
  yaz("bütçe dolu: erişim kodu durur", k.servis === false && /bütçe/i.test(k.neden || ""), JSON.stringify(k).slice(0, 200));

  // ---- 5. anahtarın sınırı 20 $: son 5 $ ödeyenlere ----
  await anahtar(15.5, 20);
  j = await hak({ uye: PRO });
  yaz("anahtarda 4,5 $ kaldı: üye girebilir", j.kod === null, String(j.kod));
  j = await hak({});
  k = await kodSor();
  yaz("anahtarda 4,5 $ kaldı: ücretsiz deneme ve kod durur", j.kod === "ucretsiz_tavan" && k.servis === false, `${j.kod} ${k.neden}`);
  await anahtar(20, 20);
  const once = d1("SELECT SUM(kalan_sn) AS sn FROM ek_paket WHERE uye = 'test-ek-0001'")[0].sn;
  j = await hak({ uye: EK });
  b = baglan({ uye: EK });
  await acildi(b);
  await bekle(300);
  const sonra = d1("SELECT SUM(kalan_sn) AS sn FROM ek_paket WHERE uye = 'test-ek-0001'")[0].sn;
  yaz("anahtarın sınırı bitti: ek paketi olana dakikası durduğu söylenir, dakika düşmez", j.kod === "kredi_bitti" && bul(b, "io.durdu")?.kod === "kredi_bitti" && /Dakikaların duruyor/.test(j.neden || "") && once === sonra, `${j.kod} ${durum(b)} ${once} ${sonra}`);
  j = await hak({ uye: EK, dil: "en" });
  yaz("aynı ileti İngilizce", /minutes are safe/.test(j.neden || ""), j.neden);

  // ---- 6. açık provalar: bütçe dolunca yalnız ödenmemiş olanlar kesilir (dakikada bir bakılır) ----
  await anahtar(50, 100);
  const kapali = (x) => bul(x, "io.durdu")?.kod;
  while (!(kapali(uzun.ucretsiz) && kapali(uzun.kod)) && Date.now() - uzun.kod.t < 126000) await bekle(500);
  await bekle(1500);
  yaz("açık prova kesilir: ücretsiz deneme", kapali(uzun.ucretsiz) === "tavan" && /Ücretsiz/.test(bul(uzun.ucretsiz, "io.durdu").neden || ""), durum(uzun.ucretsiz));
  yaz("açık prova kesilir: erişim kodu", kapali(uzun.kod) === "tavan", durum(uzun.kod));
  yaz("açık prova sürer: üye", !uzun.uye.kapandi && !kapali(uzun.uye), durum(uzun.uye));
  yaz("açık prova sürer: önce ücretsiz hakkını kullanan üye", !uzun.karisik.kapandi && !kapali(uzun.karisik), durum(uzun.karisik));
  for (const x of Object.values(uzun)) await bitir(x);

  // ---- 7. OpenRouter harcamayı söylemezse son bilinen değer geçerli ----
  sureler(1000, { ucretsiz: 400 });
  await anahtar(50, 100);
  await anahtar(50, 100, 1);
  j = await hak({});
  const u = await hak({ uye: PRO });
  yaz("harcama okunamıyor: ücretsiz deneme kapalı kalır, üye girer", j.kod === "ucretsiz_tavan" && u.kod === null, `${j.kod} ${u.kod}`);

  // ---- 8. ödenen süre bütçeden düşmez ----
  sureler(10000, { pro_aylik: 5000, ek: 3000, ucretsiz: 500 });
  const sayfa = await anahtar(50, 100); // ödenmemiş pay %20: 10 $
  j = await hak({});
  k = await kodSor();
  yaz("50 $'ın %80'i ödenmiş: ücretsiz deneme ve kod sürer", j.kod === null && k.servis === true, `${j.kod} ${JSON.stringify(k).slice(0, 120)}`);
  yaz("yönetim sayfası ödenmemiş harcamayı gösterir", /10\.00 USD/.test(sayfa), (sayfa.match(/Ödenmemiş[^<]{0,160}/) || ["yok"])[0]);

  await anahtar(0, 20);
  d1("DELETE FROM gunluk; DELETE FROM gunluk_havuz; SELECT 1");
  await ayar({ kodlar: "TEST01:120:Yerel", gunluk_tavan_sn: 7200 });
  const kalan = sonuc.filter((s) => s.startsWith("KALDI")).length;
  console.log(`\n${sonuc.length - kalan} geçti, ${kalan} kaldı`);
  process.exit(kalan ? 1 : 0);
})().catch((e) => {
  console.error("DENEME HATASI", e);
  process.exit(2);
});
