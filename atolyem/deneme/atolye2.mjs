// 2.0 denemesi (sunucu 0.13.0+, yerel düzen): yeni atölyeler (nakış, boncuk, kil) vitrinde ve kataloğda, İngilizceleri
// (en-US ABD yazımı, en-GB İngiliz yazımı), "Ne yapmak istiyorsun" ve "Yakında" listeleri, Keşfet akışı, Fotoğraftan
// yap (tur foto), ütü boncuğu deseni (tur piksel), örgü dışındaki atölyenin İngilizce dersi ve sürüme bağlı satış kapısı.
// Önce: atolyem/deneme/baslat.sh. Çalıştırma: node atolyem/deneme/atolye2.mjs (yaklaşık yarım dakika)
// Denemede atolye_durum, desen ve satış ayarları yazılır; sonda geri alınır.
import fs from "node:fs";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { fileURLToPath } from "node:url";

const S = "http://127.0.0.1:8787";
const MODEL = "http://127.0.0.1:8790";
const KOD = "yerel-test-kodu-1234";
const ATOLYEM = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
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
const gonder = async (yol, govde) => {
  const r = await fetch(S + yol, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(govde) });
  return { durum: r.status, j: await r.json().catch(() => null) };
};
const gunluk = async () => (await (await fetch(`${MODEL}/gunluk`)).text()).split("\n");
const cihaz = () => "deneme-20-" + randomBytes(8).toString("hex");
const oku = (yol) => JSON.parse(fs.readFileSync(path.join(ATOLYEM, yol), "utf8"));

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

const UK = /colour|jewellery|centre|anticlockwise|travelling|\bmum\b|baking paper/i;
const BUYUK = "data:image/jpeg;base64," + "A".repeat(40000);
const KUCUK = "data:image/jpeg;base64,/9j/4AAQ";

