// Enstrüman sunucusu yerel denemesi (tarayıcısız): katalog, tanıtım sayfası, canlı ders döngüsü (dinle → telefon raporu →
// alıştırma geçişi), tanış sohbeti, serbest ders, geçersiz cihaz ve yönetim sayfası.
// Önce: enstruman/deneme/baslat.sh. Çalıştırma: node enstruman/deneme/sunucu-deneme.mjs
import { createRequire } from "node:module";
const D = process.env.ENSTRUMAN_DENEME || "/tmp/enstruman-deneme";
const require = createRequire(D + "/package.json");
const { sesOku } = await import("./ses-araclari.mjs");
const WebSocket = require("ws");
const YEREL = "http://127.0.0.1:8787";
const MODEL = "http://127.0.0.1:8790";
const KOD = "yerel-test-kodu-1234";
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const sonuc = [];
const not = (ad, ok, ek = "") => {
  sonuc.push({ ad, ok });
  console.log(ok ? "GEÇTİ" : "KALDI", "·", ad, ek ? `· ${ek}` : "");
};
const al = (yol) => fetch(YEREL + yol).then(async (r) => ({ durum: r.status, metin: await r.text() }));
const rastgeleCihaz = () => "deneme-" + Math.random().toString(36).slice(2, 12) + Math.random().toString(36).slice(2, 12);

function ders(params) {
  const ws = new WebSocket(`ws://127.0.0.1:8787/api/canli?${new URLSearchParams(params)}`, { headers: { Origin: "capacitor://localhost" } });
  const gelen = [];
  const bekleyen = [];
  let ses = 0; // gelen ses parçası; kendisi saklanmaz
  ws.on("message", (v) => {
    let x;
    try { x = JSON.parse(v.toString()); } catch { return; }
    if (x.type === "response.output_audio.delta") return void ses++;
    gelen.push(x);
    for (const b of [...bekleyen]) if (b.kosul(x)) { bekleyen.splice(bekleyen.indexOf(b), 1); b.coz(x); }
  });
  const bekleOlay = (kosul, ms = 8000, etiket = "") =>
    new Promise((coz, red) => {
      const var_ = gelen.find(kosul);
      if (var_) return coz(var_);
      const t = setTimeout(() => red(new Error("zaman aşımı: " + etiket)), ms);
      bekleyen.push({ kosul, coz: (x) => { clearTimeout(t); coz(x); } });
    });
  const gonder = (x) => ws.send(JSON.stringify(x));
  const acildi = new Promise((c, r) => { ws.on("open", c); ws.on("error", r); });
  return { ws, gelen, bekleOlay, gonder, acildi, temizle: () => gelen.splice(0), ses: () => ses };
}

// 1) Sağlık, katalog, tanıtım sayfası
{
  const s = await al("/api/saglik");
  not("sağlık", s.durum === 200 && /"ok":true/.test(s.metin), s.metin.slice(0, 80));
  const k = await al("/api/katalog");
  let j = {};
  try { j = JSON.parse(k.metin); } catch {}
  const en = j.enstrumanlar?.enstrumanlar?.length || 0, de = j.dersler?.dersler?.length || 0;
  not("katalog", k.durum === 200 && en >= 120 && de === 36, `${en} enstrüman, ${de} ders`);
  const t = await al("/");
  not("tanıtım sayfası", t.durum === 200 && /<html/i.test(t.metin), `${t.durum}, ${t.metin.length} bayt`);
  const y = await al(`/yonetim?kod=${KOD}`);
  not("yönetim sayfası", y.durum === 200 && /Ayarlar|ayar/i.test(y.metin), `${y.durum}`);
  const yk = await al(`/yonetim?kod=yanlis`);
  not("yönetim yanlış kod", yk.durum === 401 || yk.durum === 403 || yk.durum === 404, `${yk.durum}`);
}

// 2) Canlı ders: gitar-1, 4. alıştırma (nota). Hoca "dinle" der, kötü rapor → yeniden dinle, iyi rapor → sonraki alıştırma.
{
  const d = ders({ cihaz: rastgeleCihaz(), enstruman: "gitar", ders: "gitar-1", adim: "3", platform: "android", dil: "tr" });
  await d.acildi;
  try {
    const h = await d.bekleOlay((x) => x.type === "hoca.hazir", 10000, "hazır");
    not("canlı: hazır", h.ders === "gitar-1" && h.adim === 3, `kalan ${h.kalan_sn} sn, model ${h.model}`);
    const dn = await d.bekleOlay((x) => x.type === "hoca.arac" && x.ad === "dinle", 10000, "dinle");
    not("canlı: hoca dinle dedi", !!dn, `tempo ${dn.tempo}`);
    d.gonder({ type: "dinleme_basladi" });
    await bekle(1500);
    d.temizle();
    d.gonder({ type: "rapor", metin: "Hedef 6 nota, tempo 60. Mi2 doğru; La2 yerine yarım ses pes çalındı (−96 sent); Re3 doğru; Sol3 doğru; Si3 doğru; Mi4 eksik (algılanmadı). Doğruluk 4/6." });
    const ra = await d.bekleOlay((x) => x.type === "hoca.rapor_alindi", 5000, "rapor alındı");
    not("canlı: rapor alındı", !!ra);
    const alt = await d.bekleOlay((x) => x.type === "hoca.altyazi" && /pes/.test(x.d || ""), 8000, "düzeltme altyazısı").catch(() => null);
    const dn2 = await d.bekleOlay((x) => x.type === "hoca.arac" && x.ad === "dinle", 8000, "yeniden dinle").catch(() => null);
    not("canlı: kötü raporda düzeltme ve yeniden dinle", !!dn2, alt ? "altyazı var" : "altyazı yok");
    d.gonder({ type: "dinleme_basladi" });
    await bekle(1500);
    d.temizle();
    d.gonder({ type: "rapor", metin: "Hedef 6 nota, tempo 60. Mi2 doğru; La2 doğru; Re3 doğru; Sol3 doğru; Si3 doğru; Mi4 doğru. Doğruluk 6/6. Zamanlama: ortalama 35 ms, düzenli." });
    const ad = await d.bekleOlay((x) => x.type === "hoca.arac" && x.ad === "adim", 8000, "sonraki alıştırma").catch(() => null);
    not("canlı: iyi raporda sonraki alıştırma", ad && ad.n === 4, ad ? `n=${ad.n}` : "gelmedi");
    const iz = d.gelen.filter((x) => x.type === "hoca.iz").map((x) => x.satir);
    not("canlı: konuşma izi", iz.length >= 1, JSON.stringify(iz.slice(-2)).slice(0, 160));
    d.gonder({ type: "bitir" });
    await bekle(800);
  } catch (e) {
    not("canlı ders", false, e.message);
  }
  d.ws.close();
}

// 3) Son alıştırmada iyi rapor → ders bitti
{
  const d = ders({ cihaz: rastgeleCihaz(), enstruman: "ukulele", ders: "ukulele-2", adim: "1", platform: "ios", dil: "tr" });
  await d.acildi;
  try {
    await d.bekleOlay((x) => x.type === "hoca.hazir", 10000, "hazır");
    await d.bekleOlay((x) => x.type === "hoca.arac" && x.ad === "dinle", 10000, "dinle");
    d.gonder({ type: "adim", n: 2 });
    await bekle(800);
    d.temizle();
    d.gonder({ type: "rapor", metin: "Serbest çalma: Do akoru 60 saniye, bütün teller net, tempo düzenli." });
    const b = await d.bekleOlay((x) => x.type === "hoca.arac" && x.ad === "ders_bitti", 8000, "ders bitti").catch(() => null);
    not("son alıştırmada ders bitti", !!b);
  } catch (e) {
    not("ders bitti", false, e.message);
  }
  d.ws.close();
}

// 4) Tanış sohbeti (erhu) ve bilinmeyen dersle serbest (keman)
for (const [enst, dersId, beklenen] of [["erhu", "tanis-erhu", "tanışma sohbeti"], ["keman", "keman-99", null]]) {
  const d = ders({ cihaz: rastgeleCihaz(), enstruman: enst, ders: dersId, platform: "android" });
  await d.acildi;
  try {
    const h = await d.bekleOlay((x) => x.type === "hoca.hazir", 10000, "hazır");
    await bekle(1200);
    const g = await fetch(MODEL + "/gunluk").then((r) => r.text());
    const son = g.split("\n").filter((s) => s.includes("session.update")).pop() || "";
    not(`${enst}: ${dersId}`, beklenen ? son.includes(beklenen) : !!h, `ders=${h.ders}; ${son.slice(son.indexOf("isaret=")).slice(0, 90)}`);
  } catch (e) {
    not(`${enst}: ${dersId}`, false, e.message);
  }
  d.ws.close();
}

// 5) Geçersiz cihaz
{
  const d = ders({ cihaz: "kisa", enstruman: "gitar", ders: "gitar-1" });
  await d.acildi.catch(() => {});
  const x = await d.bekleOlay((x) => x.type === "hoca.durdu", 5000, "durdu").catch(() => null);
  not("geçersiz cihaz reddedildi", x && x.kod === "cihaz", x ? x.kod : "gelmedi");
  d.ws.close();
  // Yabancı köken reddi yerelde denenemez: sunucu 127.0.0.1'den gelen her bağlantıya izin verir (yerelMi).
}

