import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { Ders, type DersBaglami } from "../src/ders/motor.svelte";

vi.mock("../src/cekirdek/yas", () => ({ yasDenetle: async () => "serbest" }));
vi.mock("../src/ders/kamera", () => ({
  Kamera: class {
    async ac() {}
    bagla() {}
    denetle() {}
    isik() { return 100; }
    kare() { return null; }
    kapat() {}
  },
}));
let konus: () => void;
vi.mock("../src/ders/ses", () => ({
  Ses: class {
    onParca!: (pcm: ArrayBuffer, rms: number) => void;
    mikrofonBagla() {
      konus = () => {
        for (let i = 0; i < 10; i++) this.onParca(new ArrayBuffer(2), 0.5);
      };
    }
    uyandir() {}
    toparla() {}
    kes() {}
    kapat() {}
  },
}));

class Kanal {
  readyState = 1;
  send = vi.fn();
  close = vi.fn();
  onmessage?: (e: { data: string }) => void;
  onclose?: () => void;
  constructor(readonly url: string) { kanallar.push(this); }
  hazir() { this.onmessage?.({ data: JSON.stringify({ type: "sofrato.hazir", kalan_sn: 500 }) }); }
}
let kanallar: Kanal[];
let ders: Ders;
let baglam: DersBaglami;

beforeEach(async () => {
  vi.useFakeTimers();
  vi.stubGlobal("window", globalThis);
  vi.stubGlobal("document", { hidden: false });
  vi.stubGlobal("WebSocket", Kanal);
  kanallar = [];
  baglam = {
    cihaz: "deneme", ayar: { kamera: "user", kulaklik: false }, ilerleme: { adim: 0, tamam: [] },
    kalanSn: 500, kisi: 2, kaydet: vi.fn(), bitti: vi.fn(), notEkle: vi.fn(),
    hafizaAcik: () => false, hafiza: () => "", hatirla: () => false,
  };
  ders = new Ders({ id: "deneme", baslik: "Çorba", alt: "", adimlar: [{ baslik: "Pişir", anlatim: "" }], malzemeler: [] }, baglam);
  await ders.hazirla({} as HTMLVideoElement);
  await ders.sefiCagir();
});

afterEach(() => {
  ders.bitir(null, "kullanici");
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("elle molada kanal ve sayaç durur, konuşma ve süre sonu şefi çağırmaz", () => {
  kanallar[0].hazir();
  ders.zamanlayiciKur(0.1, "Çorba", false);
  vi.advanceTimersByTime(2000);
  const kalan = ders.kalan;
  ders.durdur();
  expect(kanallar[0].close).toHaveBeenCalledOnce();
  expect(kanallar[0].send).toHaveBeenCalledWith(JSON.stringify({ type: "bitir" }));
  konus();
  vi.advanceTimersByTime(5000);
  expect(baglam.notEkle).toHaveBeenCalledWith("Süre doldu: Çorba", 0);
  ders.gorunurluk(true);
  vi.advanceTimersByTime(3000);
  ders.gorunurluk(false);
  vi.advanceTimersByTime(55000);
  expect(ders.hal).toBe("bekliyor");
  expect(ders.mola).toBe("elle");
  expect(ders.kalan).toBe(kalan);
  expect(kanallar).toHaveLength(1);
  ders.devamEt();
  const q = new URL(kanallar[1].url).searchParams;
  expect(q.get("uyandi")).toBe("Çorba");
  expect(q.get("dondu")).toBe("1");
  kanallar[1].hazir();
  expect(ders.hal).toBe("canli");
});

it("ilk bağlantıda durdurmaz, kopunca bekleyen yeniden bağlanmayı iptal eder", () => {
  ders.durdur();
  expect(ders.hal).toBe("baglaniyor");
  kanallar[0].hazir();
  kanallar[0].onclose?.();
  expect(ders.hal).toBe("baglaniyor");
  ders.durdur();
  vi.advanceTimersByTime(40_000);
  expect(kanallar).toHaveLength(1);
  expect(ders.hal).toBe("bekliyor");
  ders.devamEt();
  expect(new URL(kanallar[1].url).searchParams.has("dondu")).toBe(false);
});

it("sessizlik molasında konuşma hâlâ şefi çağırır", () => {
  kanallar[0].hazir();
  ders.beklemeyeAl();
  konus();
  expect(kanallar).toHaveLength(2);
});

it("elle mola arka plandaki 45 saniye sınırını kaldırmaz", () => {
  kanallar[0].hazir();
  ders.durdur();
  ders.gorunurluk(true);
  vi.advanceTimersByTime(45_000);
  expect(baglam.bitti).toHaveBeenCalledWith(expect.objectContaining({ kod: "arka_plan" }));
});

it("elle mola da yarım saat sonra biter", () => {
  kanallar[0].hazir();
  ders.durdur();
  vi.advanceTimersByTime(30 * 60_000 + 1000);
  expect(baglam.bitti).toHaveBeenCalledWith(expect.objectContaining({ kod: "mola" }));
});

it("şef zamanlayıcı ya da sessizlik yüzünden beklerken de durdurulur, süre sonu ve konuşma çağırmaz", () => {
  kanallar[0].hazir();
  ders.zamanlayiciKur(0.1, "Çorba", true);
  ders.beklemeyeAl({ etiket: "Çorba", bitis: Date.now() + 6000 });
  ders.durdur();
  expect(ders.mola).toBe("elle");
  expect(ders.bekleme).toBeNull();
  konus();
  vi.advanceTimersByTime(8000);
  expect(ders.hal).toBe("bekliyor");
  expect(ders.dolanlar).toEqual(["Çorba"]);
  expect(kanallar).toHaveLength(1);
  ders.devamEt();
  expect(ders.dolanlar).toEqual([]);
  expect(kanallar).toHaveLength(2);
});
