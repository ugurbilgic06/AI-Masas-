import { describe, expect, it } from "vitest";
import { izinMetinleri } from "../src/cekirdek/izinler";
import plist from "../../store-kit/ios/App/App/Info.plist?raw";

describe("iPhone izin metinleri", () => {
  it("çeviriye giden İngilizce metinler Info.plist'tekiyle aynı", () => {
    const metinler = izinMetinleri();
    for (const [anahtar, metin] of Object.entries(metinler)) {
      const m = plist.match(new RegExp(`<key>${anahtar}</key>\\s*<string>([^<]*)</string>`));
      expect(m?.[1].replace(/&apos;/g, "'").replace(/&amp;/g, "&"), anahtar).toBe(metin);
    }
    // Info.plist'e yeni bir izin açıklaması eklenirse burada da yer almalı.
    expect((plist.match(/<key>NS\w+UsageDescription<\/key>/g) || []).length).toBe(Object.keys(metinler).length);
  });
});
