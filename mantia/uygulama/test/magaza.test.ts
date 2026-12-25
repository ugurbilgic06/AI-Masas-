// Mağaza alımı: paket telefonun yerel tarafına düz nesne olarak gitmeli. iPhone'un web görünümü (postMessage) ekranın
// durumundan gelen sarılı nesneyi structuredClone gibi reddeder; Android'de JSON metni gittiği için sorun görünmez.
import { afterEach, expect, test, vi } from "vitest";
import { satinAl, type Paket } from "../src/cekirdek/magaza";

const paket = {
  identifier: "$rc_monthly",
  packageType: "MONTHLY",
  presentedOfferingContext: { offeringIdentifier: "default", placementIdentifier: null },
  product: { identifier: "mantia_plus_aylik", priceString: "$6.99", subscriptionPeriod: "P1M" },
} as Paket;
const sar = <T extends object>(o: T): T => new Proxy(o, { get: (h, k, r) => ((d) => (d && typeof d === "object" ? sar(d) : d))(Reflect.get(h, k, r)) });
const magaza = (purchasePackage: (o: unknown) => Promise<unknown>) => vi.stubGlobal("Capacitor", { getPlatform: () => "ios", Plugins: { Purchases: { purchasePackage } } });
afterEach(() => vi.unstubAllGlobals());

test("sarılı paket telefona düz nesne olarak gider", async () => {
  const giden: unknown[] = [];
  magaza(async (o) => void giden.push(structuredClone(o)));
  expect(() => structuredClone(sar(paket))).toThrow();
  expect(await satinAl(sar(paket))).toBe("tamam");
  expect(giden).toEqual([{ aPackage: paket }]);
});

test("vazgeçme ve mağaza hatası ayrılır", async () => {
  magaza(() => Promise.reject({ userCancelled: true }));
  expect(await satinAl(paket)).toBe("vazgecti");
  magaza(() => Promise.reject({ code: "10" }));
  expect(await satinAl(paket)).toBe("hata");
  magaza(() => Promise.reject({ code: "20" }));
  expect(await satinAl(paket)).toBe("bekliyor");
});
