// Çin takvimi hesapları lunar-javascript (MIT; yalnız geliştirme bağımlılığı) ile karşılaştırılır.
import { describe, expect, it } from "vitest";
// @ts-expect-error tür dosyası yok
import { Solar } from "lunar-javascript";
import { bazi, cinBurcu, dokuzYildiz, gunesBoylami, sutun } from "../src/gok/cin";
import { norm360 } from "../src/gok/temel";

/** Belirlenimli sözde rastgele (aynı örnekler her çalıştırmada). */
function rastgele(tohum: number) {
  return () => {
    tohum = (tohum * 1103515245 + 12345) % 2147483648;
    return tohum / 2147483648;
  };
}

describe("Çin takvimi", () => {
  it("2000-01-01 günü 戊午", () => {
    expect(bazi({ an: new Date("2000-01-01T04:00:00Z"), boylam: 116.4, tzDakika: 480, saatBilinmiyor: false }).gun.hanzi).toBe("戊午");
  });

  it("sütun döngüsü", () => {
    expect(sutun(0).hanzi).toBe("甲子");
    expect(sutun(59).hanzi).toBe("癸亥");
    expect(sutun(-1).hanzi).toBe("癸亥");
  });

  it("dört sütun, Çin burcu ve Nine Star Ki lunar-javascript ile aynı (1.500 rastgele an, Pekin saati)", () => {
    const r = rastgele(20261221);
    const bas = Date.UTC(1901, 2, 1), son = Date.UTC(2099, 10, 1);
    let sinanan = 0;
    for (let i = 0; i < 1500; i++) {
      const an = new Date(bas + Math.floor(r() * (son - bas)));
      const lam = gunesBoylami(an);
      const sinir = norm360(lam - 315) % 30;
      if (sinir < 0.03 || sinir > 29.97) continue; // güneş dönemine yarım saatten yakın: kütüphaneler dakikalarca ayrışabilir
      const pk = new Date(an.getTime() + 8 * 3600000);
      const lunar = Solar.fromYmdHms(pk.getUTCFullYear(), pk.getUTCMonth() + 1, pk.getUTCDate(), pk.getUTCHours(), pk.getUTCMinutes(), pk.getUTCSeconds()).getLunar();
      const sekiz = lunar.getEightChar();
      const b = bazi({ an, boylam: 116.4, tzDakika: 480, saatBilinmiyor: false });
      const etiket = pk.toISOString();
      expect(b.yil.hanzi, `yıl ${etiket}`).toBe(sekiz.getYear());
      expect(b.ay.hanzi, `ay ${etiket}`).toBe(sekiz.getMonth());
      expect(b.gun.hanzi, `gün ${etiket}`).toBe(sekiz.getDay());
      expect(b.saat!.hanzi, `saat ${etiket}`).toBe(sekiz.getTime());
      const cb = cinBurcu(pk.getUTCFullYear(), pk.getUTCMonth() + 1, pk.getUTCDate(), lam);
      expect(cb.sutun.hanzi[1], `burç ${etiket}`).toBe(lunar.getYearZhi());
      const dy = dokuzYildiz(pk.getUTCFullYear(), pk.getUTCMonth() + 1, lam);
      expect(dy.yil, `dokuz yıldız yıl ${etiket}`).toBe(lunar.getYearNineStar(3).getIndex() + 1);
      expect(dy.ay, `dokuz yıldız ay ${etiket}`).toBe(lunar.getMonthNineStar(3).getIndex() + 1);
      sinanan++;
    }
    expect(sinanan).toBeGreaterThan(1450);
  });

  it("güneş saati saat sütununu kaydırır (Madrid, kış, saat 12.00 → ortalama güneş 10.45, zaman denklemiyle ~10.36, 巳 saati)", () => {
    const an = new Date("1990-01-15T11:00:00Z");
    const saatDilimi = bazi({ an, boylam: -3.70, tzDakika: 60, saatBilinmiyor: false });
    const gunes = bazi({ an, boylam: -3.70, tzDakika: 60, saatBilinmiyor: false, gunesSaati: true });
    expect(saatDilimi.saat!.dal).toBe("wu");
    expect(gunes.saat!.dal).toBe("si");
    expect(gunes.saatKullanilan).toMatch(/^10:3\d$/);
  });

  it("saat bilinmiyorsa üç sütun ve altı karakter", () => {
    const b = bazi({ an: new Date("1990-07-14T08:30:00Z"), boylam: 0, tzDakika: 60, saatBilinmiyor: true });
    expect(b.saat).toBeNull();
    expect(Object.values(b.elementler).reduce((a, x) => a + x, 0)).toBe(6);
  });
});
