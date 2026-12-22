// iPhone satın alma denemesi: index.html'e uygulamanın paketinden önce eklenir (calistir.sh, yalnız denemede).
// Uygulama paketi değişmez. Sunucuya giden istekler bu bilgisayardaki sunucuya (depodaki worker.js, wrangler) çevrilir:
// plan ve dakikalar, alımı RevenueCat'ten (taklit, sahte-rc.mjs) okuyan bu sunucudan gelir.
// Durum yanıtı, sahte mağaza (SKTestSession) kurulana dek bekletilir; RevenueCat eklentisi ancak ondan sonra başlar.
(() => {
  // Her açılış yeni bir telefon gibidir: kimlik rastgele, karşılama geçilmiş, dil İngilizce (mağaza incelemesindeki gibi).
  const cihaz = `ci-satinalma-${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
  localStorage.setItem("sofrato", JSON.stringify({ cihaz, onay: { t: Date.now(), surum: 2 }, profil: { diyet: "", kacin: [] }, ilerleme: {}, ayar: { dil: "en" } }));

  const hatalar = [];
  addEventListener("error", (e) => hatalar.push(String(e.message).slice(0, 200)));
  addEventListener("unhandledrejection", (e) => hatalar.push(String(e.reason?.message ?? e.reason).slice(0, 200)));

  let ac;
  const magaza = new Promise((c) => (ac = c));
  window.__magazaHazir = () => (ac(), "tamam");

  // RevenueCat eklentisi gerçektir; yalnız sunucusunun yerinde bu bilgisayardaki taklidi var.
  const P = window.Capacitor?.Plugins?.Purchases;
  const alinan = [];
  if (P) {
    const kur = P.configure.bind(P);
    const al = P.purchasePackage.bind(P);
    P.configure = async (o) => (await P.setProxyURL({ url: "http://127.0.0.1:8791" }), kur(o));
    P.purchasePackage = async (o) => {
      try {
        const r = await al(o);
        alinan.push(r.productIdentifier);
        return r;
      } catch (e) {
        hatalar.push(`purchasePackage: ${e?.code ?? ""} ${e?.message ?? e} ${e?.data?.underlyingErrorMessage ?? ""}`.slice(0, 260));
        throw e;
      }
    };
  } else hatalar.push("Purchases eklentisi yok");

  const asil = window.fetch.bind(window);
  window.fetch = async (u, o) => {
    const adres = String(u?.url ?? u);
    if (!adres.startsWith("https://sofrato.vardan.systems/")) return asil(u, o);
    if (/\/api\/durum/.test(adres)) await magaza;
    return asil(adres.replace("https://sofrato.vardan.systems", "http://127.0.0.1:8787"), o);
  };

  // XCTest'in kullandığı yardımcılar
  const duz = (e) => (e?.innerText ?? "").replace(/\s+/g, " ").trim();
  const hepsi = (secici) => [...document.querySelectorAll(secici)];
  window.__bas = (secici, yazi) => {
    const b = hepsi(secici).find((x) => duz(x).startsWith(yazi));
    if (!b) return "yok";
    if (b.disabled) return "kilitli";
    b.scrollIntoView({ block: "center" });
    b.click();
    return "basıldı";
  };
  window.__yazi = (secici) => hepsi(secici).map(duz).join(" | ");
  window.__durumOku = () =>
    JSON.stringify({
      planlar: hepsi(".teklif .plan").map(duz),
      dugmeler: hepsi(".teklif .satin-al").map((x) => duz(x) + (x.disabled ? " (kilitli)" : "")),
      iletiler: hepsi(".teklif .durum").map(duz),
      sure: window.__yazi(".hesap .sure"),
      ek: window.__yazi(".ek-bakiye"),
      bildirim: window.__yazi(".bildirim"),
      alinan,
      hatalar,
    });
})();
