// Çevirmen model bazen bir parçayı Türkçe geri veriyor ya da "şef" sözcüğünü olduğu gibi bırakıyor. Eksik anahtar
// serbesttir (uygulama Türkçesine düşer, sonraki çeviri doldurur); çevrilmiş gibi duran Türkçe yazı serbest değildir.
// Bir de sözcüğün ortasına başka yazının harflerini karıştırıyor ("Антrecot", "kroglicе", "브olccoli").
import { expect, it } from "vitest";
import { izinMetinleri } from "../src/icerik/izinMetinleri";

type Agac = { [k: string]: unknown };
const cokKelime = (x: string) => (x.match(/\p{L}{2,}/gu) ?? []).length > 1;
const dilKodu = (yol: string) => yol.match(/diller\/([a-zA-Z-]+)/)![1];

it("arayüz sözlüklerinde Türkçe kalmış yazı yok", () => {
  const kalan: string[] = [];
  for (const [yol, s] of Object.entries(import.meta.glob<Agac>("../src/diller/*.json", { eager: true, import: "default" }))) {
    const dil = dilKodu(yol);
    // Azerice Türkçeyle aynı olabilir.
    if (dil === "kaynak" || dil === "az") continue;
    for (const [k, v] of Object.entries(s))
      for (const x of typeof v === "string" ? [v] : Object.values(v as Record<string, string>))
        if (/şef/i.test(x) || (x === k && cokKelime(k) && !k.startsWith("Sofrato "))) kalan.push(`${dil}: ${k} → ${x}`);
  }
  expect(kalan).toEqual([]);
});

it("çevrilmiş tariflerde Türkçe kalmış cümle yok", async () => {
  const CUMLE = /\.(alt|not|anlatim|kontrol|bak|hedef|guvenlik|kurtarma\.\d+)$/;
  const duz = (x: unknown, yol = "", c: Record<string, string> = {}) => {
    if (typeof x === "string") c[yol] = x;
    else if (x && typeof x === "object") for (const [k, v] of Object.entries(x)) duz(v, `${yol}.${k}`, c);
    return c;
  };
  const asil = (await import("../../web/tarifler.json")).default as unknown as { tarifler: Agac[] };
  const turkce = asil.tarifler.map((t) => duz(t, String(t.id)));
  const kalan: string[] = [];
  for (const [yol, k] of Object.entries(import.meta.glob<{ tarifler: Agac[] }>("../../web/diller/*/tarifler.json", { eager: true, import: "default" }))) {
    const dil = dilKodu(yol);
    if (dil === "az") continue;
    k.tarifler.forEach((t, i) => {
      const y = duz(t, String(t.id));
      const cumleler = Object.keys(turkce[i]).filter((a) => CUMLE.test(a) && cokKelime(turkce[i][a]));
      const ayni = cumleler.filter((a) => y[a] === turkce[i][a]);
      // Henüz hiç çevrilmemiş tarif bütünüyle Türkçe durur: çeviri işi onu bekliyordur.
      if (ayni.length < cumleler.filter((a) => a in y).length) kalan.push(...ayni.map((a) => `${dil}: ${a} → ${y[a]}`));
      kalan.push(...cumleler.filter((a) => /(?<!\p{L})şef/iu.test(y[a] ?? "")).map((a) => `${dil}: ${a} → ${y[a]}`).filter(() => ayni.length < cumleler.length));
    });
  }
  expect(kalan).toEqual([]);
});

it("hiçbir dilde sözcüğün içine başka yazının harfi karışmamış", () => {
  // Latin yazısı kullanmayan diller. Arasız yazılanlarda (ja, zh, zh-Hant, th) Latin adlar cümleye bitişik durur.
  const YAZI: Record<string, string> = {
    ar: "\\p{scx=Arab}", he: "\\p{scx=Hebr}", el: "\\p{scx=Grek}", ko: "\\p{scx=Hang}", th: "\\p{scx=Thai}",
    ru: "\\p{scx=Cyrl}", uk: "\\p{scx=Cyrl}", bg: "\\p{scx=Cyrl}", hi: "\\p{scx=Deva}", mr: "\\p{scx=Deva}",
    bn: "\\p{scx=Beng}", ta: "\\p{scx=Taml}", te: "\\p{scx=Telu}",
    ja: "\\p{scx=Hani}\\p{scx=Hira}\\p{scx=Kana}", zh: "\\p{scx=Hani}", "zh-Hant": "\\p{scx=Hani}",
  };
  const bozukMu = (dil: string) => {
    const y = YAZI[dil] ?? "";
    const kurallar = [`(?![\\p{scx=Latn}\\p{Script=Common}\\p{Script=Inherited}${y}])\\p{L}`];
    // Yerli harflerin arasında kalan ya da iki yerli harften sonra gelen küçük Latin harfi: yarım kalmış sözcük.
    const harf = `(?=[\\p{L}\\p{M}])[${y}]`;
    if (y && !/^(ja|zh|th)/.test(dil)) kurallar.push(`${harf}[a-zà-ɏ]+${harf}`, `${harf}${harf}[a-zà-ɏ]`);
    return new RegExp(kurallar.join("|"), "u");
  };
  const bozuk: string[] = [];
  for (const dosyalar of [
    import.meta.glob("../src/diller/*.json", { eager: true, import: "default" }),
    import.meta.glob("../../web/diller/*/*.json", { eager: true, import: "default" }),
  ])
    for (const [yol, k] of Object.entries(dosyalar)) {
      const dil = dilKodu(yol);
      if (dil === "kaynak") continue;
      const kural = bozukMu(dil);
      const gez = (x: unknown, yer: string) => {
        if (typeof x === "string") {
          if (kural.test(x)) bozuk.push(`${dil}${yer} → ${x}`);
        } else if (x && typeof x === "object") for (const [a, v] of Object.entries(x)) gez(v, `${yer}.${a}`);
      };
      gez(k, "");
    }
  expect(bozuk).toEqual([]);
});

it("iPhone izin yazıları sözlüklerle aynı (değilse: node araclar/izinler.mjs)", () => {
  const strings = import.meta.glob<string>("../../store-kit/ios/App/App/*.lproj/InfoPlist.strings", { eager: true, query: "?raw", import: "default" });
  const farkli: string[] = [];
  for (const [yol, s] of Object.entries(import.meta.glob<Record<string, string>>("../src/diller/*.json", { eager: true, import: "default" }))) {
    const dil = dilKodu(yol);
    if (dil === "kaynak") continue;
    const dosya = strings[`../../store-kit/ios/App/App/${dil === "zh" ? "zh-Hans" : dil}.lproj/InfoPlist.strings`] ?? "";
    for (const [anahtar, tr] of Object.entries(izinMetinleri()))
      if (!dosya.includes(`"${anahtar}" = ${JSON.stringify((s[tr] ?? "").trim())};`)) farkli.push(`${dil}: ${anahtar}`);
  }
  expect(farkli).toEqual([]);
});
