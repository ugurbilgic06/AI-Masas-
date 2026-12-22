// Gerçek iOS kabuğunda Mantia: index.html'in sonuna eklenir (kabuk.sh). İlk açılıştan başlar: onay, doğum bilgisi,
// harita, sekmeler (açık ve koyu), gerçek sunucuyla kısa canlı tarot; okuma sürerken mikrofon kesilir, sonra uygulama arka
// plana geçip döner ("KOPRU arka plan" ve "KOPRU uzun cikis" yazınca kabuk.sh yapar): ses hattı toparlanmalı. Sonra kahve okumasının hazırlığında
// kamera açılır ve kesilir; rehber çağrılmaz. Benzeticinin web görünümü mikrofon ve kamera yerine kendi deneme aygıtlarını
// verir (sürekli uğultu, renk çubukları): gerçek mikrofon, hoparlör ve kamera ancak telefonda denenir.
// Yavaş makinede (window.__kat) bekleme süreleri uzar. Açılış sayacı kirlenmesin diye /api/acilis engellenir.
// Kısa deneme (window.__kisa): form, sekmeler, klavye ve dönüşte bağlantı ölçümü; okuma açılmaz, sunucunun durum yanıtı
// taklittir. Mantia'nın kapalı olduğu ülkedeki Mac'te de çalışır.
(function () {
  const yaz = (s) => console.log("KOPRU " + s);
  const uyu = (ms) => new Promise((c) => setTimeout(c, ms));
  const sonuc = (ad, ok, ayrinti) => (yaz(`${ok ? "GEÇTİ" : "KALDI"}  ${ad}${ayrinti ? "  " + ayrinti : ""}`), !!ok);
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
  const hepsi = (sec) => [...document.querySelectorAll(sec)];
  const dugme = (re) => hepsi("button, a, [role=button]").find((e) => re.test(duz(e.getAttribute("aria-label") || e.innerText)) && e.getBoundingClientRect().width);
  const bas = async (f, ad, sn = 20) => {
    const d = await bekle(() => (f() && !f().disabled ? f() : null), sn);
    if (d) d.click();
    else sonuc(`"${ad}" düğmesi bulundu`, false);
    return !!d;
  };
  /** Alana yazar; uygulama olayları klavyeden gelmiş gibi alır. */
  const doldur = (e, deger) => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(e, deger);
    for (const o of ["input", "change"]) e.dispatchEvent(new Event(o, { bubbles: true }));
  };

  /** Alana dokunulmuş gibi klavyeyi açar: sayfa klavyenin üstünde kalan yere sığmalı, yazılan alan görünmeli. */
  const klavyeAc = async (ad, e) => {
    const boy = innerHeight, bas = Date.now(), iz = [];
    e.focus();
    const acildi = await bekle(() => innerHeight < boy - 150, 60); // yeni açılan benzetici ilk klavyeyi 40 saniyede getirebiliyor
    const sn = ((Date.now() - bas) / 1000).toFixed(1);
    for (let i = 0; i < 7; i++) await uyu(iz.push(Math.round(e.getBoundingClientRect().bottom)) && 100);
    const k = e.getBoundingClientRect();
    sonuc(`${ad}: klavye açılınca sayfa kısaldı, alan görünüyor`, acildi && k.top >= pay("top") && k.bottom <= innerHeight && visualViewport.offsetTop < 1,
      `${sn} sn, sayfa ${boy} → ${innerHeight} pt, alan ${Math.round(k.top)}-${Math.round(k.bottom)}, görünen ${Math.round(visualViewport.height)}, kayma ${Math.round(visualViewport.offsetTop)}, alanın altı 0,1 sn arayla ${iz.join(" ")}`);
    return async () => {
      document.activeElement?.blur();
      sonuc(`${ad}: klavye kapanınca sayfa eski boyuna döndü`, await bekle(() => innerHeight === boy, 12), `${innerHeight} pt`);
    };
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
  /** Sistemin kapladığı yerde kalan düğmeler: katlanan iPhone'da yandaki şerit (kamera, saat, pil), üstte saat, altta ana
   *  ekran çizgisi, iPad'de pencere düğmeleri (üstte ve altta). Üst çubuk yalnız sayfa başındayken sayılır. */
  const ortulu = () =>
    hepsi("button, a[href]")
      .filter((e) => {
        const k = e.getBoundingClientRect();
        for (let y = e.parentElement; y; y = y.parentElement) if (y.scrollWidth > y.clientWidth + 2 && /auto|scroll/.test(getComputedStyle(y).overflowX)) return false;
        const ustte = e.closest(".ust-cubuk, .kamera-ust") && !(bul(".ekran")?.scrollTop > 0) && k.top < pay("top") - 1;
        const altta = e.closest(".alt-menu, .alt-alan, .kumanda") && k.bottom > innerHeight - pay("bottom") + 1;
        return k.width && (k.right > innerWidth - pay("right") + 1 || k.left < pay("left") - 1 || ustte || altta);
      })
      .map((e) => duz(e.getAttribute("aria-label") || e.innerText).slice(0, 24));
  const kenarlar = (ekran) => {
    const a = ortulu();
    sonuc(`${ekran}: hiçbir düğme sistemin altında değil`, !a.length, a.slice(0, 5).join(", "));
  };

  const hatalar = [];
  addEventListener("error", (e) => hatalar.push(String(e.message || e.type)));
  addEventListener("unhandledrejection", (e) => hatalar.push("söz: " + String(e.reason?.message ?? e.reason)));
  const asil = window.fetch.bind(window);
  const taklit = { acilis: {}, ...(window.__kisa && { durum: { ok: true, surum: "deneme", kalan_sn: 180, taban_kalan_sn: 180, hak_sn: 180, donem: "toplam", plan: "ucretsiz", servis: true, servis_neden: null } }) };
  window.fetch = (u, o) => {
    const y = taklit[String(u?.url ?? u).match(/\/api\/(\w+)/)?.[1]];
    return y ? Promise.resolve(new Response(JSON.stringify(y), { headers: { "content-type": "application/json" } })) : asil(u, o);
  };

  // Ses bağlamı, medya izinleri, mikrofondan gelen parçalar, hoparlöre giden sesler ve okumanın iletileri izlenir.
  let ses = null;
  let calinan = 0;
  let parca = 0;
  let tepe = 0;
  const izler = [];
  const medya = [];
  const iletiler = [];
  const giden = {};
  const gorunum = [];
  document.addEventListener("visibilitychange", () => gorunum.push(document.hidden ? "gizli" : "görünür"));
  const ilk = Date.now();
  const an = () => ((Date.now() - ilk) / 1000).toFixed(1);
  let baglantiNo = 0;
  const AC = window.AudioContext;
  window.AudioContext = class extends AC {
    constructor(o) {
      super(o);
      ses = this;
    }
  };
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
  /** Uygulama mikrofondan ses alıyor mu (rehber konuşurken de sürer). Parçalar 100 ms'dir. */
  const duyuyor = async (sn = 12) => {
    const son = Date.now() + sn * 1000;
    do {
      parca = tepe = 0;
      await uyu(1500);
      if (parca > 8 && tepe > 0.002) return true;
    } while (Date.now() < son);
    return false;
  };
  const duyulan = () => `1,5 sn'de ${parca} parça, tepe ${tepe.toFixed(3)}`;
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
        for (const t of a.getTracks()) izler.push(`${t.kind} "${t.label}" ${JSON.stringify(t.getSettings?.() ?? {}).replace(/"(deviceId|groupId)":"[^"]*",?/g, "")}`);
        return a;
      } catch (e) {
        izler.push(`${Object.keys(k)} HATA ${e.name}: ${e.message}`);
        throw e;
      }
    };
  }
  const isle = (d) => {
    try {
      const x = JSON.parse(d);
      iletiler.push(x.type + (x.kod ? ":" + x.kod : x.ad === "bitti" ? ":bitti" : ""));
    } catch {}
  };
  const gidiyor = (d) => {
    try {
      const x = JSON.parse(d);
      giden[x.type] = (giden[x.type] || 0) + 1;
    } catch {}
  };
  const WS = window.WebSocket;
  const SUSAN = "wss://127.0.0.1:9777/"; // bağlantıyı alıp hiç yanıt vermeyen kapı (kapi.py)
  let aski = false; // açıkken yeni WebSocket'ler ve uygulamanın ilk hattı susan kapıya gider
  let sonWs = null;
  window.WebSocket = class extends WS {
    constructor(u, p) {
      super(aski ? SUSAN : u, p);
      sonWs = this;
      const no = ++baglantiNo;
      const t = Date.now();
      let acildi = 0;
      this.addEventListener("open", () => (acildi = Date.now()));
      this.addEventListener("close", (e) => yaz(`bağlantı ${no}: ${an()}. sn'de kapandı, ${acildi ? `${acildi - t} ms'de açılmıştı` : "hiç açılmadı"}, ${((Date.now() - t) / 1000).toFixed(1)} sn sürdü, kod ${e.code}`));
      this.addEventListener("message", (e) => isle(e.data));
      this.addEventListener("close", (e) => iletiler.push("kapandı:" + e.code));
    }
    send(d) {
      gidiyor(d);
      return super.send(d);
    }
  };
  /** Uygulamanın hattı iletileri sırayla ve eksiksiz taşıyor mu: numaralı iletiler, son iletinin ardından hemen kapanış (kapi.py). */
  const kanaliOlc = async (k) => {
    const t = Date.now();
    const gelen = [];
    let kapandi = false;
    const dinle = await k.addListener("hat", (e) => {
      if (e.an === "acildi") for (let i = 0; i < 60; i++) k.gonder({ no: 9001, d: `${i} ${"x".repeat(4000)}` });
      if (e.an === "ileti") gelen.push(e.d.split(" ", 2).map(Number));
      if (e.an === "kapandi") kapandi = true;
    });
    await k.ac({ no: 9001, adres: "ws://127.0.0.1:9778/" });
    await bekle(() => kapandi, 15);
    dinle.remove?.();
    sonuc("uygulamanın hattı sırayı koruyor, son ileti kapanıştan önce geliyor", kapandi && gelen.length === 300 && gelen.every(([n, giden], i) => n === i && giden === 60), `gelen ${gelen.filter(([n], i) => n === i).length}/300, giden ${gelen[0]?.[1] ?? "?"}/60, ${Date.now() - t} ms, ${kapandi ? "kapandı" : "kapanmadı"}`);
  };
  /** Uygulamanın kendi hattı (Kanal.swift): web görünümünün WebSocket'i takılınca kullanılır. İletileri aynı listeye girer. */
  let kanalN = 0;
  let hatOlc = null;
  const kanaliIzle = async () => {
    const k = window.Capacitor?.Plugins?.Kanal;
    if (!k) return sonuc("Kanal eklentisi yerinde", false);
    const { ac, gonder, kapat } = k;
    await kanaliOlc(k);
    const acilan = {};
    k.ac = (o) => {
      kanalN++;
      acilan[o.no] = Date.now();
      return ac(aski && kanalN === 1 ? { ...o, adres: SUSAN } : o);
    };
    k.gonder = (o) => (gidiyor(o.d), gonder(o));
    k.kapat = (o) => (iletiler.push("kapandı:uygulama kapattı"), kapat(o));
    hatOlc = (tur) => olc(tur, k, ac, kapat);
    k.addListener("hat", (e) => {
      if (e.no > 9000) return;
      if (e.an === "ileti") return isle(e.d);
      if (e.an === "kapandi") iletiler.push("kapandı:uygulamanın hattı");
      yaz(`uygulamanın hattı ${e.no}: ${an()}. sn'de ${e.an === "acildi" ? "açıldı" : "kapandı"}, istendikten ${Date.now() - acilan[e.no]} ms sonra`);
    });
  };
  /** Kısa çıkıştan dönünce yeni bağlantı kendiliğinden ne sıklıkta takılıyor: web görünümünden ve uygulamanın hattından,
   *  sırayla. Sunucu bu adresi kabul edip hemen kapatır; okuma açılmaz, dakika işlemez. */
  const olc = async (tur, k, ac, kapat) => {
    const adres = "wss://mantia.vardan.systems/api/canli?cihaz=yok";
    const sureli = (f) =>
      new Promise((c) => {
        const t = Date.now();
        const birak = f((an) => c(`${an}${Date.now() - t} ms`));
        setTimeout(() => (c("TAKILDI"), birak()), 4500);
      });
    const web = () =>
      sureli((c) => {
        const w = new WS(adres);
        w.onopen = () => c("");
        w.onerror = () => c("hata ");
        return () => w.close();
      });
    let no = 9100;
    let haber = null;
    const dinle = await k.addListener("hat", (e) => e.no === no && haber?.(e.an === "kapandi" ? "hata " : ""));
    const uygulama = async () => {
      const ler = [];
      do {
        const bu = ++no;
        ler.push(await sureli((c) => ((haber = c), ac({ no: bu, adres }), () => kapat({ no: bu }))));
      } while (ler.at(-1) === "TAKILDI" && ler.length < 3);
      return ler.join(" → ");
    };
    const satir = [];
    for (let i = 0; i < tur; i++) {
      gorunum.length = 0;
      yaz("arka plan");
      await bekle(() => gorunum.length > 1 && gorunum.at(-1) === "görünür", 240);
      await uyu(500);
      if (i % 2) satir.push(`uygulama ${await uygulama()}, web ${await web()}`);
      else satir.push(`web ${await web()}, uygulama ${await uygulama()}`);
    }
    dinle.remove?.();
    yaz(`dönüşte yeni bağlantı, ${tur} çıkış: ${satir.join(" | ")}`);
  };
  /** Rehber geri gelmediyse: düz istek geçiyor mu, yoksa takılan yalnız WebSocket mi? */
  const agYokla = async () => {
    const dene = async (ad, f) => {
      const t = Date.now();
      const r = await Promise.race([f().catch((e) => `HATA ${e?.message ?? e}`), uyu(10000).then(() => "10 sn yanıt yok")]);
      return `${ad} ${r} (${Date.now() - t} ms)`;
    };
    const kanal = (yol) =>
      new Promise((c) => {
        const w = new WS(yol);
        w.onopen = () => (c("açıldı"), w.close());
        w.onerror = () => c("hata");
      });
    yaz(`ağ yoklaması ${an()}. sn: ${(await Promise.all([
      dene("sunucuya düz istek", () => asil("https://mantia.vardan.systems/api/saglik", { cache: "no-store" }).then((r) => r.status)),
      dene("başka siteye düz istek", () => asil("https://www.apple.com/library/test/success.html", { mode: "no-cors", cache: "no-store" }).then(() => "geldi")),
      dene("sunucuya WebSocket", () => kanal("wss://mantia.vardan.systems/api/canli?cihaz=yok")),
    ])).join("; ")}`);
  };
  const acikIzler = () => medya.filter((t) => t.readyState === "live").map((t) => t.kind).sort().join();
  const say = (ad) => iletiler.filter((x) => x === ad).length;
  const sesHali = () => (ses ? `${ses.state}, ${ses.sampleRate} Hz, oturum ${navigator.audioSession?.type ?? "yok"}` : "ses bağlamı yok");
  const saatIlerliyor = async (ad) => {
    const t = ses?.currentTime;
    await uyu(1500);
    return sonuc(ad, ses?.currentTime - t > 1, `${(ses?.currentTime - t).toFixed(2)} sn, ${sesHali()}`);
  };
  const sekme = (ad) => bas(() => hepsi(".alt-menu .sekme").find((e) => duz(e.innerText) === ad), ad);
  const tur = (ad) => bas(() => hepsi(".turler .tur").find((e) => duz(e.innerText).startsWith(ad)), ad);

  // Uygulamanın Ekran eklentisi: iPhone'un otomatik kilidi okumada kapalı, başka ekranda açık olmalı.
  let ekranAcik = null;
  const ekraniIzle = () => {
    const e = window.Capacitor?.Plugins?.Ekran;
    if (!e) return sonuc("Ekran eklentisi yerinde", false);
    const asil = e.acikTut.bind(e);
    e.acikTut = async (o) => {
      const y = await asil(o);
      ekranAcik = y?.acik;
      return y;
    };
  };

  addEventListener("load", async () => {
    try {
      ekraniIzle();
      await kanaliIzle();
      yaz(`${window.Capacitor?.getPlatform?.()} ${navigator.userAgent.match(/OS [\d_]+/)?.[0] ?? ""}, dil ${navigator.language}, ekran ${innerWidth}×${innerHeight}, getUserMedia ${!!md?.getUserMedia}`);

      // ---------- ilk açılış ----------
      sonuc("karşılama", await bekle(() => dugme(/^Begin$/), 30));
      yaz(`pencere ${innerWidth}×${innerHeight}, ekran ${screen.width}×${screen.height}, oran ${devicePixelRatio}`);
      kenarlar("karşılama");
      const yas = await Promise.race([window.Capacitor?.Plugins?.YasSinyali?.kontrol(), uyu(15000 * kat)]).catch((e) => ({ hata: String(e?.message ?? e) }));
      sonuc("mağazanın yaş sinyali yanıt verdi, benzeticide zorunlu değil", yas?.uygulanir === false, JSON.stringify(yas));
      await kare("karsilama");
      await bas(() => dugme(/^Begin$/), "Begin");
      await bekle(() => hepsi(".riza input[type=checkbox]").length === 2);
      yaz(`geri düğmesi üstten ${Math.round(bul(".ust-cubuk button")?.getBoundingClientRect().top)} pt; güvenli pay üst ${pay("top")}, sağ ${pay("right")}, alt ${pay("bottom")}, sol ${pay("left")}`);
      if (window.__ipad >= 26) sonuc("iPad: pencere düğmelerine yer ayrıldı", pay("top") >= 28 && (window.__ipad < 27 || pay("bottom") >= (innerHeight < innerWidth * 2.5 ? 140 : 76)), `üst ${pay("top")}, alt ${pay("bottom")} pt`);
      kenarlar("onay");
      for (const k of hepsi(".riza .kare")) k.click();
      sonuc("iki onay kutusu işaretlendi", await bekle(() => hepsi(".riza input").every((k) => k.checked), 5));
      bul(".riza")?.scrollIntoView({ block: "center" });
      await kare("onay");
      await bas(() => dugme(/^Agree and continue$/), "Agree and continue");
      await bekle(() => bul("#kurulum-ad"));
      doldur(bul("#kurulum-ad"), "Ava");
      doldur(bul("input[type=date]"), "1994-08-21");
      doldur(bul("input[type=time]"), "07:45");
      const klavyeKapat = await klavyeAc("şehir araması", bul(".arama input"));
      doldur(bul(".arama input"), "London");
      sonuc("şehir araması sonuç verdi", await bekle(() => bul(".sonuclar button")));
      await uyu(500);
      const gorunen = hepsi(".sonuclar button").filter((e) => {
        const k = e.getBoundingClientRect();
        return [k.top + 3, k.bottom - 3].every((y) => e.contains(document.elementFromPoint(k.left + k.width / 2, y)));
      }).length;
      sonuc("klavye açıkken şehir sonuçları görünüyor", gorunen >= 2, `${gorunen} sonuç`);
      await kare("klavye-sehir");
      bul(".sonuclar button")?.click();
      await klavyeKapat();
      await bekle(() => /Europe\/London/.test(bul(".secili")?.innerText));
      await kare("form");
      await bas(() => dugme(/^See my chart$/), "See my chart");
      const uclu = duz(await bekle(() => bul(".uclu")?.innerText));
      sonuc("harita hesaplandı (21 Ağustos 1994, Londra)", /Leo/.test(uclu) && /Virgo/.test(uclu), uclu);
      await kare("harita-acilis");
      await bas(() => dugme(/^Enter Mantia/), "Enter Mantia");
      sonuc("ana ekran", await bekle(() => hepsi(".turler .tur").length >= 6));

      // ---------- sekmeler, açık ve koyu ----------
      for (const ad of ["Today", "Chart", "Journal", "You", "Read"]) {
        await sekme(ad);
        sonuc(`${ad} sekmesi`, await bekle(() => duz(bul(".alt-menu .etkin")?.innerText) === ad, 6));
        await uyu(800);
        kenarlar(ad);
        await kare(`acik-${ad.toLowerCase()}`);
      }
      await sekme("You");
      await bas(() => hepsi("button.satir").find((e) => duz(e.innerText) === "Report a problem"), "Report a problem");
      await bekle(() => bul("dialog[open] textarea"));
      await uyu(600);
      const bildirKapat = await klavyeAc("bildirme penceresi", bul("dialog[open] textarea"));
      await kare("klavye-bildir");
      await bildirKapat();
      await bas(() => dugme(/^Close$/), "Close");
      await sekme("Read");
      const tasan = document.documentElement.scrollWidth - innerWidth;
      sonuc("yana taşma yok", tasan <= 0, `${tasan} px`);
      if (window.__kisa) {
        await hatOlc(6);
        sonuc("sayfada hata yok", !hatalar.length, hatalar.join(" | ").slice(0, 400));
        return yaz("bitti");
      }
      // Bekleme uzun: kabuk biriken ekran çekimlerini bitirmeden görünümü değiştirmez.
      const t1 = Date.now();
      yaz("karanlik");
      const koyu = await bekle(() => document.documentElement.dataset.gorunum === "koyu", 150);
      sonuc("telefon koyu moda geçince uygulama da geçti", koyu, `${((Date.now() - t1) / 1000).toFixed(1)} sn; sistem ${matchMedia("(prefers-color-scheme: dark)").matches ? "koyu" : "açık"}`);
      await kare("koyu-oku");
      yaz("aydinlik");
      await bekle(() => document.documentElement.dataset.gorunum === "acik", 150);

      // ---------- gerçek sunucuyla kısa canlı tarot ----------
      await tur("Tarot");
      await bas(() => hepsi("[role=radio]").find((e) => duz(e.innerText) === "Draw for me"), "Draw for me");
      await uyu(500);
      kenarlar("hazırlık");
      await kare("tarot-hazirlik");
      await bas(() => dugme(/^Start (live reading|conversation)$/), "Start live reading");
      await bekle(() => bul(".canli .ana-dugme:not([disabled])"));
      yaz(`mikrofon: ${izler.join(" | ") || "istenmedi"}`);
      sonuc("mikrofon açıldı ve duyuyor", (await duyuyor()) && !/HATA/.test(izler.join()), `${duyulan()}; ${sesHali()}`);
      const t0 = Date.now();
      await bas(() => bul(".canli .ana-dugme"), "Call Selene");
      const hazir = await bekle(() => say("mantia.hazir"), 40);
      sonuc("canlı rehber bağlandı", hazir, `${((Date.now() - t0) / 1000).toFixed(1)} sn`);
      sonuc("okumada ekran açık tutuluyor", ekranAcik === true, `eklentinin yanıtı ${ekranAcik}`);
      if (hazir) {
        sonuc("rehberin sesi geldi ve çalındı", await bekle(() => say("response.output_audio.delta") > 8 && calinan > 8, 30), `${say("response.output_audio.delta")} parça, ${calinan} ses`);
        await saatIlerliyor("ses saati ilerliyor");
        const resim = await bekle(() => hepsi(".canli .kart:not(.kapali) img").find((i) => i.complete && i.naturalWidth > 300), 150); // ilk bakış kartlar kapalıyken anlatılır; aygıtın uğultusu konuşma sayılınca 95 sn'yi buldu
        sonuc("rehber kartı çevirdi, resmi çizildi", resim, resim ? `${resim.naturalWidth}×${resim.naturalHeight}` : "");
        await uyu(1200);
        kenarlar("canlı okuma");
        await kare("canli-kart");

        // Sistem mikrofonu bitirdi (telefon görüşmesi, Siri): uygulama kendisi yeniden açmalı.
        izler.length = 0;
        medya.forEach((t) => t.stop());
        sonuc("biten mikrofon yeniden açıldı", await bekle(() => acikIzler() === "audio", 20), izler.map((x) => x.split('"')[0].trim()).join(", "));
        sonuc("yeniden açılan mikrofon duyuyor", await duyuyor(), duyulan());

        // Arka plan ve dönüş: rehber bekler, "Continue" ile kaldığı yerden sürer (deneme aygıtının uğultusu konuşma sayılıp
        // rehberi kendiliğinden de çağırabilir).
        const hazirOnce = say("mantia.hazir");
        izler.length = gorunum.length = 0;
        yaz("arka plan");
        // iOS 27'de çıkış olayı da dönüşte gelebiliyor: iki olay da "görünür" okunur. Yüklü makinede Ayarlar'ın açılması dakikalar alabiliyor.
        sonuc("uygulama arka plana geçip döndü", await bekle(() => gorunum.length > 1 && gorunum.at(-1) === "görünür", 240), gorunum.join(", "));
        const devam = await bekle(() => dugme(/^Continue$/) || say("mantia.hazir") > hazirOnce, 15);
        sonuc("dönünce rehber bekliyordu", devam, devam?.click ? "Continue görünüyor" : devam ? "sesle kendiliğinden döndü" : `ne "Continue" var ne rehber: ${duz(bul(".kumanda, .canli")?.innerText).slice(0, 80)}`);
        const calOnce = calinan;
        const bitmisti = say("mantia.arac:bitti") > 0; // yavaş makinede kapanış sözü arka plana geçerken de bitebilir
        if (devam?.click) {
          await kare("bekleme");
          dugme(/^Continue$/)?.click();
        }
        if (!sonuc("rehber yeniden bağlandı", await bekle(() => say("mantia.hazir") > hazirOnce, 40), sesHali())) await agYokla();
        const duyuldu = await bekle(() => calinan - calOnce > 8, 30);
        if (bitmisti && !duyuldu) yaz("yorum bitmişti: 0.6.1'den eski sunucuda geri çağrılan rehber ilk sözü kişiden bekler");
        else sonuc("rehberin sesi yeniden çalındı", duyuldu, `${calinan - calOnce} ses${bitmisti ? ", yorum bitmişti" : ""}`);
        await saatIlerliyor("dönünce ses saati ilerliyor");
        sonuc("dönünce mikrofon duyuyor", await duyuyor(), `${duyulan()}, yeniden açılan: ${izler.map((x) => x.split('"')[0].trim()).join(", ") || "yok"}`);
        await kare("donus");

        // iOS 26'dan beri dönüşten sonra yeni bağlantı "bağlanıyor"da kalabiliyor (WebKit 308073; 26.5'te uygulamanın ilk
        // hattında da görüldü). Aynı durum yapay kurulur: hat kopar, yeni WebSocket ve uygulamanın ilk hattı susan kapıya
        // gider; uygulamanın ikinci hattı bağlanmalı.
        if (kanalN) yaz("web görünümünün hattı kendiliğinden takıldı, uygulamanın hattına geçilmişti");
        else {
          const hazirAski = say("mantia.hazir");
          const calAski = calinan;
          const t = Date.now();
          aski = true;
          sonWs.close();
          sonuc("takılan iki bağlantıdan sonra uygulamanın hattı kuruldu", await bekle(() => kanalN > 1 && say("mantia.hazir") > hazirAski, 40), `${((Date.now() - t) / 1000).toFixed(1)} sn`);
          sonuc("o hattan rehberin sesi geldi", await bekle(() => calinan - calAski > 8, 45), `${calinan - calAski} ses`);
        }
        const sesOnce = giden.ses || 0;
        sonuc("mikrofon rehbere gidiyor", await bekle(() => giden.ses - sesOnce > 8, 90), `${(giden.ses || 0) - sesOnce} parça${kanalN ? ", uygulamanın hattından" : ""}`);
        await kare("aski");

        // Uzun çıkış (75 sn): iOS uygulamayı uyutur, sayaçları işlemez. Dönüşte okuma kapanmış olmalı; mikrofon ve rehber
        // kendiliğinden açılmaz, dokununca kaldığı yerden sürer.
        const hazirUzun = say("mantia.hazir");
        gorunum.length = 0;
        yaz("uzun cikis");
        await bekle(() => gorunum.length > 1 && gorunum.at(-1) === "görünür", 300);
        await uyu(3000);
        sonuc("uzun çıkıştan dönünce okuma kapalı, mikrofon ve rehber kendiliğinden açılmadı", gorunum.length > 1 && !bul(".canli") && !acikIzler() && say("mantia.hazir") === hazirUzun, `${gorunum.join(", ")}; açık izler: ${acikIzler() || "yok"}; ${duz(bul(".ekran")?.innerText).slice(0, 80)}`);
        await kare("uzun-cikis");
        if (!bul(".canli")) {
          await bas(() => dugme(/^Continue where you left off$/), "Continue where you left off");
          await bas(() => bul(".canli .ana-dugme:not([disabled])"), "Continue with Selene");
          sonuc("uzun çıkıştan sonra dokununca okuma sürüyor", await bekle(() => say("mantia.hazir") > hazirUzun, 40));
          await uyu(2000);
        }
        const kapanan = iletiler.length;
        await bas(() => dugme(/^End reading$/), "End reading");
        sonuc("okuma kapandı", await bekle(() => iletiler.slice(kapanan).some((x) => /^kapandı/.test(x)) && !bul(".canli"), 12));
        sonuc("okuma bitince mikrofon kapandı", await bekle(() => !acikIzler(), 5));
        sonuc("okuma bitince ekran bırakıldı", await bekle(() => ekranAcik === false, 5), `eklentinin yanıtı ${ekranAcik}`);
        sonuc("bitiş ekranında kartlar ve yorum", await bekle(() => hepsi(".kart img").length === 3 && duz(bul(".ekran")?.innerText).length > 200), duz(bul(".ekran")?.innerText).slice(0, 160));
        await kare("son");
      } else yaz(`ekranda: ${duz(document.body.innerText).slice(0, 240)}`);
      await bas(() => dugme(/^Back to readings$/), "Back to readings");
      await sekme("Journal");
      sonuc("okuma deftere yazıldı", await bekle(() => /Tarot/.test(bul(".ekran")?.innerText), 8));
      await kare("defter");
      await sekme("Read");

      // ---------- kameralı okumanın hazırlığı (rehber çağrılmaz, görüntü gönderilmez) ----------
      izler.length = medya.length = 0;
      await tur("Coffee");
      await bas(() => dugme(/^Start live reading$/), "Start live reading");
      const video = await bekle(() => (bul(".canli video")?.videoWidth > 0 ? bul(".canli video") : null), 25);
      sonuc("kamera görüntüsü açık", video, `${video?.videoWidth}×${video?.videoHeight}; ${izler.join(" | ")}`);
      kenarlar("kamera");
      await kare("kahve-kamera");
      izler.length = 0;
      medya.forEach((t) => t.stop());
      sonuc("kesilen kamera ve mikrofon yeniden açıldı", await bekle(() => acikIzler() === "audio,video", 20), izler.map((x) => x.split('"')[0].trim()).join(", "));
      const v0 = bul(".canli video")?.currentTime;
      await uyu(1500);
      sonuc("yeniden açılan görüntü akıyor", bul(".canli video")?.currentTime > v0 && bul(".canli video").videoWidth > 0);
      await bas(() => dugme(/^End reading$/), "End reading");
      sonuc("kameradan çıkınca kamera ve mikrofon kapandı", await bekle(() => !bul(".canli") && !acikIzler(), 8));
      await hatOlc?.(6);
      yaz(`giden: ${JSON.stringify(giden)}`);
      yaz(`iletiler: ${JSON.stringify(iletiler.reduce((o, k) => ({ ...o, [k]: (o[k] || 0) + 1 }), {}))}`);
      sonuc("sayfada hata yok", !hatalar.length, hatalar.slice(0, 5).join(" || "));
    } catch (e) {
      sonuc("deneme sonuna kadar sürdü", false, String(e?.stack ?? e).slice(0, 400));
    }
    yaz("bitti");
  });
})();
