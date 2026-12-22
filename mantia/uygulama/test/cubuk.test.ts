// Durum çubuğu: Android 15'ten beri StatusBar eklentisinin arka plan çağrısı etkisiz; çubukların zemini ve saatin rengi
// uygulamanın kendi eklentisine (CubukZeminiPlugin.java) üst ve alt renk olarak gider.
import { afterEach, expect, test, vi } from "vitest";
import { durumCubugu } from "../src/cekirdek/platform";

afterEach(() => vi.unstubAllGlobals());

function telefon(eklentiler: Record<string, unknown>) {
  const giden: unknown[] = [];
  const yaz = (ad: string) => async (o: unknown) => void giden.push([ad, o]);
  vi.stubGlobal("document", { querySelector: () => null });
  vi.stubGlobal("Capacitor", { getPlatform: () => "android", Plugins: { StatusBar: { setStyle: yaz("stil"), setBackgroundColor: yaz("zemin") }, ...eklentiler, ...("CubukZemini" in eklentiler ? { CubukZemini: { boya: yaz("boya") } } : {}) } });
  return giden;
}

test("üst ve alt çubuğun rengi uygulamanın eklentisine gider, aynı renk ikinci kez gitmez", () => {
  const giden = telefon({ CubukZemini: true });
  durumCubugu(true, "#080D17", "#F6F0E5");
  durumCubugu(true, "#080D17", "#F6F0E5");
  expect(giden).toEqual([
    ["stil", { style: "DARK" }],
    ["zemin", { color: "#080D17" }],
    ["boya", { ust: "#080D17", alt: "#F6F0E5" }],
  ]);
  // Üst aynı kalıp alt değişince (canlı okumadan gök haritasına) yeniden boyanır.
  durumCubugu(true, "#080D17", "#0B1020");
  expect(giden.at(-1)).toEqual(["boya", { ust: "#080D17", alt: "#0B1020" }]);
});

test("eklenti yoksa (iPhone) yalnız StatusBar çağrılır, hata çıkmaz", () => {
  const giden = telefon({});
  durumCubugu(false, "#F6F0E5");
  expect(giden).toEqual([
    ["stil", { style: "LIGHT" }],
    ["zemin", { color: "#F6F0E5" }],
  ]);
});
