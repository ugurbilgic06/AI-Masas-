import { afterAll, afterEach, beforeEach, expect, it, vi } from "vitest";
import { render } from "svelte/server";
import veri from "../../web/tarifler.json";
import { dilKur, DILLER, t } from "../src/dil/dil";
import type { Katalog, Tarif } from "../src/icerik/tipler";
import { durum, icerik, kayit, ui } from "../src/cekirdek/uygulama.svelte";
import { sefSuresi } from "../src/tasarim/sefSuresi";
import Mutfak from "../src/ekranlar/Mutfak.svelte";
import AltMenu from "../src/tasarim/bilesenler/AltMenu.svelte";
import TarifEkrani from "../src/ekranlar/Tarif.svelte";

vi.hoisted(() => vi.stubGlobal("window", globalThis));
afterAll(() => vi.unstubAllGlobals());
afterEach(() => dilKur("tr", {}));

const tarifler = veri.tarifler as unknown as Tarif[];
const menemen = tarifler.find((p) => p.id === "menemen")!;
const corba = tarifler.find((p) => p.id === "mercimek-corbasi")!;

beforeEach(() => {
  icerik.tarifler = tarifler;
  icerik.raflar = veri.raflar;
  ui.tarif = menemen;
  ui.yuklendi = false;
  durum.servis = true;
  delete durum.servis_neden;
  delete kayit.profil;
  kayit.ilerleme = {};
  delete kayit.son_tarif;
  durum.kalan_sn = null;
  delete durum.plan;
  delete durum.paket_sn;
});

it("katalog beklenirken arama görünür, süre uydurulmaz, ilk uygun tarif öne çıkar", () => {
  icerik.tarifler = [];
  const bos = render(Mutfak).body;
  expect(bos).toContain("Yemek ara");
  expect(bos).not.toContain("dk deneme");
  expect(bos).not.toContain("Tarife bak");
  kayit.profil = { kacin: ["yumurta"] };
  icerik.tarifler = [menemen, corba];
  expect(render(Mutfak).body).toContain("Tarife bak, " + corba.baslik);
});

it("yarım yemeğin adımı, kapak fotoğrafından bağımsızdır ve 24 saat sonra kaldırılır", () => {
  kayit.son_tarif = corba.id;
  const ilerleme = { son: Date.now(), adim: 4, tamam: [0, 1, 2, 3] };
  kayit.ilerleme[corba.id] = ilerleme;
  const ana = render(Mutfak).body;
  expect(ana).toContain("mercimek-corbasi-7.jpg");
  expect(ana).toContain(corba.adimlar[4].baslik);
  expect(ana).toContain("Pişirmeye devam et");
  expect(ana).toContain("5/7");
  kayit.ilerleme[corba.id].son = ilerleme.son - 86400000;
  const sonraki = render(Mutfak).body;
  expect(sonraki).not.toContain("Pişirmeye devam et");
  expect(sonraki).toContain("Tarife bak, " + menemen.baslik);
});

it("süre eşiği, deneme, bu ay ve ek dakika ayrı gösterilir", () => {
  expect(sefSuresi()).toBeNull();
  durum.kalan_sn = 14;
  expect(sefSuresi()).toBe("Deneme bitti");
  durum.kalan_sn = 15;
  expect(sefSuresi()).toBe("1 dk deneme");
  durum.kalan_sn = 61;
  durum.plan = "sef";
  expect(sefSuresi()).toBe("2 dk bu ay");
  durum.paket_sn = 60;
  expect(sefSuresi()).toBe("2 dk");
});

it("tarifte porsiyon, aktif süre ve şef süresi görünür, yarım ve bitmiş tarifin eylemleri ayrılır", () => {
  durum.kalan_sn = 600;
  const ilk = render(TarifEkrani).body;
  for (const metin of ["2 kişilik", "12 dk aktif", "10 dk deneme", "Şefle pişir", "orta boy", "Buhardan ve sıçramadan uzak tut."]) {
    expect(ilk).toContain(metin);
  }
  kayit.ilerleme[menemen.id] = { adim: 1, tamam: [0] };
  const yarim = render(TarifEkrani).body;
  expect(yarim).toContain("Baştan başla");
  expect(yarim).toContain("2. adımdan devam et");
  kayit.ilerleme[menemen.id].tamam = menemen.adimlar.map((_, i) => i);
  const bitti = render(TarifEkrani).body;
  expect(bitti).toContain("Tabağını paylaş");
  expect(bitti).toContain("Yeniden pişir");
  expect(bitti).not.toContain("Baştan başla");
});

it("ilk adım için geçerli konuşma izi yeterli, tamamlanan tarif için devam gösterilmez", () => {
  kayit.son_tarif = menemen.id;
  const son = Date.now();
  kayit.ilerleme[menemen.id] = { son, adim: 0, tamam: [] };
  expect(render(Mutfak).body).not.toContain("Pişirmeye devam et");
  Object.assign(kayit.ilerleme[menemen.id], { izT: son, iz: ["Merhaba"] });
  expect(render(Mutfak).body).toContain("Pişirmeye devam et");
  kayit.ilerleme[menemen.id].tamam = menemen.adimlar.map((_, i) => i);
  expect(render(Mutfak).body).not.toContain("Pişirmeye devam et");
});

it("servis yüklenene kadar uyarı yok, sonrasında iki ekranda da görünür", () => {
  durum.servis = false;
  durum.servis_neden = "kurulum";
  const uyari = "Canlı şef henüz açılmadı";
  expect(render(Mutfak).body).not.toContain(uyari);
  ui.yuklendi = true;
  expect(render(Mutfak).body).toContain(uyari);
  expect(render(TarifEkrani).body).toContain(uyari);
});

it("her dilde yerel katalogla iki ekran ve beş menü hedefi oluşturulur", () => {
  durum.kalan_sn = 600;
  const sozlukler = import.meta.glob<Record<string, string | Record<string, string>>>(
    "../src/diller/*.json", { import: "default", eager: true }
  );
  const kataloglar = import.meta.glob<Katalog>("../../web/diller/*/tarifler.json", { import: "default", eager: true });
  for (const { kod } of DILLER) {
    if (kod !== "tr") {
      const sozluk = sozlukler[`../src/diller/${kod}.json`];
      expect(sozluk["{0} aktif"], kod).toBeTruthy();
      dilKur(kod, sozluk);
      const katalog = kataloglar[`../../web/diller/${kod}/tarifler.json`];
      icerik.tarifler = katalog.tarifler;
      icerik.raflar = katalog.raflar;
    }
    ui.tarif = icerik.tarifler.find((p) => p.id === menemen.id)!;
    const ana = render(Mutfak).body;
    const [ust, icerikAlani] = ana.split("</header>");
    expect(ust, kod).toMatch(/yemek-ara[\s\S]*dakika[\s\S]*dil-secici/);
    expect(ust, kod).toContain(`aria-label="${t("{0} dk deneme", 10)}"`);
    expect(icerikAlani, kod).not.toContain('class="dakika');
    const aktif = t("{0} aktif", t("{0} dk", ui.tarif.aktif_dk));
    expect(render(TarifEkrani).body, kod).toContain(aktif);
    const menu = render(AltMenu, { props: { aktif: "mutfak" } }).body;
    expect(menu.match(/<button/g), kod).toHaveLength(5);
    for (const sekme of menu.split("<button").slice(1)) {
      expect(sekme, kod).toMatch(/<svg[\s\S]*sekme-adi/);
    }
    expect(menu.match(/aria-current="page"/g), kod).toHaveLength(1);
  }
});
