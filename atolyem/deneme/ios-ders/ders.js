// Gerçek iOS kabuğunda canlı ders: index.html'in sonuna eklenir (kabuk.sh). İlk ders için onay verilir, masa kontrolü yapılır, gerçek
// sunucuyla kısa bir ders başlar. Ders sürerken sırayla: sistem mikrofonu ve kamerayı bitirir, ses saati askıya alınır,
// uygulama 8 saniye arka plana gider ("KOPRU arka plan" yazınca kabuk.sh yapar), uzun bir görüşme gibi ses 25 saniye
// açılmaz. Her birinden sonra hocaya yeniden ses ve kare gitmeli. En sonda 58 saniye çıkılır ("KOPRU uzun çıkış"): ders
// duraklamalı, dönünce kamera ve hoca kendiliğinden açılmamalı. Proje adımlarında ve derste ekran açık tutulur, başka
// sayfada telefonun kendi süresi işler (Ekran eklentisinin yanıtına bakılır). Benzeticinin web görünümü mikrofon ve kamera yerine
// kendi deneme aygıtlarını verir (sürekli uğultu, renk çubukları); gerçek arama ve hoparlör ancak telefonda denenir.
// Açılış sayacı kirlenmesin, davet kodu açılmasın diye /api/durum, /api/adim ve /api/davet burada yanıtlanır. Yavaş makinede
// (window.__kat) bekleme süreleri uzar. Kısa deneme (window.__kisa): yalnız ilk dersin onayı ve hazırlığı, Keşfet, hesap ve
// klavye; ders açılmaz.
(function () {
  const yaz = (s) => console.log("KOPRU " + s);
  const uyu = (ms) => new Promise((c) => setTimeout(c, ms));
  const sonuc = (ad, ok, ayrinti) => (yaz(`${ok ? "GEÇTİ" : "KALDI"}  ${ad}${ayrinti ? "  " + ayrinti : ""}`), !!ok);
  const kare = async (ad) => (yaz("kare " + ad), uyu(2500 * Math.min(2, kat)));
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
  const dugme = (re) => [...document.querySelectorAll("button")].find((e) => re.test(duz(e.getAttribute("aria-label") || e.innerText)) && !e.disabled && e.getBoundingClientRect().width);
  const bas = async (f, ad, sn = 20) => {
    const d = await bekle(f, sn);
    if (d) d.click();
    else sonuc(`"${ad}" düğmesi bulundu`, false, duz(document.body.innerText).slice(0, 160));
    return !!d;
  };

  /** Sistemin kapladığı kenar (pt), CSS'in gördüğü güvenli alan payı. */
  const pay = (kenar) => {
    const d = document.createElement("i");
    d.style.cssText = `position:fixed;padding-top:env(safe-area-inset-${kenar},0px)`;
    document.body.append(d);
    const v = parseFloat(getComputedStyle(d).paddingTop);
    d.remove();
    return v;
  };
  /** Sistemin yan şeridinin (katlanan iPhone'da kamera, saat, pil) altında kalan düğmeler. */
  const seritAltinda = () =>
    [...document.querySelectorAll("button, a[href], label")]
      .filter((e) => {
        const k = e.getBoundingClientRect();
        for (let y = e.parentElement; y; y = y.parentElement) if (y.scrollWidth > y.clientWidth + 2 && /auto|scroll/.test(getComputedStyle(y).overflowX)) return false;
        return k.width && (k.right > innerWidth - pay("right") + 1 || k.left < pay("left") - 1);
      })
      .map((e) => duz(e.getAttribute("aria-label") || e.innerText).slice(0, 24));
  const kenarlar = (ekran) => {
    const a = seritAltinda();
    sonuc(`${ekran}: hiçbir düğme sistem şeridinin altında değil`, !a.length, a.slice(0, 5).join(", "));
  };

  /** Alana dokunulmuş gibi klavyeyi açar: alan ve yanındaki düğme klavyenin üstünde, saatin altında görünmeli. */
  const klavyede = async (ad, alan, dugmesi) => {
    const [boy, ust, t0, v] = [innerHeight, pay("top"), Date.now(), visualViewport];
    alan.focus();
    const acildi = await bekle(() => v.height < boy - 150, 60); // yeni açılan benzetici ilk klavyeyi 40 saniyede getirebiliyor
    const sn = ((Date.now() - t0) / 1000).toFixed(1);
    await uyu(1500);
    // iPhone'da klavye sayfayı kaydırınca bu ölçü zaten ekrana göredir (Mac 2'de ekran görüntüsüyle karşılaştırıldı); kayma ayrıca çıkarılmaz.
    const yer = (e) => {
      const k = e.getBoundingClientRect();
      return [Math.round(k.top), Math.round(k.bottom)];
    };
    const gorunuyor = (e) => {
      const k = e.getBoundingClientRect();
      const [a, b] = yer(e);
      return a >= ust - 1 && b <= v.height + 1 && [k.top + 3, k.bottom - 3].every((y) => e.contains(document.elementFromPoint(k.left + k.width / 2, y)));
    };
    const olcu = `klavye ${sn} sn'de, sayfa ${boy} → ${innerHeight} pt, görünen ${Math.round(v.height)}, kayma ${Math.round(v.offsetTop)}`;
    sonuc(`${ad}: klavye açıkken yazı alanı görünüyor`, acildi && gorunuyor(alan), `${yer(alan).join("-")} pt; ${olcu}`);
    sonuc(`${ad}: klavye açıkken düğmesi görünüyor`, acildi && gorunuyor(dugmesi), `${yer(dugmesi).join("-")} pt`);
    await kare("klavye-" + ad);
    alan.blur();
    sonuc(`${ad}: klavye kapanınca sayfa eski yerine döndü`, await bekle(() => innerHeight === boy && v.height > boy - 2 && v.offsetTop < 1, 12), `sayfa ${innerHeight} pt, görünen ${Math.round(v.height)}, kayma ${Math.round(v.offsetTop)}`);
  };
  const paneliKapat = async () => {
    bul(".yaprak header button")?.click();
    await bekle(() => !bul(".yaprak"), 5);
  };

  localStorage.setItem("atolyem.dil", "tr");
  localStorage.setItem("atolyem", JSON.stringify({ cihaz: "ci-ios-" + crypto.randomUUID(), ilerleme: {}, ayar: { kamera: "user", kulaklik: false } }));

  const hatalar = [];
  addEventListener("error", (e) => hatalar.push(String(e.message || e.type)));
  addEventListener("unhandledrejection", (e) => hatalar.push("söz: " + String(e.reason?.message ?? e.reason)));
  const DURUM = { ok: true, surum: "deneme", plan: "ucretsiz", donem: "tek", hak_sn: 600, kalan_sn: 600, taban_kalan_sn: 600, paket_sn: 0, servis: true, satis: false, desen: { acik: false } };
  const DAVET = { ok: true, acik: true, sn: 600, max: 5, esik_sn: 120, kod: "DENEME", kazanilan: 0, bekleyen: 0, girdigi: null, girebilir: true };
  const asil = window.fetch.bind(window);
  window.fetch = (u, o) => {
    if (String(u?.url ?? u).includes("/api/adim?")) return Promise.resolve(new Response(null, { status: 204 }));
    const yanit = { durum: DURUM, davet: DAVET }[String(u?.url ?? u).match(/\/api\/(durum|davet)\b/)?.[1]];
    return yanit ? Promise.resolve(new Response(JSON.stringify(yanit), { headers: { "content-type": "application/json" } })) : asil(u, o);
  };

  // Ses bağlamı, medya izinleri, hoparlöre giden sesler ve canlı dersin iletileri izlenir.
  let ses = null;
  let baglam = 0;
  let calinan = 0;
  let gorusme = false; // açıkken ses bağlamı sürdürülemez (telefon görüşmesi sürüyor gibi)
  const istekler = [];
  const medya = [];
  const iletiler = [];
  const giden = {};
  const gorunum = [];
  document.addEventListener("visibilitychange", () => gorunum.push(document.hidden ? "gizli" : "görünür"));
  const AC = window.AudioContext;
  window.AudioContext = class extends AC {
    constructor(o) {
      super(o);
      ses = this;
      baglam++;
      if (gorusme) void super.suspend();
    }
    resume() {
      return gorusme ? new Promise(() => {}) : super.resume();
    }
  };
  // Mikrofondan uygulamaya gelen 100 ms'lik parçalar ve en yüksek düzeyleri.
  let parca = 0;
  let tepe = 0;
  const AWN = window.AudioWorkletNode;
  window.AudioWorkletNode = class extends AWN {
    constructor(...a) {
      super(...a);
      this.port.addEventListener("message", (e) => {
        if (!e.data?.pcm) return;
        parca++;
        tepe = Math.max(tepe, e.data.rms);
      });
    }
  };
  const baslat = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (...a) {
    calinan++;
    return baslat.apply(this, a);
  };
  const md = navigator.mediaDevices;
  if (md?.getUserMedia) {
    const al = md.getUserMedia.bind(md);
    md.getUserMedia = async (k) => {
      try {
        const a = await al(k);
        medya.push(...a.getTracks());
        istekler.push(Object.keys(k).join("+"));
        return a;
      } catch (e) {
        istekler.push(`${Object.keys(k).join("+")} HATA ${e.name}: ${e.message}`);
        throw e;
      }
    };
  }
  const WS = window.WebSocket;
  window.WebSocket = class extends WS {
    constructor(u, p) {
      super(u, p);
      this.addEventListener("message", (e) => {
        try {
          const x = JSON.parse(e.data);
          iletiler.push(x.type + (x.kod ? ":" + x.kod : ""));
        } catch {}
      });
      this.addEventListener("close", (e) => iletiler.push("kapandı:" + e.code));
    }
    send(d) {
      try {
        const x = JSON.parse(d);
        giden[x.type] = (giden[x.type] || 0) + 1;
      } catch {}
      return super.send(d);
    }
  };
  // Uygulamanın Ekran eklentisi: proje adımlarında ve derste iPhone'un otomatik kilidi kapalı, başka sayfada açık olmalı.
  let ekranAcik = null;
  const ekraniIzle = () => {
    const e = window.Capacitor?.Plugins?.Ekran;
    if (!e) return sonuc("Ekran eklentisi yerinde", false);
    const asilTut = e.acikTut.bind(e);
    e.acikTut = async (o) => {
      const y = await asilTut(o);
      ekranAcik = y?.acik;
      return y;
    };
  };
  const say = (ad) => iletiler.filter((x) => x === ad).length;
  const acikIzler = () => medya.filter((t) => t.readyState === "live").map((t) => t.kind + (t.muted ? " (susmuş)" : "")).sort().join();
  const hal = () => (ses ? `ses ${ses.state}, ${ses.sampleRate} Hz` : "ses hattı yok") + `, açık: ${acikIzler() || "yok"}`;

  /** Mikrofon parçası geliyor, hoca susunca ses, arada kamera karesi gidiyor, ses saati ilerliyor. */
  const akiyor = async (ad, sn = 30) => {
    const son = Date.now() + sn * kat * 1000;
    let iyi = false;
    let ek = "";
    while (!iyi && Date.now() < son) {
      parca = tepe = 0;
      const [ses0, kare0, saat0] = [giden.ses || 0, giden.kare || 0, ses?.currentTime ?? 0];
      const dilim = Date.now() + 6000 * kat;
      do {
        await uyu(500);
        iyi = parca >= 10 && tepe > 0.002 && (giden.ses || 0) - ses0 >= 8 && (giden.kare || 0) > kare0 && ses.currentTime - saat0 > 0.8;
      } while (!iyi && Date.now() < dilim);
      ek = `${parca} mikrofon parçası (tepe ${tepe.toFixed(3)}), giden ${(giden.ses || 0) - ses0} ses ve ${(giden.kare || 0) - kare0} kare, saat +${((ses?.currentTime ?? 0) - saat0).toFixed(1)} sn, ${hal()}`;
    }
    return sonuc(`${ad}: hocaya ses ve kare gidiyor`, iyi, ek);
  };

  addEventListener("load", async () => {
    try {
      yaz(`${window.Capacitor?.getPlatform?.()} ${navigator.userAgent.match(/OS [\d_]+/)?.[0] ?? ""}, dil ${navigator.language}, getUserMedia ${!!md?.getUserMedia}`);
      ekraniIzle();
      // Uygulama ana sayfayla açılır; onay ilk dersten önce sorulur. Onaydan sonra hazırlık açılır, "Başka bir proje seç"
      // kamerayı kapatıp Keşfet'e döner.
      sonuc("ilk açılış doğrudan ana sayfa", await bekle(() => bul(".ekran.kesfet .kart") && !bul(".kutu input"), 40));
      const ilkProje = async () => {
        await bas(() => dugme(/Tığ işine ilk adım/), "Tığ işine ilk adım", 40);
        await bekle(() => bul(".ekran.proje .alt-alan .dugme"));
      };
      const dersDugmesi = () => bas(() => bul(".ekran.proje .alt-alan .dugme"), "projede ders düğmesi");
      await ilkProje();
      await dersDugmesi();
      await bekle(() => document.querySelectorAll(".kutu input").length === 2);
      kenarlar("onay");
      await kare("onay");
      document.querySelectorAll(".kutu input").forEach((k) => k.click());
      await bas(() => dugme(/^Kabul ediyorum$/), "Kabul ediyorum");
      sonuc("ilk onaydan sonra hazırlık açıldı, kamera görüntüsü geldi", await bekle(() => /Elinde olsun/.test(bul(".yaprak").innerText) && bul(".canli video").videoWidth > 0, 25), istekler.join(" | ") || "izin istenmedi");
      sonuc("ilk hazırlık: mikrofon duyuyor", await bekle(() => parca > 10 && tepe > 0.002, 15), `${parca} parça, tepe ${tepe.toFixed(3)}, ${hal()}`);
      const cagir = dugme(/^Hocayı çağır$/)?.getBoundingClientRect();
      sonuc("ilk hazırlık: Hocayı çağır düğmesi ekranda", cagir?.bottom <= innerHeight - pay("bottom"), `${Math.round(cagir?.top)}-${Math.round(cagir?.bottom)} pt, sayfa ${innerHeight}`);
      kenarlar("ilk hazırlık");
      await kare("ilk-hazirlik");
      await bas(() => dugme(/^Başka bir proje seç$/), "Başka bir proje seç");
      sonuc("başka proje: Keşfet açıldı, kamera ve mikrofon kapandı", await bekle(() => bul(".ekran.kesfet") && !acikIzler(), 10), hal());
      istekler.length = medya.length = baglam = parca = tepe = 0;
      sonuc("Keşfet açıldı", await bekle(() => bul(".ekran.kesfet .kart"), 40));
      yaz(`pencere ${innerWidth}×${innerHeight}, ekran ${screen.width}×${screen.height}, oran ${devicePixelRatio}; güvenli pay üst ${pay("top")}, sağ ${pay("right")}, alt ${pay("bottom")}, sol ${pay("left")}`);
      // iPadOS 27 (penceresinin üst payı 32 pt) sağ alta iki yuvarlak düğme çizer, alttan 68 pt'ye kadar çıkarlar.
      const altBosluk = Math.round(innerHeight - bul(".sekmeler button").getBoundingClientRect().bottom);
      yaz(`sekmelerin altında ${altBosluk} pt`);
      if (pay("top") === 32) sonuc("iPad: sekmeler sistemin pencere düğmelerinin üstünde", altBosluk >= 68);
      kenarlar("Keşfet");
      await kare("kesfet");
      await bas(() => dugme(/^Hesap ve ayarlar$/), "Hesap ve ayarlar");
      await bekle(() => bul(".yaprak header button"));
      await uyu(600);
      kenarlar("Hesap");
      await kare("hesap");
      await bas(() => dugme(/^Davet kodum var/), "Davet kodum var");
      await bekle(() => bul(".yaprak .girdi"));
      await uyu(600);
      await klavyede("davet", bul(".yaprak .girdi"), bul(".yaprak .kutu .dugme"));
      await paneliKapat();
      await bas(() => dugme(/^Hesap ve ayarlar$/), "Hesap ve ayarlar");
      await bas(() => dugme(/^Uygunsuz yanıt ya da sorun bildir/), "Uygunsuz yanıt ya da sorun bildir");
      await bekle(() => bul(".yaprak textarea"));
      await uyu(600);
      bul(".yaprak [role=radio]").click();
      await klavyede("bildir", bul(".yaprak textarea"), bul(".yaprak textarea + .dugme"));
      await paneliKapat();
      if (window.__kisa) {
        sonuc("sayfada hata yok", !hatalar.length, hatalar.slice(0, 5).join(" || "));
        return yaz("bitti");
      }
      await ilkProje();
      sonuc("proje adımları okunurken ekran açık tutuluyor", await bekle(() => ekranAcik === true, 5), `eklentinin yanıtı ${ekranAcik}`);
      yaz(`geri düğmesi üstten ${Math.round(bul(".ust-cubuk button")?.getBoundingClientRect().top)} pt`);
      kenarlar("proje");
      await kare("proje");
      await dersDugmesi();
      sonuc("masa kontrolü: kamera görüntüsü geldi", await bekle(() => bul(".canli video")?.videoWidth > 0, 25), `${bul(".canli video")?.videoWidth || 0}×${bul(".canli video")?.videoHeight || 0}, ${istekler.join(" | ") || "izin istenmedi"}`);
      sonuc("masa kontrolü: mikrofon duyuyor", await bekle(() => parca > 10 && tepe > 0.002, 15), `${parca} parça, tepe ${tepe.toFixed(3)}, ${hal()}`);
      sonuc("masa kontrolü: ekran açık tutuluyor", await bekle(() => ekranAcik === true, 5), `eklentinin yanıtı ${ekranAcik}`);
      kenarlar("masa kontrolü");
      await kare("masa");

      await bas(() => dugme(/^Hocayı çağır$/), "Hocayı çağır");
      const t0 = Date.now();
      if (!sonuc("canlı hoca bağlandı", await bekle(() => say("atolyem.hazir"), 40), `${((Date.now() - t0) / 1000).toFixed(1)} sn`)) throw new Error("ders başlamadı: " + duz(document.body.innerText).slice(0, 200));
      sonuc("hocanın sesi geldi ve çalındı", await bekle(() => say("response.output_audio.delta") > 8 && calinan > 8, 25), `${calinan} parça`);
      kenarlar("canlı ders");
      await kare("canli");
      await akiyor("ders sürerken");

      // Sorun yokken hiçbir şeye dokunulmaz.
      await uyu(12000);
      sonuc("sorunsuz derste kamera, mikrofon ve ses hattı yenilenmedi", istekler.length === 1 && baglam === 1, `${istekler.length} izin, ${baglam} ses hattı`);

      medya.forEach((t) => t.stop());
      sonuc("biten mikrofon ve kamera yeniden açıldı", await bekle(() => acikIzler() === "audio,video", 20), istekler.slice(1).join(" | "));
      await akiyor("yeniden açılınca");

      void ses.suspend();
      await uyu(1500);
      await akiyor("askıya alınan ses hattı dönünce");

      const hazirOnce = say("atolyem.hazir");
      const [istekOnce, baglamOnce] = [istekler.length, baglam];
      gorunum.length = 0;
      yaz("arka plan");
      // iPadOS 26'da (üst payı 28 pt) uygulamanın penceresi Ayarlar'ın üstünde açık kalabilir: o zaman ders sürmeli.
      const pencerede = pay("top") === 28;
      const gitti = await bekle(() => gorunum.includes("gizli") && gorunum.at(-1) === "görünür", pencerede ? 25 : 120);
      const kaldi = pencerede && !gorunum.length;
      if (kaldi) yaz("iPad: pencere Ayarlar'ın üstünde açık kaldı, uygulama arka plana geçmedi");
      else sonuc("uygulama arka plana geçip döndü", gitti, gorunum.join(", "));
      await akiyor("arka plandan dönünce", 45);
      yaz(`dönüşte: ${say("atolyem.hazir") - hazirOnce} yeniden bağlanma, yenilenen izin ${istekler.slice(istekOnce).join(" | ") || "yok"}, yeni ses hattı ${baglam - baglamOnce}`);
      await kare("donus");

      const [kapanan, baglam1] = [iletiler.filter((x) => /^kapandı/.test(x)).length, baglam];
      gorusme = true;
      void AC.prototype.suspend.call(ses);
      const t1 = Date.now();
      sonuc("uzun kesintide hoca bekliyor, süre işlemiyor", await bekle(() => /Ses kesildi/.test(bul(".yaprak")?.innerText) && iletiler.filter((x) => /^kapandı/.test(x)).length > kapanan, 45), `${((Date.now() - t1) / 1000).toFixed(0)} sn, ${baglam - baglam1} yeni ses hattı`);
      await kare("ses-kesildi");
      gorusme = false;
      parca = tepe = 0;
      sonuc("kesinti bitince mikrofon döndü", await bekle(() => parca > 10 && tepe > 0.002, 25), hal());
      const devam = dugme(/^Devam et$/);
      if (devam) devam.click();
      sonuc("hoca geri geldi", await bekle(() => bul(".kontroller") && !dugme(/^Devam et$/), 40), devam ? "Devam et ile" : "sesle");
      await akiyor("kesintiden sonra", 45);
      await kare("son-ders");

      const hazirSon = say("atolyem.hazir");
      gorunum.length = 0;
      if (!kaldi) {
        yaz("uzun çıkış");
        sonuc("58 saniye çıkınca ders duraklatıldı", await bekle(() => gorunum.at(-1) !== "gizli" && /Ders duraklatıldı/.test(bul(".ekran.son")?.innerText), 150), gorunum.join(", "));
        await uyu(4000);
        sonuc("dönünce kamera, mikrofon ve hoca kendiliğinden açılmadı", !acikIzler() && say("atolyem.hazir") === hazirSon, `açık: ${acikIzler() || "yok"}, ${say("atolyem.hazir") - hazirSon} yeni bağlantı`);
        sonuc("duraklatılan derste otomatik kilit geri geldi", ekranAcik === false, `eklentinin yanıtı ${ekranAcik}`);
        await kare("duraklatildi");
        await bas(() => dugme(/^Kaldığın yerden devam et$/), "Kaldığın yerden devam et");
        sonuc("devam edince masa kontrolüne dönüldü", await bekle(() => bul(".canli video")?.videoWidth > 0, 25));
      }

      await bas(() => dugme(/^Dersi bitir$/), "Dersi bitir");
      sonuc("ders bitince mikrofon ve kamera kapandı", await bekle(() => bul(".ekran.son") && !acikIzler(), 12));
      sonuc("ders bitince otomatik kilit geri geldi", await bekle(() => ekranAcik === false, 5), `eklentinin yanıtı ${ekranAcik}`);
      kenarlar("ders sonu");
      await kare("ders-sonu");
      yaz(`giden: ${JSON.stringify(giden)}`);
      yaz(`iletiler: ${JSON.stringify(iletiler.reduce((o, k) => ({ ...o, [k]: (o[k] || 0) + 1 }), {}))}`);
      yaz(`izinler: ${istekler.join(" | ")}; ses hattı ${baglam}`);
      sonuc("sayfada hata yok", !hatalar.length, hatalar.slice(0, 5).join(" || "));
    } catch (e) {
      sonuc("deneme sonuna kadar sürdü", false, String(e?.stack ?? e).slice(0, 400));
      dugme(/^Dersi bitir$/)?.click();
    }
    yaz("bitti");
  });
})();
