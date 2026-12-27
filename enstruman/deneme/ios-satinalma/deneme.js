// iPhone satın alma denemesi: index.html'e uygulamanın paketinden önce eklenir (calistir.sh, yalnız denemede).
// Uygulama paketi değişmez. Sunucu yanıtları buradan verilir: satış açık, alınan ürün plan ve dakika olarak görünür.
// Abonelik durumu, sahte mağaza (SKTestSession) kurulana dek bekletilir; RevenueCat eklentisi ancak ondan sonra başlar.
(() => {
  localStorage.setItem("enstruman", JSON.stringify({ cihaz: "ci-satinalma-denemesi-01", ayar: { dil: "tr", kulaklik: false, kamera: "user", metronom: 0.8, gorunum: "acik" }, enstrumanlar: ["gitar"], secili: "gitar", karsilandi: true, son_ders: "gitar-1", ilerleme: {}, gunler: [], sure: {} }));

  const hatalar = [];
  addEventListener("error", (e) => hatalar.push(String(e.message).slice(0, 200)));
  addEventListener("unhandledrejection", (e) => hatalar.push(String(e.reason?.message ?? e.reason).slice(0, 200)));

  let ac;
  const magaza = new Promise((c) => (ac = c));
  window.__magazaHazir = () => (ac(), "tamam");

  // RevenueCat eklentisi gerçektir; yalnız sunucusunun yerinde bu bilgisayardaki taklidi var (sahte-rc.mjs).
  const P = window.Capacitor?.Plugins?.Purchases;
  const alinan = [];
  if (P) {
    const kur = P.configure.bind(P);
    const al = P.purchasePackage.bind(P);
    P.configure = async (o) => (await P.setProxyURL({ url: "http://127.0.0.1:8095" }), kur(o));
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
  }
  const durum = () => {
    const plan = alinan.includes("enstruman_usta_aylik") ? "usta" : alinan.some((u) => /_hoca_/.test(u)) ? "hoca" : "ucretsiz";
    const taban = plan === "usta" ? 3900 : plan === "hoca" ? 2700 : 600;
    const paket = alinan.reduce((s, u) => s + (+(u.match(/_ek_(\d+)$/)?.[1] ?? 0) * 60), 0);
    return { ok: true, plan, kalan_sn: taban + paket, taban_kalan_sn: taban, paket_sn: paket, servis: true, satis: true, rc: { ios: "appl_DenemeAnahtari", android: "" }, planlar: { hoca_dk: 45, usta_dk: 65, hoca_dk_dis: 60, usta_dk_dis: 150 }, paketler: { enstruman_ek_10: 10, enstruman_ek_30: 30 } };
  };
  const json = (veri) => new Response(JSON.stringify(veri), { headers: { "content-type": "application/json" } });
  const asil = window.fetch.bind(window);
  window.fetch = async (u, o) => {
    const adres = String(u?.url ?? u);
    if (!/\/api\//.test(adres)) return asil(u, o);
    if (!/\/api\/durum/.test(adres)) return json({ ok: false });
    await magaza;
    return json(durum());
  };

  // XCTest'in kullandığı yardımcılar
  const duz = (e) => (e?.innerText ?? "").replace(/\s+/g, " ").trim();
  window.__bas = (secici, yazi) => {
    const b = [...document.querySelectorAll(secici)].find((x) => duz(x).startsWith(yazi));
    if (!b) return "yok";
    if (b.disabled) return "kilitli";
    b.scrollIntoView({ block: "center" });
    b.click();
    return "basıldı";
  };
  window.__durumOku = () =>
    JSON.stringify({
      planlar: [...document.querySelectorAll(".teklif .plan")].map(duz),
      dugmeler: [...document.querySelectorAll(".teklif .al")].map((x) => duz(x) + (x.disabled ? " (kilitli)" : "")),
      iletiler: [...document.querySelectorAll(".teklif .durum")].map(duz),
      bakiye: duz(document.querySelector(".abonelik .bakiye, .bakiye")),
      alinan,
      hatalar,
    });
})();
