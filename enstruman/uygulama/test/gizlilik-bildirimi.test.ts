import { describe, expect, it } from "vitest";
import tablo from "../../magaza/app-gizlilik.json";
import bildirim from "../../store-kit/ios/App/App/PrivacyInfo.xcprivacy?raw";

// iPhone gizlilik bildirimi (PrivacyInfo.xcprivacy), App Store "App Privacy" yanıtlarıyla (magaza/app-gizlilik.json) aynı kalmalı.
const deger = (blok: string, anahtar: string) => blok.match(new RegExp(`<key>${anahtar}</key>\\s*<(true|false)/>`))?.[1] === "true";

describe("iPhone gizlilik bildirimi", () => {
  it("toplanan veri türleri App Privacy tablosuyla aynı", () => {
    const dizi = bildirim.match(/<key>NSPrivacyCollectedDataTypes<\/key>\s*<array>([\s\S]*?)\n\t<\/array>/)?.[1] ?? "";
    const turler = [...dizi.matchAll(/<dict>([\s\S]*?)<\/dict>/g)].map(([, blok]) => ({
      anahtar: blok.match(/<key>NSPrivacyCollectedDataType<\/key>\s*<string>NSPrivacyCollectedDataType(\w+)<\/string>/)?.[1],
      bagli: deger(blok, "NSPrivacyCollectedDataTypeLinked"),
      izleme: deger(blok, "NSPrivacyCollectedDataTypeTracking"),
      amaclar: [...(blok.match(/<key>NSPrivacyCollectedDataTypePurposes<\/key>\s*<array>([\s\S]*?)<\/array>/)?.[1] ?? "").matchAll(/NSPrivacyCollectedDataTypePurpose(\w+)/g)].map((m) => m[1]),
    }));
    expect(turler).toEqual(tablo.turler.map(({ anahtar, bagli, izleme, amaclar }) => ({ anahtar, bagli, izleme, amaclar })));
    expect(deger(bildirim, "NSPrivacyTracking")).toBe(tablo.izleme);
  });
});
