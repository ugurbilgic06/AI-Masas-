import { describe, expect, it } from "vitest";
import { okunusaUydur, rehbereUydur, REHBER_ADLARI } from "../src/dil/ekler";
import { REHBERLER } from "../src/okuma/rehberler";

type Sozluk = Record<string, string | Record<string, string>>;
const SOZLUKLER = Object.entries(
  import.meta.glob<Sozluk>(["../src/diller/*.json", "!../src/diller/kaynak.json"], { eager: true, import: "default" }),
).map(([yol, sozluk]) => [yol.replace(/^.*\/|\.json$/g, ""), sozluk] as const);
const KAYNAKLAR = Object.values(import.meta.glob<string>(["../src/**/*.svelte", "../src/**/*.ts"], { eager: true, query: "?raw", import: "default" }));
const metinler = (v: string | Record<string, string>) => (typeof v === "string" ? [v] : Object.values(v));

/** Sözlükteki bütün metinlerde işe bakar, uymayanları "dil: metin" diye döker. */
function uymayan(bak: (metin: string, dil: string, sozluk: Sozluk) => boolean): string[] {
  return SOZLUKLER.flatMap(([dil, s]) => Object.values(s).flatMap(metinler).filter((m) => bak(m, dil, s)).map((m) => `${dil}: ${m}`));
}

describe("rehberin adına uyan cümleler", () => {
  it("adlar rehber listesiyle aynı sırada", () => {
    expect([...REHBER_ADLARI]).toEqual(REHBERLER.map((r) => r.ad));
  });

  it("ikili seçenek erkek | kadın, üçlü seçenek Selene | Orion | Nova", () => {
    expect(rehbereUydur("{0} [מקשיב|מקשיבה]", ["Orion"])).toBe("{0} מקשיב");
    expect(rehbereUydur("{0} [מקשיב|מקשיבה]", ["Nova"])).toBe("{0} מקשיבה");
    expect(rehbereUydur("{0}'[nin|un|nın] notu", ["Orion"])).toBe("{0}'un notu");
    expect(rehbereUydur("{0} min z {1}[Selene|Orionem|Novą]", [3, "Orion"])).toBe("{0} min z Orionem");
    expect(rehbereUydur("[tek]", ["Nova"])).toBe("[tek]");
  });

  it("seçenekli her cümleye ekranda rehberin adı veriliyor", () => {
    const anahtarlar = new Set(SOZLUKLER.flatMap(([, s]) => Object.keys(s).filter((k) => metinler(s[k]).some((m) => m.includes("[")))));
    expect(anahtarlar.size).toBeGreaterThan(20);
    const adsiz = [...anahtarlar].filter((k) => {
      const cagrilar = KAYNAKLAR.flatMap((m) => m.split(`t(${JSON.stringify(k)}`).slice(1).map((x) => x.slice(0, x.indexOf(")"))));
      return !cagrilar.length || !cagrilar.every((c) => c.includes("rehber.ad"));
    });
    expect(adsiz).toEqual([]);
  });

  it("seçenekler iki ya da üç; adın yerine geçen üçlü sırayla Selene, Orion, Nova", () => {
    const bozuk = uymayan((m) =>
      [...m.matchAll(/(\{\d\})?\[([^[\]]*)\]/g)].some(([, yer, ic]) => {
        const x = ic.split("|");
        return x.length === 2 ? false : x.length !== 3 || (!!yer && x.some((a, i) => !a.startsWith(REHBER_ADLARI[i].slice(0, 3))));
      }),
    );
    expect(bozuk).toEqual([]);
  });
});

