import { afterEach, expect, it, vi } from "vitest";
import { durumCubugu } from "../src/cekirdek/platform";
import { Ders } from "../src/ders/motor.svelte";
import katalog from "../../web/projeler.json";
import type { Proje } from "../src/icerik/tipler";

afterEach(() => vi.unstubAllGlobals());

it("durum çubuğu açılışta ve cihaz teması değişince sayfa zeminini izler", () => {
  const tema = Object.assign(new EventTarget(), { matches: false });
  const setStyle = vi.fn(), setBackgroundColor = vi.fn(), boya = vi.fn();
  vi.stubGlobal("window", { matchMedia: () => tema });
  vi.stubGlobal("document", { documentElement: {}, querySelector: () => null });
  vi.stubGlobal("getComputedStyle", () => ({ getPropertyValue: () => tema.matches ? "acik" : "koyu" }));
  vi.stubGlobal("Capacitor", { Plugins: { StatusBar: { setStyle, setBackgroundColor }, CubukZemini: { boya } } });

  const durdur = durumCubugu();
  expect(setStyle).toHaveBeenCalledWith({ style: "DARK" });
  expect(setBackgroundColor).toHaveBeenCalledWith({ color: "koyu" });
  tema.matches = true;
  tema.dispatchEvent(new Event("change"));
  expect(setStyle).toHaveBeenLastCalledWith({ style: "LIGHT" });
  expect(boya).toHaveBeenLastCalledWith({ ust: "acik", alt: "acik" });
  durdur();
  tema.dispatchEvent(new Event("change"));
  expect(setStyle).toHaveBeenCalledTimes(2);
});

it("mikrofon ve tekrar edilen onay titreştirmez, yeni adım onayı bir kez titreştirir", () => {
  const impact = vi.fn();
  vi.stubGlobal("Capacitor", { Plugins: { Haptics: { impact } } });
  vi.stubGlobal("document", { createElement: () => ({}) });
  vi.stubGlobal("window", { setTimeout: vi.fn() });
  const ders = new Ders(katalog.projeler[0] as Proje, {
    kisaYol: false, cihaz: "test", ayar: { kamera: "user", kulaklik: false },
    ilerleme: { adim: 0, tamam: [] }, kalanSn: 600,
    kaydet: vi.fn(), bitti: vi.fn(), notEkle: vi.fn(),
  });
  ders.mikrofonDegistir();
  expect(impact).not.toHaveBeenCalled();
  ders.adimaGec(1, true);
  expect(impact).toHaveBeenCalledWith({ style: "MEDIUM" });
  ders.adimaGec(0, false);
  ders.adimaGec(1, true);
  expect(impact).toHaveBeenCalledTimes(1);
});
