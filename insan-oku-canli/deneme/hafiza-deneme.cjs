// Koçun hafızası uçtan uca deneme (0.3.0): yerel wrangler dev + sahte model + sahte RevenueCat.
// NODE_PATH=<ws paketinin node_modules'u> node hafiza-deneme.cjs
// Kod yolu (TEST01) ve uygulama yolu (Pro üye) ile: ilk prova, karne ve hedefin saklanması, ikinci provada hafıza,
// kopan bağlantıda iz, 30 dk içinde dönüş, aynı provanın tek kayıt kalması, "beni unut", yeniden hatırla, API, iz temizliği,
// en çok 10 prova, dakika düşümünün sürmesi.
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

function baglan({ cihaz, senaryo = "gorusme", devam = 0, uye = "", dil = "tr" }) {
  const giris = uye ? `uye=${uye}` : "k=TEST01";
  const ws = new WebSocket(`ws://127.0.0.1:8787/api/canli?${giris}&dil=${dil}&senaryo=${senaryo}&cihaz=${cihaz}&platform=web&surum=hafiza-deneme&devam=${devam}`);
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

  // A) ilk prova: hafıza yok, K.ilk; karne ve hedef saklanır
  let p = await prova({ cihaz: A }, { karne: true });
  let au = ayarSatiri(p.satirlar);
  yaz("ilk provada talimatta hafıza yok", au && !au.hafiza, au ? `talimat ${au.talimat_uzunluk} kr, araçlar ${au.araclar.join(",")}` : "session.update yok");
  yaz("hafiza aracı modele tanıtılıyor", au && au.araclar.includes("hafiza"));
  yaz("ilk komut olağan selamlama", /Prova başladı\. Kullanıcıyı tek kısa/.test(ilkMetin(p.satirlar)), ilkMetin(p.satirlar).slice(0, 60));
  yaz("karne geldi", !!(p.karne && p.karne.karne && p.karne.karne.ozet));
  let g = await hafizaGet(A);
  yaz("karne ve hedef hafızada", g.ok && g.provalar.length === 1 && g.provalar[0].karne.ozet && g.provalar[0].hedef === "Ocak başında iş görüşmesi" && !g.kapali, JSON.stringify(g).slice(0, 160));
  let satir = d1(`SELECT iz, iz_bitis, sure_sn, senaryo FROM hafiza WHERE kim = '${kim(A)}'`);
  yaz("karnesi çıkan provanın izi yok", satir.length === 1 && satir[0].iz === null && satir[0].iz_bitis === null, JSON.stringify(satir));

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
  p = await prova({ cihaz: A }, { karne: true });
  au = ayarSatiri(p.satirlar);
  yaz("kapalıyken talimatta hafıza yok, olağan açılış", au && !au.hafiza && /Prova başladı\. Kullanıcıyı tek kısa/.test(ilkMetin(p.satirlar)));
  yaz("kapalıyken karne saklanmadı", d1(`SELECT COUNT(*) AS n FROM hafiza WHERE kim = '${kim(A)}'`)[0].n === 0);
  p = await prova({ cihaz: A }, { metin: "Kullanıcı diyor ki: beni yine hatırla", karne: true });
  yaz("yeniden hatırla aracı açtı, karne saklandı", /hatirlama_acik/.test(p.satirlar.join("\n")) && (await hafizaGet(A)).provalar.length === 1);

  // H) API: sil, kapat, aç, hatalı istekler
  let r = await hafizaPost({ cihaz: A, islem: "sil" });
  g = await hafizaGet(A);
  yaz("API sil: kayıtlar silindi, hafıza açık", r.durum === 200 && g.provalar.length === 0 && !g.kapali);
  r = await hafizaPost({ cihaz: A, islem: "kapat" });
  yaz("API kapat", r.durum === 200 && (await hafizaGet(A)).kapali);
  r = await hafizaPost({ cihaz: A, islem: "ac" });
  yaz("API aç", r.durum === 200 && !(await hafizaGet(A)).kapali);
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
  p = await prova({ cihaz: C, uye: "test-pro-aylik-0001" }, { karne: true, beklemeMs: 4000 });
  const sonra = await hak();
  yaz("uygulama yolunda prova açıldı", !!p.hazir, p.durdu ? JSON.stringify(p.durdu) : "");
  yaz("dakika düşümü sürüyor", once.toplam_kalan_sn - sonra.toplam_kalan_sn >= 4, `${once.toplam_kalan_sn}→${sonra.toplam_kalan_sn}`);
  yaz("uygulama yolunda karne hafızada", (await hafizaGet(C)).provalar.length === 1);

  // K) İngilizce talimat
  p = await prova({ cihaz: C, uye: "test-pro-aylik-0001", dil: "en" }, { kopar: true });
  au = ayarSatiri(p.satirlar);
  yaz("İngilizce hafıza metni", au && /^Memory \(from earlier practice/.test(au.hafiza_metin) && /Last report card:/.test(au.hafiza_metin), au ? au.hafiza_metin.slice(0, 90) : "");
  yaz("İngilizce açılış hafızalı", /has practiced on this phone before/.test(ilkMetin(p.satirlar)));

  // L) yönetim sayfası
  const yon = await (await fetch(`${TABAN}/yonetim?kod=yerel`)).text();
  yaz("yönetim sayfasında hafıza satırı", /Koçun hafızası<\/h2><p>\d+ telefon/.test(yon), (yon.match(/Koçun hafızası<\/h2><p>[^<]*/) || [""])[0]);

  const kalan = sonuc.filter((x) => x.startsWith("KALDI")).length;
  console.log(`\n${sonuc.length - kalan}/${sonuc.length} geçti`);
  process.exit(kalan ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(2);
});
