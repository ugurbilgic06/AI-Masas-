// Gerçek iOS kabuğunda klavye (kabuk.sh, BOLUM=klavye). WKWebView klavye için sayfayı küçültmez, üstünü örter ve kaydırır:
// alttan açılan "Hocayı bildir" penceresinde yazı alanı ve "Gönder" klavyenin arkasında kalıyor mu, klavye kapanınca pencere
// yerine dönüyor mu, ararken sonuçlar görünüyor mu, "ara" tuşu klavyeyi kapatıyor mu. iOS sayfayı klavye için kaydırınca öğe
// ölçüleri ekrana göredir (kayma onlardan düşülmüştür): görünen alan 0'dan visualViewport.height'a kadardır. Son söz ekran
// karelerindedir. Bildirim gönderilmez (/api/bildir ve /api/sayac engellenir).
(function () {
  const yaz = (s) => console.log("KOPRU " + s);
  const uyu = (ms) => new Promise((c) => setTimeout(c, ms));
  const sonuc = (ad, ok, ayrinti) => yaz(`${ok ? "GEÇTİ" : "KALDI"}  ${ad}${ayrinti ? "  " + ayrinti : ""}`);
  const kare = async (ad) => (yaz("kare " + ad), uyu(2500));
  const kat = window.__kat || 1;
  const bekle = async (f, sn = 20) => {
    const son = Date.now() + sn * kat * 1000;
    for (;;) {
      let v = null;
      try {
        v = f();
      } catch {}
      if (v || Date.now() > son) return v || null;
      await uyu(200);
    }
  };
  const duz = (s) => (s || "").replace(/\s+/g, " ").trim();
  const bul = (sec) => document.querySelector(sec);
  const dugme = (re) => [...document.querySelectorAll("button, a, [role=button]")].find((e) => re.test(duz(e.getAttribute("aria-label") || e.innerText)) && e.getBoundingClientRect().width);
  const bas = async (f, ad, sn = 20) => {
    const d = await bekle(() => (f() && !f().disabled ? f() : null), sn);
    if (d) d.click();
    else sonuc(`"${ad}" düğmesi bulundu`, false);
    return !!d;
  };
  const asil = window.fetch.bind(window);
  window.fetch = (u, o) => (/\/api\/(sayac|bildir)/.test(String(u?.url ?? u)) ? Promise.resolve(new Response('{"ok":true}')) : asil(u, o));

  const vv = window.visualViewport;
  /** Öğenin klavyenin üstünde kalan payı (0-1). */
  const gorunen = (e) => {
    const k = e.getBoundingClientRect();
    return k.height ? Math.max(0, Math.min(k.bottom, vv.height) - Math.max(k.top, 0)) / k.height : 0;
  };
  const yer = (ad, e) => {
    if (!e) return `${ad} yok`;
    const k = e.getBoundingClientRect();
    return `${ad} ${Math.round(k.top)}-${Math.round(k.bottom)} (%${Math.round(gorunen(e) * 100)})`;
  };
  const alan = () => `görünen alan ${Math.round(vv.offsetTop)}-${Math.round(vv.offsetTop + vv.height)}, sayfa ${innerHeight}, kayma ${Math.round(scrollY)}, ölçek ${vv.scale.toFixed(2)}`;

  addEventListener("load", async () => {
    try {
      sonuc("karşılama", await bekle(() => dugme(/^Start$/), 30));
      const boy = vv.height;
      const klavyeAcik = () => bekle(() => vv.height < boy - 150, 12);
      const klavyeKapali = () => bekle(() => vv.height > boy - 5, 12);
      await bas(() => dugme(/^Start$/), "Start");
      await bas(() => dugme(/^Guitar/), "Guitar");

      // ---------- alttan açılan pencerede yazı alanı ----------
      await bas(() => dugme(/^Settings$/), "Settings");
      await bas(() => dugme(/^Report the teacher/), "Report the teacher");
      const alanYazi = await bekle(() => bul(".bildir textarea"));
      const gonder = bul(".bildir .dugme");
      await bas(() => bul(".bildir .satir"), "neden");
      await kare("bildir");
      alanYazi.focus();
      sonuc("klavye açıldı", await klavyeAcik(), alan());
      await uyu(1200);
      sonuc("yazı alanı klavyenin üstünde", gorunen(alanYazi) > 0.95, `${alan()}; ${yer("yazı alanı", alanYazi)}, ${yer("Gönder", gonder)}`);
      await kare("bildir-klavye");
      document.execCommand("insertText", false, "The teacher told me to press the string very hard and my finger hurts now. It repeated the same advice three times in a row.");
      await uyu(1000);
      sonuc("yazarken yazı alanı klavyenin üstünde", gorunen(alanYazi) > 0.95 && alanYazi.value.length > 50, `${alan()}; ${yer("yazı alanı", alanYazi)}, ${yer("Gönder", gonder)}`);
      await kare("bildir-yazi");
      gonder.scrollIntoView({ block: "end" }); // parmakla yukarı kaydırmanın karşılığı
      await uyu(1200);
      sonuc("klavye açıkken Gönder'e kaydırılabiliyor", gorunen(gonder) > 0.95, `${alan()}; ${yer("Gönder", gonder)}`);
      await kare("bildir-gonder");
      alanYazi.blur();
      const kapandi = await klavyeKapali();
      await uyu(1500);
      sonuc("klavye kapanınca pencere yerine döndü", kapandi && Math.abs(vv.offsetTop) < 1 && Math.abs(scrollY) < 1 && gorunen(gonder) > 0.95, `${alan()}; ${yer("Gönder", gonder)}`);
      await kare("bildir-son");
      await bas(() => dugme(/^Send$/), "Send");
      sonuc("Gönder çalıştı, pencere kapandı", await bekle(() => !bul(".bildir"), 10));

      // ---------- sayfadaki arama kutusu ----------
      await bas(() => dugme(/^Explore$/), "Explore");
      const ara = await bekle(() => bul("input[type=search]"));
      ara.focus();
      sonuc("aramada klavye açıldı", await klavyeAcik(), alan());
      document.execCommand("insertText", false, "gui");
      await uyu(1500);
      const ilk = bul(".liste li");
      sonuc("ararken kutu ve ilk sonuç klavyenin üstünde", gorunen(ara) > 0.95 && !!ilk && gorunen(ilk) > 0.95, `${alan()}; ${yer("kutu", ara)}, ${yer("ilk sonuç", ilk)}, ${document.querySelectorAll(".liste li").length} sonuç`);
      await kare("arama");
      ara.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })); // klavyenin "ara" tuşu
      const kapandi2 = await klavyeKapali();
      await uyu(1200);
      sonuc("\"ara\" tuşu klavyeyi kapattı, sayfa yerine döndü", kapandi2 && Math.abs(vv.offsetTop) < 1 && Math.abs(scrollY) < 1, alan());
      await kare("arama-son");
    } catch (e) {
      sonuc("deneme sonuna kadar sürdü", false, String(e?.stack ?? e).slice(0, 400));
    }
    yaz("bitti");
  });
})();
