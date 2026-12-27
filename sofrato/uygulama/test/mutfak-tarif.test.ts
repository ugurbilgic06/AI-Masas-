import { afterAll, afterEach, beforeEach, expect, it, vi } from "vitest";
import { render } from "svelte/server";
import veri from "../../web/tarifler.json";
import { dilKur, DILLER, t } from "../src/dil/dil";
import type { Katalog, Tarif } from "../src/icerik/tipler";
import { ders, durum, geri, git, icerik, kaydirmaYeri, kayit, sureSonucu, ui } from "../src/cekirdek/uygulama.svelte";
import { bugun, liste, planaGit, planUi } from "../src/cekirdek/plan.svelte";
import { Ders } from "../src/ders/motor.svelte";
import Hesap from "../src/ekranlar/Hesap.svelte";
import Canli from "../src/ekranlar/Canli.svelte";
import Dolap from "../src/ekranlar/Dolap.svelte";
import DersSonu from "../src/ekranlar/DersSonu.svelte";
import Plan from "../src/ekranlar/Plan.svelte";
import { sefSuresi } from "../src/tasarim/sefSuresi";
import Mutfak from "../src/ekranlar/Mutfak.svelte";
import Onay from "../src/ekranlar/Onay.svelte";
import Hazirlik from "../src/ekranlar/Hazirlik.svelte";
import AltMenu from "../src/tasarim/bilesenler/AltMenu.svelte";
import TarifEkrani from "../src/ekranlar/Tarif.svelte";

vi.hoisted(() => vi.stubGlobal("window", globalThis));
// Ekranları sunucuda oluştururken kameranın tarayıcı tuvaline ihtiyacımız yok.
vi.mock("../src/ders/kamera", () => ({ Kamera: class {} }));
afterAll(() => vi.unstubAllGlobals());
afterEach(() => {
  dilKur("tr", {});
  vi.unstubAllGlobals();
});

const tarifler = veri.tarifler as unknown as Tarif[];
const menemen = tarifler.find((p) => p.id === "menemen")!;
const corba = tarifler.find((p) => p.id === "mercimek-corbasi")!;

