// Vardan paneli özeti (/api/panel-ozet) denemesi: yerel sunucuda (deneme/baslat.sh) biçimi ve gizliliği denetler.
// Çalıştır: node sofrato/deneme/panel.mjs
const SUNUCU = process.env.SUNUCU || "http://127.0.0.1:8787";
let gecen = 0;
let kalan = 0;
const bak = (ad, kosul, ek = "") => {
  if (kosul) gecen++;
  else kalan++;
  console.log(`${kosul ? "GEÇTİ" : "KALDI"}  ${ad}${ek ? `  (${ek})` : ""}`);
};

const r = await fetch(`${SUNUCU}/api/panel-ozet`);
bak("yerelden 200", r.status === 200, String(r.status));
const d = await r.json();
bak("v 2 ve ölçüm zamanı", d.v === 2 && typeof d.olcum_ts === "number" && /^\d{4}-\d{2}-\d{2}$/.test(d.olcum_bas));
bak("ekip denemeleri ayrılamıyor: ekip_dahil true", d.ekip_dahil === true);
const gunler = d.gunler || [];
bak("en çok 35 gün, eskiden yeniye, bugün sonda", gunler.length >= 1 && gunler.length <= 35 && gunler.every((g, i) => i === 0 || gunler[i - 1].gun < g.gun));
bak("ilk gün ölçüm başından önce değil", gunler.length && gunler[0].gun >= d.olcum_bas);
bak("açılış ölçülmüyor: aktif ve yeni null, kayit alanı yok", gunler.every((g) => g.aktif === null && g.yeni === null && !("kayit" in g)));
const adlar = Object.entries(d.adlar || {});
bak("en çok 12 bölüm, anahtar [a-z0-9_] 2-30, ad 30 karakteri geçmez", adlar.length && adlar.length <= 12 && adlar.every(([k, a]) => /^[a-z0-9_]{2,30}$/.test(k) && a.length <= 30));
const sayiMi = (x) => typeof x === "number" && x >= 0;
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
bak("cihaz kimliği, IP ya da e-posta yok", !/[0-9a-f]{8}-[0-9a-f]{4}|\b\d{1,3}(\.\d{1,3}){3}\b|@/.test(metin));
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
