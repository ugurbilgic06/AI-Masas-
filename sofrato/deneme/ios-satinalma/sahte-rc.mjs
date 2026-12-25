// RevenueCat sunucusunun taklidi (yalnız iPhone satın alma denemesi, calistir.sh). Uygulamadaki gerçek eklentiye teklifleri
// gerçek projedeki ad ve ürünlerle verir, telefonun gönderdiği makbuzu müşteriye yazar; Sofrato'nun sunucusu da müşteriyi
// buradan okur. Geri yüklemede alım, gerçekte olduğu gibi yeni telefona geçer. Gerçek anahtar ve kayıt gerekmez.
// Kullanım: node sahte-rc.mjs <günlük dosyası> [kapı]
import { appendFileSync } from "node:fs";
import { createServer } from "node:http";

const [, , GUNLUK, KAPI = "8791"] = process.argv;
const TEKLIFLER = {
  default: { $rc_monthly: "sofrato_sef_aylik", $rc_custom_bassef: "sofrato_bassef_aylik", $rc_annual: "sofrato_sef_yillik" },
  ek_dakika: { $rc_custom_ek_10: "sofrato_ek_10", $rc_custom_ek_30: "sofrato_ek_30" },
};
const HAK = { sofrato_sef_aylik: "sef", sofrato_sef_yillik: "sef", sofrato_bassef_aylik: "bassef" };
/** Mağazadaki işlem numarası → { urun, sahip, zaman } */
const alimlar = new Map();

const zaman = (ms = Date.now()) => new Date(ms).toISOString().replace(/\.\d+Z$/, "Z");
function musteri(id) {
  const benim = [...alimlar].filter(([, a]) => a.sahip === id);
  const alim = (no, a) => ({ purchase_date: zaman(a.zaman), original_purchase_date: zaman(a.zaman), is_sandbox: true, store: "app_store", store_transaction_id: no });
  const subscriber = { original_app_user_id: id, original_application_version: "1.0", original_purchase_date: zaman(), first_seen: zaman(), last_seen: zaman(), management_url: null, other_purchases: {}, subscriptions: {}, entitlements: {}, non_subscriptions: {} };
  for (const [no, a] of benim) {
    const hak = HAK[a.urun];
    if (!hak) {
      (subscriber.non_subscriptions[a.urun] ??= []).push({ ...alim(no, a), id: `rc_${no}` });
      continue;
    }
    const bitis = zaman(a.zaman + 30 * 864e5);
    subscriber.subscriptions[a.urun] = { ...alim(no, a), expires_date: bitis, grace_period_expires_date: null, billing_issues_detected_at: null, unsubscribe_detected_at: null, refunded_at: null, period_type: "normal", ownership_type: "PURCHASED" };
    subscriber.entitlements[hak] = { product_identifier: a.urun, purchase_date: zaman(a.zaman), expires_date: bitis, grace_period_expires_date: null };
  }
  return { request_date: zaman(), request_date_ms: Date.now(), subscriber };
}
/** Bir işlemin (JWS) içeriği: ürün ve işlem numarası. */
const islem = (jws) => {
  try { return JSON.parse(Buffer.from(jws.split(".")[1], "base64url")); } catch { return {}; }
};
/**
 * Telefonun gönderdiği makbuzdaki işlemler. Eklenti gerçek mağazada tek işlemin JWS'ini, Xcode'un sahte mağazasında ise bütün
 * işlemlerin JWS listesini taşıyan base64 kodlu bir JSON gönderir (purchases-ios, StoreKit2Receipt); alım yokken liste boştur.
 */
function makbuz(token = "") {
  let liste = [token];
  if (!token.includes(".")) {
    try { liste = JSON.parse(Buffer.from(token, "base64")).transactions ?? []; } catch { liste = []; }
  }
  return liste.map(islem).map((m) => ({ urun: m.productId, no: m.originalTransactionId ?? m.transactionId })).filter((m) => m.urun && m.no != null);
}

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
      const gelen = makbuz(g.fetch_token);
      for (const { urun, no } of gelen) alimlar.set(String(no), { zaman: Date.now(), ...alimlar.get(String(no)), urun, sahip: g.app_user_id });
      ek = ` ürün ${gelen.map((m) => `${m.urun} (işlem ${m.no})`).join(", ") || "yok"}, müşteri ${g.app_user_id}, geri yükleme ${!!g.is_restore}, fiyat ${g.price ?? "-"} ${g.currency ?? ""}`;
      v = musteri(g.app_user_id);
    } else if (kisi?.[2]) {
      v = { current_offering_id: "default", offerings: Object.entries(TEKLIFLER).map(([ad, p]) => ({ identifier: ad, description: ad, packages: Object.entries(p).map(([k, u]) => ({ identifier: k, platform_product_identifier: u })) })) };
    } else if (kisi) v = musteri(decodeURIComponent(kisi[1]));
    else if (yol === "/v1/product_entitlement_mapping") v = { product_entitlement_mapping: Object.fromEntries(Object.entries(HAK).map(([u, h]) => [u, { product_identifier: u, entitlements: [h] }])) };
    else if (istek.method === "POST") v = {}; // nitelikler, olaylar
    appendFileSync(GUNLUK, `${istek.method} ${yol} ${v ? 200 : 404}${ek}\n`);
    yanit.writeHead(v ? 200 : 404, { "content-type": "application/json" });
    yanit.end(JSON.stringify(v ?? { code: 7259, message: "Not found." }));
  });
}).listen(+KAPI, "127.0.0.1", () => appendFileSync(GUNLUK, "hazır\n"));
