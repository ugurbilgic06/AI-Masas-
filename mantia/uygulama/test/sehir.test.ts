import { describe, expect, it, vi } from "vitest";
import { sehirAra, sehirAramasi, sehirEtiketi, sehirVerisi } from "../src/gok/sehir";

describe("şehir arama", () => {
  it("büyük şehir önce, aksansız arama", async () => {
    expect((await sehirAra("paris"))[0].ulke).toBe("FR");
    expect((await sehirAra("sao paulo"))[0].ad).toBe("São Paulo");
    expect((await sehirAra("new york"))[0].tz).toBe("America/New_York");
  });

  it("eyalet ve ülke süzgeci", async () => {
    const il = await sehirAra("springfield, il");
    expect(il[0].eyalet).toBe("IL");
    expect(sehirEtiketi(il[0])).toBe("Springfield, IL, United States");
    expect((await sehirAra("london ca"))[0].ulke).toBe("CA");
    expect((await sehirAra("london"))[0].ulke).toBe("GB");
    expect((await sehirAra("athens, greece"))[0].ulke).toBe("GR");
  });

  it("kısa sorgu boş", async () => {
    expect(await sehirAra("a")).toEqual([]);
  });

  it("arama başladıktan sonra kutu kısalır veya boşalırsa eski şehirler geri gelmez", async () => {
    await sehirVerisi();
    vi.useFakeTimers();
    try {
      const goster = vi.fn();
      const ara = sehirAramasi(goster);
      for (const kisa of ["p", ""]) {
        expect(ara("paris", "en")).toBe(true);
        vi.advanceTimersByTime(140);
        expect(ara(kisa, "en")).toBe(false);
        await vi.runAllTimersAsync();
        expect(goster).not.toHaveBeenCalled();
      }
      ara("london", "en");
      await vi.runAllTimersAsync();
      expect(goster).toHaveBeenCalledOnce();
      expect(goster.mock.calls[0][0][0].ulke).toBe("GB");
    } finally {
      vi.useRealTimers();
    }
  });
});
