import { describe, expect, it } from "vitest";
import { pdfYap } from "../src/cekirdek/pdf";
import { KALIP_TURLERI, kalipTanimi, kalipYap, varsayilanOlculer, type Kalip, type KalipTuru } from "../src/icerik/kalip";
import { KAGIT, KENAR, boyYaziKutusu, dikIcinde, etiketSatirlari, ortusur, sayfaPlani, type Dik, type KagitBoyu, type Karo, type SayfaPlani } from "../src/icerik/kalipSayfa";

const ikili = (b: Uint8Array) => new TextDecoder("latin1").decode(b);

describe("pdfYap", () => {
  const sahteJpeg = (n: number) => Uint8Array.from({ length: n }, (_, i) => (i * 37 + 11) & 0xff);
  const pdf = pdfYap(
    [
      { jpeg: sahteJpeg(500), px: 1240, py: 1754, en: 21, boy: 29.7 },
      { jpeg: sahteJpeg(300), px: 1754, py: 1240, en: 29.7, boy: 21 },
    ],
    "Atölyem · Etek",
  );
  const s = ikili(pdf);

  it("başlık, sayfa sayısı, gerçek ölçü ve yazdırma ölçeği", () => {
    expect(s.startsWith("%PDF-1.6\n")).toBe(true);
    expect(s.endsWith("%%EOF\n")).toBe(true);
    expect(s).toContain("/Count 2");
    expect(s).toContain("/PrintScaling /None");
    // A4 = 595,28 × 841,89 pt; ikinci sayfa yatay.
    expect(s).toContain("/MediaBox [0 0 595.28 841.89]");
    expect(s).toContain("/MediaBox [0 0 841.89 595.28]");
    // Başlık UTF-16BE: ö = 00F6, · = 00B7.
    expect(s).toMatch(/\/Title <FEFF0041007400F6006C00790065006D002000B70020004500740065006B>/);
  });

  it("xref tablosu her nesnenin başını gösterir", () => {
    const sx = Number(/startxref\n(\d+)\n%%EOF\n$/.exec(s)![1]);
    expect(s.slice(sx, sx + 5)).toBe("xref\n");
    const satirlar = s.slice(sx).split("\n");
    const [, toplam] = satirlar[1].split(" ").map(Number);
    expect(toplam).toBe(4 + 2 * 3);
    for (let i = 1; i < toplam; i++) {
      const konum = Number(satirlar[2 + i].slice(0, 10));
      expect(s.slice(konum, konum + `${i} 0 obj`.length)).toBe(`${i} 0 obj`);
    }
  });

  it("görsel akışı bozulmadan ve doğru uzunlukla girer", () => {
    const i = s.indexOf("/Length 500 >>\nstream\n");
    expect(i).toBeGreaterThan(0);
    const bas = i + "/Length 500 >>\nstream\n".length;
    expect(Array.from(pdf.subarray(bas, bas + 500))).toEqual(Array.from(sahteJpeg(500)));
    expect(s.slice(bas + 500, bas + 500 + "\nendstream".length)).toBe("\nendstream");
  });
});

const karoIcinde = (r: Dik, karolar: Karo[]) => karolar.some((k) => k.x - 1e-6 <= r.x0 && r.x1 <= k.x + k.en + 1e-6 && k.y - 1e-6 <= r.y0 && r.y1 <= k.y + k.boy + 1e-6);

