import { describe, expect, it } from "vitest";
import { tarifFoto } from "../src/icerik/gorseller";
import { bosSecim, rafOzetleri, sadelestir, secimVar, sefTarifiOner, tarifAra } from "../src/icerik/kesfet";
import { eslestir, GRUPLAR, malzemeAdi, malzemeOner, tarifEslestir } from "../src/icerik/malzemeler";
import { raftaMi, SERBEST, type Katalog, type Tarif } from "../src/icerik/tipler";

import veri from "../../web/tarifler.json";

const katalog = veri as unknown as Katalog;
const { tarifler, raflar } = katalog;
const bul = (id: string) => tarifler.find((p) => p.id === id) as Tarif;
const idler = (l: { id: string }[]) => l.map((p) => p.id);

describe("keşfet araması", () => {
  it("Türkçe harfler sade de yazılabilir", () => {
    expect(sadelestir("Mercimek Çorbası")).toBe("mercimek corbasi");
    expect(idler(tarifAra(tarifler, raflar, { ...bosSecim(), sorgu: "corba" }))).toContain("mercimek-corbasi");
  });

  it("malzemeden ve kategori adından bulur, ada uyan önde", () => {
    const yumurta = idler(tarifAra(tarifler, raflar, { ...bosSecim(), sorgu: "yumurta" }));
    expect(yumurta).toEqual(expect.arrayContaining(["menemen", "carbonara", "iki-kisilik-pankek"]));
    expect(idler(tarifAra(tarifler, raflar, { ...bosSecim(), sorgu: "tatlı" }))).toEqual(expect.arrayContaining(["sutlac", "tiramisu-bardak"]));
    expect(idler(tarifAra(tarifler, raflar, { ...bosSecim(), sorgu: "menemen" }))[0]).toBe("menemen");
  });

  it("telefondaki tariflerin adı, açıklaması ve malzemesi yalnız raf seçilmemiş aramada yer alır", () => {
    const desen = { ...bul("menemen"), id: "desen-1", desen: true, raf: "ev", baslik: "İçli köfte", alt: "Fırında", malzemeler: [{ ad: "soğan" }] };
    const sef = { ...desen, id: "desen-2", dolap: true, baslik: "Soğan çorbası" };
    const ara = (sorgu: string, raf: string | null = null) =>
      tarifAra([], raflar, { ...bosSecim(), sorgu, raf }, [], [desen, sef]);
    expect(ara("icli kofte firinda sogan")).toEqual([desen]);
    expect(ara("sogan")).toEqual([sef, desen]);
    expect(ara("sogan", "ev")).toEqual([]);
    expect(ara("  ")).toEqual([]);
  });

  it("şefe yazdırmak için en az üç karakter gerekir ve aynı başlıkta öneri çıkmaz", () => {
    const sonuc = [bul("mercimek-corbasi")];
    expect(sefTarifiOner("  me ", [])).toBe(false);
    expect(sefTarifiOner("  mer ", sonuc)).toBe(true);
    expect(sefTarifiOner("  MERCİMEK CORBASI  ", sonuc)).toBe(false);
    expect(sefTarifiOner("falafel", [])).toBe(true);
  });

  it("Çince, Japonca ve Korecede iki harfli yemek adı da yazdırılır; yalnız işaret ya da rakam yazdırılmaz", () => {
    for (const ad of ["寿司", "炒饭", "김밥"]) expect(sefTarifiOner(ad, [])).toBe(true);
    for (const ad of ["寿", "???", "12345", "🍕🍕🍕"]) expect(sefTarifiOner(ad, [])).toBe(false);
  });

  it("Çince ve Japoncada malzemenin ortasındaki sözcük de bulunur, Taycada ve Türkçede kelime başı aranır", () => {
    const p = { ...bul("mercimek-corbasi"), baslik: "x", alt: "", malzemeler: [{ ad: "溶かしバター" }, { ad: "无盐黄油" }, { ad: "ขนมปัง" }, { ad: "pastırma" }] } as Tarif;
    for (const sorgu of ["バター", "黄油", "油"]) expect(tarifAra([p], raflar, { ...bosSecim(), sorgu })).toHaveLength(1);
    for (const sorgu of ["นม", "tırma", "タ"]) expect(tarifAra([p], raflar, { ...bosSecim(), sorgu })).toHaveLength(0);
  });

  it("her kelime bir yerde geçmeli; uymayan sorgu boş döner", () => {
    expect(tarifAra(tarifler, raflar, { ...bosSecim(), sorgu: "yumurta palamut" })).toEqual([]);
    expect(tarifAra(tarifler, raflar, { ...bosSecim(), sorgu: "zzz" })).toEqual([]);
  });

  it("süzgeçler: raf, süre, seviye, diyet (vegan vejetaryene de uyar); serbest tarif hiç çıkmaz", () => {
    const hepsi = tarifAra(tarifler, raflar, bosSecim());
    expect(idler(hepsi)).not.toContain(SERBEST);
    expect(hepsi.length).toBe(tarifler.length - 1);
    for (const p of tarifAra(tarifler, raflar, { ...bosSecim(), sure: 20 })) expect(p.sure_dk).toBeLessThanOrEqual(20);
    for (const p of tarifAra(tarifler, raflar, { ...bosSecim(), seviye: "Usta" })) expect(p.seviye).toBe("Usta");
    const vej = idler(tarifAra(tarifler, raflar, { ...bosSecim(), diyet: "vejetaryen" }));
    expect(vej).toContain("karnabahar-yemegi"); // vegan
    expect(vej).not.toContain("carbonara");
    const tatlilar = idler(tarifAra(tarifler, raflar, { ...bosSecim(), raf: "tatli" }));
    expect(tatlilar).toContain("sutlac");
    expect(tatlilar.sort()).toEqual(idler(tarifler.filter((p) => raftaMi(p, "tatli"))).sort());
    expect(secimVar(bosSecim())).toBe(false);
    expect(secimVar({ ...bosSecim(), sorgu: "  " })).toBe(false);
  });

  it("favoriler süzgeci: yalnız favoriler, en son eklenen önde; sorgu ve süzgeçle birlikte çalışır", () => {
    const fav = ["sutlac", "menemen", "carbonara"];
    expect(idler(tarifAra(tarifler, raflar, { ...bosSecim(), favori: true }, fav))).toEqual(fav);
    expect(tarifAra(tarifler, raflar, { ...bosSecim(), favori: true }, [])).toEqual([]);
    expect(idler(tarifAra(tarifler, raflar, { ...bosSecim(), favori: true, sorgu: "yumurta" }, fav))).toEqual(["menemen", "carbonara"]);
    expect(idler(tarifAra(tarifler, raflar, { ...bosSecim(), favori: true, diyet: "vejetaryen" }, fav))).not.toContain("carbonara");
    expect(secimVar({ ...bosSecim(), favori: true })).toBe(true);
    // Süzgeç kapalıyken favori listesi sırayı değiştirmez.
    expect(idler(tarifAra(tarifler, raflar, bosSecim(), fav))).toEqual(idler(tarifAra(tarifler, raflar, bosSecim())));
  });

  it("raf özetleri: sayı ve kapak, boş raflar sonda", () => {
    const o = rafOzetleri(tarifler, raflar, (p) => !!tarifFoto(p));
    expect(o.length).toBe(raflar.length);
    const tatli = o.find((x) => x.raf.id === "tatli")!;
    expect(tatli.sayi).toBe(tarifler.filter((p) => raftaMi(p, "tatli")).length);
    expect(tatli.kapak && tarifFoto(tatli.kapak)).toBeTruthy();
    const ilkBos = o.findIndex((x) => x.sayi === 0);
    if (ilkBos >= 0) expect(o.slice(ilkBos).every((x) => x.sayi === 0)).toBe(true);
  });
});

