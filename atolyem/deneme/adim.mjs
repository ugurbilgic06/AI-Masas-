// İlk dersin günlük adımları (sunucu 0.13.14). Önce baslat.sh, sonra node atolyem/deneme/adim.mjs.
// Günün mevcut toplamlarına göre fark alınır. Aynı anda başka deneme çalıştırma.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { setTimeout as bekle } from "node:timers/promises";

const S = "http://127.0.0.1:8787";
const D = process.env.ATOLYEM_DENEME || "/tmp/atolyem-deneme";
const gun = new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10);
const ios = "capacitor://localhost", android = "https://localhost";
const adlar = ["basla", "onay", "proje", "hazirlik", "izin", "izin_yok", "cagir"];

function toplamlar() {
  const sql = `SELECT platform, adim, n, yeni FROM panel_adim WHERE gun = '${gun}'
    UNION ALL SELECT platform, 'acilis', aktif, yeni FROM panel_gun WHERE gun = '${gun}'`;
  const c = execFileSync("npx", ["wrangler", "d1", "execute", "atolyem-db", "--local", "--json", "--command", sql], { cwd: `${D}/sunucu`, encoding: "utf8" });
  return Object.fromEntries(JSON.parse(c.slice(c.indexOf("[")))[0].results.map((r) => [r.platform + "/" + r.adim, [r.n, r.yeni]]));
}

async function istek(yol, koken, kod) {
  const r = await fetch(S + yol, { headers: koken ? { Origin: koken } : {} });
  assert.equal(r.status, kod, yol);
}
const acilis = (cihaz, ilk, koken) => istek(`/api/durum?cihaz=${cihaz}&ilk=${ilk}`, koken, 200);
const adim = (cihaz, ad, koken, kod = 204) => istek(`/api/adim?cihaz=${cihaz}&ad=${ad}`, koken, kod);

// "ders" yalnız hoca hazır olduğunda sayılır.
async function ders(cihaz) {
  const ws = new WebSocket(`ws://127.0.0.1:8787/api/canli?platform=ios&proje=tig-ilk-adim&devam=0&cihaz=${cihaz}`);
  let hazir = false;
  const sure = setTimeout(() => ws.close(), 15000);
  ws.onmessage = (m) => {
    if (JSON.parse(m.data).type === "atolyem.hazir") {
      hazir = true;
      ws.send(JSON.stringify({ type: "bitir" }));
    }
  };
  await new Promise((bitti) => (ws.onclose = bitti));
  clearTimeout(sure);
  assert.ok(hazir, "hoca hazır olmadı");
}

const yeni = randomUUID(), eski = randomUUID(), yalnizAdim = randomUUID();
const once = toplamlar();
// İlk dokunuş, ilk açılış bildiriminden önce de ulaşabilir.
await Promise.all([adim(yeni, "basla", ios), adim(yeni, "basla", ios)]);
await acilis(yeni, 1, ios);
await acilis(eski, 0, ios);
await adim(yeni, "bilinmeyen", ios, 400);
await adim(yeni, "ders", ios, 400);
await adim("kisa", "basla", ios, 400);
for (const onek of ["", "ci-", "gurultu-", "olcum-"]) {
  const cihaz = onek + randomUUID();
  await acilis(cihaz, 1, onek ? ios : null);
  await adim(cihaz, "basla", onek ? ios : null);
}
for (let i = 0; i < 2; i++) {
  for (const ad of adlar) {
    await adim(yeni, ad, ios);
    await adim(eski, ad, ios);
    await adim(yalnizAdim, ad, android);
  }
  await ders(yeni);
  await bekle(500); // Yanıt sayımı beklemez.
  const sonra = toplamlar();
  const fark = (k) => (sonra[k] ?? [0, 0]).map((n, j) => n - (once[k]?.[j] ?? 0));
  assert.deepEqual(fark("ios/acilis"), [2, 1]);
  assert.deepEqual(fark("android/acilis"), [0, 0]);
  for (const ad of adlar) {
    assert.deepEqual(fark("ios/" + ad), [2, 1], ad);
    assert.deepEqual(fark("android/" + ad), [1, 0], ad);
  }
  assert.deepEqual(fark("ios/ders"), [1, 1]);
  console.log("GEÇTİ ·", i ? "ikinci istekler sayıları değiştirmedi" : "günlük adımlar, ilk açılış, platform ve deneme kimlikleri");
}
