import { afterEach, describe, expect, it, vi } from "vitest";
import { render } from "svelte/server";
import { geri, git, gunuIzle, kayit, kisiKaydet, kisiler, sonNotlar, ui, verileriSil } from "../src/cekirdek/uygulama.svelte";
import Kisi from "../src/ekranlar/Kisi.svelte";
import Kurulum from "../src/ekranlar/Kurulum.svelte";

const dogum = { tarih: "1995-03-08", saat: null, yer: { ad: "London", ulke: "GB", enlem: 51.5, boylam: -0.13, tz: "Europe/London" } };

afterEach(() => {
  git("oku");
  ui.kisiId = null;
  delete kayit.kisiler;
  delete kayit.profil;
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("geri tuşu", () => {
  it("yıldız haritasından açıldığı sekmeye döner", () => {
    for (const sekme of ["harita", "sen"] as const) {
      git(sekme);
      git("gokyuzu");
      geri();
      expect(ui.ekran).toBe(sekme);
    }
  });

  it("kişi eklemeden listeye, düzenlemeden uyum ayrıntısına, oradan listeye döner", () => {
    git("sen");
    git("uyum");
    git("kisi");
    geri();
    expect(ui.ekran).toBe("uyum");
    expect(ui.kisiId).toBeNull();
    const k = kisiKaydet({ ad: "Ada", dogum });
    ui.kisiId = k.id;
    for (const ekran of ["kisi", "abonelik"] as const) {
      git(ekran);
      geri();
      expect(ui.ekran).toBe("uyum");
      expect(ui.kisiId).toBe(k.id);
    }
    geri();
    expect(ui.ekran).toBe("uyum");
    expect(ui.kisiId).toBeNull();
    geri();
    expect(ui.ekran).toBe("sen");
  });
});

it("31. kişi ilkini silmez, düzenleme kişiyi çoğaltmaz", () => {
  const ilk = kisiKaydet({ ad: "Ada", dogum });
  for (let i = 1; i <= 30; i++) kisiKaydet({ ad: String(i), dogum });
  expect(kisiler()).toHaveLength(31);
  expect(kisiler().at(-1)).toEqual(ilk);
  kisiKaydet({ ...ilk, ad: "Ece" });
  expect(kisiler()).toHaveLength(31);
  expect(kisiler()[0].ad).toBe("Ece");
});

it("veriler silinince önceki rehber notları bildirime eklenemez", async () => {
  vi.useFakeTimers();
  vi.stubGlobal("window", globalThis);
  vi.stubGlobal("fetch", async () => Response.json({ ok: true }));
  sonNotlar.push({ t: Date.now(), metin: "Özel not" });
  await verileriSil();
  expect(sonNotlar).toEqual([]);
});

it("iki formda da tarih hatası tarih ile saat arasındadır ve tarih alanına bağlıdır", () => {
  const gecersiz = { ...dogum, tarih: "1899-01-01" };
  kayit.profil = { dogum: gecersiz };
  ui.kisiId = kisiKaydet({ ad: "Ada", dogum: gecersiz }).id;
  for (const html of [render(Kurulum).body, render(Kisi).body]) {
    expect(html).toMatch(/type="date"[^>]*aria-invalid="true"[^>]*aria-describedby="([^"]+)"[^>]*>.*?id="\1" role="alert".*?Enter a date between 1900 and today\..*?type="time"/s);
    expect(html.match(/role="alert"/g)).toHaveLength(1);
  }
});

it("gün gece yarısında ve uyku dönüşünde birer kez yenilenir, ekran kapanınca izleme durur", () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 11, 31, 23, 59, 59));
  const sayfa = Object.assign(new EventTarget(), { hidden: false });
  vi.stubGlobal("document", sayfa);
  vi.stubGlobal("window", globalThis);
  const yenile = vi.fn();
  const durdur = gunuIzle(yenile);
  vi.advanceTimersByTime(1000);
  expect(yenile).toHaveBeenCalledTimes(2);
  expect(yenile).toHaveBeenLastCalledWith(new Date(2027, 0, 1));
  sayfa.hidden = true;
  sayfa.dispatchEvent(new Event("visibilitychange"));
  vi.advanceTimersByTime(2 * 864e5);
  expect(yenile).toHaveBeenCalledTimes(2);
  sayfa.hidden = false;
  sayfa.dispatchEvent(new Event("visibilitychange"));
  sayfa.dispatchEvent(new Event("visibilitychange"));
  expect(yenile).toHaveBeenCalledTimes(3);
  durdur();
  vi.advanceTimersByTime(2 * 864e5);
  sayfa.dispatchEvent(new Event("visibilitychange"));
  expect(yenile).toHaveBeenCalledTimes(3);
});
