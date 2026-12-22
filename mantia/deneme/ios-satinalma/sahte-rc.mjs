// RevenueCat sunucusunun taklidi (yalnız iPhone satın alma denemesi, calistir.sh): teklifler gerçek projedeki ad ve
// ürünlerle verilir, telefonun gönderdiği makbuzdaki ürün müşteriye yazılır. Gerçek anahtar ve gerçek kayıt gerekmez.
// Kullanım: node sahte-rc.mjs günlük-dosyası [kapı]
import { appendFileSync } from "node:fs";
import { createServer } from "node:http";

const [, , GUNLUK, KAPI = "8095"] = process.argv;
const TEKLIFLER = {
  default: { $rc_monthly: "mantia_plus_aylik", $rc_annual: "mantia_plus_yillik", $rc_custom_pro_aylik: "mantia_pro_aylik", $rc_custom_pro_yillik: "mantia_pro_yillik" },
  dakika: { $rc_custom_dk_15: "mantia_dk_15", $rc_custom_dk_45: "mantia_dk_45" },
};
const HAK = { mantia_plus_aylik: ["plus"], mantia_plus_yillik: ["plus"], mantia_pro_aylik: ["pro"], mantia_pro_yillik: ["pro"] };
const alinan = new Map(); // müşteri → ürünler

const zaman = (gun = 0) => new Date(Date.now() + gun * 864e5).toISOString().replace(/\.\d+Z$/, "Z");
const nesne = (liste, f) => Object.fromEntries(liste.map(f));
function musteri(id) {
  const urunler = [...(alinan.get(id) ?? [])];
  const abonelik = urunler.filter((u) => HAK[u]);
  const alim = { purchase_date: zaman(), original_purchase_date: zaman(), is_sandbox: true, store: "app_store", store_transaction_id: "1" };
  return {
    request_date: zaman(),
    request_date_ms: Date.now(),
    subscriber: {
      original_app_user_id: id,
      original_application_version: "1.0",
      original_purchase_date: zaman(),
      first_seen: zaman(),
      last_seen: zaman(),
      management_url: null,
      other_purchases: {},
      subscriptions: nesne(abonelik, (u) => [u, { ...alim, expires_date: zaman(30), grace_period_expires_date: null, billing_issues_detected_at: null, unsubscribe_detected_at: null, refunded_at: null, period_type: "normal", ownership_type: "PURCHASED" }]),
      entitlements: nesne(abonelik.flatMap((u) => HAK[u].map((h) => [h, u])), ([h, u]) => [h, { product_identifier: u, purchase_date: zaman(), expires_date: zaman(30), grace_period_expires_date: null }]),
      non_subscriptions: nesne(urunler.filter((u) => !HAK[u]), (u) => [u, [{ ...alim, id: u }]]),
    },
  };
}
/** Makbuz (JWS) içindeki ürün; istek ürünü ayrıca yazmıyorsa. */
const makbuzUrunu = (jws = "") => {
  try { return JSON.parse(Buffer.from(jws.split(".")[1], "base64url")).productId; } catch { return null; }
};

createServer((istek, yanit) => {
  let govde = "";
  istek.on("data", (d) => (govde += d));
  istek.on("end", () => {
    const yol = new URL(istek.url, "http://x").pathname.replace(/\/{2,}/g, "/");
    const g = (() => { try { return JSON.parse(govde); } catch { return {}; } })();
    let v = null;
    let ek = "";
    const kisi = yol.match(/^\/v1\/subscribers\/([^/]+)(\/offerings)?$/);
    if (yol === "/v1/receipts") {
      const urun = g.product_id ?? makbuzUrunu(g.fetch_token);
      if (urun) alinan.set(g.app_user_id, (alinan.get(g.app_user_id) ?? new Set()).add(urun));
      ek = ` ürün ${urun}, müşteri ${g.app_user_id}, fiyat ${g.price ?? "-"} ${g.currency ?? ""}`;
      v = musteri(g.app_user_id);
    } else if (kisi?.[2]) {
      v = { current_offering_id: "default", offerings: Object.entries(TEKLIFLER).map(([ad, p]) => ({ identifier: ad, description: ad, packages: Object.entries(p).map(([k, u]) => ({ identifier: k, platform_product_identifier: u })) })) };
    } else if (kisi) v = musteri(decodeURIComponent(kisi[1]));
    else if (yol === "/v1/product_entitlement_mapping") v = { product_entitlement_mapping: nesne(Object.keys(HAK), (u) => [u, { product_identifier: u, entitlements: HAK[u] }]) };
    else if (istek.method === "POST") v = {}; // nitelikler, olaylar
    appendFileSync(GUNLUK, `${istek.method} ${yol} ${v ? 200 : 404}${ek}\n`);
    yanit.writeHead(v ? 200 : 404, { "content-type": "application/json" });
    yanit.end(JSON.stringify(v ?? { code: 7259, message: "Not found." }));
  });
}).listen(+KAPI, "127.0.0.1", () => appendFileSync(GUNLUK, "hazır\n"));
