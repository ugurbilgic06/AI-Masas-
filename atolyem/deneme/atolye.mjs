// Atölyeler ve vitrin denemesi (sunucu 0.10.0+, yerel düzen): /api/vitrin rafları ve kategorileri (Türkçe ve İngilizce),
// /api/projeler'in parametresiz hâlinin değişmediği, 1.2 kataloğunun (katalog: 2) yalnız k=2'ye ya da katalog_acik 2'ye
// açıldığı (site ve site haritası dahil), kapalı ve iç denemedeki atölye, deneme kodu, başka atölyenin canlı dersi.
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

// 2.0 atölyeleri (nakış, boncuk, kil) web/atolyeler.json'da açık; bu deneme 1.2 davranışını ölçer, onları kapalı tutar
// (2.0 denemesi: atolye2.mjs).
const KAPALI_20 = "nakis=kapali,boncuk=kapali,kil=kapali,kagit=kapali,boya=kapali,mum-sabun=kapali,deri=kapali";
// 25 Aralık 2026: beş atölye daha açık; kapalı hâli denemek için dikiş de ayarla kapatılır.
const HEPSI_KAPALI = "dikis=kapali," + KAPALI_20;
const raflar = (v) => v.raflar.map((r) => (r.tur === "liste" || r.tur === "tek" ? `${r.tur}:${r.id}` : r.tur)).join(",");

