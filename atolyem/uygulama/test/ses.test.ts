import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Kamera } from "../src/ders/kamera";
import { Ses } from "../src/ders/ses";
import { Ders } from "../src/ders/motor.svelte";

// iPhone'da arama, Siri ve uygulama değişimi sesi, mikrofonu ve kamerayı durdurabiliyor. Sahte tarayıcıyla: mikrofon parçası
// kesilince ses hattı toparlanır, sorun yokken hiçbir şeye dokunulmaz.

class Iz {
  readyState: "live" | "ended" = "live";
  muted = false;
  constructor(readonly kind: "audio" | "video") {}
  stop() {
    this.readyState = "ended";
  }
}
class Akis {
  constructor(readonly izler: Iz[] = []) {}
  getTracks = () => this.izler;
  getAudioTracks = () => this.izler.filter((t) => t.kind === "audio");
  getVideoTracks = () => this.izler.filter((t) => t.kind === "video");
}
class Dugum {
  gain = { value: 1, setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() };
  connect = (d: unknown) => d;
  disconnect() {}
}

let baglamlar: Baglam[] = [];
let donuk = false;
/** donukken durdurup sürdürmek saati açar mı. */
let surdurmeAcar = true;
/** Sıradaki kaç yeni bağlamda addModule hiç dönmez. */
let takilan = 0;
class Baglam {
  state = "running";
  destination = {};
  sampleRate = 48000;
  createBiquadFilter = vi.fn(() => Object.assign(new Dugum(), { type: "", frequency: { value: 0 }, Q: { value: 0 } }));
  createOscillator = vi.fn(() => Object.assign(new Dugum(), { frequency: { setValueAtTime: vi.fn() }, start: vi.fn(), stop: vi.fn() }));
  private bas = Date.now();
  private donan: number | null = null;
  kaynaklar: { onended: (() => void) | null; start(t: number): void; stop(): void; connect(d: unknown): unknown; buffer: unknown }[] = [];
  audioWorklet = { addModule: takilan > 0 && takilan-- ? () => new Promise(() => {}) : async () => {} };
  constructor() {
    baglamlar.push(this);
  }
  get currentTime() {
    if (donuk) return (this.donan ??= (Date.now() - this.bas) / 1000);
    this.donan = null;
    return (Date.now() - this.bas) / 1000;
  }
  createGain = () => new Dugum();
  createMediaStreamSource = (a: Akis) => Object.assign(new Dugum(), { iz: a.getAudioTracks()[0] });
  createBuffer = (_: number, n: number, hiz: number) => ({ duration: n / hiz, getChannelData: () => new Float32Array(n) });
  createBufferSource = () => {
    const k = { onended: null, start: vi.fn(), stop: vi.fn(), connect: (d: unknown) => d, buffer: null };
    this.kaynaklar.push(k);
    return k;
  };
  async suspend() {
    this.state = "suspended";
  }
  async resume() {
    this.state = "running";
    if (surdurmeAcar) donuk = false;
  }
  async close() {
    this.state = "closed";
  }
}
/** Gerçek işleyici gibi: bağlam işledikçe 100 ms'de bir parça yollar (biten ya da susan izden sessizlik gelir). */
class Isleyici extends Dugum {
  port: { onmessage: ((e: unknown) => void) | null } = { onmessage: null };
  constructor(ctx: Baglam) {
    super();
    setInterval(() => {
      if (!donuk && ctx.state === "running") this.port.onmessage?.({ data: { pcm: new ArrayBuffer(3200), rms: 0 } });
    }, 100);
  }
}

let belge: { hidden: boolean; createElement(): object };
let akislar: Akis[] = [];
let izinVar = true;
const gum = vi.fn(async (k: { audio?: unknown; video?: unknown }) => {
  if (!izinVar) throw new Error("NotReadableError");
  const a = new Akis([...(k.audio ? [new Iz("audio")] : []), ...(k.video ? [new Iz("video")] : [])]);
  akislar.push(a);
  return a;
});
const video = () => {
  const v = { srcObject: null as Akis | null, paused: false, akiyor: true, t: 0, play: async () => void (v.paused = false), get currentTime() { return v.akiyor ? (v.t += 1) : v.t; } }; // prettier-ignore
  return v;
};
type Video = ReturnType<typeof video>;

