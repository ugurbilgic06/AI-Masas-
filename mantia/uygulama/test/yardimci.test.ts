import { afterEach, describe, expect, it } from "vitest";
import { ciftDokunusDenetimi, duz, gunFarki, ilkBuyuk, jsonCoz, numaralar } from "../src/cekirdek/yardimci";
import { dilKur } from "../src/dil/dil";

afterEach(() => dilKur("en", {}));

it("çift dokunuş yalnız aynı konumda ve kısa aralıkla tanınır, klavye tıklamaları sayılmaz", () => {
  const cift = ciftDokunusDenetimi();
  const dokun = (timeStamp: number, clientX: number, detail = 1) => cift({ clientX, clientY: 500, timeStamp, detail });
  expect(dokun(0, 50)).toBe(false);
  expect(dokun(200, 55)).toBe(true);
  expect(dokun(260, 110)).toBe(false);
  expect(dokun(760, 110)).toBe(false);
  expect(dokun(800, 110, 0)).toBe(false);
  expect(dokun(900, 110)).toBe(false);
});

describe("bölüm başlığı", () => {
  it("büyük harfle başlar, kalanı değişmez", () => {
    expect(ilkBuyuk("a small ring")).toBe("A small ring");
    expect(ilkBuyuk("The Quiet pour")).toBe("The Quiet pour");
    expect(ilkBuyuk("élan au bord")).toBe("Élan au bord");
    expect(ilkBuyuk("三个圆圈")).toBe("三个圆圈");
    expect(ilkBuyuk("")).toBe("");
  });
  it("Türkçede i, İ olur; Gürcücede harf değişmez", () => {
    dilKur("tr", {});
    expect(ilkBuyuk("iki kuş")).toBe("İki kuş");
    dilKur("ka", {});
    expect(ilkBuyuk("პატარა ბეჭედი")).toBe("პატარა ბეჭედი");
  });
});

describe("cümledeki telefon numaraları", () => {
  it("numarayı ayırır, iki haneli sayıyı metin bırakır", () => {
    expect(numaralar("Text 988, or call 116 123 (24 hours).")).toEqual([
      ["Text ", null],
      ["988", "988"],
      [", or call ", null],
      ["116 123", "116123"],
      [" (", null],
      ["24", null],
      [" hours).", null],
    ]);
    expect(numaralar("「0120-279-338（24時間）」").filter(([, n]) => n)).toEqual([["0120-279-338", "0120279338"]]);
  });
  it("numarasız cümleye dokunmaz", () => {
    expect(numaralar("Call for help.")).toEqual([["Call for help.", null]]);
  });
});

describe("görünmez satır işaretleri", () => {
  it("sunucudan gelen Tayca metinde fal sözcüğü bağlanır, uygulamadan çıkarken işaret atılır", () => {
    const m = jsonCoz('{"ok":true,"metin":"การดูดวงวันนี้","n":3}') as { metin: string; n: number };
    expect(m).toEqual({ ok: true, metin: "การดูด\u2060วงวันนี้", n: 3 });
    expect(duz(m.metin)).toBe("การดูดวงวันนี้");
    expect(duz("Hohe\u00adpriesterin")).toBe("Hohepriesterin");
  });
});

describe("gün farkı", () => {
  it("saate değil takvim gününe bakar", () => {
    expect(gunFarki(new Date(2027, 7, 21, 1), new Date(2027, 7, 20, 23))).toBe(1);
    expect(gunFarki(new Date(2027, 7, 21, 1), new Date(2027, 7, 21, 23))).toBe(0);
    expect(gunFarki(new Date(2027, 3, 1, 0), new Date(2027, 2, 1, 23))).toBe(31);
  });
});