// 6) Alıştırma metinleri: sahte modelin gördüğü ilk alıştırma satırı (akort, bağlama tel adlarıyla)
{
  const d = ders({ cihaz: rastgeleCihaz(), enstruman: "baglama", ders: "baglama-1", adim: "2", platform: "android" });
  await d.acildi;
  await d.bekleOlay((x) => x.type === "hoca.hazir", 10000, "hazır").catch(() => null);
  await bekle(1000);
  const g = await fetch(MODEL + "/gunluk").then((r) => r.text());
  const satir = g.split("\n").filter((s) => s.includes(" alistirma ")).pop() || "";
  not("bağlama akort metni", /Alt tel La3/.test(satir) && /Orta tel Re3/.test(satir) && /oktav/.test(satir), satir.slice(satir.indexOf("alistirma"), satir.indexOf("alistirma") + 260));
  d.ws.close();
}

// 7) Abonelik dakikası mağaza bölgesine göre: TL ödeme Türkiye dakikası (Hoca 45), dolar ödeme dış dakika (Usta 150).
//    Sahte RevenueCat'e iki abone yazılır, sunucuya iki doğrulanmış bildirim gider, sonra durum okunur.
{
  const fs = await import("node:fs");
  const RC = D + "/kayit/rc-durum.json";
  const ayar = (alanlar) =>
    fetch(`${YEREL}/yonetim/ayar?kod=${KOD}`, { method: "POST", body: new URLSearchParams(alanlar), redirect: "manual" });
  await ayar({ satis_acik: "1", satis_android: "0", rc_ios: "appl_yerel_deneme", rc_android: "goog_yerel_deneme" });
  const simdi = Date.now();
  const iso = (ms) => new Date(ms).toISOString();
  const abone = (plan, urun) => ({
    entitlements: { [plan]: { expires_date: iso(simdi + 30 * 86400e3), purchase_date: iso(simdi - 60e3), product_identifier: urun } },
    subscriptions: { [urun]: { expires_date: iso(simdi + 30 * 86400e3), purchase_date: iso(simdi - 60e3), store: "app_store", is_sandbox: true } },
    non_subscriptions: {},
  });
  const tr = rastgeleCihaz(), abd = rastgeleCihaz();
  let eski = {};
  try { eski = JSON.parse(fs.readFileSync(RC, "utf8")); } catch {}
  fs.writeFileSync(RC, JSON.stringify({ ...eski, [tr]: abone("hoca", "enstruman_hoca_aylik"), [abd]: abone("usta", "enstruman_usta_aylik") }));
  const durumAl = (c, yokla = false) => fetch(`${YEREL}/api/durum?cihaz=${c}${yokla ? "&yokla=1" : ""}`).then((r) => r.json());
  await durumAl(tr, true);
  await durumAl(abd, true);
  const bildir = (c, urun, para, ulke, fiyat) =>
    fetch(`${YEREL}/api/odeme/revenuecat`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ event: { id: "olay-" + c, type: "INITIAL_PURCHASE", app_user_id: c, product_id: urun, currency: para, country_code: ulke, price_in_purchased_currency: fiyat, price: fiyat, store: "APP_STORE", environment: "SANDBOX", event_timestamp_ms: Date.now() } }),
    }).then((r) => r.status);
  await bekle(3200); // RC_ARALIK_MS: aynı cihaz için RevenueCat'e 3 sn'de bir sorulur
  const b1 = await bildir(tr, "enstruman_hoca_aylik", "TRY", "TR", 349.99);
  const b2 = await bildir(abd, "enstruman_usta_aylik", "USD", "US", 19.99);
  const d1 = await durumAl(tr);
  const d2 = await durumAl(abd);
  not("Türkiye aboneliği 45 dk", b1 === 200 && d1.plan === "hoca" && d1.bolge === "tr" && d1.hak_sn === 45 * 60, `bildirim ${b1}, ${d1.plan}, ${d1.bolge}, ${d1.hak_sn} sn`);
  not("Türkiye dışı Usta 150 dk", b2 === 200 && d2.plan === "usta" && d2.bolge === "dis" && d2.hak_sn === 150 * 60, `bildirim ${b2}, ${d2.plan}, ${d2.bolge}, ${d2.hak_sn} sn`);
  const pl = d2.planlar || {};
  not("planlar iki bölgeyi taşır", pl.hoca_dk === 45 && pl.usta_dk === 65 && pl.hoca_dk_dis === 60 && pl.usta_dk_dis === 150, JSON.stringify(pl));
  not("satış önce yalnız iPhone'da açılabilir", d2.rc?.ios === "appl_yerel_deneme" && d2.rc.android === "", JSON.stringify(d2.rc));
  await ayar({ satis_android: "1" });
  const rcAcik = (await durumAl(abd)).rc;
  not("satis_android 1: Android anahtarı da gider", rcAcik?.android === "goog_yerel_deneme", JSON.stringify(rcAcik));
  await ayar({ satis_acik: "0", satis_android: "0" });
}

// 8) Yeni uygulama (gosterim=1): dinle aracının sonucu telefon raporuyla gider; yazıyla "çağrılan" örnek yine çalar ve
//    ekrana sahne notu ya da etiket gitmez; art arda çağrılan üç çalma sırayla çalınır, çıktılar hepsi bitince birlikte gider.
{
  const gunluk = async () => (await fetch(MODEL + "/gunluk").then((r) => r.text())).split("\n");
  const g0 = (await gunluk()).length;
  const d = ders({ cihaz: rastgeleCihaz(), enstruman: "gitar", ders: "gitar-1", adim: "3", platform: "android", dil: "tr", gosterim: "1" });
  await d.acildi;
  try {
    await d.bekleOlay((x) => x.type === "hoca.hazir", 10000, "hazır");
    await d.bekleOlay((x) => x.type === "hoca.arac" && x.ad === "dinle", 10000, "dinle");
    await bekle(1500);
    const erken = (await gunluk()).slice(g0).filter((l) => / arac_cikti /.test(l));
    not("yeni: dinle çıktısı rapordan önce gitmez", erken.length === 0, erken.join(" | ").slice(0, 160));
    d.temizle();
    d.gonder({ type: "rapor", metin: "Hedef 6 nota, tempo 60. Mi2 doğru; La2 yerine yarım ses pes çalındı (−96 sent); Re3 doğru; Sol3 doğru; Si3 doğru; Mi4 doğru. Doğruluk 5/6." });
    const dn2 = await d.bekleOlay((x) => x.type === "hoca.arac" && x.ad === "dinle", 8000, "rapordan sonra yeniden dinle").catch(() => null);
    const raporCikti = (await gunluk()).slice(g0).find((l) => / arac_cikti /.test(l) && /"durum":"rapor"/.test(l));
    not("yeni: rapor dinle aracının sonucu olarak gitti", !!raporCikti && !!dn2, (raporCikti || "yok").slice(0, 140));
    d.gonder({ type: "rapor", metin: "Hedef 6 nota, tempo 60. Mi2 doğru; La2 doğru; Re3 doğru; Sol3 doğru; Si3 doğru; Mi4 doğru. Doğruluk 6/6." });
    const ad = await d.bekleOlay((x) => x.type === "hoca.arac" && x.ad === "adim", 8000, "sonraki alıştırma").catch(() => null);
    not("yeni: iyi raporda sonraki alıştırma", ad && ad.n === 4, ad ? `n=${ad.n}` : "gelmedi");
    await bekle(600);

    // Yazıyla çağrı: sahte model "Duruşuma bak"a aracı yazıyla "çağırarak" yanıt verir (gerçek çağrı yok).
    d.temizle();
    d.gonder({ type: "kontrol" });
    const yz = await d.bekleOlay((x) => x.type === "hoca.yazili", 8000, "yazılı çağrı").catch(() => null);
    const orn = await d.bekleOlay((x) => x.type === "hoca.arac" && x.ad === "ornek", 4000, "kurtarılan örnek").catch(() => null);
    not("yeni: yazıyla çağrılan örnek yine çalar", yz && yz.ad === "ornek_cal" && orn && /^yazili-/.test(orn.cagri || "") && orn.tempo === 70, orn ? `tempo ${orn.tempo}, ${orn.cagri}` : "gelmedi");
    const alt = d.gelen.filter((x) => x.type === "hoca.altyazi").map((x) => x.d).join("");
    not("yeni: ekrana sahne notu ve etiket gitmez", /Önce ben çalayım/.test(alt) && !/[<>*{}]|invoke|tool_name|Sessizce|ornek_cal/.test(alt), JSON.stringify(alt).slice(0, 120));
    const izHoca = d.gelen.filter((x) => x.type === "hoca.iz" && /^Hoca:/.test(x.satir || "")).map((x) => x.satir).join(" ");
    not("yeni: konuşma geçmişine de girmez", !/[<>{}]|invoke|Sessizce/.test(izHoca), izHoca.slice(0, 120));
    d.temizle();
    d.gonder({ type: "arac_bitti", ad: "ornek", cagri: orn && orn.cagri, sure: 3, ozet: "deneme örneği" });
    const sonra = await d.bekleOlay((x) => x.type === "hoca.arac" && x.ad === "dinle", 8000, "örnekten sonra dinle").catch(() => null);
    const uygMesaj = (await gunluk()).slice(-40).find((l) => / oge message /.test(l) && /\[Uygulama\] Örnek bitti/.test(l));
    not("yeni: kurtarılan örneğin sonucu hocaya uygulama mesajıyla gider", !!uygMesaj && !!sonra, (uygMesaj || "yok").slice(0, 140));
    d.gonder({ type: "rapor", metin: "Hedef 6 nota, tempo 60. Hepsi doğru. Doğruluk 6/6." });
    await d.bekleOlay((x) => x.type === "hoca.arac" && x.ad === "adim", 8000, "adım").catch(() => null);
    await bekle(600);

    // Üç çalma birden: sahte model ornek_cal + birlikte_cal + dinle'yi tek yanıtta çağırır.
    d.temizle();
    const g1 = (await gunluk()).length;
    d.gonder({ type: "kontrol" });
    const o1 = await d.bekleOlay((x) => x.type === "hoca.arac" && x.ad === "ornek", 8000, "sıradaki örnek").catch(() => null);
    await bekle(800);
    const erkenB = d.gelen.find((x) => x.type === "hoca.arac" && x.ad !== "ornek");
    not("sıra: önce yalnız örnek çalar", !!o1 && !erkenB, erkenB ? `erken ${erkenB.ad}` : "");
    d.gonder({ type: "arac_bitti", ad: "ornek", cagri: o1 && o1.cagri, sure: 2, ozet: "örnek" });
    const b1 = await d.bekleOlay((x) => x.type === "hoca.arac" && x.ad === "birlikte", 5000, "sıradaki birlikte").catch(() => null);
    d.gonder({ type: "arac_bitti", ad: "birlikte", cagri: b1 && b1.cagri, sure: 6, ozet: "birlikte" });
    const dl = await d.bekleOlay((x) => x.type === "hoca.arac" && x.ad === "dinle", 5000, "sıradaki dinle").catch(() => null);
    const araCikti = (await gunluk()).slice(g1).filter((l) => / arac_cikti /.test(l));
    const yanitAra = d.gelen.filter((x) => x.type === "response.created").length;
    not("sıra: örnek → birlikte → dinle, arada çıktı ve konuşma yok", !!b1 && !!dl && araCikti.length === 0 && yanitAra === 1, `çıktı ${araCikti.length}, yanıt ${yanitAra}`);
    d.gonder({ type: "rapor", metin: "Hedef 6 nota, tempo 60. Hepsi doğru. Doğruluk 6/6." });
    await bekle(1200);
    // İlk üç çıktı aynı anda gider (sonra gelen, hocanın rapora verdiği yanıtın kendi aracıdır).
    const toplu = (await gunluk()).slice(g1).filter((l) => / arac_cikti /.test(l)).slice(0, 3);
    const ms = toplu.map((l) => { const [h, m, sn] = l.slice(0, 12).split(":"); return (+h * 3600 + +m * 60 + +sn) * 1000; });
    const ayni = ms.length === 3 && Math.max(...ms) - Math.min(...ms) < 150;
    not("sıra: üç çıktı rapordan sonra birlikte gider", ayni && /"durum":"calindi".*Örnek çalındı\./.test(toplu[0]) && /"durum":"bitti"/.test(toplu[1]) && /"durum":"rapor"/.test(toplu[2]), toplu.map((l) => l.slice(0, 12) + " " + l.slice(l.indexOf("{"), l.indexOf("{") + 40)).join(" | "));
    d.gonder({ type: "bitir" });
    await bekle(800);
  } catch (e) {
    not("yeni uygulama", false, e.message);
  }
  d.ws.close();
}

