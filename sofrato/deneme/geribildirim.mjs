// Önce baslat.sh, sonra NODE_PATH=$(npm root -g) node sofrato/deneme/geribildirim.mjs
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const ADRES = process.env.VITRIN_ADRES || "http://127.0.0.1:5173/";
const MODEL = "http://127.0.0.1:8790";
const ayar = async (s = "") => (await fetch(MODEL + "/ayar" + s)).json();
const onceki = await ayar();
const tarayici = await chromium.launch({
  args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required"],
});
try {
  await ayar("?bekle=0");
  const page = await tarayici.newPage({
    viewport: { width: 360, height: 640 }, locale: "tr-TR", timezoneId: "Europe/Istanbul",
    permissions: ["camera", "microphone"], isMobile: true, hasTouch: true, reducedMotion: "reduce",
  });
  const hatalar = [];
  const kanallar = [];
  page.on("pageerror", (e) => hatalar.push(e.message));
  page.on("websocket", (ws) => {
    if (ws.url().includes("/api/canli")) kanallar.push(ws);
  });

  await page.addInitScript(() => {
    if (!localStorage.getItem("sofrato")) localStorage.setItem("sofrato", JSON.stringify({
      cihaz: "geribildirim-" + crypto.randomUUID(), onay: { t: Date.now(), surum: 2, yazi: Date.now() },
      ayar: { dil: "tr" }, dolap: { malzemeler: ["domates"], temel: true },
    }));

    // Sahte kameranın yanına açıp kapatabildiğimiz bir mikrofon bağla. Ses gerçek
    // mikrofon işleyicisinden geçsin ve molada yeterli sinyal geldiğini ölçelim.
    const al = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = async (istek) => {
      if (!istek.audio) return al(istek);
      const akis = istek.video ? await al({ video: istek.video }) : new MediaStream();
      const ctx = new AudioContext();
      const kaynak = ctx.createOscillator();
      const kazanc = ctx.createGain();
      const hedef = ctx.createMediaStreamDestination();
      kazanc.gain.value = 0;
      kaynak.connect(kazanc).connect(hedef);
      kaynak.start();
      await ctx.resume();
      akis.addTrack(hedef.stream.getAudioTracks()[0]);
      window.sesVer = (ac) => { kazanc.gain.value = ac ? 0.6 : 0; };
      return akis;
    };
    window.sesliParca = 0;
    window.AudioWorkletNode = class extends AudioWorkletNode {
      constructor(ctx, ad, ...args) {
        super(ctx, ad, ...args);
        if (ad === "mikrofon") this.port.addEventListener("message", ({ data }) => {
          if (data.rms > 0.08) window.sesliParca++;
        });
      }
    };
  });

  const dugme = (name, kok = page) => kok.getByRole("button", { name, exact: true });
  const hal = (h) => page.waitForFunction((h) => window.__sofrato.ders.etkin?.hal === h, h);
  const arama = page.getByRole("searchbox");
  const odak = () => arama.evaluate((e) => e === document.activeElement);
  const menu = page.getByRole("navigation", { name: "Ana menü" });
  await page.goto(ADRES);
  await dugme("Keşfet", menu).click();
  assert.equal(await odak(), false);
  await arama.fill("mercimek");
  await dugme("20 dk ve altı").click();
  await dugme("Mutfak", menu).click();
  await dugme("Yemek ara").tap();
  assert.equal(await odak(), true);
  assert.equal(await arama.inputValue(), "");
  await page.locator(".kesfet .kategori").first().waitFor();
  assert.equal(await page.locator(".suzgec.etkin").count(), 0);
  await arama.fill("me");
  assert.equal(await page.locator(".yazdir").count(), 0);
  await arama.fill("mercimek");
  await page.getByText("Aradığın bu değil mi?").waitFor();
  await arama.fill("  falafel  ");
  const bos = page.locator(".bos-sonuc");
  const yazdir = dugme("“falafel” tarifini şefe yazdır", bos);
  await yazdir.waitFor();
  assert.match(await bos.getByRole("button").first().innerText(), /falafel/);
  await dugme("Süzgeçleri temizle", bos).waitFor();

  const yol = "**/api/dolap/tarif";
  const hata = "Tarif şu an hazırlanamadı. Bir daha dener misin?";
  await page.route(yol, (r) => r.fulfill({ json: { ok: false, neden: hata } }), { times: 1 });
  await yazdir.click();
  await bos.getByRole("alert").filter({ hasText: hata }).waitFor();

  // Yanıt dönene kadar düğme kilitli. Ekrandan çıkıp geri gelse de eski istek yönlendirmemeli.
  const gecit = Promise.withResolvers();
  await page.route(yol, async (r) => { await gecit.promise; await r.continue(); }, { times: 1 });
  await yazdir.click();
  const bekle = dugme("Şef tarifi yazıyor…");
  await bekle.waitFor();
  assert.ok(await bekle.isDisabled());
  await dugme("Mutfak", menu).click();
  await dugme("Yemek ara").tap();
  gecit.resolve();
  await page.waitForFunction(() => window.__sofrato.kayit.desenler?.some((p) => p.baslik === "Falafel"));
  assert.equal(await page.evaluate(() => window.__sofrato.ui.ekran), "kesfet");
  await arama.fill("FALAFEL");
  await page.locator(".tarif-adi").filter({ hasText: "Falafel" }).waitFor();
  assert.equal(await page.locator(".yazdir").count(), 0);
  console.log("Geçti · Odak, süzgeçler, hata, ekrandan ayrılma ve kayıtlı arama");

  // Ayrı bir cihazda aynı aramayı sonuna kadar izle.
  await page.evaluate(() => localStorage.removeItem("sofrato"));
  await page.reload();
  await dugme("Yemek ara").tap();
  await arama.fill(" falafel ");
  const istek = page.waitForRequest(yol);
  await yazdir.click();
  const govde = (await istek).postDataJSON();
  assert.deepEqual(govde.malzemeler, []);
  assert.deepEqual(govde.oneri, { baslik: "falafel", alt: "" });
  assert.equal(govde.kaynak, "sor");
  await page.getByRole("heading", { name: "Falafel", exact: true }).waitFor();
  const metinler = await page.evaluate(() => window.__sofrato.ui.tarif.adimlar.map((a) => a.anlatim));
  assert.ok(metinler.length >= 3);
  await dugme("Adımlar").click();
  const anlatim = page.locator(".adim-listesi .adim-anlatim:visible");
  assert.deepEqual(await anlatim.allInnerTexts(), metinler);
  const birinci = page.locator(".adim-listesi .adim-dugme").first();
  await birinci.click();
  await page.locator(".adim-icerik .ipucu").first().waitFor();
  await birinci.click();
  assert.deepEqual(await anlatim.allInnerTexts(), metinler);
  await dugme("Malzemeler").click();
  await dugme("Porsiyonu artır").click();
  // Not tarifte adın altında, canlı panelde satırın sonunda. Her kalemin üç alanını ayrı karşılaştır.
  const malzemeSatirlari = (kok) => kok.locator(".malzeme-listesi li:visible").evaluateAll((satirlar) =>
    satirlar.map((satir) => ({
      ad: satir.querySelector(".malzeme-ad").innerText.split("\n")[0].trim(),
      miktar: satir.querySelector(".miktar")?.innerText.trim() ?? "",
      not: satir.querySelector(".malzeme-ad small, .malzeme-not")?.innerText.trim() ?? "",
    })));
  const malzemeler = await malzemeSatirlari(page);
  assert.equal(malzemeler.length, 5);
  assert.deepEqual(malzemeler[0], { ad: "nohut", miktar: "300 g", not: "önceden ıslatılmış" });
  assert.equal(kanallar.length, 0);
  console.log("Geçti · Şefe yazdırma, anlatımlar ve porsiyon");

  await dugme("Şefle pişir").click();
  await dugme("Pişirmeye başla").click();
  await page.waitForFunction(() => typeof window.sesVer === "function");
  await dugme("Şefi çağır").click();
  await hal("canli");
  const panel = page.getByRole("dialog", { name: "Tarif", exact: true });
  const satir = page.locator(".adim-karti .malzeme-ozeti");
  await satir.waitFor();
  const ozetiDogrula = async () => {
    const ozet = satir.locator(".ozet");
    await page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise((bitti) => requestAnimationFrame(() => requestAnimationFrame(bitti)));
    });
    const metin = (await ozet.innerText()).replace(/\s+/g, " ").trim();
    assert.match(metin, /^300 g nohut(?:, | \+)/);
    const n = malzemeler.length - Number(metin.match(/ \+(\d+)$/)?.[1]);
    assert.ok(n >= 1 && n <= 3, metin);
    const ilk = malzemeler.slice(0, n).map(({ ad, miktar }) => [miktar, ad].filter(Boolean).join(" "));
    assert.equal(metin, (ilk.join(", ") + " +" + (malzemeler.length - n)).replace(/\s+/g, " "));
    assert.ok(await ozet.evaluate((e) => e.clientHeight <= 2 * parseFloat(getComputedStyle(e).lineHeight) + 1));
  };
  await ozetiDogrula();
  for (const width of [320, 360]) {
    await page.setViewportSize({ width, height: 640 });
    await ozetiDogrula();
    const yerler = await page.locator(".kumanda-dugme").evaluateAll((liste) =>
      liste.map((e) => e.getBoundingClientRect().toJSON()));
    assert.equal(yerler.length, 4);
    assert.ok(yerler.every((r, i) => r.left >= 0 && r.right <= width && r.bottom <= 640 && r.top >= 0 && (!i || yerler[i - 1].right <= r.left)));
  }
  for (const ac of [dugme("Tarif"), satir]) {
    await ac.click();
    await panel.getByRole("heading", { name: "Malzemeler" }).waitFor();
    assert.deepEqual(await malzemeSatirlari(panel), malzemeler);
    assert.deepEqual(await panel.locator(".butun .adim-anlatim").allInnerTexts(), metinler);
    assert.equal(await page.evaluate(() => window.__sofrato.ders.etkin.hal), "canli");
    await dugme("Kapat", panel).click();
    await panel.waitFor({ state: "detached" });
  }
  assert.equal(kanallar.length, 1);
  assert.ok(!kanallar[0].isClosed());
  console.log("Geçti · Dar ekranda kumanda, Tarif paneli ve malzeme satırı");

  const kapandi = kanallar[0].waitForEvent("close");
  await dugme("Durdur").click();
  await kapandi;
  await page.getByRole("heading", { name: "Şefi durdurdun" }).waitFor();
  const sure = page.getByRole("timer", { name: /^Süre durdu, kalan / });
  const kalan = await sure.innerText();
  assert.equal(await page.locator(".mola .bekleme-suresi").innerText(), kalan);
  await page.evaluate(() => window.sesVer(true));
  await page.waitForFunction(() => window.sesliParca >= 20, null, { timeout: 8000 });
  await page.evaluate(() => window.sesVer(false));
  assert.equal(await sure.innerText(), kalan);
  assert.equal(kanallar.length, 1);
  await dugme("Devam et").click();
  await hal("canli");
  assert.equal(kanallar.length, 2);
  assert.ok(!kanallar[1].isClosed());
  await dugme("Pişirmeyi bitir", page.locator(".kamera-dugmeleri")).click();
  await dugme("Mutfağa dön", page.locator(".son header")).click();
  console.log("Geçti · Kanal kapandı, ses şefi çağırmadı, Devam et bağlandı");

  const okul = page.locator("section.raf.okul");
  await okul.waitFor();
  assert.equal(await okul.locator(".ders-no").count(), 3);
  for (const ac of [okul.getByRole("button", { name: /Şef okulu/ }), dugme("Tüm dersler", okul)]) {
    await ac.click();
    await dugme("Derse başla").waitFor();
    assert.equal(await page.locator(".okul-ekrani .ders-satiri").count(), 9);
    assert.ok(await page.evaluate(() => document.querySelector(".karne").getBoundingClientRect().top >=
      [...document.querySelectorAll(".ders-satiri")].at(-1).getBoundingClientRect().bottom));
    await dugme("Geri").click();
  }
  assert.deepEqual(hatalar, []);
  console.log("Geçti · Şef okulu");
} finally {
  await tarayici.close();
  await ayar("?bekle=" + Number(onceki.bekle));
}
