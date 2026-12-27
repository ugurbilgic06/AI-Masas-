import { describe, expect, it } from "vitest";
import veri from "../../web/tarifler.json";
import { aylaraBol, defterOzeti, defterTemizle, gunAnahtari, rozetDurumlari, unvan, yeniRozetler, type DefterKaydi } from "../src/icerik/defter";
import { anaYemekMi, haftaGunleri, haftaninIlkGunu, haftayiDoldur, planTemizle, plandaMi } from "../src/icerik/plan";
import { alisverisListesi, dolabaGirecekler, listeMetni } from "../src/icerik/alisveris";
import { alisverisUrunleri, anahtarAdlari, malzemeAdi, malzemeSozluguKur, tarifEslestir, type DilSozlugu } from "../src/icerik/malzemeler";
import { sadelestir } from "../src/icerik/kesfet";
import { aramaAdi } from "../src/icerik/market";
import { olcuKur } from "../src/icerik/olcu";
import { malzemeOku, type Tarif } from "../src/icerik/tipler";

const tarifler = veri.tarifler as unknown as Tarif[];
const tarif = (id: string) => tarifler.find((p) => p.id === id)!;
const gun = (y: number, a: number, g: number, s = 19) => new Date(y, a - 1, g, s).getTime();

let no = 0;
const kayit = (tarifId: string, zaman: number, ek: Partial<DefterKaydi> = {}): DefterKaydi => {
  const p = tarif(tarifId);
  return { id: `k${no++}`, tarif: tarifId, baslik: p?.baslik ?? tarifId, raflar: p ? [p.raf!, ...(p.raflar ?? [])] : [], zaman, dk: 20, ...ek };
};

describe("defter", () => {
  it("seriyi, rafları ve süreyi sayar", () => {
    const k = [kayit("menemen", gun(2026, 12, 18)), kayit("sutlac", gun(2026, 12, 19)), kayit("carbonara", gun(2026, 12, 20)), kayit("menemen", gun(2026, 12, 20, 9))];
    const o = defterOzeti(k, gun(2026, 12, 21, 10));
    expect(o.tabak).toBe(4);
    expect(o.farkli).toBe(3);
    expect(o.dk).toBe(80);
    expect(o.seri).toBe(3); // bugün henüz pişirmedi: dünden geriye
    expect(o.enUzunSeri).toBe(3);
    expect(o.raf.kahvalti).toBe(2);
    expect(o.raf.tatli).toBe(1);
    expect(defterOzeti(k, gun(2026, 12, 23, 10)).seri).toBe(0);
  });

  it("ay sınırında seriyi kırmaz", () => {
    const k = [kayit("menemen", gun(2026, 11, 30)), kayit("menemen", gun(2026, 12, 1))];
    expect(defterOzeti(k, gun(2026, 12, 1, 21)).seri).toBe(2);
  });

  it("unvan ve ilerleme", () => {
    const bos = defterOzeti([]);
    expect(unvan(bos)).toMatchObject({ ad: "Çırak", sonraki: "Kalfa", oran: 0 });
    expect(unvan(bos).kalan).toBe("Kalfa olmana 5 tabak kaldı.");
    const bes = defterOzeti(Array.from({ length: 5 }, (_, i) => kayit("menemen", gun(2026, 12, 1 + i))));
    expect(unvan(bes).ad).toBe("Kalfa");
    const yirmi = defterOzeti(Array.from({ length: 20 }, (_, i) => kayit("menemen", gun(2026, 11, 1 + i))));
    expect(unvan(yirmi).ad).toBe("Kalfa"); // tek kategori: usta için çeşit gerekir
    expect(unvan(yirmi).kalan).toContain("kategori");
    const cesitli = defterOzeti(["menemen", "sutlac", "carbonara", "lahmacun", "kisir"].flatMap((id, j) => Array.from({ length: 4 }, (_, i) => kayit(id, gun(2026, 10, 1 + j * 4 + i)))));
    expect(unvan(cesitli).ad).toBe("Usta");
  });

  it("yeni rozetleri bulur", () => {
    const once = defterOzeti([]);
    const sonra = defterOzeti([kayit("tereyagli-antrikot", gun(2026, 12, 20), { kaynak: "dolap" })]);
    expect(yeniRozetler(once, sonra).map((r) => r.id).sort()).toEqual(["dolap", "fine", "ilk"]);
    expect(yeniRozetler(sonra, sonra)).toEqual([]);
    const d = rozetDurumlari(sonra).find((r) => r.rozet.id === "bes")!;
    expect(d.deger).toBe(1);
    expect(d.oran).toBeCloseTo(0.2);
  });

  it("aya göre gruplar ve bozuk kaydı atar", () => {
    const g = aylaraBol([kayit("menemen", gun(2026, 11, 3)), kayit("sutlac", gun(2026, 12, 3)), kayit("kisir", gun(2026, 12, 9))]);
    expect(g.map((x) => [x.ay, x.kayitlar.length])).toEqual([["2026-12", 2], ["2026-11", 1]]);
    expect(defterTemizle([{ id: "a", tarif: "menemen", zaman: 5, puan: 9, not: " " }, { id: 3 }, null])).toEqual([{ id: "a", tarif: "menemen", baslik: "", raflar: [], zaman: 5, dk: 0 }]);
  });
});

