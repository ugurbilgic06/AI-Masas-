// iPhone satın alma denemesi: index.html'e uygulamanın paketinden önce eklenir (calistir.sh, yalnız denemede). Uygulama
// paketi değişmez. Sunucu yanıtları buradan verilir: satış açık, alınan ürün plan ve dakika olarak görünür. Durum yanıtı,
// sahte mağaza (SKTestSession) kurulana dek bekletilir; RevenueCat eklentisi ancak ondan sonra başlar.
(() => {
  localStorage.setItem("mantia", JSON.stringify({
    cihaz: "ci-satinalma-denemesi-01",
    ayar: { kamera: "environment", kulaklik: false, rehber: "selene", dil: "en" },
    onay: { t: Date.now(), surum: 1 },
    profil: { ad: "Ava", dogum: { tarih: "1994-08-21", saat: "07:45", yer: { ad: "London", ulke: "GB", enlem: 51.5074, boylam: -0.1278, tz: "Europe/London" } } },
  }));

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
    const plan = alinan.some((u) => /_pro_/.test(u)) ? "pro" : alinan.some((u) => /_plus_/.test(u)) ? "plus" : "ucretsiz";
    const taban = plan === "pro" ? 3600 : plan === "plus" ? 1200 : 180;
    const paket = alinan.reduce((s, u) => s + 60 * +(u.match(/_dk_(\d+)$/)?.[1] ?? 0), 0);
    return {
      ok: true, surum: "deneme", plan, kalan_sn: taban + paket, taban_kalan_sn: taban, hak_sn: taban, paket_sn: paket, paket_bitis: null,
      donem: plan === "ucretsiz" ? "toplam" : "ay", servis: true, servis_neden: null, satis: true, planlar: { plus_dk: 20, pro_dk: 60 },
      rc: { ios: "appl_DenemeAnahtari", android: "" }, paketler: { mantia_dk_15: 15, mantia_dk_45: 45 }, paket_gun: 0,
      bolge: { ulke: "US", eyalet: "CA", kapali: false, ucretli_kapali: false, el_kapali: false },
    };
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
      dugmeler: [...document.querySelectorAll(".teklif .satin-al")].map((x) => duz(x) + (x.disabled ? " (kilitli)" : "")),
      iletiler: [...document.querySelectorAll(".teklif [role=status], .bildirim")].map(duz),
      kalan: duz(document.querySelector(".kalan")),
      alinan,
      hatalar,
    });
})();
