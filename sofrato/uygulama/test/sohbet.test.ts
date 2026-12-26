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

it("abonelik ayı değişince yenile ve kanal kapanışı tek bağlantı başlatır", () => {
  const ilk = kanallar[0];
  ilk.ac();
  ilk.hazir();
  ilk.onmessage?.({ data: JSON.stringify({ type: "sofrato.durdu", kod: "yenile" }) });
  ilk.onclose?.();
  vi.advanceTimersByTime(1000);
  expect(kanallar).toHaveLength(2);
  expect(kanallar[1].url).toContain("devam=1");
  expect(bitti).not.toHaveBeenCalled();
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

it("sunucu şefle bağlantının koptuğunu söylerse yeniden denenir, olmazsa bağlantı hatası olur", () => {
  const durdu = (k: Kanal, kod: string) => k.onmessage?.({ data: JSON.stringify({ type: "sofrato.durdu", kod, neden: null }) });
  kanallar[0].ac();
  kanallar[0].hazir();
  durdu(kanallar[0], "yukari_kapandi");
  expect(bitti).not.toHaveBeenCalled();
  for (const i of [1, 2]) {
    vi.advanceTimersByTime(600);
    expect(sohbet.hal).toBe("baglaniyor");
    expect(kanallar).toHaveLength(i + 1);
    expect(kanallar[i].url).toContain("devam=1");
    kanallar[i].ac();
    durdu(kanallar[i], "yukari_503");
  }
  vi.advanceTimersByTime(60_000);
  expect(kanallar).toHaveLength(3);
  expect(bitti).toHaveBeenCalledOnce();
  expect(bitti.mock.calls[0][0]).toMatchObject({ kod: "baglanti", neden: "Bağlantı koptu. İnternetini kontrol edip yeniden sorabilirsin." });
});

it("şefin sözü ortasında kopan sohbet yeni bağlantıda sessizlikte yine kapanır", () => {
  kanallar[0].ac();
  kanallar[0].hazir();
  kanallar[0].onmessage?.({ data: JSON.stringify({ type: "response.created" }) });
  kanallar[0].onclose?.();
  vi.advanceTimersByTime(600);
  kanallar[1].ac();
  kanallar[1].hazir();
  vi.advanceTimersByTime(120_000);
  expect(bitti).toHaveBeenCalledOnce();
  expect(bitti.mock.calls[0][0]).toMatchObject({ kod: "sessiz" });
});

it("bağlanır bağlanmaz kopan bağlantı sonsuza dek denenmez; uzun süren bağlantıdan sonra denemeler baştan sayılır", () => {
  const kop = (i: number, ms: number) => {
    kanallar[i].ac();
    kanallar[i].hazir();
    vi.advanceTimersByTime(ms);
    kanallar[i].onclose?.();
    vi.advanceTimersByTime(600);
  };
  kop(0, 3000);
  kop(1, 3000);
  kop(2, 30_000);
  expect(kanallar).toHaveLength(4);
  for (const i of [3, 4]) kop(i, 3000);
  expect(kanallar).toHaveLength(5);
  expect(bitti).toHaveBeenCalledOnce();
  expect(bitti.mock.calls[0][0]).toMatchObject({ kod: "baglanti" });
});

it("sınır yanıtı yeniden denenmez", () => {
  kanallar[0].ac();
  kanallar[0].onmessage?.({ data: JSON.stringify({ type: "sofrato.durdu", kod: "ip_tavan", neden: null, odemeli: true }) });
  vi.advanceTimersByTime(60_000);
  expect(kanallar).toHaveLength(1);
  expect(bitti.mock.calls[0][0]).toMatchObject({ kod: "ip_tavan", odemeli: true });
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
