import { afterEach, describe, expect, it, vi } from "vitest";
import { EN, EN_UK, type Karsilik } from "../src/cekirdek/en";
import { dilBul, sistemBul } from "../src/cekirdek/dil";
import { ISARET_ADI } from "../src/tasarim/simgeler";

// Arayüz kaynakları metin olarak (Vite import.meta.glob).
const KAYNAK = import.meta.glob<string>(["../src/**/*.ts", "../src/**/*.svelte", "!../src/cekirdek/en.ts", "!../src/cekirdek/dil.ts"], {
  query: "?raw",
  import: "default",
  eager: true,
});

// Kaynaktaki t("..."), cevir("...") ve tn(n, "...") çağrılarının Türkçe anahtarları.
function anahtarlar(): Map<string, string> {
  const bulunan = new Map<string, string>();
  const kaliplar = [/\b(?:t|cevir)\(\s*"((?:[^"\\]|\\.)*)"/g, /\btn\(([^"]{1,80}?),\s*"((?:[^"\\]|\\.)*)"/g];
  for (const [yol, metin] of Object.entries(KAYNAK)) {
    for (const kalip of kaliplar) {
      for (const m of metin.matchAll(kalip)) bulunan.set(JSON.parse(`"${m[m.length - 1]}"`), yol);
    }
  }
  return bulunan;
}

const yerTutucu = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(",");

function karsilikHatasi(tr: string, k: Karsilik): string | null {
  const beklenen = yerTutucu(tr);
  const metinler = typeof k === "string" ? [k] : [k.other, k.one];
  for (const [i, en] of metinler.entries()) {
    const bulunan = yerTutucu(en);
    // tekil biçim {n} yerine "a" / "one" diyebilir
    const tekilde = i === 1 && bulunan === beklenen.split(",").filter((a) => a !== "n").join(",");
    if (bulunan !== beklenen && !tekilde) return `${tr} → ${en} (beklenen {${beklenen}})`;
  }
  return null;
}

describe("İngilizce sözlük", () => {
  it("kaynaktaki her metnin İngilizce karşılığı var", () => {
    const eksik = [...anahtarlar()].filter(([tr]) => !(tr in EN)).map(([tr, yol]) => `${yol}: ${tr}`);
    expect(eksik).toEqual([]);
  });

  it("çalışma anında seçilen metinlerin de karşılığı var", () => {
    const eksik = Object.values(ISARET_ADI).filter((tr) => !(tr in EN));
    expect(eksik).toEqual([]);
  });

  it("yer tutucular karşılıkta da aynı", () => {
    const hatalar = [...Object.entries(EN), ...Object.entries(EN_UK)].map(([tr, k]) => karsilikHatasi(tr, k)).filter(Boolean);
    expect(hatalar).toEqual([]);
  });

  it("İngiltere sözlüğü yalnız var olan anahtarları değiştirir", () => {
    expect(Object.keys(EN_UK).filter((tr) => !(tr in EN))).toEqual([]);
  });
});

describe("dil ve terim seçimi", () => {
  it("cihaz dili Türkçeyse Türkçe, değilse İngilizce; kayıtlı seçim önce gelir", () => {
    expect(dilBul(null, "tr-TR")).toBe("tr");
    expect(dilBul(null, "en-GB")).toBe("en");
    expect(dilBul(null, "de-DE")).toBe("en");
    expect(dilBul("tr", "en-US")).toBe("tr");
    expect(dilBul("en", "tr-TR")).toBe("en");
  });

  it("ABD ve Kanada ABD terimlerini, diğer İngilizce bölgeler İngiltere terimlerini kullanır", () => {
    expect(sistemBul(null, "en-US")).toBe("us");
    expect(sistemBul(null, "en-CA")).toBe("us");
    expect(sistemBul(null, "en-GB")).toBe("uk");
    expect(sistemBul(null, "en-AU")).toBe("uk");
    expect(sistemBul(null, "de-DE")).toBe("us");
    expect(sistemBul("uk", "en-US")).toBe("uk");
  });
});

describe("İngilizce arayüz", () => {
  afterEach(() => {
    localStorage.setItem("atolyem.dil", "tr");
    localStorage.removeItem("atolyem.sistem");
    vi.resetModules();
  });

  async function yukle(dil: string, sistem: string) {
    localStorage.setItem("atolyem.dil", dil);
    localStorage.setItem("atolyem.sistem", sistem);
    vi.resetModules();
    return import("../src/cekirdek/dil");
  }

  it("ABD: marka, yer tutucu, çoğul ve ilmek adları", async () => {
    const d = await yukle("en", "us");
    expect(d.MARKA).toBe("Willow Workshop");
    expect(d.YEREL).toBe("en-US");
    expect(d.ICERIK_DILI).toBe("en-US");
    expect(d.t("{n} dk", { n: 5 })).toBe("5 min");
    expect(d.tn(1, "{n} gün önce")).toBe("1 day ago");
    expect(d.tn(3, "{n} gün önce")).toBe("3 days ago");
    expect(d.t("sık iğne")).toBe("single crochet");
    expect(d.t("çubuk")).toBe("double crochet");
    expect(d.t("Sözlükte olmayan metin")).toBe("Sözlükte olmayan metin");
  });

  it("İngiltere: ilmek adları İngiltere terimleriyle", async () => {
    const d = await yukle("en", "uk");
    expect(d.YEREL).toBe("en-GB");
    expect(d.ICERIK_DILI).toBe("en-GB");
    expect(d.t("sık iğne")).toBe("double crochet");
    expect(d.t("çubuk")).toBe("treble");
    expect(d.t("zincir")).toBe("chain");
  });

  it("Türkçe: metin olduğu gibi döner", async () => {
    const d = await yukle("tr", "us");
    expect(d.MARKA).toBe("Atölyem");
    expect(d.ICERIK_DILI).toBe("tr");
    expect(d.t("{n} dk", { n: 5 })).toBe("5 dk");
    expect(d.tn(3, "{n} gün önce")).toBe("3 gün önce");
  });
});
