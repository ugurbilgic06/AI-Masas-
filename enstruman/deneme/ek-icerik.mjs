// Ağsız Worker sınaması. node enstruman/deneme/ek-icerik.mjs
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";

const dosya = (ad) => readFileSync(new URL("../" + ad, import.meta.url), "utf8");
const kod = dosya("sunucu/worker.js")
  .replace('import { DurableObject } from "cloudflare:workers";', "class DurableObject {}")
  .replace("export default ana;", "")
  .replaceAll("export class", "class");
const kur = new Function("fetch", kod + "\nreturn { ana, icerik, oturumDersi, oturumAyari };");
const temel = { enstrumanlar: JSON.parse(dosya("web/enstrumanlar.json")), dersler: JSON.parse(dosya("web/dersler.json")) };
const ek = { surum: 1, enstrumanlar: [{ ...temel.enstrumanlar.enstrumanlar[0], id: "12-string-guitar", ad: "12 telli gitar", en: "12-string guitar" }] };

function sunucu(yanit = {}) {
  const okunan = [];
  const w = kur(async (url) => {
    const ad = new URL(url).pathname.split("/enstruman/").at(-1);
    okunan.push(ad);
    if (ad in yanit) return new Response(null, { status: yanit[ad] });
    if (ad === "uretim/enstrumanlar-ek.json") return Response.json(ek);
    assert.match(ad, /^(web|uretim)(\/dersler)?\/[a-z0-9-]+\.json$/);
    return new Response(dosya(ad));
  });
  const al = (yol) => w.ana.fetch(new Request("https://deneme.invalid/api/" + yol), {}, {});
  const bul = async (id, ders) => w.oturumDersi(await w.icerik(), id, ders);
  const ayar = ({ enst, ders }) => w.oturumAyari(ders, enst, 0, false, {}).session;
  return { al, okunan, bul, ayar };
}

test("1.1.0 yanıtı ve eski canlı dersler ek kaynaktan bağımsız", async () => {
  const { al, okunan, bul, ayar } = sunucu({ "uretim/ders-listesi.json": 500 });
  assert.deepEqual(await (await al("katalog")).json(), temel);
  for (const d of temel.dersler.dersler) {
    const bulunan = await bul(d.enstruman, d.id);
    assert.deepEqual(bulunan.ders, d);
    assert(ayar(bulunan).tools.some((x) => x.name === "dinle"));
  }
  assert.equal((await bul("ud", "tanis-ud")).ders.tur, "tanis");
  assert.equal((await bul("gitar", "serbest-gitar")).ders.tur, "serbest");
  assert.equal((await bul("ud", "gitar-1")).ders.tur, "serbest");
  assert.equal(okunan.length, 2);
  assert.equal((await al("katalog-ek")).status, 503);
  assert.deepEqual(await (await al("katalog")).json(), temel);
});

test("yalnız listedeki temiz kimlikler dosya isteği başlatır", async () => {
  const { al, okunan } = sunucu();
  for (const id of ["", "a/b", "..%2fweb", "%2e%2e%5Cweb", "ud.json", "a".repeat(41)]) {
    assert.equal((await al("dersler/" + id)).status, 400);
  }
  assert.equal(okunan.length, 0);
  for (const id of ["constructor", "olmayan"]) assert.equal((await al("dersler/" + id)).status, 404);
  assert.equal(okunan.length, 2);
});

test("ek ve mevcut çalgıda canlı hoca doğru dersi bulur, ölçüm aracı sunulmaz", async () => {
  const { al, okunan, bul, ayar } = sunucu();
  const k = await (await al("katalog-ek")).json();
  assert.deepEqual(k.enstrumanlar, ek.enstrumanlar);
  assert.equal(okunan.length, 2);
  for (const id of ["ud", "12-string-guitar"]) {
    const r = await al("dersler/" + id);
    assert.equal(r.status, 200);
    const p = await r.json();
    assert.equal(p.surum, k.dersler[id]);
    const d = await bul(id, id + "-2");
    assert.equal(d.enst.id, id);
    assert.equal(d.ders.baslik, p.dersler[1].baslik);
    assert(ayar(d).instructions.includes(p.dersler[1].adimlar[0].anlatim));
    assert(!ayar(d).tools.some((x) => x.name === "dinle"));
  }
  assert.equal((await bul("12-string-guitar", "tanis-12-string-guitar")).ders.tur, "tanis");
  assert.equal(okunan.filter((y) => y.startsWith("uretim/dersler/")).length, 2);
  assert.deepEqual(await (await al("katalog")).json(), temel);
});

test("ek kayıt dosyası olmasa da listedeki her dosya ve sürümü okunur", async () => {
  const { al } = sunucu({ "uretim/enstrumanlar-ek.json": 404 });
  const k = await (await al("katalog-ek")).json();
  assert.deepEqual(k.enstrumanlar, []);
  assert.deepEqual(Object.keys(k.dersler).sort(), readdirSync(new URL("../uretim/dersler/", import.meta.url)).filter((x) => x.endsWith(".json")).map((x) => x.slice(0, -5)).sort());
  for (const id of Object.keys(k.dersler)) assert.equal((await al("dersler/" + id)).status, 200, id);
});
