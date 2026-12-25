// Gök günleri ve takvim dosyası: gerçek tarihler, RFC 5545 kaçışları, satır katlama ve UTC saat.
import { describe, expect, it } from "vitest";
import { gokBildirimZamani, gokGunleri, icsAn, icsKacis, icsKatla, icsYaz, kurulacakGunler } from "../src/cekirdek/takvim";
import { kisiHesapla } from "../src/gok/kisi";

const ava = kisiHesapla({ tarih: "1994-08-21", saat: "07:45", yer: { ad: "London", ulke: "GB", enlem: 51.5074, boylam: -0.1278, tz: "Europe/London" } })!;
const bas = new Date("2027-01-01T00:00:00Z");

describe("gök günleri", () => {
  const g = gokGunleri(bas, ava.harita);
  it("bir yılda on iki ya da on üç yeni ay ve dolunay, sırayla", () => {
    for (const tur of ["new", "full"]) expect([12, 13]).toContain(g.filter((x) => x.tur === tur).length);
    expect(g.map((x) => x.an.getTime())).toEqual(g.map((x) => x.an.getTime()).sort((a, b) => a - b));
    expect(g.at(-1)!.an.getTime()).toBeLessThanOrEqual(bas.getTime() + 365 * 864e5);
  });
  it("2 Ağustos 2027 tam Güneş tutulması yeni ayın kendisidir, ayrı olay değildir", () => {
    const o = g.filter((x) => x.an.toISOString().startsWith("2027-08-02"));
    expect(o).toHaveLength(1);
    expect(o[0]).toMatchObject({ tur: "new", isaret: "leo", tutulma: { tur: "solar", cesit: "total" } });
  });
  it("Güneş dönüşü doğum gününün çevresinde bir kez; haritasız hiç", () => {
    const d = g.filter((x) => x.tur === "donus");
    expect(d).toHaveLength(1);
    expect(d[0].an.toISOString()).toMatch(/^2027-08-2[0-2]/);
    expect(gokGunleri(bas).some((x) => x.tur === "donus")).toBe(false);
  });
  it("bildirim olayın yerel gününde, seçilen saatte; geçmiş olan atlanır, sayı sınırlıdır", () => {
    const z = gokBildirimZamani(new Date(2027, 0, 7, 3, 12), 8 * 60 + 30);
    expect([z.getDate(), z.getHours(), z.getMinutes()]).toEqual([7, 8, 30]);
    const ilk = gokBildirimZamani(g[0].an, 480).getTime();
    const k = kurulacakGunler(g, ilk, 480, 12);
    expect(k).toHaveLength(12);
    expect(k[0].g).toBe(g[1]);
  });
});

describe("takvim dosyası", () => {
  it("özel işaretler kaçırılır", () => {
    expect(icsKacis("a\\b; c, d\ne\r\nf\u2060g")).toBe("a\\\\b\\; c\\, d\\ne\\nfg");
  });
  it("satır 75 sekizliyi aşmaz, harf bölünmez, açılınca aynıdır", () => {
    for (const s of ["SUMMARY:" + "a".repeat(200), "SUMMARY:" + "満月は獅子座で".repeat(20), "SUMMARY:" + "🌕ğ".repeat(40), "KISA:x", "TAM:" + "b".repeat(71)]) {
      const k = icsKatla(s);
      for (const satir of k.split("\r\n")) expect(new TextEncoder().encode(satir).length).toBeLessThanOrEqual(75);
      expect(k.replace(/\r\n /g, "")).toBe(s);
      expect(k).not.toContain("\uFFFD");
    }
    expect(icsKatla("TAM:" + "b".repeat(71))).not.toContain("\r\n");
  });
  it("saat UTC, satır sonu CRLF, her olay açılıp kapanır, kimlik kalıcıdır", () => {
    expect(icsAn(new Date("2027-01-07T20:24:05.120Z"))).toBe("20270107T202405Z");
    const o = [{ kimlik: "new-20270107", an: new Date("2027-01-07T20:24:00Z"), baslik: "New Moon, Capricorn", aciklama: "Start; small" }];
    const m = icsYaz(o, "Mantia", new Date("2026-12-25T10:00:00Z"));
    expect(m.replace(/\r\n/g, "")).not.toMatch(/[\r\n]/);
    expect(m.split("\r\n")).toEqual([
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Mantia//Sky//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "X-WR-CALNAME:Mantia",
      "BEGIN:VEVENT", "UID:new-20270107@mantia.vardan.systems", "DTSTAMP:20261225T100000Z", "DTSTART:20270107T202400Z", "DTEND:20270107T205400Z",
      "SUMMARY:New Moon\\, Capricorn", "DESCRIPTION:Start\\; small", "TRANSP:TRANSPARENT", "END:VEVENT", "END:VCALENDAR", "",
    ]);
  });
});
