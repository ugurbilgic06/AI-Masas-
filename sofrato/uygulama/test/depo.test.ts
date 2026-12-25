import { afterEach, describe, expect, it, vi } from "vitest";
import { katalogOnbellekYaz, kareAl, kareYaz, kayitYaz, type Kayit } from "../src/cekirdek/depo";

/** Sınırı olan telefon deposu: anahtarlar tarayıcıdaki gibi nesnenin kendi alanlarıdır, sınır aşılınca hata verir. */
function depoKur(sinir: number) {
  const d: Record<string, string> = {};
  const boy = () => Object.entries(d).reduce((a, [k, v]) => a + k.length + v.length, 0);
  const ekle = (ad: string, value: unknown) => Object.defineProperty(d, ad, { value, enumerable: false });
  ekle("getItem", (k: string) => (Object.hasOwn(d, k) ? d[k] : null));
  ekle("setItem", (k: string, v: string) => {
    const eski = d[k];
    d[k] = v;
    if (boy() <= sinir) return;
    if (eski === undefined) delete d[k];
    else d[k] = eski;
    throw new Error("QuotaExceededError");
  });
  ekle("removeItem", (k: string) => void delete d[k]);
  vi.stubGlobal("localStorage", d);
  return d;
}

const kayit = (uzunluk: number) => ({ cihaz: "c".repeat(uzunluk), ilerleme: {}, ayar: {} }) as unknown as Kayit;
const kapaklar = (d: Record<string, string>) => Object.keys(d).filter((x) => x.startsWith("sofrato-kare:"));

describe("dolu telefon deposu", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("önce katalog önbelleğini bırakır, kapaklar kalır", () => {
    const d = depoKur(1000);
    katalogOnbellekYaz({ raflar: [], tarifler: ["x".repeat(400)] } as never, "tr");
    kareYaz("desen-a", "k".repeat(400));
    kayitYaz(kayit(300));
    expect(d["sofrato"]).toContain("c".repeat(300));
    expect(d["sofrato-tarifler"]).toBeUndefined();
    expect(kareAl("desen-a")).toHaveLength(400);
  });

  it("önbellek yoksa birkaç kapağı bırakır", () => {
    const d = depoKur(1000);
    for (const x of ["a", "b", "c", "d"]) kareYaz("desen-" + x, "k".repeat(200));
    kayitYaz(kayit(300));
    expect(d["sofrato"]).toContain("c".repeat(300));
    expect(kapaklar(d)).toEqual(["sofrato-kare:desen-d"]);
  });

  it("yeni kapak kaydı bozmaz", () => {
    const d = depoKur(1000);
    kayitYaz(kayit(300));
    for (const x of ["a", "b", "c", "d"]) kareYaz("desen-" + x, "k".repeat(200));
    expect(d["sofrato"]).toContain("c".repeat(300));
    expect(kareAl("desen-d")).toHaveLength(200);
  });

  it("yer hiç açılamazsa eski kayıt durur, hata vermez", () => {
    const d = depoKur(1000);
    kayitYaz(kayit(300));
    kayitYaz(kayit(2000));
    expect(d["sofrato"]).toContain("c".repeat(300));
    expect(d["sofrato"].length).toBeLessThan(1000);
  });
});
