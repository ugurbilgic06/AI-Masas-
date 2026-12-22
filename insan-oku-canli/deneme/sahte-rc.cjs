// Yerel deneme: sahte RevenueCat (GET /v1/subscribers/:id), 8792. Üyelik kimliğine göre hazır yanıt döner.
// Canlıda kullanılmaz: worker yalnız RC_TABAN değişkeni varken buraya sorar (deneme/wrangler.toml).
const http = require("http");
const GUN = 86400e3;
const iso = (t) => new Date(t).toISOString();
const sayac = {};
const abonelik = (urun, ilkGun, bitisGun, magaza = "app_store") => ({
  [urun]: { original_purchase_date: iso(Date.now() - ilkGun * GUN), purchase_date: iso(Date.now() - 5 * GUN), expires_date: iso(Date.now() + bitisGun * GUN), store: magaza, is_sandbox: true },
});
const yetki = (urun, bitisGun, plan) => ({ expires_date: iso(Date.now() + bitisGun * GUN), grace_period_expires_date: null, product_identifier: urun, purchase_date: iso(Date.now() - 5 * GUN), ...(plan ? { product_plan_identifier: plan } : {}) });
const ek = (id, gunOnce) => ({ id, purchase_date: iso(Date.now() - gunOnce * GUN), store: "app_store", is_sandbox: true, store_transaction_id: "st_" + id });
const yanitlar = {
  "test-pro-aylik-0001": () => ({ entitlements: { pro: yetki("com.insanoku.app.pro.aylik", 20) }, subscriptions: abonelik("com.insanoku.app.pro.aylik", 40, 20) }),
  "test-ultra-yillik-0001": () => ({ entitlements: { pro: yetki("com.insanoku.app.ultra.yillik", 250), ultra: yetki("com.insanoku.app.ultra.yillik", 250) }, subscriptions: abonelik("com.insanoku.app.ultra.yillik", 115, 250) }),
  "test-play-pro-0001": () => ({ entitlements: { pro: yetki("pro", 25, "aylik") }, subscriptions: abonelik("pro:aylik", 5, 25, "play_store") }),
  "test-bitmis-0001": () => ({ entitlements: { pro: yetki("com.insanoku.app.pro.aylik", -2) }, subscriptions: abonelik("com.insanoku.app.pro.aylik", 60, -2) }),
  "test-ek-0001": () => ({ non_subscriptions: { "com.insanoku.app.canli10": [ek("rcek_1", 1)], "com.insanoku.app.canli30": [ek("rcek_2", 2)], "baska.urun": [ek("rcek_x", 1)] } }),
  // Aynı satın alma başka üyelikte (geri yüklemeyle taşındı): kalan dakikası da taşınmalı
  "test-ek-0002": () => ({ non_subscriptions: { "com.insanoku.app.canli10": [ek("rcek_1", 1)] } }),
  "test-eski-ek-0001": () => ({ non_subscriptions: { "com.insanoku.app.canli10": [ek("rcek_eski", 400)] } }),
};
http
  .createServer((req, res) => {
    const m = req.url.match(/^\/v1\/subscribers\/([^/?]+)/);
    const yetkili = String(req.headers.authorization || "").startsWith("Bearer ");
    if (!m || !yetkili) {
      res.writeHead(401, { "Content-Type": "application/json" });
      return res.end("{}");
    }
    const id = decodeURIComponent(m[1]);
    sayac[id] = (sayac[id] || 0) + 1;
    console.log(new Date().toISOString().slice(11, 19), "rc", id, "okuma", sayac[id], req.headers["x-platform"] || "");
    const f = yanitlar[id];
    const abone = { original_app_user_id: id, entitlements: {}, subscriptions: {}, non_subscriptions: {}, ...(f ? f() : {}) };
    // "test-yavas-" ile başlayan üyelik geç yanıtlanır: hak okunurken kapanan telefon denemesi (yogun-deneme.cjs).
    setTimeout(() => {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ request_date: iso(Date.now()), subscriber: abone }));
    }, id.startsWith("test-yavas-") ? 900 : 0);
  })
  .listen(8792, "127.0.0.1", () => console.log("sahte RevenueCat 8792"));
