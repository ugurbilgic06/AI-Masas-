// Koçun hafızası uçtan uca deneme (0.3.1): yerel wrangler dev + sahte model + sahte RevenueCat.
// NODE_PATH=<ws paketinin node_modules'u> node hafiza-deneme.cjs
// Kod yolu (TEST01) ve uygulama yolu (Pro üye) ile: ilk prova, karne ve hedefin saklanması, ikinci provada hafıza,
// kopan bağlantıda iz, 30 dk içinde dönüş, aynı provanın tek kayıt kalması, "beni unut", yeniden hatırla, API, iz temizliği,
// en çok 10 prova, dakika düşümünün sürmesi. 0.3.1: karne yalnız kullanıcı kabul edince saklanır (koç ilk provada sorar;
// "hayır" kapatır, yanıtsızsa karne saklanmaz ama yarım provanın izi tutulur; izin=3 gönderen sayfada sorulmaz).
const WebSocket = require("ws");
const { execFileSync } = require("child_process");
const crypto = require("crypto");
const path = require("path");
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
const kim = (cihaz) => crypto.createHash("sha256").update("hafiza|" + cihaz).digest().subarray(0, 8).toString("hex");
const d1 = (sql) => {
  const cikti = execFileSync(WRANGLER, ["d1", "execute", "DB", "--local", "--json", "--command", sql], { cwd: __dirname, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  const j = JSON.parse(cikti.slice(cikti.indexOf("[")));
  return j[0].results || [];
};
const ayar = async (alanlar) => (await fetch(`${TABAN}/yonetim/ayar?kod=yerel`, { method: "POST", body: new URLSearchParams(alanlar), redirect: "manual" })).status;
const hafizaGet = async (cihaz) => (await fetch(`${TABAN}/api/hafiza?cihaz=${cihaz}`)).json();
const hafizaPost = async (govde) => {
  const r = await fetch(`${TABAN}/api/hafiza`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(govde) });
  return { durum: r.status, j: await r.json().catch(() => null) };
};
let kayitBas = 0;
const yeniKayit = async () => {
  const j = await (await fetch(`${MODEL}/kayit?bas=${kayitBas}`)).json();
  kayitBas = j.n;
  return j.satirlar;
};
const ayarSatiri = (satirlar) => {
  const s = satirlar.filter((x) => x.startsWith("session.update ")).pop();
  return s ? JSON.parse(s.slice("session.update ".length)) : null;
};
const ilkMetin = (satirlar) => (satirlar.find((x) => x.startsWith("metin ")) || "").slice(6);

function baglan({ cihaz, senaryo = "gorusme", devam = 0, uye = "", dil = "tr", izin = null }) {
  const giris = uye ? `uye=${uye}` : "k=TEST01";
  const ws = new WebSocket(`ws://127.0.0.1:8787/api/canli?${giris}&dil=${dil}&senaryo=${senaryo}&cihaz=${cihaz}&platform=web&surum=hafiza-deneme&devam=${devam}${izin != null ? "&izin=" + izin : ""}`);
  const b = { ws, olaylar: [], kapandi: false };
  ws.on("message", (d) => {
    try { b.olaylar.push(JSON.parse(d.toString())); } catch {}
  });
  ws.on("close", () => (b.kapandi = true));
  ws.on("error", () => (b.kapandi = true));
  return b;
}
const gonder = (b, x) => b.ws.readyState === 1 && b.ws.send(JSON.stringify(x));
async function olay(b, tur, ms = 15000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const x = b.olaylar.find((o) => o.type === tur && !o._alindi);
    if (x) {
      x._alindi = true;
      return x;
    }
    await bekle(80);
  }
  return null;
}
const altyazi = (b) => b.olaylar.filter((o) => o.type === "io.altyazi").map((o) => o.d).join("");
// Prova: bağlan, hazır ol, koçun ilk yanıtını bekle. karne=true: karneyi iste, bitir. kopar=true: bitirmeden kopar.
async function prova(secenek, { karne = false, kopar = false, metin = null, beklemeMs = 0 } = {}) {
  await yeniKayit();
  const b = baglan(secenek);
  const hazir = await olay(b, "io.hazir");
  if (!hazir) {
    const durdu = b.olaylar.find((o) => o.type === "io.durdu");
    return { b, hazir: null, durdu, satirlar: await yeniKayit() };
  }
  await olay(b, "response.done");
  if (metin) {
    gonder(b, { type: "metin", d: metin });
    await olay(b, "response.done", 8000);
    await olay(b, "response.done", 8000); // araç sonrası onay yanıtı
  }
  if (beklemeMs) await bekle(beklemeMs);
  let k = null;
  if (karne) {
    gonder(b, { type: "karne" });
    k = await olay(b, "io.karne");
    await olay(b, "response.done", 8000);
  }
  if (kopar) b.ws.terminate();
  else gonder(b, { type: "bitir" });
  const t0 = Date.now();
  while (!b.kapandi && Date.now() - t0 < 5000) await bekle(50);
  await bekle(1500); // sunucu kaydı yazsın, merkez oturumu kapatsın
  return { b, hazir, karne: k, satirlar: await yeniKayit() };
}

