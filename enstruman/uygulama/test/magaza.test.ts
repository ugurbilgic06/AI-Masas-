import { describe, expect, it } from "vitest";
import { paketBilgi, type Paket } from "../src/cekirdek/magaza";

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
