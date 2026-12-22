// Gerçek iOS kabuğunda ders: index.html'in sonuna eklenir (kabuk.sh). Karşılamadan başlar; akort aleti, örnek çalma,
// sayım ve dinleme, sonra gerçek sunucuyla kısa bir canlı ders; ders sürerken mikrofon ve kamera kesilir, sonra
// uygulama arka plana geçip döner ("KOPRU arka plan" yazınca kabuk.sh yapar): ses hattı toparlanmalı. Ardından iOS 26'nın
// takılan bağlantısı yapay kurulur (kapi.py): ders uygulamanın kendi hattından (Kanal.swift) sürmeli. Sonra 75 saniyelik
// bir çıkış ("KOPRU uzun çıkış"): iOS uygulamayı uyutur, dönüşte ders kapanmış olmalı. Benzeticinin web görünümü mikrofon
// ve kamera yerine kendi deneme aygıtlarını verir (sürekli 150 Hz uğultu, renk çubukları): ses hattının (AudioWorklet,
// örnekleme hızı) doğru işlediği akort aletinin okuduğu frekanstan anlaşılır. Gerçek mikrofon ancak telefonda denenir.
// Yavaş makinede (window.__kat) bekleme süreleri uzar.
// Günlük açılış sayacı kirlenmesin diye /api/sayac engellenir.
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
  const dugme = (re) => [...document.querySelectorAll("button, a, [role=button]")].find((e) => re.test(duz(e.getAttribute("aria-label") || e.innerText)) && e.getBoundingClientRect().width);
  const bas = async (f, ad, sn = 20) => {
    const d = await bekle(() => (f() && !f().disabled ? f() : null), sn);
    if (d) d.click();
    else sonuc(`"${ad}" düğmesi bulundu`, false);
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
    [...document.querySelectorAll("button, a[href]")]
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

  const hatalar = [];
  addEventListener("error", (e) => hatalar.push(String(e.message || e.type)));
  addEventListener("unhandledrejection", (e) => hatalar.push("söz: " + String(e.reason?.message ?? e.reason)));
  const asil = window.fetch.bind(window);
  window.fetch = (u, o) => (/\/api\/sayac/.test(String(u?.url ?? u)) ? Promise.resolve(new Response("{}")) : asil(u, o));

  // Ses motoru, medya izinleri, hoparlöre giden sesler ve canlı dersin iletileri izlenir.
  let ses = null;
  let calinan = 0;
  const izler = [];
  const medya = [];
  const iletiler = [];
  const giden = {};
  const gorunum = [];
  const saat = () => `${Math.round(performance.now() / 1000)}. sn`;
  document.addEventListener("visibilitychange", () => gorunum.push(`${document.hidden ? "gizli" : "görünür"} ${saat()}`));
  const AC = window.AudioContext;
  window.AudioContext = class extends AC {
    constructor(o) {
      super(o);
      ses = this;
    }
  };
  // Mikrofondan uygulamaya gelen 16 ms'lik parçalar ve en yüksek düzeyleri.
  let parca = 0;
  let tepe = 0;
  const AWN = window.AudioWorkletNode;
  window.AudioWorkletNode = class extends AWN {
    constructor(...a) {
      super(...a);
      this.port.addEventListener("message", (e) => {
        if (!e.data?.d) return;
        parca++;
        for (const v of e.data.d) tepe = Math.max(tepe, Math.abs(v));
      });
    }
  };
  /** Uygulama mikrofondan ses alıyor mu (hoca konuşurken de sürer). */
  const duyuyor = async (sn = 10) => {
    const son = Date.now() + sn * 1000;
    do {
      parca = tepe = 0;
      await uyu(1500);
      if (parca > 60 && tepe > 0.002) return true;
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
  /** Canlı hoca bağlantılarının ne zaman açılıp kapandığı. */
  const baglantilar = [];
  const isle = (d) => {
    try {
      const x = JSON.parse(d);
      iletiler.push(x.type + (x.kod ? ":" + x.kod : ""));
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
      this.addEventListener("message", (e) => isle(e.data));
      this.addEventListener("close", (e) => iletiler.push("kapandı:" + e.code));
      const bas = Date.now();
      const an = (ne) => baglantilar.push(`${saat()} ${ne} ${((Date.now() - bas) / 1000).toFixed(1)} sn`);
      this.addEventListener("open", () => an("açıldı"));
      this.addEventListener("close", (e) => an(`kapandı ${e.code}`));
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
  const kanaliIzle = async () => {
    const k = window.Capacitor?.Plugins?.Kanal;
    if (!k) return sonuc("Kanal eklentisi yerinde", false);
    await kanaliOlc(k);
    const { ac, gonder, kapat } = k;
    const acilan = {};
    k.ac = (o) => {
      kanalN++;
      acilan[o.no] = Date.now();
      return ac(aski && kanalN === 1 ? { ...o, adres: SUSAN } : o);
    };
    k.gonder = (o) => (gidiyor(o.d), gonder(o));
    k.kapat = (o) => (iletiler.push("kapandı:uygulama kapattı"), kapat(o));
    k.addListener("hat", (e) => {
      if (e.no > 9000) return;
      if (e.an === "ileti") return isle(e.d);
      if (e.an === "kapandi") iletiler.push("kapandı:uygulamanın hattı");
      baglantilar.push(`${saat()} uygulamanın hattı ${e.no} ${e.an === "acildi" ? "açıldı" : "kapandı"} ${((Date.now() - acilan[e.no]) / 1000).toFixed(1)} sn`);
    });
  };
  /** Hocaya yeni kamera karesi gidiyor mu. */
  const kareGidiyor = async (sn = 25) => {
    const o = giden.kare || 0;
    return bekle(() => (giden.kare || 0) > o, sn);
  };
  // Uygulamanın Ekran eklentisi: derste ve araçlarda iPhone'un otomatik kilidi kapalı, başka sayfada açık olmalı.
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
  const ekranDenetimi = async (ad, istenen) => sonuc(ad, await bekle(() => ekranAcik === istenen, 5), `eklentinin yanıtı ${ekranAcik}`);
  const acikIzler = () => medya.filter((t) => t.readyState === "live").map((t) => t.kind).sort().join();
  /** WebSocket açılmıyorsa hattın tamamı mı ölü: düz HTTP isteği yanıt alıyor mu. */
  const agHali = async () => {
    const t = Date.now();
    const y = await Promise.race([fetch("https://enstruman.vardan.systems/api/saglik", { mode: "no-cors", cache: "no-store" }).then(() => "HTTP yanıt verdi", (e) => "HTTP hatası " + e.message), uyu(10000).then(() => "HTTP yanıtsız")]);
    return `${y} (${Date.now() - t} ms), onLine ${navigator.onLine}, bağlantılar: ${baglantilar.slice(-6).join(" | ")}, ekranda: ${duz(bul(".sahne, .bilgi-kart")?.innerText).slice(0, 160)}`;
  };
  const say = (ad) => iletiler.filter((x) => x === ad).length;
  const sesHali = () => (ses ? `${ses.state}, ${ses.sampleRate} Hz` : "ses motoru yok");

  addEventListener("load", async () => {
    try {
      yaz(`${window.Capacitor?.getPlatform?.()} ${navigator.userAgent.match(/OS [\d_]+/)?.[0] ?? ""}, dil ${navigator.language}, güvenli bağlam ${isSecureContext}, getUserMedia ${!!md?.getUserMedia}`);
      ekraniIzle();
      await kanaliIzle();
      sonuc("karşılama", await bekle(() => dugme(/^Start$/), 30));
      yaz(`pencere ${innerWidth}×${innerHeight}, ekran ${screen.width}×${screen.height}, oran ${devicePixelRatio}; güvenli pay üst ${pay("top")}, sağ ${pay("right")}, alt ${pay("bottom")}, sol ${pay("left")}`);
      kenarlar("karşılama");
      await kare("karsilama");
      await bas(() => dugme(/^Start$/), "Start");
      await bas(() => dugme(/^Guitar/), "Guitar");
      sonuc("çalışma ekranı", await bekle(() => bul(".devam-dugme")));

      // ---------- akort aleti ----------
      await bas(() => dugme(/^Tools$/), "Tools");
      await ekranDenetimi("akort sayfasında ekran açık tutuluyor", true);
      const okunan = [];
      for (let i = 0; i < 24; i++) {
        const hz = duz(bul(".gosterge .hz")?.innerText);
        if (hz && okunan.at(-1) !== hz) okunan.push(hz);
        await uyu(300);
      }
      yaz(`mikrofon: ${izler.join(" | ") || "istenmedi"}`);
      sonuc("ses motoru açık, mikrofon verildi", ses?.state === "running" && izler.length && !/HATA/.test(izler.join()), sesHali());
      yaz(`akort aletinin okudukları: ${okunan.slice(0, 10).join(", ") || "yok"} (${duz(bul(".gosterge .alt")?.innerText)})`);
      sonuc("akort aleti deneme aygıtının 150 Hz uğultusunu doğru okudu", okunan.some((h) => Math.abs(parseFloat(h.replace(",", ".")) - 150) < 1.5));
      await kare("akort");

      // ---------- ders: örnek ve dinleme ----------
      await bas(() => dugme(/^Practice$/), "Practice");
      await bekle(() => bul(".devam-dugme"));
      await ekranDenetimi("çalışma ekranında kapanma iPhone'a bırakıldı", false);
      await bas(() => bul(".devam-dugme"), "ilk ders");
      sonuc("ders açıldı, oturuş resmi çizildi", await bekle(() => bul("svg.durus")?.getBoundingClientRect().height > 100));
      await ekranDenetimi("derste ekran açık tutuluyor", true);
      yaz(`geri düğmesi üstten ${Math.round(bul(".ust-cubuk button")?.getBoundingClientRect().top)} pt`);
      kenarlar("ders");
      await kare("ders-basi");
      await bas(() => document.querySelectorAll(".adim-nokta")[3], "4. alıştırma");
      await bekle(() => document.querySelectorAll(".yol-adim").length === 3);
      const once = calinan;
      await bas(() => document.querySelectorAll(".yol-adim")[0], "Listen");
      sonuc("örnek hoparlörden çaldı", await bekle(() => calinan - once >= 4, 12), `${calinan - once} ses, ${sesHali()}`);
      await kare("ornek");
      await bekle(() => /Listen/.test(document.querySelectorAll(".yol-adim")[0]?.innerText), 25);
      await bas(() => document.querySelectorAll(".yol-adim")[2], "Your turn");
      sonuc("sayım ve dinleme başladı", await bekle(() => bul(".gorsel .sayim, .gorsel .cubuk"), 15));
      sonuc("çalış sonuçlandı, izin uyarısı yok", await bekle(() => bul(".eylem .iki") && !bul("[role=alert]"), 45), duz(bul("[role=alert]")?.innerText).slice(0, 120));
      await kare("sonuc");

      // ---------- gerçek sunucuyla kısa canlı ders ----------
      izler.length = 0;
      await bas(() => bul(".hocaya-sor"), "Ask your live teacher");
      await bas(() => dugme(/^I'm 18 or older/), "18+ onayı");
      await uyu(1500);
      const hocaBasla = Date.now();
      await bas(() => dugme(/^Call the teacher$/), "Call the teacher", 25);
      const hazir = await bekle(() => say("hoca.hazir"), 40);
      sonuc("canlı hoca bağlandı", hazir, `${((Date.now() - hocaBasla) / 1000).toFixed(1)} sn, ${izler.join(" | ") || "yeni izin istenmedi"}`);
      if (hazir) {
        const sesOnce = calinan;
        sonuc("hocanın sesi geldi ve çalındı", await bekle(() => say("response.output_audio.delta") > 8 && calinan - sesOnce > 8, 25), `${say("response.output_audio.delta")} parça, ${sesHali()}`);
        const t0 = ses.currentTime;
        await uyu(2500);
        sonuc("ses saati ilerliyor", ses.currentTime - t0 > 2, `${(ses.currentTime - t0).toFixed(2)} sn`);
        yaz(`canlı ekran: ${duz(bul(".sahne")?.innerText).slice(0, 220)}`);
        yaz(`kamera: ${bul(".sahne video")?.videoWidth || 0}×${bul(".sahne video")?.videoHeight || 0}`);
        kenarlar("canlı ders");
        await kare("canli");
        sonuc("mikrofon duyuyor", await duyuyor(), duyulan());
        sonuc("kamera karesi hocaya gidiyor", await kareGidiyor());
        yaz(`canlı ekran: ${duz(bul(".sahne")?.innerText).slice(0, 220)}`);

        // Sistem mikrofonu ve kamerayı bitirdi (telefon görüşmesi gibi): uygulama kendisi yeniden açmalı.
        izler.length = 0;
        medya.forEach((t) => t.stop());
        sonuc("biten mikrofon ve kamera yeniden açıldı", await bekle(() => acikIzler() === "audio,video", 20), izler.map((x) => x.split('"')[0].trim()).join(", "));
        sonuc("yeniden açılan mikrofon duyuyor", await duyuyor(), duyulan());
        sonuc("yeniden açılan kameradan kare gidiyor", await kareGidiyor());

        // Arka plan ve dönüş.
        const hazirOnce = say("hoca.hazir");
        if (gorunum.length) yaz(`buraya kadarki görünürlük olayları: ${gorunum.join(", ")}`);
        izler.length = gorunum.length = 0;
        yaz(`arka plan (${saat()})`);
        // Çıkış olayı bazen ancak dönüşte gelir: o zaman ikisi de "görünür" okunur (uygulama bunu da çıkış sayar).
        sonuc("uygulama arka plana geçip döndü", await bekle(() => gorunum.length > 1 && gorunum.at(-1).startsWith("görünür"), 120), gorunum.join(", "));
        const calOnce = calinan;
        sonuc("dönünce hoca yeniden bağlandı", await bekle(() => say("hoca.hazir") > hazirOnce, 40), `durum: ${sesHali()}, açık izler: ${acikIzler() || "yok"}`);
        sonuc("dönünce hocanın sesi çalındı", await bekle(() => calinan - calOnce > 8, 30), `${calinan - calOnce} ses`);
        const t1 = ses.currentTime;
        await uyu(1500);
        sonuc("dönünce ses saati ilerliyor", ses.currentTime - t1 > 1, `${(ses.currentTime - t1).toFixed(2)} sn, ${sesHali()}`);
        sonuc("dönünce mikrofon duyuyor", await duyuyor(), duyulan());
        sonuc("dönünce kamera karesi gidiyor", await kareGidiyor(), `açık izler: ${acikIzler() || "yok"}, yeniden açılan: ${izler.map((x) => x.split('"')[0].trim()).join(", ") || "yok"}`);
        await kare("donus");

        // iOS 26'dan beri dönüşten sonra yeni bağlantı "bağlanıyor"da kalabiliyor (WebKit 308073; Mantia'nın iOS 26.5
        // denemesinde uygulamanın ilk hattında da görüldü). Aynı durum yapay kurulur: hat kopar, yeni WebSocket ve
        // uygulamanın ilk hattı susan kapıya gider; ders uygulamanın ikinci hattından sürmeli.
        if (kanalN) yaz("web görünümünün hattı kendiliğinden takıldı, uygulamanın hattına geçilmişti");
        else {
          const hazirAski = say("hoca.hazir");
          const calAski = calinan;
          const t = Date.now();
          aski = true;
          sonWs.close();
          sonuc("takılan iki bağlantıdan sonra ders uygulamanın hattından sürdü", await bekle(() => kanalN > 1 && say("hoca.hazir") > hazirAski, 40), `${((Date.now() - t) / 1000).toFixed(1)} sn`);
          aski = false;
          sonuc("o hattan hocanın sesi geldi", await bekle(() => calinan - calAski > 8, 45), `${calinan - calAski} ses`);
        }
        const sesGiden = giden.ses || 0;
        sonuc("mikrofon hocaya gidiyor", await bekle(() => (giden.ses || 0) - sesGiden > 8, 60), `${(giden.ses || 0) - sesGiden} parça${kanalN ? ", uygulamanın hattından" : ""}`);
        sonuc("kamera karesi gidiyor", await kareGidiyor());

        // Uzun çıkış: uyuyan uygulamanın sayaçları işlemez. Kamera ve hoca kendiliğinden açılmamalı; dokununca ders sürer.
        const hazirUzun = say("hoca.hazir");
        gorunum.length = 0;
        yaz(`uzun çıkış (${saat()})`);
        await bekle(() => gorunum.length > 1 && gorunum.at(-1).startsWith("görünür"), 200);
        await uyu(4000);
        sonuc("uzun çıkıştan dönünce ders kapalı, kamera ve hoca kendiliğinden açılmadı", gorunum.length > 1 && !acikIzler() && say("hoca.hazir") === hazirUzun && !bul(".sahne"), `${gorunum.join(", ")}; açık izler: ${acikIzler() || "yok"}; ${duz(bul(".bilgi-kart")?.innerText).slice(0, 120)}`);
        await kare("uzun-cikis");
        if (!bul(".sahne")) {
          await bas(() => bul(".hocaya-sor"), "Ask your live teacher");
          await bas(() => dugme(/^Call the teacher$/), "Call the teacher", 25);
          const baglandi = await bekle(() => say("hoca.hazir") > hazirUzun, 40);
          sonuc("uzun çıkıştan sonra dokununca hoca yeniden bağlandı", baglandi, baglandi ? "" : await agHali());
          if (!baglandi) yaz(`sonraki 60 saniyede ${(await bekle(() => say("hoca.hazir") > hazirUzun, 60)) ? "bağlandı" : "de bağlanmadı"}; ${await agHali()}`);
          await uyu(2000);
        }
        const kapanan = iletiler.length;
        await bas(() => dugme(/^End live teacher$/), "End live teacher");
        sonuc("canlı ders kapandı", await bekle(() => iletiler.slice(kapanan).some((x) => /^kapandı/.test(x)), 12));
        // Hoca o sırada bir çalış başlattıysa telefon onu sonuna kadar dinler (4 tur ağır tempoda 45 sn'yi bulur), mikrofon sonra kapanır.
        const bitisT = Date.now();
        sonuc("ders bitince mikrofon ve kamera kapandı", await bekle(() => !acikIzler(), 70), `${((Date.now() - bitisT) / 1000).toFixed(1)} sn sonra, ses oturumu: ${navigator.audioSession?.type ?? "yok"}`);
      } else yaz(`ekranda: ${duz(bul(".sahne, .bilgi-kart")?.innerText).slice(0, 220)}`);
      yaz(`bağlantılar: ${baglantilar.join(" | ")}`);
      yaz(`giden: ${JSON.stringify(giden)}`);
      yaz(`iletiler: ${JSON.stringify(iletiler.reduce((o, k) => ({ ...o, [k]: (o[k] || 0) + 1 }), {}))}`);
      await kare("ders-sonu");
      await bas(() => bul(".ust-cubuk button"), "geri");
      await bekle(() => bul(".devam-dugme"));
      await ekranDenetimi("dersten çıkınca kapanma iPhone'a bırakıldı", false);
      sonuc("sayfada hata yok", !hatalar.length, hatalar.slice(0, 5).join(" || "));
    } catch (e) {
      sonuc("deneme sonuna kadar sürdü", false, String(e?.stack ?? e).slice(0, 400));
    }
    yaz("bitti");
  });
})();
