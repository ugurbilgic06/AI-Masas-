// İlk dersin günlük adımları (sunucu 0.13.14). Önce baslat.sh, sonra node atolyem/deneme/adim.mjs.
// Günün mevcut toplamlarına göre fark alınır. Aynı anda başka deneme çalıştırma.
// Sonda kimliksiz adım sayacı (adim_say): kapalıyken yeni adım da ayrım da yazılmaz, açıkken toplam ve dışarıdan / biz
// ayrımı, tablo yokken sessizlik.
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
  const sorgu = `SELECT platform, adim, n, yeni FROM panel_adim WHERE gun = '${gun}'
    UNION ALL SELECT platform, 'acilis', aktif, yeni FROM panel_gun WHERE gun = '${gun}'`;
  return Object.fromEntries(sql("--command", sorgu).map((r) => [r.platform + "/" + r.adim, [r.n, r.yeni]]));
}

function sql(...komut) {
  const c = execFileSync("npx", ["wrangler", "d1", "execute", "atolyem-db", "--local", "--json", ...komut], { cwd: `${D}/sunucu`, encoding: "utf8" });
  return JSON.parse(c.slice(c.indexOf("[")))[0].results;
}

async function istek(yol, koken, kod, ek = {}) {
  const r = await fetch(S + yol, { headers: { ...(koken ? { Origin: koken } : {}), ...ek } });
  assert.equal(r.status, kod, yol);
  return r;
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

// ---------- kimliksiz adım sayacı (adim_say) ----------
const KOD = "yerel-test-kodu-1234";
const BIZ = { "CF-Connecting-IP": "203.0.113.7" }; // belgelere ayrılmış adres; ekip ağı olarak yalnız deneme süresince yazılır
const kimliksiz = ["baglanamadi", "sure_bitti", "teklif", "urun_yok", "satin_al", "vazgec", "alim_hata"];
const ayar = (a) => fetch(`${S}/yonetim/ayar?kod=${KOD}`, { method: "POST", body: new URLSearchParams(a), redirect: "manual" });
const durum = async (cihaz) => (await istek(`/api/durum?cihaz=${cihaz}&ilk=0`, ios, 200)).json();
const ayrim = () => Object.fromEntries(sql("--command", `SELECT platform, adim, sinif, n FROM panel_adim_ayrim WHERE gun = '${gun}'`).map((r) => [`${r.platform}/${r.adim}/${r.sinif}`, r.n]));
/** Ders isteği; sunucunun hazır ya da durdu iletisini döner. */
const canli = (cihaz, platform) => new Promise((bitti) => {
  const ws = new WebSocket(`ws://127.0.0.1:8787/api/canli?platform=${platform}&proje=tig-ilk-adim&devam=0&cihaz=${cihaz}`);
  ws.onmessage = (m) => {
    const x = JSON.parse(m.data);
    if (x.type === "atolyem.durdu" || x.type === "atolyem.hazir") (bitti(x), ws.close());
  };
});
const hepsiniGonder = async () => {
  for (const ad of kimliksiz) await istek(`/api/adim?ad=${ad}`, ios, 204);
};
const goc = () => sql("--file", new URL("../sunucu/goc-adim.sql", import.meta.url).pathname);
const ayrimSil = () => sql("--command", "DROP TABLE IF EXISTS panel_adim_ayrim");
try {
  ayrimSil();
  goc();
  let t = toplamlar();
  const n = (k, onceki = t) => (toplamlar()[k]?.[0] ?? 0) - (onceki[k]?.[0] ?? 0);

  await ayar({ adim_say: "0", gunluk_tavan_sn: "0" });
  assert.equal("adim_say" in (await durum(yeni)), false);
  await hepsiniGonder();
  assert.equal((await canli(randomUUID(), "ios")).kod, "gunluk_tavan");
  await bekle(500);
  let s = toplamlar();
  for (const ad of [...kimliksiz, "tavan"]) assert.deepEqual(s["ios/" + ad], t["ios/" + ad], ad);
  console.log("GEÇTİ · sayaç kapalıyken durum yanıtı söylemez, yeni adım yazılmaz");

  // Önceden beri sayılan adımlar kapalıyken de toplama girer; ayrımları yazılmaz.
  await ayar({ gunluk_tavan_sn: "18000" });
  const telefon = randomUUID();
  for (const ad of adlar) await adim(telefon, ad, ios);
  await ders(telefon);
  await bekle(500);
  s = toplamlar();
  for (const ad of [...adlar, "ders"]) assert.equal(s["ios/" + ad][0] - (t["ios/" + ad]?.[0] ?? 0), 1, ad);
  assert.deepEqual(ayrim(), {});
  console.log("GEÇTİ · sayaç kapalıyken önceki adımların toplamı artar, ayrım tablosuna satır girmez");

  ayrimSil();
  t = toplamlar();
  await ayar({ adim_say: "1", gunluk_tavan_sn: "0" });
  assert.equal((await durum(yeni)).adim_say, 1);
  await istek("/api/adim?ad=teklif", ios, 204);
  await adim(randomUUID(), "basla", ios);
  assert.equal((await canli(randomUUID(), "ios")).kod, "gunluk_tavan");
  await bekle(500);
  assert.deepEqual([n("ios/teklif"), n("ios/basla"), n("ios/tavan")], [1, 1, 1]);
  console.log("GEÇTİ · ayrım tablosu yokken toplam yazılır, ders ve istekler sürer");

  goc();
  sql("--command", "INSERT OR REPLACE INTO panel_ekip (ag, ad) VALUES ('203.0.113.0/24', 'deneme')");
  t = toplamlar();
  await hepsiniGonder();
  await istek("/api/adim?ad=teklif", android, 204, BIZ);
  await istek("/api/adim?ad=teklif", null, 204); // uygulamadan gelmeyen
  await istek("/api/adim?ad=tavan", ios, 400);
  await adim(randomUUID(), "tavan", ios, 400);
  await adim(randomUUID(), "basla", ios);
  const reddedilen = randomUUID();
  for (let i = 0; i < 2; i++) assert.equal((await canli(reddedilen, "android")).kod, "gunluk_tavan");
  await canli("ci-" + randomUUID(), "android");
  await bekle(500);
  s = toplamlar();
  for (const ad of kimliksiz) assert.equal((s["ios/" + ad]?.[0] ?? 0) - (t["ios/" + ad]?.[0] ?? 0), 1, ad);
  const a = ayrim();
  for (const ad of kimliksiz) assert.equal(a[`ios/${ad}/dis`], 1, ad);
  assert.deepEqual([a["android/teklif/biz"], a["android/teklif/dis"], a["ios/basla/dis"], a["android/tavan/dis"]], [1, undefined, 1, 1]);
  assert.equal((s["android/tavan"]?.[0] ?? 0) - (t["android/tavan"]?.[0] ?? 0), 1);
  console.log("GEÇTİ · açıkken toplam ve ayrım; aynı telefonun ikinci reddi ve deneme kimliği sayılmaz");

  const ozet = await (await istek("/api/panel-ozet", null, 200, { "CF-Connecting-IP": "178.105.28.169" })).json();
  const satir = ozet.adimlar.find((r) => r.gun === gun && r.platform === "android" && r.adim === "teklif");
  assert.deepEqual([satir.dis, satir.biz, satir.robot], [0, 1, 0]);
  assert.ok(ozet.gunler.length && ozet.adlar && ozet.v === 2);
  const sayfa = await (await fetch(`${S}/yonetim?kod=${KOD}`)).text();
  assert.match(sayfa, /<td>Android<\/td><td>teklif<\/td><td>\d+<\/td><td>\d+<\/td><td>1<\/td>/);
  assert.match(sayfa, /<td>iPhone<\/td><td>cagir<\/td>/);
  console.log("GEÇTİ · panel özetinde ve yönetim sayfasında görünür");
} finally {
  await ayar({ adim_say: "0", gunluk_tavan_sn: "18000" });
  sql("--command", "DELETE FROM panel_ekip WHERE ad = 'deneme'");
  goc();
}
