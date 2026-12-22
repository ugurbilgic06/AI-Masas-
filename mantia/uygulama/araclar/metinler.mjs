// Arayüz metinleri: Svelte biçimlerindeki Türkçe yazıları t("...") çağrısına çevirir (--yaz) ve bütün t("...")
// anahtarlarını src/diller/kaynak.json'a toplar (çeviri işinin kaynağı). Çalıştırma: node araclar/metinler.mjs [--yaz]
import { parse } from "svelte/compiler";
import ts from "typescript";
import { readFileSync, writeFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, dirname } from "node:path";

const KOK = new URL("..", import.meta.url).pathname;
const SRC = join(KOK, "src");
const yaz = process.argv.includes("--yaz");
const harf = /[A-Za-zÇĞİÖŞÜçğıöşü]/;
const OZNITELIK = new Set(["aria-label", "placeholder", "alt", "title", "aria-valuetext", "aria-roledescription"]);
const BILESEN_OZNITELIK = new Set(["baslik", "aciklama", "metin", "etiket", "yazi", "ipucu"]);

function dosyalar(d, uzanti) {
  const sonuc = [];
  for (const ad of readdirSync(d)) {
    const y = join(d, ad);
    if (statSync(y).isDirectory()) {
      if (ad !== "diller") sonuc.push(...dosyalar(y, uzanti));
    } else if (uzanti.some((u) => ad.endsWith(u)) && !ad.endsWith(".d.ts")) sonuc.push(y);
  }
  return sonuc;
}
/** Tek başına anlaşılmayan kısa metinler: çevirmene giden not. */
const IPUCU = {
  "At first glance": "small heading above the first words of the guide's reading",
  "One last thing": "small heading above the closing words of the guide's reading",
  "Read it all": "button that unfolds the full text of the reading",
  "Show less": "button that folds the text again",
  "Your chart in words": "section heading: a short written portrait of the person's birth chart",
  "Open all five chapters": "button; the chapters of the written portrait",
  "Expression": "numerology: name of the number worked out from all the letters of the full birth name (the 'Expression number')",
  "Soul Urge": "numerology: name of the number worked out from the vowels of the full birth name (the 'Soul Urge number')",
  "Personality": "numerology: name of the number worked out from the consonants of the full birth name (the 'Personality number'), not a person's character",
  "timer": "default name of a countdown the guide has started, used inside a sentence",
  "Personal month": "numerology: number of the current month in the person's cycle",
  "Personal day": "numerology: number of the current day in the person's cycle",
  "{0} is studying your palm": "status line while the guide ({0} is a name) looks closely at the palm photo",
  "{0} is studying your cards": "status line while the guide ({0} is a name) looks closely at the person's tarot cards",
  "{0} is studying your hexagram": "status line while the guide ({0} is a name) looks closely at the person's I Ching hexagram",
  "{0} is studying your cup": "status line while the guide ({0} is a name) looks closely at the photo of the person's coffee or tea cup",
  "Other hand": "button that shows the guide the person's other hand (palm reading); a noun phrase, no verb",
  "Saucer": "button that shows the guide the saucer of the coffee cup; a noun, no verb",
  "Your cup": "heading over two choices: the coffee or tea cup is ready to be read, or the person prepares it together with the guide",
  "It's ready to read": "first choice under 'Your cup': the cup has been drunk, turned over and cooled, so the grounds or leaves can be read",
  "Prepare it with my guide": "second choice under 'Your cup', in the person's own voice: I prepare the cup during the live reading with my guide's help",
  "Your cup photo": "spoken description of the photo of the person's coffee or tea cup",
  "Keep the inside of the cup facing the camera": "shown during the 3 second countdown before the photo, so they hold the cup with its opening towards the lens; short",
  "Hold the cup so the camera looks right into it. The photo takes itself, or tap {0}.": "{0} is the name of a button on the screen, not a number; quotation marks around it are fine",
  "Drink up, turn the cup over on its saucer and let it rest. When it's ready, hold it up and tap {0}.": "coffee or tea cup reading; {0} is the name of a button on the screen, not a number; quotation marks around it are fine",
  "Your guide turns the cards over one by one. Cut in whenever you like.": "tarot; 'cut in' means the person may interrupt the guide while they talk",
  "All the cards together": "tarot: label of the part of the reading that is about all the drawn cards at once",
  "Line {0}": "I Ching: label of one line of the hexagram; {0} is its number from 1 (bottom) to 6, not a count",
  "All our guides are busy right now.": "heading after a live reading couldn't start because too many people are reading at the same moment; guides = the app's voice advisors",
  "Live readings are very busy right now. Please try again in a few minutes.": "shown under that heading; not the person's internet connection, simply too many readings at once",
  "Face-down card": "spoken description of a tarot card that lies face down",
  "{0} is studying your chart": "status line while the guide ({0} is a name) looks closely at the birth chart",
  "{0} is working through your numbers": "status line while the guide ({0} is a name) looks closely at the numerology numbers",
  ...Object.fromEntries(["red", "yellow", "pink", "green", "grey", "orange", "purple"].map((x) => [x, "a colour (the lucky colour of the day of birth)"])),
};
/** src/icerik/sozler.ts'teki sözlerin üslubu ve listelerin ne olduğu: çevirmene giden not, listenin adına göre. */
const USLUP = "a witty old friend talking to the reader. Don't translate word for word: say it the way a funny native speaker would, keep the concrete picture, the joke and roughly the length. Don't reveal the reader's gender. No advice, no praise";
const SOZ_NOTU = {
  UCLU: USLUP,
  GEZEGEN_BURC: USLUP,
  NAKSATRA: `${USLUP}. The words before the colon are the title of a lunar mansion`,
  SAYI: `${USLUP}. The words before the colon name a numerology type`,
  HAYVAN: `${USLUP}. About people born in this Chinese zodiac year`,
  GUN_USTASI: `${USLUP}. A short title with 'The …' is the image of a BaZi day master, just translate it`,
  DOKUZ_YILDIZ: `${USLUP}. A two-word title such as 'White Water' is the name of a Nine Star Ki star, just translate it`,
  MAYA: USLUP,
  KELT: USLUP,
  GUN: `${USLUP}. About the reader's day today`,
  EVRE: "witty, concrete remark about what the Moon phase in the sky feels like for everyone; not advice. Say it the way a funny native speaker would",
  AY_BURCU: "witty, concrete remark about how everybody behaves while the Moon is in this sign; not advice. Say it the way a funny native speaker would",
  GERI: "witty, concrete remark about what happens to everybody while this planet is retrograde; not advice. Say it the way a funny native speaker would",
  ACI_SOZU: "they = two planets in the reader's birth chart that form an aspect; warm and short, no full stop",
  UCLU_ROL: "short label under the zodiac sign: what the Sun, Moon or rising sign stands for in the reader (what drives them / what calms them / what others notice first); no full stop",
  CIN_ELEMENT: "completes the sentence '{element} adds …', e.g. 'Fire adds volume, jokes and too many candles.'; witty, lower case, no full stop",
  SAYI_TIPI: "name of a numerology type; a person, gender-neutral if the language allows it",
};
const sade = (s) => s.replace(/\s+/g, " ").trim();
const ifade = (kod, n) => kod.slice(n.expression.start, n.expression.end);

