// Günlük süre tavanları (sunucu 0.13.6, yerel düzen): ağ tavanı ve günlük tavan yalnız ücretsiz süreyi sayar ve yalnız
// ücretsiz denemeleri durdurur. Abone ve ek dakikası olan, aynı ağda ücretsiz süre dolmuşken de derse girer; onun süresi
// başkasının ücretsiz hakkından düşmez. Ödenmiş süre için ayrı, yüksek bir güvenlik tavanı vardır (odemeli_tavan_sn).
// OpenRouter anahtarında az para kalınca da ücretsiz dersler durur, kalan ödemiş olanlara ayrılır (butce_pay_usd, 0.13.10).
// Ücretsiz dersler bugünlük kapalıyken ret yanıtındaki satin_alinca ve ana ekranın ag_dolu, ucretsiz_dolu alanları da burada denenir.
// Önce: atolyem/deneme/baslat.sh. Çalıştırma: node atolyem/deneme/tavan.mjs (yaklaşık 1,5 dakika sürer)
// Ağlar cf-connecting-ip başlığıyla ayrılır; her çalıştırma kendi ağlarını kullanır. Sonda ayarlar varsayılana döner.
import fs from "node:fs";
import { randomBytes, randomInt } from "node:crypto";

const D = process.env.ATOLYEM_DENEME || "/tmp/atolyem-deneme";
const S = "http://127.0.0.1:8787";
const MODEL = "http://127.0.0.1:8790";
const KOD = "yerel-test-kodu-1234";
const RC = `${D}/kayit/rc-durum.json`;
const CALISMA = randomBytes(4).toString("hex");
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const cihaz = (ad) => `tavan-${ad}-${randomBytes(6).toString("hex")}`;
const ag = () => `198.51.${randomInt(256)}.${randomInt(256)}`;
const sonuc = [];
const not = (ad, ok, ek = "") => {
  sonuc.push(ok);
  console.log(ok ? "GEÇTİ" : "KALDI", "·", ad, ek ? `· ${ek}` : "");
};
async function ayar(alanlar) {
  const r = await fetch(`${S}/yonetim/ayar?kod=${KOD}`, { method: "POST", body: new URLSearchParams(alanlar), redirect: "manual" });
  if (r.status !== 303) throw new Error("ayar kaydedilemedi: " + r.status);
}
const durum = async (c, yokla = false, ip = null) => (await fetch(`${S}/api/durum?cihaz=${c}${yokla ? "&yokla=1" : ""}`, { headers: ip ? { "cf-connecting-ip": ip } : {} })).json();
const ret = {}; // cihaz -> son ret yanıtı
/** Eski sürümler nedeni metin olarak okur; satin_alinca yanına eklenir. */
const retDogru = (c, satin) => typeof ret[c]?.neden === "string" && ret[c].satin_alinca === satin;

// Derse girer, sureMs kadar kalır. "hazir" ya da ret kodunu döner.
function ders(c, ip, sureMs = 800) {
  return new Promise((coz) => {
    const ws = new WebSocket(`ws://127.0.0.1:8787/api/canli?cihaz=${c}&proje=serbest&adim=0&platform=deneme`, { headers: { "cf-connecting-ip": ip } });
    let kod = "yok", nabiz;
    ws.onmessage = (m) => {
      let x = {};
      try { x = JSON.parse(m.data); } catch {}
      if (x.type === "atolyem.hazir") {
        kod = "hazir";
        setTimeout(() => ws.close(1000, "bitti"), sureMs);
        nabiz = setInterval(() => ws.send('{"type":"ping"}'), 2000); // susan telefonun süresi işlemez (0.13.9)
      }
      if (x.type === "atolyem.durdu" && kod !== "hazir") (kod = x.kod), (ret[c] = x);
    };
    const t = setTimeout(() => ws.close(1000, "bitti"), sureMs + 15_000);
    ws.onclose = () => { clearTimeout(t); clearInterval(nabiz); setTimeout(() => coz(kod), 1200); };
  });
}

