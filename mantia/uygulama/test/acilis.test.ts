// Günlük açılış sayacı: gün Türkiye günü (sunucu ve Vardan paneliyle aynı); "Verilerimi sil" sayacın gününü korur
// (silen kişi ertesi gün "yeni" sayılmaz), başka bir şey kalmaz.
import { describe, expect, it } from "vitest";
import { trGunu } from "../src/cekirdek/yardimci";
import { yereliSil } from "../src/cekirdek/depo";

describe("açılış sayacı", () => {
  it("Türkiye günü UTC 21.00'de döner", () => {
    expect(trGunu(Date.parse("2026-12-21T20:59:59Z"))).toBe("2026-12-21");
    expect(trGunu(Date.parse("2026-12-21T21:00:00Z"))).toBe("2026-12-22");
    expect(trGunu(Date.parse("2026-06-30T21:30:00Z"))).toBe("2026-07-01");
  });

  it("verileri silince yalnız cihaz kimliği, ayarlar ve sayacın günü kalır", () => {
    const k = yereliSil("cihaz-123456789012", "2026-12-21");
    expect(Object.keys(k).sort()).toEqual(["acilisGun", "ayar", "cihaz"]);
    expect(k.acilisGun).toBe("2026-12-21");
    expect(Object.keys(yereliSil("cihaz-123456789012")).sort()).toEqual(["ayar", "cihaz"]);
  });
});
