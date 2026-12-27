// Gerçek iOS kabuğunda satın alma çağrısı: index.html'in sonuna eklenir (kabuk.sh). Uygulamanın kendi ekranından plan
// seçilip "Abone ol"a basılır; ürün listesi burada verilir, purchasePackage gerçek RevenueCat eklentisine gider. Anahtar
// geçersiz olduğu için beklenen yanıt hatadır: çağrı yerel tarafa ulaştıysa ekranda "Satın alma tamamlanamadı" yazar,
// ulaşamadıysa düğme kilitli kalır ve hiçbir şey yazmaz.
(function () {
  const yaz = (s) => console.log("KOPRU " + s);
  const uyu = (ms) => new Promise((c) => setTimeout(c, ms));
  const paket = (identifier, packageType, urun, price, ek) => ({
    identifier, packageType, offeringIdentifier: "default",
    presentedOfferingContext: { offeringIdentifier: "default", placementIdentifier: null, targetingContext: null },
    product: { identifier: urun, title: urun, priceString: `₺${price}`, price, currencyCode: "TRY", introPrice: null, discounts: [], ...ek },
  });
  const teklif = { identifier: "default", availablePackages: [
    paket("$rc_monthly", "MONTHLY", "enstruman_hoca_aylik", 349.99, { subscriptionPeriod: "P1M" }),
    paket("usta_aylik", "CUSTOM", "enstruman_usta_aylik", 499.99, { subscriptionPeriod: "P1M" }),
  ] };
  // Sunucuya gidilmez: durum yanıtında satış açık, sayaç ve katalog istekleri boş.
  const asil = window.fetch.bind(window);
  window.fetch = (u, o) => {
    const adres = String(u?.url ?? u);
    if (!/\/api\//.test(adres)) return asil(u, o);
    const govde = /\/api\/durum/.test(adres)
      ? { ok: true, plan: "ucretsiz", kalan_sn: 600, taban_kalan_sn: 600, paket_sn: 0, servis: true, satis: true, rc: { ios: "appl_DenemeGecersizAnahtar", android: "" }, planlar: { hoca_dk: 45, usta_dk: 65, hoca_dk_dis: 60, usta_dk_dis: 150 }, paketler: { enstruman_ek_10: 10, enstruman_ek_30: 30 } }
      : { ok: false };
    return Promise.resolve(new Response(JSON.stringify(govde), { headers: { "content-type": "application/json" } }));
  };
  localStorage.setItem("enstruman", JSON.stringify({ cihaz: "kopru-deneme-0123456789", ayar: { dil: "tr", kulaklik: false, kamera: "user", metronom: 0.8, gorunum: "acik" }, enstrumanlar: ["gitar"], secili: "gitar", karsilandi: true, son_ders: "gitar-1", ilerleme: {}, gunler: [], sure: {} }));
  const P = window.Capacitor?.Plugins?.Purchases;
  if (P) P.getOfferings = async () => ({ current: teklif, all: { default: teklif } });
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
      const dugme = (re) => bekle(() => [...document.querySelectorAll("button")].find((b) => re.test(b.innerText)));
      (await dugme(/^\s*Ayarlar\s*$/))?.click();
      (await dugme(/Planları gör/))?.click();
      const al = await bekle(() => document.querySelector(".teklif .al:not(:disabled)"));
      yaz(`abonelik ekranı ${al ? "açık: " + al.innerText : "AÇILMADI"}`);
      if (al) {
        al.click();
        const ileti = await bekle(() => document.querySelector(".teklif .durum[role=status]")?.innerText, 20);
        yaz(`sonuç ${ileti ? "yanıt geldi: " + ileti : "20 saniyede YANIT YOK"}, düğme ${document.querySelector(".teklif .al")?.disabled ? "kilitli" : "açık"}`);
      }
    } catch (e) {
      yaz("hata " + (e?.stack ?? e));
    }
    yaz("bitti");
  });
})();
