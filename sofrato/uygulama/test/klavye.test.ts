import { expect, test } from "vitest";
import { eylemTusuMu } from "../src/cekirdek/yardimci";

const tus = (key: string, keyCode: number, isComposing: boolean) => ({ key, keyCode, isComposing }) as KeyboardEvent;

test("klavyenin bitti ve ara tuşu yazı düzeltme kipindeyken de sayılır, yazım onaylayan Enter sayılmaz", () => {
  expect(eylemTusuMu(tus("Enter", 13, false))).toBe(true); // iPhone, bilgisayar
  expect(eylemTusuMu(tus("Enter", 13, true))).toBe(true); // Android: yazı altı çizili
  expect(eylemTusuMu(tus("Enter", 229, true))).toBe(false); // Japonca, Korece, Çince yazım onayı
  expect(eylemTusuMu(tus("Enter", 229, false))).toBe(false); // aynısı Safari'de
  expect(eylemTusuMu(tus("a", 65, false))).toBe(false);
});
