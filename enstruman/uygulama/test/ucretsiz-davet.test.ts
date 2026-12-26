import { expect, it, vi } from "vitest";
import { render } from "svelte/server";
import { DILLER, dilHazirla, t } from "../src/dil/dil";

vi.stubGlobal("window", globalThis);
const { ui } = await import("../src/cekirdek/uygulama.svelte");
const { default: Karsilama } = await import("../src/ekranlar/Karsilama.svelte");

it.each(DILLER)("$kod karşılama daveti en çok 5 dakika gösterir, bakiyeyi değiştirmez", async ({ kod }) => {
  await dilHazirla(kod);
  ui.durum = { servis: true, hak_sn: 600, kalan_sn: 600, taban_kalan_sn: 600 };
  const davet = t("Canlı hocayla ilk {0} dakika ücretsiz.", 5);
  expect(davet).toContain("5");
  expect(render(Karsilama).body).toContain(davet);
  expect(ui.durum.kalan_sn).toBe(600);
});

it("davet kalan tam dakikayı aşmaz, ek paketi ve aboneliği ücretsiz saymaz", () => {
  ui.durum = { servis: true, hak_sn: 300, kalan_sn: 779, paket_sn: 600 };
  expect(ui.ucretsizDk).toBe(2);
  ui.durum.taban_kalan_sn = 59;
  expect(ui.ucretsizDk).toBe(0);
  ui.durum.taban_kalan_sn = 179;
  ui.durum.plan = "hoca";
  expect(ui.ucretsizDk).toBe(0);
});
