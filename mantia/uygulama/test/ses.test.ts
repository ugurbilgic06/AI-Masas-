import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Kamera } from "../src/okuma/kamera";
import { Ses } from "../src/okuma/ses";

// iOS'ta telefon görüşmesi, Siri ve arka plan sesi keser. Sahte tarayıcıyla: mikrofon izi biter ya da susarsa yeniden
// açılır, ses saati donarsa bağlam sürdürülür, olmazsa yenilenir, donan kamera yeniden açılır.

class Iz extends EventTarget {
  readyState: "live" | "ended" = "live";
  muted = false;
  constructor(readonly kind: "audio" | "video") {
    super();
  }
  stop() {
    this.readyState = "ended";
  }
}
class Akis {
  private izler: Iz[];
  constructor(izler: Iz[] = []) {
    this.izler = [...izler];
  }
  getTracks = () => [...this.izler];
  getAudioTracks = () => this.izler.filter((t) => t.kind === "audio");
  getVideoTracks = () => this.izler.filter((t) => t.kind === "video");
  addTrack = (t: Iz) => void this.izler.push(t);
  removeTrack = (t: Iz) => void (this.izler = this.izler.filter((x) => x !== t));
}
let dugumler: Dugum[] = [];
class Dugum {
  port: { onmessage: ((e: unknown) => void) | null } = { onmessage: null };
  gain = { value: 1 };
  connect = (d: unknown) => d;
  disconnect() {}
}
class MikrofonDugumu extends Dugum {
  constructor() {
    super();
    dugumler.push(this);
  }
}

