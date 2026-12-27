// Mağaza inceleme düzeni denemesi (sunucu 0.16.0, yerel düzen): inceleme sürerken incelemeci 60 dakika canlı şef, daha çok
// tarif okuma ve ağ hakkı alır; bitiş tarihi geçince her şey kendiliğinden eski hâline döner, abone etkilenmez.
// 0.16.5: uygulama bir mağazada yayına girince inceleme yalnız o mağazadan gelenlerde biter; Play'deki yayını sunucu kendisi görür.
// Önce: sofrato/deneme/baslat.sh. Çalıştırma: node sofrato/deneme/inceleme.mjs (birkaç saniye sürer)
// Değiştirdiği ayarları sonda eski hâline döndürür.
import { randomBytes } from "node:crypto";

const S = "http://127.0.0.1:8787";
const PLAY = "http://127.0.0.1:8791/play-yayin"; // sahte Play sayfası (sahte-rc.mjs)
const ANDROID = "https://localhost", IOS = "capacitor://localhost"; // uygulamanın kökenleri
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
const durum = async (cihaz, koken) => (await fetch(`${S}/api/durum?cihaz=${cihaz}`, koken ? { headers: { Origin: koken } } : {})).json();
const yeni = () => `inceleme-${randomBytes(8).toString("hex")}`;
const ozet = (d) => `${d.hak_sn} sn, ${d.desen?.kalan} tarif`;
/** Canlı şefe girmeyi dener: "hazir" ya da ret kodu ve şefin bildirdiği kalan süre. */
const gir = (cihaz, platform = "deneme") => new Promise((coz) => {
  const ws = new WebSocket(`ws://127.0.0.1:8787/api/canli?cihaz=${cihaz}&tarif=serbest&adim=0&platform=${platform}`);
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
const oku = async (adlar) => {
  const sayfa = await (await fetch(`${S}/yonetim?kod=${KOD}`)).text();
  return Object.fromEntries(adlar.map((k) => [k, (sayfa.match(new RegExp(`name="${k}" value="([^"]*)"`)) || [])[1]]).filter(([, v]) => v !== undefined));
};
const once = await oku([...ADLAR, "satis_acik", "magaza_ios", "magaza_android"]);
const GECMIS = "2026-01-01T00:00:00Z";
try {
  not("yönetim sayfasında beş inceleme ayarı var", ADLAR.slice(6).every((k) => k in once), JSON.stringify(Object.fromEntries(ADLAR.slice(6).map((k) => [k, once[k]]))));
  await ayar({ magaza_ios: "0", magaza_android: "0", ucretsiz_sn: "600", ip_gunluk_sn: "2400", desen_acik: "1", desen_deneme: "3", desen_cihaz_gunluk: "10", desen_ag_gunluk: "6", inceleme_bitis: GECMIS });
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

  // Bir mağazada yayında, ötekinde inceleme sürüyor
  await ayar({ inceleme_bitis: new Date(Date.now() + 3600e3).toISOString(), magaza_android: "1" });
  let x = [await durum(yeni(), ANDROID), await durum(yeni(), IOS), await durum(yeni())];
  not("Play'de yayında: Android 10 dakika ve 3 tarif, iPhone incelemecisi 60 dakika ve 10 tarif, kökensiz 10 dakika",
    x[0].hak_sn === 600 && x[0].desen.kalan === 3 && x[1].hak_sn === 3600 && x[1].desen.kalan === 10 && x[2].hak_sn === 600, x.map(ozet).join(" | "));
  const canli = [await gir(yeni(), "android"), await gir(yeni(), "ios")];
  not("Play'de yayında: canlı şef de aynı ayrımı yapıyor", canli[0].kod === "hazir" && canli[0].kalan <= 600 && canli[1].kod === "hazir" && canli[1].kalan > 3500, JSON.stringify(canli));
  await ayar({ magaza_android: "0", magaza_ios: "1" });
  x = [await durum(yeni(), ANDROID), await durum(yeni(), IOS)];
  not("App Store'da yayında: iPhone 10 dakika, Android incelemecisi 60 dakika", x[0].hak_sn === 3600 && x[1].hak_sn === 600, x.map(ozet).join(" | "));

  // Google onaylayınca uygulama kendiliğinden yayına girer: sunucu Play sayfasını on dakikada bir yoklar (her onluğun 6. dakikası)
  const yokla = async () => {
    await fetch(`${S}/cdn-cgi/handler/scheduled?cron=*+*+*+*+*&time=${Math.floor(Date.now() / 600e3) * 600e3 + 360e3}`);
    await new Promise((r) => setTimeout(r, 900));
    return (await oku(["magaza_android"])).magaza_android;
  };
  await ayar({ magaza_ios: "0", satis_acik: "1" });
  await fetch(PLAY);
  const yok = await yokla();
  await ayar({ satis_acik: "0" });
  await fetch(PLAY + "?id=com.vardan.sofrato");
  const kapali = await yokla();
  await ayar({ satis_acik: "1" });
  const yayinda = await yokla();
  not("Play yayını: sayfa yokken ve satış kapalıyken yazılmaz, sayfa açılınca kendiliğinden yazılır", yok === "0" && kapali === "0" && yayinda === "1", [yok, kapali, yayinda].join(", "));
  x = [await durum(yeni(), ANDROID), await durum(yeni(), IOS)];
  not("Play yayını görülünce Android'de inceleme düzeni bitti, iPhone'da sürüyor", x[0].hak_sn === 600 && x[1].hak_sn === 3600, x.map(ozet).join(" | "));
} finally {
  await fetch(PLAY);
  await ayar({ ...once, inceleme_bitis: once.inceleme_bitis || GECMIS });
}
console.log(`\n${sonuc.filter(Boolean).length}/${sonuc.length} geçti`);
process.exit(sonuc.every(Boolean) ? 0 : 1);
