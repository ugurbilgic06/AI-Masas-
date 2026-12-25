// İlk açılıştan okumaya ve aboneliğe giden yolun gezintisi: geri tuşu, dönülen ekran ve bağlantı yokken iletiler.
import { beforeEach, describe, expect, it, vi } from "vitest";
import { donusYap, durum, durumYenile, geri, git, kayit, ONAY_SURUM, okuma, okumaBaslat, servisMesaji, ui } from "../src/cekirdek/uygulama.svelte";
import { turBul } from "../src/okuma/turler";
import { ilkDurum } from "../src/cekirdek/api";

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("window", globalThis);
  vi.stubGlobal("document", { hidden: false });
  Object.assign(durum, ilkDurum());
  Object.assign(ui, { ekran: "oku", sekme: "oku", panel: null, donus: null, cevrimdisi: false, onayAdim: 1, yuklendi: true });
  kayit.onay = { t: 1, surum: ONAY_SURUM };
  delete kayit.dogumSonra;
  delete kayit.profil;
  okuma.sonuc = null;
  return () => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  };
});

describe("gezinti", () => {
  it("geri tuşu onayın ikinci adımından ilkine döner", () => {
    delete kayit.onay;
    ui.onayAdim = 2;
    geri();
    expect(ui.onayAdim).toBe(1);
  });

  it("abonelik ve doğum bilgisi açıldığı ekrana döner", () => {
    git("hazirlik");
    git("abonelik");
    geri();
    expect(ui.ekran).toBe("hazirlik");
    git("kurulum");
    donusYap();
    expect(ui.ekran).toBe("hazirlik");
  });

  it("doğum bilgisi sorulurken geri tuşu ilk açılışta yer değiştirmez, geçildiyse geri döner", () => {
    git("kurulum");
    geri();
    expect(ui.ekran).toBe("kurulum");
    kayit.dogumSonra = true;
    geri();
    expect(ui.ekran).toBe("oku");
  });
});

describe("bağlantı yok", () => {
  it("durum yanıtsız kalınca ileti çıkar, okuma başlamaz, bağlantı gelince düzelir", async () => {
    let ag = false;
    vi.stubGlobal("fetch", async () => {
      if (!ag) throw new TypeError("ağ yok");
      return new Response(JSON.stringify({ ok: true, kalan_sn: 180, hak_sn: 180, servis: true }));
    });
    await durumYenile();
    expect(ui.cevrimdisi).toBe(true);
    expect(servisMesaji()).toContain("Couldn't connect");
    okumaBaslat(turBul("tarot"), { niyet: "" });
    expect(okuma.etkin).toBeNull();
    ag = true;
    await vi.advanceTimersByTimeAsync(31_000);
    expect(ui.cevrimdisi).toBe(false);
    expect(servisMesaji()).toBeNull();
    expect(durum.kalan_sn).toBe(180);
  });
});