function planDenetle(k: Kalip, plan: SayfaPlani, kagit: KagitBoyu, siki: boolean) {
  const kg = KAGIT[kagit];
  for (const p of k.parcalar) {
    const karolar = plan.karolar.filter((r) => r.parca === p.id);
    if (p.dikdortgen) {
      // Dikdörtgen parça kâğıda basılmaz, kapakta ölçüsü yazar.
      expect(karolar).toHaveLength(0);
      expect(plan.yer[p.id]).toBeUndefined();
      continue;
    }
    expect(karolar.length).toBeGreaterThan(0);
    const r0 = karolar[0];
    // Karo, kâğıdın kenar boşluğu çıkmış basılabilir alanıdır.
    expect(r0.en).toBeCloseTo((r0.yatay ? kg.boy : kg.en) - 2 * KENAR, 6);
    expect(r0.boy).toBeCloseTo((r0.yatay ? kg.en : kg.boy) - 2 * KENAR, 6);
    expect(karolar).toHaveLength(r0.satirSay * r0.sutunSay);
    expect(new Set(karolar.map((r) => r.kod)).size).toBe(karolar.length);
    // Karolar parçanın tamamını örter.
    const xMin = Math.min(...karolar.map((r) => r.x));
    const yMin = Math.min(...karolar.map((r) => r.y));
    const xMax = Math.max(...karolar.map((r) => r.x + r.en));
    const yMax = Math.max(...karolar.map((r) => r.y + r.boy));
    expect(xMin).toBeLessThanOrEqual(p.kutu.x0);
    expect(yMin).toBeLessThanOrEqual(p.kutu.y0);
    expect(xMax).toBeGreaterThanOrEqual(p.kutu.x1);
    expect(yMax).toBeGreaterThanOrEqual(p.kutu.y1);
    // Seçilen yön diğerinden fazla sayfa tutmaz.
    const sayi = (yatay: boolean) => {
      const pw = (yatay ? kg.boy : kg.en) - 2 * KENAR;
      const ph = (yatay ? kg.en : kg.boy) - 2 * KENAR;
      return Math.ceil((p.kutu.x1 - p.kutu.x0 + 3) / pw - 1e-9) * Math.ceil((p.kutu.y1 - p.kutu.y0 + 3) / ph - 1e-9);
    };
    expect(karolar.length).toBeLessThanOrEqual(Math.min(sayi(false), sayi(true)));

    const yer = plan.yer[p.id];
    // Etiket tek bir sayfada ve kesim çizgisinin içinde.
    expect(karoIcinde(yer.etiketKutusu, karolar), `${k.tur}/${p.id} etiket iki sayfaya bölünüyor`).toBe(true);
    expect(dikIcinde(yer.etiketKutusu, p.kesimNoktalar), `${k.tur}/${p.id} etiket parçanın dışına taşıyor`).toBe(true);
    if (siki) {
      expect(dikIcinde(yer.etiketKutusu, p.dikisNoktalar), `${k.tur}/${p.id} etiket dikiş payına taşıyor`).toBe(true);
      // Düz boy oku etiketin içinden geçmez.
      const [a, b] = p.boy;
      const r = yer.etiketKutusu;
      const gecer = [0, 0.25, 0.5, 0.75, 1].some((u) => {
        const x = a[0] + (b[0] - a[0]) * u;
        const y = a[1] + (b[1] - a[1]) * u;
        return x > r.x0 && x < r.x1 && y > r.y0 && y < r.y1;
      });
      expect(gecer, `${k.tur}/${p.id} düz boy oku etiketten geçiyor`).toBe(false);
      if (p.kat) expect(yer.etiketKutusu.x0).toBeGreaterThan(2.5);
    }
    // Kumaş katı ve düz boy yazıları sayfa sınırına düşmez.
    const L = 3.2;
    if (p.kat) {
      expect(yer.katY).toBeDefined();
      expect(karoIcinde({ x0: 1.85, y0: yer.katY! - L / 2, x1: 2.35, y1: yer.katY! + L / 2 }, karolar), `${k.tur}/${p.id} kumaş katı yazısı bölünüyor`).toBe(true);
    } else expect(yer.katY).toBeUndefined();
    const dikey = Math.abs(p.boy[1][1] - p.boy[0][1]) > Math.abs(p.boy[1][0] - p.boy[0][0]);
    const bk = boyYaziKutusu(yer.boyYazi, dikey, yer.boyYan, 1.6);
    expect(karoIcinde(bk, karolar), `${k.tur}/${p.id} düz boy yazısı bölünüyor`).toBe(true);
    expect(ortusur(bk, yer.etiketKutusu)).toBe(false);
    expect(yer.centik).toHaveLength(p.centikler.length);
    expect(yer.cizgiX).toHaveLength(p.cizgiler.length);
  }
}

describe("sayfaPlani", () => {
  for (const kagit of ["A4", "Letter"] as KagitBoyu[])
    for (const tur of KALIP_TURLERI)
      it(`${tur} ${kagit}: karolar, etiket ve yazılar`, () => {
        const k = kalipYap(tur, varsayilanOlculer(tur));
        const plan = sayfaPlani(k, kagit, { birim: kagit === "Letter" ? "in" : "cm", yerel: kagit === "Letter" ? "en-US" : "tr-TR" });
        expect(plan.kagit).toBe(kagit);
        planDenetle(k, plan, kagit, true);
      });

  it("tişört A4'te 15 sayfa: iki beden 2 × 3, kol yan yana 3; yaka bandı basılmaz", () => {
    const k = kalipYap("tisort", varsayilanOlculer("tisort"));
    const plan = sayfaPlani(k, "A4");
    const say = (id: string) => plan.karolar.filter((r) => r.parca === id);
    expect(say("on")).toHaveLength(6);
    expect(say("arka")).toHaveLength(6);
    expect(say("kol").map((r) => r.kod)).toEqual(["A1", "A2", "A3"]);
    expect(plan.karolar).toHaveLength(15);
    expect(plan.karolar.map((r) => r.kod).slice(0, 6)).toEqual(["A1", "A2", "B1", "B2", "C1", "C2"]);
  });

  it("kese kâğıt kalıp istemez", () => {
    const k = kalipYap("kese", varsayilanOlculer("kese"));
    expect(sayfaPlani(k, "A4").karolar).toHaveLength(0);
  });

  it("rastgele ölçülerde etiket hep tek sayfada ve parçanın içinde", () => {
    let tohum = 20261221;
    const rastgele = () => (tohum = (tohum * 16807) % 2147483647) / 2147483647;
    for (const tur of ["etek", "tisort"] as KalipTuru[])
      for (let i = 0; i < 12; i++) {
        const o = Object.fromEntries(kalipTanimi(tur).olculer.map((d) => [d.id, d.min + rastgele() * (d.max - d.min)]));
        const k = kalipYap(tur, o);
        const kagit: KagitBoyu = i % 2 ? "Letter" : "A4";
        planDenetle(k, sayfaPlani(k, kagit), kagit, false);
      }
  });
});

describe("etiketSatirlari", () => {
  it("ölçüler ikişerli satırlara bölünür, blok ortalanır", () => {
    const k = kalipYap("tisort", varsayilanOlculer("tisort"));
    const p = k.parcalar.find((q) => q.id === "on")!;
    const s = etiketSatirlari(k, p, "cm", "tr-TR");
    expect(s[0].metin).toBe(p.ad);
    expect(s[1].metin).toBe("1 adet kes, kumaş katına");
    const olcuSatirlari = s.filter((q) => q.metin.includes(" · "));
    expect(olcuSatirlari).toHaveLength(2);
    expect(olcuSatirlari[0].metin.split(" · ")).toHaveLength(2);
    const ust = s[0].dy - 0.75 * s[0].boyut;
    const alt = s[s.length - 1].dy + 0.25 * s[s.length - 1].boyut;
    expect(ust + alt).toBeCloseTo(0, 6);
    for (let i = 1; i < s.length; i++) expect(s[i].dy).toBeGreaterThan(s[i - 1].dy);
  });
});