(async () => {
  console.log(await ayar({ uygulama_acik: "1", satis_acik: "1", kodlar: "TEST01:120:Yerel", rc_ios: "appl_yerel", ucretsiz_sn: "300" }));
  const A = "hafiza-cihaz-" + crypto.randomBytes(6).toString("hex");

  // A0) ilk prova, kullanıcı izin sorusuna yanıt vermiyor: karne ekranda, hafızaya girmez
  let p = await prova({ cihaz: A }, { karne: true });
  let au = ayarSatiri(p.satirlar);
  yaz("ilk provada talimatta hafıza yok", au && !au.hafiza, au ? `talimat ${au.talimat_uzunluk} kr, araçlar ${au.araclar.join(",")}` : "session.update yok");
  yaz("hafiza aracı modele tanıtılıyor", au && au.araclar.includes("hafiza"));
  yaz("ilk provada koç not tutmak için izin soruyor", /prova notlarını \(karne ve alıştırma; görüntü ve ses değil\) saklamanı ister mi/.test(ilkMetin(p.satirlar)), ilkMetin(p.satirlar).slice(0, 90));
  yaz("izin sorusu provayı başlatmıyor, yanıt bekliyor", /provayı başlatma ve başka soru sorma; kullanıcının yanıtını bekle/.test(ilkMetin(p.satirlar)));
  yaz("talimatta not tutma izni bölümü var", au && au.izin_notu && !au.hafiza);
  yaz("karne geldi", !!(p.karne && p.karne.karne && p.karne.karne.ozet));
  let g = await hafizaGet(A);
  let satir = d1(`SELECT karne, hedef, iz FROM hafiza WHERE kim = '${kim(A)}'`);
  yaz("yanıtsız provada karne ve hedef saklanmadı", g.ok && g.provalar.length === 0 && g.izin === null && satir.every((x) => x.karne === null && x.hedef === null && x.iz === null), JSON.stringify(satir));
  yaz("yanıtsız provada kabul kaydı yok", d1(`SELECT COUNT(*) AS n FROM hafiza_izin WHERE kim = '${kim(A)}'`)[0].n === 0);

  // A) ikinci prova: yine sorar, kullanıcı "evet" der; kabul kaydı, karne ve hedef saklanır
  p = await prova({ cihaz: A }, { metin: "Evet, sakla.", karne: true });
  yaz("yanıtsız kalan telefonda koç yine soruyor", /saklamanı ister mi/.test(ilkMetin(p.satirlar)));
  const evetCikti = p.satirlar.find((x) => x.startsWith("arac_cikti ")) || "";
  yaz("evet: hafiza aracı hatırlamayı açtı", /hatirlama_acik/.test(evetCikti), evetCikti.slice(0, 80));
  yaz("evet: koç hatırlayacağını söyledi", /seni hatırlayacağım/.test(altyazi(p.b)), altyazi(p.b).slice(0, 80));
  const izinSatiri = d1(`SELECT kaynak, zaman FROM hafiza_izin WHERE kim = '${kim(A)}'`);
  yaz("kabul kaydı (ses) yazıldı", izinSatiri.length === 1 && izinSatiri[0].kaynak === "ses", JSON.stringify(izinSatiri));
  g = await hafizaGet(A);
  yaz("karne ve hedef hafızada", g.ok && g.provalar.length === 1 && g.provalar[0].karne.ozet && g.provalar[0].hedef === "Ocak başında iş görüşmesi" && !g.kapali, JSON.stringify(g).slice(0, 160));
  satir = d1(`SELECT iz, iz_bitis, sure_sn, senaryo FROM hafiza WHERE kim = '${kim(A)}' AND karne IS NOT NULL`);
  yaz("karnesi çıkan provanın izi yok", satir.length === 1 && satir[0].iz === null && satir[0].iz_bitis === null, JSON.stringify(satir));
  yaz("API kabul tarihini veriyor", g.izin === izinSatiri[0].zaman);

  // B) ikinci prova: hafıza talimatta, açılış hafızalı
  p = await prova({ cihaz: A }, { karne: false });
  au = ayarSatiri(p.satirlar);
  yaz("ikinci provada son karne ve hedef talimatta", au && au.hafiza && au.son_karne && au.hedef && !au.yarim, au ? au.hafiza_metin.slice(0, 220).replace(/\n/g, " / ") : "");
  yaz("açılış geçen seferi hatırlatıyor", /daha önce prova yaptı/.test(ilkMetin(p.satirlar)), ilkMetin(p.satirlar).slice(0, 70));
  yaz("hafıza metni kısa", au && au.hafiza_metin.length < 900, `${au && au.hafiza_metin.length} kr`);

  // C) sunum provası kopuyor; yeniden bağlanma (devam=1) izi alır
  p = await prova({ cihaz: A, senaryo: "sunum" }, { kopar: true });
  satir = d1(`SELECT zaman, iz, iz_bitis FROM hafiza WHERE kim = '${kim(A)}' AND senaryo = 'sunum'`);
  const iz = satir.length ? JSON.parse(satir[0].iz || "[]") : [];
  yaz("kopan provanın izi yazıldı (koçun sözü, 30 dk)", satir.length === 1 && iz.length >= 1 && /Telefonu göz hizasına/.test(iz[iz.length - 1].m) && satir[0].iz_bitis > Date.now() + 25 * 60e3, JSON.stringify(iz).slice(0, 120));
  const sunumZaman = satir.length ? satir[0].zaman : 0;
  p = await prova({ cihaz: A, senaryo: "sunum", devam: 1 }, { kopar: true });
  au = ayarSatiri(p.satirlar);
  yaz("yeniden bağlanmada iz talimatta", au && au.yarim && /Dedin ki: "Merhaba! Telefonu göz hizasına/.test(au.hafiza_metin), au ? au.hafiza_metin.slice(au.hafiza_metin.indexOf("Yarım"), au.hafiza_metin.indexOf("Yarım") + 160).replace(/\n/g, " / ") : "");
  yaz("yeniden bağlanma komutu selamlamasız", /Bağlantı yenilendi\. Selamlama yapma; kaldığın yerden/.test(ilkMetin(p.satirlar)), ilkMetin(p.satirlar).slice(0, 70));

  // D) 30 dk içinde yeni prova (devam=0), aynı senaryo: kaldığı yerden
  p = await prova({ cihaz: A, senaryo: "sunum" }, { karne: true });
  au = ayarSatiri(p.satirlar);
  yaz("dönüşte koç kaldığı yerden sürüyor", /yarıda kalan bu provaya geri döndü/.test(ilkMetin(p.satirlar)) && au && au.yarim, ilkMetin(p.satirlar).slice(0, 80));
  satir = d1(`SELECT zaman, iz, karne, sure_sn FROM hafiza WHERE kim = '${kim(A)}' AND senaryo = 'sunum'`);
  yaz("kopan ve dönülen prova tek kayıt, karneyle izi silindi", satir.length === 1 && satir[0].zaman === sunumZaman && satir[0].karne && satir[0].iz === null && satir[0].sure_sn >= 3, JSON.stringify(satir.map((x) => ({ zaman: x.zaman === sunumZaman, iz: x.iz, sure: x.sure_sn }))));

  // E) başka senaryo: yarım iz yok, önceki karneler var
  p = await prova({ cihaz: A, senaryo: "tanisma" }, { kopar: true });
  au = ayarSatiri(p.satirlar);
  yaz("başka senaryoda yarım iz kullanılmıyor", au && au.hafiza && !au.yarim && /daha önce prova yaptı/.test(ilkMetin(p.satirlar)), `yarim=${au && au.yarim}`);
  // gorusme senaryosunun B'den kalan izi var mı (B karnesiz bitirildi): aynı senaryoya dönüş
  p = await prova({ cihaz: A, senaryo: "gorusme" }, { kopar: true });
  yaz("bitir'le karnesiz kapanan provaya da dönülebiliyor", /geri döndü/.test(ilkMetin(p.satirlar)), ilkMetin(p.satirlar).slice(0, 60));

  // F) iz temizliği: süresi geçen iz zamanlanmış işte silinir
  d1(`UPDATE hafiza SET iz_bitis = ${Date.now() - 1000} WHERE kim = '${kim(A)}' AND iz IS NOT NULL`);
  await fetch(`${TABAN}/__scheduled?cron=*+*+*+*+*`);
  await bekle(1500);
  satir = d1(`SELECT COUNT(*) AS n FROM hafiza WHERE kim = '${kim(A)}' AND iz IS NOT NULL`);
  yaz("süresi geçen iz siliniyor", satir[0].n === 0, `kalan iz ${satir[0].n}`);

  // G) "beni unut": araç siler ve kapatır, koç sonucu söyler; kapalıyken hafıza yok ve kayıt tutulmuz
  p = await prova({ cihaz: A }, { metin: "Kullanıcı diyor ki: beni unut" });
  const cikti = p.satirlar.find((x) => x.startsWith("arac_cikti ")) || "";
  yaz("beni unut aracı silip kapattı", /silindi_ve_kapandi/.test(cikti), cikti.slice(0, 80));
  yaz("koç silindiğini söyledi", /hafızamı sildim/.test(altyazi(p.b)), altyazi(p.b).slice(-60));
  g = await hafizaGet(A);
  yaz("hafıza boş ve kapalı", g.ok && g.kapali && g.provalar.length === 0 && d1(`SELECT COUNT(*) AS n FROM hafiza WHERE kim = '${kim(A)}'`)[0].n === 0, JSON.stringify(g));
  yaz("beni unut kabul kaydını da sildi", d1(`SELECT COUNT(*) AS n FROM hafiza_izin WHERE kim = '${kim(A)}'`)[0].n === 0);
  p = await prova({ cihaz: A }, { karne: true });
  au = ayarSatiri(p.satirlar);
  yaz("kapalıyken talimatta hafıza yok, olağan açılış", au && !au.hafiza && /Prova başladı\. Kullanıcıyı tek kısa/.test(ilkMetin(p.satirlar)));
  yaz("kapalıyken karne saklanmadı", d1(`SELECT COUNT(*) AS n FROM hafiza WHERE kim = '${kim(A)}'`)[0].n === 0);
  p = await prova({ cihaz: A }, { metin: "Kullanıcı diyor ki: beni yine hatırla", karne: true });
  yaz("yeniden hatırla aracı açtı, karne saklandı", /hatirlama_acik/.test(p.satirlar.join("\n")) && (await hafizaGet(A)).provalar.length === 1);
  yaz("yeniden hatırla kabul kaydı yazdı", d1(`SELECT kaynak FROM hafiza_izin WHERE kim = '${kim(A)}'`).map((x) => x.kaynak).join() === "ses");

  // H) API: sil, kapat, aç, hatalı istekler
  let r = await hafizaPost({ cihaz: A, islem: "sil" });
  g = await hafizaGet(A);
  yaz("API sil: kayıtlar silindi, hafıza açık", r.durum === 200 && g.provalar.length === 0 && !g.kapali);
  r = await hafizaPost({ cihaz: A, islem: "kapat" });
  yaz("API kapat", r.durum === 200 && (await hafizaGet(A)).kapali);
  r = await hafizaPost({ cihaz: A, islem: "ac" });
  g = await hafizaGet(A);
  yaz("API aç (kabul kaydı: uygulama)", r.durum === 200 && !g.kapali && g.izin > 0 && d1(`SELECT kaynak FROM hafiza_izin WHERE kim = '${kim(A)}'`)[0].kaynak === "uygulama");
  // Sosyal verilerini silen kullanıcı: karne, kabul ve "beni unut" işareti birlikte gider, bir sonraki prova baştan sorar
  const kayitSay = (c) => ["hafiza", "hafiza_izin", "hafiza_kapali"].map((x) => d1(`SELECT COUNT(*) AS n FROM ${x} WHERE kim = '${kim(c)}'`)[0].n).join();
  const S = "hafiza-cihaz-" + crypto.randomBytes(6).toString("hex");
  await prova({ cihaz: S, izin: 3 }, { karne: true });
  await hafizaPost({ cihaz: S, islem: "ac" });
  const dolu = kayitSay(S);
  r = await hafizaPost({ cihaz: S, islem: "sifirla" });
  g = await hafizaGet(S);
  yaz("API sıfırla: karne ve kabul silindi, hafıza kapalı da değil", dolu === "1,1,0" && r.durum === 200 && kayitSay(S) === "0,0,0" && !g.kapali && g.izin === null && g.provalar.length === 0, `${dolu} → ${kayitSay(S)}`);
  await hafizaPost({ cihaz: S, islem: "kapat" });
  await hafizaPost({ cihaz: S, islem: "sifirla" });
  yaz("API sıfırla: \"beni unut\" işareti de gitti", kayitSay(S) === "0,0,0" && !(await hafizaGet(S)).kapali);
  p = await prova({ cihaz: S }, { kopar: true });
  yaz("sıfırlanan telefonda koç izni baştan soruyor", /saklamanı ister mi/.test(ilkMetin(p.satirlar)), ilkMetin(p.satirlar).slice(0, 70));
  yaz("API sıfırla başka telefona dokunmuyor", (await hafizaGet(A)).izin > 0);
  yaz("API hatalı cihaz 400", (await fetch(`${TABAN}/api/hafiza?cihaz=x`)).status === 400);
  yaz("API hatalı işlem 400", (await hafizaPost({ cihaz: A, islem: "uc" })).durum === 400);
  const capr = await fetch(`${TABAN}/api/hafiza?cihaz=${A}`, { headers: { Origin: "capacitor://localhost" } });
  yaz("API uygulama kökenine CORS", capr.headers.get("access-control-allow-origin") === "capacitor://localhost");
  // Yerelde (127.0.0.1) köken denetimi gevşek (bildir ile aynı kural); canlıda yabancı köken 403 alır. Burada CORS izni verilmediğine bakılır.
  yaz("API yabancı kökene CORS izni yok", !(await fetch(`${TABAN}/api/hafiza?cihaz=${A}`, { headers: { Origin: "https://kotu.example" } })).headers.get("access-control-allow-origin"));

  // I) en çok 10 prova
  const B = "hafiza-cihaz-" + crypto.randomBytes(6).toString("hex");
  const eskiKarne = JSON.stringify({ ozet: "Eski prova.", iyi: ["a"], gelistir: ["b"], alistirma: "c" }).replace(/'/g, "''");
  const t = Date.now() - 20 * 86400e3;
  const t0B = t;
  d1(`INSERT INTO hafiza_izin (kim, zaman, kaynak) VALUES ('${kim(B)}', ${t0B}, 'ses')`);
  d1(`INSERT INTO hafiza (kim, zaman, son, parca, dil, senaryo, sure_sn, karne) VALUES ${Array.from({ length: 11 }, (_, i) => `('${kim(B)}', ${t + i * 3600e3}, ${t + i * 3600e3}, ${t + i * 3600e3}, 'tr', 'gorusme', 60, '${eskiKarne}')`).join(",")}`);
  p = await prova({ cihaz: B }, { karne: true });
  const n = d1(`SELECT COUNT(*) AS n, MIN(zaman) AS en_eski FROM hafiza WHERE kim = '${kim(B)}'`)[0];
  yaz("en çok son 10 prova tutuluyor", n.n === 10 && n.en_eski === t + 2 * 3600e3, JSON.stringify(n));
  au = ayarSatiri(p.satirlar);
  yaz("çok provada da hafıza metni kısa", au && au.hafiza && au.hafiza_metin.length < 900, `${au && au.hafiza_metin.length} kr, "${au && au.hafiza_metin.split("\n")[1]}"`);

  // J) uygulama yolu (Pro üye): hafıza çalışıyor, dakika düşümü sürüyor
  const C = "hafiza-cihaz-" + crypto.randomBytes(6).toString("hex");
  const hak = async () => (await fetch(`${TABAN}/api/hak?cihaz=${C}&uye=test-pro-aylik-0001&platform=ios&dil=tr`)).json();
  const once = await hak();
  p = await prova({ cihaz: C, uye: "test-pro-aylik-0001" }, { metin: "Evet", karne: true, beklemeMs: 4000 });
  const sonra = await hak();
  yaz("uygulama yolunda prova açıldı", !!p.hazir, p.durdu ? JSON.stringify(p.durdu) : "");
  yaz("dakika düşümü sürüyor", once.toplam_kalan_sn - sonra.toplam_kalan_sn >= 4, `${once.toplam_kalan_sn}→${sonra.toplam_kalan_sn}`);
  yaz("uygulama yolunda karne hafızada", (await hafizaGet(C)).provalar.length === 1);

  // K) İngilizce talimat
  p = await prova({ cihaz: C, uye: "test-pro-aylik-0001", dil: "en" }, { kopar: true });
  au = ayarSatiri(p.satirlar);
  yaz("İngilizce hafıza metni", au && /^Memory \(from earlier practice/.test(au.hafiza_metin) && /Last report card:/.test(au.hafiza_metin), au ? au.hafiza_metin.slice(0, 90) : "");
  yaz("İngilizce açılış hafızalı", /has practiced on this phone before/.test(ilkMetin(p.satirlar)));
  const G = "hafiza-cihaz-" + crypto.randomBytes(6).toString("hex");
  p = await prova({ cihaz: G, uye: "test-pro-aylik-0001", dil: "en" }, { kopar: true });
  au = ayarSatiri(p.satirlar);
  yaz("İngilizce izin sorusu ve bölümü", /ask only this: would they like you to keep their practice notes/.test(ilkMetin(p.satirlar)) && au && au.izin_notu);

  // M) "hayır": kapanır, karne saklanmaz, bir daha sorulmaz
  const D = "hafiza-cihaz-" + crypto.randomBytes(6).toString("hex");
  p = await prova({ cihaz: D }, { metin: "Hayır, saklama.", karne: true });
  const hayirCikti = p.satirlar.find((x) => x.startsWith("arac_cikti ")) || "";
  yaz("hayır: araç kapattı", /silindi_ve_kapandi/.test(hayirCikti), hayirCikti.slice(0, 60));
  g = await hafizaGet(D);
  yaz("hayır: karne saklanmadı, hafıza kapalı", g.kapali && g.provalar.length === 0 && d1(`SELECT COUNT(*) AS n FROM hafiza WHERE kim = '${kim(D)}'`)[0].n === 0);
  p = await prova({ cihaz: D }, { kopar: true });
  yaz("hayır diyene bir daha sorulmuyor", /Prova başladı\. Kullanıcıyı tek kısa cümleyle selamla\. Telefonu/.test(ilkMetin(p.satirlar)), ilkMetin(p.satirlar).slice(0, 70));
  yaz("hayır diyenin kopan provası iz bırakmıyor", d1(`SELECT COUNT(*) AS n FROM hafiza WHERE kim = '${kim(D)}'`)[0].n === 0);

  // N) izin ekranı hafızayı anlatan sayfa (izin=3): sorulmaz, karne saklanır
  const E = "hafiza-cihaz-" + crypto.randomBytes(6).toString("hex");
  p = await prova({ cihaz: E, izin: 3 }, { karne: true });
  yaz("izin=3: koç sormuyor, olağan açılış", /Prova başladı\. Kullanıcıyı tek kısa cümleyle selamla\. Telefonu/.test(ilkMetin(p.satirlar)) && !(ayarSatiri(p.satirlar) || {}).izin_notu, ilkMetin(p.satirlar).slice(0, 70));
  yaz("izin=3: karne saklandı", (await hafizaGet(E)).provalar.length === 1);
  p = await prova({ cihaz: E, izin: 2 }, { kopar: true });
  yaz("izin=2 sayfası, önceden kabulsüz: hafıza okunmuyor ve soruluyor", /saklamanı ister mi/.test(ilkMetin(p.satirlar)) && !(ayarSatiri(p.satirlar) || {}).son_karne);

  // O) kabulsüz telefonda kopan prova: iz tutulur, yeniden bağlanmada ve dönüşte kullanılır, soru tekrarlanmaz
  const F = "hafiza-cihaz-" + crypto.randomBytes(6).toString("hex");
  p = await prova({ cihaz: F, senaryo: "satis" }, { kopar: true });
  satir = d1(`SELECT iz, karne FROM hafiza WHERE kim = '${kim(F)}'`);
  yaz("kabulsüz telefonda kopan provanın izi tutuldu", satir.length === 1 && satir[0].iz && !satir[0].karne, JSON.stringify(satir).slice(0, 100));
  p = await prova({ cihaz: F, senaryo: "satis", devam: 1 }, { kopar: true });
  au = ayarSatiri(p.satirlar);
  yaz("kabulsüz telefonda yeniden bağlanma izi alıyor, sormuyor", au && au.yarim && /Bağlantı yenilendi/.test(ilkMetin(p.satirlar)) && !au.izin_notu);
  p = await prova({ cihaz: F, senaryo: "satis" }, { karne: true });
  yaz("kabulsüz telefonda 30 dk içinde dönüş kaldığı yerden, soru yok", /geri döndü/.test(ilkMetin(p.satirlar)) && !/saklamanı ister mi/.test(ilkMetin(p.satirlar)));
  satir = d1(`SELECT iz, karne FROM hafiza WHERE kim = '${kim(F)}'`);
  yaz("kabulsüz telefonda karneyle iz silindi, karne saklanmadı", satir.length === 1 && satir[0].iz === null && satir[0].karne === null, JSON.stringify(satir));
  await bekle(500);
  d1(`UPDATE hafiza SET son = ${Date.now() - 10 * 60e3} WHERE kim = '${kim(F)}'`);
  // dakika 11 temizliği yerelde zamanla tetiklenmez; aynı sorguyu çalıştırıp sonucunu doğrula
  d1(`DELETE FROM hafiza WHERE karne IS NULL AND iz IS NULL AND son < ${Date.now() - 5 * 60e3}`);
  yaz("izsiz ve karnesiz kayıt temizlikte gidiyor", d1(`SELECT COUNT(*) AS n FROM hafiza WHERE kim = '${kim(F)}'`)[0].n === 0);

  // P) güvence: koç aracı çağırmadan "sildim" derse sunucu siler; "söylemeyi unuttum" silmez
  const H = "hafiza-cihaz-" + crypto.randomBytes(6).toString("hex");
  await prova({ cihaz: H, izin: 3 }, { karne: true });
  p = await prova({ cihaz: H, izin: 3 }, { metin: "Kullanıcı diyor ki: unutkan" });
  yaz("güvence: \"söylemeyi unuttum\" hafızayı silmiyor", (await hafizaGet(H)).provalar.length === 1 && !(await hafizaGet(H)).kapali);
  p = await prova({ cihaz: H, izin: 3 }, { metin: "Kullanıcı diyor ki: araçsız unut" });
  g = await hafizaGet(H);
  const olayH = d1(`SELECT olay FROM oturum WHERE cihaz = '${H.slice(0, 12)}' ORDER BY basla DESC LIMIT 1`)[0];
  yaz("güvence: araçsız \"sildim\" sonrası hafıza silindi ve kapandı", g.kapali && g.provalar.length === 0 && d1(`SELECT COUNT(*) AS n FROM hafiza WHERE kim = '${kim(H)}'`)[0].n === 0, JSON.stringify(g));
  yaz("güvence oturum kaydında", olayH && /hafiza_kapat_guvence/.test(olayH.olay), olayH ? olayH.olay.slice(0, 80) : "");

  // L) yönetim sayfası
  const yon = await (await fetch(`${TABAN}/yonetim?kod=yerel`)).text();
  yaz("yönetim sayfasında hafıza satırı", /Koçun hafızası<\/h2><p>\d+ telefon, \d+ kabul/.test(yon), (yon.match(/Koçun hafızası<\/h2><p>[^<]*/) || [""])[0]);

  const kalan = sonuc.filter((x) => x.startsWith("KALDI")).length;
  console.log(`\n${sonuc.length - kalan}/${sonuc.length} geçti`);
  process.exit(kalan ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(2);
});