describe("dolap eşleştirmesi", () => {
  it("yazılan malzeme sözlükteki yazılışa çevrilir, sözlükte yoksa olduğu gibi kalır", () => {
    expect(malzemeAdi("Domatesler")).toBe("domates");
    expect(malzemeAdi("SİVRİ BİBER")).toBe("sivri biber");
    expect(malzemeAdi("somon")).toBe("somon");
    expect(malzemeAdi("  ejder meyvesi ")).toBe("ejder meyvesi");
    expect(malzemeAdi("   ")).toBe("");
  });

  it("öneriler sorguyla başlar ve eklenmiş olanı göstermez", () => {
    expect(malzemeOner("dom", [])).toContain("domates");
    expect(malzemeOner("dom", ["domates"])).not.toContain("domates");
    expect(malzemeOner("som", [])).toContain("somon");
    expect(malzemeOner("", [])).toEqual([]);
  });

  it("menemen: yumurta, domates, biber yeter (yağ, tuz, pul biber temel)", () => {
    const e = tarifEslestir(bul("menemen"), ["yumurta", "domates", "sivri biber"], true);
    expect(e.eksik).toEqual([]);
    expect(e.yanEksik).toEqual([]);
    expect(e.kullanilan.sort()).toEqual(["biber", "domates", "yumurta"]);
    expect(e.oran).toBe(1);
    // Temel malzemeler kapalıysa yağ eksik; pul biber ve tuz süs sayılır
    const t = tarifEslestir(bul("menemen"), ["yumurta", "domates", "biber"], false);
    expect(t.eksik).toEqual(["tereyağı ya da zeytinyağı"]);
    expect(t.yanEksik).toEqual(["tuz", "pul biber"]);
  });

  it("'domates ya da biber salçası' salça ister, taze domates yetmez", () => {
    const e = tarifEslestir(bul("mercimek-corbasi"), ["mercimek", "soğan", "havuç", "patates", "domates"], false);
    expect(e.eksik).toContain("domates ya da biber salçası");
    const t = tarifEslestir(bul("mercimek-corbasi"), ["mercimek", "soğan", "havuç", "patates"], true);
    expect(t.eksik).toEqual([]);
    expect(t.yanEksik).toEqual(["limon"]);
  });

  it("eşanlamlılar: spagetti makarnadır, pecorino yerine parmesan, füme yerine pastırma", () => {
    const e = tarifEslestir(bul("carbonara"), ["makarna", "pastırma", "yumurta", "parmesan"], true);
    expect(e.eksik).toEqual([]);
    const s = tarifEslestir(bul("firinda-palamut"), ["balık", "soğan", "domates", "biber", "limon"], true);
    expect(s.eksik).toEqual([]);
    expect(s.yanEksik).toEqual(["roka ve kırmızı soğan"]); // roka yok
    const p = tarifEslestir(bul("firinda-palamut"), ["palamut"], true);
    expect(p.kullanilan).toEqual(["balık"]);
  });

  it("pudra şekeri toz şekerle karşılanmaz, pirinç unu nişastadır", () => {
    const e = tarifEslestir(bul("tiramisu-bardak"), ["mascarpone", "krema", "kahve", "bisküvi"], true);
    expect(e.eksik).toEqual(["pudra şekeri"]);
    const s = tarifEslestir(bul("sutlac"), ["pirinç", "süt", "nişasta", "vanilin"], true);
    expect(s.eksik).toEqual([]);
    expect(s.yanEksik).toEqual(["tarçın"]);
  });

  it("liste: en az bir malzemen kullanılmalı, az eksik önde; boş dolap boş liste", () => {
    expect(eslestir(tarifler, [], true)).toEqual([]);
    const l = eslestir(tarifler, ["yumurta", "domates", "biber"], true);
    expect(l[0].tarif.id).toBe("menemen");
    for (const e of l) {
      expect(e.kullanilan.length).toBeGreaterThan(0);
      expect(e.eksik.length).toBeLessThanOrEqual(3);
    }
    for (let i = 1; i < l.length; i++) expect(l[i].eksik.length).toBeGreaterThanOrEqual(l[i - 1].eksik.length);
  });

  it("yalnız teknik öğreten dersler yemek diye önerilmez, omlet ve pilav kalır", () => {
    const l = eslestir(tarifler, ["soğan", "havuç", "yumurta", "tereyağı", "pirinç", "tavuk"], true).map((e) => e.tarif.id);
    for (const id of ["sogan-dograma", "julyen-dograma", "bicak-tutusu", "besamel-sos", "hamur-yogurma", "tabaga-sunum"]) expect(l).not.toContain(id);
    for (const id of ["yumurta-haslama", "fransiz-omleti", "pirinc-pilavi"]) expect(l).toContain(id);
  });

  it("adı benzeyen başka ürün yetmez: pirinç erişte, balık balık sosu değildir", () => {
    const eksik = (id: string, elde: string[]) => tarifEslestir(bul(id), elde, true).eksik;
    const padThai = ["pirinç", "balık", "tavuk", "yumurta", "demirhindi", "fasulye filizi", "yer fıstığı", "soğan", "limon"];
    expect(eksik("tavuklu-pad-thai", padThai)).toEqual(expect.arrayContaining(["yassı pirinç eriştesi", "balık sosu ya da soya sosu", "esmer şeker"]));
    const tamam = eksik("tavuklu-pad-thai", [...padThai, "pirinç eriştesi", "soya sosu", "esmer şeker"]);
    for (const ad of ["yassı pirinç eriştesi", "balık sosu ya da soya sosu", "esmer şeker"]) expect(tamam).not.toContain(ad);
  });

  it("katalogdaki her malzeme okunabiliyor: tam dolapla her tarif tamamlanır", () => {
    // Hızlı düğmelerde olmayanlar yazılarak ya da alışveriş listesinden girer.
    const hepsi = [...GRUPLAR.flatMap((g) => g.kalemler), "meyve", "biber salçası", "esmer şeker", "susam yağı", "beyaz şarap sirkesi", "pirinç eriştesi"];
    for (const p of tarifler.filter((x) => x.id !== SERBEST)) {
      const e = tarifEslestir(p, hepsi, true);
      expect(e.eksik, p.id).toEqual([]);
      expect(e.yanEksik, p.id).toEqual([]);
    }
  });
});
