// Defter yedeği: dosyaya ne girer, bozuk ve kötü niyetli dosya nasıl karşılanır, var olanla nasıl birleşir.
import { afterEach, describe, expect, it, vi } from "vitest";
import type { DefterKaydi, Kisi } from "../src/cekirdek/depo";
import { kayit, yedektenEkle } from "../src/cekirdek/uygulama.svelte";
import { birlestir, EN_BUYUK_YEDEK, yedekCoz, yedekYaz } from "../src/cekirdek/yedek";

const SIMDI = Date.UTC(2026, 11, 25);
const okuma = (id: string, ek: Partial<DefterKaydi> = {}): DefterKaydi => ({ id, tur: "tarot", zaman: SIMDI - 1000, ozet: "The Star", ...ek });
const kisi = (id: string, ek: Partial<Kisi> = {}): Kisi => ({ id, ad: "Sam", dogum: { tarih: "1992-03-02", saat: "21:10", yer: { ad: "New York", ulke: "US", eyalet: "NY", enlem: 40.7, boylam: -74, tz: "America/New_York" } }, ...ek });
const dosya = (defter: unknown[], kisiler: unknown[] = [], ek = {}) => JSON.stringify({ uygulama: "mantia", surum: 1, defter, kisiler, ...ek });
const SINIR = { kayit: 300, kisi: 30 };

describe("yedek dosyası", () => {
  it("yazılan yedek aynı kayıtları ve kişileri geri verir", () => {
    const defter = [
      okuma("a", { dk: 9, niyet: "İş?", kartlar: [{ kart: "star", ters: true, pozisyon: "past" }], bolumler: [{ tip: "parca", metin: "Uzun\nmetin", baslik: "B", kart: "hepsi" }], not: "oldu", rehber: "nova" }),
      okuma("b", { tur: "iching", cizgiler: [6, 7, 8, 9, 7, 7] }),
      okuma("c", { tur: "kahve", semboller: [{ ad: "Kuş", anlam: "haber" }], bolumler: [{ tip: "parca", metin: "x", kutu: [1, 2, 3, 4] }] }),
      okuma("d", { tur: "not", ozet: "Su rüyası" }),
    ];
    expect(yedekCoz(yedekYaz({ defter, kisiler: [kisi("k", { iliski: "partner" }), kisi("l", { dogum: { ...kisi("l").dogum, saat: null } })] }, SIMDI), SIMDI)).toEqual({
      defter,
      kisiler: [kisi("k", { iliski: "partner" }), kisi("l", { dogum: { ...kisi("l").dogum, saat: null } })],
    });
  });

  it("cihaz kimliği, onay, ayar, dakika, konuşma izi, hatırlatma ve fotoğraf dosyaya girmez, dosyadan da alınmaz", () => {
    const fazla = { ...okuma("a", { iz: ["gizli-iz"], foto: true, geriBak: { t: 1, no: 7000 } }), cihaz: "gizli-cihaz" } as DefterKaydi;
    const o = { cihaz: "gizli-cihaz", onay: { t: 1, surum: 1 }, elOnay: 5, profil: { ad: "gizli-ad" }, ayar: {}, plan: "pro", kalan_sn: 9, defter: [fazla], kisiler: [] };
    const y = yedekYaz(o, SIMDI);
    expect(y).not.toMatch(/gizli|onay|ayar|profil|plan|kalan|cihaz|geriBak|foto/);
    expect(Object.keys(JSON.parse(y)).sort()).toEqual(["defter", "kisiler", "surum", "tarih", "uygulama"]);
    expect(yedekCoz(JSON.stringify({ ...o, uygulama: "mantia", surum: 1 }), SIMDI)).toEqual({ defter: [okuma("a")], kisiler: [] });
  });

  it("yedek olmayan, bozuk, yeni sürümlü ve çok büyük dosya geri çevrilir; boş yedek geçerlidir", () => {
    for (const x of ["", "{", "null", "[]", "42", '{"defter":[],"kisiler":[]}', dosya([], [], { uygulama: "baska" }), dosya([], [], { surum: 2 }), dosya([{ id: "a" }, 5, null]), '{"uygulama":"mantia","surum":1,"defter":{},"kisiler":[]}'])
      expect(yedekCoz(x, SIMDI)).toBeNull();
    expect(yedekCoz(dosya([okuma("a", { ozet: "x".repeat(EN_BUYUK_YEDEK) })]), SIMDI)).toBeNull();
    expect(yedekCoz(`\uFEFF${dosya([])}`, SIMDI)).toEqual({ defter: [], kisiler: [] });
  });

  it("bozuk satır atlanır, bilinmeyen alan ve değer düşer, uzun metin kısalır", () => {
    const y = yedekCoz(
      dosya(
        [
          okuma("iyi", { kartlar: [{ kart: "constructor", ters: false }, { kart: "moon", ters: false }], cizgiler: [1, 2], rehber: "../x", ozet: "a".repeat(9000), semboller: [{ ad: "  " }] }),
          { ...okuma("tur"), tur: "__proto__" },
          { ...okuma("zaman"), zaman: "dün" },
          { ...okuma("ileri"), zaman: SIMDI * 2 },
          { ...okuma("x"), id: 'x" onclick="' },
          okuma("iyi", { ozet: "ikinci" }),
        ],
        [kisi("k"), kisi("tz", { dogum: { ...kisi("k").dogum, yer: { ...kisi("k").dogum.yer, tz: "Yok/Yer" } } }), kisi("t", { dogum: { ...kisi("k").dogum, tarih: "1992-02-31" } }), kisi("e", { dogum: { ...kisi("k").dogum, yer: { ...kisi("k").dogum.yer, enlem: 900 } } })],
      ),
      SIMDI,
    )!;
    expect(y.defter).toEqual([{ id: "iyi", tur: "tarot", zaman: SIMDI - 1000, ozet: "a".repeat(4000), kartlar: [{ kart: "moon", ters: false }] }]);
    expect(y.kisiler.map((k) => k.id)).toEqual(["k"]);
  });

  it("işaretleme düz yazı olarak kalır, nesne kökü kirlenmez", () => {
    const y = yedekCoz(`{"uygulama":"mantia","surum":1,"__proto__":{"kirli":1},"kisiler":[],"defter":[{"id":"a","tur":"not","zaman":${SIMDI},"ozet":"<img src=x onerror=1>","__proto__":{"kirli":1}}]}`, SIMDI)!;
    expect(y.defter[0].ozet).toBe("<img src=x onerror=1>");
    expect(({} as Record<string, unknown>).kirli ?? (y.defter[0] as unknown as Record<string, unknown>).kirli).toBeUndefined();
  });
});

