// Keşif süzgeçleri ve "Sana uygun enstrüman" testi gerçek katalogla.
import { describe, expect, it } from "vitest";
import { katalogKur } from "../src/icerik/tipler";
import { suz, koleksiyonSuzgeci, koken, katmanRozeti, tamOkul, yukselenler, suzgecSayisi } from "../src/icerik/kesif";
import { oner, sorular } from "../src/icerik/test";
import enstrumanlar from "../../web/enstrumanlar.json";
import dersler from "../../web/dersler.json";

const k = katalogKur(enstrumanlar as never, dersler as never);
const ilk = (l: { e: { id: string } }[]) => l.map((x) => x.e.id);

describe("keşif", () => {
  it("raflar ve hızlı süzgeçler", () => {
    expect(tamOkul(k).map((e) => e.id).sort()).toEqual(["bas-gitar", "baglama", "gitar", "keman", "piyano", "ukulele"].sort());
    expect(yukselenler(k).length).toBe(9);
    const sessizKolay = suz(k, { hizli: ["sessiz", "kolay"] });
    expect(sessizKolay.every((e) => e.sessiz && e.zorluk === 1)).toBe(true);
    expect(sessizKolay.map((e) => e.id)).toContain("ukulele");
  });
  it("koleksiyonlar ve arama", () => {
    const anadolu = suz(k, koleksiyonSuzgeci({ tur: "bolge", id: "anadolu" }));
    expect(anadolu[0].id).toBe("baglama");
    expect(anadolu.length).toBe(17);
    expect(suz(k, { arama: "saz" }).map((e) => e.id)).toContain("baglama");
    expect(suz(k, { arama: "japonya" }).length).toBeGreaterThan(5);
    expect(suz(k, { hedef: ["rahat"], butce: [1] }).every((e) => e.hedef.includes("rahat") && e.butce === 1)).toBe(true);
    expect(suzgecSayisi({ aile: ["telli"], bolge: ["anadolu", "iran"], sessiz: true })).toBe(4);
  });
  it("kart satırları", () => {
    const baglama = k.enstrumanlar.find((e) => e.id === "baglama")!;
    expect(koken(k, baglama)).toMatch(/·/);
    expect(katmanRozeti(k, baglama)).toMatch(/6/);
  });
});

describe("sana uygun enstrüman", () => {
  it("6 soru, hepsinin yanıtı var", () => {
    const s = sorular();
    expect(s.map((x) => x.id)).toEqual(["hedef", "bolge", "el", "butce", "yer", "hiz"]);
    expect(s.every((x) => x.yanitlar.length >= 3)).toBe(true);
  });
  it("türkü, Anadolu, tel, az bütçe, apartman, hocayla ders → bağlama", () => {
    const o = oner(k, { hedef: "halk", bolge: "anadolu", el: "tel", butce: "1", yer: "sessiz", hiz: "ders" });
    expect(o[0].e.id).toBe("baglama");
    expect(o[0].nedenler.length).toBeGreaterThan(2);
  });
  it("ritim, Latin ve Afrika, vurmak, hemen → kolay davullar", () => {
    const o = oner(k, { hedef: "ritim", bolge: "guney", el: "vur", butce: "1", yer: "hepsi", hiz: "hemen" });
    expect(ilk(o).some((id) => ["djembe", "cajon", "bongo", "konga"].includes(id))).toBe(true);
  });
  it("rahatlamak, vurmak → handpan, kalimba ya da çelik dil davulu", () => {
    const o = oner(k, { hedef: "rahat", bolge: "hepsi", el: "vur", butce: "3", yer: "hepsi", hiz: "hemen" });
    expect(ilk(o).some((id) => ["handpan", "kalimba", "celik-dil-davulu"].includes(id))).toBe(true);
  });
  it("şarkılara eşlik, tel, hemen → ukulele ya da gitar", () => {
    const o = oner(k, { hedef: "eslik", bolge: "bati", el: "tel", butce: "1", yer: "tasinir", hiz: "hemen" });
    expect(["ukulele", "gitar"]).toContain(o[0].e.id);
  });
});
