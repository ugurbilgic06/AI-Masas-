// Atölyeler ve vitrin denemesi (sunucu 0.10.0, yerel düzen): /api/vitrin rafları ve kategorileri, /api/projeler'in
// parametresiz hâlinin değişmediği, kapalı ve iç denemedeki atölye, deneme kodu, başka atölyenin canlı dersi.
// Önce: atolyem/deneme/baslat.sh. Çalıştırma: node atolyem/deneme/atolye.mjs (yaklaşık yarım dakika)
// Denemede atolye_durum ve atolye_deneme yazılır, ağ ve gün tavanı yükseltilir; sonda hepsi geri alınır.
import fs from "node:fs";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { fileURLToPath } from "node:url";

const S = "http://127.0.0.1:8787";
const MODEL = "http://127.0.0.1:8790";
const KOD = "yerel-test-kodu-1234";
const DENEME = "yerel-dikis-" + randomBytes(3).toString("hex");
const ATOLYEM = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const sonuc = [];
const not = (ad, ok, ek = "") => {
  sonuc.push({ ad, ok });
  console.log(ok ? "GEÇTİ" : "KALDI", "·", ad, ek ? `· ${ek}` : "");
};
async function ayar(alanlar) {
  const r = await fetch(`${S}/yonetim/ayar?kod=${KOD}`, { method: "POST", body: new URLSearchParams(alanlar), redirect: "manual" });
  if (r.status !== 303) throw new Error("ayar kaydedilemedi: " + r.status);
}
const al = async (yol) => {
  const r = await fetch(S + yol);
  return { durum: r.status, j: await r.json().catch(() => null) };
};
const gunluk = async () => (await (await fetch(`${MODEL}/gunluk`)).text()).split("\n");

// Kısa canlı ders: hazır ya da durdu olayını bekler, sonra kapatır.
function ders(sorgu, sureMs = 2500) {
  return new Promise((coz) => {
    const ws = new WebSocket(`ws://127.0.0.1:8787/api/canli?platform=deneme&adim=0&${sorgu}`);
    const olay = {};
    ws.onmessage = (m) => {
      let x = {};
      try { x = JSON.parse(m.data); } catch {}
      if (x.type === "atolyem.hazir") olay.hazir = true;
      if (x.type === "atolyem.durdu") olay.durdu = x.kod;
    };
    const t = setTimeout(() => ws.close(1000, "bitti"), sureMs);
    ws.onclose = () => { clearTimeout(t); setTimeout(() => coz(olay), 800); };
  });
}

const raflar = (v) => v.raflar.map((r) => (r.tur === "liste" || r.tur === "tek" ? `${r.tur}:${r.id}` : r.tur)).join(",");

