import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// iOS'ta görüşme, Siri ve arka plan sesi keser. Sahte tarayıcıyla: iz biter ya da susarsa mikrofon yeniden açılır,
// ses saati donarsa bağlam sürdürülür, olmazsa yenilenir; mikrofon kapalıyken oturum "playback" olur.

class Iz extends EventTarget {
  readyState: "live" | "ended" = "live";
  muted = false;
  stop() {
    this.readyState = "ended";
  }
  /** Sistem bitirdi (stop() olay yollamaz). */
  bit() {
    this.readyState = "ended";
    this.dispatchEvent(new Event("ended"));
  }
}
class Akis {
  iz = new Iz();
  getTracks = () => [this.iz];
  getAudioTracks = () => [this.iz];
}
class Dugum {
  port: { onmessage: ((e: unknown) => void) | null } = { onmessage: null };
  gain = { value: 1 };
  connect = (d: unknown) => d;
  disconnect() {}
}

let baglamlar: Baglam[] = [];
let donuk = false;
/** donuk iken sürdürme saati açar mı. */
let surdurmeAcar = true;
class Baglam {
  state = "running";
  sampleRate = 48000;
  destination = {};
  bas = Date.now();
  donan: number | null = null;
  audioWorklet = { addModule: async () => {} };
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

const yeniBelge = () => Object.assign(new EventTarget(), { hidden: false });
let belge = yeniBelge();
const oturum = { type: "auto" };
let akislar: Akis[] = [];
let izinVar = true;
/** Görüşme sürerken iOS mikrofon isteğini yanıtsız bırakabiliyor. */
let yanitsiz = false;
const bekleyen: (() => void)[] = [];
const gum = vi.fn(async () => {
  if (yanitsiz) await new Promise<void>((c) => bekleyen.push(c));
  if (oturum.type !== "play-and-record") throw new Error("AudioSession category is not compatible with audio capture.");
  if (!izinVar) throw new Error("NotAllowedError");
  const a = new Akis();
  akislar.push(a);
  return a;
});
const git = (ms: number) => vi.advanceTimersByTimeAsync(ms);
const gorun = async (gizli: boolean) => {
  belge.hidden = gizli;
  belge.dispatchEvent(new Event("visibilitychange"));
  await git(0);
};

async function kur() {
  vi.resetModules();
  const { sesMotoru, mikrofonBirak } = await import("../src/ders/ses");
  return { motor: sesMotoru(), mikrofonBirak };
}

beforeEach(() => {
  vi.useFakeTimers();
  baglamlar = [];
  akislar = [];
  donuk = false;
  surdurmeAcar = true;
  izinVar = true;
  yanitsiz = false;
  bekleyen.length = 0;
  belge = yeniBelge();
  oturum.type = "auto";
  gum.mockClear();
  vi.stubGlobal("window", Object.assign(Object.create(globalThis), { AudioContext: Baglam }));
  vi.stubGlobal("document", belge);
  vi.stubGlobal("navigator", { audioSession: oturum, mediaDevices: { getUserMedia: gum } });
  vi.stubGlobal("AudioWorkletNode", Dugum);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("ses oturumu", () => {
  it("mikrofon kapalıyken playback, açıkken play-and-record", async () => {
    const { motor, mikrofonBirak } = await kur();
    expect(oturum.type).toBe("playback");
    await motor.mikrofonAc();
    expect(oturum.type).toBe("play-and-record");
    mikrofonBirak();
    expect(oturum.type).toBe("playback");
    expect(akislar[0].iz.readyState).toBe("ended");
  });

  it("iPhone'da hoca konuşurken ara: iz bırakılır, oturum playback olur, bekçi açmaz; sonra geri açılır", async () => {
    const { motor } = await kur();
    await motor.mikrofonAc();
    motor.mikrofonAra();
    expect(oturum.type).toBe("playback");
    expect(akislar[0].iz.readyState).toBe("ended");
    await git(10000);
    expect(gum).toHaveBeenCalledTimes(1);
    motor.mikrofonDon();
    await git(0);
    expect(oturum.type).toBe("play-and-record");
    expect(akislar[1].iz.readyState).toBe("live");
  });

  it("açılırken ara verilirse gelen akış kapatılır; kapatılan mikrofon geri açılmaz", async () => {
    const { motor } = await kur();
    await motor.mikrofonAc();
    motor.mikrofonAra();
    yanitsiz = true;
    motor.mikrofonDon();
    await git(0);
    motor.mikrofonAra();
    yanitsiz = false;
    oturum.type = "play-and-record"; // istek açılışın başında verilmişti
    bekleyen.splice(0).forEach((c) => c());
    await git(0);
    expect(akislar.every((x) => x.iz.readyState === "ended")).toBe(true);
    expect(oturum.type).toBe("playback");
    motor.mikrofonKapat();
    const n = gum.mock.calls.length;
    motor.mikrofonDon();
    await git(10000);
    expect(gum).toHaveBeenCalledTimes(n);
  });

  it("mikrofon istenip beklenirken ara verilmez; açılışın arasına ara girerse oturum yeniden kayda alınır", async () => {
    const { motor } = await kur();
    await motor.mikrofonAc();
    motor.mikrofonAra();
    yanitsiz = true;
    const acik = motor.mikrofonAc();
    motor.mikrofonAra();
    expect(oturum.type).toBe("play-and-record");
    yanitsiz = false;
    bekleyen.splice(0).forEach((c) => c());
    await acik;
    expect(akislar.at(-1)!.iz.readyState).toBe("live");

    motor.mikrofonAra();
    yanitsiz = true;
    motor.mikrofonDon();
    await git(0);
    motor.mikrofonAra();
    motor.mikrofonDon();
    expect(oturum.type).toBe("play-and-record");
    yanitsiz = false;
    bekleyen.splice(0).forEach((c) => c());
    await git(0);
    expect(akislar.at(-1)!.iz.readyState).toBe("live");
  });

  it("izin yoksa hata verir, sonra yeniden denemez", async () => {
    const { motor } = await kur();
    izinVar = false;
    await expect(motor.mikrofonAc()).rejects.toThrow("NotAllowed");
    expect(oturum.type).toBe("playback");
    await git(20000);
    expect(gum).toHaveBeenCalledTimes(1);
  });

  it("izin beklenirken ekrandan çıkılırsa mikrofon açık kalmaz", async () => {
    const { motor } = await kur();
    const soz = motor.mikrofonAc();
    motor.mikrofonKapat();
    await soz;
    expect(motor.mikrofonAcik).toBe(false);
    expect(akislar[0].iz.readyState).toBe("ended");
  });

  it("aynı anda iki istek mikrofonu bir kez açar", async () => {
    const { motor } = await kur();
    await Promise.all([motor.mikrofonAc(), motor.mikrofonAc()]);
    await motor.mikrofonAc();
    expect(gum).toHaveBeenCalledTimes(1);
  });
});

describe("kesintiden sonra", () => {
  it("sorun yokken mikrofona ve bağlama dokunmaz", async () => {
    const { motor } = await kur();
    await motor.mikrofonAc();
    await git(60000);
    await gorun(true);
    await git(5000);
    await gorun(false);
    await git(10000);
    expect(gum).toHaveBeenCalledTimes(1);
    expect(baglamlar).toHaveLength(1);
  });

  it("sistem izi bitirirse mikrofon yeniden açılır ve ses gelir", async () => {
    const { motor } = await kur();
    await motor.mikrofonAc();
    akislar[0].iz.bit();
    await git(4000);
    expect(gum).toHaveBeenCalledTimes(2);
    expect(akislar[1].iz.readyState).toBe("live");
    await git(20000);
    expect(gum).toHaveBeenCalledTimes(2);
  });

  it("arka plandayken biten iz ekrana dönünce açılır", async () => {
    const { motor } = await kur();
    await motor.mikrofonAc();
    await gorun(true);
    akislar[0].iz.bit();
    await git(30000);
    expect(gum).toHaveBeenCalledTimes(1);
    await gorun(false);
    await git(4000);
    expect(gum).toHaveBeenCalledTimes(2);
  });

  it("susan iz kısa sürede kendisi dönerse dokunulmaz, dönmezse yeniden açılır", async () => {
    const { motor } = await kur();
    await motor.mikrofonAc();
    await gorun(true);
    akislar[0].iz.muted = true;
    await gorun(false);
    await git(900);
    akislar[0].iz.muted = false;
    await git(6000);
    expect(gum).toHaveBeenCalledTimes(1);
    akislar[0].iz.muted = true;
    await git(6000);
    expect(gum).toHaveBeenCalledTimes(2);
  });

  it("görüşme bitene dek açılamayan mikrofonu denemeyi sürdürür", async () => {
    const { motor } = await kur();
    await motor.mikrofonAc();
    izinVar = false;
    akislar[0].iz.bit();
    await git(15000);
    expect(motor.mikrofonAcik).toBe(false);
    izinVar = true;
    await git(6000);
    expect(motor.mikrofonAcik).toBe(true);
    expect(oturum.type).toBe("play-and-record");
  });

  it("görüşmede yanıtsız kalan istek toparlanmayı durdurmaz, geç gelen akış kapanır; kesinti süresi ölçülür", async () => {
    const { motor } = await kur();
    await motor.mikrofonAc();
    await git(10000);
    expect(motor.kesikMs).toBe(0);
    yanitsiz = true;
    akislar[0].iz.bit();
    await git(60000);
    expect(motor.kesikMs).toBeGreaterThan(55000);
    yanitsiz = false;
    await git(15000);
    expect(motor.mikrofonAcik).toBe(true);
    expect(motor.kesikMs).toBe(0);
    const acik = akislar.at(-1)!;
    bekleyen.forEach((c) => c());
    await git(1000);
    expect(akislar.filter((a) => a.iz.readyState === "live")).toEqual([acik]);
  });

  it("donan ses saati durdurup sürdürerek açılır, mikrofon açık olmasa da", async () => {
    const { motor } = await kur();
    await gorun(true);
    donuk = true;
    void motor.simdi;
    await gorun(false);
    await git(3000);
    expect(donuk).toBe(false);
    expect(baglamlar).toHaveLength(1);
    expect(motor.ctx.state).toBe("running");
  });

  it("sürdürmek yetmezse bağlam yenilenir, mikrofon yeni bağlama bağlanır", async () => {
    const { motor } = await kur();
    await motor.mikrofonAc();
    surdurmeAcar = false;
    donuk = true;
    void motor.simdi;
    await git(20000);
    expect(baglamlar.length).toBeGreaterThan(1);
    expect(baglamlar[0].state).toBe("closed");
    donuk = false;
    await git(6000);
    const n = baglamlar.length;
    expect(motor.ctx).toBe(baglamlar[n - 1]);
    expect(motor.mikrofonAcik).toBe(true);
    await git(30000);
    expect(baglamlar).toHaveLength(n);
  });

  it("uzun görüşmede bağlam sürekli yenilenmez", async () => {
    const { motor } = await kur();
    await motor.mikrofonAc();
    surdurmeAcar = false;
    donuk = true;
    void motor.simdi;
    await git(5 * 60000);
    expect(baglamlar.length).toBeLessThan(9);
  });
});