// 8b) Darbukada aracın yalnız parametresi söze karışınca ("{vurus:D}", '(vurus="T")'): ekrana yazılmaz, vuruşlar sırayla resimle gösterilir.
{
  const gunluk = async () => (await fetch(MODEL + "/gunluk").then((r) => r.text())).split("\n");
  const d = ders({ cihaz: rastgeleCihaz(), enstruman: "darbuka", ders: "tanis-darbuka", adim: "0", platform: "android", dil: "tr", gosterim: "1", rehber: "1" });
  await d.acildi;
  try {
    await d.bekleOlay((x) => x.type === "hoca.hazir", 10000, "hazır");
    // Hocanın kendi açılışı (vuruş, örnek, birlikte, dinle) bitsin: sırada bekleyen çalma kalmasın.
    let son = Date.now();
    const gorulen = new Set();
    while (Date.now() - son < 2500) {
      for (const x of d.gelen.filter((x) => x.type === "hoca.arac" && !gorulen.has(x))) {
        gorulen.add(x);
        son = Date.now();
        if (["vurus", "ornek", "birlikte"].includes(x.ad)) d.gonder({ type: "arac_bitti", ad: x.ad, cagri: x.cagri, sure: 2, ozet: x.ad });
        if (x.ad === "dinle") d.gonder({ type: "rapor", metin: "Desen maksum. Hepsi doğru. Doğruluk 5/5." });
      }
      await bekle(100);
    }
    d.temizle();
    d.gonder({ type: "kontrol" });
    const v1 = await d.bekleOlay((x) => x.type === "hoca.arac" && x.ad === "vurus", 8000, "ayraçla yazılan düm").catch(() => null);
    not("ayraç: yazılan ilk vuruş gösterilir", v1 && v1.vurus === "D" && /^yazili-/.test(v1.cagri || ""), v1 ? `${v1.vurus} ${v1.cagri}` : "gelmedi");
    d.gonder({ type: "arac_bitti", ad: "vurus", cagri: v1 && v1.cagri, sure: 2, ozet: "düm gösterildi" });
    const v2 = await d.bekleOlay((x) => x.type === "hoca.arac" && x.ad === "vurus" && x.vurus === "T", 6000, "ayraçla yazılan tek").catch(() => null);
    not("ayraç: ikinci vuruş da sırayla gösterilir", !!v2, v2 ? v2.cagri : "gelmedi");
    const alt = d.gelen.filter((x) => x.type === "hoca.altyazi").map((x) => x.d).join("");
    not("ayraç: ekrana parametre gitmez", /Güzel gidiyor\./.test(alt) && /tek vuruşuna bak/.test(alt) && !/[{}()*]|vurus|metin|Dwm/.test(alt), JSON.stringify(alt).slice(0, 140));
    const g = (await gunluk()).length;
    d.gonder({ type: "arac_bitti", ad: "vurus", cagri: v2 && v2.cagri, sure: 2, ozet: "tek gösterildi" });
    await bekle(1200);
    const uyg = (await gunluk()).slice(g).find((l) => / oge message /.test(l) && /\[Uygulama\]/.test(l));
    not("ayraç: sonuç hocaya uygulama mesajıyla gider", !!uyg, (uyg || "yok").slice(0, 160));
    d.gonder({ type: "bitir" });
    await bekle(500);
  } catch (e) {
    not("ayraçlı çağrı", false, e.message);
  }
  d.ws.close();
}

