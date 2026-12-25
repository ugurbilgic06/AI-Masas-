// Koda gömülü, sözlüğe girmemiş Türkçe yazıları arar: t(), tb(), tn(), m(), cevir() dışında kalan yazılar.
// Kullanım: node ceviri-denetim/gomulu.mjs   (aday listesi; hangisinin kullanıcıya göründüğüne GOMULU.md'de elle bakıldı)
import { createRequire } from "node:module";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { KOK } from "./ortak.mjs";

const iste = createRequire(join(KOK, "sofrato/uygulama/package.json"));
const ts = iste("typescript");
const { parse } = iste("svelte/compiler");

const CEVIREN = new Set(["t", "tb", "tn", "m", "cevir", "kalin"]);
const TURKCE = /[ğışöüçĞİŞÖÜÇ]|\b(ve|bir|bu|için|ile|hoca|ders|adım|tarif|proje|dakika|saat|sonra|tekrar|dene|kapat|devam|evet|tamam)\b/i;
const yazi = (s) => /\p{L}{2,}/u.test(s) && TURKCE.test(s) && /\s|^[A-ZÇĞİÖŞÜ]/.test(s.trim());

function dosyalar(d) {
  return readdirSync(d).flatMap((ad) => {
    const y = join(d, ad);
    if (statSync(y).isDirectory()) return ["diller", "varliklar"].includes(ad) ? [] : dosyalar(y);
    return /\.(ts|svelte)$/.test(ad) && !/\.d\.ts$|\/en\.ts$/.test(y) ? [y] : [];
  });
}

let toplam = 0;
const yaz = (yol, satir, tur, s) => {
  toplam++;
  console.log(`${relative(KOK, yol)}:${satir}\t${tur}\t${s.replace(/\s+/g, " ").trim().slice(0, 160)}`);
};

function betik(yol, kod, tabanSatir = 0) {
  const k = ts.createSourceFile(yol, kod, ts.ScriptTarget.ES2022, true, ts.ScriptKind.TS);
  const gez = (n) => {
    if (ts.isImportDeclaration(n)) return;
    if (ts.isCallExpression(n)) {
      const ad = n.expression.getText(k);
      if (CEVIREN.has(ad.replace(/<.*/, "")) || /^console\./.test(ad)) return n.arguments.filter((a) => !ts.isStringLiteralLike(a)).forEach(gez);
    }
    if (ts.isNewExpression(n) && /Error$/.test(n.expression.getText(k))) return;
    if ((ts.isStringLiteralLike(n) || ts.isTemplateExpression(n)) && !(ts.isPropertyAssignment(n.parent) && n.parent.name === n)) {
      const s = ts.isTemplateExpression(n) ? n.getText(k) : n.text;
      if (yazi(s)) yaz(yol, tabanSatir + k.getLineAndCharacterOfPosition(n.getStart(k)).line + 1, "yazı", s);
      if (!ts.isTemplateExpression(n)) return;
    }
    ts.forEachChild(n, gez);
  };
  gez(k);
}

for (const klasor of ["enstruman", "atolyem", "sofrato"]) {
  for (const yol of dosyalar(join(KOK, klasor, "uygulama/src"))) {
    const kod = readFileSync(yol, "utf8");
    if (yol.endsWith(".ts")) {
      betik(yol, kod);
      continue;
    }
    const satirNo = (i) => kod.slice(0, i).split("\n").length;
    const agac = parse(kod, { modern: true });
    for (const b of [agac.instance, agac.module]) if (b) betik(yol, kod.slice(b.content.start, b.content.end), satirNo(b.content.start) - 1);
    const gez = (n) => {
      if (!n || typeof n !== "object") return;
      if (Array.isArray(n)) return n.forEach(gez);
      if (n.type === "CallExpression" && CEVIREN.has(n.callee?.name)) return n.arguments.filter((a) => a.type !== "Literal").forEach(gez);
      if (n.type === "Attribute" && n.name === "class") return;
      if (n.type === "Text" && yazi(n.data)) yaz(yol, satirNo(n.start), "biçim", n.data);
      if (n.type === "Literal" && typeof n.value === "string" && yazi(n.value)) yaz(yol, satirNo(n.start), "ifade", n.value);
      if (n.type === "TemplateElement" && yazi(n.value.cooked ?? "")) yaz(yol, satirNo(n.start), "ifade", n.value.cooked);
      for (const a of Object.keys(n)) if (!["metadata", "parent", "leadingComments", "trailingComments"].includes(a)) gez(n[a]);
    };
    gez(agac.fragment);
  }
}
console.log(`\n${toplam} aday`);
