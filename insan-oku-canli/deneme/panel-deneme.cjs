// Panel özeti denemesi (0.3.4, 2. sürüm 0.3.5, yeni kapısı 0.3.6): yerel wrangler dev (PANEL_IP=127.0.0.1) ile.
// Sayım kuralları: tekil cihaz/gün, yokla=1, web, oztest cihazı ve test- üyeliği sayılmaz; ilk=1 ilk görülen sayılır.
// 2. sürüm için yerel D1'e örnek prova satırları yazılır ve sonda silinir (WRANGLER ortam değişkeni wrangler yolunu verir).
const { execFileSync } = require("child_process");
const WRANGLER = process.env.WRANGLER || "wrangler";
const d1 = (komut) => execFileSync(WRANGLER, ["d1", "execute", "DB", "--local", "--json", "--command", komut], { cwd: __dirname, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
const TABAN = "http://127.0.0.1:8787";
const sonuc = [];
const yaz = (ad, ok, ek = "") => sonuc.push(`${ok ? "GEÇTİ" : "KALDI"}  ${ad}${ek ? "  | " + ek : ""}`);
const gun = (t = Date.now()) => new Date(t + 3 * 3600e3).toISOString().slice(0, 10);
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
const rast = () => "pd" + Math.random().toString(16).slice(2) + Math.random().toString(16).slice(2);
const hak = (q) => fetch(`${TABAN}/api/hak?${q}&dil=tr`).then((r) => r.status);
const ozet = (ip, ek = "") => fetch(`${TABAN}/api/panel-ozet${ek}`, { headers: ip ? { "CF-Connecting-IP": ip } : {} });

(async () => {
  const once = await (await ozet("127.0.0.1")).json();
  const bugun0 = (once.gunler || []).find((g) => g.gun === gun()) || { ios: 0, android: 0, ilk_ios: 0, ilk_android: 0 };
  const A = rast(), B = rast(), C = rast(), D = rast(), F = rast(), G = rast(), E = rast();
  const istekler = [
    `cihaz=${A}&platform=ios`, `cihaz=${A}&platform=ios`, // aynı cihaz aynı gün: bir kez
    `cihaz=${B}&platform=android&ilk=1`, // Android, ilk görülen
    `cihaz=${C}&platform=web`, // sitedeki deneme: sayılmaz
    `cihaz=${D}&platform=ios&yokla=1`, // alım sonrası yoklama: sayılmaz
    `cihaz=oztest-${A.slice(0, 10)}&platform=ios`, // kendi denememiz: sayılmaz
    `cihaz=${E}&platform=ios&uye=test-pro-aylik-0001`, // test üyeliği: sayılmaz
    `cihaz=${F}`, // platform yok: iOS sayılır (sunucunun eski kuralı)
    `cihaz=${G}&platform=ios&ilk=0`, // ilk=0: ölçülür ama ilk değil
  ];
  for (const q of istekler) await hak(q);
  await bekle(1500);
  const r = await ozet("127.0.0.1");
  const j = await r.json();
  const bugun = (j.gunler || []).find((g) => g.gun === gun());
  yaz("izinli IP: 200 ve v=1", r.status === 200 && j.v === 1, `${r.status} v=${j.v}`);
  yaz("olcum_ts ve olcum_bas", Math.abs(j.olcum_ts - Date.now() / 1000) < 60 && typeof j.olcum_bas === "number", `${j.olcum_ts} ${j.olcum_bas}`);
  yaz("bugünün satırı var", !!bugun, JSON.stringify(j.gunler));
  if (bugun) {
    yaz("iOS tekil: +3 (A, F, G)", bugun.ios - bugun0.ios === 3, `${bugun0.ios} → ${bugun.ios}`);
    yaz("Android tekil: +1 (B)", bugun.android - bugun0.android === 1, `${bugun0.android} → ${bugun.android}`);
    yaz("ilk ölçülüyor ve Android ilk +1", bugun.ilk_android !== null && bugun.ilk_android - (bugun0.ilk_android || 0) === 1, `${bugun0.ilk_android} → ${bugun.ilk_android}`);
    yaz("iOS ilk +0", bugun.ilk_ios !== null && bugun.ilk_ios - (bugun0.ilk_ios || 0) === 0, `${bugun0.ilk_ios} → ${bugun.ilk_ios}`);
    yaz("prova sayı", Number.isInteger(bugun.prova), String(bugun.prova));
  }
  const metin = JSON.stringify(j);
  yaz("yanıtta cihaz kimliği yok", ![A, B, C, D, E, F, G].some((x) => metin.includes(x)) && !/cihaz|uye|ip"/i.test(metin), metin.slice(0, 200));
  yaz("en çok 14 gün", (j.gunler || []).length <= 14, String((j.gunler || []).length));
  const yasak = await ozet("1.2.3.4");
  yaz("başka IP: 404", yasak.status === 404, String(yasak.status));
  // Not: yerelde başlıksız istek 127.0.0.1 sayılır (Cloudflare canlıda CF-Connecting-IP'yi her zaman kendisi yazar).
  const post = await fetch(`${TABAN}/api/panel-ozet`, { method: "POST", headers: { "CF-Connecting-IP": "127.0.0.1" } });
  yaz("POST: 404", post.status === 404, String(post.status));
  // Aynı cihaz yeniden: sayı değişmez
  await hak(`cihaz=${A}&platform=ios`);
  await bekle(800);
  const j2 = await (await ozet("127.0.0.1")).json();
  const b2 = (j2.gunler || []).find((g) => g.gun === gun());
  yaz("tekrar gelen cihaz yeniden sayılmaz", b2 && bugun && b2.ios === bugun.ios, `${bugun && bugun.ios} → ${b2 && b2.ios}`);

  // ---- 2. sürüm (?v=2) ----
  const v2 = async () => (await ozet("127.0.0.1", "?v=2")).json();
  const k0 = await v2();
  const kocBugun = (j) => ((j.gunler || []).find((g) => g.gun === gun()) || {}).kullanim?.koc || { kisi: 0, adet: 0, dakika: 0 };
  const X = rast(), Y = rast(), Z = rast();
  const simdi = Date.now();
  const eski = simdi - 2 * 86400e3; // ölçüm başlamadan önceki gün: sayılmamalı (yerel tablo bugün açıldı)
  const satir = (id, cihaz, basla, sn, platform, hesap) =>
    `('${id}', 'app:ucretsiz', '${cihaz}', ${basla}, ${basla + sn * 1000}, ${sn}, 'deneme', '${platform}', ${hesap ? `'${hesap}'` : "NULL"})`;
  d1(
    "INSERT INTO oturum (id, kod, cihaz, basla, bitis, sure_sn, kapanis, platform, hesap) VALUES " +
      [
        satir("pd2-1", X, simdi, 90, "ios"),
        satir("pd2-2", X, simdi, 30, "ios"), // aynı cihaz ikinci prova: kişi 1, adet 2
        satir("pd2-3", Y, simdi, 60, "android"),
        satir("pd2-4", "oztest-" + X.slice(0, 8), simdi, 50, "ios"), // kendi denememiz
        satir("pd2-5", Z, simdi, 40, "ios", "test-pro-aylik-0001"), // test üyeliği
        satir("pd2-6", Z, simdi, 70, "web"), // sitedeki ekip kodu
        satir("pd2-7", Z, eski, 80, "ios"), // ölçüm öncesi
      ].join(", ")
  );
  const r2 = await ozet("127.0.0.1", "?v=2");
  const k1 = await r2.json();
  const g2 = k1.gunler || [];
  yaz("v2: izinli IP 200 ve v=2", r2.status === 200 && k1.v === 2, `${r2.status} v=${k1.v}`);
  const ardisik = g2.every((g, i) => i === 0 || Date.parse(g.gun) - Date.parse(g2[i - 1].gun) === 86400e3);
  yaz("v2: 35 gün, eskiden yeniye, son gün bugün", g2.length === 35 && ardisik && g2[34].gun === gun(), `${g2.length} ${g2[0] && g2[0].gun} → ${g2[34] && g2[34].gun}`);
  yaz("v2: olcum_bas gün ve bugün", k1.olcum_bas === gun(), String(k1.olcum_bas));
  const once2 = g2.filter((g) => g.gun < k1.olcum_bas);
  yaz("v2: ölçüm öncesi günler null", once2.length === 34 && once2.every((g) => g.aktif === null && g.yeni === null && g.kullanim.koc === null), String(once2.length));
  const b2v = g2[34] || {};
  const b1 = (await (await ozet("127.0.0.1")).json()).gunler.find((g) => g.gun === gun()) || {};
  yaz("v2: aktif 1. sürümle aynı", b2v.aktif && b2v.aktif.ios === b1.ios && b2v.aktif.android === b1.android, JSON.stringify(b2v.aktif));
  // 0.3.6: "yeni" yalnız ayardaki yeni_ios / yeni_android gününden itibaren sayılır (ilk gelse de ayar boşken null)
  yaz("v2: yeni ayar boşken null (ilk gelse de)", b2v.yeni === null, JSON.stringify(b2v.yeni));
  const ayarla = (alanlar) => fetch(`${TABAN}/yonetim/ayar?kod=yerel`, { method: "POST", body: new URLSearchParams(alanlar), redirect: "manual" });
  const bugunV2 = async () => ((await v2()).gunler || [])[34] || {};
  await ayarla({ yeni_ios: gun(), yeni_android: gun() });
  const y1 = await bugunV2();
  yaz("v2: yeni ayarlanınca 1. sürümün ilk sayısıyla aynı", y1.yeni && y1.yeni.ios === b1.ilk_ios && y1.yeni.android === b1.ilk_android, JSON.stringify(y1.yeni));
  await ayarla({ yeni_ios: gun(Date.now() + 86400e3), yeni_android: "-" });
  const y2 = await bugunV2();
  yaz("v2: başlangıcı yarın olan ve boşaltılan platform null", y2.yeni === null, JSON.stringify(y2.yeni));
  await ayarla({ yeni_ios: gun() });
  const y3 = await bugunV2();
  yaz("v2: tek platform açıkken öteki null", y3.yeni && Number.isInteger(y3.yeni.ios) && y3.yeni.android === null, JSON.stringify(y3.yeni));
  await ayarla({ yeni_ios: "yarin" });
  const y4 = await bugunV2();
  yaz("v2: tarih biçimi bozuk ayar boşalır", y4.yeni === null, JSON.stringify(y4.yeni));
  await ayarla({ yeni_ios: "-", yeni_android: "-" });
  const kb0 = kocBugun(k0), kb1 = kocBugun(k1);
  yaz("v2: koç kişi +2, prova +3, dakika +3", kb1.kisi - kb0.kisi === 2 && kb1.adet - kb0.adet === 3 && Math.abs(kb1.dakika - kb0.dakika - 3) < 0.05, `${JSON.stringify(kb0)} → ${JSON.stringify(kb1)}`);
  yaz("v2: ekip_dahil ve adlar", k1.ekip_dahil === true && typeof k1.adlar?.koc === "string" && k1.adlar.koc.length <= 30, JSON.stringify(k1.adlar));
  const bolumler = Object.keys(b2v.kullanim || {});
  yaz("v2: bölüm anahtarları kurala uygun (en çok 12)", bolumler.length >= 1 && bolumler.length <= 12 && bolumler.every((a) => /^[a-z0-9_]{2,30}$/.test(a) && k1.adlar[a]), bolumler.join(","));
  yaz("v2: kayıt alanı yok", g2.every((g) => !("kayit" in g)), "");
  const m2 = JSON.stringify(k1);
  yaz("v2: yanıtta kimlik yok", ![X, Y, Z, A, B].some((x) => m2.includes(x)) && !/cihaz|uye|hesap|ip"/i.test(m2), m2.slice(-160));
  yaz("v2: başka IP 404", (await ozet("1.2.3.4", "?v=2")).status === 404, "");
  d1("DELETE FROM oturum WHERE id LIKE 'pd2-%'");
  console.log(sonuc.join("\n"));
  console.log(sonuc.every((x) => x.startsWith("GEÇTİ")) ? "SONUÇ: HEPSİ GEÇTİ" : "SONUÇ: KALAN VAR");
})();
