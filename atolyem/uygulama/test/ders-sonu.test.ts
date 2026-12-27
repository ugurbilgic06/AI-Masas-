import { render } from "svelte/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { adimBildir } from "../src/cekirdek/api";
import * as magaza from "../src/cekirdek/magaza";
import { anaSayfa, baslat, ders, durum, durumYenile, geri, geriYukle, git, kayit, satinAl, ui } from "../src/cekirdek/uygulama.svelte";
import DersSonu from "../src/ekranlar/DersSonu.svelte";
import { Ders } from "../src/ders/motor.svelte";

vi.mock("../src/cekirdek/ortam", async (oku) => ({ ...await oku<typeof import("../src/cekirdek/ortam")>(), PLATFORM: "ios" }));
vi.mock("../src/cekirdek/api", { spy: true });

const paket = { identifier: "aylik", product: { identifier: "hoca", priceString: "" } };
const ekran = () => render(DersSonu).body;
const teklifler = (html: string) => html.match(/<section class="teklif[ "]/g) ?? [];
beforeEach(() => {
  vi.stubGlobal("window", { scrollY: 0, scrollTo() {}, addEventListener() {} });
  vi.stubGlobal("fetch", vi.fn(async () => Response.json({ ok: false })));
  vi.spyOn(magaza, "magazaVar").mockReturnValue(true);
  vi.spyOn(magaza, "abonelikVar").mockResolvedValue(false);
  delete kayit.bekleyen_alim;
  Object.assign(durum, { plan: "ucretsiz", kalan_sn: 0, paket_sn: 0, paketler: { ek: 10 }, satis: true, rc: { ios: "deneme" } });
  ders.proje = { id: "bir", baslik: "Bir", alt: "", malzemeler: [], adimlar: [] };
  ders.sonuc = { kod: "kota", neden: null, sureDk: 0, ilerlenen: 0, projeBitti: false, kare: null, sonNot: null };
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

it.each([
  ["NotAllowedError", false],
  ["NotAllowedError", true],
  ["NotReadableError", false],
  ["NotReadableError", true],
] as const)("iPhone hazırlığı: %s sonrası yeniden deneme (proje tamamlandı: %s)", async (hata, tamamlandi) => {
  vi.stubGlobal("document", { createElement: () => ({}) });
  const getUserMedia = vi.fn().mockRejectedValue(new DOMException("", hata));
  vi.stubGlobal("navigator", { mediaDevices: { getUserMedia } });
  ders.proje!.adimlar = [{ baslik: "İlk adım", anlatim: "" }];
  const d = new Ders(ders.proje!, {
    kisaYol: true, cihaz: kayit.cihaz, ayar: kayit.ayar, kalanSn: 600,
    ilerleme: { adim: 0, tamam: tamamlandi ? [0] : [] }, kaydet() {}, notEkle() {},
    bitti(s) { ders.sonuc = s; },
  });
  await d.hazirla({} as HTMLVideoElement);
  expect(getUserMedia).toHaveBeenCalledOnce();
  expect(ders.sonuc?.sureDk).toBe(0);
  const son = ekran();
  if (hata === "NotAllowedError") {
    expect(son).toContain("Kamera ve mikrofon izni gerekli.");
    expect(son).toContain("Ayarlar’da");
    expect(son).toContain("Atölyem");
  } else {
    expect(son).toContain("Kamera veya mikrofon açılamadı.");
    expect(son).not.toContain("izni");
  }
  expect(son).toContain("Tekrar dene");
  expect(son).not.toContain("İşini paylaş");
  expect(son).not.toContain("Ders bitti");
});

it("geciken son saniyeler dönüş açmaz, abone olunca teklif kalkar", () => {
  durum.kalan_sn = 29;
  expect(teklifler(ekran())).toHaveLength(1);
  expect(ekran()).not.toContain("Derse dön");
  durum.plan = "hoca";
  durum.kalan_sn = 2700;
  const son = ekran();
  expect(son).toContain("Canlı ders süren hazır.");
  expect(son).toContain("Kalan ders süresi: 45 dk");
  expect(son).toContain("Derse dön");
  expect(teklifler(son)).toHaveLength(0);
});

it("ağ tavanında ücretsiz bakiye yetmez, ek dakika ilk dersi açar", () => {
  Object.assign(ders.sonuc!, { kod: "ip_tavan", satinAlinca: true });
  durum.kalan_sn = 600;
  expect(ekran()).toContain("Abonelikle şimdi başlayabilirsin.");
  durum.paket_sn = 600;
  durum.kalan_sn = 1200;
  const son = ekran();
  expect(son).toContain("Canlı derse başla");
  expect(teklifler(son)).toHaveLength(0);
});

it("ana sayfadan açılan planlar kapanınca eski ders teklifine dönülmez", () => {
  ui.ekran = "son";
  anaSayfa();
  git("abonelik");
  geri();
  expect(ui.ekran).toBe("kesfet");
});

it("bir ödeme sürerken ek paket veya geri yükleme ikinci mağaza işlemi başlatmaz", async () => {
  const al = vi.spyOn(magaza, "satinAl").mockResolvedValue("bekliyor");
  const yukle = vi.spyOn(magaza, "geriYukle").mockResolvedValue("yok");
  const yaz = vi.fn();
  const plan = satinAl(paket, "abonelik", yaz);
  const ek = satinAl(paket, "ek", yaz);
  const geriAl = geriYukle(yaz);
  await Promise.all([plan, ek, geriAl]);
  expect(al).toHaveBeenCalledOnce();
  expect(yukle).not.toHaveBeenCalled();
  expect(kayit.bekleyen_alim?.abonelik?.son).toBe("bekliyor");
  expect(adimBildir).not.toHaveBeenCalledWith("alim_hata");
});

it("geri yüklemede mağaza boş dönse de sunucuda doğrulanan abonelik tanınır", async () => {
  vi.stubGlobal("window", { scrollTo() {}, setTimeout: vi.fn() });
  vi.spyOn(magaza, "geriYukle").mockResolvedValue("yok");
  vi.stubGlobal("fetch", vi.fn(async () => Response.json({ ok: true, servis: true, plan: "hoca", hak_sn: 2700, kalan_sn: 2700 })));
  kayit.bekleyen_alim = { abonelik: { t: Date.now(), onceki: 0, son: "bekliyor" } };
  ui.ekran = "son";
  const yaz = vi.fn();
  const basarili = await geriYukle(yaz);
  expect(durum.plan).toBe("hoca");
  expect(yaz).not.toHaveBeenCalledWith(expect.stringContaining("bulunamadı"));
  expect(basarili).toBe(true);
  expect(kayit.bekleyen_alim).toBeUndefined();
  expect(ui.bildirim).toContain("Hoca aboneliğin etkin");
});

it("vazgeçme ve kesin hata iki türde de sayılır, abonelik hatası ayrıca ayrılır", async () => {
  const al = vi.spyOn(magaza, "satinAl").mockResolvedValueOnce("vazgecti").mockResolvedValue("hata");
  for (const tur of ["abonelik", "abonelik", "ek"] as const) await satinAl(paket, tur, vi.fn());
  expect(al).toHaveBeenCalledTimes(3);
  expect(vi.mocked(adimBildir).mock.calls).toEqual([["vazgec"], ["vazgec"], ["alim_hata"], ["vazgec"]]);
});

it("uyarı varken hızlı dönüşte tek istek yapılır, uyarı kalkınca bekleme sınırı uygulanır", async () => {
  const doc = new EventTarget();
  vi.stubGlobal("document", doc);
  const istek = vi.fn(async (adres: string) => Response.json(adres.includes("/api/durum") ? { ok: true, servis: true, hak_sn: 600, kalan_sn: 600 } : { ok: false }));
  vi.stubGlobal("fetch", istek);
  await baslat();
  istek.mockClear();
  Object.assign(durum, { ag_dolu: true, satin_alinca: true });
  doc.dispatchEvent(new Event("visibilitychange"));
  await vi.waitFor(() => expect(durum.ag_dolu).toBe(false));
  expect(durum.satin_alinca).toBe(false);
  doc.dispatchEvent(new Event("visibilitychange"));
  expect(istek).toHaveBeenCalledOnce();
});

it("önceki uyarının geciken yanıtı etkinleşen planı geri almaz", async () => {
  let bitir!: (r: Response) => void;
  const eski = new Promise<Response>((resolve) => (bitir = resolve));
  const yeni = Response.json({ ok: true, servis: true, plan: "hoca", hak_sn: 2700, kalan_sn: 2700 });
  vi.stubGlobal("fetch", vi.fn().mockReturnValueOnce(eski).mockResolvedValueOnce(yeni));
  const uyari = durumYenile();
  await durumYenile(true);
  bitir(Response.json({ ok: true, servis: false, plan: "ucretsiz", ucretsiz_dolu: true, hak_sn: 600, kalan_sn: 600 }));
  await uyari;
  expect(durum.plan).toBe("hoca");
  expect(durum.ucretsiz_dolu).toBe(false);
});

it("sonucu belirsiz abonelik yoklamada açılırsa hata sayılmaz", async () => {
  vi.stubGlobal("window", { scrollTo() {}, setTimeout: vi.fn() });
  vi.stubGlobal("fetch", vi.fn(async () => Response.json({ ok: true, servis: true, plan: "hoca", hak_sn: 2700, kalan_sn: 2700 })));
  const al = vi.spyOn(magaza, "satinAl").mockResolvedValue("belirsiz");
  vi.spyOn(magaza, "esitle").mockResolvedValue();
  ui.ekran = "son";
  const yaz = vi.fn();
  expect(await satinAl(paket, "abonelik", yaz)).toBe(true);
  expect(al).toHaveBeenCalledOnce();
  expect(yaz).toHaveBeenCalledWith(expect.stringContaining("sonucu henüz belli değil"));
  expect(adimBildir).not.toHaveBeenCalledWith("alim_hata");
  expect(kayit.bekleyen_alim).toBeUndefined();
  expect(teklifler(ekran())).toHaveLength(0);
});
