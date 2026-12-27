// 2.1 denemesi (sunucu 0.14.0+, yerel düzen): ölçüden kalıp (tur kalip). Sunucu kalıbın sayılarıyla dikiş adımlarını
// yazar (Türkçe, en-US inç ve ABD yazımı, en-GB), bozuk kalıbı reddeder, kayıt desen hakkından düşmez, günlük tavan
// çalışır; dikiş kataloğunda kalıp projeleri ("katalog": 3) yalnız k=3 gönderen uygulamaya gider; kalıp projesinin
// dersi dikiş hocasıyla açılır (atölye kapalıyken de).
// Önce: atolyem/deneme/baslat.sh. Çalıştırma: node atolyem/deneme/kalip.mjs (yaklaşık 20 saniye)
// Denemede atolye_durum ve desen ayarları yazılır; sonda geri alınır.
import { randomBytes } from "node:crypto";
import fs from "node:fs";

const S = "http://127.0.0.1:8787";
const MODEL = "http://127.0.0.1:8790";
const KOD = "yerel-test-kodu-1234";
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
const cihaz = () => "deneme-21-" + randomBytes(8).toString("hex");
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

// Uygulamanın kalipOzeti'nin örnekleri (uygulama/src/icerik/kalip.ts varsayılan ölçüleri).
const KESE = { tur: "kese", olculer: { en: 30, boy: 35 }, degerler: { kesim_en: 32, kesim_boy: 39.5, ip: 85, tunel: 2.5, kivir: 1, pay: 1, kumas_boy: 45, kumas_en: 110 }, birim: "cm", kagit: "A4" };
const ETEK = { tur: "etek", olculer: { bel: 72, basen: 98, boy: 60 }, degerler: { lastik: 67.5, lastik_en: 3, yan_pay: 1.5, tunel: 4.5, kivir: 1, uc_pay: 3, kumas_boy: 145, kumas_en: 140 }, birim: "in", kagit: "Letter" };
const TISORT = { tur: "tisort", olculer: { gogus: 96, boy: 68, omuz: 44, kol: 20 }, degerler: { pay: 1, uc_pay: 2.5, bant_en: 37.5, bant_boy: 6, kumas_boy: 105, kumas_en: 150 }, birim: "cm", kagit: "A4" };
const UK = /colour|centre|overlocker|viscose|(?<!pin ?)cushion|towards/i;