describe("okunuşa uyan ekler", () => {
  it.each([
    ["tr", "Ayşe'(n)in, Oğuz'(n)in, Gül'(n)in, Ali'(n)in, Kasım'(n)in", "Ayşe'nin, Oğuz'un, Gül'ün, Ali'nin, Kasım'ın"],
    ["az", "Aygün(n)in, Leyla(n)in, Elçin(n)in", "Aygünün, Leylanın, Elçinin"],
    ["ko", "Selene이(가) Orion이(가) 토성이(가) 지우이(가)", "Selene가 Orion이 토성이 지우가"],
    ["ko", "물(으)로 산(으)로 나무(으)로 3과(와) 9과(와) 화성을(를) 달이에요(예요)", "물로 산으로 나무로 3과 9와 화성을 달이에요"],
    ["hu", "a(z) Nap, a(z) Uránusz, a(z) 1, a(z) 10, a(z) 5, a(z) 1000, a(z) X, A(z) „Ikrek”", "a Nap, az Uránusz, az 1, a 10, az 5, az 1000, az X, Az „Ikrek”"],
    ["fr", "l'accord d(e) Orion, d(e) Selene, d(e) Élise, d(e) « Alix »", "l'accord d'Orion, de Selene, d'Élise, d'« Alix »"],
    ["ca", "la nota d(e) Orion i d(e) Nova; el 1 d'abril, el 8 d'abril, El 11 de maig, el 12", "la nota d'Orion i de Nova; l'1 d'abril, el 8 d'abril, L'11 de maig, el 12"],
    ["it", "il 8 aprile, Dal 11 maggio al 8 giugno, il 18 luglio, il 1º agosto, il 80", "l'8 aprile, Dall'11 maggio all'8 giugno, il 18 luglio, il 1º agosto, il 80"],
    ["bg", "в(ъв) Варна, в(ъв) Фиджи, в(ъв) София, В(ъв) Везни", "във Варна, във Фиджи, в София, Във Везни"],
    ["hy", "Աննա-ի, Արամ-ի, Nova-ը, Orion-ը", "Աննայի, Արամի, Nova-ն, Orion-ը"],
    ["ka", "ანა-ის, გიორგი-ის, Nova-ის, Orion-ის, Selene-თან", "ანას, გიორგის, Nova-ს, Orion-ის, Selene-სთან"],
    ["pl", "a(z) d(e) (le) Marta", "a(z) d(e) (le) Marta"],
  ])("%s: %s", (dil, girdi, beklenen) => {
    expect(okunusaUydur(girdi, dil)).toBe(beklenen);
  });

  it("okunuşu bilinmeyen ada Korecede iki biçim birden yazılır", () => {
    expect(okunusaUydur("Ольга이(가)", "ko")).toBe("Ольга이(가)");
  });

  it("Korece metinde yer tutucuya bitişen ek iki biçimiyle yazılır", () => {
    const tek = uymayan((m, dil) => dil === "ko" && /\{\d\}[^\p{L}\p{N}\s(]*(?:이|가|을|를|은|는|과|와|으로|로|이에요|예요)(?![\p{L}(])/u.test(m));
    expect(tek).toEqual([]);
  });
});

describe("gök adlarının harfitarifi", () => {
  it.each([
    ["fr", "(Le) Soleil, de (le) Soleil, de (le) Lune, à (le) Ascendant, de (le) Vénus", "Le Soleil, du Soleil, de la Lune, à l'Ascendant, de Vénus"],
    ["it", "(Il) Luna, a (il) Luna, di (il) Sole, da (il) Ascendente, a (il) Marte", "La Luna, alla Luna, del Sole, dall'Ascendente, a Marte"],
    ["es", "(El) Luna, a (el) Sol, de (el) Luna, de (el) Medio Cielo, a (el) Marte", "La Luna, al Sol, de la Luna, del Medio Cielo, a Marte"],
    ["pt", "(O) Lua, de (o) Lua, por (o) Sol, de (o) Saturno", "A Lua, da Lua, pelo Sol, de Saturno"],
    ["ca", "(El) Lluna, a (el) Sol, de (el) Ascendent, a (el) Mart", "La Lluna, al Sol, de l'Ascendent, a Mart"],
    ["de", "(Der) Sonne, (Der) Mars, von (dem) Mond, für (den) Aszendent, mit (dem) Sonne", "Die Sonne, Mars, vom Mond, für den Aszendenten, mit der Sonne"],
    ["nl", "(De) Zon, (de) Maan, (de) Mars", "De Zon, de Maan, Mars"],
    ["el", "(Ο) Σελήνη, (ο) Άρης, (ο) Μεσουράνημα", "Η Σελήνη, ο Άρης, το Μεσουράνημα"],
    ["ro", "(-ul) Soare, (-ul) Ascendent, (-ul) Venus", "Soarele, Ascendentul, Venus"],
    ["bg", "(-ът) Луна, (-ът) Асцендент, (-ът) Марс", "Луната, Асцендентът, Марс"],
    ["mk", "(-от) Сонце, (-от) Марс", "Сонцето, Марс"],
  ])("%s: %s", (dil, girdi, beklenen) => {
    expect(okunusaUydur(girdi, dil)).toBe(beklenen);
  });

  // Tablodaki ad sözlüktekinden ayrılırsa harfitarif sessizce düşer: "de Soleil".
  it("işaret kullanan her dilde Güneş, Ay ve Yükselen harfitarif alır", () => {
    const isaretler = SOZLUKLER.flatMap(([dil, s]) =>
      [...new Set(Object.values(s).flatMap(metinler).flatMap((m) => [...m.matchAll(/\((-?\p{L}+)\) \{\d\}/gu)].map((x) => x[1])))]
        .filter((i) => !["z", "e", "ъв"].includes(i) && dil !== "ko")
        .map((i) => ({ dil, s, i })),
    );
    expect(new Set(isaretler.map((x) => x.dil)).size).toBe(14);
    const alinmayan = isaretler.flatMap(({ dil, s, i }) => {
      // İskandinav dillerinde Güneş ve Ay, Rumencede Ay sözlükte zaten belirli biçimde ("Solen", "Luna").
      const adlar = ["sv", "da", "nb"].includes(dil) ? ["Ascendant"] : dil === "ro" ? ["Sun", "Ascendant"] : ["Sun", "Moon", "Ascendant"];
      return adlar.filter((a) => okunusaUydur(`(${i}) ${s[a]}`, dil).toLowerCase() === String(s[a]).toLowerCase()).map((a) => `${dil} (${i}) ${s[a]}`);
    });
    expect(alinmayan).toEqual([]);
  });

  it("cümle dolunca işaret kalmaz", () => {
    const kalan = SOZLUKLER.flatMap(([dil, s]) => {
      const adlar = [s.Sun, s.Moon, s.Ascendant, s.Midheaven, s.Mars, ...REHBER_ADLARI, "Emma", 11].map(String);
      return Object.values(s).flatMap(metinler).flatMap((m) =>
        /\{\d\}/.test(m) && /[([]/.test(m)
          ? adlar
              .map((ad) => okunusaUydur(rehbereUydur(m, [ad]).replace(/\{\d\}/g, ad), dil))
              .filter((x) => /\((?:le|il|el|de|der|den|dem|ο|-\p{L}+|n|z|e|ъв|가|를|는|와|으|예요)\)|\[[^\]]*\|/iu.test(x))
              .map((x) => `${dil}: ${x}`)
          : [],
      );
    });
    expect(kalan).toEqual([]);
  });
});

it("her dilin tek bir tırnağı var", () => {
  const TIRNAK: Record<string, string> = {
    "“”": "az fil hi id nl pt sq th tr",
    "„”": "bs hr hu lv pl ro",
    "„“": "bg cs de et ka lt mk sk sr",
    "«»": "ca da el es fr hy it kk nb ru sl uk",
    "”": "fi sv",
    '"': "he",
    "「」": "ja zh-Hant",
    "‘’“”": "ko",
  };
  const izinli = Object.fromEntries(Object.entries(TIRNAK).flatMap(([im, diller]) => diller.split(" ").map((d) => [d, im])));
  expect(Object.keys(izinli).sort()).toEqual(SOZLUKLER.map(([d]) => d).sort());
  expect(uymayan((m, dil) => [...m].some((h) => '"“”„«»「」『』‘‚'.includes(h) && !izinli[dil].includes(h)))).toEqual([]);
});
