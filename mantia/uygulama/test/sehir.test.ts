import { describe, expect, it } from "vitest";
import { sehirAra, sehirEtiketi } from "../src/gok/sehir";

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
});