try {
  await ayar({ atolye_durum: "-", atolye_deneme: "-", desen_acik: "1", desen_deneme: "20", desen_cihaz_gunluk: "50", desen_ag_gunluk: "1000", ip_gunluk_sn: "100000", gunluk_tavan_sn: "100000", satis_surum: "-" });

  // 1) Vitrin: dört atölye, açıklama ve fotoğraf düğmesi, ne ve yakında
  let v = (await al("/api/vitrin?atolye=boncuk")).j;
  not("vitrinde dokuz atölye", v?.atolyeler?.map((a) => a.id).join() === "orgu,nakis,boncuk,kil,dikis,kagit,boya,mum-sabun,deri", v?.atolyeler?.map((a) => a.id).join());
  not("atölye açıklaması ve fotoğraf düğmesi", v.atolyeler.every((a) => a.aciklama && (a.id === "dikis" || a.foto_dugme)), JSON.stringify(v.atolyeler.map((a) => a.foto_dugme)));
  not("boncuk rafları (viral, Dünyadan)", v.raflar.some((r) => r.id === "viral" && r.projeler.length === 5) && v.raflar.some((r) => r.id === "kultur" && r.projeler.length === 3));
  const aksesuar = v.ne.find((n) => n.id === "aksesuar");
  not("Ne yapılır: aksesuar altı atölyeden", aksesuar && new Set(aksesuar.kaynak.map((k) => k.atolye)).size === 6 && aksesuar.kaynak.length === 7, JSON.stringify(aksesuar));
  // Beş atölye artık kapalı kayıt olarak duruyor; "yakında" listesi boş.
  not("yakında listesi boş", Array.isArray(v.yakinda) && v.yakinda.length === 0, JSON.stringify(v.yakinda));
  v = (await al("/api/vitrin?atolye=kil&dil=en-US")).j;
  not("en-US vitrin ABD yazımı", v.atolyeler.find((a) => a.id === "boncuk").ad === "Beads and jewelry" && v.ne.some((n) => n.ad === "Jewelry") && !UK.test(JSON.stringify(v, (k, x) => (["id", "atolye", "kategori", "ne", "projeler", "proje"].includes(k) && (typeof x === "string" || x?.every?.((y) => typeof y === "string")) ? undefined : x))));
  v = (await al("/api/vitrin?atolye=kil&dil=en-GB")).j;
  not("en-GB vitrin İngiliz yazımı", v.atolyeler.find((a) => a.id === "boncuk").ad === "Beads and jewellery" && v.ne.some((n) => n.ad === "Jewellery"));

  // 2) Kataloglar: Türkçe ve İngilizce aynı kimlik ve adım sayısı
  for (const at of ["boncuk", "kil", "nakis"]) {
    const tr = (await al(`/api/projeler?atolye=${at}`)).j.projeler;
    const us = (await al(`/api/projeler?atolye=${at}&dil=en-US`)).j.projeler;
    const gb = (await al(`/api/projeler?atolye=${at}&dil=en-GB`)).j.projeler;
    const ayni = (a, b) => a.map((p) => `${p.id}:${p.adimlar.length}`).join() === b.map((p) => `${p.id}:${p.adimlar.length}`).join();
    not(`${at}: Türkçe ve İngilizce eş`, tr.length === oku(`web/atolyeler/${at}.json`).projeler.length && ayni(tr, us) && ayni(tr, gb), `${tr.length}/${us.length}/${gb.length}`);
    not(`${at}: en-US'te İngiliz yazımı kalmadı`, !UK.test(JSON.stringify(us)));
    not(`${at}: kimlikler çevrilmedi`, us.every((p, i) => p.id === tr[i].id && p.seviye === tr[i].seviye && JSON.stringify(p.kategori) === JSON.stringify(tr[i].kategori)));
  }
  const gbBoncuk = JSON.stringify((await al("/api/projeler?atolye=boncuk&dil=en-GB")).j.projeler);
  not("en-GB kataloğu İngiliz yazımında", /colour/.test(gbBoncuk));

  // 3) Akış
  let a = (await al("/api/akis")).j;
  const kaynakKart = oku("web/akis.json").kartlar.length;
  not("akış kartları", a.ok && a.kartlar.length === kaynakKart && a.kartlar.every((k) => k.baslik && k.metin && k.proje), `${a.kartlar.length}/${kaynakKart}`);
  const projeVar = async (k) => (await al(`/api/projeler?atolye=${k.atolye}&k=2`)).j.projeler.some((p) => p.id === k.proje);
  let hepsi = true;
  for (const k of a.kartlar) if (!(await projeVar(k))) hepsi = false;
  not("akıştaki her proje katalogda", hepsi);
  a = (await al("/api/akis?dil=en-US")).j;
  not("akış en-US ABD yazımı", a.kartlar.length === kaynakKart && !UK.test(JSON.stringify(a)) && a.kartlar.some((k) => /Colorful/.test(k.baslik)));
  await ayar({ atolye_durum: "kil=kapali" });
  a = (await al("/api/akis")).j;
  not("kapalı atölyenin kartı akışta yok", a.kartlar.length > 0 && !a.kartlar.some((k) => k.atolye === "kil"));
  v = (await al("/api/vitrin")).j;
  not("kapalı atölye vitrinde yok", !v.atolyeler.some((x) => x.id === "kil"));
  await ayar({ atolye_durum: "-" });

  // 4) Fotoğraftan yap
  const c1 = cihaz();
  let r = await gonder("/api/desen", { cihaz: c1, tur: "foto", gorseller: [BUYUK] });
  const fp = r.j?.proje;
  not("fotoğraftan yap: tarif", r.j?.ok && fp?.id?.startsWith("desen-") && fp.atolye === "kil" && fp.kaynak === "foto" && fp.adimlar.length === 4 && fp.renk === "#DD946F", JSON.stringify(r.j).slice(0, 200));
  not("fotoğraftan yap: benzer yalnız katalogdan, tekrarsız", JSON.stringify(r.j?.benzer) === JSON.stringify(["kil-papatya-tabak", "kil-mumluk"]) && r.j?.emin === true, JSON.stringify(r.j?.benzer));
  let g = await gunluk();
  not("modele katalog ve atölyeler gitti", g.some((x) => /foto secili=yok katalog=(\d+)/.test(x) && +x.match(/katalog=(\d+)/)[1] >= 40), g.filter((x) => x.includes("foto ")).slice(-1)[0]);
  r = await gonder("/api/desen", { cihaz: c1, tur: "foto", atolye: "boncuk", gorseller: [BUYUK] });
  not("fotoğraftan yap: seçilen atölye", r.j?.ok && r.j.proje.atolye === "boncuk");
  r = await gonder("/api/desen", { cihaz: c1, tur: "foto", gorseller: [KUCUK] });
  not("fotoğraftan yap: el işi yoksa neden ve benzer", r.j && r.j.ok === false && r.j.kod === "foto_yok" && r.j.neden && Array.isArray(r.j.benzer));
  r = await gonder("/api/desen", { cihaz: c1, tur: "foto", gorseller: [BUYUK], dil: "en-US" });
  not("fotoğraftan yap İngilizce: hata metni ve tarif", r.j?.ok === true);

  // 5) Ütü boncuğu deseni
  const satir = (s) => s.padEnd(10, ".");
  const px = { g: 10, y: 10, renkler: ["kirmizi", "yesil", "beyaz"], satirlar: ["....bb....", "...bbbb...", "..aaaaaa..", ".aacaacaa.", ".aaaaaaaa.", ".acaaaaca.", "..aaaaaa..", "...aaaa...", "....aa....", ".........."].map(satir) };
  r = await gonder("/api/desen", { cihaz: c1, tur: "piksel", piksel: px, baslik: "Çileğim" });
  const pp = r.j?.proje;
  const toplam = px.satirlar.join("").replace(/\./g, "").length;
  not("piksel: proje ve adımlar", r.j?.ok && pp.kaynak === "piksel" && pp.atolye === "boncuk" && pp.adimlar.length === 1 + 4 + 1 && pp.baslik === "Çileğim" && pp.alt.includes(String(toplam)), JSON.stringify(pp && { a: pp.adimlar.length, alt: pp.alt }));
  not("piksel: satır metni", pp && /3\. sıra: 2 boş, 6 kırmızı/.test(pp.adimlar[1].anlatim) && pp.adimlar[1].hedef === "12 boncuk", pp && pp.adimlar[1].anlatim);
  not("piksel: renk sayıları", pp && pp.malzemeler.some((m) => m === "kırmızı: " + px.satirlar.join("").split("a").length - 1 + " boncuk" || /kırmızı: \d+ boncuk/.test(m)));
  r = await gonder("/api/desen", { cihaz: c1, tur: "piksel", piksel: { ...px, satirlar: px.satirlar.slice(1) } });
  not("piksel: bozuk desen reddedilir", r.durum === 400 && r.j?.kod === "piksel");
  r = await gonder("/api/desen", { cihaz: c1, tur: "piksel", piksel: { ...px, renkler: ["kirmizi", "altin", "beyaz"] } });
  not("piksel: palette olmayan renk reddedilir", r.durum === 400);
  // Ütü boncuğu yapay zekâ kullanmaz: desen hakkından düşmez.
  const c3 = cihaz();
  const hakOnce = (await al(`/api/durum?cihaz=${c3}`)).j?.desen?.kalan;
  r = await gonder("/api/desen", { cihaz: c3, tur: "piksel", piksel: px });
  const hakSonra = (await al(`/api/durum?cihaz=${c3}`)).j?.desen?.kalan;
  not("piksel: desen hakkından düşmez", r.j?.ok && r.j.proje.id.length === "desen-".length + 18 && r.j.proje.id.startsWith("desen-px") && typeof hakOnce === "number" && hakSonra === hakOnce, `${hakOnce} → ${hakSonra}`);
  r = await gonder("/api/desen", { cihaz: c1, tur: "piksel", piksel: px, dil: "en-US" });
  not("piksel İngilizce (ABD)", r.j?.ok && /Row 3: 2 gap, 6 red/.test(r.j.proje.adimlar[1].anlatim) && r.j.proje.adimlar.at(-1).anlatim.includes("color") === false && /Iron the design/.test(r.j.proje.adimlar.at(-1).baslik));

  // 6) Dersler: örgü dışındaki atölyenin İngilizcesi, fotoğraftan ve pikselden yapılan projeler
  let o = await ders(`cihaz=${cihaz()}&proje=kil-mantar&atolye=kil&dil=en-US`);
  g = await gunluk();
  not("kil İngilizce ders açılır", o.hazir && !o.durdu, JSON.stringify(o));
  not("İngilizce kil hocası", g.some((x) => x.includes("role shaping air-dry clay and polymer clay")), g.filter((x) => x.includes("role")).slice(-1)[0]);
  o = await ders(`cihaz=${cihaz()}&proje=nakis-cicek-buketi&atolye=nakis&dil=en-GB`);
  g = await gunluk();
  not("nakış İngiliz İngilizcesi dersi", o.hazir && g.some((x) => x.includes("role hand embroidery, sashiko")));
  o = await ders(`cihaz=${c1}&proje=${fp.id}`);
  g = await gunluk();
  not("fotoğraftan yapılan kil projesi: kil hocası", o.hazir && g.some((x) => x.includes("rol fırın istemeyen kil")) && g.some((x) => x.includes("foto-notu")), g.filter((x) => /rol |foto-notu/.test(x)).slice(-2).join(" | "));
  o = await ders(`cihaz=${c1}&proje=${pp.id}&dil=en-US`);
  g = await gunluk();
  not("piksel projesi İngilizce: boncuk hocası", o.hazir && g.some((x) => x.includes("role bead stringing")) && g.some((x) => x.includes("photo-note")));
  await ayar({ atolye_durum: "kil=kapali" });
  o = await ders(`cihaz=${cihaz()}&proje=kil-mantar&atolye=kil&dil=en-US`);
  not("kapalı atölyenin dersi açılmaz", o.durdu === "atolye", JSON.stringify(o));
  await ayar({ atolye_durum: "-" });
  o = await ders(`cihaz=${cihaz()}&proje=tig-ilk-adim&dil=en-US`);
  g = await gunluk();
  not("örgü İngilizce dersi aynı (US terimleri)", o.hazir && g.some((x) => /project Project: .* \| US/.test(x)));

  // 7) Satış kapısı
  await ayar({ satis_acik: "1", satis_surum: "2.0.0" });
  const d = async (s) => (await al(`/api/durum?cihaz=${c1}${s}`)).j;
  const [eski, yok, yeni] = [await d("&surum=1.2.0"), await d(""), await d("&surum=2.0.0")];
  not("satış kapısı: 1.x ve sürümsüz kapalı, 2.0 açık", !eski.satis && !yok.satis && !eski.rc && yeni.satis === true, `${eski.satis}/${yok.satis}/${yeni.satis}`);
  await ayar({ satis_surum: "-" });
  not("satış kapısı temizlenince hepsi açık", (await d("")).satis === true);
} catch (e) {
  not("beklenmeyen hata", false, String(e && e.stack || e));
} finally {
  await ayar({ atolye_durum: "-", atolye_deneme: "-", satis_acik: "0", satis_surum: "-", desen_deneme: "1", desen_cihaz_gunluk: "10", desen_ag_gunluk: "6", ip_gunluk_sn: "2400", gunluk_tavan_sn: "18000" }).catch(() => {});
}
const kalan = sonuc.filter((x) => !x.ok).length;
console.log(`\n${sonuc.length - kalan}/${sonuc.length} geçti`);
process.exit(kalan ? 1 : 0);