const eski = JSON.parse(fs.existsSync(RC) ? fs.readFileSync(RC, "utf8") || "{}" : "{}");
const satinAlma = (id) => ({ id: `${id}-${CALISMA}`, purchase_date: new Date().toISOString(), is_sandbox: true, store: "app_store" });
const GENIS = { ip_gunluk_sn: "20", gunluk_tavan_sn: "1000000", odemeli_tavan_sn: "1000000", ucretsiz_sn: "600" };
try {
  await ayar({ satis_acik: "1", rc_ios: "appl_yerel_deneme", oturum_max_sn: "600", paket_gun: "0", ...GENIS });
  const ucretsiz1 = cihaz("ucretsiz1"), ucretsiz2 = cihaz("ucretsiz2"), ucretsiz3 = cihaz("ucretsiz3"), ucretsiz4 = cihaz("ucretsiz4");
  const paketli = cihaz("paketli"), abone = cihaz("abone");
  fs.writeFileSync(RC, JSON.stringify({
    ...eski,
    [paketli]: { entitlements: {}, subscriptions: {}, non_subscriptions: { atolyem_ek_10: [satinAlma("rc_t_1")] } },
    [abone]: {
      entitlements: { hoca: { expires_date: new Date(Date.now() + 20 * 86400e3).toISOString(), purchase_date: new Date().toISOString(), product_identifier: "atolyem_hoca_aylik" } },
      subscriptions: { atolyem_hoca_aylik: { is_sandbox: true } }, non_subscriptions: {},
    },
  }));
  const p0 = await durum(paketli, true), a0 = await durum(abone, true);
  not("hazırlık: ek dakikalı ve abone", p0.plan === "ucretsiz" && p0.paket_sn === 600 && a0.plan === "hoca", `${p0.plan} ${p0.paket_sn} sn, ${a0.plan}`);

  // 1) Ağın ücretsiz süresi dolunca: yeni ücretsiz cihaz giremez, ek dakikası olan ve abone girer.
  const dolu = ag();
  const g1 = await ders(ucretsiz1, dolu, 22_000);
  const g2 = await ders(ucretsiz2, dolu);
  not("ağın ücretsiz süresi doldu, yeni ücretsiz cihaz durur", g1 === "hazir" && g2 === "ip_tavan", `${g1}, ${g2}`);
  not("ağ tavanı yanıtı ödeyene açık olduğunu söyler, nedeni eskisi gibi metindir", retDogru(ucretsiz2, true), JSON.stringify(ret[ucretsiz2]));
  const [a1, a2, a3, a4] = [await durum(ucretsiz2, false, dolu), await durum(ucretsiz2, false, ag()), await durum(paketli, false, dolu), await durum(abone, false, dolu)];
  not("ana ekran ağın dolduğunu yalnız o ağdaki ücretsiz telefona söyler", a1.ag_dolu === true && a1.satin_alinca === true && a1.servis === true && [a2, a3, a4].every((x) => x.ag_dolu === false) && [a1, a2, a3, a4].every((x) => x.ucretsiz_dolu === false), [a1, a2, a3, a4].map((x) => x.ag_dolu).join(", "));
  const g3 = await ders(paketli, dolu);
  not("ek dakika alan aynı ağda derse girer", g3 === "hazir", g3);
  const g4 = await ders(abone, dolu);
  not("abone aynı ağda derse girer", g4 === "hazir", g4);

  // 2) Ödenmiş süre ağın ücretsiz hakkından düşmez: abone ve ek dakikalı 22'şer saniye ders yapar, ücretsiz cihaz yine girer.
  const ev = ag();
  await ayar({ ucretsiz_sn: "0" });
  const once = (await durum(paketli)).paket_sn;
  const [g5, g6] = await Promise.all([ders(abone, ev, 22_000), ders(paketli, ev, 22_000)]);
  const sonra = (await durum(paketli)).paket_sn;
  await ayar({ ucretsiz_sn: "600" });
  not("süre ek dakikadan düştü", g5 === "hazir" && g6 === "hazir" && once - sonra >= 20 && once - sonra <= 26, `${g5}, ${g6}, ${once} → ${sonra}`);
  const g7 = await ders(ucretsiz3, ev);
  not("ödenmiş süre ağın ücretsiz hakkını doldurmaz", g7 === "hazir", g7);

  // 3) Ücretsiz denemelerin günlük tavanı dolunca: ücretsiz cihaz durur, ödemiş olanlara hoca açık kalır.
  await ayar({ gunluk_tavan_sn: "0", ip_gunluk_sn: "2400" });
  const [d1, d2, d3] = [await durum(ucretsiz4), await durum(paketli), await durum(abone)];
  not("masada hoca: ücretsize kapalı, ödemiş olana açık", d1.servis === false && d2.servis === true && d3.servis === true, `${d1.servis}, ${d2.servis}, ${d3.servis}`);
  not("nedeni yalnız ücretsiz telefona söylenir, ödeyene açık olduğu da", d1.ucretsiz_dolu === true && d1.satin_alinca === true && [d2, d3].every((x) => x.ucretsiz_dolu === false && !("satin_alinca" in x)), `${d1.ucretsiz_dolu}, ${d2.ucretsiz_dolu}, ${d3.ucretsiz_dolu}`);
  const bos = ag();
  const g8 = await ders(ucretsiz4, bos), g9 = await ders(paketli, bos), g10 = await ders(abone, bos);
  not("günlük tavan yalnız ücretsiz denemeyi durdurur", g8 === "gunluk_tavan" && g9 === "hazir" && g10 === "hazir", `${g8}, ${g9}, ${g10}`);
  not("günlük tavan yanıtı ödeyene açık olduğunu söyler", retDogru(ucretsiz4, true), JSON.stringify(ret[ucretsiz4]));
  await ayar({ odemeli_tavan_sn: "0" });
  await Promise.all([ders(ucretsiz4, bos), ders(abone, bos)]);
  const [f1, f2] = [await durum(ucretsiz4), await durum(abone)];
  not("iki tavan da doluysa ödeyene açık denmez", retDogru(ucretsiz4, false) && retDogru(abone, undefined) && f1.ucretsiz_dolu === true && f1.satin_alinca === false && f2.servis === false && f2.ucretsiz_dolu === false, JSON.stringify([ret[ucretsiz4], ret[abone]]));

  // 4) Güvenlik tavanı ödenmiş süreye de işler (olağandışı kullanım).
  await ayar({ odemeli_tavan_sn: "0", gunluk_tavan_sn: "1000000" });
  const g11 = await ders(abone, bos), g12 = await ders(paketli, bos), g13 = await ders(ucretsiz4, bos);
  not("güvenlik tavanı ödenmiş süreyi durdurur, ücretsizi etkilemez", g11 === "gunluk_tavan" && g12 === "gunluk_tavan" && g13 === "hazir", `${g11}, ${g12}, ${g13}`);

  // 5) Anahtarda 5 dolardan az kalınca: ücretsiz ders durur, ödemiş olanlar sürer; anahtara para eklenince ücretsiz yine açılır.
  await ayar({ odemeli_tavan_sn: "1000000" });
  const butce = async (usd) => {
    await fetch(`${MODEL}/butce/${usd}`);
    await fetch(`${S}/yonetim?kod=${KOD}`); // kalanı ölçer (canlıda on dakikada bir)
  };
  await butce(4.9);
  const [e1, e2, e3] = [await durum(ucretsiz4), await durum(paketli), await durum(abone)];
  not("bütçe azaldı, masada hoca: ücretsize kapalı, ödemiş olana açık", e1.servis === false && e1.ucretsiz_dolu === true && e1.satin_alinca === true && e2.servis === true && e3.servis === true, `${e1.servis}, ${e2.servis}, ${e3.servis}`);
  const g14 = await ders(ucretsiz4, bos), g15 = await ders(paketli, bos), g16 = await ders(abone, bos);
  not("bütçe azaldı, ders: yalnız ücretsiz durur", g14 === "gunluk_tavan" && g15 === "hazir" && g16 === "hazir", `${g14}, ${g15}, ${g16}`);
  not("bütçe azaldı, ayrılan para dururken ödeyene açık denir", retDogru(ucretsiz4, true), JSON.stringify(ret[ucretsiz4]));
  await butce(0.4);
  await ders(ucretsiz4, bos);
  not("ayrılan para da bitmek üzereyse denmez", retDogru(ucretsiz4, false), JSON.stringify(ret[ucretsiz4]));
  await butce(39.58);
  const g17 = await ders(ucretsiz4, bos);
  not("bütçe yenilenince ücretsiz ders açılır", g17 === "hazir", g17);
} catch (e) {
  not("deneme hatasız bitti", false, String(e && e.stack || e));
} finally {
  fs.writeFileSync(RC, JSON.stringify(eski));
  await fetch(`${MODEL}/butce/39.58`).then(() => fetch(`${S}/yonetim?kod=${KOD}`)).catch(() => {});
  await ayar({ satis_acik: "0", ucretsiz_sn: "600", ip_gunluk_sn: "2400", gunluk_tavan_sn: "18000", odemeli_tavan_sn: "180000" }).catch(() => {});
}
const kalan = sonuc.filter((x) => !x).length;
console.log(`ÖZET: ${sonuc.length - kalan}/${sonuc.length} geçti`);
process.exit(kalan ? 1 : 0);
