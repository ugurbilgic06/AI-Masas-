// Hoca aracı çağırmak yerine komutunu söz gibi söylerse (sunucu 0.13.13), yerel düzende: komutun yazısı ve sesi telefona gitmez,
// araç yine çalışır, hoca uyarılır, az önce çağırdığı aracın adını söylerse hiçbir şey yinelenmez, ikinci komuttan sonra
// bağlantı temiz bir özetle tazelenir, ama soru sorulurken değil. Ayar kapalıyken kusurun göründüğü de denenir; yoksa deneme bir şey kanıtlamaz.
// Önce: atolyem/deneme/baslat.sh. Çalıştırma: node atolyem/deneme/komut-ders.mjs (~1 dakika). Komutun tanınması: komut.mjs
import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { HZ, PARCA, SORU, b64, gurultu } from "./ses.mjs";

const S = "http://127.0.0.1:8787", MODEL = "http://127.0.0.1:8790", KOD = "yerel-test-kodu-1234";
const D = process.env.ATOLYEM_DENEME || "/tmp/atolyem-deneme";
const sonuc = [];
const not = (ad, ok, ek = "") => {
  sonuc.push(!!ok);
  console.log(ok ? "GEÇTİ" : "KALDI", "·", ad, ek !== "" ? `· ${ek}` : "");
};
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));
const olana = async (f, sn) => {
  for (const son = Date.now() + sn * 1000; Date.now() < son; await bekle(50)) if (await f()) return true;
  return false;
};
async function ayar(alanlar) {
  const r = await fetch(`${S}/yonetim/ayar?kod=${KOD}`, { method: "POST", body: new URLSearchParams(alanlar), redirect: "manual" });
  if (r.status !== 303) throw new Error("ayar kaydedilemedi: " + r.status);
}
const sql = (komut) => {
  const c = execFileSync("npx", ["wrangler", "d1", "execute", "atolyem-db", "--local", "--json", "--command", komut], { cwd: `${D}/sunucu`, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  return JSON.parse(c.slice(c.indexOf("[")))[0].results;
};
const gunluk = async () => (await (await fetch(`${MODEL}/gunluk`)).text()).split("\n");

/** Bir ders açar, selamın bitmesini bekler. */
async function ders(ek = "") {
  const cihaz = "deneme-km-" + randomBytes(8).toString("hex");
  const ws = new WebSocket(`ws://127.0.0.1:8787/api/canli?platform=deneme&proje=tig-ilk-adim&adim=2&devam=0&yetenek=goster&cihaz=${cihaz}${ek}`);
  const b = { ws, cihaz, olay: [], kapandi: false };
  ws.onmessage = (m) => b.olay.push(JSON.parse(m.data));
  ws.onclose = () => (b.kapandi = true);
  b.say = (t) => b.olay.filter((x) => x.type === t).length;
  b.sakin = () => olana(() => b.say("response.done") && b.say("response.created") === b.say("response.done"), 10);
  if (!(await b.sakin())) throw new Error("ders açılmadı: " + JSON.stringify(b.olay.slice(0, 3)));
  return b;
}
/** Hoca "İşime bak"a bununla karşılık verir. Telefona ulaşan yazı, her parçanın kaç ms sesi, araçlar ve sunucunun ardından
 *  hocadan istediği sözler. */
async function soyle(b, parca, ek = {}) {
  await fetch(`${MODEL}/soyle`, { method: "POST", body: JSON.stringify({ parca, ...ek }) });
  const bas = b.olay.length, n = (await gunluk()).length;
  b.ws.send(JSON.stringify({ type: "kontrol" }));
  await olana(() => b.olay.slice(bas).some((x) => x.type === "response.done"), 8);
  const son = b.olay.findIndex((x, i) => i >= bas && x.type === "response.done"), soz = b.olay.slice(bas, son + 1);
  await bekle(1200);
  await b.sakin();
  const ses = parca.map(() => 0);
  for (const x of soz) {
    if (x.type !== "response.output_audio.delta") continue;
    const p = Buffer.from(x.delta, "base64");
    ses[p.readInt16LE(0) / 1000 - 1] += p.length / 48;
  }
  return {
    yazi: soz.filter((x) => x.type === "atolyem.altyazi").map((x) => x.d).join("").trim(),
    ses: ses.map(Math.round),
    araclar: b.olay.slice(bas).filter((x) => x.type === "atolyem.arac").map(({ type, ...x }) => x),
    sonra: soz.every((x) => x.type !== "atolyem.arac"), // araç hocanın sözü bitince mi geldi
    istekler: (await gunluk()).slice(n).filter((x) => x.split(" ")[1] === "response.create").slice(1),
  };
}
const kapat = async (b) => {
  b.ws.send(JSON.stringify({ type: "bitir" }));
  await olana(() => b.kapandi, 3);
};
const kisa = (r) => `yazı ${JSON.stringify(r.yazi)}, ses ${r.ses.join("+")} ms, araç ${JSON.stringify(r.araclar)}, istek ${r.istekler.length}`;

sql("DELETE FROM ip_gun");
await ayar({ tazele_sn: "300" });
try {
  // 1) 22 Aralık'ta gerçek hocanın söylediği: gösterim hiç gelmemişti. 2) İkinci komut: bağlantı tazelenir.
  {
    const b = await ders();
    const r = await soyle(b, ["Şimdi zincir çekiyoruz, ", "önce göstereyim. <tool", "_call> <tool:goster", ' kare="2" teknik="zincir"/>', " </tool_call>"]);
    not("gösterim komutu: yazısı ekrana gitmez", r.yazi === "Şimdi zincir çekiyoruz, önce göstereyim.", kisa(r));
    not("gösterim komutu: sesi gitmez, hocanın sözü kırpılmaz", r.ses[0] === 1000 && r.ses[1] >= 900 && r.ses.slice(2).every((x) => x === 0), r.ses.join("+"));
    not("gösterim komutu: gösterim yine açılır", r.araclar.length === 1 && r.araclar[0].ad === "goster" && r.araclar[0].teknik === "zincir" && r.araclar[0].kare === 2 && r.sonra);
    not("gösterim komutu: hoca sonucu öğrenir ve uyarılır", r.istekler.length === 1 && /komutunu söyledin.*Sonuç: .*kare.{0,4}:2.*yalnız işlev çağrısıyla/.test(r.istekler[0]));
    const n = (await gunluk()).length;
    const r2 = await soyle(b, ["Çok güzel oldu. ", "{metin:12 zincir ✓} ", "Şimdi ilk sıraya ", "geçiyoruz."]);
    not("komuttan sonra söz: not ekrana yazılır, duyulmayan söz yinelettirilir", r2.araclar.length === 1 && r2.araclar[0].metin === "12 zincir ✓" && r2.yazi === "Çok güzel oldu." && r2.istekler.length === 1 && /komuttan sonra söylediklerini kısaca yinele/.test(r2.istekler[0]), kisa(r2));
    const yeni = await olana(async () => (await gunluk()).slice(n).some((x) => / ozet /.test(x)), 8);
    const ozet = (await gunluk()).slice(n).find((x) => / ozet /.test(x)) || "";
    not("ikinci komut: bağlantı temiz bir özetle tazelenir", yeni && /önce göstereyim\./.test(ozet) && !/goster|tool_call|\{metin/.test(ozet.slice(ozet.indexOf("Son konuşma"))), ozet.slice(ozet.indexOf("Son konuşma"), ozet.indexOf("Son konuşma") + 260));
    await bekle(1500);
    const r3 = await soyle(b, ["İlmeklerin düzgün."]);
    not("tazelenen bağlantıda ders sürer", r3.yazi === "İlmeklerin düzgün." && r3.ses[0] === 1000 && !r3.istekler.length, kisa(r3));
    await kapat(b);
    const o = JSON.parse(sql(`SELECT olay FROM oturum WHERE cihaz = '${b.cihaz}'`)[0].olay);
    not("ders kaydında sayılır", o.komut === 2 && o.komut_arac === 2 && o.komut_tazele === 1 && o.komut_ses_ms >= 5000, JSON.stringify({ komut: o.komut, komut_arac: o.komut_arac, komut_tazele: o.komut_tazele, komut_ses_ms: o.komut_ses_ms }));
  }
  // 3) Yankı: hoca aracı gerçekten çağırdı, ardından adını da söyledi.
  {
    const b = await ders();
    const r = await soyle(b, ["Bak, böyle."], { araclar: [{ ad: "goster", arg: { teknik: "zincir", kare: 1 } }] });
    const y = await soyle(b, ["İpi parmağına dola. ", "*goster*"]);
    not("yankı: gösterim yinelenmez, hocadan yeni söz istenmez", r.araclar.length === 1 && !y.araclar.length && !y.istekler.length && y.yazi === "İpi parmağına dola." && y.ses[1] === 0, kisa(y));
    await kapat(b);
  }
  // 4) Söylenen adım: bir kez ilerler; hoca uyarıdan sonra aracı gerçekten de çağırırsa ikinci bir adım atlanmaz.
  {
    const b = await ders();
    const r = await soyle(b, ["Hedefe ulaştın, sıradaki ", "adıma geçebiliriz.\n\n", 'adimi_tamamla{not:"15', ' zincir tamamlandı."'], { ardindan: { parca: ["Harika gidiyorsun."], araclar: [{ ad: "adimi_tamamla", arg: { not: "15 zincir" } }] } });
    const adimlar = r.araclar.filter((x) => x.ad === "adim");
    not("adım komutu: ders bir adım ilerler, gerçek çağrı ikincisini atlatmaz", adimlar.length === 1 && adimlar[0].n === 3 && r.yazi === "Hedefe ulaştın, sıradaki adıma geçebiliriz." && r.ses.join() === "1000,1000,0,0", kisa(r));
    not("adım komutu: hoca sıradaki adımı öğrenir", r.istekler.length === 1 && /sıradaki/.test(r.istekler[0]));
    const k = await soyle(b, ["Tamam. adimi_tamamla{}"], { kesildi: true });
    not("kullanıcı sözü kesince adım ilerlemez, hocadan söz istenmez", !k.araclar.length && !k.istekler.length, kisa(k));
    await kapat(b);
  }
  // 5) Anlaşılmayan komut ve araya giren kullanıcı; İngilizce ders.
  {
    const b = await ders("&dil=en-US");
    const r = await soyle(b, ["Let me show you. ", "{function_call}"]);
    not("anlaşılmayan komut: hocadan aracı gerçekten çağırması istenir (İngilizce)", !r.araclar.length && r.yazi === "Let me show you." && r.istekler.length === 1 && /nothing ran.*Call that tool now, only through a function call/.test(r.istekler[0]), kisa(r));
    const k = await soyle(b, ["Watch. ", "goster(teknik=zincir, kare=1)"], { kesildi: true });
    not("kullanıcı sözü kesse de gösterim açılır", k.araclar.length === 1 && k.araclar[0].teknik === "zincir" && !k.istekler.length, kisa(k));
    await kapat(b);
  }
  // 6) Bağlantı tazelenirken soru soruluyorsa beklenir: soru iki bağlantının arasında kalıp yanıtsız kalmasın. Sahte model
  // gerçeği gibi dinler, kullanıcının konuştuğunu ancak o susunca bilir. Tazelemenin zamanını ikinci komut getirir.
  {
    const b = await ders();
    let soru = null, acik = true, z = 0;
    const oda = gurultu("oda", 60, 0.002);
    const ses = (async () => {
      for (let t = Date.now(); acik; t += 100, z++) { // telefon gibi: 100 ms'de bir parça
        const p = Float32Array.from(oda.subarray(z * PARCA, (z + 1) * PARCA));
        if (soru) for (let i = 0; i < PARCA; i++) p[i] += soru[i] || 0;
        if (soru) soru = soru.subarray(PARCA);
        if (b.ws.readyState === 1) b.ws.send(JSON.stringify({ type: "ses", d: b64(p) }));
        await bekle(Math.max(0, t + 100 - Date.now()));
      }
    })();
    try {
      await soyle(b, ["Bak, böyle. ", "goster(teknik=zincir)"]);
      await soyle(b, ["Bir daha. ", "goster(teknik=zincir, kare=2)"]);
      await fetch(`${MODEL}/dinle/1`);
      const n = (await gunluk()).length, yeni = async () => (await gunluk()).slice(n).filter((x) => / session\.update /.test(x)).length;
      soru = SORU;
      await bekle((SORU.length / HZ) * 1000 + 200);
      const arada = await yeni(), bas = b.say("response.created");
      const yanit = await olana(() => b.say("response.created") > bas, 4);
      not("soru sürerken bağlantı tazelenmez, soru yanıtlanır", arada === 0 && yanit, `${(SORU.length / HZ).toFixed(1)} sn'lik soru, arada ${arada} yeni bağlantı, ${yanit ? "yanıt geldi" : "yanıtsız"}`);
      not("söz bitip ders sakinleşince tazelenir", await olana(async () => (await yeni()) > 0, 14));
    } finally {
      acik = false;
      await ses;
      await fetch(`${MODEL}/dinle/0`);
    }
    await kapat(b);
  }
  // 7) Ayar kapalı: kusur eskisi gibi görünür.
  {
    await ayar({ komut_kes: "0" });
    const b = await ders();
    const r = await soyle(b, ["Önce göstereyim. ", "*goster*"]);
    not("ayar kapalıyken komut okunur ve duyulur (deneme kusuru görüyor)", r.yazi === "Önce göstereyim. *goster*" && r.ses.join() === "1000,1000" && !r.araclar.length, kisa(r));
    await kapat(b);
  }
} finally {
  await ayar({ tazele_sn: "0", komut_kes: "1" });
}
console.log(`\n${sonuc.filter(Boolean).length} geçti, ${sonuc.filter((x) => !x).length} kaldı`);
process.exitCode = sonuc.every(Boolean) ? 0 : 1;