/** Derstekine benzer düzen: kamera saniyede bir, ses 2 saniyede bir denetlenir. */
async function ders() {
  const kamera = new Kamera();
  const v = video();
  await kamera.ac("user");
  await kamera.bagla(v as unknown as HTMLVideoElement);
  const ses = new Ses();
  ses.mikrofonAc = () => kamera.mikrofonYenile();
  await ses.mikrofonBagla(kamera.akis!);
  setInterval(() => !belge.hidden && void kamera.denetle(), 1000);
  setInterval(() => void ses.toparla(), 2000);
  return { kamera, v: v as Video, ses, mik: () => kamera.akis!.getAudioTracks()[0] as unknown as Iz, goz: () => kamera.akis!.getVideoTracks()[0] as unknown as Iz };
}
const git = (ms: number) => vi.advanceTimersByTimeAsync(ms);

beforeEach(() => {
  vi.useFakeTimers();
  baglamlar = [];
  akislar = [];
  donuk = false;
  surdurmeAcar = izinVar = true;
  takilan = 0;
  belge = { hidden: false, createElement: () => ({}) };
  gum.mockClear();
  vi.stubGlobal("window", Object.assign(Object.create(globalThis), { AudioContext: Baglam }));
  vi.stubGlobal("document", belge);
  vi.stubGlobal("navigator", { mediaDevices: { getUserMedia: gum } });
  vi.stubGlobal("AudioWorkletNode", Isleyici);
  vi.stubGlobal("MediaStream", Akis);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("adımın iki tahta tıkı ve üç tonu aynı bağlamda çalar, hoca kuyruğunu ve mikrofonu etkilemez", async () => {
  const { ses, mik } = await ders();
  const mikrofon = mik();
  const c = baglamlar[0];
  ses.onCalma = vi.fn();
  ses.onParca = vi.fn();
  ses.cal(btoa("\0".repeat(48_000)));
  ses.adimBitti();
  ses.cal(btoa("\0".repeat(480)));
  expect(baglamlar).toHaveLength(1);
  expect(c.createBiquadFilter.mock.results.map(({ value }) => [value.type, value.frequency.value, value.Q.value]))
    .toEqual([["bandpass", 900, 9], ["bandpass", 1350, 9]]);
  expect(c.createOscillator.mock.results.map(({ value }) => value.frequency.setValueAtTime.mock.calls[0]))
    .toEqual([[450, 0], [675, 0.13], [330, 0.13]]);
  expect(c.kaynaklar).toHaveLength(4);
  [0.08, 0, 0.13, 1.08].forEach((t, i) => expect(c.kaynaklar[i].start).toHaveBeenCalledWith(t));
  await git(400);
  expect(mik()).toBe(mikrofon);
  expect(ses.onParca).toHaveBeenCalledTimes(4);
  expect(ses.caliyor).toBe(true);
  expect(ses.onCalma).toHaveBeenCalledExactlyOnceWith(true);
  ses.kes();
  expect(c.kaynaklar[1].stop).not.toHaveBeenCalled();
  expect(ses.caliyor).toBe(false);
  ses.kapat();
  ses.adimBitti();
  expect(c.kaynaklar).toHaveLength(4);
});

it("yeni adım onayı sayacı kısa süre gösterir, aynı adımda tıkı tekrarlamaz", async () => {
  const adim = { baslik: "Zincir", anlatim: "Zincir çek.", hedef: "32 zincir" };
  const ders = new Ders({
    id: "ornek", baslik: "Örnek", alt: "", malzemeler: [], adimlar: [adim, adim],
  }, {
    kisaYol: false, cihaz: "test", ayar: { kamera: "user", kulaklik: false },
    ilerleme: { adim: 0, tamam: [] }, kalanSn: 600,
    kaydet: vi.fn(), bitti: vi.fn(), notEkle: vi.fn(),
  });
  ders.sesiAc();
  ders.sayac = { ilmek: 32, sira: 3 };
  ders.adimaGec(1, true);
  expect(ders.tamamlanan).toEqual({ adim: 0, ilmek: 32, sira: 3 });
  expect(ders.sayac).toEqual({});
  expect(ders.ilerleme).toEqual({ adim: 1, tamam: [0] });
  expect(ders.hareketNotu).toBeNull();
  expect(baglamlar[0].createBiquadFilter).toHaveBeenCalledTimes(2);
  await git(3500);
  expect(ders.tamamlanan).toBeNull();
  ders.adimaGec(0, false);
  ders.adimaGec(1, true);
  expect(ders.tamamlanan).toBeNull();
  expect(baglamlar[0].createBiquadFilter).toHaveBeenCalledTimes(2);
});

it("onayla birleşen hoca notu kutlamadan sonra tek başına görünür ve 30 saniyede silinir", async () => {
  const adim = { baslik: "Zincir", anlatim: "Zincir çek." };
  const notEkle = vi.fn();
  const ders = new Ders({
    id: "ornek", baslik: "Örnek", alt: "", malzemeler: [], adimlar: [adim, adim],
  }, {
    kisaYol: false, cihaz: "test", ayar: { kamera: "user", kulaklik: false },
    ilerleme: { adim: 0, tamam: [] }, kalanSn: 600,
    kaydet: vi.fn(), bitti: vi.fn(), notEkle,
  });
  const metin = "İpi gevşek tut.";
  ders["arac"]({ type: "atolyem.arac", ad: "yaz", metin });
  await git(3999);
  ders.adimaGec(1, true);
  expect(notEkle).toHaveBeenLastCalledWith(`${metin}\n1. adım tamam.`, 1);
  await git(3200);
  expect(ders.tamamlanan).toBeNull();
  expect(ders.hareketNotu).toBe(metin);
  await git(26799);
  expect(ders.hareketNotu).toBe(metin);
  await git(1);
  expect(ders.hareketNotu).toBeNull();
});

describe("kesintiden sonra ses", () => {
  it("sorun yokken mikrofona, kameraya ve bağlama dokunmaz", async () => {
    const { ses } = await ders();
    await git(120_000);
    belge.hidden = true;
    await git(20_000);
    belge.hidden = false;
    await git(20_000);
    expect(gum).toHaveBeenCalledTimes(1);
    expect(baglamlar).toHaveLength(1);
    expect(ses.bozukMs).toBe(0);
  });

  it("biten mikrofon hemen yeniden açılır, kamera izi aynı kalır", async () => {
    const { ses, mik, goz } = await ders();
    const kameraIzi = goz();
    mik().stop();
    await git(5000);
    expect(gum).toHaveBeenCalledTimes(2);
    expect(gum.mock.calls[1][0]).not.toHaveProperty("video");
    expect(mik().readyState).toBe("live");
    expect(goz()).toBe(kameraIzi);
    expect(kameraIzi.readyState).toBe("live");
    await git(30_000);
    expect(gum).toHaveBeenCalledTimes(2);
    expect(ses.bozukMs).toBe(0);
  });

  it("susan mikrofon kısa sürede kendisi dönerse dokunulmaz, dönmezse yeniden açılır", async () => {
    const { mik } = await ders();
    mik().muted = true;
    await git(4000);
    mik().muted = false;
    await git(10_000);
    expect(gum).toHaveBeenCalledTimes(1);
    mik().muted = true;
    await git(12_000);
    expect(gum).toHaveBeenCalledTimes(2);
    expect(mik().muted).toBe(false);
  });

  it("donan ses saati durdurup sürdürerek açılır", async () => {
    const { ses } = await ders();
    donuk = true;
    void ses.ctx.currentTime;
    await git(6000);
    expect(donuk).toBe(false);
    expect(baglamlar).toHaveLength(1);
    await git(4000);
    expect(ses.bozukMs).toBe(0);
  });

  it("sürdürmek yetmezse bağlam yenilenir; görüşme uzun sürerse sürekli yenilenmez", async () => {
    const { ses } = await ders();
    surdurmeAcar = false;
    donuk = true;
    void ses.ctx.currentTime;
    await git(20_000);
    expect(baglamlar.length).toBeGreaterThan(1);
    expect(baglamlar[0].state).toBe("closed");
    expect(ses.bozukMs).toBeGreaterThan(15_000);
    await git(5 * 60_000);
    expect(baglamlar.length).toBeLessThan(9);
    donuk = false;
    await git(8000);
    expect(ses.bozukMs).toBe(0);
    expect(ses.ctx).toBe(baglamlar.at(-1));
  });

  it("görüşme sürerken açılamayan mikrofon sonra açılır", async () => {
    const { ses, kamera, mik } = await ders();
    izinVar = false;
    mik().stop();
    await git(60_000);
    expect(ses.bozukMs).toBeGreaterThan(50_000);
    expect(gum.mock.calls.length).toBeLessThan(12);
    izinVar = true;
    await git(12_000);
    expect(kamera.akis!.getAudioTracks()[0].readyState).toBe("live");
    expect(ses.bozukMs).toBe(0);
  });

  it("yanıtsız kalan mikrofon isteği sonraki denemeleri durdurmaz, geç gelen akış kapatılır", async () => {
    const { ses, mik } = await ders();
    let ver!: () => void;
    gum.mockImplementationOnce(async () => {
      await new Promise<void>((c) => (ver = c));
      const a = new Akis([new Iz("audio")]);
      akislar.push(a);
      return a;
    });
    mik().stop();
    await git(16_000);
    expect(gum).toHaveBeenCalledTimes(3);
    expect(mik().readyState).toBe("live");
    ver();
    await git(5000);
    expect(akislar.at(-1)!.izler[0].readyState).toBe("ended");
    expect(mik().readyState).toBe("live");
    expect(ses.bozukMs).toBe(0);
  });

  it("yeni ses hattı takılırsa bir süre sonra yeniden kurulur", async () => {
    const { ses } = await ders();
    surdurmeAcar = false;
    donuk = true;
    void ses.ctx.currentTime;
    takilan = 1;
    await git(12_000);
    expect(baglamlar).toHaveLength(2);
    donuk = false;
    await git(60_000);
    expect(ses.bozukMs).toBe(0);
  });

  it("arka plandaki süre bozuk sayılmaz", async () => {
    const { ses, mik } = await ders();
    izinVar = false;
    mik().stop();
    await git(8000);
    expect(ses.bozukMs).toBeGreaterThan(4000);
    belge.hidden = true;
    await git(30_000);
    expect(ses.bozukMs).toBe(0);
    izinVar = true;
    belge.hidden = false;
    await git(5000);
    expect(mik().readyState).toBe("live");
  });

  it("bitiş olayı kaybolan çalma kuyruğu boşaltılır", async () => {
    const { ses } = await ders();
    const calma: boolean[] = [];
    ses.onCalma = (c) => calma.push(c);
    ses.cal(btoa("\0".repeat(48_000))); // 1 sn
    expect(ses.caliyor).toBe(true);
    await git(5000);
    expect(ses.caliyor).toBe(false);
    expect(calma).toEqual([true, false]);
  });

  it("ders kapanınca açılmakta olan mikrofon açık kalmaz", async () => {
    const { ses, kamera, mik } = await ders();
    let ver!: () => void;
    gum.mockImplementationOnce(async () => {
      await new Promise<void>((c) => (ver = c));
      const a = new Akis([new Iz("audio")]);
      akislar.push(a);
      return a;
    });
    mik().stop();
    await git(3000);
    ses.kapat();
    kamera.kapat();
    ver();
    await git(10_000);
    expect(akislar.flatMap((a) => a.izler).every((t) => t.readyState === "ended")).toBe(true);
    expect(gum).toHaveBeenCalledTimes(2);
  });
});

describe("kesintiden sonra kamera", () => {
  it("3 saniye donuk kalan görüntü yeniden açılır, mikrofon izi aynı kalır", async () => {
    const { kamera, v, mik, goz } = await ders();
    const mikrofon = mik();
    v.akiyor = false;
    goz().stop();
    await git(2500);
    expect(gum).toHaveBeenCalledTimes(1);
    v.akiyor = true;
    goz().muted = true;
    await git(1000);
    expect(gum).toHaveBeenCalledTimes(2);
    expect(gum.mock.calls[1][0]).not.toHaveProperty("audio");
    expect(goz().readyState).toBe("live");
    expect(mik()).toBe(mikrofon);
    expect(v.srcObject).toBe(kamera.akis);
    await git(60_000);
    expect(gum).toHaveBeenCalledTimes(2);
  });

  it("açılamayan kamera giderek seyrek denenir", async () => {
    const { v, goz } = await ders();
    izinVar = false;
    v.akiyor = false;
    goz().stop();
    await git(120_000);
    expect(gum.mock.calls.length).toBeLessThan(9);
    izinVar = v.akiyor = true;
    await git(25_000);
    expect(goz().readyState).toBe("live");
  });

  it("yanıtsız kalan kamera isteği sonraki denemeleri durdurmaz", async () => {
    const { v, goz } = await ders();
    gum.mockImplementationOnce(() => new Promise(() => {}));
    v.akiyor = false;
    goz().stop();
    await git(12_000);
    v.akiyor = true;
    await git(10_000);
    expect(gum).toHaveBeenCalledTimes(3);
    expect(goz().readyState).toBe("live");
  });

  it("duraklayan video sürdürülür", async () => {
    const { v } = await ders();
    v.paused = true;
    await git(1100);
    expect(v.paused).toBe(false);
    expect(gum).toHaveBeenCalledTimes(1);
  });
});