beforeEach(() => {
  vi.stubGlobal("window", globalThis);
  icerik.tarifler = tarifler;
  icerik.raflar = veri.raflar;
  ui.tarif = menemen;
  ui.yuklendi = false;
  durum.servis = true;
  delete durum.servis_neden;
  delete kayit.profil;
  kayit.ilerleme = {};
  delete kayit.defter;
  delete kayit.son_tarif;
  durum.kalan_sn = null;
  durum.hak_sn = 600;
  delete durum.taban_kalan_sn;
  delete durum.plan;
  delete durum.paket_sn;
  delete durum.dolap;
  delete kayit.plan;
  delete kayit.alisveris;
  delete kayit.rozet_gorulen;
  Object.assign(ders, { tarif: null, defter: null, sonuc: null });
  Object.assign(planUi, { hafta: 0, bolum: "menu" });
  ui.ekran = ui.sekme = "mutfak";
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

it("diğer yarım tarifler son tarifi, bitenleri ve süresi geçenleri tekrarlamaz", () => {
  const son = Date.now();
  kayit.son_tarif = corba.id;
  kayit.ilerleme[corba.id] = { son, adim: 2, tamam: [0, 1] };
  kayit.ilerleme[menemen.id] = { son: son - 60000, adim: 1, tamam: [0] };
  const ana = render(Mutfak).body;
  const diger = ana.split("<details")[1].split("</details>")[0];
  expect(diger).toContain("Diğer yarım tarifler");
  expect(diger).toContain(menemen.adimlar[1].baslik);
  expect(diger).not.toContain(corba.baslik);
  expect(ana).toContain('aria-describedby="devam-bilgisi"');
  kayit.ilerleme[menemen.id].son = son - 86400000;
  expect(render(Mutfak).body).not.toContain("Diğer yarım tarifler");
  kayit.ilerleme[menemen.id].son = son;
  kayit.ilerleme[menemen.id].tamam = menemen.adimlar.map((_, i) => i);
  expect(render(Mutfak).body).not.toContain("Diğer yarım tarifler");
});

it("son tarif bitmiş, serbest veya silinmişse en yeni uygun yarım yemek ana karta çıkar", () => {
  const son = Date.now();
  const sutlac = tarifler.find((p) => p.id === "sutlac")!;
  kayit.ilerleme[menemen.id] = { son, adim: 4, tamam: menemen.adimlar.map((_, i) => i) };
  kayit.ilerleme[sutlac.id] = { son: son - 2000, adim: 1, tamam: [0] };
  kayit.ilerleme[corba.id] = { son: son - 1000, adim: 2, tamam: [0, 1] };
  for (const id of [menemen.id, "serbest", "silinmis"]) {
    kayit.son_tarif = id;
    const [ana, diger] = render(Mutfak).body.split("<details");
    expect(ana).toContain("Tarife bak, " + corba.baslik);
    expect(ana).toContain("Pişirmeye devam et");
    expect(diger.split("</details>")[0]).toContain(sutlac.baslik);
    expect(diger.split("</details>")[0]).not.toContain(corba.baslik);
  }
  kayit.son_tarif = sutlac.id;
  expect(render(Mutfak).body.split("<details")[0]).toContain("Tarife bak, " + sutlac.baslik);
});

it("Mutfak son yemekleri notsuz gösterir, tarifte yalnız kendi notları açılır", () => {
  kayit.defter = [menemen, corba].map((p, i) => ({
    id: String(i), tarif: p.id, baslik: p.baslik, zaman: Date.now() - i * 60000,
    dk: 0, not: "Kişisel not " + p.id,
  }));
  const ana = render(Mutfak).body;
  expect(ana).toContain("Pişirdiklerin");
  expect(ana).not.toContain("Kişisel not");
  const tarif = render(TarifEkrani).body;
  expect(tarif).toContain("Kişisel not " + menemen.id);
  expect(tarif).not.toContain("Kişisel not " + corba.id);
});

it("karşılamada tam deneme hakkı yalnız ücretsiz bakiyeden doğrulanır", () => {
  durum.hak_sn = 420;
  const ileti = "İlk 7 dakika canlı şef ücretsiz.";
  expect(render(Onay).body).not.toContain(ileti);
  durum.kalan_sn = 420;
  expect(render(Onay).body).toContain(ileti);
  durum.paket_sn = 120;
  expect(render(Onay).body).not.toContain(ileti);
  durum.taban_kalan_sn = 420;
  durum.kalan_sn = 540;
  expect(render(Onay).body).toContain(ileti);
  durum.plan = "sef";
  expect(render(Onay).body).not.toContain(ileti);
});

it("tarif ve hazırlıkta ayrı süreler ancak güncel toplamla uyuşursa gösterilir", () => {
  durum.kalan_sn = 125;
  durum.taban_kalan_sn = 25;
  durum.paket_sn = 100;
  for (const ekran of [TarifEkrani, Hazirlik]) {
    const sayfa = render(ekran).body;
    expect(sayfa).toContain("Ek dakika");
    expect(sayfa).toContain("2:05");
    expect(sayfa).toContain("1:40");
    expect(sayfa).toContain("0:25");
  }
  durum.kalan_sn = 80;
  for (const ekran of [TarifEkrani, Hazirlik]) {
    const sayfa = render(ekran).body;
    expect(sayfa).toContain("1:20");
    expect(sayfa).not.toContain("1:40");
    expect(sayfa).not.toContain("0:25");
  }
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

const yazi = (html: string) => html.replace(/<[^>]*>/g, "").replace(/\s+/g, " ");

it("Tarif ve Hazırlık'ta kısa bakiye yalnız bir kez yazılır ve giriş eşiğiyle uyumludur", () => {
  for (const sn of [0, 14, 15, 59, 61]) {
    durum.kalan_sn = sn;
    expect(sureSonucu({ kod: "kota" }).sureGeldi).toBe(sn >= 15);
    for (const ekran of [TarifEkrani, Hazirlik]) {
      const sayfa = yazi(render(ekran).body);
      const saat = sn === 61 ? "1:01" : "0:" + String(sn).padStart(2, "0");
      expect(sayfa.split(saat)).toHaveLength(2);
      expect(sayfa).not.toMatch(/Deneme bitti|\d+ dk deneme/);
      expect(sayfa.includes("Canlı şef süren bitti")).toBe(sn === 0);
      expect(sayfa.includes("Başlamak için en az 15 saniye gerekir.")).toBe(sn < 60);
    }
  }
});

it("abonenin yönetme ve iptal eylemi ek paketten ve yeni satıştan bağımsızdır", () => {
  const yonet = "Aboneliği yönet ya da iptal et";
  expect(render(Hesap).body).not.toContain(yonet);
  durum.plan = "bassef";
  for (const ek of [0, 1800]) {
    durum.paket_sn = ek;
    expect(render(Hesap).body).toMatch(/<button class="dugme ince yonet[^"]*"[^>]*>[^]*?<svg[^]*?Aboneliği yönet ya da iptal et/);
  }
});

it("tariften dönüş Plan konumunu korur, Mutfak'tan menüye giriş sıfırlar", () => {
  vi.stubGlobal("scrollTo", vi.fn());
  vi.stubGlobal("requestAnimationFrame", (f: FrameRequestCallback) => f(0));
  const kap = () => Object.assign(new EventTarget(), { scrollTop: 0 }) as HTMLElement;
  const plan = kap();
  planUi.hafta = 1;
  planUi.bolum = "liste";
  git("plan", null);
  const ayir = kaydirmaYeri("plan")(plan);
  plan.scrollTop = 320;
  plan.dispatchEvent(new Event("scroll"));
  ayir();
  git("tarif", menemen);
  geri();
  const donus = kap();
  kaydirmaYeri("plan")(donus)();
  expect([ui.ekran, planUi.hafta, planUi.bolum, donus.scrollTop]).toEqual(["plan", 1, "liste", 320]);
  git("mutfak", null);
  planaGit("menu");
  const yeni = kap();
  kaydirmaYeri("plan")(yeni)();
  expect([ui.ekran, planUi.hafta, planUi.bolum, yeni.scrollTop]).toEqual(["plan", 0, "menu", 0]);
});

function denemeDersi(p: Tarif) {
  return new Ders(p, {
    cihaz: "deneme", ayar: kayit.ayar, ilerleme: { adim: 0, tamam: [] }, kalanSn: 600, kisi: p.kisi ?? 0,
    kaydet: vi.fn(), bitti: vi.fn(), notEkle: vi.fn(), hafizaAcik: () => false, hafiza: () => "", hatirla: () => false,
  });
}

it("porsiyonsuz üç katalog tarifinde hazırlık ve canlı özet sıfır kişilik yazmaz", () => {
  for (const id of ["ayva-receli", "portakal-receli", "lahana-tursusu"]) {
    const d = denemeDersi(tarifler.find((p) => p.id === id)!);
    expect(d.kisi).toBe(0);
    expect(render(Canli, { props: { d } }).body).not.toContain("0 kişilik");
    d.basladi = true;
    d.hal = "canli";
    const sayfa = render(Canli, { props: { d } }).body;
    expect(sayfa).toContain("Malzemeler");
    expect(sayfa).not.toContain("0 kişilik");
  }
});

it("canlı özet üç tam malzemeyi ve kalan adedi, elle mola süre sonunu gösterir", () => {
  const d = denemeDersi(menemen);
  d.basladi = true;
  d.hal = "canli";
  const ekran = () => render(Canli, { props: { d } }).body;
  expect(yazi(ekran())).toContain("Malzemeler, 2 kişilik");
  expect(yazi(ekran())).toContain("4 adet yumurta, 3 adet olgun domates, 2 adet sivri biber +3");
  for (const [mikrofonAcik, alt, ad, etiket] of [
    [true, "dinliyor", "Mikrofonu kapat", "Sessize al"],
    [false, "dinliyor", "Mikrofonu aç", "Mikrofonu aç"],
    [true, "konusuyor", "Şefin sözünü kes", "Sözünü kes"],
  ] as const) {
    d.mikrofonAcik = mikrofonAcik;
    d.alt = alt;
    const dugme = ekran().split('class="kumanda-dugme')[1].split("</button>")[0];
    expect(dugme).toContain(`aria-label="${ad}"`);
    const gorunen = [...dugme.matchAll(/<span([^>]*)>([^<]+)<\/span>/g)].filter((m) => !m[1].includes("gizli"));
    expect(gorunen.map((m) => m[2])).toEqual([etiket]);
  }
  d.hal = "bekliyor";
  d.mola = "elle";
  d.dolanlar = ["Yumurtalar"];
  expect(ekran()).toMatch(/role="alert"[^]*?Süre doldu: Yumurtalar/);
});

it("Dolap uyarısı öneri düğmesini açıklar, öneriler kapalıyken de korunur", () => {
  const metin = "Öneriler yapay zekâ ile hazırlanır. Alerjenleri ve pişmeyi sen de kontrol et.";
  for (const acik of [true, false]) {
    durum.dolap = { acik };
    const sayfa = render(Dolap).body;
    expect(sayfa.split(metin)).toHaveLength(2);
    if (acik) {
      expect(sayfa).toMatch(/oneri-dugme[^>]*aria-describedby="oneri-uyarisi"/);
      expect(sayfa.indexOf(metin)).toBeGreaterThan(sayfa.indexOf("Şef önersin"));
      expect(sayfa.indexOf(metin)).toBeLessThan(sayfa.indexOf("Hızlı ekle"));
    }
  }
});

it("Plan'da sayaç ve tarih, Defter'de rozet açıklaması boşlukla ayrılır", () => {
  kayit.plan = { [bugun()]: [menemen.id] };
  const plan = yazi(render(Plan).body);
  expect(plan).toContain(`Alışveriş (${liste().length})`);
  expect(plan).toMatch(/Bugün, \d/);
  ders.tarif = menemen;
  ders.defter = { id: "deneme", yeni: ["ilk"] };
  ders.sonuc = { kod: "kullanici", neden: null, sureDk: 20, ilerlenen: 5, tarifBitti: true, kare: null, sonNot: null };
  expect(yazi(render(DersSonu).body)).toContain("İlk tabak. İlk yemeğini bitir.");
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
    expect(ust, kod).toMatch(/marka[\s\S]*dakika[\s\S]*dil-secici/);
    expect(ust, kod).not.toContain("yemek-ara");
    expect(icerikAlani, kod).toMatch(/sef-sahnesi[\s\S]*sef-secici[\s\S]*alt-menu[\s\S]*yemek-ara/);
    expect(ana.match(/class="yemek-ara/g), kod).toHaveLength(1);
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
    expect(menu.split("<button")[3], kod).toContain('aria-current="page"');
    const diger = render(AltMenu, { props: { aktif: "kesfet" } }).body;
    expect(diger.split("<button")[3], kod).toMatch(/<img[\s\S]*sekme-adi/);
    for (const k of ["Süresi dolmaz.", "{0} kalem kaldı", "{0} ne önerir?", "Tarif bağlantısı", "Diğer yarım tarifler", "{0} yemek", "Sessize al", "Başlamak için en az {0} saniye gerekir."]) {
      if (kod !== "tr") expect(sozlukler[`../src/diller/${kod}.json`][k], kod).toBeTruthy();
    }
  }
});
