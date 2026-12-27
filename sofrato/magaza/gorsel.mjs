// Sofrato mağaza görselleri: App Store 6,9" (1290×2796), Google Play telefon (1080×2160), Play öne çıkan görsel
// (1024×500) ve Play simgesi (512). Ekranlar magaza/ekran.mjs'den (yerel deneme düzeni, 3x, 390×844 nokta, güvenli
// alanlar açık); üstteki 54 noktaya durum çubuğu ve ada, alttaki 34 noktaya ev çizgisi çizilir.
// Biçim uygulamayla aynı: düz marka renkleri, Fraunces başlık, Figtree metin, çizgi zeytin dalı; gölge ve geçiş yok.
// Çalıştırma: NODE_PATH=$(npm root -g) node sofrato/magaza/gorsel.mjs [--dil=en]  → magaza/gorseller(-en)/
import { createRequire } from "node:module";
import { mkdirSync, mkdtempSync, writeFileSync, readFileSync, existsSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const BURASI = dirname(fileURLToPath(import.meta.url));
const EN = process.argv.includes("--dil=en");
const DIL = EN ? "en" : "tr";
const EKRAN = join(process.env.SOFRATO_MAGAZA || "/tmp/sofrato-magaza", DIL);
const CIKTI = join(BURASI, EN ? "gorseller-en" : "gorseller");
const YAZI = join(BURASI, "../uygulama/node_modules/@fontsource-variable");
const GORSEL = join(BURASI, "../tasarim/gorsel");
mkdirSync(CIKTI, { recursive: true });
const GECICI = mkdtempSync(join(tmpdir(), "sofrato-magaza-"));
const url = (yol) => pathToFileURL(yol).href;

const R = { tugla: "#B93E29", krem: "#FBF7F0", seftali: "#F2C4A8", koyu: "#17130F", tereyagi: "#F3DBA6", murekkep: "#241C17" };
const ekran = (ad) => join(EKRAN, `${ad}.png`);
// Zemin ve yazı renkleri sırayla; durum: durum çubuğu yazısı (kamera ekranlarında açık, diğerlerinde koyu).
const KARELER = [
  { ad: "canli", zemin: R.tugla, yazi: R.krem, cizgi: R.seftali, durum: R.krem },
  { ad: "bekleme", zemin: R.koyu, yazi: R.krem, cizgi: R.seftali, durum: R.krem },
  { ad: "gor", zemin: R.seftali, yazi: R.murekkep, cizgi: R.tugla, durum: R.murekkep },
  { ad: "dolap", zemin: R.krem, yazi: R.murekkep, cizgi: R.tugla, durum: R.murekkep },
  { ad: "tarif", zemin: R.tereyagi, yazi: R.murekkep, cizgi: R.tugla, durum: R.murekkep },
  { ad: "plan", zemin: R.tugla, yazi: R.krem, cizgi: R.seftali, durum: R.murekkep },
];
const YAZILAR = EN
  ? {
      canli: ["A live AI chef<br>in your kitchen", "It sees your pan, talks you through every step and answers you.", "Camera image is illustrative."],
      bekleme: ["Hands full?<br>Just talk", "The chef sets the timer, waits while it simmers and comes back on time.", "Camera image is illustrative."],
      gor: ["Snap a dish,<br>get the recipe", "Works with a photo or a link. Then cook it step by step with the chef."],
      dolap: ["Dinner from<br>your fridge", "Add what you have and see what you can cook tonight."],
      tarif: ["Every step<br>has a photo", "From weeknight dinners to fine dining, see what it should look like."],
      plan: ["Plan the week,<br>shop once", "Your weekly menu writes the grocery list for you."],
    }
  : {
      canli: ["Mutfağında<br>canlı bir şef", "Yapay zekâ şefin tavanı görür, adım adım anlatır, sorunu yanıtlar.", "Kamera görüntüsü temsilîdir."],
      bekleme: ["Ellerin doluysa<br>konuş yeter", "Şef zamanlayıcıyı kurar, yemek pişerken bekler, vakti gelince döner.", "Kamera görüntüsü temsilîdir."],
      gor: ["Yemeği çek,<br>tarifi gelsin", "Fotoğraf ya da bağlantı yeter. Sonra şefle adım adım pişir."],
      dolap: ["Dolabındakilerle<br>ne pişer?", "Elindekileri ekle, bu akşam ne pişirebileceğini gör."],
      tarif: ["Her adımın<br>fotoğrafı var", "Ev yemeğinden fine dining'e, nasıl görünmesi gerektiğini gör."],
      plan: ["Haftanı planla,<br>tek seferde al", "Alışveriş listesi haftalık menünden kendiliğinden çıkar."],
    };
const BOYUTLAR = [
  { ad: "apple", W: 1290, H: 2796 },
  { ad: "play", W: 1080, H: 2160 },
];
const yazilar = ["fraunces/opsz.css", "figtree/wght.css"].map((y) => `<link rel="stylesheet" href="${url(join(YAZI, y))}">`).join("\n");

const marka = (renk) => `<span class="marka">Sofrat<span>o<svg viewBox="0 0 22 13" aria-hidden="true" fill="${renk}">MARKA_YAPRAK</svg></span></span>`;
// Uygulamanın ana sayfasındaki yaprak ve tarif kapağındaki zeytin dalı.
const mutfak = readFileSync(join(BURASI, "../uygulama/src/ekranlar/Mutfak.svelte"), "utf8");
const YAPRAK = mutfak.match(/viewBox="0 0 22 13"[\s\S]*?>\s*([\s\S]*?)<\/svg/)[1];
const kapak = readFileSync(join(BURASI, "../uygulama/src/tasarim/bilesenler/TarifGorsel.svelte"), "utf8");
const DAL = kapak.match(/viewBox="0 0 100 180"[\s\S]*?>\s*(<path[\s\S]*?)<\/svg/)[1];
const markaYaz = (renk) => marka(renk).replace("MARKA_YAPRAK", YAPRAK);

const durumCubugu = (renk) => `<div class="durum" style="color:${renk}"><span class="saat">9:41</span><svg class="sag" viewBox="0 0 78 14" aria-hidden="true"><g fill="${renk}"><rect x="0" y="9" width="3.2" height="4.4" rx="1"/><rect x="4.8" y="6.6" width="3.2" height="6.8" rx="1"/><rect x="9.6" y="4" width="3.2" height="9.4" rx="1"/><rect x="14.4" y="1.4" width="3.2" height="12" rx="1"/>
<path d="M29.5 4.2a10.6 10.6 0 0 1 14.6 0l1.3-1.4a12.5 12.5 0 0 0-17.2 0Zm2.4 2.5a7.2 7.2 0 0 1 9.8 0l1.3-1.4a9.1 9.1 0 0 0-12.4 0Zm2.4 2.5a3.8 3.8 0 0 1 5 0L36.8 12Z"/>
<rect x="52" y="1.2" width="23" height="11.6" rx="3.6" fill="none" stroke="${renk}" stroke-opacity=".5" stroke-width="1.1"/><rect x="54" y="3.2" width="19" height="7.6" rx="2.2"/><path d="M76.4 5v4c.9-.3 1.4-1.1 1.4-2s-.5-1.7-1.4-2Z" fill-opacity=".5"/></g></svg></div>`;

function sayfa(k, i, W, H) {
  const [baslik, alt, not] = YAZILAR[k.ad];
  const s = W / 1290;
  const kisa = H / W < 2.1; // Play (1:2) daha kısa: yazı ve telefon küçülür
  const px = (n) => `${Math.round(n * s * (kisa ? 0.92 : 1))}px`;
  return `<!doctype html><html lang="${DIL}"><head><meta charset="utf-8">${yazilar}
<style>
  html, body { margin: 0; width: ${W}px; height: ${H}px; overflow: hidden; }
  body { background: ${k.zemin}; color: ${k.yazi}; font-family: "Figtree Variable", sans-serif; box-sizing: border-box; position: relative;
    padding: ${px(kisa ? 84 : 112)} ${px(84)} 0; text-align: center; }
  .marka { display: inline-block; font: 630 ${px(74)}/1 "Fraunces Variable", serif; letter-spacing: -.07em; font-optical-sizing: auto; }
  .marka span { position: relative; }
  .marka svg { position: absolute; top: .04em; right: -.075em; width: .39em; transform: rotate(-10deg); }
  h1 { font: 600 ${px(kisa ? 138 : 146)}/.98 "Fraunces Variable", serif; letter-spacing: -.03em; word-spacing: .05em; margin: ${px(kisa ? 34 : 46)} 0 ${px(kisa ? 22 : 28)}; position: relative; z-index: 2; }
  .alt { font-size: ${px(46)}; line-height: 1.28; font-weight: 500; margin: 0 auto; max-width: ${px(940)}; position: relative; z-index: 2; text-wrap: balance; }
  .not { font-size: ${px(28)}; line-height: 1.2; font-weight: 500; margin: ${px(16)} 0 0; opacity: .78; position: relative; z-index: 2; }
  .dal { position: absolute; width: ${px(430)}; fill: none; stroke: ${k.cizgi}; stroke-width: 1.1; stroke-linecap: round; stroke-linejoin: round; opacity: .75; }
  .dal.sol { left: ${px(-150)}; top: ${px(kisa ? 430 : 560)}; transform: rotate(-14deg); }
  .dal.sag { right: ${px(-150)}; top: ${px(kisa ? 120 : 190)}; transform: scaleX(-1) rotate(-14deg); }
  .sahne { position: absolute; left: 0; right: 0; top: ${kisa ? 528 : 741}px; display: flex; justify-content: center; }
  .telefon { width: ${kisa ? 806 : 1016}px; padding: ${px(17)}; box-sizing: border-box; background: ${k.zemin === R.koyu ? "#3A302A" : R.koyu}; border-radius: ${px(142)}; position: relative; }
  .ekran { width: 100%; aspect-ratio: 390 / 844; border-radius: ${px(126)}; overflow: hidden; position: relative; background: ${R.krem}; }
  .ekran > img { width: 100%; height: 100%; display: block; }
  .durum { position: absolute; left: 0; right: 0; top: 0; height: ${(54 / 844) * 100}%; display: flex; align-items: center; justify-content: space-between; padding: 0 8.5% 0 10.5%; box-sizing: border-box; }
  .saat { font-weight: 700; font-size: ${px(43)}; letter-spacing: -.01em; padding-top: 1.6%; }
  .sag { width: 19%; padding-top: 1.6%; }
  .ada { position: absolute; left: 50%; top: 1.25%; width: 31.5%; aspect-ratio: 125 / 37; transform: translateX(-50%); background: #000; border-radius: 999px; }
  .foto { position: absolute; z-index: 3; box-sizing: border-box; width: 38%; right: -9.6%; top: .2%; padding: ${px(15)}; background: ${R.krem}; border-radius: ${px(46)}; transform: rotate(5deg); border: ${px(3)} solid ${R.koyu}; }
  .foto img { display: block; width: 100%; aspect-ratio: 1; object-fit: cover; object-position: 50% 62%; border-radius: ${px(32)}; }
</style></head><body>
  <svg class="dal sol" viewBox="0 0 100 180" aria-hidden="true">${DAL}</svg>
  <svg class="dal sag" viewBox="0 0 100 180" aria-hidden="true">${DAL}</svg>
  ${markaYaz(k.cizgi)}
  <h1>${baslik}</h1>
  <p class="alt">${alt}</p>
  ${not ? `<p class="not">${not}</p>` : ""}
  <div class="sahne"><div class="telefon">
    ${k.ad === "gor" ? `<div class="foto"><img src="${url(join(GORSEL, "tarif-tavuklu-pad-thai.jpg"))}" alt=""></div>` : ""}
    <div class="ekran"><img src="${url(ekran(k.ad))}" alt="">${durumCubugu(k.durum)}<span class="ada"></span></div>
  </div></div>
</body></html>`;
}

// Google Play öne çıkan görsel (1024×500): solda marka ve söz, sağda şefin tavaya bakışı ve konuşma kutusu.
function tanitim() {
  const m = EN ? { soz: "Your live AI chef<br>in the kitchen", balon: "Beautiful crust. Now lower the heat a little." } : { soz: "Mutfağında<br>canlı bir şef", balon: "Kabuğu tam oldu. Şimdi ateşi biraz kıs." };
  return `<!doctype html><html lang="${DIL}"><head><meta charset="utf-8">${yazilar}
<style>
  html, body { margin: 0; width: 1024px; height: 500px; overflow: hidden; }
  body { background: ${R.tugla}; color: ${R.krem}; font-family: "Figtree Variable", sans-serif; position: relative; }
  .marka { display: inline-block; font: 630 118px/1 "Fraunces Variable", serif; letter-spacing: -.07em; font-optical-sizing: auto; }
  .marka span { position: relative; }
  .marka svg { position: absolute; top: .04em; right: -.075em; width: .39em; transform: rotate(-10deg); }
  .sol { position: absolute; left: 76px; top: 112px; }
  .sol p { font: 520 41px/1.12 "Fraunces Variable", serif; letter-spacing: -.03em; margin: 26px 0 0; }
  .daire { position: absolute; right: 54px; top: 34px; width: 432px; height: 432px; border-radius: 50%; overflow: hidden; border: 7px solid ${R.seftali}; box-sizing: border-box; }
  .daire img { width: 100%; height: 100%; object-fit: cover; object-position: 50% 45%; display: block; }
  .dal { position: absolute; width: 190px; fill: none; stroke: ${R.seftali}; stroke-width: 1.2; stroke-linecap: round; stroke-linejoin: round; opacity: .7; }
  .balon { position: absolute; right: 322px; bottom: 44px; width: 268px; background: ${R.koyu}; color: ${R.krem}; border-radius: 24px; padding: 16px 20px 16px 82px; box-sizing: border-box; font-size: 21px; line-height: 1.25; font-weight: 560; text-wrap: balance; }
  .balon img { position: absolute; left: 16px; top: 50%; width: 52px; height: 52px; border-radius: 50%; border: 2px solid ${R.krem}; box-sizing: border-box; transform: translateY(-50%); }
</style></head><body>
  <svg class="dal" style="left:-104px;top:262px;transform:rotate(-14deg)" viewBox="0 0 100 180">${DAL}</svg>
  <svg class="dal" style="right:-84px;top:-60px;transform:scaleX(-1) rotate(-14deg)" viewBox="0 0 100 180">${DAL}</svg>
  <div class="sol">${markaYaz(R.seftali)}<p>${m.soz}</p></div>
  <div class="daire"><img src="${url(join(GORSEL, "mutfak-antrikot.jpg"))}" alt=""></div>
  <div class="balon"><img src="${url(join(BURASI, "../uygulama/src/varliklar/sefler/ada.jpg"))}" alt="">${m.balon}</div>
</body></html>`;
}

for (const k of KARELER) if (!existsSync(ekran(k.ad))) throw new Error(`ekran görüntüsü yok: ${ekran(k.ad)} (önce magaza/ekran.mjs)`);
const tarayici = await chromium.launch();
let no = 0;
async function cek(html, W, H, yol) {
  const ctx = await tarayici.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const dosya = join(GECICI, `sayfa-${++no}.html`);
  writeFileSync(dosya, html);
  await page.goto(url(dosya));
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth > 0));
  await page.screenshot({ path: yol });
  await ctx.close();
  console.log("yazıldı", yol);
}
const simge = `<!doctype html><style>html,body{margin:0;width:512px;height:512px;overflow:hidden}svg{display:block;width:512px;height:512px}</style>${readFileSync(join(BURASI, "../web/simge-tam.svg"), "utf8")}`;
await Promise.all([
  ...BOYUTLAR.flatMap((b) => KARELER.map((k, i) => cek(sayfa(k, i, b.W, b.H), b.W, b.H, join(CIKTI, `${b.ad}-${i + 1}.png`)))),
  cek(tanitim(), 1024, 500, join(CIKTI, "play-tanitim-1024x500.png")),
  cek(simge, 512, 512, join(CIKTI, "play-simge-512.png")),
]);
await tarayici.close();
rmSync(GECICI, { recursive: true, force: true });
