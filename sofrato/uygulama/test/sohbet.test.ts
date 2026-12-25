import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { Sohbet, type SohbetBaglami } from "../src/ders/sohbet.svelte";

vi.mock("../src/cekirdek/yas", () => ({ yasDenetle: async () => "serbest" }));
vi.mock("../src/ders/ses", () => ({
  Ses: class {
    mikrofonBagla() {}
    uyandir() {}
    kes() {}
    kapat() {}
  },
}));

class Kanal {
  readyState = 0;
  send = vi.fn();
  close = vi.fn();
  onopen?: () => void;
  onmessage?: (e: { data: string }) => void;
  onclose?: () => void;
  constructor(readonly url: string) { kanallar.push(this); }
  ac() { this.readyState = 1; this.onopen?.(); }
  hazir() { this.onmessage?.({ data: JSON.stringify({ type: "sofrato.hazir" }) }); }
}
let kanallar: Kanal[];
let sohbet: Sohbet;
const bitti = vi.fn();

beforeEach(async () => {
  vi.useFakeTimers();
  vi.stubGlobal("window", globalThis);
  vi.stubGlobal("document", { hidden: false });
  vi.stubGlobal("navigator", { mediaDevices: { getUserMedia: async () => ({ getTracks: () => [] }) } });
  vi.stubGlobal("WebSocket", Kanal);
  kanallar = [];
  bitti.mockClear();
  sohbet = new Sohbet({ cihaz: "deneme", ayar: { kulaklik: false }, kalanSn: 500, dolap: [], hafizaAcik: () => false, hafiza: () => "", hatirla: () => false, bitti } as unknown as SohbetBaglami);
  await sohbet.baslat();
});

afterEach(() => {
  sohbet.bitir();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("açılmayan bağlantı 10 saniyede bir yeniden denenir, üçüncüden sonra sohbet biter", () => {
  vi.advanceTimersByTime(9900);
  expect(kanallar).toHaveLength(1);
  vi.advanceTimersByTime(700);
  expect(kanallar[0].close).toHaveBeenCalledOnce();
  expect(kanallar).toHaveLength(2);
  expect(sohbet.hal).toBe("baglaniyor");
  vi.advanceTimersByTime(10_600);
  expect(kanallar).toHaveLength(3);
  expect(bitti).not.toHaveBeenCalled();
  vi.advanceTimersByTime(10_000);
  expect(kanallar).toHaveLength(3);
  expect(bitti).toHaveBeenCalledOnce();
  expect(bitti.mock.calls[0][0]).toMatchObject({ kod: "baglanti", neden: "Bağlantı koptu. İnternetini kontrol edip yeniden sorabilirsin." });
});

it("açılıp susan bağlantı 20 saniye beklenir", () => {
  vi.advanceTimersByTime(9000);
  kanallar[0].ac();
  vi.advanceTimersByTime(19_900);
  expect(kanallar).toHaveLength(1);
  vi.advanceTimersByTime(700);
  expect(kanallar).toHaveLength(2);
});

it("şef bağlanınca süre durur; kullanıcı kapatınca yeniden denenmez", () => {
  kanallar[0].ac();
  kanallar[0].hazir();
  vi.advanceTimersByTime(60_000);
  expect(sohbet.hal).toBe("canli");
  expect(kanallar).toHaveLength(1);
  sohbet.bitir();
  vi.advanceTimersByTime(60_000);
  expect(kanallar).toHaveLength(1);
  expect(bitti).toHaveBeenCalledOnce();
});

it("geciken kapanış yeni bağlantıyı bozmaz", () => {
  vi.advanceTimersByTime(10_600);
  expect(kanallar).toHaveLength(2);
  kanallar[0].onclose?.();
  kanallar[1].ac();
  kanallar[1].hazir();
  expect(sohbet.hal).toBe("canli");
  expect(kanallar).toHaveLength(2);
});
