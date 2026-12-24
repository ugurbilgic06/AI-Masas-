import { beforeEach, expect, it, vi } from "vitest";
import { aramaTarifi, sohbetTarifi } from "../src/cekirdek/dolap.svelte";
import { dolapIste } from "../src/cekirdek/api";
import { kaydet, kayit } from "../src/cekirdek/uygulama.svelte";
import type { Tarif } from "../src/icerik/tipler";

vi.mock("../src/cekirdek/api", () => ({ dolapIste: vi.fn() }));
vi.mock("../src/cekirdek/uygulama.svelte", () => {
  const kayit = { cihaz: "deneme", dolap: { temel: false, malzemeler: ["domates"] }, desenler: [] as Tarif[] };
  return {
    kayit,
    desenler: () => kayit.desenler,
    profil: () => ({ diyet: "vegan" }),
    olcuyeUyar: (p: Tarif) => p,
    kaydet: vi.fn(),
  };
});

const tarif: Tarif = { id: "desen-1", baslik: "Falafel", alt: "", adimlar: [], malzemeler: [] };

beforeEach(() => {
  vi.clearAllMocks();
  kayit.desenler = [];
});

it("yemek adıyla yazdırırken dolap dolu olsa bile yalnız profili ve temel malzeme tercihini kullanır", async () => {
  vi.mocked(dolapIste).mockResolvedValueOnce({ ok: true, tarif });
  const sonuc = await aramaTarifi("Falafel");
  expect(dolapIste).toHaveBeenCalledWith("tarif", {
    cihaz: "deneme", malzemeler: [], temel: false, oneri: { baslik: "Falafel", alt: "" }, profil: { diyet: "vegan" }, kaynak: "sor",
  });
  expect(sonuc.tarif).toEqual({ ...tarif, desen: true, dolap: true });
  expect(kayit.desenler).toEqual([sonuc.tarif]);
  expect(kaydet).toHaveBeenCalledOnce();
});

it("sohbette dolap malzemeleri gönderilmeye devam eder", async () => {
  vi.mocked(dolapIste).mockResolvedValueOnce({ ok: true, tarif });
  await sohbetTarifi("Falafel", "Nohut köftesi");
  expect(dolapIste).toHaveBeenCalledWith("tarif", expect.objectContaining({
    malzemeler: ["domates"], oneri: { baslik: "Falafel", alt: "Nohut köftesi" }, kaynak: "sor",
  }));
});

it("başarısız istekte sunucu nedenini döndürür, kayıt değişmez", async () => {
  const hata = { ok: false, neden: "Hangi yemeği pişireceğini seç." };
  vi.mocked(dolapIste).mockResolvedValueOnce(hata);
  expect(await aramaTarifi("Falafel")).toEqual(hata);
  expect(kaydet).not.toHaveBeenCalled();
});