try {
  await ayar({ atolye_durum: HEPSI_KAPALI, atolye_deneme: "-", ucretsiz_sn: "600", ip_gunluk_sn: "100000", gunluk_tavan_sn: "100000" });

  // 1) Varsayılan: yalnız örgü; boş raf düşer (viral ve yeni, projesi yoksa), kategoriler projesi olanlardır
  await ayar({ katalog_acik: "1" });
  let v = (await al("/api/vitrin")).j;
  not("yalnız örgü görünür", v && v.ok && v.atolye === "orgu" && v.atolyeler.map((a) => a.id).join() === "orgu", JSON.stringify(v && v.atolyeler));
  const katalog = JSON.parse(fs.readFileSync(path.join(ATOLYEM, "web/projeler.json"), "utf8")).projeler;
  const yeniMi = (p) => { const m = String(p.eklendi || "").match(/^(\d{4})-(\d{2})-(\d{2})$/); if (!m) return false; const f = Date.now() - Date.UTC(+m[1], +m[2] - 1, +m[3]); return f >= 0 && f < 14 * 86400e3; };
  const islenir = katalog.filter((p) => p.id !== "serbest");
  const beklenenRaflar = ["devam", "kategoriler", islenir.some((p) => (p.etiket || []).includes("viral")) && "liste:viral", "tek:haftanin", islenir.some(yeniMi) && "liste:yeni", "liste:yeni-baslayan", "liste:aksam", "liste:tum", "kendi"].filter(Boolean).join(",");
  not("örgü rafları", v && raflar(v) === beklenenRaflar, v && raflar(v));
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

  // 1b) İngilizce vitrin: atölye, kategori ve raf adları İngilizce; kimlikler ve sıra aynı
  const ve = (await al("/api/vitrin?dil=en-US")).j;
  not(
    "İngilizce vitrin adları",
    ve && ve.atolyeler[0].ad === "Knitting and crochet" && ve.atolyeler[0].kisa === "Yarn" && raflar(ve) === raflar(v) &&
      ve.kategoriler.map((k) => k.id).join() === v.kategoriler.map((k) => k.id).join() && ve.kategoriler.every((k, i) => k.ad && k.ad !== v.kategoriler[i].ad || k.id === "amigurumi"),
    ve && ve.kategoriler.map((k) => k.ad).join(","),
  );
  const rafEn = (id) => ve && ve.raflar.find((r) => r.id === id);
  not("İngilizce raf başlıkları", rafEn("tum")?.baslik === "All projects" && rafEn("aksam")?.alt === "45 minutes or less" && rafEn("haftanin")?.baslik === "Project of the week", JSON.stringify(rafEn("aksam")));
  not("Türkçe vitrin adları değişmedi", v && v.atolyeler[0].ad === "Örgü ve tığ" && v.raflar.find((r) => r.id === "tum")?.baslik === "Bütün projeler");

  // 2) 1.0 ve 1.1'in çağrısı değişmedi: 1.2 kataloğu (katalog: 2) gitmez, ilk dokuz proje aynı sırayla gider
  const eskiKatalog = katalog.filter((p) => !(+p.katalog > 1));
  const ILK = "tig-ilk-adim,tig-yilbasi-yildizi,amigurumi-top,sis-ilk-orgu,tig-bardak-alti,tig-buyukanne-karesi,amigurumi-cilek,sis-lastik-orgu,serbest";
  const p0 = await al("/api/projeler");
  not("/api/projeler parametresiz aynı", p0.durum === 200 && JSON.stringify(p0.j.projeler) === JSON.stringify(eskiKatalog) && p0.j.projeler.map((p) => p.id).join() === ILK, p0.j && String(p0.j.projeler.length));
  const p1 = await al("/api/projeler?atolye=orgu");
  not("/api/projeler?atolye=orgu aynı", p1.durum === 200 && JSON.stringify(p1.j.projeler) === JSON.stringify(eskiKatalog));
  const pe = await al("/api/projeler?dil=en-US");
  not("İngilizce katalog da yalnız ilk dokuz", pe.durum === 200 && pe.j.projeler.map((p) => p.id).join() === ILK, pe.j && String(pe.j.projeler.length));

  // 2b) 1.2 uygulaması k=2 ile hepsini alır; site ve site haritası ayardan bağımsız hepsini gösterir (0.13.10: mağazadaki
  // uygulama 2.0'dan beri hepsini açıyor)
  const yeniProje = katalog.find((p) => +p.katalog > 1);
  const pk = await al("/api/projeler?k=2");
  not("k=2 bütün katalog", pk.durum === 200 && JSON.stringify(pk.j.projeler) === JSON.stringify(katalog), pk.j && String(pk.j.projeler.length));
  const pke = await al("/api/projeler?k=2&dil=en-GB");
  not("k=2 İngilizce bütün katalog", pke.durum === 200 && pke.j.projeler.map((p) => p.id).join() === katalog.map((p) => p.id).join());
  const metin = async (yol) => { const r = await fetch(S + yol); return { durum: r.status, t: await r.text() }; };
  const sp = await metin(`/p/${yeniProje.id}`), sh = await metin("/sitemap.xml"), si = await metin("/indir");
  not("site yeni projeyi de gösterir", sp.durum === 200 && ["tig-ilk-adim", yeniProje.id].every((id) => sh.t.includes(`/p/${id}<`) && si.t.includes(`/p/${id}"`)), `${sp.durum}`);
  await ayar({ katalog_acik: "2" });
  const p4 = await al("/api/projeler");
  not("katalog_acik 2: eski uygulamaya da açık", p4.j && p4.j.projeler.length === katalog.length, String(p4.j && p4.j.projeler.length));
  await ayar({ katalog_acik: "1" });
  const p5 = await al("/api/projeler");
  not("katalog_acik 1'e dönünce yine kapalı", p5.j && p5.j.projeler.map((p) => p.id).join() === ILK);

  // 3) Kapalı atölye görünmez, kataloğu ve dersi açılmaz
  const p2 = await al("/api/projeler?atolye=dikis");
  not("kapalı atölyenin kataloğu 404", p2.durum === 404 && p2.j.projeler.length === 0, String(p2.durum));
  v = (await al("/api/vitrin?atolye=dikis")).j;
  not("kapalı atölye istenince örgü döner", v && v.atolye === "orgu" && v.atolyeler.length === 1);
  const d0 = await ders(`cihaz=atolye-${randomBytes(8).toString("hex")}&proje=dikis-dugme-sokuk&atolye=dikis`);
  not("kapalı atölyenin dersi açılmaz", d0.durdu === "atolye" && !d0.hazir, JSON.stringify(d0));

  const dikisKatalog = JSON.parse(fs.readFileSync(path.join(ATOLYEM, "web/atolyeler/dikis.json"), "utf8")).projeler;

  // 4) İç deneme: yalnız doğru kodu giren görür
  await ayar({ atolye_durum: "dikis=deneme," + KAPALI_20, atolye_deneme: `dikis=${DENEME}` });
  v = (await al("/api/vitrin")).j;
  not("kodsuz cihaz dikişi görmez", v && v.atolyeler.length === 1);
  v = (await al("/api/vitrin?deneme=yanlis-kod-123")).j;
  not("yanlış kodla görünmez", v && v.atolyeler.length === 1);
  v = (await al(`/api/vitrin?deneme=${DENEME}`)).j;
  not("doğru kodla dikiş görünür (deneme)", v && v.atolyeler.map((a) => `${a.id}:${a.durum}`).join() === "orgu:acik,dikis:deneme" && v.atolye === "orgu", JSON.stringify(v && v.atolyeler));
  v = (await al(`/api/vitrin?atolye=dikis&deneme=${DENEME}`)).j;
  not("dikiş vitrini", v && v.atolye === "dikis" && raflar(v) === "devam,kategoriler,liste:yeni-baslayan,liste:tum,kendi" && v.kategoriler.map((k) => k.id).join() === "giyim,makine,aksesuar,onarim,el-dikisi,ev-tekstili,hediye", v && `${raflar(v)} · ${v.kategoriler.map((k) => k.id).join(",")}`);
  const p3 = await al(`/api/projeler?atolye=dikis&deneme=${DENEME}`);
  // 2.1: kalıp projeleri ("katalog": 3) yalnız k=3 gönderen uygulamaya; 1.2 ve 2.0 k=2 gönderir.
  not("dikiş kataloğu", p3.durum === 200 && p3.j.projeler.map((p) => p.id).join() === dikisKatalog.filter((p) => !p.kalip).map((p) => p.id).join(), p3.j && p3.j.projeler.map((p) => p.id).join(","));
  const p3k = await al(`/api/projeler?atolye=dikis&k=3&deneme=${DENEME}`);
  not("dikiş kataloğu k=3 (2.1)", p3k.durum === 200 && p3k.j.projeler.length === dikisKatalog.length && p3k.j.projeler.filter((p) => p.kalip).length === 3, p3k.j && p3k.j.projeler.map((p) => p.id).join(","));

  // 5) Dikiş dersi dikiş hocasıyla, örgü dersi bugünkü hocayla açılır
  let once = (await gunluk()).length;
  const d1 = await ders(`cihaz=atolye-${randomBytes(8).toString("hex")}&proje=dikis-dugme-sokuk&atolye=dikis&deneme=${DENEME}`);
  let yeni = (await gunluk()).slice(once);
  not("dikiş dersi açıldı", !!d1.hazir && !d1.durdu, JSON.stringify(d1));
  not("dikiş hocasının rolü", yeni.some((s) => s.includes("rol el dikişi, onarım, dikiş makinesinde temel dikiş ve ölçüden kalıpla")), yeni.filter((s) => s.includes(" rol ")).join(" | "));
  not("dikiş projesi talimatta", yeni.some((s) => s.includes("Proje: Düğme dikme ve sökük onarımı")));
  const d2 = await ders(`cihaz=atolye-${randomBytes(8).toString("hex")}&proje=dikis-dugme-sokuk&atolye=dikis&deneme=yanlis-kod-123`);
  not("yanlış kodla dikiş dersi açılmaz", d2.durdu === "atolye" && !d2.hazir, JSON.stringify(d2));
  once = (await gunluk()).length;
  const d3 = await ders(`cihaz=atolye-${randomBytes(8).toString("hex")}&proje=tig-ilk-adim`);
  yeni = (await gunluk()).slice(once);
  not("örgü dersi bugünkü hocayla", !!d3.hazir && yeni.some((s) => s.includes("rol örgü, tığ işi ve amigurumi")) && yeni.some((s) => s.includes("Proje: Tığ işine ilk adım")), yeni.filter((s) => s.includes(" rol ")).join(" | "));

  // 6) Durum ayarı açık yapınca kodsuz da görünür; temizleyince yine kapalı
  await ayar({ atolye_durum: "dikis=acik," + KAPALI_20 });
  v = (await al("/api/vitrin")).j;
  not("açık atölye herkese görünür", v && v.atolyeler.map((a) => `${a.id}:${a.durum}`).join() === "orgu:acik,dikis:acik");
  await ayar({ atolye_durum: HEPSI_KAPALI, atolye_deneme: "-" });
  v = (await al(`/api/vitrin?deneme=${DENEME}`)).j;
  not("ayar temizlenince dikiş kapalı", v && v.atolyeler.length === 1);
} catch (e) {
  not("beklenmeyen hata", false, String(e && e.stack || e));
} finally {
  await ayar({ atolye_durum: "-", atolye_deneme: "-", katalog_acik: "1", ip_gunluk_sn: "2400", gunluk_tavan_sn: "18000" }).catch(() => {});
}
const gecen = sonuc.filter((x) => x.ok).length;
console.log(`ÖZET: ${gecen}/${sonuc.length} geçti`);
process.exit(gecen === sonuc.length ? 0 : 1);
