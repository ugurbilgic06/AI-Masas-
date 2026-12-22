// Xcode'un sahte mağazası için ürün dosyası (.storekit): kimlik, fiyat, dönem ve seviye mağaza listesinden (magaza/liste.en.json).
// Kullanım: node urunler.mjs çıktı.storekit
import { readFileSync, writeFileSync } from "node:fs";

const { urunler } = JSON.parse(readFileSync(new URL("../../magaza/liste.en.json", import.meta.url), "utf8"));
const GRUP = "20000001";
const ortak = (u, i) => ({
  displayPrice: String(u.fiyat_usd),
  familyShareable: false,
  internalID: String(20000011 + i),
  localizations: [{ description: u.aciklama, displayName: u.ad, locale: "en_US" }],
  productID: u.kimlik,
  referenceName: u.referans,
});
const dosya = {
  identifier: "MANTIA01",
  nonRenewingSubscriptions: [],
  products: urunler.flatMap((u, i) => (u.tur === "abonelik" ? [] : [{ ...ortak(u, i), type: "Consumable" }])),
  settings: { _failTransactionsEnabled: false, _locale: "en_US", _storefront: "USA", _storeKitErrors: [] },
  subscriptionGroups: [
    {
      id: GRUP,
      localizations: [],
      name: "Mantia",
      subscriptions: urunler.flatMap((u, i) =>
        u.tur === "abonelik"
          ? [{ ...ortak(u, i), adHocOffers: [], codeOffers: [], groupNumber: u.seviye, introductoryOffer: null, recurringSubscriptionPeriod: u.sure, subscriptionGroupID: GRUP, type: "RecurringSubscription" }]
          : [],
      ),
    },
  ],
  version: { major: 3, minor: 0 },
};
writeFileSync(process.argv[2], JSON.stringify(dosya, null, 2) + "\n");
console.log(`${dosya.products.length} paket, ${dosya.subscriptionGroups[0].subscriptions.length} abonelik`);
