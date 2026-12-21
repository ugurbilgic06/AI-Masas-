import { afterEach, describe, expect, it } from "vitest";
import { DILLER, dilEslestir, dilKur, t, tb, yerel } from "../src/dil/dil";

afterEach(() => dilKur("en", {}));

describe("dil", () => {
  it("cihaz dilini eşler", () => {
    expect(dilEslestir("en-US")).toBe("en");
    expect(dilEslestir("pt_BR")).toBe("pt");
    expect(dilEslestir("zh-TW")).toBe("zh-Hant");
    expect(dilEslestir("zh-Hans-CN")).toBeNull();
    expect(dilEslestir("iw")).toBe("he");
    expect(dilEslestir("no")).toBe("nb");
    expect(dilEslestir("tr-TR")).toBe("tr");
    expect(dilEslestir("az-Latn-AZ")).toBe("az");
    expect(dilEslestir("kk-KZ")).toBe("kk");
    expect(dilEslestir("xx")).toBeNull();
  });

  it("İngilizcede kaynağı yer tutucularla yazar", () => {
    expect(t("{0} minutes left", 3)).toBe("3 minutes left");
  });

  it("sözlükten çevirir, çoğulu ilk argümana göre seçer, eksik anahtarda İngilizce kalır", () => {
    dilKur("de", { "Start a reading": "Lesung beginnen", "{0} minutes": { one: "{0} Minute", other: "{0} Minuten" } });
    expect(yerel()).toBe("de");
    expect(t("Start a reading")).toBe("Lesung beginnen");
    expect(t("{0} minutes", 1)).toBe("1 Minute");
    expect(t("{0} minutes", 5)).toBe("5 Minuten");
    expect(t("Unknown")).toBe("Unknown");
  });

  it("sözlüklerde yer tutucular kaynakla uyuşur (çoğul nesne yalnız {0} varsa)", () => {
    // Sunucudaki ceviriGecerli ile aynı kural: "1 reading" → {"one":"{0} Lesung"} ekranda "{0}" yazdırır.
    const kaynak = (Object.values(import.meta.glob<{ metinler: { k: string }[] }>("../src/diller/kaynak.json", { eager: true, import: "default" }))[0]?.metinler ?? []).map((m) => m.k);
    const sozlukler = import.meta.glob<Record<string, unknown>>(["../src/diller/*.json", "!../src/diller/kaynak.json"], { eager: true, import: "default" });
    expect(kaynak.length).toBeGreaterThan(1000);
    expect(Object.keys(sozlukler).length).toBeGreaterThan(40);
    const bozuk: string[] = [];
    for (const [ad, sozluk] of Object.entries(sozlukler)) {
      for (const k of kaynak) {
        const v = sozluk[k];
        if (v == null) continue;
        const yt = new Set(k.match(/\{\d+\}/g) ?? []);
        const fazlaYok = (x: string) => (x.match(/\{\d+\}/g) ?? []).every((y) => yt.has(y));
        const iyi =
          typeof v === "string"
            ? !!v.trim() && fazlaYok(v) && [...yt].every((y) => v.includes(y))
            : !!v && typeof v === "object" && yt.has("{0}") && Object.values(v).every((x) => typeof x === "string" && !!x.trim() && fazlaYok(x));
        if (!iyi) bozuk.push(`${ad}: ${k}`);
      }
    }
    expect(bozuk).toEqual([]);
  });

  it("sunucunun DEFTER tablosu sözlüklerdeki \"Journal\" ile aynı (rehber sekmeyi ekrandaki adıyla söyler)", () => {
    const sunucu = Object.values(import.meta.glob<string>("../../sunucu/worker.js", { eager: true, query: "?raw", import: "default" }))[0] ?? "";
    const tablo = sunucu.match(/const DEFTER = \{([\s\S]*?)\n\};/)?.[1] ?? "";
    const defter = Object.fromEntries([...tablo.matchAll(/"?([\w-]+)"?: "([^"]+)"/g)].map((m) => [m[1], m[2]]));
    const sozlukler = import.meta.glob<Record<string, unknown>>(["../src/diller/*.json", "!../src/diller/kaynak.json"], { eager: true, import: "default" });
    const ekranda = Object.fromEntries(Object.entries(sozlukler).map(([ad, s]) => [ad.replace(/^.*\/|\.json$/g, ""), s["Journal"]]));
    expect(defter).toEqual(ekranda);
  });

  it("sözlüklerde dilin yazısına ait olmayan harf yok (sunucudaki ceviriYazisi ile aynı kural)", () => {
    // Çeviri modeli arada başka alfabeden harf katıyor ("Gl знания", "Vedik (C恍otiş)"). Latin her dilde serbest (Mantia, WhatsApp).
    const YAZI: Record<string, string> = {
      el: "Greek", bg: "Cyrillic", mk: "Cyrillic", uk: "Cyrillic", ru: "Cyrillic", kk: "Cyrillic", hy: "Armenian", ka: "Georgian",
      he: "Hebrew", hi: "Devanagari", th: "Thai", ja: "Han Hiragana Katakana", ko: "Hangul Han", "zh-Hant": "Han Bopomofo",
    };
    const sozlukler = import.meta.glob<Record<string, unknown>>(["../src/diller/*.json", "!../src/diller/kaynak.json"], { eager: true, import: "default" });
    const bozuk: string[] = [];
    for (const [ad, sozluk] of Object.entries(sozlukler)) {
      const dil = ad.replace(/^.*\/|\.json$/g, "");
      const yazi = YAZI[dil] ?? "";
      const izin = new RegExp(`[${["Latin", "Common", "Inherited", ...yazi.split(" ").filter(Boolean)].map((y) => `\\p{Script=${y}}`).join("")}]`, "u");
      const kelimeler = /^(Greek|Cyrillic|Armenian|Georgian)$/.test(yazi) ? `(?=\\p{L})\\p{Script=${yazi}}` : "";
      const karisik = kelimeler ? new RegExp(`\\p{Script=Latin}${kelimeler}|${kelimeler}\\p{Script=Latin}`, "u") : null;
      for (const [k, v] of Object.entries(sozluk)) {
        for (const x of typeof v === "string" ? [v] : Object.values(v as Record<string, string>)) {
          const yabanci = [...x.matchAll(/\p{L}/gu)].some(([h]) => !izin.test(h) && !k.includes(h));
          const turkce = dil !== "tr" && dil !== "az" && /[ığşİĞŞ]/.test(x) && !/[ığşİĞŞ]/.test(k);
          if (yabanci || turkce || karisik?.test(x)) bozuk.push(`${dil}: ${k} → ${x}`);
        }
      }
    }
    expect(bozuk).toEqual([]);
  });

  it("her sözlüğün dil listesinde yeri var (yoksa seçilemez, cihaz dili de eşleşmez)", () => {
    const kodlar = new Set<string>(DILLER.map((d) => d.kod));
    const sozlukler = Object.keys(import.meta.glob(["../src/diller/*.json", "!../src/diller/kaynak.json"])).map((y) => y.replace(/^.*\/|\.json$/g, ""));
    expect(sozlukler.length).toBeGreaterThan(40);
    expect(sozlukler.filter((k) => !kodlar.has(k))).toEqual([]);
  });

  it("tb yalnız <b> bırakır", () => {
    dilKur("de", { "I give <b>consent</b>": "Ich gebe <b>Zustimmung</b><img src=x onerror=alert(1)>" });
    expect(tb("I give <b>consent</b>")).toBe("Ich gebe <b>Zustimmung</b>&lt;img src=x onerror=alert(1)&gt;");
  });
});