describe("haftalık menü", () => {
  it("haftanın ilk gününe göre günleri verir", () => {
    const pazartesi = haftaGunleri(new Date(2026, 11, 24, 15), 1); // 24 Aralık 2026 perşembe
    expect(gunAnahtari(pazartesi[0])).toBe("2026-12-21");
    expect(gunAnahtari(pazartesi[6])).toBe("2026-12-27");
    const pazar = haftaGunleri(new Date(2026, 11, 24, 15), 7);
    expect(gunAnahtari(pazar[0])).toBe("2026-12-20");
    expect(haftaninIlkGunu("en-US")).toBe(7);
    expect(haftaninIlkGunu("tr-TR")).toBe(1);
  });

  it("ana yemekleri seçer", () => {
    expect(anaYemekMi(tarif("karniyarik"))).toBe(true);
    expect(anaYemekMi(tarif("sutlac"))).toBe(false);
    expect(anaYemekMi(tarif("pirinc-pilavi"))).toBe(false);
    expect(anaYemekMi(tarif("tepsi-ekmegi"))).toBe(false);
    expect(anaYemekMi(tarif("lahmacun"))).toBe(true);
  });

  it("boş günleri tekrarsız doldurur, dolu güne dokunmaz, profili gözetir", () => {
    const gunler = haftaGunleri(new Date(2026, 11, 21, 12), 1);
    let i = 0;
    const rastgele = () => ((i = (i * 9301 + 49297) % 233280) / 233280);
    const plan = { [gunAnahtari(gunler[2])]: ["karniyarik"] };
    const yeni = haftayiDoldur(tarifler, gunler, plan, { elde: ["domates", "biber"], temel: true, son: new Set(["kisir"]), rastgele });
    expect(Object.keys(yeni)).toHaveLength(6);
    expect(yeni[gunAnahtari(gunler[2])]).toBeUndefined();
    const secilen = Object.values(yeni).flat();
    expect(new Set(secilen).size).toBe(6);
    expect(secilen).not.toContain("karniyarik");
    expect(secilen.every((id) => anaYemekMi(tarif(id)))).toBe(true);
    // Hafta içi (pazartesi-perşembe) kısa tarifler öne çıkar.
    const haftaIci = [0, 1, 3].map((g) => tarif(yeni[gunAnahtari(gunler[g])][0]).sure_dk ?? 0);
    expect(Math.max(...haftaIci)).toBeLessThanOrEqual(75);
    const vegan = haftayiDoldur(tarifler, gunler, {}, { profil: { diyet: "vegan" }, elde: [], temel: true, son: new Set(), rastgele });
    expect(Object.values(vegan).flat().every((id) => tarif(id).diyet?.includes("vegan"))).toBe(true);
  });

  it("eski günleri temizler ve plandaki tarifi tanır", () => {
    const simdi = new Date(2026, 11, 21, 18);
    const p = planTemizle({ "2026-12-21": ["menemen", "menemen", 4], "2026-10-01": ["sutlac"], kotu: ["x"] }, simdi);
    expect(p).toEqual({ "2026-12-21": ["menemen"] });
    expect(plandaMi(p, "menemen", simdi)).toBe(true);
    expect(plandaMi(p, "menemen", new Date(2026, 11, 22, 10))).toBe(true);
    expect(plandaMi(p, "menemen", new Date(2026, 11, 24, 10))).toBe(false);
  });
});

