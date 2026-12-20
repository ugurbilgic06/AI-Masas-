// Willow Workshop proje kataloğunu üretir: icerik/projeler.en.kaynak.json içindeki {jeton}ları
// icerik/terimler.json'a göre açar, ABD ve İngiltere terimleriyle iki dosya yazar.
// Kimlik, sıra, adım sayısı, seviye, süre, renk ve fotoğraf bilgisi Türkçe katalogla (web/projeler.json) aynı kalır.
// Kullanım (depo kökünden): node atolyem/global/araclar/projeler-uret.mjs [--denetle]
//   --denetle: dosya yazmaz, yalnız denetler (çıktılar güncel değilse hata verir).
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const kok = join(dirname(fileURLToPath(import.meta.url)), "..");
const oku = (yol) => JSON.parse(readFileSync(join(kok, yol), "utf8"));
const tr = oku("../web/projeler.json");
const kaynak = oku("icerik/projeler.en.kaynak.json");
const terimler = oku("icerik/terimler.json");
const denetle = process.argv.includes("--denetle");
const hatalar = [];

function ac(metin, sistem, yer) {
  return metin.replace(/\{([A-Za-z][\w]*)\}/g, (tum, jeton) => {
    const buyuk = jeton[0] !== jeton[0].toLowerCase();
    const anahtar = buyuk ? jeton[0].toLowerCase() + jeton.slice(1) : jeton;
    const deger = terimler.sistemler[sistem][anahtar];
    if (typeof deger !== "string") {
      hatalar.push(`${yer}: bilinmeyen jeton ${tum}`);
      return tum;
    }
    return buyuk ? deger[0].toUpperCase() + deger.slice(1) : deger;
  });
}

// Kaynak, Türkçe katalogla birebir eşleşmeli: aynı kimlikler, aynı sıra, aynı adım sayısı.
const trKimlik = tr.projeler.map((p) => p.id).join(",");
const enKimlik = kaynak.projeler.map((p) => p.id).join(",");
if (trKimlik !== enKimlik) hatalar.push(`kimlikler farklı:\n  tr ${trKimlik}\n  en ${enKimlik}`);
for (const p of kaynak.projeler) {
  const t = tr.projeler.find((x) => x.id === p.id);
  if (t && t.adimlar.length !== p.adimlar.length) hatalar.push(`${p.id}: adım sayısı tr ${t.adimlar.length}, en ${p.adimlar.length}`);
  if (t) p.adimlar.forEach((a, i) => { if (!!a.hedef !== !!t.adimlar[i].hedef) hatalar.push(`${p.id} ${i + 1}. adım: hedef tr'de ${t.adimlar[i].hedef ? "var" : "yok"}, en'de ${a.hedef ? "var" : "yok"}`); });
}

const ciktilar = {};
for (const [dil, sistem] of [["en-US", "us"], ["en-GB", "uk"]]) {
  const projeler = kaynak.projeler.map((p) => {
    const t = tr.projeler.find((x) => x.id === p.id) || {};
    const yer = (alan) => `${dil} ${p.id} ${alan}`;
    const x = { id: p.id, baslik: ac(p.baslik, sistem, yer("baslik")), alt: ac(p.alt, sistem, yer("alt")) };
    x.seviye = terimler.seviye[t.seviye] || (hatalar.push(yer(`seviye çevirisi yok: ${t.seviye}`)), t.seviye);
    for (const alan of ["sure_dk", "renk", "kategori", "etiket", "foto", "eklendi", "katalog"]) if (t[alan] !== undefined) x[alan] = t[alan];
    x.malzemeler = p.malzemeler.map((m, i) => ac(m, sistem, yer(`malzeme ${i + 1}`)));
    x.adimlar = p.adimlar.map((a, i) => {
      const y = { baslik: ac(a.baslik, sistem, yer(`${i + 1}.baslik`)), anlatim: ac(a.anlatim, sistem, yer(`${i + 1}.anlatim`)), kontrol: ac(a.kontrol, sistem, yer(`${i + 1}.kontrol`)) };
      if (a.hedef) y.hedef = ac(a.hedef, sistem, yer(`${i + 1}.hedef`));
      if (y.baslik.length > 48) hatalar.push(yer(`${i + 1}. adım başlığı uzun (${y.baslik.length})`));
      if (y.hedef && y.hedef.length > 40) hatalar.push(yer(`${i + 1}. adım hedefi uzun (${y.hedef.length})`));
      return y;
    });
    if (x.baslik.length > 40) hatalar.push(yer(`başlık uzun (${x.baslik.length})`));
    if (x.alt.length > 80) hatalar.push(yer(`alt satır uzun (${x.alt.length})`));
    return x;
  });
  ciktilar[dil] = { surum: tr.surum, dil, terimler: sistem, projeler };
}

// İki sistem birbirine karışmasın: ABD dosyasında İngiltere'ye özgü, İngiltere dosyasında ABD'ye özgü ad geçmesin.
const yasak = {
  "en-US": [/\bhalf treble\b/i, /\bdouble treble\b/i, /\byarn round hook\b/i, /\bstocking stitch\b/i, /\bcast off\b/i, /\bcasting off\b/i, /\btension\b/i, /\bcolour/i, /\btoy stuffing\b/i, /\b(htr|dtr|yrh)\b/],
  "en-GB": [/\bsingle crochet\b/i, /\bhalf double\b/i, /\byarn over\b/i, /\bstockinette\b/i, /\bbind off\b/i, /\bbinding off\b/i, /\bbound-off\b/i, /\bgauge\b/i, /\bcolor/i, /\bfiberfill\b/i, /\b(sc|hdc|sl st|yo)\b/],
};
for (const [dil, veri] of Object.entries(ciktilar)) {
  const metin = JSON.stringify(veri.projeler);
  for (const r of yasak[dil]) if (r.test(metin)) hatalar.push(`${dil}: diğer sistemin terimi geçiyor ${r}`);
  if (/\{[A-Za-z]\w*\}/.test(metin)) hatalar.push(`${dil}: açılmamış jeton kaldı`);
}

if (hatalar.length) {
  console.error("HATA:\n- " + hatalar.join("\n- "));
  process.exit(1);
}
for (const [dil, veri] of Object.entries(ciktilar)) {
  const yol = join(kok, `icerik/projeler.${dil}.json`);
  const yeni = JSON.stringify(veri, null, 1) + "\n";
  if (denetle) {
    let eski = "";
    try { eski = readFileSync(yol, "utf8"); } catch {}
    if (eski !== yeni) { console.error(`HATA: ${yol} güncel değil, betiği --denetle olmadan çalıştır.`); process.exit(1); }
  } else writeFileSync(yol, yeni);
  const adim = veri.projeler.reduce((t, p) => t + p.adimlar.length, 0);
  console.log(`${dil}: ${veri.projeler.length} proje, ${adim} adım${denetle ? " (güncel)" : " yazıldı"}`);
}
