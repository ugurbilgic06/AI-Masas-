// İçerik çevirisi ve dile göre nota adları: yerellestir() İngilizce alanların yerine seçili dili koyar, eksik alan
// İngilizce kalır; Almancada Si "H" yazılır; akor türleri sözlükten gelir.
import { afterEach, describe, expect, it } from "vitest";
import { yerellestir, type IcerikCevirisi } from "../src/icerik/ceviri";
import { katalogKur, type Enstruman } from "../src/icerik/tipler";
import { adimMetni, dersBasligi, enstrumanAdi, secenekAdi, tanitMetin, telAdi, suz } from "../src/icerik/katalog";
import { dilKur } from "../src/dil/dil";
import { akorOkunusu, notaAdi } from "../src/muzik/nota";
import enstrumanlar from "../../web/enstrumanlar.json";
import dersler from "../../web/dersler.json";

const ham = katalogKur(enstrumanlar as never, dersler as never);

const ES: IcerikCevirisi = {
  dil: "es",
  secenek: { "aile:telli": { ad: "Cuerda pulsada", kisa: "Cuerda" } },
  enstruman: { gitar: { ad: "Guitarra", alt: "Seis cuerdas", tanit: "La guitarra..." }, baglama: { ad: "Bağlama" } },
  akort: { "baglama/bozuk": { ad: "Bozuk", adlar: ["Cuerda baja", "Cuerda media", "Cuerda alta"] } },
  ders: {},
};

afterEach(() => dilKur("tr", {}));

describe("içerik çevirisi", () => {
  it("İngilizce alanların yerine seçili dil gelir, Türkçe ve ham katalog değişmez", () => {
    const ilkDers = ham.dersler[0];
    const adimSayisi = ilkDers.adimlar.length;
    const c: IcerikCevirisi = {
      ...ES,
      ders: { [ilkDers.id]: { baslik: "Primera lección", adimlar: ilkDers.adimlar.map((_, i) => (i === 0 ? { baslik: "Postura" } : {})) } },
    };
    const k = yerellestir(ham, c);
    dilKur("es", {});
    const gitar = k.enstrumanlar.find((e) => e.id === "gitar")!;
    expect(enstrumanAdi(gitar)).toBe("Guitarra");
    expect(tanitMetin(gitar)).toBe("La guitarra...");
    expect(gitar.ad).toBe(ham.enstrumanlar.find((e) => e.id === "gitar")!.ad);
    expect(secenekAdi(k.aileler.find((a) => a.id === "telli"))).toBe("Cuerda pulsada");
    // Çevirisi olmayan enstrüman İngilizce kalır.
    const piyano = k.enstrumanlar.find((e) => e.id === "piyano")!;
    expect(enstrumanAdi(piyano)).toBe(ham.enstrumanlar.find((e) => e.id === "piyano")!.en);
    // Ders: başlık ve ilk adımın başlığı çevrildi, öbür alanlar İngilizce.
    const d = k.dersler.find((x) => x.id === ilkDers.id)!;
    expect(dersBasligi(d)).toBe("Primera lección");
    expect(adimMetni(d.adimlar[0], "baslik")).toBe("Postura");
    expect(d.adimlar.length).toBe(adimSayisi);
    expect(adimMetni(d.adimlar[1], "baslik")).toBe(ilkDers.adimlar[1].en?.baslik || ilkDers.adimlar[1].baslik);
    // Ham katalog değişmedi (önbelleğe bu yazılır).
    expect(ham.enstrumanlar.find((e) => e.id === "gitar")!.en).toBe("Guitar");
  });

  it("İngilizce ad aramada kalır; bağlama tellerinin adı çeviriden gelir", () => {
    const k = yerellestir(ham, ES);
    dilKur("es", {});
    expect(suz(k, { arama: "guitar" }).some((e: Enstruman) => e.id === "gitar")).toBe(true);
    expect(suz(k, { arama: "guitarra" }).some((e: Enstruman) => e.id === "gitar")).toBe(true);
    const baglama = k.enstrumanlar.find((e) => e.id === "baglama")!;
    const bozuk = baglama.akortlar!.find((a) => a.id === "bozuk")!;
    expect(telAdi(bozuk, 0)).toBe("Cuerda baja");
    dilKur("en", { "Alt tel": "Bottom string" });
    const enBozuk = yerellestir(ham, null).enstrumanlar.find((e) => e.id === "baglama")!.akortlar!.find((a) => a.id === "bozuk")!;
    expect(telAdi(enBozuk, 0)).toBe("Bottom string");
    dilKur("tr", {});
    expect(telAdi(enBozuk, 0)).toBe("Alt tel");
  });

  it("adım sayısı tutmayan ders çevirisi yok sayılır", () => {
    const ilkDers = ham.dersler[0];
    const k = yerellestir(ham, { dil: "es", ders: { [ilkDers.id]: { baslik: "X", adimlar: [{ baslik: "tek" }] } } });
    expect(k.dersler.find((x) => x.id === ilkDers.id)!.adimlar).toBe(ilkDers.adimlar);
  });
});

describe("dile göre nota adları", () => {
  it("Almancada Si H yazılır, diğer harf dillerinde B", () => {
    dilKur("de", {});
    expect(notaAdi(71, "harf")).toBe("H4");
    expect(notaAdi(70, "harf")).toBe("A♯4");
    dilKur("en", {});
    expect(notaAdi(71, "harf")).toBe("B4");
    expect(notaAdi(71, "solfej")).toBe("Si4");
  });

  it("akor türü seçili dilin sözlüğünden gelir; 7 ve sus çevrilmez", () => {
    dilKur("es", { "minör": "menor" });
    expect(akorOkunusu("Em", "solfej", "es")).toBe("Mi menor");
    expect(akorOkunusu("G7", "solfej", "es")).toBe("Sol 7");
    dilKur("tr", {});
    expect(akorOkunusu("Em", "solfej", "tr")).toBe("Mi minör");
  });
});
