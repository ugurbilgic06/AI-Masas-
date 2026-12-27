import { existsSync, readFileSync } from "node:fs";
import { beforeEach, expect, it, vi } from "vitest";
import { dilKur } from "../src/dil/dil";
import { adimMetni, dersBasligi } from "../src/icerik/katalog";
import { telefonDuyar, tamOkul } from "../src/icerik/kesif";
import { paketYukle } from "../src/icerik/ek";
import type { Ders, Enstruman } from "../src/icerik/tipler";
import liste from "../../uretim/ders-listesi.json";
import katalog from "../../web/enstrumanlar.json";

const depo = new Map<string, unknown>();
vi.mock("../src/cekirdek/ek-depo", () => ({
  ekDepo: async (k: string, v?: unknown) => {
    if (v !== undefined) depo.set(k, structuredClone(v));
    return structuredClone(depo.get(k));
  },
}));
vi.stubGlobal("window", globalThis);
const kaynak = (ad: string) => JSON.parse(readFileSync("../uretim/" + ad + ".json", "utf8"));
const ek = { ...katalog.enstrumanlar[0], id: "12-string-guitar", ad: "12 telli gitar", en: "12-string guitar", katman: "baslangic" };
let yanit: Record<string, unknown>;
const al = vi.fn(async (yol: string) => {
  if (!(yol in yanit)) throw Error("çevrimdışı");
  return Response.json(yanit[yol]);
});

beforeEach(() => {
  vi.resetModules();
  localStorage.clear();
  depo.clear();
  al.mockClear();
  vi.stubGlobal("fetch", al);
  yanit = {
    "/api/katalog-ek": { surum: 1, enstrumanlar: [ek, ek, { ...ek, id: "gitar" }], dersler: { ud: "v1", [ek.id]: "v1", gitar: "v1" } },
    "/api/dersler/ud?v=v1": { surum: "v1", ...kaynak("dersler/ud") },
    "/api/dersler/12-string-guitar?v=v1": { surum: "v1", ...kaynak("dersler/12-string-guitar") },
  };
});

async function ac() {
  const { ui } = await import("../src/cekirdek/uygulama.svelte");
  await ui.yukle();
  return ui;
}

it("bozuk veya eksik ek yanıt paketli kursları değiştirmez", async () => {
  yanit = { "/api/katalog-ek": { enstrumanlar: [{ id: "yeni" }], dersler: { ud: "v1" } } };
  const ui = await ac();
  expect(ui.katalog.enstrumanlar).toHaveLength(130);
  expect(ui.katalog.dersler).toHaveLength(36);
  expect(ui.enstruman("ud")?.ekDersSurumu).toBeUndefined();
  expect(depo.size).toBe(0);
});

it("tek çalgıyı açınca indirir, çakışan kayıtta eski kursu korur ve çevrimdışı tekrar açar", async () => {
  const ui = await ac();
  expect(ui.katalog.enstrumanlar).toHaveLength(131);
  expect(tamOkul(ui.katalog)).toHaveLength(6);
  expect(ui.enstruman("gitar")?.ad).toBe("Gitar");
  expect(ui.enstruman("gitar")?.puansiz).toBeUndefined();
  expect(ui.dersleri(ek.id)).toHaveLength(0);
  expect(telefonDuyar(ui.enstruman(ek.id)!)).toBe(false);
  await Promise.all([ui.dersleriYukle("gitar"), ui.dersleriYukle(ek.id), ui.dersleriYukle(ek.id)]);
  const istekler = () => al.mock.calls.map(([y]) => y).filter((y) => y.startsWith("/api/dersler/"));
  expect(istekler()).toEqual(["/api/dersler/12-string-guitar?v=v1"]);
  const d = ui.siradakiDers(ek.id)!;
  expect(d.sira).toBe(1);
  ui.adimTamam(d.id, 0, 100);
  expect(ui.ilerleme(d.id).puan).toBeUndefined();
  expect(ui.ilerleme(d.id).tamam).toEqual([0]);
  ui.adimTamam("gitar-1", 0, 89);
  expect(ui.ilerleme("gitar-1").puan?.[0]).toBe(89);
  yanit = {};
  vi.resetModules();
  const yeni = await ac();
  await yeni.dersleriYukle(ek.id);
  expect(yeni.dersleri(ek.id)).toHaveLength(6);
  expect(yeni.ilerleme(d.id).adim).toBe(1);
  expect(istekler()).toHaveLength(1);
});

it("sürüm değişince yeniler, yanlış çalgı veya başarısız indirme eski kaydı bozmaz", async () => {
  const eski = await paketYukle("ud", "v1");
  expect(eski?.dersler).toHaveLength(6);
  expect(await paketYukle("ud", "v2")).toEqual(eski);
  yanit["/api/dersler/ud?v=v2"] = { surum: "v2", ...kaynak("dersler/12-string-guitar") };
  expect(await paketYukle("ud", "v2")).toEqual(eski);
  yanit["/api/dersler/ud?v=v2"] = { surum: "v2", ...kaynak("dersler/ud") };
  expect((await paketYukle("ud", "v2"))?.surum).toBe("v2");
  expect(depo.get("ders/ud")).toMatchObject({ surum: "v2" });
  expect(await paketYukle("../web", "v1")).toBeNull();
});