// 8b2) Hoca komutu çağırmak yerine sesli okursa (22 Aralık'ta canlı derslerde görüldü): okuduğu öğrenciye gitmez, gösterim komut
// tamamlanınca başlar, sonucu hoca susunca uyarıyla gider; ikincide bağlantı gösterim sürerken temiz özetle yenilenir (0.3.11).
{
  const gunluk = async () => (await fetch(MODEL + "/gunluk").then((r) => r.text())).split("\n");
  const soyle = (cumle, uzun = 0) => fetch(MODEL + "/soyle", { method: "POST", body: JSON.stringify({ cumle, uzun }) });
  const saat = (l) => { const [h, m, sn] = l.slice(0, 12).split(":"); return (+h * 3600 + +m * 60 + +sn) * 1000; };
  const d = ders({ cihaz: rastgeleCihaz(), enstruman: "gitar", ders: "gitar-1", adim: "3", platform: "android", dil: "tr", gosterim: "1", rehber: "1" });
  await d.acildi;
  try {
    await d.bekleOlay((x) => x.type === "hoca.hazir", 10000, "hazır");
    await d.bekleOlay((x) => x.type === "hoca.arac" && x.ad === "dinle", 10000, "dinle");
    d.gonder({ type: "rapor", metin: "Öğrenci çalışı başlatmadı." });
    await bekle(2500);
    d.gonder({ type: "rapor", metin: "Öğrenci çalışı başlatmadı." });
    await bekle(2500);

    const komutlu = async (cumle, uzun) => {
      await soyle(cumle, uzun);
      d.temizle();
      const g = (await gunluk()).length - 1, once = d.ses();
      d.gonder({ type: "kontrol" });
      const arac = await d.bekleOlay((x) => x.type === "hoca.arac", 8000, "yazıyla istenen gösterim").catch(() => null);
      return { g, arac, bitti: d.gelen.some((x) => x.type === "response.done"), once, ses: d.ses() - once };
    };
    const a = await komutlu('Bak, şöyle çalıyoruz, ekrandan izle.\n\nornek_cal{baslik: "İlk üç",desen: "", notalar: "E2 A2 D3", tempo: 60}', 4000);
    const suruyor = !(await gunluk()).slice(a.g).some((l) => / yanit-bitti /.test(l));
    not("komut okundu: gösterim hoca susmadan başlar", a.arac && a.arac.ad === "ornek" && a.arac.ek && a.arac.ek.notalar === "E2 A2 D3" && a.bitti && suruyor, a.arac ? `${a.arac.ad} ${JSON.stringify(a.arac.ek)}, hoca ${suruyor ? "sürüyor" : "susmuş"}` : "gelmedi");
    await bekle(1500); // hoca komutu okumayı sürdürüyor
    const sonra = d.ses() - a.once - a.ses;
    d.gonder({ type: "arac_bitti", ad: "ornek", cagri: a.arac && a.arac.cagri, sure: 3, ozet: "ilk üç" });
    await d.bekleOlay((x) => x.type === "hoca.arac" && x.ad === "dinle", 9000, "sonraki araç").catch(() => null);
    const alt = d.gelen.filter((x) => x.type === "hoca.altyazi").map((x) => x.d).join("");
    not("komut okundu: sesi ve yazısı öğrenciye gitmez", a.ses > 0 && a.ses <= 9 && sonra === 0 && !/ornek_cal|baslik|[{}]/.test(alt) && /ekrandan izle\./.test(alt), `komuta kadar ${a.ses} ses parçası, sonra ${sonra}; yazı ${JSON.stringify(alt.slice(0, 60))}`);
    const g1 = (await gunluk()).slice(a.g), biter = g1.find((l) => / yanit-bitti istenen/.test(l)), mesaj = g1.find((l) => / oge message /.test(l) && /Örnek bitti/.test(l));
    not("komut okundu: sonuç hoca susunca gider", biter && mesaj && saat(mesaj) >= saat(biter), `${biter ? biter.slice(0, 12) : "yok"} → ${mesaj ? mesaj.slice(0, 12) : "yok"}`);
    not("komut okundu: sonuçla birlikte uyarı gider", g1.some((l) => / uyari /.test(l)), "");
    d.gonder({ type: "rapor", metin: "Öğrenci çalışı başlatmadı." });
    await bekle(2500);
    d.gonder({ type: "rapor", metin: "Öğrenci çalışı başlatmadı." });
    await bekle(2500);

    const b = await komutlu("Şimdi birlikte, yavaşça.\n\n{birlikte_cal(baslik=\"Boş teller\", notalar=\"E2 A2\", tempo=50)}", 500);
    await bekle(3500); // gösterim sürüyor: bağlantı bu arada değişir
    const yeniBag = (await gunluk()).slice(b.g).find((l) => / session\.update /.test(l));
    d.gonder({ type: "arac_bitti", ad: "birlikte", cagri: b.arac && b.arac.cagri, sure: 4, ozet: "boş teller" });
    const sonraki = await d.bekleOlay((x) => x.type === "hoca.arac" && x.ad === "dinle", 9000, "yeni bağlantıda araç").catch(() => null);
    const g2 = (await gunluk()).slice(b.g);
    const no = yeniBag && (yeniBag.match(/baglanti=(\d+)/) || [])[1];
    not("komut ikinci kez okundu: bağlantı gösterim sürerken yenilenir", b.arac && b.arac.ad === "birlikte" && !!yeniBag && /Bağlantı arka planda yenilendi/.test(yeniBag), yeniBag ? `bağlantı ${no}` : "yenilenmedi");
    not("komut ikinci kez okundu: sonuç yeni bağlantıya uyarısız gider, ders sürer", !!sonraki && g2.some((l) => new RegExp(` oge message .*#${no} `).test(l) && /Birlikte çalma bitti/.test(l)) && !g2.some((l) => / uyari /.test(l)), sonraki ? "dinle geldi" : "gelmedi");
    d.gonder({ type: "rapor", metin: "Öğrenci çalışı başlatmadı." });
    await bekle(2500);
    d.gonder({ type: "rapor", metin: "Öğrenci çalışı başlatmadı." });
    await bekle(2500);

    await soyle("Pes sestir, ortaya vurulur.\n\n{function_call}");
    d.temizle();
    const g3 = (await gunluk()).length - 1;
    d.gonder({ type: "kontrol" });
    const gercek = await d.bekleOlay((x) => x.type === "hoca.arac", 9000, "gerçek çağrı").catch(() => null);
    not("anlaşılmayan komut: hocadan aracı gerçekten çağırması istenir", gercek && !/^yazili-/.test(gercek.cagri || "") && (await gunluk()).slice(g3).some((l) => /Az önce bir aracı işlev çağrısıyla/.test(l)), gercek ? `${gercek.ad} ${gercek.cagri}` : "gelmedi");
    d.gonder({ type: "bitir" });
    await bekle(500);
  } catch (e) {
    not("sesli okunan komut", false, e.message);
  }
  d.ws.close();
}

// 8b3) Bağlantı arka planda yenilenirken öğrenci soru soruyorsa beklenir: soru iki bağlantının arasında kalıp yanıtsız kalmasın
// (22 Aralık'ta canlı derste görüldü, 0.3.12). Sahte model gerçeği gibi dinler: öğrencinin konuştuğunu ancak o susunca bilir.
{
  const gunluk = async () => (await fetch(MODEL + "/gunluk").then((r) => r.text())).split("\n");
  const ayar = (alanlar) => fetch(`${YEREL}/yonetim/ayar?kod=${KOD}`, { method: "POST", body: new URLSearchParams(alanlar), redirect: "manual" });
  const soru = Buffer.concat([1, 2, 4].map((n) => sesOku(`fettah-${n}.wav`))), PARCA = 3200;
  await fetch(MODEL + "/dinle?acik=1");
  await ayar({ yenile_sn: "1" }); // yenileme zamanı hep gelmiş: ilk sakin anda yapılır
  const d = ders({ cihaz: rastgeleCihaz(), enstruman: "gitar", ders: "gitar-1", adim: "3", platform: "android", dil: "tr", gosterim: "1", rehber: "1" });
  let acik = true;
  try {
    await d.acildi;
    let soz = null; // telefon gibi: her 100 ms'de bir parça, soru yokken oda sessiz
    (async () => {
      for (let t = Date.now(); acik; t += 100) {
        const p = soz && soz.length ? soz.subarray(0, PARCA) : Buffer.alloc(PARCA);
        if (soz) soz = soz.subarray(PARCA);
        d.gonder({ type: "ses", d: (p.length < PARCA ? Buffer.concat([p, Buffer.alloc(PARCA - p.length)]) : p).toString("base64") });
        await bekle(Math.max(0, t + 100 - Date.now()));
      }
    })();
    await d.bekleOlay((x) => x.type === "hoca.hazir", 10000, "hazır");
    await d.bekleOlay((x) => x.type === "hoca.arac" && x.ad === "dinle", 10000, "dinle");
    d.temizle();
    d.gonder({ type: "rapor", metin: "Hepsi doğru, tempo düzenli." });
    await d.bekleOlay((x) => x.type === "response.done", 8000, "hocanın sözü");
    await bekle(2500); // yenilemenin beklediği sessizlik dolmadan söz başlar
    const g = (await gunluk()).length - 1;
    d.temizle();
    soz = soru;
    await bekle(soru.length / 32 + 300);
    const arada = (await gunluk()).slice(g).filter((l) => / session\.update /.test(l)).length;
    const yanit = await d.bekleOlay((x) => x.type === "response.created", 4000, "yanıt").catch(() => null);
    not("öğrenci konuşurken bağlantı yenilenmez, sorusu yanıtlanır", arada === 0 && !!yanit, `${(soru.length / 32000).toFixed(1)} sn'lik söz, arada ${arada} yeni bağlantı, ${yanit ? "yanıt geldi" : "yanıtsız"}`);
    let sonra = 0;
    for (let i = 0; i < 28 && !sonra; i++) {
      await bekle(500);
      sonra = (await gunluk()).slice(g).filter((l) => / session\.update /.test(l)).length;
    }
    not("söz bitip ders sakinleşince bağlantı yenilenir", sonra > 0, `${sonra} yeni bağlantı`);
    d.gonder({ type: "bitir" });
    await bekle(300);
  } catch (e) {
    not("yenilemede soru", false, e.message);
  }
  acik = false;
  d.ws.close();
  await ayar({ yenile_sn: "300" });
  await fetch(MODEL + "/dinle?acik=0");
}

// 8c) Telli çalgıda uygulama sap resmini bildirir: hocanın talimatına girer; bildirmeyen eski sürümde girmez.
{
  const sapli = async (ek) => {
    const once = (await fetch(MODEL + "/gunluk").then((r) => r.text())).split("\n").length;
    const d = ders({ cihaz: rastgeleCihaz(), enstruman: "gitar", ders: "gitar-1", adim: "3", platform: "android", dil: "tr", gosterim: "1", ...ek });
    await d.acildi;
    await d.bekleOlay((x) => x.type === "hoca.hazir", 10000, "hazır").catch(() => null);
    d.gonder({ type: "bitir" });
    await bekle(400);
    d.ws.close();
    return (await fetch(MODEL + "/gunluk").then((r) => r.text())).split("\n").slice(once - 1).some((l) => / session\.update /.test(l) && /sapın resmi var/.test(l));
  };
  not("sap resmi: yeni uygulamada talimata girer", await sapli({ sap: "1" }));
  not("sap resmi: eski uygulamada girmez", !(await sapli({})));
}

