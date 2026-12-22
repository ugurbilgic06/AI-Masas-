// iPhone satın alma denemesi: www/index.html'e uygulamanın paketinden önce eklenir (yalnız denemede).
// Uygulama paketi değişmez; rıza verilmiş sayılır ve sunucu yanıtları buradan verilir. Abonelik durumu, sahte mağaza
// (SKTestSession) kurulana dek bekletilir: RevenueCat eklentisi ancak ondan sonra başlar.
(() => {
  localStorage.setItem("atolyem.dil", "tr");
  localStorage.setItem("atolyem", JSON.stringify({ cihaz: "ci-satinalma-denemesi-01", ilerleme: {}, ayar: { kamera: "user", kulaklik: false }, onay: { t: Date.now(), surum: 99 } }));

  window.__hatalar = [];
  const yaz = console.error.bind(console);
  console.error = (...a) => {
    window.__hatalar.push(a.map((x) => (x && x.name ? `${x.name}: ${x.message}` : String(x))).join(" ").slice(0, 200));
    yaz(...a);
  };

  let ac;
  const magaza = new Promise((c) => (ac = c));
  window.__magazaHazir = () => {
    window.Capacitor?.nativePromise?.("Purchases", "setLogLevel", { level: "VERBOSE" })?.catch?.(() => {}); // mağaza kaydı (calistir.sh)
    ac();
    return "tamam";
  };
  const json = (veri, status = 200) => new Response(JSON.stringify(veri), { status, headers: { "content-type": "application/json" } });
  const asil = window.fetch.bind(window);
  window.fetch = async (girdi, ayar) => {
    const adres = String((girdi && girdi.url) || girdi);
    if (!adres.includes("/api/")) return asil(girdi, ayar);
    if (!adres.includes("/api/durum")) return json({ ok: false }, 503); // katalog: paketin kendi yedeği
    await magaza;
    return json(window.__DURUM);
  };

  // XCTest'in kullandığı iki yardımcı
  window.__bas = (secici, yazi) => {
    const b = [...document.querySelectorAll(secici)].find((x) => (x.innerText || "").trim().startsWith(yazi));
    if (!b) return "yok";
    if (b.disabled) return "kilitli";
    b.click();
    return "basıldı";
  };
  window.__durumOku = () =>
    JSON.stringify({
      planlar: [...document.querySelectorAll(".teklif .plan")].map((x) => x.innerText.replace(/\s+/g, " ").trim()),
      dugmeler: [...document.querySelectorAll(".teklif > .dugme")].map((x) => `${x.innerText.trim()}${x.disabled ? " (kilitli)" : ""}`),
      iletiler: [...document.querySelectorAll(".teklif > .durum")].map((x) => x.innerText.trim()),
      hatalar: window.__hatalar,
    });
})();
