import { describe, expect, it } from "vitest";
import veri from "../../web/tarifler.json";
import { bitenDersler, dersSirasi, OKUL, OKUL_DERSLERI, okulDersiMi } from "../src/icerik/okul";
import { defterOzeti, rozetDurumlari, yeniRozetler, type DefterKaydi } from "../src/icerik/defter";
import type { Tarif } from "../src/icerik/tipler";

const tarifler = veri.tarifler as unknown as Tarif[];
const tarif = (id: string) => tarifler.find((p) => p.id === id);

let no = 0;
const kayit = (id: string, zaman = Date.now()): DefterKaydi => ({ id: `k${no++}`, tarif: id, baslik: id, raflar: [tarif(id)?.raf ?? ""], zaman, dk: 8 });

describe("Şef okulu müfredatı", () => {
  it("dokuz ders, üç bölüm, her ders katalogda Şef okulu rafında", () => {
    expect(OKUL.map((b) => b.id)).toEqual(["bicak", "ocak", "hamur"]);
    expect(OKUL_DERSLERI).toHaveLength(9);
    expect(new Set(OKUL_DERSLERI).size).toBe(9);
    for (const id of OKUL_DERSLERI) {
      const p = tarif(id);
      expect(p, id).toBeTruthy();
      expect(p!.raf, id).toBe("okul");
      expect(p!.adimlar.length, id).toBeGreaterThanOrEqual(5);
      expect(p!.adimlar.every((a) => a.kontrol), id).toBe(true);
    }
  });

  it("katalogdaki bütün okul tarifleri müfredatta", () => {
    const raftakiler = tarifler.filter((p) => p.raf === "okul").map((p) => p.id);
    expect(raftakiler.sort()).toEqual([...OKUL_DERSLERI].sort());
  });

  it("yeni dersler başka kategoriye karışmaz", () => {
    for (const id of ["bicak-tutusu", "julyen-dograma", "besamel-sos", "hamur-yogurma", "tabaga-sunum"]) {
      expect(tarif(id)!.raflar ?? [], id).toEqual([]);
    }
  });

  it("okulun her adımında gösterim fotoğrafı var (önce göster, sonra birlikte yap)", () => {
    for (const id of OKUL_DERSLERI) {
      expect(tarif(id)!.adimlar.every((a) => a.foto), id).toBe(true);
    }
  });

  it("ders sırası ve okul dersi denetimi", () => {
    expect(dersSirasi("bicak-tutusu")).toBe(1);
    expect(dersSirasi("tabaga-sunum")).toBe(9);
    expect(dersSirasi("menemen")).toBe(0);
    expect(okulDersiMi("besamel-sos")).toBe(true);
    expect(okulDersiMi("serbest")).toBe(false);
    expect(okulDersiMi(null)).toBe(false);
    expect(bitenDersler(["bicak-tutusu", "bicak-tutusu", "menemen", "julyen-dograma"])).toBe(2);
  });
});

describe("Şef okulu rozetleri", () => {
  it("ilk ders rozeti ve mezuniyet", () => {
    const bos = defterOzeti([]);
    const bir = defterOzeti([kayit("bicak-tutusu")]);
    expect(bir.okul).toBe(1);
    expect(yeniRozetler(bos, bir).map((r) => r.id)).toContain("ilk-ders");
    const ayniDers = defterOzeti([kayit("bicak-tutusu"), kayit("bicak-tutusu")]);
    expect(ayniDers.okul).toBe(1);
    const sekiz = defterOzeti(OKUL_DERSLERI.slice(0, 8).map((id) => kayit(id)));
    const mezun = rozetDurumlari(sekiz).find((r) => r.rozet.id === "mezun")!;
    expect(mezun.kazanildi).toBe(false);
    expect(mezun.deger).toBe(8);
    const dokuz = defterOzeti(OKUL_DERSLERI.map((id) => kayit(id)));
    expect(yeniRozetler(sekiz, dokuz).map((r) => r.id)).toEqual(["mezun"]);
  });

  it("okul dışı tarifler okul sayısına girmez", () => {
    expect(defterOzeti([kayit("menemen"), kayit("serbest")]).okul).toBe(0);
  });
});
