// Yerel deneme: telli çalgılar (önce deneme/baslat.sh). Mikrofon yerine telefona gerçek perdede ton verilir.
// 1) Bağlama, gitar ve keman akordu: doğru perdede "Tamam, bu tel akortlu"; pes telde "teli sık".
// 2) Notayı bul: sap resminde sarı çubuk ve yön oku, doğru yerde "Buldun".
// 3) Örnek çalarken sap resminde yanan yerler dersteki nota sırasıyla aynı; ritimde "ve" vuruşu da yanar.
// 4) Bütün telli çalgı alıştırmaları açılır: her birinde resim var, sayfa hatası yok.
// 5) İngilizcede ders ekranında Türkçe tel/perde/parmak yazısı kalmaz.
// Kullanım: node enstruman/deneme/telli.mjs
import { createRequire } from "node:module";
import { mkdirSync, readFileSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");

const ADRES = process.env.ADRES || "http://127.0.0.1:5173/";
const CIKTI = process.env.CIKTI || "/tmp/enstruman-deneme/telli";
mkdirSync(CIKTI, { recursive: true });
const DERSLER = JSON.parse(readFileSync(new URL("../web/dersler.json", import.meta.url), "utf8")).dersler;
const TELLI = ["gitar", "bas-gitar", "ukulele", "keman", "baglama"];

let gecen = 0, kalan = 0;
const sonuc = (ad, ok, ayrinti = "") => { ok ? gecen++ : kalan++; console.log(`${ok ? "GEÇTİ" : "KALDI"}  ${ad}${ayrinti ? "  " + ayrinti : ""}`); };

const tarayici = await chromium.launch({ args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required"] });

async function sayfaAc(dil) {
  const ctx = await tarayici.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, locale: dil === "tr" ? "tr-TR" : "en-US", permissions: ["microphone", "camera"] });
  await ctx.addInitScript((dil) => {
    localStorage.setItem("enstruman", JSON.stringify({ cihaz: "telli-deneme-" + "a".repeat(12), ayar: { dil, el: "sag", kulaklik: false, kamera: "user", metronom: 0.8 }, enstrumanlar: ["gitar"], secili: "gitar", karsilandi: true, son_ders: "gitar-1", ilerleme: {}, gunler: [], sure: {}, yas: Date.now(), onay_surum: 3 }));
    // Mikrofon: testere dişi ton, tel gibi üst sesli; __ton(hz) çalar, __ton(0) susar.
    navigator.mediaDevices.getUserMedia = async () => {
      const ac = new AudioContext(), o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter(), h = ac.createMediaStreamDestination();
      o.type = "sawtooth"; g.gain.value = 0; f.type = "lowpass"; f.frequency.value = 2400;
      o.connect(g).connect(f).connect(h); o.start();
      window.__ton = (hz) => { if (hz) o.frequency.setValueAtTime(hz, ac.currentTime); g.gain.setTargetAtTime(hz ? 0.35 : 0, ac.currentTime, 0.02); };
      return h.stream;
    };
  }, dil);
  const s = await ctx.newPage();
  const hatalar = [];
  s.on("pageerror", (e) => hatalar.push(String(e)));
  s.on("console", (m) => m.type() === "error" && hatalar.push(m.text()));
  await s.route("**/api/sayac", (y) => y.fulfill({ json: { ok: true } }));
  await s.goto(ADRES, { waitUntil: "load" });
  await s.waitForTimeout(1200);
  await s.waitForFunction(() => window.__enstruman?.ui?.katalog?.dersler?.length, null, { timeout: 15000 });
  await s.mouse.click(195, 5);
  const ac = async (id, adim = 0) => {
    await s.evaluate(() => window.__enstruman.ui.sekme("calis"));
    await s.waitForTimeout(60);
    await s.evaluate(([id, adim]) => window.__enstruman.ui.git({ ad: "ders", id, adim }), [id, adim]);
    await s.waitForTimeout(350);
  };
  const ton = async (hz, ms = 900) => { await s.evaluate((h) => window.__ton?.(h), hz); await s.waitForTimeout(ms); };
  const yazi = (sec) => s.evaluate((x) => document.querySelector(x)?.innerText.replace(/\s+/g, " ").trim() ?? "", sec);
  return { ctx, s, hatalar, ac, ton, yazi };
}

const HZ = (n) => { const m = /^([A-G])(#?)(\d)$/.exec(n); return 440 * 2 ** ((12 * (+m[3] + 1) + { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] ? 1 : 0) - 69) / 12); };
const { ctx, s, hatalar, ac, ton, yazi } = await sayfaAc("tr");

// 1) Akort
for (const [ders, teller] of [["baglama-1", ["A3", "D4", "G3"]], ["gitar-1", ["E2", "A2", "D3", "G3", "B3", "E4"]], ["keman-1", ["G3", "D4", "A4", "E5"]]]) {
  await ac(ders, 2);
  await ton(HZ(teller[0]) * 2 ** (-30 / 1200));
  const pes = `${await yazi(".gosterge .olcum")} · ${await yazi(".gosterge .alt")}`;
  sonuc(`${ders} akordu: 30 sent pes tel`, /−30 sent/.test(pes) && /Teli biraz sık/.test(pes), pes);
  await ton(0, 500);
  const kalanlar = [];
  for (const n of teller) {
    await ton(HZ(n), 1100);
    const alt = await yazi(".gosterge .alt");
    if (alt !== "Tamam, bu tel akortlu") kalanlar.push(`${n}: ${alt} ${await yazi(".gosterge .olcum")}`);
    await ton(0, 450);
  }
  const iyi = await s.evaluate(() => document.querySelectorAll(".teller .tel.iyi").length);
  sonuc(`${ders} akordu: bütün teller tamam`, !kalanlar.length && iyi === teller.length, kalanlar.join("; ") || `${iyi} tel ✓`);
}

// 2) Notayı bul
for (const [ders, adim, pes, tiz, dogru] of [["baglama-3", 0, "A#3", "C#4", "B3"], ["keman-3", 2, "C5", "E5", "D5"]]) {
  await ac(ders, adim);
  await ton(HZ(pes));
  const a = await yazi(".sap .yazi"), okA = await s.locator(".sap .duyulan path").count();
  await s.screenshot({ path: `${CIKTI}/bul-${ders}.png` });
  await ton(HZ(tiz));
  const b = await yazi(".sap .yazi");
  sonuc(`${ders} notayı bul: yön`, /gövdeye doğru/.test(a) && /sapın başına doğru/.test(b) && okA === 1, `${a} / ${b}`);
  await ton(HZ(dogru), 1300);
  await ton(0, 200);
  sonuc(`${ders} notayı bul: bulundu`, await s.evaluate(() => /Buldun!/.test(document.querySelector("main")?.innerText ?? "")));
}

// 3) Örnek: yanan yerler
async function izle(ders, adim, tempo, sn, oku) {
  await ac(ders, adim);
  await s.evaluate((oku) => {
    window.__iz = [];
    const f = new Function(`return (${oku})()`);
    window.__izle = setInterval(() => { const x = f(); if (x != null && window.__iz.at(-1) !== x) window.__iz.push(x); }, 15);
  }, oku.toString());
  await s.locator(".yol-adim").first().click();
  await s.waitForTimeout(sn * 1000);
  await s.evaluate(() => clearInterval(window.__izle));
  const iz = await s.evaluate(() => window.__iz);
  if (await s.getByRole("button", { name: /Durdur/ }).count()) await s.getByRole("button", { name: /Durdur/ }).first().click();
  return iz;
}
const yananYer = () => { const x = [...document.querySelectorAll(".sap .nokta.yan")].map((n) => n.getAttribute("aria-label")).join(" + "); return x || null; };
{
  const iz = await izle("keman-3", 3, 60, 8.5, yananYer);
  const beklenen = ["La: La teli boş", "Si: La teli, 1. parmak", "Do♯: La teli, 2. parmak", "Re: La teli, 3. parmak", "Do♯: La teli, 2. parmak", "Si: La teli, 1. parmak", "La: La teli boş"];
  sonuc("keman örneği: yanan yerler nota sırasıyla", JSON.stringify(iz.slice(0, 7)) === JSON.stringify(beklenen), iz.join(" → "));
}
{
  const iz = await izle("ukulele-1", 4, 60, 3, yananYer);
  sonuc("ukulele ritmi: dört tel birlikte yanar", iz.length === 1 && iz[0].split(" + ").length === 4, iz.join(" → "));
}
{
  const kutu = () => { const l = [...document.querySelectorAll(".desen .kutu")]; const i = l.findIndex((x) => x.classList.contains("etkin")); return i < 0 ? null : i; };
  const iz = await izle("gitar-5", 1, 60, 5, kutu);
  sonuc("gitar ritmi: 've' vuruşları da yanar", [0, 1, 2, 3, 4, 5, 6, 7].every((x) => iz.includes(x)), iz.join(","));
}

// 4) Bütün alıştırmalar
const eksik = [];
let bakilan = 0;
for (const d of DERSLER.filter((x) => TELLI.includes(x.enstruman)))
  for (const [i, a] of d.adimlar.entries()) {
    if (!["nota", "bul", "ritim", "serbest", "akor"].includes(a.tur)) continue;
    await ac(d.id, i);
    bakilan++;
    const v = await s.evaluate(() => ({ sap: document.querySelectorAll(".gorsel .sap .nokta").length, akor: document.querySelectorAll(".gorsel .sekil").length, tasma: document.documentElement.scrollWidth > innerWidth || [...document.querySelectorAll(".sap .nokta .yuz")].some((n) => { const r = n.getBoundingClientRect(), k = n.closest(".sap").getBoundingClientRect(); return r.left < k.left || r.right > k.right || r.bottom > k.bottom || r.top < k.top; }) }));
    if (!(v.sap || v.akor) || v.tasma) eksik.push(`${d.id} ${i + 1}: ${JSON.stringify(v)}`);
  }
sonuc(`bütün telli alıştırmalarda resim (${bakilan})`, !eksik.length, eksik.join("; "));
sonuc("sayfa hatası yok", !hatalar.length, hatalar.slice(0, 3).join(" | "));
await ctx.close();

// 5) İngilizce
{
  const en = await sayfaAc("en");
  const turkce = new Set();
  for (const d of DERSLER.filter((x) => TELLI.includes(x.enstruman)))
    for (const [i, a] of d.adimlar.entries()) {
      if (!["nota", "bul", "ritim", "serbest", "akor"].includes(a.tur)) continue;
      await en.ac(d.id, i);
      const x = await en.s.evaluate(() => { const g = document.querySelector(".gorsel"); return [g?.innerText ?? "", ...[...(g?.querySelectorAll("[aria-label]") ?? [])].map((n) => n.getAttribute("aria-label"))].join("\n"); });
      for (const m of x.matchAll(/[^\n]*(?:\btel\b|teli|\bperde|parmak|\bboş\b|akoru|kaydır|dokun)[^\n]*/gi)) turkce.add(`${d.id} ${i + 1}: ${m[0]}`);
    }
  sonuc("İngilizcede Türkçe tel yazısı yok", !turkce.size, [...turkce].slice(0, 6).join(" | "));
  sonuc("İngilizcede sayfa hatası yok", !en.hatalar.length, en.hatalar.slice(0, 3).join(" | "));
  await en.ctx.close();
}

console.log(`\n${gecen} geçti, ${kalan} kaldı`);
await tarayici.close();
process.exit(kalan ? 1 : 0);
