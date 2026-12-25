// Kimliksiz adım sayacı (yerel): adim_say kapalıyken ek adım yazılmaz; açıkken toplam ve dışarıdan / biz ayrımı; ayrım tablosu
// yokken sayım sürer; ücretsiz ders bugün doluysa sunucu "tavan" sayar. Önce deneme/baslat.sh; aynı anda başka deneme çalıştırma.
// Kullanım: node enstruman/deneme/adim.mjs
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { setTimeout as bekle } from "node:timers/promises";

const S = "http://127.0.0.1:8787", KOD = "yerel-test-kodu-1234";
const D = process.env.ENSTRUMAN_DENEME || "/tmp/enstruman-deneme";
const gun = new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10);
const BIZ = { "CF-Connecting-IP": "203.0.113.7" }; // belgelere ayrılmış adres; ekip ağı olarak yalnız deneme süresince yazılır
const EK = ["basla", "secim", "baglanamadi", "sure_bitti", "teklif", "urun_yok", "satin_al", "vazgec", "alim_hata"];
const goc = new URL("../sunucu/goc-adim.sql", import.meta.url).pathname;

function sql(...komut) {
  const c = execFileSync("npx", ["wrangler", "d1", "execute", "enstruman-db", "--local", "--json", ...komut], { cwd: `${D}/sunucu`, encoding: "utf8" });
  return JSON.parse(c.slice(c.indexOf("[")))[0].results;
}
const ayar = (a) => fetch(`${S}/yonetim/ayar?kod=${KOD}`, { method: "POST", body: new URLSearchParams(a), redirect: "manual" });
const say = async (p, a, kod, ek = {}) => assert.equal((await fetch(`${S}/api/sayac`, { method: "POST", headers: ek, body: JSON.stringify({ p, a }) })).status, kod, a);
const durum = async () => (await fetch(`${S}/api/durum?cihaz=${randomUUID()}`)).json();
const toplam = () => Object.fromEntries(sql("--command", `SELECT platform, adim, sayi FROM panel_adim WHERE gun = '${gun}'`).map((r) => [`${r.platform}/${r.adim}`, r.sayi]));
const ayrim = () => Object.fromEntries(sql("--command", `SELECT platform, adim, sinif, sayi FROM panel_adim_ayrim WHERE gun = '${gun}'`).map((r) => [`${r.platform}/${r.adim}/${r.sinif}`, r.sayi]));
const fark = (once, k) => (toplam()[k] ?? 0) - (once[k] ?? 0);
/** Ders isteği; sunucunun hazır ya da durdu iletisini döner. */
const canli = (cihaz, platform = "android") => new Promise((bitti) => {
  const ws = new WebSocket(`ws://127.0.0.1:8787/api/canli?platform=${platform}&enstruman=gitar&ders=gitar-1&adim=0&devam=0&cihaz=${cihaz}`);
  ws.onmessage = (m) => {
    const x = JSON.parse(m.data);
    if (x.type === "hoca.durdu" || x.type === "hoca.hazir") (bitti(x), ws.close());
  };
});

try {
  sql("--command", "DROP TABLE IF EXISTS panel_adim_ayrim");
  let t = toplam();
  await ayar({ adim_say: "0", gunluk_tavan_sn: "0" });
  assert.equal("adim_say" in (await durum()), false);
  for (const a of EK) await say("android", a, 400);
  assert.equal((await canli(randomUUID())).kod, "gunluk_tavan");
  await bekle(500);
  assert.deepEqual(toplam(), t);
  console.log("GEÇTİ · sayaç kapalıyken durum yanıtı söylemez, ek adım yazılmaz");

  await ayar({ adim_say: "1" });
  assert.equal((await durum()).adim_say, 1);
  await say("android", "teklif", 200);
  await say("android", "onay", 200);
  assert.deepEqual([fark(t, "android/teklif"), fark(t, "android/onay")], [1, 1]);
  assert.equal((await fetch(`${S}/yonetim?kod=${KOD}`)).status, 200);
  console.log("GEÇTİ · ayrım tablosu yokken toplam yazılır, yönetim sayfası açılır");

  sql("--file", goc);
  await ayar({ adim_say: "0" });
  t = toplam();
  await say("android", "onay", 200);
  assert.deepEqual([fark(t, "android/onay"), Object.keys(ayrim()).length], [1, 0]);
  console.log("GEÇTİ · sayaç kapalıyken onay yalnız toplam olarak sayılır, ayrımı yazılmaz");

  await ayar({ adim_say: "1" });
  sql("--command", "INSERT OR REPLACE INTO panel_ekip (ag, ad) VALUES ('203.0.113.0/24', 'deneme')");
  t = toplam();
  for (const a of EK) await say("ios", a, 200);
  await say("android", "teklif", 200, BIZ);
  for (const a of ["tavan", "bilinmeyen"]) await say("android", a, 400);
  const reddedilen = randomUUID();
  const ret = await canli(reddedilen);
  await canli(reddedilen);
  assert.deepEqual([ret.kod, ret.satin_alinca], ["gunluk_tavan", true]);
  await canli(randomUUID(), "web");
  await bekle(500);
  const a = ayrim();
  for (const k of EK) assert.deepEqual([fark(t, `ios/${k}`), a[`ios/${k}/dis`]], [1, 1], k);
  assert.deepEqual([a["android/teklif/biz"], a["android/teklif/dis"], a["android/tavan/dis"], fark(t, "android/tavan")], [1, undefined, 1, 1]);
  console.log("GEÇTİ · açıkken toplam ve ayrım yazılır; aynı telefonun ikinci reddi sayılmaz");

  await ayar({ odemeli_tavan_sn: "0" });
  assert.equal((await canli(randomUUID())).satin_alinca, false);
  assert.deepEqual([(await durum()).servis_neden, (await durum()).satin_alinca], ["yogun", false]);
  console.log("GEÇTİ · ödeyenin tavanı da doluysa sunucu dakika seçeneğini önermez");

  const ozet = await (await fetch(`${S}/api/panel-ozet?_ip=178.105.28.169`)).json();
  const satir = ozet.adimlar.find((r) => r.gun === gun && r.platform === "android" && r.adim === "teklif");
  assert.deepEqual([satir.dis, satir.biz, satir.robot, ozet.v], [0, 1, 0, 2]);
  const sayfa = await (await fetch(`${S}/yonetim?kod=${KOD}`)).text();
  assert.match(sayfa, /<td>Android<\/td><td>teklif<\/td><td>\d+<\/td><td>\d+<\/td><td>\d+<\/td><td>0<\/td>/);
  console.log("GEÇTİ · panel özetinde ve yönetim sayfasında görünür");
} finally {
  await ayar({ adim_say: "0", gunluk_tavan_sn: "18000", odemeli_tavan_sn: "180000" });
  sql("--command", "DELETE FROM panel_ekip WHERE ad = 'deneme'");
  sql("--file", goc);
}
