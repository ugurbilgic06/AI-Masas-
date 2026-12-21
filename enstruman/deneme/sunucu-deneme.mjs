// Enstrüman sunucusu yerel denemesi (tarayıcısız): katalog, tanıtım sayfası, canlı ders döngüsü (dinle → telefon raporu →
// alıştırma geçişi), tanış sohbeti, serbest ders, geçersiz cihaz ve yönetim sayfası.
// Önce: enstruman/deneme/baslat.sh. Çalıştırma: node enstruman/deneme/sunucu-deneme.mjs
import { createRequire } from "node:module";
const D = process.env.ENSTRUMAN_DENEME || "/tmp/enstruman-deneme";
const require = createRequire(D + "/package.json");
const WebSocket = require("ws");
const YEREL = "http://127.0.0.1:8787";
const MODEL = "http://127.0.0.1:8790";
const KOD = "yerel-test-kodu-1234";
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const sonuc = [];
const not = (ad, ok, ek = "") => {
  sonuc.push({ ad, ok });
  console.log(ok ? "GEÇTİ" : "KALDI", "·", ad, ek ? `· ${ek}` : "");
};
const al = (yol) => fetch(YEREL + yol).then(async (r) => ({ durum: r.status, metin: await r.text() }));
const rastgeleCihaz = () => "deneme-" + Math.random().toString(36).slice(2, 12) + Math.random().toString(36).slice(2, 12);

function ders(params) {
  const ws = new WebSocket(`ws://127.0.0.1:8787/api/canli?${new URLSearchParams(params)}`, { headers: { Origin: "capacitor://localhost" } });
  const gelen = [];
  const bekleyen = [];
  ws.on("message", (v) => {
    let x;
    try { x = JSON.parse(v.toString()); } catch { return; }
    if (x.type === "response.output_audio.delta") return;
    gelen.push(x);
    for (const b of [...bekleyen]) if (b.kosul(x)) { bekleyen.splice(bekleyen.indexOf(b), 1); b.coz(x); }
  });
  const bekleOlay = (kosul, ms = 8000, etiket = "") =>
    new Promise((coz, red) => {
      const var_ = gelen.find(kosul);
      if (var_) return coz(var_);
      const t = setTimeout(() => red(new Error("zaman aşımı: " + etiket)), ms);
      bekleyen.push({ kosul, coz: (x) => { clearTimeout(t); coz(x); } });
    });
  const gonder = (x) => ws.send(JSON.stringify(x));
  const acildi = new Promise((c, r) => { ws.on("open", c); ws.on("error", r); });
  return { ws, gelen, bekleOlay, gonder, acildi, temizle: () => gelen.splice(0) };
}

// 1) Sağlık, katalog, tanıtım sayfası
{
  const s = await al("/api/saglik");
  not("sağlık", s.durum === 200 && /"ok":true/.test(s.metin), s.metin.slice(0, 80));
  const k = await al("/api/katalog");
  let j = {};
  try { j = JSON.parse(k.metin); } catch {}
  const en = j.enstrumanlar?.enstrumanlar?.length || 0, de = j.dersler?.dersler?.length || 0;
  not("katalog", k.durum === 200 && en >= 120 && de === 36, `${en} enstrüman, ${de} ders`);
  const t = await al("/");
  not("tanıtım sayfası", t.durum === 200 && /<html/i.test(t.metin), `${t.durum}, ${t.metin.length} bayt`);
  const y = await al(`/yonetim?kod=${KOD}`);
  not("yönetim sayfası", y.durum === 200 && /Ayarlar|ayar/i.test(y.metin), `${y.durum}`);
  const yk = await al(`/yonetim?kod=yanlis`);
  not("yönetim yanlış kod", yk.durum === 401 || yk.durum === 403 || yk.durum === 404, `${yk.durum}`);
}