describe("alışveriş listesi", () => {
  it("dolapta olmayanları birleştirir, miktarları toplar, reyona göre dizer", () => {
    olcuKur("tr");
    const liste = alisverisListesi(
      [
        { tarif: tarif("menemen"), r: 1 },
        { tarif: tarif("karniyarik"), r: 1 },
      ],
      ["yumurta"],
      true,
    );
    const ad = liste.map((k) => k.ad);
    expect(ad.some((a) => a.includes("yumurta"))).toBe(false);
    const domates = liste.filter((k) => k.anahtar === "domates");
    expect(domates).toHaveLength(1);
    expect(domates[0].tarifler.length).toBe(2);
    expect(liste.findIndex((k) => k.reyon === "sebze")).toBeLessThan(liste.findIndex((k) => k.reyon === "et"));
    const metin = listeMetni(liste, "Alışveriş listesi");
    expect(metin.split("\n")[0]).toBe("Alışveriş listesi");
    expect(metin).toContain("• ");
  });

  const satirlar = (idler: string[], elde: string[] = [], temel = true, alinan: Record<string, string[]> = {}) =>
    alisverisListesi(idler.map((id) => ({ tarif: tarif(id), r: 1 })), elde, temel, alinan);
  const bul = (liste: ReturnType<typeof satirlar>, anahtar: string) => liste.find((k) => k.anahtar === anahtar);
  /** Alınan satırlardan sonraki dolap ("Alınanları dolaba koy"). */
  const dolabaKoy = (alinanlar: { ad: string; ara: string; anahtar: string }[]) => {
    const elde = new Set<string>();
    const alinan: Record<string, string[]> = {};
    for (const k of alinanlar)
      for (const x of dolabaGirecekler({ ...k, satir: k.anahtar })) {
        elde.add(malzemeAdi(x.ad));
        if (x.satir) (alinan[sadelestir(x.ad)] ??= []).push(x.satir);
      }
    return { elde: [...elde], alinan };
  };

  it("markette ayrı satılan ürünleri tek satırda toplamaz", () => {
    olcuKur("tr");
    const fasulye = satirlar(["kuru-fasulye"], [], false);
    expect(bul(fasulye, "salca")?.ad).toBe("domates salçası");
    expect(bul(fasulye, "salca:biber salcasi")?.ad).toBe("biber salçası");
    const sote = satirlar(["tavuk-sote"]);
    expect(bul(sote, "biber")?.ad).toBe("sivri biber");
    expect(bul(sote, "biber:kapya")?.ad).toBe("kapya biber");
    const tavuklar = satirlar(["tavuk-sote", "firinda-tavuk-patates", "firinda-butun-tavuk"]).filter((k) => k.anahtar.startsWith("tavuk"));
    expect(tavuklar.map((k) => k.ad).sort()).toEqual(["bütün piliç", "tavuk baget", "tavuk göğsü"]);
  });

  it("aynı ürünün farklı yazılışlarını sözlükteki adla birleştirir", () => {
    olcuKur("tr");
    const sut = satirlar(["irmik-helvasi", "besamel-sos", "magnolia"]).filter((k) => k.anahtar.startsWith("sut"));
    expect(sut.map((k) => k.ad)).toEqual(["süt"]);
  });

  it("birkaç ürünlü yazıda hiçbir ürünü kaybetmez, evde olanı yazmaz", () => {
    olcuKur("tr");
    const palamut = satirlar(["firinda-palamut", "kuru-fasulye"]);
    expect(bul(palamut, "roka")?.ad).toBe("roka");
    expect(bul(palamut, "sogan")?.tarifler).toHaveLength(2);
    const sarma = satirlar(["zeytinyagli-yaprak-sarma"], ["dereotu"]);
    expect(bul(sarma, "maydanoz")?.miktar).toBe("½ demet");
    expect(bul(sarma, "dereotu")).toBeUndefined();
    expect(sarma.some((k) => k.ad.includes("yenibahar"))).toBe(true);
    // Temel malzemeler yokken "tuz, karabiber, kimyon" üç satırdır; musluk suyu alınmaz.
    const corba = satirlar(["mercimek-corbasi"], [], false).map((k) => k.anahtar);
    expect(corba).toEqual(expect.arrayContaining(["tuz", "karabiber", "kimyon"]));
    expect(corba).not.toContain("su");
  });

  it("markette ilk seçeneğin tam adını arar", () => {
    olcuKur("tr");
    expect(bul(satirlar(["mercimek-corbasi"], [], false), "salca")?.ara_tr).toBe("domates salçası");
    expect(bul(satirlar(["ordek-gogsu"], [], false), "sirke:elma sirkesi")?.ara_tr).toBe("elma sirkesi");
    expect(satirlar(["menemen"]).find((k) => k.anahtar === "domates")?.ara_tr).toBe("domates");
  });

  it("alınan satır hangi dilde yazarsa yazsın dolaba sözlükteki adla girer", () => {
    expect(anahtarAdlari("sogan:taze sogan")).toEqual(["soğan"]);
    expect(anahtarAdlari("tarcin yenibahar karabiber")).toEqual(["tarçın", "karabiber"]);
    expect(anahtarAdlari("taze kisnis ya da maydanoz")).toEqual([]);
    const giren = (ad: string, satir?: string) => dolabaGirecekler({ ad, ara: aramaAdi(ad), satir });
    expect(giren("chicken breast", "tavuk:gogus")).toEqual([{ ad: "tavuk", satir: "tavuk:gogus" }]);
    expect(giren("tavuk göğsü (500 g)")).toEqual([{ ad: "tavuk", satir: "tavuk:gogus" }]);
    expect(giren("2 limon")).toEqual([{ ad: "limon" }]);
    expect(giren("Çöp poşeti")).toEqual([{ ad: "çöp poşeti" }]);
    expect(giren("pilav ya da erişte", "pilav")).toEqual([{ ad: "pilav", satir: "pilav" }]);
    // Adı benzese de başka bir ürün: dolapta "balık" ya da "sıvı yağ" olmaz.
    expect(giren("fish sauce or soy sauce", "balik:balik sosu")).toEqual([{ ad: "fish sauce", satir: "balik:balik sosu" }]);
    expect(giren("susam yağı", "sivi yag:susam yagi")).toEqual([{ ad: "susam yağı", satir: "sivi yag:susam yagi" }]);
  });

  it("temel sayılmayan çeşidi (susam yağı, esmer şeker, biber salçası) temel malzemeler evdeyken de yazar", () => {
    olcuKur("tr");
    expect(bul(satirlar(["salatalik-salatasi"]), "sivi yag:susam yagi")?.ad).toBe("susam yağı");
    expect(satirlar(["kuru-fasulye"]).map((k) => k.anahtar)).toContain("salca:biber salcasi");
    expect(bul(satirlar(["kuru-fasulye"]), "salca")).toBeUndefined();
  });

  it("alınan satır, alınmayan çeşitleri listeden düşürmez", () => {
    olcuKur("tr");
    const idler = tarifler.map((p) => p.id);
    const hepsi = satirlar(idler);
    const kok = (anahtar: string) => anahtar.split(":")[0];
    const dusen = hepsi.flatMap((k) => {
      const { elde, alinan } = dolabaKoy([k]);
      const kalan = new Set(satirlar(idler, elde, true, alinan).map((x) => x.anahtar));
      expect(kalan.has(k.anahtar), k.ad).toBe(false);
      return hepsi.filter((x) => x !== k && kok(x.anahtar) === kok(k.anahtar) && !kalan.has(x.anahtar)).map((x) => `${k.ad} → ${x.ad}`);
    });
    // Yalnız birbirinin yerine geçen seçenekler düşer.
    expect(dusen).toEqual(["patates → tatlı patates ya da patates", "mısır nişastası → pirinç unu ya da nişasta"]);
    // Elle ya da fotoğrafla eklenen malzemenin çeşidi bilinmez: bütün çeşitleri karşılar.
    expect(satirlar(idler, ["tavuk"]).some((k) => kok(k.anahtar) === "tavuk")).toBe(false);
  });

  it("hepsi alınıp dolaba konunca liste boşalır, dolap tarifi tamam sayar (her dilde)", () => {
    const kataloglar = import.meta.glob<{ tarifler: Tarif[] }>("../../web/diller/{de,fi,sk,ja}/tarifler.json", { eager: true, import: "default" });
    const sozlukler = import.meta.glob<DilSozlugu>("../../web/diller/{de,fi,sk,ja}/malzemeler.json", { eager: true, import: "default" });
    const diller = Object.entries(kataloglar).map(([yol, k]) => ({ tarifler: k.tarifler, sozluk: sozlukler[yol.replace("tarifler.json", "malzemeler.json")] }));
    expect(diller).toHaveLength(4);
    try {
      for (const d of [{ tarifler, sozluk: null }, ...diller]) {
        malzemeSozluguKur(d.sozluk);
        for (const p of d.tarifler) {
          const girdi = [{ tarif: p, r: 1 }];
          const { elde, alinan } = dolabaKoy(alisverisListesi(girdi, [], false));
          expect(alisverisListesi(girdi, elde, false, alinan).map((k) => k.ad), p.baslik).toEqual([]);
          const e = tarifEslestir(p, elde, false, alinan);
          const su = new Set(p.malzemeler.map(malzemeOku).filter((m) => alisverisUrunleri(m.ad_tr ?? m.ad)[0]?.anahtar === "su").map((m) => m.ad));
          expect([...e.eksik, ...e.yanEksik].filter((ad) => !su.has(ad)), p.baslik).toEqual([]);
        }
      }
    } finally {
      malzemeSozluguKur(null);
    }
  });
});
