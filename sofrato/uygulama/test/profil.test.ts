import { describe, expect, it } from "vitest";
import katalog from "../../web/tarifler.json";
import { KACINILANLAR, profilDolu, profilGonder, profilSuzer, profilTemizle, uyumsuzluk, uyumsuzlukMetni, uyuyorMu, type Profil } from "../src/icerik/profil";
import type { Tarif } from "../src/icerik/tipler";

const tarifler = (katalog as { tarifler: Tarif[] }).tarifler.filter((t) => t.id !== "serbest");
const bul = (id: string) => tarifler.find((t) => t.id === id)!;

describe("mutfak profili", () => {
  it("bozuk kaydı sözlükteki değerlere indirger", () => {
    expect(profilTemizle(null)).toEqual({});
    expect(profilTemizle({ diyet: "etobur", seviye: "Usta", kacin: ["süt", "çikolata", "susam", 3] })).toEqual({ seviye: "Usta", kacin: ["süt", "susam"] });
    expect(profilTemizle({ diyet: "vegan", kacin: [] })).toEqual({ diyet: "vegan" });
  });

  it("kaçınılanlar katalogdaki alerjen sözlüğüyle aynı", () => {
    const katalogdakiler = new Set(tarifler.flatMap((t) => t.alerjen ?? []));
    for (const a of katalogdakiler) expect(KACINILANLAR as readonly string[], a).toContain(a);
  });

  it("boş profil hiçbir tarifi süzmez", () => {
    expect(profilDolu({})).toBe(false);
    expect(profilSuzer({ seviye: "Çırak" })).toBe(false);
    for (const t of tarifler) expect(uyuyorMu(t, {}), t.id).toBe(true);
  });

  it("vegan tarif vejetaryen profile uyar, etli tarif uymaz", () => {
    const vejetaryen: Profil = { diyet: "vejetaryen" };
    const vegan = tarifler.find((t) => t.diyet?.includes("vegan"))!;
    expect(uyuyorMu(vegan, vejetaryen)).toBe(true);
    expect(uyumsuzluk(bul("karniyarik"), vejetaryen).diyet).toBe("vejetaryen");
    expect(uyumsuzluk(bul("sutlac"), { diyet: "vegan" }).diyet).toBe("vegan");
  });

  it("kaçınılan malzemeyi içeren tarifi işaretler ve yazar", () => {
    const u = uyumsuzluk(bul("sutlac"), { kacin: ["süt", "gluten"] });
    expect(u.kacin).toEqual(["süt"]);
    expect(uyumsuzlukMetni(u)).toBe("Bu tarifte süt var; kaçındıkların arasında. Şef pişirirken ikame önerebilir.");
    const iki = uyumsuzluk(bul("menemen"), { kacin: ["yumurta"], diyet: "vegan" });
    expect(uyumsuzlukMetni(iki)).toContain("Bu tarif vegan değil.");
    expect(uyumsuzlukMetni({ kacin: [], diyet: null })).toBe("");
  });

  it("şefin dolap tarifinde diyet etiketi aranmaz, alerjene bakılır", () => {
    const dolap = { alerjen: ["yumurta"], diyet: [], dolap: true, desen: true } as unknown as Tarif;
    expect(uyumsuzluk(dolap, { diyet: "vegan" }).diyet).toBeNull();
    expect(uyumsuzluk(dolap, { kacin: ["yumurta"] }).kacin).toEqual(["yumurta"]);
  });

  it("sunucuya kısa biçimde gider", () => {
    expect(profilGonder({})).toBeNull();
    expect(profilGonder({ diyet: "vejetaryen", kacin: ["süt", "susam"], seviye: "Çırak" })).toEqual({ diyet: "vejetaryen", kacin: "süt,susam", seviye: "Çırak" });
  });
});