function svelteCevir(yol) {
  const kod = readFileSync(yol, "utf8");
  const ast = parse(kod, { modern: true });
  const degisim = [];
  const kenar = [];
  const ziyaret = (nodes, svgIci) => {
    let dizi = [];
    const bitir = () => {
      const d = dizi;
      dizi = [];
      if (!d.some((n) => n.type === "Text" && harf.test(n.data))) return;
      if (d.some((n) => n.type === "ExpressionTag" && /\bt\(/.test(ifade(kod, n)))) return;
      const args = [];
      let anahtar = "";
      for (const n of d) {
        if (n.type === "Text") anahtar += n.data;
        else {
          anahtar += `{${args.length}}`;
          args.push(ifade(kod, n));
        }
      }
      const bas = d[0].type === "Text" ? d[0].data.match(/^\s*/)[0] : "";
      const son = d.at(-1).type === "Text" ? d.at(-1).data.match(/\s*$/)[0] : "";
      const k = sade(anahtar);
      const arg = args.length ? ", " + args.join(", ") : "";
      degisim.push({ bas: d[0].start, son: d.at(-1).end, yeni: `${bas ? " " : ""}{t(${JSON.stringify(k)}${arg})}${son ? " " : ""}` });
    };
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      if (n.type === "Text" || n.type === "ExpressionTag") {
        if (!svgIci) dizi.push(n);
        continue;
      }
      // Satır içi öğe metni böler: çeviride bağlam kaybolabilir, rapora yazılır.
      if (dizi.some((x) => x.type === "Text" && harf.test(x.data)) && ["strong", "em", "b", "i", "small", "span", "a", "br", "mark"].includes(n.name)) kenar.push(`${relative(KOK, yol)}: <${n.name}> metni bölüyor: "${sade(dizi.map((x) => (x.type === "Text" ? x.data : "{…}")).join("")).slice(0, 60)}"`);
      bitir();
      gez(n, svgIci || n.name === "svg");
    }
    bitir();
  };
  const gez = (n, svgIci) => {
    if (!n || typeof n !== "object") return;
    // Marka yazısı (Sofrat<span>o</span>) çevrilmez.
    if (n.attributes?.some((a) => a.type === "Attribute" && a.name === "class" && Array.isArray(a.value) && a.value.some((v) => v.type === "Text" && /\bmarka\b/.test(v.data)))) return;
    if (n.attributes) {
      for (const a of n.attributes) {
        if (a.type !== "Attribute" || !Array.isArray(a.value)) continue;
        const izinli = OZNITELIK.has(a.name) || (n.type === "Component" && BILESEN_OZNITELIK.has(a.name));
        if (!izinli || !a.value.some((v) => v.type === "Text" && harf.test(v.data))) continue;
        const args = [];
        let anahtar = "";
        for (const v of a.value) {
          if (v.type === "Text") anahtar += v.data;
          else {
            anahtar += `{${args.length}}`;
            args.push(ifade(kod, v));
          }
        }
        degisim.push({ bas: a.start, son: a.end, yeni: `${a.name}={t(${JSON.stringify(sade(anahtar))}${args.length ? ", " + args.join(", ") : ""})}` });
      }
    }
    for (const k of ["fragment", "consequent", "alternate", "body", "fallback", "pending", "then", "catch"]) if (n[k]?.nodes) ziyaret(n[k].nodes, svgIci);
  };
  ziyaret(ast.fragment.nodes, false);
  if (!degisim.length) return { degisti: false, kenar };
  let yeni = kod;
  for (const d of degisim.sort((a, b) => b.bas - a.bas)) yeni = yeni.slice(0, d.bas) + d.yeni + yeni.slice(d.son);
  yeni = iceAktar(yeni, yol);
  if (yaz) writeFileSync(yol, yeni);
  return { degisti: true, sayi: degisim.length, kenar };
}

