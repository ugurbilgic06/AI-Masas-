import { expect, it } from "vitest";
import kilavuz from "../../deneme/OKU.md?raw";
import vitrin from "../../deneme/vitrin.mjs?raw";
import uygulama from "../src/App.svelte?raw";

it("kılavuzun ekran komutu Sofrato vitrinini çalıştırır", () => {
  const komutlar = [...kilavuz.matchAll(/node sofrato\/deneme\/(\S+\.mjs)/g)].map((m) => m[1]);
  expect(komutlar.filter((ad) => ad === "ekran.mjs" || ad === "vitrin.mjs")).toEqual(["vitrin.mjs"]);
});

it("vitrinin açtığı ekran ve panelleri uygulama aynı yerde gösterir", () => {
  const hedefler = [...vitrin.matchAll(/(?:\.git\(|ui\.panel\s*=\s*)"([^"]+)"/g)];
  expect(hedefler.map((m) => m[1])).toContain("hesap");
  for (const [kod, ad] of hedefler) {
    const tur = kod.startsWith(".git") ? "ekran" : "ui.panel";
    expect(uygulama.includes(`${tur} === "${ad}"`), kod).toBe(true);
  }
});