describe("birleştirme", () => {
  it("telefondaki kayıt değişmez ve silinmez, boş alanı dolar, yeniler zamanına göre araya girer", () => {
    const var_ = { defter: [okuma("a", { zaman: 30, ozet: "telefondaki", iz: ["i"] }), okuma("b", { zaman: 10 })], kisiler: [kisi("k", { ad: "Sam" })] };
    const r = birlestir(var_, { defter: [okuma("a", { zaman: 99, ozet: "yedekteki", not: "yedek notu" }), okuma("c", { zaman: 20 })], kisiler: [kisi("k", { ad: "Başka" }), kisi("l")] }, SINIR);
    expect(r.defter.map((k) => k.id)).toEqual(["a", "c", "b"]);
    expect(r.defter[0]).toEqual({ ...var_.defter[0], not: "yedek notu" });
    expect(r.kisiler.map((k) => k.ad)).toEqual(["Sam", "Sam"]);
    expect([r.yeniKayit, r.yeniKisi, r.sigmayan]).toEqual([1, 1, 0]);
  });
  it("yer sınırında var olanlar kalır, yedeğin en yenileri sığdığı kadar eklenir", () => {
    const r = birlestir({ defter: [okuma("a", { zaman: 1 })], kisiler: [] }, { defter: [okuma("x", { zaman: 5 }), okuma("y", { zaman: 9 })], kisiler: [kisi("k")] }, { kayit: 2, kisi: 0 });
    expect(r.defter.map((k) => k.id)).toEqual(["y", "a"]);
    expect([r.yeniKayit, r.yeniKisi, r.sigmayan]).toEqual([1, 0, 2]);
  });
});

describe("depoya yazma", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    kayit.defter = [];
    kayit.kisiler = [];
  });
  it("depo doluysa hiçbir şey değişmez", () => {
    kayit.defter = [okuma("a")];
    vi.stubGlobal("localStorage", { setItem: () => { throw new Error("dolu"); }, getItem: () => null });
    expect(yedektenEkle({ defter: [okuma("b")], kisiler: [kisi("k")] })).toBeNull();
    expect(kayit.defter.map((k) => k.id)).toEqual(["a"]);
    expect(kayit.kisiler ?? []).toEqual([]);
    vi.stubGlobal("localStorage", { setItem: () => {}, getItem: () => null });
    expect(yedektenEkle({ defter: [okuma("b")], kisiler: [kisi("k")] })).toMatchObject({ yeniKayit: 1, yeniKisi: 1, sigmayan: 0 });
    expect(kayit.defter.length).toBe(2);
  });
});