// 8d) Kamera kapalıysa (uygulama kamera=0 yollar) hoca görmediğini bilir ve yakın çekim isteyemez; tanışma dersinde hoca
// yalnız soru soran öğrenciye de en geç ikinci yanıtında bir şey gösterir (0.3.8).
{
  const talimati = async (ek) => {
    const once = (await fetch(MODEL + "/gunluk").then((r) => r.text())).split("\n").length;
    const d = ders({ cihaz: rastgeleCihaz(), platform: "ios", dil: "tr", gosterim: "1", ...ek });
    await d.acildi;
    await d.bekleOlay((x) => x.type === "hoca.hazir", 10000, "hazır").catch(() => null);
    d.gonder({ type: "bitir" });
    await bekle(400);
    d.ws.close();
    return (await fetch(MODEL + "/gunluk").then((r) => r.text())).split("\n").slice(once - 1).find((l) => / session\.update /.test(l)) || "";
  };
  const acik = await talimati({ enstruman: "gitar", ders: "gitar-1", adim: "0" });
  not("kamera açık: hoca görür, hiç kare gelmediyse gördüğünü söylemez", /kamera onu ve enstrümanını görüyor/.test(acik) && /Sana hiç kare gelmediyse/.test(acik) && /yakin_cekim_iste/.test(acik), acik.slice(0, 200));
  const kapali = await talimati({ enstruman: "gitar", ders: "gitar-1", adim: "0", kamera: "0" });
  not("kamera kapalı: hoca görmediğini bilir, yakın çekim isteyemez", /kamerası kapalı/.test(kapali) && !/kamera onu ve enstrümanını görüyor|Sana hiç kare gelmediyse|yakin_cekim_iste/.test(kapali), kapali.slice(0, 200));
  // 1.0.0 (4): ders kamera kapalı başlar, öğrenci derste açar (kamera_ac). Oturum talimatı sonradan değişmez, iki durumu da anlatır.
  const acilabilir = await talimati({ enstruman: "gitar", ders: "gitar-1", adim: "0", kamera: "0", kamera_ac: "1" });
  not("kamera derste açılabilir: hoca kapalı olduğunu ve düğmeyi bilir, açılınca bakar", /kamerası şimdilik kapalı/.test(acilabilir) && /Kamerayı aç/.test(acilabilir) && /Sana hiç kare gelmediyse/.test(acilabilir) && /yakin_cekim_iste/.test(acilabilir) && !/kamera onu ve enstrümanını görüyor/.test(acilabilir), acilabilir.slice(0, 200));
  not("kamera derste açılabilir: düğme öğrencinin dilindeki adıyla", /Turn on camera/.test(await talimati({ enstruman: "gitar", ders: "gitar-1", adim: "0", kamera: "0", kamera_ac: "1", dil: "en" })));
  {
    const once = (await fetch(MODEL + "/gunluk").then((r) => r.text())).split("\n").length;
    const d = ders({ cihaz: rastgeleCihaz(), enstruman: "gitar", ders: "gitar-1", adim: "0", platform: "android", dil: "tr", gosterim: "1", kamera: "0", kamera_ac: "1" });
    await d.acildi;
    await d.bekleOlay((x) => x.type === "hoca.hazir", 10000, "hazır").catch(() => null);
    d.gonder({ type: "kare", d: "AAAA" });
    d.gonder({ type: "kamera", acik: true });
    d.gonder({ type: "kamera", acik: true });
    await d.bekleOlay((x) => x.type === "hoca.iz" && /kamerasını açtı/.test(x.satir), 3000, "iz").catch(() => null);
    await d.bekleOlay((x) => x.type === "response.done", 10000, "selam").catch(() => null);
    await bekle(1500);
    const satirlar = (await fetch(MODEL + "/gunluk").then((r) => r.text())).split("\n").slice(once - 1);
    const haber = satirlar.findIndex((l) => / oge /.test(l) && /\[Uygulama\] Öğrenci kamerasını açtı/.test(l));
    const yanitlar = satirlar.map((l, i) => (/ response\.create/.test(l) ? i : -1)).filter((i) => i >= 0);
    not("kamera derste açıldı: hocaya bir kez haber gider, selam bitince söz alır", haber > 0 && satirlar.filter((l) => / oge /.test(l) && /Öğrenci kamerasını açtı/.test(l)).length === 1 && yanitlar.length === 2 && yanitlar[1] > haber, `${haber} · ${yanitlar} · ${satirlar.filter((l) => / oge | yanit | response/.test(l)).map((l) => l.slice(0, 90)).join(" ‖ ")}`);
    not("kamera derste açıldı: telefonun izine yazılır", d.gelen.filter((x) => x.type === "hoca.iz" && /kamerasını açtı/.test(x.satir)).length === 1);
    d.gonder({ type: "bitir" });
    await bekle(300);
    d.ws.close();
  }
  const darbuka = await talimati({ enstruman: "darbuka", ders: "tanis-darbuka", adim: "0", rehber: "1" });
  const flut = await talimati({ enstruman: "flut", ders: "tanis-flut", adim: "0" });
  not("yanlış nota kuralı yalnız perdeli çalgının hocasına gider", /yanlış perdeye basmıştır/.test(acik) && !/yanlış perdeye basmıştır/.test(darbuka + flut));
  not("tanışma dersi: en geç ikinci yanıtta bir şey gösterir (vurmalıda vuruş ya da ritim, ezgilide ezgi)", /bir vuruşu vurus_goster ile göster ya da/.test(darbuka) && /kısa bir ezgiyi ornek_cal ile dinlet/.test(flut), `${darbuka.slice(-160)} ‖ ${flut.slice(-160)}`);
}

// 9) Dile göre nota adları ve marka (0.3.2): solfej dillerinde Do-Re-Mi, Almancada H, öğrencinin ayarı (adl) önce gelir.
{
  const gunluk = async () => (await fetch(MODEL + "/gunluk").then((r) => r.text())).split("\n");
  const dene = async (dil, adl) => {
    const g0 = (await gunluk()).length;
    const p = { cihaz: rastgeleCihaz(), enstruman: "gitar", ders: "gitar-1", adim: "3", platform: "android", dil, gosterim: "1" };
    if (adl) p.adl = adl;
    const d = ders(p);
    await d.acildi;
    let x = {};
    try {
      await d.bekleOlay((x) => x.type === "hoca.hazir", 10000, "hazır");
      const satir = (await gunluk()).slice(g0).find((l) => / adlar /.test(l));
      x = satir ? JSON.parse(satir.slice(satir.indexOf("{"))) : {};
      d.gonder({ type: "bitir" });
      await bekle(300);
    } catch {}
    d.ws.close();
    return x;
  };
  const es = await dene("es");
  not("İspanyolca: solfej ve yerel marka", /Mi2 La2 Re3 Sol3 Si3 Mi4/.test(es.hedef || "") && /Do Re Mi/.test(es.adlandirma || "") && es.marka === "Mi Profe de Música", JSON.stringify(es));
  const de = await dene("de");
  not("Almanca: harf ve H", /E2 A2 D3 G3 H3 E4/.test(de.hedef || "") && /H/.test(de.adlandirma || "") && de.marka === "Mein Musiklehrer", JSON.stringify(de));
  const en = await dene("en");
  not("İngilizce: harf ve B", /E2 A2 D3 G3 B3 E4/.test(en.hedef || "") && en.marka === "My Music Teacher", JSON.stringify(en));
  const trHarf = await dene("tr", "harf");
  not("Türkçe, harf ayarı: harf ve kural cümlesi", /E2 A2 D3 G3 B3 E4/.test(trHarf.hedef || "") && /C D E/.test(trHarf.adlandirma || ""), JSON.stringify(trHarf));
  const tr = await dene("tr");
  not("Türkçe: solfej, kural cümlesi yok", /Mi2 La2 Re3 Sol3 Si3 Mi4/.test(tr.hedef || "") && !tr.adlandirma && tr.marka === "Müzik Hocam", JSON.stringify(tr));
}