// 2) Canlı ders: gitar-1, 4. alıştırma (nota). Hoca "dinle" der, kötü rapor → yeniden dinle, iyi rapor → sonraki alıştırma.
{
  const d = ders({ cihaz: rastgeleCihaz(), enstruman: "gitar", ders: "gitar-1", adim: "3", platform: "android", dil: "tr" });
  await d.acildi;
  try {
    const h = await d.bekleOlay((x) => x.type === "hoca.hazir", 10000, "hazır");
    not("canlı: hazır", h.ders === "gitar-1" && h.adim === 3, `kalan ${h.kalan_sn} sn, model ${h.model}`);
    const dn = await d.bekleOlay((x) => x.type === "hoca.arac" && x.ad === "dinle", 10000, "dinle");
    not("canlı: hoca dinle dedi", !!dn, `tempo ${dn.tempo}`);
    d.gonder({ type: "dinleme_basladi" });
    await bekle(1500);
    d.temizle();
    d.gonder({ type: "rapor", metin: "Hedef 6 nota, tempo 60. Mi2 doğru; La2 yerine yarım ses pes çalındı (−96 sent); Re3 doğru; Sol3 doğru; Si3 doğru; Mi4 eksik (algılanmadı). Doğruluk 4/6." });
    const ra = await d.bekleOlay((x) => x.type === "hoca.rapor_alindi", 5000, "rapor alındı");
    not("canlı: rapor alındı", !!ra);
    const alt = await d.bekleOlay((x) => x.type === "hoca.altyazi" && /pes/.test(x.d || ""), 8000, "düzeltme altyazısı").catch(() => null);
    const dn2 = await d.bekleOlay((x) => x.type === "hoca.arac" && x.ad === "dinle", 8000, "yeniden dinle").catch(() => null);
    not("canlı: kötü raporda düzeltme ve yeniden dinle", !!dn2, alt ? "altyazı var" : "altyazı yok");
    d.gonder({ type: "dinleme_basladi" });
    await bekle(1500);
    d.temizle();
    d.gonder({ type: "rapor", metin: "Hedef 6 nota, tempo 60. Mi2 doğru; La2 doğru; Re3 doğru; Sol3 doğru; Si3 doğru; Mi4 doğru. Doğruluk 6/6. Zamanlama: ortalama 35 ms, düzenli." });
    const ad = await d.bekleOlay((x) => x.type === "hoca.arac" && x.ad === "adim", 8000, "sonraki alıştırma").catch(() => null);
    not("canlı: iyi raporda sonraki alıştırma", ad && ad.n === 4, ad ? `n=${ad.n}` : "gelmedi");
    const iz = d.gelen.filter((x) => x.type === "hoca.iz").map((x) => x.satir);
    not("canlı: konuşma izi", iz.length >= 1, JSON.stringify(iz.slice(-2)).slice(0, 160));
    d.gonder({ type: "bitir" });
    await bekle(800);
  } catch (e) {
    not("canlı ders", false, e.message);
  }
  d.ws.close();
}

// 3) Son alıştırmada iyi rapor → ders bitti
{
  const d = ders({ cihaz: rastgeleCihaz(), enstruman: "ukulele", ders: "ukulele-2", adim: "1", platform: "ios", dil: "tr" });
  await d.acildi;
  try {
    await d.bekleOlay((x) => x.type === "hoca.hazir", 10000, "hazır");
    await d.bekleOlay((x) => x.type === "hoca.arac" && x.ad === "dinle", 10000, "dinle");
    d.gonder({ type: "adim", n: 2 });
    await bekle(800);
    d.temizle();
    d.gonder({ type: "rapor", metin: "Serbest çalma: Do akoru 60 saniye, bütün teller net, tempo düzenli." });
    const b = await d.bekleOlay((x) => x.type === "hoca.arac" && x.ad === "ders_bitti", 8000, "ders bitti").catch(() => null);
    not("son alıştırmada ders bitti", !!b);
  } catch (e) {
    not("ders bitti", false, e.message);
  }
  d.ws.close();
}

// 4) Tanış sohbeti (erhu) ve bilinmeyen dersle serbest (keman)
for (const [enst, dersId, beklenen] of [["erhu", "tanis-erhu", "tanışma sohbeti"], ["keman", "keman-99", null]]) {
  const d = ders({ cihaz: rastgeleCihaz(), enstruman: enst, ders: dersId, platform: "android" });
  await d.acildi;
  try {
    const h = await d.bekleOlay((x) => x.type === "hoca.hazir", 10000, "hazır");
    await bekle(1200);
    const g = await fetch(MODEL + "/gunluk").then((r) => r.text());
    const son = g.split("\n").filter((s) => s.includes("session.update")).pop() || "";
    not(`${enst}: ${dersId}`, beklenen ? son.includes(beklenen) : !!h, `ders=${h.ders}; ${son.slice(son.indexOf("isaret=")).slice(0, 90)}`);
  } catch (e) {
    not(`${enst}: ${dersId}`, false, e.message);
  }
  d.ws.close();
}

// 5) Geçersiz cihaz
{
  const d = ders({ cihaz: "kisa", enstruman: "gitar", ders: "gitar-1" });
  await d.acildi.catch(() => {});
  const x = await d.bekleOlay((x) => x.type === "hoca.durdu", 5000, "durdu").catch(() => null);
  not("geçersiz cihaz reddedildi", x && x.kod === "cihaz", x ? x.kod : "gelmedi");
  d.ws.close();
  // Yabancı köken reddi yerelde denenemez: sunucu 127.0.0.1'den gelen her bağlantıya izin verir (yerelMi).
}

// 6) Alıştırma metinleri: sahte modelin gördüğü ilk alıştırma satırı (akort, bağlama tel adlarıyla)
{
  const d = ders({ cihaz: rastgeleCihaz(), enstruman: "baglama", ders: "baglama-1", adim: "2", platform: "android" });
  await d.acildi;
  await d.bekleOlay((x) => x.type === "hoca.hazir", 10000, "hazır").catch(() => null);
  await bekle(1000);
  const g = await fetch(MODEL + "/gunluk").then((r) => r.text());
  const satir = g.split("\n").filter((s) => s.includes(" alistirma ")).pop() || "";
  not("bağlama akort metni", /Alt tel La3/.test(satir) && /Orta tel Re4/.test(satir) && /oktav/.test(satir), satir.slice(satir.indexOf("alistirma"), satir.indexOf("alistirma") + 260));
  d.ws.close();
}

const kalan = sonuc.filter((s) => !s.ok).length;
console.log(`\n${sonuc.length - kalan}/${sonuc.length} geçti`);
process.exit(kalan ? 1 : 0);
