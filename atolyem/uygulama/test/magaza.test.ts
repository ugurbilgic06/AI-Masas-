// Satın almanın sonucu ekrana doğru yansımalı: para alınmış olabilecek bir hata "tamamlanamadı" diye gösterilirse
// kullanıcı ikinci kez öder. Kodlar RevenueCat'in PURCHASES_ERROR_CODE listesidir.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const satin = vi.fn();
const magaza = vi.hoisted(() => ({}) as Record<string, () => Promise<unknown>>);
vi.mock("../src/cekirdek/ortam", () => ({ PLATFORM: "ios", eklenti: () => ({ purchasePackage: satin, ...magaza }) }));

import { abonelikVar, alimGoruluyor, ekPaketler, hazirla, paketler, satinAl, type Paket } from "../src/cekirdek/magaza";
import bildirge from "../../store-kit/android/app/src/main/AndroidManifest.xml?raw";

const paket = { identifier: "ek_10", product: { identifier: "atolyem_ek_10", priceString: "₺99,99" } } as Paket;
const hatayla = (h: object) => {
  satin.mockRejectedValueOnce(Object.assign(new Error("mağaza"), h));
  return satinAl(paket);
};

describe("satın alma sonucu", () => {
  beforeEach(() => satin.mockReset());

  it("ödeme tamam", async () => {
    satin.mockResolvedValueOnce({});
    expect(await satinAl(paket)).toBe("tamam");
  });

  it("kullanıcı vazgeçti", async () => {
    expect(await hatayla({ code: "1" })).toBe("vazgecti");
    expect(await hatayla({ userCancelled: true })).toBe("vazgecti");
  });

  it("onay bekleyen ödeme başarısız sayılmaz", async () => {
    expect(await hatayla({ code: "20" })).toBe("bekliyor");
    expect(await hatayla({ code: 20 })).toBe("bekliyor");
  });

  it("mağaza hesabı zaten almışsa eşitlenir", async () => {
    for (const code of ["6", "7", "13"]) expect(await hatayla({ code })).toBe("sahip");
  });

  it("para alınmış olabilecek hatalarda kesin konuşulmaz", async () => {
    // mağaza sorunu, bilinmeyen, makbuz, ağ, RevenueCat sunucusu, süren işlem, çevrimdışı; ödemeden sonra makbuz gönderilirken de
    // gelebilenler: kullanıcı kimliği (14), yapılandırma (23), engellenen RevenueCat adresi (33)
    for (const code of ["0", "2", "8", "9", "10", "11", "12", "14", "15", "16", "23", "33", "35", "99"]) expect(await hatayla({ code })).toBe("belirsiz");
  });

  it("para alınmadığı belli hatalar", async () => {
    // izin yok, ürün yok, indirim anahtarı yok (17, yalnız indirimli teklifte), cihazda satın alma yetkisi yok (19)
    for (const code of ["3", "5", "17", "19"]) expect(await hatayla({ code })).toBe("hata");
    expect(await hatayla({})).toBe("hata");
  });
});

describe("yanıt vermeyen mağaza", () => {
  const yanitsiz = () => new Promise<never>(() => {});
  /** Bir dakika içinde dönen sonuç; dönmezse "asılı". */
  async function birDakikada<T>(is: () => Promise<T>): Promise<T | "asılı"> {
    vi.useFakeTimers();
    let sonuc: T | "asılı" = "asılı";
    void is().then((x) => (sonuc = x));
    await vi.advanceTimersByTimeAsync(60_000);
    vi.useRealTimers();
    return sonuc;
  }
  afterEach(() => vi.useRealTimers());

  it("kurulum yanıtsız kalırsa bırakılır ve yeniden denenebilir", async () => {
    magaza.configure = yanitsiz;
    expect(await birDakikada(() => hazirla("appl_deneme", "cihaz"))).toBe(false);
    magaza.configure = async () => {};
    expect(await hazirla("appl_deneme", "cihaz")).toBe(true);
  });

  it("plan listesi ve satın alma öncesi abonelik denetimi asılı kalmaz", async () => {
    magaza.configure = async () => {};
    await hazirla("appl_deneme", "cihaz");
    magaza.getOfferings = magaza.getCustomerInfo = yanitsiz;
    expect(await birDakikada(() => paketler())).toEqual([]);
    expect(await birDakikada(() => ekPaketler())).toEqual([]);
    expect(await birDakikada(() => abonelikVar())).toBe(false);
    expect(await birDakikada(() => alimGoruluyor())).toEqual({ abonelik: false, ek: false });
  });
});

// Google Play kimi ödemeyi bankanın uygulamasında doğrulatır; "singleTask" etkinlikte uygulamaya dönüş satın almayı iptal edebilir.
it("Android'de banka onayına geçmek satın almayı iptal etmez (launchMode)", () => {
  expect(bildirge.match(/android:launchMode="(\w+)"/)?.[1] ?? "standard").toMatch(/^(standard|singleTop)$/);
});