// t'yi içe aktarır (yoksa). Svelte'de örnek <script>'e, .ts'de dosyanın başına.
function iceAktar(kod, yol) {
  if (/import \{[^}]*\bt\b[^}]*\} from "[^"]*dil\/dil"/.test(kod)) return kod;
  let r = relative(dirname(yol), join(SRC, "dil", "dil")).replaceAll("\\", "/");
  if (!r.startsWith(".")) r = "./" + r;
  const satir = `import { t } from "${r}";`;
  if (yol.endsWith(".ts")) return satir + "\n" + kod;
  const m = kod.match(/<script(?![^>]*context=)(?![^>]*module)[^>]*>\n?/);
  if (m) return kod.slice(0, m.index + m[0].length) + "  " + satir + "\n" + kod.slice(m.index + m[0].length);
  return `<script lang="ts">\n  ${satir}\n</script>\n\n` + kod;
}

// Bütün t("...") anahtarlarını (ilk argüman düz yazı) ve yer tutucu ipuçlarını toplar.
function anahtarlar() {
  const harita = new Map();
  const ekle = (k, not, yer) => {
    const x = harita.get(k) ?? { k, yer: new Set(), not: new Set() };
    x.yer.add(yer);
    if (not) x.not.add(not);
    harita.set(k, x);
  };
  const tara = (kod, yer, bas = 0) => {
    const kaynak = ts.createSourceFile("x.ts", kod, ts.ScriptTarget.ES2022, true);
    const gez = (n) => {
      if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && ["t", "tb", "m", "tn"].includes(n.expression.text) && n.arguments.length && ts.isStringLiteralLike(n.arguments[0])) {
        const ipucu = n.arguments.slice(1).map((a, i) => `{${i}} = ${a.getText(kaynak).replace(/\s+/g, " ").slice(0, 40)}`).join("; ");
        ekle(n.arguments[0].text, ipucu, yer);
      }
      ts.forEachChild(n, gez);
    };
    gez(kaynak);
  };
  for (const f of dosyalar(SRC, [".ts", ".svelte"])) {
    if (f.endsWith("/dil/dil.ts")) continue;
    const kod = readFileSync(f, "utf8");
    const yer = relative(SRC, f);
    if (f.endsWith(".ts")) tara(kod, yer);
    else {
      // Svelte ağacı betikleri ve biçimdeki her ifadeyi ESTree olarak taşır: t("...") ve m("...") çağrılarını doğrudan bulur.
      const gez = (n) => {
        if (!n || typeof n !== "object") return;
        if (Array.isArray(n)) return n.forEach(gez);
        const a0 = n.arguments?.[0];
        if (n.type === "CallExpression" && n.callee?.type === "Identifier" && ["t", "tb", "m", "tn"].includes(n.callee.name) && a0?.type === "Literal" && typeof a0.value === "string") {
          const ipucu = n.arguments.slice(1).map((a, i) => `{${i}} = ${kod.slice(a.start, a.end).replace(/\s+/g, " ").slice(0, 40)}`).join("; ");
          ekle(a0.value, ipucu, yer);
        }
        for (const k of Object.keys(n)) if (k !== "metadata" && k !== "parent") gez(n[k]);
      };
      gez(parse(kod, { modern: true }));
    }
  }
  // Sabit değer listeleri: src/icerik altındaki .ts dosyaları ve ilk satırında "// metinler: değerler" yazan
  // dosyalar (tarot ve I Ching adları). Ekran bunları t(DEGER[x]) diye çevirir; anahtar ya da içe aktarma
  // yolu olmayan, harfle (ya da "{0} " ile) başlayan ve boşluk ya da büyük harf içeren her düz yazı alınır.
  const listeAdi = (n) => {
    let p = n;
    while (p && !ts.isVariableDeclaration(p)) p = p.parent;
    return p?.name.getText() ?? "";
  };
  for (const f of dosyalar(SRC, [".ts"])) {
    const kod = readFileSync(f, "utf8");
    if (!f.includes(`${"/"}icerik${"/"}`) && !kod.startsWith("// metinler: değerler")) continue;
    const kaynak = ts.createSourceFile("x.ts", kod, ts.ScriptTarget.ES2022, true);
    const yer = relative(SRC, f);
    const gez = (n) => {
      if (ts.isImportDeclaration(n) || ts.isExportDeclaration(n) || ts.isThrowStatement(n)) return;
      if (ts.isStringLiteralLike(n)) {
        const p = n.parent;
        const anahtarMi = p && (ts.isPropertyAssignment(p) || ts.isPropertySignature(p)) && p.name === n;
        const tipMi = p && ts.isLiteralTypeNode(p);
        const elemanMi = p && ts.isElementAccessExpression(p) && p.argumentExpression === n;
        const s = n.text;
        if (!anahtarMi && !tipMi && !elemanMi && /^(?:\{0\} )?[\p{L}“]/u.test(s) && /[ A-Z']/.test(s) && !/^(?:[a-z-]+|AC|MC)$/.test(s)) ekle(s, (yer === "icerik/sozler.ts" && SOZ_NOTU[listeAdi(n)]) || "sabit değer", yer);
      }
      ts.forEachChild(n, gez);
    };
    gez(kaynak);
  }
  // Sunucunun kullanıcıya gönderdiği iletiler (neden: "...", canliReddet(kod, "..."), bitir(kod, "...")): uygulama ekranda
  // t(neden) ile çevirir.
  const sunucu = ts.createSourceFile("worker.js", readFileSync(join(KOK, "..", "sunucu", "worker.js"), "utf8"), ts.ScriptTarget.ES2022, true);
  const sGez = (n) => {
    const topla = (x) => {
      if (ts.isStringLiteral(x) && /^[A-ZÇĞİÖŞÜ]/.test(x.text) && !/OpenRouter|Yönetim|websocket/i.test(x.text)) ekle(x.text, "sunucu iletisi", "sunucu/worker.js");
      ts.forEachChild(x, topla);
    };
    if (ts.isPropertyAssignment(n) && ts.isIdentifier(n.name) && n.name.text === "neden") topla(n.initializer);
    if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && ["canliReddet", "bitir"].includes(n.expression.text) && n.arguments[1]) topla(n.arguments[1]);
    ts.forEachChild(n, sGez);
  };
  sGez(sunucu);
  return [...harita.values()]
    .sort((a, b) => (a.k < b.k ? -1 : 1))
    .map((x) => {
      const not = [...x.not].join(" | ");
      const yer = [...x.yer].slice(0, 3).join(", ");
      return { k: x.k, n: [IPUCU[x.k], not, `ekran: ${yer}`].filter(Boolean).join(" · ") };
    });
}

let toplam = 0;
const kenarlar = [];
for (const f of dosyalar(SRC, [".svelte"])) {
  const s = svelteCevir(f);
  if (s.degisti) {
    toplam += s.sayi;
    console.log(String(s.sayi).padStart(4), relative(KOK, f));
  }
  kenarlar.push(...s.kenar);
}
if (kenarlar.length) console.log("\nSatır içi öğeyle bölünen metinler:\n" + kenarlar.join("\n"));
console.log(`\n${toplam} değişiklik${yaz ? " yazıldı" : " (deneme; yazmak için --yaz)"}`);
const metinler = anahtarlar();
writeFileSync(join(SRC, "diller", "kaynak.json"), JSON.stringify({ aciklama: "Arayüzün Türkçe kaynak metinleri (araclar/metinler.mjs üretir; elle düzenleme).", metinler }, null, 1) + "\n");
console.log(metinler.length, "anahtar src/diller/kaynak.json'a yazıldı");
