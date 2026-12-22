// Mağaza inceleme düzeni denemesi (sunucu 0.16.0, yerel düzen): inceleme sürerken incelemeci 60 dakika canlı şef, daha çok
// tarif okuma ve ağ hakkı alır; bitiş tarihi geçince her şey kendiliğinden eski hâline döner, abone etkilenmez.
// Önce: sofrato/deneme/baslat.sh. Çalıştırma: node sofrato/deneme/inceleme.mjs (birkaç saniye sürer)
// Değiştirdiği ayarları sonda eski hâline döndürür.
import { randomBytes } from "node:crypto";

const S = "http://127.0.0.1:8787";
const KOD = "yerel-test-kodu-1234";
const sonuc = [];
const not = (ad, ok, ek = "") => {
  sonuc.push(ok);
  console.log(ok ? "GEÇTİ" : "KALDI", "·", ad, ek ? `· ${ek}` : "");
};
async function ayar(alanlar) {
  const r = await fetch(`${S}/yonetim/ayar?kod=${KOD}`, { method: "POST", body: new URLSearchParams(alanlar), redirect: "manual" });
  if (r.status !== 303) throw new Error("ayar kaydedilemedi: " + r.status);
}
const durum = async (cihaz) => (await fetch(`${S}/api/durum?cihaz=${cihaz}`)).json();
const yeni = () => `inceleme-${randomBytes(8).toString("hex")}`;
const ozet = (d) => `${d.hak_sn} sn, ${d.desen?.kalan} tarif`;
/** Canlı şefe girmeyi dener: "hazir" ya da ret kodu ve şefin bildirdiği kalan süre. */
const gir = (cihaz) => new Promise((coz) => {
  const ws = new WebSocket(`ws://127.0.0.1:8787/api/canli?cihaz=${cihaz}&tarif=serbest&adim=0&platform=deneme`);
  const sinir = setTimeout(() => (ws.close(), coz({ kod: "yanıt yok" })), 15_000);
  ws.onmessage = (m) => {
    let x = {};
    try { x = JSON.parse(m.data); } catch {}
    if (x.type !== "sofrato.hazir" && x.type !== "sofrato.durdu") return;
    clearTimeout(sinir);
    ws.close(1000, "bitti");
    coz({ kod: x.type === "sofrato.hazir" ? "hazir" : x.kod, kalan: x.kalan_sn });
  };
});

const ADLAR = ["ucretsiz_sn", "ip_gunluk_sn", "desen_acik", "desen_deneme", "desen_cihaz_gunluk", "desen_ag_gunluk", "inceleme_bitis", "inceleme_sn", "inceleme_ip_sn", "inceleme_desen", "inceleme_desen_ag"];
const sayfa = await (await fetch(`${S}/yonetim?kod=${KOD}`)).text();
const once = Object.fromEntries(ADLAR.map((k) => [k, (sayfa.match(new RegExp(`name="${k}" value="([^"]*)"`)) || [])[1]]).filter(([, v]) => v !== undefined));
const GECMIS = "2026-01-01T00:00:00Z";
try {
  not("yönetim sayfasında beş inceleme ayarı var", ADLAR.slice(6).every((k) => k in once), JSON.stringify(Object.fromEntries(ADLAR.slice(6).map((k) => [k, once[k]]))));
  await ayar({ ucretsiz_sn: "600", ip_gunluk_sn: "2400", desen_acik: "1", desen_deneme: "3", desen_cihaz_gunluk: "10", desen_ag_gunluk: "6", inceleme_bitis: GECMIS });
  const c = yeni();
  let d = await durum(c);
  not("inceleme kapalı: 10 dakika, 3 tarif", d.hak_sn === 600 && d.kalan_sn === 600 && d.desen.kalan === 3, ozet(d));
  await ayar({ inceleme_bitis: new Date(Date.now() + 3600e3).toISOString() });
  d = await durum(c);
  not("inceleme açık: aynı cihaz 60 dakika, 10 tarif", d.hak_sn === 3600 && d.kalan_sn === 3600 && d.desen.kalan === 10, ozet(d));
  const g = await gir(c);
  not("inceleme açık: canlı şef 60 dakikayla başlıyor", g.kod === "hazir" && g.kalan > 3500, JSON.stringify(g));
  await ayar({ ucretsiz_sn: "5400" });
  d = await durum(yeni());
  not("inceleme düzeni daha yüksek ücretsiz süreyi düşürmez", d.hak_sn === 5400, ozet(d));
  await ayar({ ucretsiz_sn: "600", inceleme_bitis: new Date(Date.now() + 1500).toISOString() });
  const kisa = yeni();
  const acik = await durum(kisa);
  await new Promise((r) => setTimeout(r, 2200));
  d = await durum(kisa);
  not("bitiş anı geçince kendiliğinden kapanıyor", acik.hak_sn === 3600 && d.hak_sn === 600 && d.desen.kalan === 3, `${ozet(acik)} → ${ozet(d)}`);
  await ayar({ inceleme_bitis: "bozuk tarih" });
  d = await durum(yeni());
  not("okunamayan tarih kapalı sayılır", d.hak_sn === 600, ozet(d));
} finally {
  await ayar({ ...once, inceleme_bitis: once.inceleme_bitis || GECMIS });
}
console.log(`\n${sonuc.filter(Boolean).length}/${sonuc.length} geçti`);
process.exit(sonuc.every(Boolean) ? 0 : 1);
