// Panel özeti denemesi (0.3.4): yerel wrangler dev (PANEL_IP=127.0.0.1) ile.
// Sayım kuralları: tekil cihaz/gün, yokla=1, web, oztest cihazı ve test- üyeliği sayılmaz; ilk=1 ilk görülen sayılır.
const TABAN = "http://127.0.0.1:8787";
const sonuc = [];
const yaz = (ad, ok, ek = "") => sonuc.push(`${ok ? "GEÇTİ" : "KALDI"}  ${ad}${ek ? "  | " + ek : ""}`);
const gun = (t = Date.now()) => new Date(t + 3 * 3600e3).toISOString().slice(0, 10);
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
const rast = () => "pd" + Math.random().toString(16).slice(2) + Math.random().toString(16).slice(2);
const hak = (q) => fetch(`${TABAN}/api/hak?${q}&dil=tr`).then((r) => r.status);
const ozet = (ip) => fetch(`${TABAN}/api/panel-ozet`, { headers: ip ? { "CF-Connecting-IP": ip } : {} });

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
  console.log(sonuc.join("\n"));
  console.log(sonuc.every((x) => x.startsWith("GEÇTİ")) ? "SONUÇ: HEPSİ GEÇTİ" : "SONUÇ: KALAN VAR");
})();
