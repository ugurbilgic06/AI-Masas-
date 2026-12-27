// Uygulama bağımlılıkları kurulu olmalı. Ağ ve mikrofon kullanmadan gerçek hoca kartını çiz.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../uygulama/", import.meta.url));
const yukle = createRequire(new URL("../uygulama/package.json", import.meta.url));
const { createServer } = yukle("vite");
globalThis.window = { setTimeout: () => 0 };
const vite = await createServer({ root, server: { middlewareMode: true, ws: false, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true } });
try {
  const { render } = await vite.ssrLoadModule("svelte/server");
  const { default: Kart } = await vite.ssrLoadModule("/src/ders/CanliKatman.svelte");
  const kart = (alt) => render(Kart, { props: { hoca: { hal: "canli", alt, kalan: 600 } } }).body;
  globalThis.document = { hidden: false, createElement: () => ({}) };
  const { CanliHoca } = await vite.ssrLoadModule("/src/ders/canli.svelte.ts");
  const hoca = new CanliHoca({ ilerleme: {}, caliyorMu: () => false }, 600);
  hoca.mesaj(JSON.stringify({ type: "hoca.hazir" }));
  assert.match(kart(hoca.alt), /Hoca düşünüyor/, "İlk selamı sunucu istiyor");
  const cagir = /Konuş, sor ya da çal/;
  assert.match(kart("dinliyor"), cagir);
  assert.match(kart("dusunuyor"), /Hoca düşünüyor/);
  for (const alt of ["dusunuyor", "konusuyor"]) {
    assert.ok(!cagir.test(kart(alt)), alt + " durumunda öğrenciden konuşması istenmemeli");
  }
  console.log("GEÇTİ · Hoca yanıt hazırlarken ve konuşurken kart öğrenciyi konuşmaya çağırmıyor.");
} finally {
  await vite.close();
}
