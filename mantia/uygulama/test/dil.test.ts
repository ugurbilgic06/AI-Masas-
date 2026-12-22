import { afterEach, describe, expect, it } from "vitest";
import { DILLER, dilEslestir, dilKur, t, tb, yerel } from "../src/dil/dil";

afterEach(() => dilKur("en", {}));

describe("dil", () => {
  it("cihaz dilini eşler", () => {
    expect(dilEslestir("en-US")).toBe("en");
    expect(dilEslestir("pt_BR")).toBe("pt");
    expect(dilEslestir("zh-TW")).toBe("zh-Hant");
    expect(dilEslestir("zh-Hans-CN")).toBeNull();
    expect(dilEslestir("iw")).toBe("he");
    expect(dilEslestir("no")).toBe("nb");
    expect(dilEslestir("tr-TR")).toBe("tr");
    expect(dilEslestir("az-Latn-AZ")).toBe("az");
    expect(dilEslestir("kk-KZ")).toBe("kk");
    expect(dilEslestir("xx")).toBeNull();
  });

  it("İngilizcede kaynağı yer tutucularla yazar", () => {
    expect(t("{0} minutes left", 3)).toBe("3 minutes left");
  });

  it("sözlükten çevirir, çoğulu ilk argümana göre seçer, eksik anahtarda İngilizce kalır", () => {
    dilKur("de", { "Start a reading": "Lesung beginnen", "{0} minutes": { one: "{0} Minute", other: "{0} Minuten" } });
    expect(yerel()).toBe("de");
    expect(t("Start a reading")).toBe("Lesung beginnen");
    expect(t("{0} minutes", 1)).toBe("1 Minute");
    expect(t("{0} minutes", 5)).toBe("5 Minuten");
    expect(t("Unknown")).toBe("Unknown");
  });

  it("sözlüklerde yer tutucular kaynakla uyuşur (çoğul nesne yalnız {0} varsa)", () => {
    // Sunucudaki ceviriGecerli ile aynı kural: "1 reading" → {"one":"{0} Lesung"} ekranda "{0}" yazdırır.
    const kaynak = (Object.values(import.meta.glob<{ metinler: { k: string }[] }>("../src/diller/kaynak.json", { eager: true, import: "default" }))[0]?.metinler ?? []).map((m) => m.k);
    const sozlukler = import.meta.glob<Record<string, unknown>>(["../src/diller/*.json", "!../src/diller/kaynak.json"], { eager: true, import: "default" });
    expect(kaynak.length).toBeGreaterThan(1000);
    expect(Object.keys(sozlukler).length).toBeGreaterThan(40);
    const bozuk: string[] = [];
    for (const [ad, sozluk] of Object.entries(sozlukler)) {
      for (const k of kaynak) {
        const v = sozluk[k];
        if (v == null) continue;
        const yt = new Set(k.match(/\{\d+\}/g) ?? []);
        const fazlaYok = (x: string) => (x.match(/\{\d+\}/g) ?? []).every((y) => yt.has(y));
        const iyi =
          typeof v === "string"
            ? !!v.trim() && fazlaYok(v) && [...yt].every((y) => v.includes(y))
            : !!v && typeof v === "object" && yt.has("{0}") && Object.values(v).every((x) => typeof x === "string" && !!x.trim() && fazlaYok(x));
        if (!iyi) bozuk.push(`${ad}: ${k}`);
      }
    }
    expect(bozuk).toEqual([]);
  });

  it("sunucunun DEFTER tablosu sözlüklerdeki \"Journal\" ile aynı (rehber sekmeyi ekrandaki adıyla söyler)", () => {
    const sunucu = Object.values(import.meta.glob<string>("../../sunucu/worker.js", { eager: true, query: "?raw", import: "default" }))[0] ?? "";
    const tablo = sunucu.match(/const DEFTER = \{([\s\S]*?)\n\};/)?.[1] ?? "";
    const defter = Object.fromEntries([...tablo.matchAll(/"?([\w-]+)"?: "([^"]+)"/g)].map((m) => [m[1], m[2]]));
    const sozlukler = import.meta.glob<Record<string, unknown>>(["../src/diller/*.json", "!../src/diller/kaynak.json"], { eager: true, import: "default" });
    const ekranda = Object.fromEntries(Object.entries(sozlukler).map(([ad, s]) => [ad.replace(/^.*\/|\.json$/g, ""), s["Journal"]]));
    expect(defter).toEqual(ekranda);
  });

  it("sözlüklerde dilin yazısına ait olmayan harf yok (sunucudaki ceviriYazisi ile aynı kural)", () => {
    // Çeviri modeli arada başka alfabeden harf katıyor ("Gl знания", "Vedik (C恍otiş)"). Latin her dilde serbest (Mantia, WhatsApp).
    const YAZI: Record<string, string> = {
      el: "Greek", bg: "Cyrillic", mk: "Cyrillic", uk: "Cyrillic", ru: "Cyrillic", kk: "Cyrillic", hy: "Armenian", ka: "Georgian",
      he: "Hebrew", hi: "Devanagari", th: "Thai", ja: "Han Hiragana Katakana", ko: "Hangul Han", "zh-Hant": "Han Bopomofo",
    };
    const sozlukler = import.meta.glob<Record<string, unknown>>(["../src/diller/*.json", "!../src/diller/kaynak.json"], { eager: true, import: "default" });
    const bozuk: string[] = [];
    for (const [ad, sozluk] of Object.entries(sozlukler)) {
      const dil = ad.replace(/^.*\/|\.json$/g, "");
      const yazi = YAZI[dil] ?? "";
      const izin = new RegExp(`[${["Latin", "Common", "Inherited", ...yazi.split(" ").filter(Boolean)].map((y) => `\\p{Script=${y}}`).join("")}]`, "u");
      const kelimeler = /^(Greek|Cyrillic|Armenian|Georgian)$/.test(yazi) ? `(?=\\p{L})\\p{Script=${yazi}}` : "";
      const karisik = kelimeler ? new RegExp(`\\p{Script=Latin}${kelimeler}|${kelimeler}\\p{Script=Latin}`, "u") : null;
      for (const [k, v] of Object.entries(sozluk)) {
        for (const x of typeof v === "string" ? [v] : Object.values(v as Record<string, string>)) {
          const yabanci = [...x.matchAll(/\p{L}/gu)].some(([h]) => !izin.test(h) && !k.includes(h));
          const turkce = dil !== "tr" && dil !== "az" && /[ığşİĞŞ]/.test(x) && !/[ığşİĞŞ]/.test(k);
          if (yabanci || turkce || karisik?.test(x)) bozuk.push(`${dil}: ${k} → ${x}`);
        }
      }
    }
    expect(bozuk).toEqual([]);
  });

  it("yardım yazısında adı geçen düğme, ekrandaki düğmeyle aynı adı taşır", () => {
    // "No deck? Choose “Draw for me”…", "Tap Continue to…": çeviri düğmeyi başka sözle anarsa kullanıcı aradığını bulamaz.
    const kaynak = (Object.values(import.meta.glob<{ metinler: { k: string }[] }>("../src/diller/kaynak.json", { eager: true, import: "default" }))[0]?.metinler ?? []).map((m) => m.k);
    const varolan = new Set(kaynak);
    const anilan = kaynak.flatMap((k) =>
      [...k.matchAll(/“([^”{}]+)”/g), ...k.matchAll(/\b[Tt]ap ([A-Z][\w' ]*?)(?= to |[.,]|$)/g)].map((m) => [k, m[1]!] as const).filter(([, ad]) => varolan.has(ad)),
    );
    expect(anilan.length).toBeGreaterThan(6);
    const sozlukler = import.meta.glob<Record<string, string>>(["../src/diller/*.json", "!../src/diller/kaynak.json"], { eager: true, import: "default" });
    const bozuk: string[] = [];
    for (const [dosya, s] of Object.entries(sozlukler)) {
      for (const [k, ad] of anilan) {
        if (s[k] && s[ad] && !s[k].toLowerCase().includes(s[ad].toLowerCase().replace(/[.…]+$/, ""))) bozuk.push(`${dosya}: "${s[ad]}" → ${s[k]}`);
      }
    }
    expect(bozuk).toEqual([]);
  });

  it("sözlükler okumaya ve rehbere tek ad verir: bırakılan sözcükler geri gelmez", () => {
    // Çeviri modeli aynı şeye her seferinde başka ad verebiliyor ("Reading", "Lesung", "Deutung"); falcılık çağrıştıran
    // sözcükler de danışman çerçevesine uymaz. Kullanılan adlar sözlükteki "Your reading", "Your guide" ve "Palm reading".
    const BIRAKILAN: Record<string, RegExp> = {
      az: /seans|rəhbər|baxım/i, bg: /четене|сесия|сеанс|консултац|гид(?!\p{L})/iu, bs: /čitanj|sesij|seans|proric/i,
      ca: /\bsessi|la teva guia/i, cs: /sezení|relac|seanc/i, da: /tydning|session|vejleder/i,
      de: /lesung|deutung|legung|sitzung|begleiter/i, el: /ερμηνεί|σύμβουλ/i, es: /\bsesi[oó]n|\b(el|del) guía/i,
      et: /sessioon|giid|ennustami(?!se)/i, fi: /luenta|istunto|kädestäennust/i, fil: /sesyon|interpretasyon/i,
      fr: /séance|session|consultation|voyance|interprétation/i, he: /סשן|פענוח|פירוש/, hi: /सत्र|पठन|भविष्यफल|मार्गदर्शक/,
      hr: /sesij|seans|proric/i, hu: /olvasás|kalauz|értelmezés/i, hy: /սեանս/i, it: /sessione|seduta|consulto|interpretazion/i,
      ja: /鑑定|セッション/, ka: /მკითხაობ/, kk: /болжау|гид(?!\p{L})/iu, ko: /세션|풀이/, lt: /sesij|seans|interpretacij|\bgid(as|o)\b/i,
      lv: /seans|sesij|interpretācij/i, mk: /толкувањ|сесиј|сеанс/i, nb: /tydning|direkteøkt|veileder|live-les/i,
      nl: /lezing|sessie|duiding|begeleider|live-reading/i, pl: /interpretacj|sesj|seans|wróż/i, pt: /sess[aã]o|interpretaç/i,
      ro: /interpretar|\bsesiun|ghicit/i, ru: /сесси|толковани|трактовк|гид(?!\p{L})/iu, sk: /sedeni|seans|relác/i,
      sl: /tolmačenj|seans/i, sq: /seanc|interpretim/i, sr: /čitanj|sesij|seans|proric/i, sv: /läsning|session|tydning/i,
      th: /การอ่าน|เซสชัน/, tr: /seans|falcı|kehanet/i, uk: /читанн|сесі|ворож|гаданн|трактуванн/i, "zh-Hant": /嚮導|占星師|導覽/,
    };
    const sozlukler = import.meta.glob<Record<string, unknown>>(["../src/diller/*.json", "!../src/diller/kaynak.json"], { eager: true, import: "default" });
    const bozuk: string[] = [];
    for (const [dosya, sozluk] of Object.entries(sozlukler)) {
      const dil = dosya.replace(/^.*\/|\.json$/g, "");
      for (const [k, v] of Object.entries(sozluk)) {
        for (const x of typeof v === "string" ? [v] : Object.values(v as Record<string, string>)) {
          if (BIRAKILAN[dil]?.test(x)) bozuk.push(`${dil}: ${k} → ${x}`);
        }
      }
    }
    expect(bozuk).toEqual([]);
  });

  it("doğum haritasının her dilde tek adı var", () => {
    // "Chart" için bir ekranda "kaart", ötekinde "horoscoop" yazılırsa kullanıcı iki ayrı şey sanır; tarot kartıyla da karışır.
    // Çince haritanın yerleşik adı (命式, 命盤, 명식) ayrı kalabilir.
    const HARITA: Record<string, RegExp> = {
      az: /xərit/i, bg: /карт/i, bs: /kart|karat/i, ca: /cart[ae]/i, cs: /horoskop/i, da: /horoskop/i, de: /horoskop/i,
      el: /χάρτ|χαρτ/i, es: /carta/i, et: /kaar[td]/i, fi: /kart/i, fil: /chart/i, fr: /thème/i, he: /מפ/, hi: /कुंडल/,
      hr: /kart|karat/i, hu: /képlet/i, hy: /քարտե/i, id: /bagan/i, it: /\btem[ai]\b/i, ja: /ホロスコープ|相性|星の重なり/, ka: /რუკ/,
      kk: /карта/i, ko: /차트|명식|천궁도/, lt: /horoskop/i, lv: /kar[tš]/i, mk: /карт/i, nb: /horoskop/i, nl: /horosco/i,
      pl: /kosmogram/i, pt: /mapa/i, ro: /h[aă]r[tț]/i, ru: /карт/i, sk: /horoskop/i, sl: /kart/i, sq: /hart/i, sr: /kart|karat/i,
      sv: /horoskop/i, th: /ดวงชะตา/, tr: /harita/i, uk: /карт/i, "zh-Hant": /星盤|合盤/,
    };
    const sozlukler = import.meta.glob<Record<string, string>>(["../src/diller/*.json", "!../src/diller/kaynak.json"], { eager: true, import: "default" });
    const bozuk: string[] = [];
    let bakilan = 0;
    for (const [dosya, s] of Object.entries(sozlukler)) {
      const dil = dosya.replace(/^.*\/|\.json$/g, "");
      for (const [k, v] of Object.entries(s)) {
        if (!/\bcharts?\b/i.test(k)) continue;
        bakilan++;
        if (!HARITA[dil]?.test(v)) bozuk.push(`${dil}: ${k} → ${v}`);
      }
    }
    expect(bakilan).toBeGreaterThan(1500);
    expect(bozuk).toEqual([]);
  });

  it("her sözlüğün dil listesinde yeri var (yoksa seçilemez, cihaz dili de eşleşmez)", () => {
    const kodlar = new Set<string>(DILLER.map((d) => d.kod));
    const sozlukler = Object.keys(import.meta.glob(["../src/diller/*.json", "!../src/diller/kaynak.json"])).map((y) => y.replace(/^.*\/|\.json$/g, ""));
    expect(sozlukler.length).toBeGreaterThan(40);
    expect(sozlukler.filter((k) => !kodlar.has(k))).toEqual([]);
  });

  it("tb yalnız <b> bırakır", () => {
    dilKur("de", { "I give <b>consent</b>": "Ich gebe <b>Zustimmung</b><img src=x onerror=alert(1)>" });
    expect(tb("I give <b>consent</b>")).toBe("Ich gebe <b>Zustimmung</b>&lt;img src=x onerror=alert(1)&gt;");
  });
});