try {
  await ayar({ atolye_durum: "-", atolye_deneme: "-", ucretsiz_sn: "600", ip_gunluk_sn: "100000", gunluk_tavan_sn: "100000" });

  // 1) Varsayılan: yalnız örgü; boş raf (viral) düşer, kategoriler projesi olanlardır
  let v = (await al("/api/vitrin")).j;
  not("yalnız örgü görünür", v && v.ok && v.atolye === "orgu" && v.atolyeler.map((a) => a.id).join() === "orgu", JSON.stringify(v && v.atolyeler));
  not("örgü rafları", v && raflar(v) === "devam,kategoriler,tek:haftanin,liste:yeni-baslayan,liste:aksam,liste:tum,kendi", v && raflar(v));
  const katalog = JSON.parse(fs.readFileSync(path.join(ATOLYEM, "web/projeler.json"), "utf8")).projeler;
  const kategoriSayisi = (id) => katalog.filter((p) => (p.kategori || []).includes(id)).length;
  not(
    "kategoriler projesi olanlar, dosyadaki sırayla",
    v && v.kategoriler.length > 0 && v.kategoriler.every((k) => k.sayi === kategoriSayisi(k.id) && k.sayi > 0),
    v && v.kategoriler.map((k) => `${k.id}:${k.sayi}`).join(","),
  );
  const tum = v && v.raflar.find((r) => r.id === "tum");
  not("bütün projeler rafında serbest yok", !!tum && tum.projeler.length === katalog.length - 1 && !tum.projeler.includes("serbest"), tum && String(tum.projeler.length));
  const aksam = v && v.raflar.find((r) => r.id === "aksam");
  not("akşam rafı 45 dk ve altı", !!aksam && aksam.projeler.every((id) => { const p = katalog.find((x) => x.id === id); return p && p.sure_dk > 0 && p.sure_dk <= 45; }), aksam && aksam.projeler.join(","));

  // 2) 1.0 ve 1.1'in çağrısı değişmedi
  const p0 = await al("/api/projeler");
  not("/api/projeler parametresiz aynı", p0.durum === 200 && JSON.stringify(p0.j.projeler) === JSON.stringify(katalog));
  const p1 = await al("/api/projeler?atolye=orgu");
  not("/api/projeler?atolye=orgu aynı", p1.durum === 200 && JSON.stringify(p1.j.projeler) === JSON.stringify(katalog));

  // 3) Kapalı atölye görünmez, kataloğu ve dersi açılmaz
  const p2 = await al("/api/projeler?atolye=dikis");
  not("kapalı atölyenin kataloğu 404", p2.durum === 404 && p2.j.projeler.length === 0, String(p2.durum));
  v = (await al("/api/vitrin?atolye=dikis")).j;
  not("kapalı atölye istenince örgü döner", v && v.atolye === "orgu" && v.atolyeler.length === 1);
  const d0 = await ders(`cihaz=atolye-${randomBytes(8).toString("hex")}&proje=dikis-dugme-sokuk&atolye=dikis`);
  not("kapalı atölyenin dersi açılmaz", d0.durdu === "atolye" && !d0.hazir, JSON.stringify(d0));

  // 4) İç deneme: yalnız doğru kodu giren görür
  await ayar({ atolye_durum: "dikis=deneme", atolye_deneme: `dikis=${DENEME}` });
  v = (await al("/api/vitrin")).j;
  not("kodsuz cihaz dikişi görmez", v && v.atolyeler.length === 1);
  v = (await al("/api/vitrin?deneme=yanlis-kod-123")).j;
  not("yanlış kodla görünmez", v && v.atolyeler.length === 1);
  v = (await al(`/api/vitrin?deneme=${DENEME}`)).j;
  not("doğru kodla dikiş görünür (deneme)", v && v.atolyeler.map((a) => `${a.id}:${a.durum}`).join() === "orgu:acik,dikis:deneme" && v.atolye === "orgu", JSON.stringify(v && v.atolyeler));
  v = (await al(`/api/vitrin?atolye=dikis&deneme=${DENEME}`)).j;
  not("dikiş vitrini", v && v.atolye === "dikis" && raflar(v) === "devam,kategoriler,liste:yeni-baslayan,liste:tum,kendi" && v.kategoriler.length === 6, v && `${raflar(v)} · ${v.kategoriler.map((k) => k.id).join(",")}`);
  const p3 = await al(`/api/projeler?atolye=dikis&deneme=${DENEME}`);
  not("dikiş kataloğu", p3.durum === 200 && p3.j.projeler.length >= 3 && p3.j.projeler.some((p) => p.id === "serbest"), p3.j && p3.j.projeler.map((p) => p.id).join(","));

  // 5) Dikiş dersi dikiş hocasıyla, örgü dersi bugünkü hocayla açılır
  let once = (await gunluk()).length;
  const d1 = await ders(`cihaz=atolye-${randomBytes(8).toString("hex")}&proje=dikis-dugme-sokuk&atolye=dikis&deneme=${DENEME}`);
  let yeni = (await gunluk()).slice(once);
  not("dikiş dersi açıldı", !!d1.hazir && !d1.durdu, JSON.stringify(d1));
  not("dikiş hocasının rolü", yeni.some((s) => s.includes("rol el dikişi, onarım, nakış")), yeni.filter((s) => s.includes(" rol ")).join(" | "));
  not("dikiş projesi talimatta", yeni.some((s) => s.includes("Proje: Düğme dikme ve sökük onarımı")));
  const d2 = await ders(`cihaz=atolye-${randomBytes(8).toString("hex")}&proje=dikis-dugme-sokuk&atolye=dikis&deneme=yanlis-kod-123`);
  not("yanlış kodla dikiş dersi açılmaz", d2.durdu === "atolye" && !d2.hazir, JSON.stringify(d2));
  once = (await gunluk()).length;
  const d3 = await ders(`cihaz=atolye-${randomBytes(8).toString("hex")}&proje=tig-ilk-adim`);
  yeni = (await gunluk()).slice(once);
  not("örgü dersi bugünkü hocayla", !!d3.hazir && yeni.some((s) => s.includes("rol örgü, tığ işi ve amigurumi")) && yeni.some((s) => s.includes("Proje: Tığ işine ilk adım")), yeni.filter((s) => s.includes(" rol ")).join(" | "));

  // 6) Durum ayarı açık yapınca kodsuz da görünür; temizleyince yine kapalı
  await ayar({ atolye_durum: "dikis=acik" });
  v = (await al("/api/vitrin")).j;
  not("açık atölye herkese görünür", v && v.atolyeler.map((a) => `${a.id}:${a.durum}`).join() === "orgu:acik,dikis:acik");
  await ayar({ atolye_durum: "-", atolye_deneme: "-" });
  v = (await al(`/api/vitrin?deneme=${DENEME}`)).j;
  not("ayar temizlenince dikiş kapalı", v && v.atolyeler.length === 1);
} catch (e) {
  not("beklenmeyen hata", false, String(e && e.stack || e));
} finally {
  await ayar({ atolye_durum: "-", atolye_deneme: "-", ip_gunluk_sn: "2400", gunluk_tavan_sn: "18000" }).catch(() => {});
}
const gecen = sonuc.filter((x) => x.ok).length;
console.log(`ÖZET: ${gecen}/${sonuc.length} geçti`);
process.exit(gecen === sonuc.length ? 0 : 1);