let baglamlar: Baglam[] = [];
let donuk = false;
/** donuk iken sürdürme saati açar mı (görüşme sürerken açmaz). */
let surdurmeAcar = true;
class Baglam {
  state = "running";
  destination = {};
  bas = Date.now();
  donan: number | null = null;
  audioWorklet = { addModule: vi.fn(async () => {}) };
  constructor() {
    baglamlar.push(this);
  }
  get currentTime() {
    if (donuk) return (this.donan ??= (Date.now() - this.bas) / 1000);
    this.donan = null;
    return (Date.now() - this.bas) / 1000;
  }
  createGain = () => new Dugum();
  createMediaStreamSource = () => new Dugum();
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

const belge = { hidden: false, createElement: () => ({}) };
const oturum = { type: "auto" };
let izinVar = true;
const gum = vi.fn(async (k: { audio?: unknown; video?: unknown }) => {
  if (!izinVar) throw new Error("NotAllowedError");
  return new Akis([...(k.video ? [new Iz("video")] : []), ...(k.audio ? [new Iz("audio")] : [])]);
});
const git = (ms: number) => vi.advanceTimersByTimeAsync(ms);

/** Motorun yaptığı gibi: kamera ve mikrofon açılır, 2 saniyede bir toparla(). */
async function kur(video = true) {
  const kamera = new Kamera();
  await kamera.ac("environment", video);
  const ses = new Ses();
  const parcalar: number[] = [];
  const sustu = vi.fn();
  ses.onSustu = sustu;
  ses.onParca = (_, rms) => parcalar.push(rms);
  ses.mikrofonIste = () => kamera.sesYenile();
  await ses.mikrofonBagla(kamera.akis!);
  const z = setInterval(() => void ses.toparla(), 2000);
  gum.mockClear();
  return { kamera, parcalar, sustu, kapat: () => (clearInterval(z), ses.kapat(), kamera.kapat()) };
}
const mikrofon = (k: Kamera) => k.akis!.getAudioTracks()[0] as unknown as Iz;
const goruntu = (k: Kamera) => k.akis!.getVideoTracks()[0] as unknown as Iz;

beforeEach(() => {
  vi.useFakeTimers();
  baglamlar = [];
  dugumler = [];
  donuk = false;
  surdurmeAcar = true;
  izinVar = true;
  belge.hidden = false;
  oturum.type = "auto";
  gum.mockClear();
  vi.stubGlobal("window", Object.assign(Object.create(globalThis), { AudioContext: Baglam }));
  vi.stubGlobal("document", belge);
  vi.stubGlobal("navigator", { audioSession: oturum, mediaDevices: { getUserMedia: gum } });
  vi.stubGlobal("AudioWorkletNode", MikrofonDugumu);
  vi.stubGlobal("MediaStream", Akis);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("mikrofon kesintisi", () => {
  it("sorun yokken mikrofona, kameraya ve ses bağlamına dokunmaz", async () => {
    const { sustu } = await kur();
    expect(oturum.type).toBe("play-and-record");
    await git(60000);
    belge.hidden = true;
    await git(8000);
    belge.hidden = false;
    await git(10000);
    expect(gum).not.toHaveBeenCalled();
    expect(baglamlar).toHaveLength(1);
    expect(sustu).not.toHaveBeenCalled();
  });

  it("biten mikrofon yeniden açılır, ses yine rehbere gider, görüntü izi aynı kalır", async () => {
    const { kamera, parcalar } = await kur();
    const [eskiSes, eskiGoruntu] = [mikrofon(kamera), goruntu(kamera)];
    eskiSes.stop();
    await git(5000);
    expect(gum).toHaveBeenCalledTimes(1);
    expect(gum.mock.calls[0][0].video).toBeUndefined();
    expect(mikrofon(kamera)).not.toBe(eskiSes);
    expect(mikrofon(kamera).readyState).toBe("live");
    expect(goruntu(kamera)).toBe(eskiGoruntu);
    expect(eskiGoruntu.readyState).toBe("live");
    dugumler.at(-1)!.port.onmessage!({ data: { pcm: new ArrayBuffer(2), rms: 0.1 } });
    expect(parcalar).toEqual([0.1]);
    // Eski mikrofon düğümü artık dinlenmez; ses modülü aynı bağlama ikinci kez yüklenmez.
    expect(dugumler[0].port.onmessage).toBeNull();
    expect(baglamlar[0].audioWorklet.addModule).toHaveBeenCalledTimes(1);
    await git(20000);
    expect(gum).toHaveBeenCalledTimes(1);
  });

  it("susan mikrofon kısa sürede dönerse dokunulmaz, dönmezse yeniden açılır", async () => {
    const { kamera } = await kur();
    await git(1900);
    mikrofon(kamera).muted = true;
    await git(1000);
    mikrofon(kamera).muted = false;
    await git(8000);
    expect(gum).not.toHaveBeenCalled();
    mikrofon(kamera).muted = true;
    await git(5000);
    expect(gum).toHaveBeenCalledTimes(1);
  });

  it("görüşme bitene dek açılamayan mikrofonu denemeyi sürdürür", async () => {
    const { kamera } = await kur();
    izinVar = false;
    mikrofon(kamera).stop();
    await git(20000);
    expect(gum.mock.calls.length).toBeGreaterThan(3);
    izinVar = true;
    await git(5000);
    expect(mikrofon(kamera).readyState).toBe("live");
  });

  it("ekran arkadayken denemez, dönünce açar", async () => {
    const { kamera } = await kur();
    belge.hidden = true;
    mikrofon(kamera).stop();
    await git(20000);
    expect(gum).not.toHaveBeenCalled();
    belge.hidden = false;
    await git(5000);
    expect(mikrofon(kamera).readyState).toBe("live");
  });

  it("mikrofon yeniden açılırken okuma biterse açık kalmaz", async () => {
    const { kamera, kapat } = await kur();
    const acilan: Akis[] = [];
    gum.mockImplementationOnce(async () => {
      await new Promise((c) => setTimeout(c, 1000));
      acilan.push(new Akis([new Iz("audio")]));
      return acilan[0];
    });
    mikrofon(kamera).stop();
    await git(3900);
    expect(gum).toHaveBeenCalledTimes(1);
    kapat();
    await git(5000);
    expect(acilan[0].getTracks().map((t) => t.readyState)).toEqual(["ended"]);
  });
});

describe("ses saati", () => {
  it("sürdürmeyle açılan saat bağlamı yenilemez", async () => {
    const { sustu } = await kur();
    donuk = true;
    await git(6000);
    expect(donuk).toBe(false);
    expect(sustu).not.toHaveBeenCalled();
    expect(baglamlar).toHaveLength(1);
    expect(gum).not.toHaveBeenCalled();
  });

  it("görüşme sürerken rehberin duyulmadığı bildirilir, bağlam giderek seyrek yenilenir; bitince ses ve mikrofon çalışır", async () => {
    const { sustu, kamera } = await kur();
    donuk = true;
    surdurmeAcar = false;
    await git(3000);
    expect(sustu).not.toHaveBeenCalled();
    await git(4000);
    expect(sustu).toHaveBeenCalled();
    await git(120000);
    expect(baglamlar.length).toBeGreaterThan(1);
    expect(baglamlar.length).toBeLessThan(8);
    expect(baglamlar.slice(0, -1).every((b) => b.state === "closed")).toBe(true);
    surdurmeAcar = true;
    await git(5000);
    sustu.mockClear();
    await git(20000);
    expect(sustu).not.toHaveBeenCalled();
    expect(mikrofon(kamera).readyState).toBe("live");
    expect(baglamlar.at(-1)!.audioWorklet.addModule).toHaveBeenCalledTimes(1);
  });
});

describe("donan kamera", () => {
  const video = { currentTime: 0, paused: false, play: async () => {}, srcObject: null as unknown };
  const bak = async (k: Kamera, kac: number, ilerle: boolean) => {
    for (let i = 0; i < kac; i++) {
      if (ilerle) video.currentTime += 1;
      await k.denetle();
      await git(1000);
    }
  };

  it("akan görüntüye dokunmaz; 3 saniye donarsa yeniden açar, mikrofon aynı kalır", async () => {
    const { kamera } = await kur();
    await kamera.bagla(video as unknown as HTMLVideoElement);
    await bak(kamera, 10, true);
    await bak(kamera, 2, false);
    await bak(kamera, 2, true);
    expect(gum).not.toHaveBeenCalled();
    const [ses, eski] = [mikrofon(kamera), goruntu(kamera)];
    await bak(kamera, 3, false);
    expect(gum).toHaveBeenCalledTimes(1);
    expect(gum.mock.calls[0][0].audio).toBeUndefined();
    expect(eski.readyState).toBe("ended");
    expect(goruntu(kamera).readyState).toBe("live");
    expect(mikrofon(kamera)).toBe(ses);
    expect(video.srcObject).toBe(kamera.akis);
  });

  it("biten görüntü izi de yeniden açılır; sesli okumada kamera açılmaz", async () => {
    const { kamera } = await kur();
    await kamera.bagla(video as unknown as HTMLVideoElement);
    await bak(kamera, 2, true);
    goruntu(kamera).stop();
    await bak(kamera, 3, true);
    expect(gum).toHaveBeenCalledTimes(1);

    const sesli = await kur(false);
    await sesli.kamera.bagla(video as unknown as HTMLVideoElement);
    await bak(sesli.kamera, 6, false);
    expect(gum).not.toHaveBeenCalled();
  });
});
