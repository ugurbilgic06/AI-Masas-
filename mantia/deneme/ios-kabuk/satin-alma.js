// Gerçek iOS kabuğunda satın alma çağrısı: index.html'in sonuna eklenir (kabuk.sh). Plan ekranında "Subscribe"a basılır;
// ürün listesi burada verilir, purchasePackage gerçek RevenueCat eklentisine gider. Anahtar geçersiz olduğu için beklenen
// yanıt hatadır: çağrı yerel tarafa ulaştıysa ekranda "The purchase didn't go through" yazar, ulaşamadıysa düğme beklemede
// kalır ve hiçbir şey yazmaz (21 Aralık'taki 1.0.0 (1) yapısının hatası).
(function () {
  const yaz = (s) => console.log("KOPRU " + s);
  const uyu = (ms) => new Promise((c) => setTimeout(c, ms));
  const sonuc = (ad, ok, ek) => yaz(`${ok ? "GEÇTİ" : "KALDI"}  ${ad}${ek ? "  " + ek : ""}`);
  const paket = (identifier, packageType, urun, price, donem) => ({
    identifier, packageType, offeringIdentifier: "default",
    presentedOfferingContext: { offeringIdentifier: "default", placementIdentifier: null, targetingContext: null },
    product: { identifier: urun, title: urun, priceString: `$${price}`, price, currencyCode: "USD", introPrice: null, discounts: [], subscriptionPeriod: donem },
  });
  const teklif = { identifier: "default", availablePackages: [
    paket("$rc_monthly", "MONTHLY", "mantia_plus_aylik", 6.99, "P1M"),
    paket("pro_aylik", "CUSTOM", "mantia_pro_aylik", 14.99, "P1M"),
  ] };
  // Sunucuya gidilmez: durum yanıtında satış açık, öteki istekler boş.
  const asil = window.fetch.bind(window);
  window.fetch = (u, o) => {
    const adres = String(u?.url ?? u);
    if (!/\/api\//.test(adres)) return asil(u, o);
    const govde = /\/api\/durum/.test(adres)
      ? { ok: true, surum: "deneme", kalan_sn: 180, taban_kalan_sn: 180, hak_sn: 180, donem: "toplam", plan: "ucretsiz", servis: true, servis_neden: null, satis: true, planlar: { plus_dk: 20, pro_dk: 60 }, rc: { ios: "appl_DenemeGecersizAnahtar", android: "" }, paket_sn: 0, paket_bitis: null, paketler: { mantia_dk_15: 15, mantia_dk_45: 45 }, paket_gun: 0, bolge: { ulke: "US", eyalet: "CA", kapali: false, ucretli_kapali: false, el_kapali: false } }
      : { ok: false };
    return Promise.resolve(new Response(JSON.stringify(govde), { headers: { "content-type": "application/json" } }));
  };
  localStorage.setItem("mantia", JSON.stringify({
    cihaz: "kopru-deneme-0123456789",
    ayar: { kamera: "environment", kulaklik: false, rehber: "selene" },
    onay: { t: Date.now(), surum: 1 },
    profil: { ad: "Ava", dogum: { tarih: "1994-08-21", saat: "07:45", yer: { ad: "London", ulke: "GB", enlem: 51.5074, boylam: -0.1278, tz: "Europe/London" } } },
  }));
  const P = window.Capacitor?.Plugins?.Purchases;
  let yanit = "";
  if (P) {
    P.getOfferings = async () => ({ current: teklif, all: { default: teklif } });
    // iOS 26'da paketsiz (boş) çağrı da ekrana aynı yazıyı düşürür: eklentinin yanıtı ayrıca okunur.
    const al = P.purchasePackage.bind(P);
    P.purchasePackage = (o) => al(o).catch((e) => {
      yanit = `${e?.code ?? ""} ${e?.message ?? e}`;
      throw e;
    });
  }
  const bekle = async (f, sn = 15) => {
    for (let i = 0; i < sn * 5 * (window.__kat || 1); i++) {
      const v = f();
      if (v) return v;
      await uyu(200);
    }
    return null;
  };
  addEventListener("load", async () => {
    try {
      yaz(`platform ${window.Capacitor?.getPlatform?.()}, eklenti ${!!P?.purchasePackage}, ${navigator.userAgent.match(/OS [\d_]+/)?.[0] ?? ""}`);
      (await bekle(() => document.querySelector("button.cip.dakika:not(:disabled)"), 30))?.click();
      const al = await bekle(() => document.querySelector(".satin-al:not(:disabled)"));
      sonuc("plan ekranı açıldı", !!al, al?.innerText);
      yaz("kare planlar");
      await uyu(2500);
      if (al) {
        al.click();
        const ileti = await bekle(() => [...document.querySelectorAll(".teklif [role=status]")].map((e) => e.innerText.trim()).find(Boolean), 20);
        const dugme = document.querySelector(".satin-al");
        sonuc("satın alma çağrısı mağaza eklentisine ulaştı, yanıtı ekranda", /didn't go through/.test(ileti ?? "") && dugme?.getAttribute("aria-busy") === "false", ileti ?? "20 saniyede yanıt yok");
        sonuc("seçilen plan çağrıyla birlikte gitti", yanit && !/aPackage|parameter|missing/i.test(yanit), yanit.slice(0, 200));
      }
    } catch (e) {
      sonuc("deneme sonuna kadar sürdü", false, String(e?.stack ?? e).slice(0, 400));
    }
    yaz("bitti");
  });
})();