// 10) Vardan paneli ve kimliksiz günlük açılış sayacı (0.3.4): panel yalnız panel_ip'ye açık; sayaç yalnız platform ve
//     "ilk açılış mı" alır, gün × platform toplamını artırır; panelde aktif/yeni olarak görünür.
{
  const { execFileSync } = await import("node:child_process");
  const PANEL = "/api/panel-ozet?_ip=178.105.28.169";
  const trGun = new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10);
  const oku = async () => {
    const r = await al(PANEL);
    const j = r.durum === 200 ? JSON.parse(r.metin) : null;
    return { r, j, bugun: j && j.gunler.find((g) => g.gun === trGun) };
  };
  const yabanci = await al("/api/panel-ozet");
  not("Panel özeti başka adrese kapalı (404)", yabanci.durum === 404, String(yabanci.durum));
  const once = await oku();
  not("Panel özeti biçimi (v2, bugün var, canlı ders sayıları)", once.j && once.j.v === 2 && once.bugun && typeof once.bugun.kullanim.canli_ders.adet === "number", once.r.metin.slice(0, 160));
  const say = (govde) =>
    fetch(YEREL + "/api/sayac", { method: "POST", headers: { "Content-Type": "application/json", Origin: "capacitor://localhost" }, body: JSON.stringify(govde) }).then(async (r) => ({ durum: r.status, metin: await r.text() }));
  const a1 = await say({ p: "android", y: 1 });
  const a2 = await say({ p: "android", y: 0, cihaz: "gonderilse-de-saklanmaz" });
  const i1 = await say({ p: "ios" });
  const w = await say({ p: "web", y: 1 });
  const bos = await fetch(YEREL + "/api/sayac", { method: "POST", body: "bozuk" }).then((r) => r.status);
  not("Sayaç: iOS ve Android kabul, web ve bozuk istek red", a1.durum === 200 && a2.durum === 200 && i1.durum === 200 && w.durum === 400 && bos === 400, [a1.durum, a2.durum, i1.durum, w.durum, bos].join(","));
  // Canlı hocaya giden adımlar (0.3.14): aynı yol, ayrı tablo; açılış sayısına karışmaz.
  const adimlar = () => {
    const satir = JSON.parse(execFileSync("npx", ["wrangler", "d1", "execute", "enstruman-db", "--local", "--json", "--command", `SELECT platform, adim, sayi FROM panel_adim WHERE gun = '${trGun}'`], { cwd: D + "/sunucu", encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }))[0].results;
    return Object.fromEntries(satir.map((x) => [`${x.platform}/${x.adim}`, x.sayi]));
  };
  const adimOnce = adimlar();
  const adimYanit = [];
  for (const g of [{ p: "android", a: "onay" }, { p: "android", a: "onay" }, { p: "android", a: "mikrofon", cihaz: "gonderilse-de-saklanmaz" }, { p: "ios", a: "mikrofon_yok" }, { p: "android", a: "baska" }, { p: "web", a: "onay" }, { p: "android", a: "" }]) adimYanit.push((await say(g)).durum);
  const adimSonra = adimlar();
  const fark = (k) => (adimSonra[k] || 0) - (adimOnce[k] || 0);
  not("Adım sayacı: ek adımlar kapalıyken yalnız üç bilinen adım, gün ve platform başına toplam", adimYanit.join() === "200,200,200,200,400,400,400" && fark("android/onay") === 2 && fark("android/mikrofon") === 1 && fark("ios/mikrofon_yok") === 1 && Object.keys(adimSonra).every((k) => /^(ios|android)\/(onay|mikrofon|mikrofon_yok)$/.test(k) || fark(k) === 0), `${adimYanit} ${JSON.stringify({ adimOnce, adimSonra })}`);
  const sonra = await oku();
  const s0 = (alan, p) => (once.bugun && once.bugun[alan] ? once.bugun[alan][p] || 0 : 0);
  const b = sonra.bugun || {};
  not(
    "Panelde bugün aktif ve yeni dolu (Android +2/+1, iOS +1/+0)",
    b.aktif && b.yeni && b.aktif.android === s0("aktif", "android") + 2 && b.yeni.android === s0("yeni", "android") + 1 && b.aktif.ios === s0("aktif", "ios") + 1 && b.yeni.ios === s0("yeni", "ios"),
    JSON.stringify({ once: once.bugun && { aktif: once.bugun.aktif, yeni: once.bugun.yeni }, sonra: { aktif: b.aktif, yeni: b.yeni } }),
  );
  not("Panelde kişisel bilgi yok (cihaz kimliği, IP)", !/gonderilse-de-saklanmaz|deneme-|178\.105/.test(sonra.r.metin));
}

// 11) Süre sınırları (0.3.5): mağaza incelemesi sürerken ücretsiz süre ve ağ tavanı yükselir, tarih geçince kendiliğinden
//     eski hâline döner; ağ tavanı ve günlük tavan yalnız ücretsiz denemeleri durdurur: abone de ek dakikası olan da derse
//     girer, ödenmiş süreleri ücretsiz sayaçlara (bu ağ ve bütün ağlar) yazılmaz.
{
  const fs = await import("node:fs");
  const { execFileSync } = await import("node:child_process");
  const RC = D + "/kayit/rc-durum.json";
  const ayar = (alanlar) => fetch(`${YEREL}/yonetim/ayar?kod=${KOD}`, { method: "POST", body: new URLSearchParams(alanlar), redirect: "manual" });
  const durumAl = (c, yokla = false) => fetch(`${YEREL}/api/durum?cihaz=${c}${yokla ? "&yokla=1" : ""}`).then((r) => r.json());
  const sayfa = (await al(`/yonetim?kod=${KOD}`)).metin;
  const once = Object.fromEntries(["ip_gunluk_sn", "gunluk_tavan_sn", "ucretsiz_sn"].map((k) => [k, (sayfa.match(new RegExp(`name="${k}" value="([^"]*)"`)) || [])[1]]));
  // Derse girmeyi dener: "hazir" ya da ret kodu.
  const gir = async (cihaz, sureMs = 0) => {
    const d = ders({ cihaz, enstruman: "gitar", ders: "gitar-1", adim: "3", platform: "android", dil: "tr" });
    await d.acildi;
    const x = await d.bekleOlay((x) => x.type === "hoca.hazir" || x.type === "hoca.durdu", 10000, "giriş").catch(() => ({ type: "yok" }));
    if (sureMs) await bekle(sureMs);
    if (x.type === "hoca.hazir") d.gonder({ type: "bitir" });
    await bekle(400);
    d.ws.close();
    return x.type === "hoca.hazir" ? "hazir" : x.kod || x.type;
  };
  const YARIN = new Date(Date.now() + 86400e3).toISOString(), GECMIS = "2026-01-01";

  await ayar({ ip_gunluk_sn: "0", ucretsiz_sn: "600", inceleme_bitis: GECMIS });
  const c1 = rastgeleCihaz();
  const n1 = await durumAl(c1), g1 = await gir(c1);
  not("inceleme kapalı: ayarlanan süre ve ağ tavanı geçerli", n1.hak_sn === 600 && g1 === "ip_tavan", `${n1.hak_sn} sn, ${g1}`);
  await ayar({ inceleme_bitis: YARIN });
  const n2 = await durumAl(c1), g2 = await gir(c1);
  not("inceleme açık: 60 dk ve ağ tavanı yüksek", n2.hak_sn === 3600 && g2 === "hazir", `${n2.hak_sn} sn, ${g2}`);
  await ayar({ inceleme_bitis: GECMIS });
  const n3 = await durumAl(c1);
  const ayarSonra = (await al(`/yonetim?kod=${KOD}`)).metin;
  not("inceleme bitince ayarlar eski hâlinde", n3.hak_sn === 600 && /name="ucretsiz_sn" value="600"/.test(ayarSonra) && /name="ip_gunluk_sn" value="0"/.test(ayarSonra), `${n3.hak_sn} sn`);

  // Ek dakika alan (abone olmayan): sahte RevenueCat'te 10 dakikalık paket. Ağ ve ücretsiz günlük tavan dolu olsa da girer.
  const alici = rastgeleCihaz();
  let eski = {};
  try { eski = JSON.parse(fs.readFileSync(RC, "utf8")); } catch {}
  fs.writeFileSync(RC, JSON.stringify({ ...eski, [alici]: { entitlements: {}, subscriptions: {}, non_subscriptions: { enstruman_ek_10: [{ id: "paket-" + alici, purchase_date: new Date().toISOString(), store: "app_store", is_sandbox: true }] } } }));
  await ayar({ satis_acik: "1", rc_ios: "appl_yerel_deneme", gunluk_tavan_sn: "0", ucretsiz_sn: "1" });
  const e1 = await durumAl(alici, true), e2 = await durumAl(rastgeleCihaz());
  not("ek dakikalı: canlı hoca açık, ücretsiz deneme günlük tavanda", e1.paket_sn === 600 && e1.servis === true && e2.servis === false && e2.servis_neden === "yogun", `paket ${e1.paket_sn}, servis ${e1.servis}/${e2.servis}, ${e2.servis_neden}`);
  const g3 = await gir(alici, 2600), g4 = await gir(rastgeleCihaz());
  not("ek dakikalı derse girer, ücretsiz deneme girmez", g3 === "hazir" && g4 !== "hazir", `${g3}, ${g4}`);
  const e3 = await durumAl(alici);
  not("ek dakikadan düşer", e3.paket_sn < 600 && e3.paket_sn >= 590, `${e3.paket_sn} sn kaldı`);

  // Abone (sahte RevenueCat'te Hoca aylık), iki ücretsiz tavan da doluyken.
  const abone = rastgeleCihaz(), ay = new Date(Date.now() + 30 * 86400e3).toISOString(), bas = new Date(Date.now() - 60e3).toISOString();
  fs.writeFileSync(RC, JSON.stringify({ ...JSON.parse(fs.readFileSync(RC, "utf8")), [abone]: {
    entitlements: { hoca: { expires_date: ay, purchase_date: bas, product_identifier: "enstruman_hoca_aylik" } },
    subscriptions: { enstruman_hoca_aylik: { expires_date: ay, purchase_date: bas, store: "app_store", is_sandbox: true } }, non_subscriptions: {},
  } }));
  await ayar({ ip_gunluk_sn: "0" });
  const ucretsizSayac = () => JSON.parse(execFileSync("npx", ["wrangler", "d1", "execute", "enstruman-db", "--local", "--json", "--command", "SELECT COALESCE(SUM(sn), 0) AS sn FROM ip_gun"], { cwd: D + "/sunucu", encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }))[0].results[0].sn;
  const a1 = await durumAl(abone, true);
  const s0 = ucretsizSayac();
  const g5 = await gir(abone, 2600), g6 = await gir(alici, 2600);
  const s1 = ucretsizSayac(), a2 = await durumAl(abone), e4 = await durumAl(alici);
  not("abone: günlük ve ağ tavanı doluyken derse girer", a1.plan === "hoca" && a1.servis === true && g5 === "hazir", `${a1.plan}, servis ${a1.servis}, ${g5}`);
  not("abonenin süresi kendi planından düşer", a2.kalan_sn < a1.kalan_sn && a2.kalan_sn >= a1.kalan_sn - 10, `${a1.kalan_sn} → ${a2.kalan_sn} sn`);
  not("ödenmiş süre ücretsiz sayaçlara yazılmaz", g6 === "hazir" && e4.paket_sn < e3.paket_sn && s1 === s0, `sayaç ${s0} → ${s1} sn, ek dakika ${e3.paket_sn} → ${e4.paket_sn} sn`);
  await ayar({ satis_acik: "0", ...once, inceleme_bitis: GECMIS });
}

