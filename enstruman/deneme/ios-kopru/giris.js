// iOS köprü denemesinin sayfası: Svelte'in $state ile sardığı nesne (Proxy) telefonun yerel tarafına geçebiliyor mu?
// Capacitor iOS'ta veriyi olduğu gibi webkit.messageHandlers.bridge.postMessage'a verir (Android'de JSON metni yapar).
import { proxy } from "svelte/internal/client";

const paket = () => ({
  identifier: "$rc_monthly",
  packageType: "MONTHLY",
  presentedOfferingContext: { offeringIdentifier: "default", placementIdentifier: null, targetingContext: null },
  product: { identifier: "enstruman_hoca_aylik", priceString: "₺349,99", price: 349.99, currencyCode: "TRY", discounts: [], introPrice: null },
});
const yolla = (ad, aPackage) => {
  try {
    webkit.messageHandlers.bridge.postMessage({ type: "message", callbackId: ad, pluginId: "Purchases", methodName: "purchasePackage", options: { aPackage } });
    return "gitti";
  } catch (e) {
    return `HATA ${e.name}: ${e.message}`;
  }
};
const klon = (v) => {
  try {
    return structuredClone(v) && "olur";
  } catch (e) {
    return `HATA ${e.name}`;
  }
};

const durum = proxy([paket()]); // let paketler = $state([...])
const secilen = durum.find((p) => p.identifier === "$rc_monthly"); // $derived(paketler.find(...))
const sonuc = {
  duz: yolla("duz", paket()),
  svelte: yolla("svelte", secilen),
  kopya: yolla("kopya", JSON.parse(JSON.stringify(secilen))),
  structuredClone: klon(secilen),
};
webkit.messageHandlers.sonuc.postMessage(JSON.stringify(sonuc));
