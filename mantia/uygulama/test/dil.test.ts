import { afterEach, describe, expect, it } from "vitest";
import { dilEslestir, dilKur, t, tb, yerel } from "../src/dil/dil";

afterEach(() => dilKur("en", {}));

describe("dil", () => {
  it("cihaz dilini eşler", () => {
    expect(dilEslestir("en-US")).toBe("en");
    expect(dilEslestir("pt_BR")).toBe("pt");
    expect(dilEslestir("zh-TW")).toBe("zh-Hant");
    expect(dilEslestir("zh-Hans-CN")).toBeNull();
    expect(dilEslestir("iw")).toBe("he");
    expect(dilEslestir("no")).toBe("nb");
    expect(dilEslestir("tr-TR")).toBeNull();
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

  it("tb yalnız <b> bırakır", () => {
    dilKur("de", { "I give <b>consent</b>": "Ich gebe <b>Zustimmung</b><img src=x onerror=alert(1)>" });
    expect(tb("I give <b>consent</b>")).toBe("Ich gebe <b>Zustimmung</b>&lt;img src=x onerror=alert(1)&gt;");
  });
});