it("Türkçe dışındaki dillerde yeni derslerin İngilizce metnini okur", () => {
  const d = kaynak("dersler/ud").dersler[0] as Ders;
  try {
    for (const kod of ["tr", "en", "de", "ja"] as const) {
      dilKur(kod, {});
      expect(dersBasligi(d)).toBe(kod === "tr" ? d.baslik : d.en);
      const a = d.adimlar[0];
      expect(adimMetni(a, "anlatim")).toBe(kod === "tr" ? a.anlatim : a.en!.anlatim);
    }
  } finally {
    dilKur("tr", {});
  }
});

it("üretim kataloğunda sekiz adım türü puansız açılır, eski gitarın ölçümü kalır", async () => {
  const varMi = existsSync("../uretim/enstrumanlar-ek.json");
  const enstrumanlar = varMi ? kaynak("enstrumanlar-ek").enstrumanlar : [ek];
  yanit["/api/katalog-ek"] = { surum: 1, enstrumanlar, dersler: liste };
  const ui = await ac();
  const { render } = await import("svelte/server");
  const { default: DersEkrani } = await import("../src/ekranlar/Ders.svelte");
  const { Alistirma } = await import("../src/ders/alistirma.svelte");
  const turler = new Set<string>();
  for (const [id, surum] of Object.entries(liste)) {
    const e: Enstruman | undefined = ui.enstruman(id);
    if (!varMi && !e) continue;
    expect(e?.ekDersSurumu, id).toBe(surum);
    const veri = kaynak("dersler/" + id);
    yanit[`/api/dersler/${id}?v=${surum}`] = { surum, ...veri };
    await ui.dersleriYukle(id);
    expect(ui.dersleri(id).length, id).toBe(veri.dersler.length);
    for (const d of ui.dersleri(id)) {
      for (const [adim, a] of d.adimlar.entries()) {
        if (turler.has(a.tur)) continue;
        turler.add(a.tur);
        const html = render(DersEkrani, { props: { id: d.id, adim } }).body;
        expect(html).toContain("Telefon bu derste puan vermez");
        expect(html).toMatch(/Hazırım|Dersi bitir/);
        expect(html).not.toMatch(/Sen çal|Puan \d+\/100/);
        expect(await new Alistirma(e, () => a).baslat()).toBeNull();
      }
    }
  }
  expect(turler.size).toBe(8);
  const d = ui.dersleri("gitar").find((d) => d.adimlar.some((a) => a.tur === "nota"))!;
  const adim = d.adimlar.findIndex((a) => a.tur === "nota");
  expect(render(DersEkrani, { props: { id: d.id, adim } }).body).toContain("Sen çal");
});

it("geç dönen eski sürüm bellekte ve telefonda yeni dersin üzerine yazmaz", async () => {
  const ui = await ac();
  let bitir!: (r: Response) => void;
  const geciken = new Promise<Response>((coz) => { bitir = coz; });
  const basladi = new Promise<void>((coz) => {
    al.mockImplementationOnce(() => {
      coz();
      return geciken;
    });
  });
  const ilk = ui.dersleriYukle("ud");
  await basladi;
  yanit["/api/katalog-ek"] = { surum: 1, enstrumanlar: [], dersler: { ud: "v2" } };
  const yeni = kaynak("dersler/ud");
  yeni.dersler[0].baslik = "Yeni";
  yanit["/api/dersler/ud?v=v2"] = { surum: "v2", ...yeni };
  await ui.yukle();
  await ui.dersleriYukle("ud");
  bitir(Response.json(yanit["/api/dersler/ud?v=v1"]));
  await ilk;
  expect(ui.ders("ud-1")?.baslik).toBe("Yeni");
  expect(depo.get("ders/ud")).toMatchObject({ surum: "v2" });
});

it("ilk indirme başarısızsa yeniden denenebilir, dakika bitince de kendi başına ders açık", async () => {
  const ui = await ac();
  ui.durum.kalan_sn = 0;
  ui.karsila(ek.id);
  expect(ui.ekran).toEqual({ ad: "enstruman", id: ek.id });
  al.mockRejectedValueOnce(Error("bağlantı"));
  await ui.dersleriYukle(ek.id);
  expect(ui.dersleri(ek.id)).toHaveLength(0);
  await ui.dersleriYukle(ek.id);
  const { render } = await import("svelte/server");
  const { default: Ekran } = await import("../src/ekranlar/Enstruman.svelte");
  const html = render(Ekran, { props: { id: ek.id } }).body;
  expect(html).toContain("1. derse başla");
  expect(html).toContain("Canlı hoca süren bitti");
  expect(html).not.toContain("Telefon dinler");
});