try {
  await ayar({ atolye_durum: "-", atolye_deneme: "-", desen_acik: "1", desen_deneme: "20", ip_gunluk_sn: "100000", gunluk_tavan_sn: "100000" });

  // 1) Türkçe kese: adımlar kalıbın sayılarıyla
  const c1 = cihaz();
  const hakOnce = (await al(`/api/durum?cihaz=${c1}`)).j?.desen?.kalan;
  let r = await gonder("/api/desen", { cihaz: c1, tur: "kalip", kalip: KESE });
  const kp = r.j?.proje;
  not("kese: proje kaydedildi", r.j?.ok && kp.id.startsWith("desen-kp") && kp.id.length === "desen-".length + 18 && kp.kaynak === "kalip" && kp.atolye === "dikis" && kp.desen === true, JSON.stringify(r.j && { ok: r.j.ok, id: kp?.id, kod: r.j.kod }));
  not("kese: 7 adım ve ölçüler", kp && kp.adimlar.length === 7 && kp.baslik === "Büzgülü kese" && kp.alt === "En 30 cm · Boy 35 cm" && kp.adimlar[0].hedef === "2 parça, 32 cm × 39,5 cm" && kp.adimlar[2].hedef === "Üstten 6 cm", kp && `${kp.adimlar.length} · ${kp.alt} · ${kp.adimlar[0].hedef} · ${kp.adimlar[2].hedef}`);
  not("kese: ip ve kumaş malzemede", kp && kp.malzemeler.includes("İp ya da kordon: 2 × 85 cm") && kp.malzemeler[0] === "Pamuklu dokuma kumaş: 45 cm (110 cm enli)", kp && kp.malzemeler.slice(0, 2).join(" | "));
  not("kese: kalıp bilgisi projede", kp && kp.kalip?.tur === "kese" && kp.kalip.olculer.en === 30 && kp.kalip.birim === "cm" && kp.kalip.kagit === "A4" && kp.renk === "#4E7FA8" && kp.seviye === "Başlangıç" && kp.sure_dk === 60);
  const hakSonra = (await al(`/api/durum?cihaz=${c1}`)).j?.desen?.kalan;
  not("kalıp desen hakkından düşmez", typeof hakOnce === "number" && hakSonra === hakOnce, `${hakOnce} → ${hakSonra}`);

  // 2) en-US etek, inç: kesirli ölçüler ve ABD yazımı
  r = await gonder("/api/desen", { cihaz: c1, tur: "kalip", kalip: ETEK, dil: "en-US" });
  const ep = r.j?.proje;
  const etekMetin = ep ? JSON.stringify([ep.malzemeler, ep.adimlar]) : "";
  not("etek en-US: 9 adım, başlık ve ölçüler", ep && ep.adimlar.length === 9 && ep.baslik === "Elastic-waist A-line skirt" && ep.alt === "Waist 28¼ in · Hips 38½ in · Length 23½ in", ep && `${ep.adimlar.length} · ${ep.alt}`);
  not("etek en-US: inç kesirleri", ep && ep.adimlar[0].hedef === "Test square 2 × 2 in" && ep.adimlar[4].hedef === "1⅜ in casing" && ep.adimlar[6].hedef === "Elastic 26½ in, 1⅛ in wide" && ep.adimlar[8].hedef === "¾ in hem" && ep.malzemeler.includes("Printer, Letter paper and tape"), ep && ep.adimlar.map((a) => a.hedef).join(" | "));
  not("etek en-US: ABD yazımı (serger, rayon)", ep && !UK.test(etekMetin) && etekMetin.includes("serger") && etekMetin.includes("rayon"), (etekMetin.match(UK) || [])[0]);

  // 3) en-GB tişört: İngiliz yazımı
  r = await gonder("/api/desen", { cihaz: c1, tur: "kalip", kalip: TISORT, dil: "en-GB" });
  const tp = r.j?.proje;
  const tisortMetin = tp ? JSON.stringify(tp.adimlar) : "";
  not("tişört en-GB: 10 adım, İngiliz yazımı", tp && tp.adimlar.length === 10 && tp.seviye === "Orta" && tp.sure_dk === 180 && tisortMetin.includes("centre back") && tisortMetin.includes("overlocker") && tp.malzemeler[1] === "Ribbing or the same fabric for the neckband: 37.5 cm × 6 cm", tp && tp.malzemeler[1]);
  r = await gonder("/api/desen", { cihaz: c1, tur: "kalip", kalip: TISORT });
  not("tişört Türkçe: yaka bandı ve kıvırma", r.j?.ok && r.j.proje.adimlar[2].baslik === "Makineyi örme kumaşa hazırla" && r.j.proje.adimlar[8].anlatim.includes("kenardan 2 cm içeriden") && r.j.proje.adimlar[9].hedef === "2,5 cm kıvırma");

  // 4) Bozuk kalıp reddedilir
  const bozuklar = [
    ["eksik ölçü", { ...KESE, olculer: { en: 30 } }],
    ["sınır dışı ölçü", { ...ETEK, olculer: { ...ETEK.olculer, bel: 20 } }],
    ["bilinmeyen tür", { ...KESE, tur: "ceket" }],
    ["eksi sayı", { ...TISORT, degerler: { ...TISORT.degerler, pay: -1 } }],
    ["sayı yerine metin", { ...KESE, degerler: { ...KESE.degerler, ip: "çok" } }],
  ];
  for (const [ad, kalip] of bozuklar) {
    r = await gonder("/api/desen", { cihaz: c1, tur: "kalip", kalip });
    not("bozuk kalıp reddedilir: " + ad, r.durum === 400 && r.j?.kod === "kalip", `${r.durum} ${r.j?.kod}`);
  }
  r = await gonder("/api/desen", { cihaz: c1, tur: "kalip", kalip: { ...KESE, olculer: { en: 30 } }, dil: "en-GB" });
  not("bozuk kalıp İngilizce hata", r.durum === 400 && r.j?.neden === "The pattern couldn't be saved. Could you try again?");

  // 5) Günlük tavan: cihaz başı 30 kayıt
  const c2 = cihaz();
  let tavan = 0, sonDurum = 0;
  for (let i = 0; i < 31; i++) {
    r = await gonder("/api/desen", { cihaz: c2, tur: "kalip", kalip: KESE });
    if (r.j?.ok) tavan++;
    sonDurum = r.durum;
  }
  not("günlük tavan 30", tavan === 30 && sonDurum === 429 && r.j?.kod === "cihaz_tavan", `${tavan} kayıt, son ${sonDurum}`);

  // 6) Katalog kapısı: kalıp projeleri yalnız k=3'e
  await ayar({ atolye_durum: "dikis=acik" });
  const ids = (j) => (j?.projeler || []).map((p) => p.id).join();
  const dikisKatalog = JSON.parse(fs.readFileSync(new URL("../web/atolyeler/dikis.json", import.meta.url), "utf8")).projeler;
  const kalipsiz = ids({ projeler: dikisKatalog.filter((p) => !p.kalip) });
  const p2 = (await al("/api/projeler?atolye=dikis&k=2")).j;
  const p3 = (await al("/api/projeler?atolye=dikis&k=3")).j;
  const pYok = (await al("/api/projeler?atolye=dikis")).j;
  not("dikiş kataloğu: k=2 ve k'sız kalıpsız", ids(p2) === kalipsiz && ids(pYok) === ids(p2), ids(p2) + " / " + ids(pYok));
  not("dikiş kataloğu: k=3 kalıplı", ids(p3) === ids({ projeler: dikisKatalog }) && p3.projeler[0].kalip?.tur === "kese" && p3.projeler[0].katalog === 3, ids(p3));
  const pEn = (await al("/api/projeler?atolye=dikis&k=3&dil=en-US")).j;
  const enMetin = JSON.stringify(pEn?.projeler || []);
  not("dikiş kataloğu en-US: aynı sıra, ABD yazımı", ids(pEn) === ids(p3) && pEn.projeler[4].baslik === "Envelope pillow cover on the machine" && enMetin.includes("pillow form") && !UK.test(enMetin), (enMetin.match(UK) || [])[0]);
  const pGb = (await al("/api/projeler?atolye=dikis&k=3&dil=en-GB")).j;
  not("dikiş kataloğu en-GB: İngiliz yazımı", ids(pGb) === ids(p3) && JSON.stringify(pGb.projeler).includes("cushion pad"));
  const v2 = (await al("/api/vitrin?atolye=dikis")).j;
  const v3 = (await al("/api/vitrin?atolye=dikis&k=3")).j;
  const raf = (v, id) => (v?.raflar || []).find((x) => x.id === id);
  not("vitrin: k'sız kalıp rafı ve kategorisi yok", v2?.atolye === "dikis" && !raf(v2, "kalip") && !(v2.kategoriler || []).some((k) => k.id === "kalip"), JSON.stringify(v2?.raflar?.map((x) => x.id)));
  not("vitrin: k=3 kalıp rafı ikinci sırada", raf(v3, "kalip")?.projeler?.join() === "dikis-kese,dikis-etek,dikis-tisort" && v3.raflar[1]?.id === "kalip" && v3.kategoriler.some((k) => k.id === "kalip" && k.sayi === 3), JSON.stringify(v3?.raflar?.map((x) => x.id)));
  const v3en = (await al("/api/vitrin?atolye=dikis&k=3&dil=en-GB")).j;
  not("vitrin İngilizce: dikiş ve kalıp rafı", v3en?.atolyeler?.some((a) => a.id === "dikis" && a.ad === "Sewing and tailoring") && raf(v3en, "kalip")?.baslik === "Sew it to your size");
  const orgu = (await al("/api/projeler")).j;
  not("örgü kataloğu değişmedi (eski uygulama 9 proje)", orgu?.projeler?.length === 9, String(orgu?.projeler?.length));
  await ayar({ atolye_durum: "-" });

  // 7) Ders: kalıp projesi dikiş hocasıyla (atölye kapalıyken de)
  let o = await ders(`cihaz=${c1}&proje=${kp.id}`);
  let g = await gunluk();
  not("kalıp dersi: dikiş hocası", o.hazir && !o.durdu && g.some((x) => x.includes("rol el dikişi, onarım, dikiş makinesinde temel dikiş ve ölçüden kalıpla")), JSON.stringify(o) + " " + (g.filter((x) => x.includes("rol ")).slice(-1)[0] || ""));
  o = await ders(`cihaz=${c1}&proje=${ep.id}&dil=en-US`);
  g = await gunluk();
  not("kalıp dersi İngilizce: dikiş hocası", o.hazir && g.some((x) => x.includes("role hand sewing, mending, basic machine sewing")), g.filter((x) => x.includes("role")).slice(-1)[0]);
  o = await ders(`cihaz=${cihaz()}&proje=${kp.id}`);
  not("başka cihaz kalıp projesini açamaz", !o.hazir || !!o.durdu, JSON.stringify(o));
} catch (e) {
  not("beklenmeyen hata", false, String((e && e.stack) || e));
} finally {
  await ayar({ atolye_durum: "-", atolye_deneme: "-", desen_deneme: "1", ip_gunluk_sn: "2400", gunluk_tavan_sn: "18000" }).catch(() => {});
}
const kalan = sonuc.filter((x) => !x.ok).length;
console.log(`\n${sonuc.length - kalan}/${sonuc.length} geçti`);
process.exit(kalan ? 1 : 0);
