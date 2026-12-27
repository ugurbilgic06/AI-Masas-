// Vardan paneli özeti (/api/panel-ozet) ve kimliksiz açılış sayacı (/api/acilis) denemesi: yerel sunucuda (deneme/baslat.sh)
// biçimi, sayımı ve gizliliği denetler. Türkiye gece yarısına (UTC 21.00) denk getirme: bugünün farkları kayar.
// Çalıştır: node sofrato/deneme/panel.mjs
const SUNUCU = process.env.SUNUCU || "http://127.0.0.1:8787";
let gecen = 0;
let kalan = 0;
const bak = (ad, kosul, ek = "") => {
  if (kosul) gecen++;
  else kalan++;
  console.log(`${kosul ? "GEÇTİ" : "KALDI"}  ${ad}${ek ? `  (${ek})` : ""}`);
};

const sayiMi = (x) => typeof x === "number" && x >= 0;

// Kimliksiz açılış sayacı: önce bugünkü sayılar, sonra iki açılış ve bilinmeyen platform. ?_ip= yerelde ağı taklit eder
// (her çalıştırmada yeni ağ: deneme aynı gün tekrar çalışabilsin).
const ozet = async () => (await fetch(`${SUNUCU}/api/panel-ozet`)).json();
const acilis = (govde, ip) =>
  fetch(`${SUNUCU}/api/acilis?_ip=${ip}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(govde) });
const say = (g, alan, p) => g?.[alan]?.[p] ?? 0;
const ag1 = "t" + Math.random().toString(36).slice(2, 10);
const once = (await ozet()).gunler.at(-1);
const a1 = await acilis({ p: "ios", ilk: true, cihaz: "saklanmamali-1234567890abcdef" }, ag1);
const a2 = await acilis({ p: "android", ilk: false }, ag1);
const a3 = await acilis({ p: "masaustu" }, ag1);
const a4 = await fetch(`${SUNUCU}/api/acilis?_ip=${ag1}`, { method: "POST", body: "bozuk" });
bak("açılış: ios ve android 200, bilinmeyen platform ve bozuk gövde 400", a1.status === 200 && a2.status === 200 && a3.status === 400 && a4.status === 400, [a1, a2, a3, a4].map((x) => x.status).join(" "));

const r = await fetch(`${SUNUCU}/api/panel-ozet`);
bak("yerelden 200", r.status === 200, String(r.status));
const d = await r.json();
bak("v 2 ve ölçüm zamanı", d.v === 2 && typeof d.olcum_ts === "number" && /^\d{4}-\d{2}-\d{2}$/.test(d.olcum_bas));
bak("ekip denemeleri ayrılamıyor: ekip_dahil true", d.ekip_dahil === true);
const gunler = d.gunler || [];
bak("en çok 35 gün, eskiden yeniye, bugün sonda", gunler.length >= 1 && gunler.length <= 35 && gunler.every((g, i) => i === 0 || gunler[i - 1].gun < g.gun));
bak("ilk gün ölçüm başından önce değil", gunler.length && gunler[0].gun >= d.olcum_bas);
const bugun = gunler.at(-1);
bak("bugün aktif ios +1, yeni ios +1", say(bugun, "aktif", "ios") - say(once, "aktif", "ios") === 1 && say(bugun, "yeni", "ios") - say(once, "yeni", "ios") === 1);
bak("bugün aktif android +1, yeni android değişmez", say(bugun, "aktif", "android") - say(once, "aktif", "android") === 1 && say(bugun, "yeni", "android") === say(once, "yeni", "android"));
// Açılış ölçümü başlamadan önceki günler null; başladıktan sonra her gün ios ve android anahtarı var (sayı ya da o platform
// henüz sayılmadıysa null), değerler sayı. Hesap olmadığından kayit alanı yok.
const ilkOlcum = gunler.findIndex((g) => g.aktif !== null);
const platformDegeri = (o) => o && "ios" in o && "android" in o && Object.values(o).every((v) => v === null || sayiMi(v));
bak(
  "aktif/yeni: ölçüm öncesi null, sonrası platform başına sayı; kayit alanı yok",
  ilkOlcum >= 0 &&
    gunler.every((g, i) => (i < ilkOlcum ? g.aktif === null && g.yeni === null : platformDegeri(g.aktif) && platformDegeri(g.yeni))) &&
    gunler.every((g) => !("kayit" in g))
);
const adlar = Object.entries(d.adlar || {});
bak("en çok 12 bölüm, anahtar [a-z0-9_] 2-30, ad 30 karakteri geçmez", adlar.length && adlar.length <= 12 && adlar.every(([k, a]) => /^[a-z0-9_]{2,30}$/.test(k) && a.length <= 30));
bak(
  "her bölüm sayı ya da null, adı var",
  gunler.every((g) => Object.entries(g.kullanim).every(([k, v]) => d.adlar[k] && (v === null || (sayiMi(v.kisi) && sayiMi(v.adet) && (v.dakika === undefined || sayiMi(v.dakika))))))
);
bak(
  "canlı şef toplamı alt bölümlerin toplamına eşit",
  gunler.every((g) => {
    const k = g.kullanim;
    const alt = ["tarifle_pisirme", "sef_okulu", "serbest_pisirme", "acil_sef", "sofra_kur", "sefe_sor"].reduce((s, b) => s + (k[b]?.adet ?? 0), 0);
    return k.canli_sef.adet === alt;
  })
);
const metin = JSON.stringify(d);
bak("cihaz kimliği, IP ya da e-posta yok", !/[0-9a-f]{8}-[0-9a-f]{4}|\b\d{1,3}(\.\d{1,3}){3}\b|@|saklanmamali/.test(metin));

// Aynı ağdan günde en çok 300 açılış sayılır; fazlası ok döner (uygulama yeniden denemesin) ama sayılmaz.
const ag2 = "t" + Math.random().toString(36).slice(2, 10);
const webOnce = say((await ozet()).gunler.at(-1), "aktif", "web");
let son;
for (let i = 0; i < 302; i++) son = await acilis({ p: "web", ilk: false }, ag2);
const webSonra = say((await ozet()).gunler.at(-1), "aktif", "web");
bak("aynı ağdan günde en çok 300 sayım, fazlası ok döner ama sayılmaz", son.status === 200 && webSonra - webOnce === 300, `${webSonra - webOnce}`);
bak("web yalnız sayıldıysa görünür", "web" in (await ozet()).gunler.at(-1).aktif);
// Panel adresi dışından (yerel olmayan ana makine adı, başka IP) sayfa yokmuş gibi 404. fetch Host başlığını
// değiştirmediği için http ile gönderilir.
const { request } = await import("node:http");
const yabanci = await new Promise((tamam, hata) => {
  const u = new URL(`${SUNUCU}/api/panel-ozet`);
  const q = request({ host: u.hostname, port: u.port, path: u.pathname, headers: { Host: "sofrato.vardan.systems" } }, (y) => (y.resume(), tamam(y.statusCode)));
  q.on("error", hata);
  q.end();
});
bak("başka adres ve IP'ye 404", yabanci === 404, String(yabanci));
console.log(`\nÖZET: ${gecen} / ${gecen + kalan} geçti`);
process.exit(kalan ? 1 : 0);
