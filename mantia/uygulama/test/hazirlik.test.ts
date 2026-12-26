import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "svelte/server";
import { dilKur, type DilKodu } from "../src/dil/dil";
import { ilkDurum } from "../src/cekirdek/api";
import type { DefterKaydi, DevamKaydi } from "../src/cekirdek/depo";
import {
  defter, defterdenDevam, defterSil, DEVAM_MS, devamKaydi, durum, geri, git, hazirlikAc, hazirliktanDevam,
  kayit, okuma, okumaBaslat, oneriyiAc, panelAc, rehberSec, sonOkuma, sonOkumayiGizle, ui,
} from "../src/cekirdek/uygulama.svelte";
import { Okuma, type Sonuc } from "../src/okuma/motor.svelte";
import { turBul } from "../src/okuma/turler";
import Oku from "../src/ekranlar/Oku.svelte";
import Hazirlik from "../src/ekranlar/Hazirlik.svelte";

const simdi = Date.UTC(2026, 11, 26, 0, 4);
const hafta = 7 * 86400000;
const kartlar = [{ kart: "star", ters: true, pozisyon: "guidance" }];
const eski: DefterKaydi = {
  id: "kayit", tur: "tarot", zaman: simdi - hafta * 2, son: simdi - hafta, dk: 8, rehber: "orion",
  niyet: "İlk soru", ozet: "Önceki yorum", not: "Kendi notum", kartlar, iz: ["ilk söz"],
};
const yarim: DevamKaydi = {
  kimlik: "oturum", defterId: "kayit", tur: "tarot", rehber: "nova", niyet: "Kayıtlı soru", acilim: "tek",
  cekilen: kartlar, kartlar, cizgiler: [], semboller: [], iz: ["önceki söz"], zaman: [], dk: 5, ozet: null,
  t: simdi - DEVAM_MS, bitti: false,
};
const sonuc: Sonuc = {
  kod: "kullanici", sureDk: 9, ozet: "Yeni yorum", kartlar, iz: ["son söz"], cizgiler: [],
  semboller: [], bolumler: [], kare: null, sonNot: null, neden: null,
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(simdi);
  vi.stubGlobal("window", globalThis);
  vi.stubGlobal("matchMedia", () => ({ matches: true }));
  vi.stubGlobal("document", { createElement: () => ({}) });
  vi.spyOn(Okuma.prototype, "sesiAc").mockImplementation(() => {});
  git("oku");
  ui.yuklendi = true;
  ui.bildirim = "";
  okuma.etkin = null;
  Object.assign(durum, ilkDurum(), { kalan_sn: 180, bolge: {}, servis_neden: null });
  kayit.ayar.rehber = "selene";
  kayit.defter = [structuredClone(eski)];
  delete kayit.devam;
  delete kayit.sonGizli;
  delete kayit.elOnay;
});
afterEach(() => {
  dilKur("en", {});
  vi.restoreAllMocks();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("Okuma ve hazırlık", () => {
  it("soru ana ekranda, yorum yalnız hazırlıkta. Tek kart ve ters yönü korunur", () => {
    const ana = render(Oku).body;
    expect(ana).toContain("İlk soru");
    expect(ana).not.toContain("Önceki yorum");
    expect(ana).toContain("star.webp");
    expect(ana.match(/data-tur=/g)).toHaveLength(4);
    oneriyiAc(sonOkuma()!);
    expect(ui.ekran).toBe("hazirlik");
    expect(okuma.etkin).toBeNull();
    const hazir = render(Hazirlik).body;
    for (const metin of ["Önceki yorum", "Guidance", "Reversed", "The Star", "Orion"]) expect(hazir).toContain(metin);
    expect(hazir).not.toContain("Draw for me");
    expect(hazir.match(/star\.webp/g)).toHaveLength(1);
    panelAc("kart");
    geri();
    expect(ui.ekran).toBe("hazirlik");
    geri();
    expect(ui.ekran).toBe("oku");
    expect(ui.hazirlik).toBeNull();
  });

  it("notlar aday değildir, gizleme eski okumaya düşmez, boş liste tüm türleri sunar", () => {
    kayit.defter!.unshift({ id: "n", tur: "not", zaman: simdi }, { ...eski, id: "yeni", son: simdi });
    expect(sonOkuma()?.id).toBe("yeni");
    sonOkumayiGizle("yeni");
    expect(sonOkuma()).toBeNull();
    const ana = render(Oku).body;
    expect(ana.match(/data-tur=/g)).toHaveLength(7);
    expect(ana).not.toContain("İlk soru");
    expect(ana).toContain("Add your birth details");
    expect(defter()).toHaveLength(3);
    durum.bolge = { el_kapali: true };
    kayit.defter = [];
    expect(render(Oku).body.match(/data-tur=/g)).toHaveLength(6);
    hazirlikAc("el");
    expect(render(Hazirlik).body).toContain("Palm reading isn");
  });

  it("kartsız her türde kendi içeriği görünür, sorusuz kayda örnek açılım eklenmez", () => {
    for (const tur of ["harita", "sayi", "kahve", "cay", "iching", "el", "tarot"] as const) {
      kayit.defter = [{ id: "bos", tur, zaman: simdi, dk: 5 }];
      const ana = render(Oku).body;
      expect(ana).toContain("Continue your reading");
      expect(ana).not.toContain("okuma-karti");
      oneriyiAc(sonOkuma()!);
      const hazir = render(Hazirlik).body;
      expect(hazir).not.toContain("okuma-karti");
      if (tur === "tarot") expect(hazir).not.toContain("tarot.webp");
      expect(hazir).toContain("Add a follow-up question");
      geri();
    }
  });

  it("bütün sözlüklerde iki ekran ve yeni metinler yüklenir", () => {
    const sozlukler = import.meta.glob<Record<string, string | Record<string, string>>>(["../src/diller/*.json", "!../src/diller/kaynak.json"], { eager: true, import: "default" });
    kayit.defter = [{ ...eski, cekilen: kartlar }];
    for (const [yol, sozluk] of Object.entries(sozlukler)) {
      const dil = yol.split("/").at(-1)!.split(".")[0] as DilKodu;
      dilKur(dil, sozluk);
      for (const anahtar of ["Add a follow-up question", "Microphone access is required.", "Abandon unfinished reading", "Hide last reading", "Voice only", "Camera and voice"]) {
        expect(sozluk[anahtar], dil).toBeTruthy();
        expect(sozluk[anahtar], dil).not.toBe(anahtar);
      }
      expect(render(Oku).body, dil).toContain("İlk soru");
      oneriyiAc(sonOkuma()!);
      const hazir = render(Hazirlik).body;
      expect(hazir, dil).not.toMatch(/Microphone access is required|Add a follow-up question|\{\d\}/);
      expect(hazir, dil).toContain("star.webp");
      geri();
    }
  });

  it("okuyucuya gizleme, yarımdan vazgeçme, önizlemenin hedefi ve görüşme biçimi bildirilir", () => {
    const ana = render(Oku).body;
    expect(ana).toContain('aria-label="Hide last reading"');
    expect(ana).toMatch(/onizleme[^>]*>.*?Open journal.*?The Star/s);
    const dugmeler = ana.match(/<button\b[^>]*>.*?<\/button>/gs)!;
    expect(dugmeler.find((x) => x.includes('data-tur="sayi"'))).toContain("Voice only");
    expect(dugmeler.find((x) => x.includes('data-tur="kahve"'))).toContain("Camera and voice");
    kayit.devam = { ...yarim, defterId: undefined };
    const ara = render(Oku).body;
    expect(ara).toContain('aria-label="Abandon unfinished reading"');
    expect(ara).toMatch(/onizleme[^>]*>.*?Get ready.*?The Star/s);
    expect(ara.match(/<button\b[^>]*>.*?<\/button>/gs)!.find((x) => x.includes("Continue your reading"))).toContain("Voice only");
  });

  it("eski tek kartta konum belirsizse ad uydurmaz, motorun üçlü varsayılanını korur", () => {
    kayit.defter = [{ ...eski, kartlar: [{ kart: "star", ters: true }] }];
    defterdenDevam(eski.id);
    const hazir = render(Hazirlik).body;
    expect(hazir).not.toMatch(/Guidance|Past/);
    expect(hazir).toContain("Reversed");
    hazirliktanDevam();
    expect(okuma.etkin!["b"].acilim).toBe("uclu");
  });

  it("açılımı bilinen tek ve yarım üçlüde ilk kartın konumunu motora göre gösterir", () => {
    for (const acilim of ["tek", "uclu"] as const) {
      kayit.devam = { ...yarim, acilim, kartlar: [], cekilen: [{ kart: "star", ters: false }] };
      oneriyiAc(devamKaydi()!);
      expect(render(Hazirlik).body).toContain(acilim === "tek" ? "Guidance" : "Past");
      hazirliktanDevam();
      expect(okuma.etkin?.kartlar[0].pozisyon).toBe(acilim === "tek" ? "guidance" : "past");
      okuma.etkin = null;
      git("oku");
    }
  });

  it("Hazırlan, korunan açılımı, atışları veya fincanı yeniden hazırlatmaz", () => {
    const hazirlan = (k: Partial<DefterKaydi>) => {
      kayit.defter = [{ id: eski.id, tur: "tarot", zaman: simdi, ...k }];
      defterdenDevam(eski.id);
      panelAc("adimlar");
      const html = render(Hazirlik).body;
      expect(html).toContain("Open journal");
      git("oku");
      return html;
    };
    const cekilen = ["tower", "star", "three-of-cups"].map((kart) => ({ kart, ters: false }));
    const tarot = hazirlan({ cekilen });
    expect(tarot).not.toMatch(/Shuffle|own deck|Draw for me|face down/);
    expect(tarot).toContain("Ask about any card");
    const para = hazirlan({ tur: "iching", atilan: [6, 7, 8, 9, 8, 7] });
    expect(para).not.toMatch(/Throw for me|throw all three|Show each throw/);
    expect(para).toContain("Ask what the hexagram means");
    expect(hazirlan({ tur: "iching", cizgiler: [7, 8] })).toContain("Line 3 of 6");
    for (const tur of ["kahve", "cay"] as const) {
      expect(hazirlan({ tur, fincanHazir: true })).not.toMatch(/Brew|Swirl|Let it rest/);
    }
    hazirlikAc("tarot");
    panelAc("adimlar");
    expect(render(Hazirlik).body).toContain("Shuffle your deck");
  });

  it("servis engeli öneriyi kaldırır, seçim ekranında gerekçeyi gösterir", () => {
    durum.bolge = { ucretli_kapali: true };
    expect(render(Oku).body).not.toContain("Continue your reading");
    hazirlikAc("kahve");
    const hazir = render(Hazirlik).body;
    expect(hazir).toContain("Live readings aren");
    expect(hazir).not.toContain("Get minutes");
    expect(hazir).toMatch(/<button[^>]*baslat[^>]*disabled/);
    durum.bolge = {};
    hazirlikAc("sayi");
    expect(render(Hazirlik).body).toContain("Add your birth details");
  });

  it("yeni okumada deste ve para seçimi izin satırını değiştirir, dakika sayfasından geri dönülür", () => {
    for (const tur of ["tarot", "iching"] as const) {
      hazirlikAc(tur);
      expect(render(Hazirlik).body).toContain("Mantia needs camera and microphone access.");
      ui.hazirlik!.benimIcin = true;
      ui.hazirlik!.soru = "Taslak";
      git("abonelik");
      geri();
      expect(ui.ekran).toBe("hazirlik");
      expect(render(Hazirlik).body).toContain("Microphone access is required.");
      expect(ui.hazirlik?.soru).toBe("Taslak");
      hazirlikAc(tur);
      expect(ui.hazirlik?.soru).toBe("");
      expect(ui.hazirlik?.benimIcin).toBe(false);
    }
  });

  it("hazırlık açıldığı sekmeye veya kayda döner, kayıtla arasında döngü oluşmaz", () => {
    git("harita");
    hazirlikAc("harita");
    geri();
    expect(ui.ekran).toBe("harita");
    for (const sekme of ["oku", "defter"] as const) {
      git(sekme);
      ui.kayitId = eski.id;
      git("kayit");
      defterdenDevam(eski.id);
      git("abonelik");
      geri();
      expect(ui.ekran).toBe("hazirlik");
      geri();
      expect(ui.ekran).toBe("kayit");
      expect(ui.kayitId).toBe(eski.id);
      geri();
      expect(ui.ekran).toBe(sekme);
    }
  });

  it("rehber katılmadan çıkınca otomatik kartlar veya atışlar Defter'e ve ana ekrana düşmez", () => {
    for (const tur of ["tarot", "iching"] as const) {
      hazirlikAc(tur);
      okumaBaslat(turBul(tur), tur === "tarot" ? { niyet: "", cekilen: kartlar } : { niyet: "", atilan: [6, 7, 8, 9, 7, 8] });
      expect(okuma.etkin?.sesli).toBe(true);
      geri();
      expect(okuma.sonuc).toMatchObject({ sureDk: 0, kartlar: [], cizgiler: [] });
      expect(okuma.defterId).toBeNull();
      expect(defter()).toEqual([eski]);
      expect(devamKaydi()).toBeNull();
      expect(sonOkuma()?.id).toBe(eski.id);
    }
  });

  it("çağrı öncesi izin hatası kartları kaydetmez, devamdan vazgeçmek eski kaydı değiştirmez", () => {
    okumaBaslat(turBul("tarot"), { niyet: "", cekilen: kartlar });
    okuma.etkin!.bitir(null, "izin");
    expect(defter()).toEqual([eski]);
    git("oku");
    oneriyiAc(sonOkuma()!);
    hazirliktanDevam();
    geri();
    expect(okuma.defterId).toBe(eski.id);
    expect(okuma.sonuc?.kartlar).toEqual(kartlar);
    expect(defter()).toEqual([eski]);
  });

  it("yeniden denerken tür değişse bile geri tuşu önceki okumanın sonucuna döner", () => {
    okumaBaslat(turBul("kahve"), { niyet: "" });
    okuma.etkin!.bitir(null, "izin");
    hazirlikAc("kahve");
    hazirlikAc("tarot");
    geri();
    expect(ui.ekran).toBe("son");
    expect(ui.tur?.id).toBe("kahve");
    expect(okuma.sonuc?.kod).toBe("izin");
  });

  it("30. dakikada yarım öncelikli. Başlatmadan süre aşılırsa başka kaydı başlatmaz", () => {
    kayit.devam = structuredClone(yarim);
    expect(sonOkuma()).toBeNull();
    oneriyiAc(devamKaydi()!);
    expect(ui.hazirlik?.kaynak).toBe("yarim");
    vi.advanceTimersByTime(1);
    hazirliktanDevam();
    expect(ui.ekran).toBe("oku");
    expect(ui.bildirim).toContain("can't be continued");
    expect(okuma.etkin).toBeNull();
    expect(kayit.devam).toBeUndefined();
  });

  it("Defterden silince yalnız bağlı yarım ve hazırlığı temizler, eski öneriyle devam edilmez", () => {
    const depo = new Map<string, string>();
    vi.stubGlobal("localStorage", { setItem: depo.set.bind(depo), removeItem: depo.delete.bind(depo) });
    kayit.devam = structuredClone(yarim);
    kayit.defter!.push({ ...eski, id: "diger" });
    oneriyiAc(devamKaydi()!);
    ui.hazirlik!.soru = "Taslak";
    defterSil("diger");
    expect(devamKaydi()?.kimlik).toBe(yarim.kimlik);
    expect(ui.hazirlik?.soru).toBe("Taslak");
    ui.kayitId = eski.id;
    git("kayit");
    defterSil(eski.id);
    expect(ui.hazirlik).toBeNull();
    expect(kayit.devam).toBeUndefined();
    const saklanan = JSON.parse(depo.get("mantia")!);
    expect(saklanan.devam).toBeUndefined();
    expect(saklanan.defter).toEqual([]);
    geri();
    expect(ui.ekran).toBe("oku");
    expect(render(Oku).body).not.toContain(yarim.niyet);
    oneriyiAc(yarim);
    hazirliktanDevam();
    expect(okuma.etkin).toBeNull();
    expect(defter()).toEqual([]);
  });

  it("Defter kaydı artık yoksa eski sürümden kalan yarımı önermez, bağımsız yarım geçerlidir", () => {
    kayit.defter = [];
    kayit.devam = structuredClone(yarim);
    expect(devamKaydi()).toBeNull();
    expect(render(Oku).body).not.toContain(yarim.niyet);
    okumaBaslat(turBul(yarim.tur), { niyet: yarim.niyet, devam: yarim });
    expect(okuma.etkin).toBeNull();
    kayit.devam = { ...yarim, defterId: undefined };
    expect(devamKaydi()?.kimlik).toBe(yarim.kimlik);
  });

  it("silinen kaydı geciken yarım veya bitiş bildirimi yeniden oluşturmaz", () => {
    defterdenDevam(eski.id);
    hazirliktanDevam();
    const b = okuma.etkin!["b"];
    defterSil(eski.id);
    b.devamYaz!({ iz: [], kartlar, cizgiler: [], semboller: [], zaman: [], dk: 5, ozet: null, bitti: true });
    b.bitti(sonuc);
    expect(kayit.devam).toBeUndefined();
    expect(defter()).toEqual([]);
    expect(okuma.defterId).toBeNull();
  });

  it("Hazırlan üzerinden aynı Defter kaydına gidip devam edince taslak ve rehber korunur", () => {
    oneriyiAc(sonOkuma()!);
    const h = ui.hazirlik!;
    rehberSec("nova");
    h.soru = "Peki ya sonra?";
    panelAc("adimlar");
    ui.kayitId = eski.id;
    git("kayit");
    defterdenDevam(eski.id);
    expect(ui.ekran).toBe("hazirlik");
    expect(ui.hazirlik).toBe(h);
    expect(ui.hazirlik).toMatchObject({ soru: "Peki ya sonra?", rehber: "nova" });
    hazirliktanDevam();
    expect(okuma.etkin?.izOzeti()).toContain("Peki ya sonra?");
    expect(okuma.etkin?.rehberId).toBe("nova");
  });

  it("Defter dönüşünde yarımın süresi geçmişse süresi dolan oturumu geri getirmez", () => {
    kayit.devam = structuredClone(yarim);
    oneriyiAc(devamKaydi()!);
    ui.hazirlik!.soru = "Yarımın sorusu";
    git("kayit");
    defterdenDevam(eski.id);
    expect(ui.hazirlik?.soru).toBe("Yarımın sorusu");
    git("kayit");
    vi.advanceTimersByTime(1);
    defterdenDevam(eski.id);
    expect(ui.hazirlik?.kaynak).toBe("defter");
    expect(ui.hazirlik?.devam?.kimlik).not.toBe(yarim.kimlik);
  });

  it("yedi gün sınırı yalnız ana ekran girişi içindir. Defterden devam aynı kaydı günceller", () => {
    oneriyiAc(sonOkuma()!);
    vi.advanceTimersByTime(1);
    hazirliktanDevam();
    expect(okuma.etkin).toBeNull();
    expect(sonOkuma()).toBeNull();
    defterdenDevam(eski.id);
    expect(ui.hazirlik?.kaynak).toBe("defter");
    rehberSec("nova");
    ui.hazirlik!.soru = "  Yeni soru  ";
    hazirliktanDevam();
    const o = okuma.etkin!;
    expect(o.rehberId).toBe("nova");
    expect(o["b"].niyet).toBe("İlk soru");
    for (const metin of ["ilk söz", "Önceki yorum", "Kendi notum", "Yeni soru"]) expect(o.izOzeti()).toContain(metin);
    expect(o["b"].hafiza).not.toContain("İlk soru");
    expect(o.kartlar).toEqual(kartlar);
    o["b"].bitti(sonuc);
    expect(defter()).toHaveLength(1);
    expect(defter()[0]).toMatchObject({ id: eski.id, niyet: eski.niyet, rehber: "nova", not: eski.not, ozet: sonuc.ozet, dk: 9 });
  });

  it("yarımın çekilen kartları, niyeti, süresi ve kimliği korunur, iki kere başlamaz", () => {
    kayit.devam = structuredClone(yarim);
    defterdenDevam(eski.id);
    hazirliktanDevam();
    hazirliktanDevam();
    expect(Okuma.prototype.sesiAc).toHaveBeenCalledOnce();
    expect(okuma.kimlik).toBe(yarim.kimlik);
    const o = okuma.etkin!;
    expect(o.sesli).toBe(true);
    expect(o["b"]).toMatchObject({ niyet: yarim.niyet, acilim: "tek", cekilen: kartlar, rehber: "nova", devam: { dk: 5, araDk: 30, iz: yarim.iz } });
    expect(devamKaydi()).toBeNull();
    expect(sonOkuma()).toBeNull();
  });

  it("bekleyen fincan zamanlayıcısı ve semboller sürer", () => {
    const zaman = [{ id: 8, etiket: "Soğut", bitis: simdi + 100000 }];
    kayit.devam = { ...yarim, tur: "kahve", fincanHazir: false, kartlar: [], cekilen: undefined, zaman, semboller: [{ ad: "Bird" }] };
    oneriyiAc(devamKaydi()!);
    expect(render(Hazirlik).body).not.toContain("star.webp");
    hazirliktanDevam();
    const o = okuma.etkin!;
    expect(o.zamanlayicilar[0]).toMatchObject(zaman[0]);
    expect(o.semboller).toEqual([{ ad: "Bird" }]);
    expect(o.fincanHazir).toBe(false);
    expect(o.sesli).toBe(false);
  });

  it("otomatik atışlar Defter'de de korunur, kamera gerektirmez", () => {
    const atilan = [6, 8, 9, 7, 8, 7] as const;
    okumaBaslat(turBul("iching"), { niyet: "Atış", atilan: [...atilan] });
    okuma.etkin!["b"].bitti({ ...sonuc, kartlar: [], cizgiler: [...atilan] });
    git("oku");
    const k = defter()[0];
    expect(k.atilan).toEqual(atilan);
    defterdenDevam(k.id);
    hazirliktanDevam();
    expect(okuma.etkin?.cizgiler).toEqual(atilan);
    expect(okuma.etkin?.sesli).toBe(true);
  });

  it("14 saniye kota, 15 saniye kullanılabilir. El onayı ve bölge hazırlıkta da zorunlu", () => {
    kayit.devam = structuredClone(yarim);
    durum.kalan_sn = 14;
    oneriyiAc(devamKaydi()!);
    hazirliktanDevam();
    expect(okuma.sonuc?.kod).toBe("kota");
    expect(okuma.kimlik).toBe(yarim.kimlik);
    git("oku");
    durum.kalan_sn = 15;
    kayit.devam = { ...yarim, tur: "el", kartlar: [], cekilen: undefined };
    oneriyiAc(devamKaydi()!);
    hazirliktanDevam();
    expect(okuma.etkin).toBeNull();
    kayit.elOnay = simdi;
    durum.bolge = { el_kapali: true };
    hazirliktanDevam();
    expect(okuma.etkin).toBeNull();
    durum.bolge = {};
    hazirliktanDevam();
    expect(okuma.etkin?.kalan).toBe(15);
  });
});
