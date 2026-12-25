import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { kategoriSay, rafProjeleri, vitrinCoz, vitrinOku, type AtolyeTanimi } from "../src/icerik/vitrin";
import type { Proje } from "../src/icerik/tipler";
import tanim from "../../web/atolyeler.json";
import veri from "../../web/projeler.json";
import veriUs from "../../global/icerik/projeler.en-US.json";
import sunucu from "../../sunucu/worker.js?raw";

const orgu = (tanim as { atolyeler: AtolyeTanimi[] }).atolyeler.find((a) => a.id === "orgu")!;
const projeler = veri.projeler as Proje[];
const bul = (id: string) => projeler.find((p) => p.id === id) ?? null;

type SunucuVitrini = { kategoriler: { id: string; ad: string }[]; raflar: unknown[] };

/** Sunucudaki raf çözücüsü, worker.js'ten olduğu gibi alınır: çevrimdışı ana sayfa sunucuyla aynı kalsın. */
function sunucuCozucu(): (at: unknown, liste: unknown, ayar: unknown, en?: boolean) => SunucuVitrini {
  const parca = (bas: string) => {
    const i = sunucu.indexOf(bas);
    if (i < 0) throw new Error(`worker.js'te yok: ${bas}`);
    if (bas.startsWith("const ")) return sunucu.slice(i, sunucu.indexOf("\n", i));
    let derinlik = 0;
    for (let j = sunucu.indexOf("{", i); j < sunucu.length; j++) {
      if (sunucu[j] === "{") derinlik++;
      else if (sunucu[j] === "}" && --derinlik === 0) return sunucu.slice(i, j + 1);
    }
    throw new Error(`worker.js'te kapanmadı: ${bas}`);
  };
  const kod = ["const VARSAYILAN_RAFLAR =", "const metinMi =", "const kategorisi =", "function yeniProje(", "function kosulUyar(", "function raflariCoz("]
    .map(parca)
    .join("\n");
  return new Function(`${kod}\nreturn raflariCoz;`)();
}

describe("ana sayfa vitrini", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-25T12:00:00Z"));
  });
  afterEach(() => vi.useRealTimers());

  it("paketteki tanımdan çözülen vitrin sunucununkiyle aynı (Türkçe ve İngilizce)", () => {
    const coz = sunucuCozucu();
    for (const en of [false, true]) {
      const s = coz(orgu, projeler, {}, en);
      expect(vitrinCoz(orgu, projeler, en)).toEqual(vitrinOku({ atolye: "orgu", ...s }));
    }
  });

  it("raflar sırasıyla gelir; devam başta, kendi işin sonda", () => {
    const v = vitrinCoz(orgu, projeler, false);
    expect(v.raflar[0].tur).toBe("devam");
    expect(v.raflar.at(-1)!.tur).toBe("kendi");
    expect(v.raflar.find((r) => r.id === "viral")!.projeler).toContain("tig-fiyonk");
    expect(v.raflar.find((r) => r.id === "tum")!.projeler).toHaveLength(projeler.filter((p) => p.id !== "serbest").length);
  });

  it("İngilizcede başlıklar ve kategoriler İngilizce, kimlikler İngilizce katalogda var", () => {
    const v = vitrinCoz(orgu, projeler, true);
    expect(v.kategoriler.map((k) => k.ad)).toContain("Clothing");
    expect(v.raflar.find((r) => r.id === "viral")!.baslik).toBe("Trending now");
    const enKimlik = new Set((veriUs.projeler as Proje[]).map((p) => p.id));
    for (const r of v.raflar) for (const id of r.projeler ?? (r.proje ? [r.proje] : [])) expect(enKimlik.has(id), id).toBe(true);
  });
});

describe("vitrin doğrulama", () => {
  it("bozuk alanlar, bilinmeyen türler ve yinelenen raflar atılır", () => {
    const v = vitrinOku({
      atolye: "orgu",
      kategoriler: [{ id: "giyim", ad: "Giyim" }, { id: "Bozuk Kimlik", ad: "x" }, { id: "ev" }],
      raflar: [
        { tur: "liste", id: "viral", baslik: "Şu an viral", projeler: ["tig-fiyonk", 5, "Bozuk"] },
        { tur: "liste", id: "bos", projeler: [] },
        { tur: "tek", id: "haftanin", proje: 3 },
        { tur: "bilinmeyen", id: "x" },
        { tur: "liste", id: "viral", projeler: ["tig-lale"] },
      ],
    })!;
    expect(v.kategoriler).toEqual([{ id: "giyim", ad: "Giyim" }]);
    expect(v.raflar.map((r) => r.id)).toEqual(["devam", "viral", "kendi"]);
    expect(v.raflar[1].projeler).toEqual(["tig-fiyonk"]);
  });

  it("kullanılamayan yanıt null döner", () => {
    expect(vitrinOku(null)).toBeNull();
    expect(vitrinOku({})).toBeNull();
    expect(vitrinOku({ raflar: "x" })).toBeNull();
  });
});

describe("vitrinden ekrana", () => {
  it("raf kimlikleri uygulamanın projelerine eşlenir; bilinmeyen kimlik ve serbest ders atlanır", () => {
    const r = { tur: "liste" as const, id: "x", baslik: null, alt: null, projeler: ["tig-fiyonk", "boyle-proje-yok", "serbest"] };
    expect(rafProjeleri(r, bul).map((p) => p.id)).toEqual(["tig-fiyonk"]);
  });

  it("kategori sayıları uygulamanın kataloğundan; boş kategori düşer", () => {
    const v = vitrinCoz(orgu, projeler, false);
    expect(kategoriSay(v, projeler).find((k) => k.id === "temel")?.sayi).toBe(5);
    const ilkKatalog = projeler.filter((p) => !p.katalog || p.katalog < 2);
    const sayili = kategoriSay(v, ilkKatalog);
    expect(sayili.every((k) => k.sayi > 0)).toBe(true);
    expect(sayili.length).toBeLessThan(kategoriSay(v, projeler).length);
  });
});