// 11b) Bir mağazada yayında, ötekinde inceleme sürüyor (0.3.8): inceleme süresi yalnız yayındaki mağazadan gelenlerde biter.
//      Google onaylayınca uygulama kendiliğinden yayına girer; sunucu Play sayfasını her onluğun 6. dakikasında yoklar ve
//      yayin_android'i kendisi yazar (Android satışı kapalıyken yoklamaz).
{
  const fs = await import("node:fs");
  const PLAY = D + "/kayit/play-yayin.txt";
  const ayar = (alanlar) => fetch(`${YEREL}/yonetim/ayar?kod=${KOD}`, { method: "POST", body: new URLSearchParams(alanlar), redirect: "manual" });
  const oku = async (ad) => ((await al(`/yonetim?kod=${KOD}`)).metin.match(new RegExp(`name="${ad}" value="([^"]*)"`)) || [])[1];
  const hak = async (koken) => (await fetch(`${YEREL}/api/durum?cihaz=${rastgeleCihaz()}`, koken ? { headers: { Origin: koken } } : {}).then((r) => r.json())).hak_sn;
  const haklar = async () => [await hak("capacitor://localhost"), await hak("https://localhost"), await hak("")].join(" / ");
  const canli = async (platform) => {
    const d = ders({ cihaz: rastgeleCihaz(), enstruman: "gitar", ders: "gitar-1", adim: "3", platform, dil: "tr" });
    await d.acildi;
    const x = await d.bekleOlay((x) => x.type === "hoca.hazir" || x.type === "hoca.durdu", 10000, "giriş").catch(() => ({ type: "yok" }));
    d.gonder({ type: "bitir" });
    await bekle(300);
    d.ws.close();
    return x.kalan_sn ?? x.kod ?? x.type;
  };
  const once = Object.fromEntries(await Promise.all(["ip_gunluk_sn", "ucretsiz_sn", "satis_acik", "satis_android"].map(async (k) => [k, await oku(k)])));
  await ayar({ ip_gunluk_sn: "14400", ucretsiz_sn: "600", yayin_ios: "0", yayin_android: "0", satis_acik: "1", satis_android: "0", inceleme_bitis: new Date(Date.now() + 86400e3).toISOString() });
  const h0 = await haklar();
  not("inceleme, hiçbir mağazada yayında değil: herkese 60 dk", h0 === "3600 / 3600 / 3600", h0);
  await ayar({ yayin_android: "1" });
  const h1 = await haklar(), c1 = [await canli("ios"), await canli("android")];
  not("Play'de yayında: Android normal sürede, iPhone inceleme süresinde", h1 === "3600 / 600 / 600" && c1[0] === 3600 && c1[1] === 600, `${h1}, canlı ders ${c1.join(" / ")}`);
  await ayar({ yayin_android: "0", yayin_ios: "1" });
  const h2 = await haklar();
  not("App Store'da yayında: iPhone normal sürede, Android inceleme süresinde", h2 === "600 / 3600 / 600", h2);
  await ayar({ yayin_ios: "0" });

  const yokla = async () => {
    await fetch(`${YEREL}/cdn-cgi/handler/scheduled?cron=*+*+*+*+*&time=${Math.floor(Date.now() / 600e3) * 600e3 + 360e3}`);
    await bekle(1200);
    return oku("yayin_android");
  };
  fs.writeFileSync(PLAY, "com.vardan.enstruman");
  const y1 = await yokla(); // sayfa açık ama Android satışı kapalı
  await ayar({ satis_android: "1" });
  fs.rmSync(PLAY);
  const y2 = await yokla(); // satış açık, sayfa henüz yok
  fs.writeFileSync(PLAY, "com.vardan.enstruman");
  const y3 = await yokla(), h3 = await haklar();
  fs.rmSync(PLAY);
  not("Play yayını kendiliğinden görülür, Android'de inceleme süresi biter", y1 === "0" && y2 === "0" && y3 === "1" && h3 === "3600 / 600 / 600", `${[y1, y2, y3].join(", ")}; ${h3}`);
  await ayar({ yayin_ios: "0", yayin_android: "0", ...once, inceleme_bitis: "2026-01-01" });
}

// 12) Tanıtım sayfası (0.3.7): "/" tarayıcının dilinde, "/<dil>" o dilde açılır; mağaza düğmesi yalnız uygulama o mağazada
//     yayındayken görünür, değilse "Yakında". Boş gövdeli veri silme ve bildirim isteği sunucuyu düşürmez.
{
  const ayar = (alanlar) => fetch(`${YEREL}/yonetim/ayar?kod=${KOD}`, { method: "POST", body: new URLSearchParams(alanlar), redirect: "manual" });
  const iste = (yol, dil = "") => fetch(YEREL + yol, { headers: { "Accept-Language": dil } }).then(async (r) => ({ durum: r.status, metin: await r.text(), ust: r.headers }));
  const dili = (x) => (x.metin.match(/<html lang="([^"]+)"/) || [])[1];
  const APP = 'href="https://apps.apple.com/app/id6850371817"', PLAY = 'href="https://play.google.com/store/apps/details?id=com.vardan.enstruman"';
  await ayar({ yayin_ios: "0", yayin_android: "0" });
  const beklenen = [["/", "tr-TR,tr;q=0.9,en;q=0.8", "tr"], ["/", "sv-SE,ja;q=0.4,fr-CA;q=0.7", "fr"], ["/", "sv-SE,sv;q=0.9", "en"], ["/", "*", "en"], ["/", "", "en"], ["/pt", "tr", "pt-BR"], ["/ko/", "tr", "ko"]];
  const gelen = [];
  for (const [yol, dil, b] of beklenen) gelen.push([dili(await iste(yol, dil)), b]);
  not("tanıtım: dil seçimi", gelen.every(([a, b]) => a === b), gelen.map(([a]) => a).join(" "));
  const sayfalar = await Promise.all(["tr", "en", "es", "pt", "de", "fr", "it", "ja", "ko", "id"].map((d) => iste("/" + d)));
  not("tanıtım: 10 dil, mağaza öncesi düğme yok", sayfalar.every((s) => s.durum === 200 && s.metin.includes('class="yakinda"') && !s.metin.includes(APP) && !s.metin.includes(PLAY) && !s.metin.includes("apple-itunes-app") && !/<!--|\{\{|undefined/.test(s.metin)), sayfalar.map((s) => s.metin.length).join(" "));
  const dosyalar = [...new Set(sayfalar.flatMap((s) => [...s.metin.matchAll(/(?:src="|url\(|href="|content="https:\/\/enstruman\.vardan\.systems)(\/(?:site\/[^")]+|simge\.svg))/g)].map((m) => m[1])))];
  const kodlar = await Promise.all(dosyalar.map((y) => fetch(YEREL + y).then((r) => r.status)));
  not("tanıtım: görsel ve yazı tipleri açılıyor", dosyalar.length >= 13 && kodlar.every((k) => k === 200), `${dosyalar.length} dosya`);
  const kok = await iste("/", "tr");
  not("tanıtım: başlıklar", kok.ust.get("vary") === "Accept-Language" && /font-src 'self'/.test(kok.ust.get("content-security-policy") || ""), kok.ust.get("vary") || "vary yok");
  await ayar({ yayin_ios: "1" });
  const i = (await iste("/tr")).metin;
  not("tanıtım: yalnız App Store yayında", i.includes(APP) && !i.includes(PLAY) && i.includes("Google Play'de yakında") && !i.includes("Yakında App Store") && i.includes("app-id=6850371817"));
  await ayar({ yayin_android: "1" });
  const p = (await iste("/tr")).metin;
  not("tanıtım: iki mağaza yayında", p.includes(APP) && p.includes(PLAY) && !p.includes('class="yakinda"'));
  await ayar({ yayin_ios: "0", yayin_android: "0" });
  const harita = await iste("/sitemap.xml"), robot = await iste("/robots.txt");
  not("site haritası ve robots", harita.durum === 200 && (harita.metin.match(/<loc>/g) || []).length >= 12 && /Sitemap: https:\/\/enstruman\.vardan\.systems\/sitemap\.xml/.test(robot.metin), `${(harita.metin.match(/<loc>/g) || []).length} adres`);
  const bos = await Promise.all(["/api/sil", "/api/bildir"].map((y) => fetch(YEREL + y, { method: "POST", body: "null", headers: { "Content-Type": "application/json", Origin: "capacitor://localhost" } }).then((r) => r.status)));
  not("boş gövde sunucuyu düşürmez", bos.every((k) => k === 400), bos.join(" "));
}

