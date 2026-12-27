import { afterEach, describe, expect, it } from "vitest";
import { paketBilgi, satinAl, type Paket } from "../src/cekirdek/magaza";

// Mirac 21 Ara 17.11 UTC fiyat kararı: Türkiye (TL) Hoca 45 / Usta 65 dk, dışarısı Hoca 60 / Usta 150 dk; yıllık Hoca'nın aylığı.
const planlar = { hoca_dk: 45, usta_dk: 65, hoca_dk_dis: 60, usta_dk_dis: 150 };
const paket = (id: string, para: string, yillik = false): Paket => ({
  identifier: yillik ? "$rc_annual" : "$rc_monthly",
  packageType: yillik ? "ANNUAL" : "MONTHLY",
  product: { identifier: id, priceString: "x", currencyCode: para, subscriptionPeriod: yillik ? "P1Y" : "P1M" },
});

describe("plan dakikası mağaza bölgesine göre", () => {
  it("TL mağazası Türkiye dakikalarını gösterir", () => {
    expect(paketBilgi(paket("enstruman_hoca_aylik", "TRY"), planlar).dkAy).toBe(45);
    expect(paketBilgi(paket("enstruman_usta_aylik", "TRY"), planlar).dkAy).toBe(65);
    expect(paketBilgi(paket("enstruman_hoca_yillik", "TRY", true), planlar)).toMatchObject({ dkAy: 45, yillik: true, plan: "hoca" });
  });
  it("diğer para birimleri dış dakikaları gösterir", () => {
    expect(paketBilgi(paket("enstruman_hoca_aylik", "USD"), planlar).dkAy).toBe(60);
    expect(paketBilgi(paket("enstruman_usta_aylik", "EUR"), planlar).dkAy).toBe(150);
    expect(paketBilgi(paket("enstruman_hoca_yillik", "JPY", true), planlar).dkAy).toBe(60);
  });
  it("sunucu dakikaları bilinmiyorsa karar değerleri kullanılır", () => {
    expect(paketBilgi(paket("enstruman_usta_aylik", "USD")).dkAy).toBe(150);
    expect(paketBilgi(paket("enstruman_usta_aylik", "TRY")).dkAy).toBe(65);
  });
});

describe("satın alma çağrısı", () => {
  type Kuresel = { Capacitor?: unknown };
  afterEach(() => void delete (globalThis as Kuresel).Capacitor);
  // iPhone köprüsü veriyi structured clone ile geçirir; geçemeyen nesnede Capacitor hatayı yutar ve çağrı yanıtsız kalır.
  // Svelte $state gibi: iç nesneler de sarılı gelir.
  const sar = <T extends object>(o: T): T => new Proxy(o, { get: (h, k) => ((v) => (v && typeof v === "object" ? sar(v) : v))(Reflect.get(h, k)) });
  const kopru = (yanit: () => unknown) => {
    const gelen: { aPackage: Paket }[] = [];
    (globalThis as Kuresel).Capacitor = { Plugins: { Purchases: { purchasePackage: async (o: { aPackage: Paket }) => (gelen.push(structuredClone(o)), yanit()) } } };
    return gelen;
  };

  it("Svelte'in sardığı paket de telefonun yerel tarafına düz nesne olarak geçer", async () => {
    const sarili = sar(paket("enstruman_hoca_aylik", "TRY"));
    expect(() => structuredClone(sarili)).toThrow();
    const gelen = kopru(() => ({}));
    expect(await satinAl(sarili)).toBe("tamam");
    expect(gelen[0].aPackage).toEqual(paket("enstruman_hoca_aylik", "TRY"));
  });
  it("vazgeçme ile hata ayrılır", async () => {
    kopru(() => Promise.reject({ code: "1", userCancelled: true }));
    expect(await satinAl(paket("enstruman_ek_10", "TRY"))).toBe("vazgecti");
    kopru(() => Promise.reject({ code: "2" }));
    expect(await satinAl(paket("enstruman_ek_10", "TRY"))).toBe("hata");
  });
});