// 13) OpenRouter bağlantıyı geri çevirirse (0.3.7): geçici retleri sunucu kendisi yeniden dener; olmazsa öğrenciye kendi dilinde
//     "çok yoğun" denir ("internetini kontrol et" değil) ve süresi işlemez. Bütçe azalınca ücretsiz denemeler durur, ödeyen girer.
{
  const fs = await import("node:fs");
  const { execFileSync } = await import("node:child_process");
  const RC = D + "/kayit/rc-durum.json";
  const d1 = (sorgu) => execFileSync("npx", ["wrangler", "d1", "execute", "enstruman-db", "--local", "--json", "--command", sorgu], { cwd: D + "/sunucu", encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  const ayar = (alanlar) => fetch(`${YEREL}/yonetim/ayar?kod=${KOD}`, { method: "POST", body: new URLSearchParams(alanlar), redirect: "manual" });
  const durumAl = (c, yokla = false) => fetch(`${YEREL}/api/durum?cihaz=${c}${yokla ? "&yokla=1" : ""}`).then((r) => r.json());
  const model = (yol) => fetch(MODEL + yol).then((r) => r.json());
  const modelGunluk = () => fetch(MODEL + "/gunluk").then((r) => r.text());
  const YARIN = new Date(Date.now() + 86400e3).toISOString(), GECMIS = "2026-01-01";
  const ANAHTAR_DOLU = JSON.stringify({ error: { code: 402, message: "Key limit exceeded", metadata: { limit_source: "openrouter_key_limit" } } });
  const HARCAMA = JSON.stringify({ error: { code: 402, message: "In-flight budget", metadata: { limit_source: "openrouter_in_flight_budget" } } });
  await ayar({ ip_gunluk_sn: "14400", ucretsiz_sn: "600", inceleme_bitis: GECMIS });
  const gir = async (ek = {}, cihaz = rastgeleCihaz(), ms = 15000) => {
    const t0 = Date.now();
    const d = ders({ cihaz, enstruman: "gitar", ders: "gitar-1", adim: "3", platform: "ios", dil: "tr", ...ek });
    await d.acildi;
    const x = await d.bekleOlay((x) => x.type === "hoca.hazir" || x.type === "hoca.durdu", ms, "giriş").catch(() => ({ type: "yok" }));
    const sn = (Date.now() - t0) / 1000;
    if (x.type === "hoca.hazir") d.gonder({ type: "bitir" });
    await bekle(500);
    d.ws.close();
    return { ...x, sn, cihaz };
  };

  await model("/red?durum=429&kac=1");
  const r1 = await gir();
  not("model bir kez meşgul: sunucu yeniden dener, ders açılır", r1.type === "hoca.hazir" && r1.sn >= 2 && r1.sn < 6, `${r1.type}, ${r1.sn.toFixed(1)} sn`);
  await model("/red?durum=402&kac=1&govde=" + encodeURIComponent(HARCAMA));
  const r2 = await gir();
  not("henüz düşmemiş harcama (402) geçicidir", r2.type === "hoca.hazir", `${r2.type}, ${r2.sn.toFixed(1)} sn`);
  await model("/red?durum=402&kac=9&govde=" + encodeURIComponent(ANAHTAR_DOLU));
  const r3 = await gir({ dil: "de" }), k3 = await durumAl(r3.cihaz);
  not("anahtar bütçesi bitti: beklemeden, öğrencinin dilinde söylenir", r3.kod === "yogun" && /ausgelastet/.test(r3.neden) && r3.sn < 2, `${r3.kod}: ${r3.neden} ${r3.sn.toFixed(1)} sn`);
  not("bağlanamayan derste süre işlemez", k3.kalan_sn === 600, `${k3.kalan_sn} sn`);
  const r4 = await gir({ devam: "1", dondu: "0" });
  not("bütçe bittiyse kopan ders de boşuna denemez", r4.kod === "yogun", r4.kod);
  await model("/red?durum=503&kac=9");
  const r5 = await gir({ devam: "1", dondu: "0" }), r6 = await gir({ dil: "ja" }), k6 = await durumAl(r6.cihaz);
  not("geçici arıza: kopan derste telefon denemeyi sürdürür", r5.kod === "yukari_503", r5.kod);
  not("geçici arıza geçmezse yeni derste çok yoğun denir, süre işlemez", r6.kod === "yogun" && /混み合/.test(r6.neden) && r6.sn > 5 && r6.sn < 10 && k6.kalan_sn === 600, `${r6.kod}, ${r6.sn.toFixed(1)} sn, ${k6.kalan_sn} sn kaldı`);
  {
    const cihaz = rastgeleCihaz();
    const d = ders({ cihaz, enstruman: "gitar", ders: "gitar-1", adim: "3", platform: "ios", dil: "tr" });
    await d.acildi;
    await bekle(4000);
    d.ws.close();
    await bekle(3500);
    const k = await durumAl(cihaz);
    not("hoca bağlanmadan vazgeçilen derste süre işlemez", k.kalan_sn === 600, `${k.kalan_sn} sn kaldı`);
  }
  await model("/red?durum=429&kac=0");

  // Telefon bağlanır bağlanmaz kapanırsa ders açık kalmaz.
  {
    const cihaz = rastgeleCihaz();
    const d = ders({ cihaz, enstruman: "gitar", ders: "gitar-1", adim: "3", platform: "ios", dil: "tr" });
    await d.acildi;
    d.ws.close();
    await bekle(3500);
    const k = await durumAl(cihaz), acik = (await modelGunluk()).split("\n").filter((s) => /^\S+ (upgrade|kapandi)/.test(s)).slice(-2).join(" | ");
    not("hemen kapanan ders açık kalmaz", k.kalan_sn >= 598, `${k.kalan_sn} sn kaldı; ${acik.slice(0, 120)}`);
  }

  // Kalan bütçe: on dakikada bir ölçülür (scheduled); burada yönetim kanalından ölçtürülür.
  const olc = async (kalan) => {
    await model("/butce?kalan=" + kalan);
    d1(`INSERT INTO kayit (zaman, tur, veri) VALUES (${Date.now()}, 'iste', '{"is":"anahtar_durumu"}')`);
    await fetch(YEREL + "/__scheduled?cron=*+*+*+*+*");
    await bekle(1500);
  };
  await olc(3.2);
  const b1 = await gir(), b1d = await durumAl(b1.cihaz);
  not("bütçe azaldı: ücretsiz deneme durur", b1.kod === "gunluk_tavan" && b1d.servis === false && b1d.servis_neden === "yogun", `${b1.kod}, servis ${b1d.servis}`);
  await ayar({ inceleme_bitis: YARIN });
  const b2 = await gir();
  not("bütçe az ama mağaza incelemesi sürüyor: ders açılır", b2.type === "hoca.hazir", b2.kod || b2.type);
  await ayar({ inceleme_bitis: GECMIS, satis_acik: "1", rc_ios: "appl_yerel_deneme" });
  const odeyen = rastgeleCihaz();
  fs.writeFileSync(RC, JSON.stringify({ ...JSON.parse(fs.readFileSync(RC, "utf8")), [odeyen]: { entitlements: {}, subscriptions: {}, non_subscriptions: { enstruman_ek_10: [{ id: "paket-" + odeyen, purchase_date: new Date().toISOString(), store: "app_store", is_sandbox: true }] } } }));
  await durumAl(odeyen, true);
  const b3 = await gir({}, odeyen), b4 = await gir();
  not("bütçe az: ek dakikası olan derse girer, ücretsiz deneme girmez", b3.type === "hoca.hazir" && b4.kod === "gunluk_tavan", `${b3.kod || b3.type}, ${b4.kod || b4.type}`);
  const po = await fetch(`${YEREL}/api/panel-ozet?_ip=178.105.28.169`).then((r) => r.json());
  not("panel özetinde kalan bütçe", po.butce?.kalan_usd === 3.2 && po.butce?.limit_usd === 20 && Date.now() - po.butce?.olcum_ts < 60000, JSON.stringify(po.butce));
  await olc(19.58);
  const b5 = await gir();
  not("sınır yükselince ücretsiz deneme yeniden açılır", b5.type === "hoca.hazir", b5.kod || b5.type);
  await ayar({ satis_acik: "0", inceleme_bitis: GECMIS });
}

const kalan = sonuc.filter((s) => !s.ok).length;
console.log(`\n${sonuc.length - kalan}/${sonuc.length} geçti`);
process.exit(kalan ? 1 : 0);
