// Gerçek iOS kabuğunda ders: index.html'in sonuna eklenir (kabuk.sh). Karşılamadan başlar; akort aleti, örnek çalma,
// sayım ve dinleme, sonra gerçek sunucuyla kısa bir canlı ders. Benzeticinin web görünümü mikrofon ve kamera yerine
// kendi deneme aygıtlarını verir (sürekli 150 Hz uğultu, renk çubukları): ses hattının (AudioWorklet, örnekleme hızı)
// doğru işlediği akort aletinin okuduğu frekanstan anlaşılır. Gerçek mikrofon ancak telefonda denenir.
// Günlük açılış sayacı kirlenmesin diye /api/sayac engellenir.
(function () {
  const yaz = (s) => console.log("KOPRU " + s);
  const uyu = (ms) => new Promise((c) => setTimeout(c, ms));
  const sonuc = (ad, ok, ayrinti) => (yaz(`${ok ? "GEÇTİ" : "KALDI"}  ${ad}${ayrinti ? "  " + ayrinti : ""}`), !!ok);
  const kare = async (ad) => (yaz("kare " + ad), uyu(2500));
  const bekle = async (f, sn = 20) => {
    const son = Date.now() + sn * 1000;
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

  const hatalar = [];
  addEventListener("error", (e) => hatalar.push(String(e.message || e.type)));
  addEventListener("unhandledrejection", (e) => hatalar.push("söz: " + String(e.reason?.message ?? e.reason)));
  const asil = window.fetch.bind(window);
  window.fetch = (u, o) => (/\/api\/sayac/.test(String(u?.url ?? u)) ? Promise.resolve(new Response("{}")) : asil(u, o));

  // Ses motoru, medya izinleri, hoparlöre giden sesler ve canlı dersin iletileri izlenir.
  let ses = null;
  let calinan = 0;
  const izler = [];
  const iletiler = [];
  const AC = window.AudioContext;
  window.AudioContext = class extends AC {
    constructor(o) {
      super(o);
      ses = this;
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
        for (const t of a.getTracks()) izler.push(`${t.kind} "${t.label}" ${JSON.stringify(t.getSettings?.() ?? {}).replace(/"(deviceId|groupId)":"[^"]*",?/g, "")}`);
        return a;
      } catch (e) {
        izler.push(`${Object.keys(k)} HATA ${e.name}: ${e.message}`);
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
  };
  const say = (ad) => iletiler.filter((x) => x === ad).length;
  const sesHali = () => (ses ? `${ses.state}, ${ses.sampleRate} Hz` : "ses motoru yok");

  addEventListener("load", async () => {
    try {
      yaz(`${window.Capacitor?.getPlatform?.()} ${navigator.userAgent.match(/OS [\d_]+/)?.[0] ?? ""}, dil ${navigator.language}, güvenli bağlam ${isSecureContext}, getUserMedia ${!!md?.getUserMedia}`);
      sonuc("karşılama", await bekle(() => dugme(/^Start$/), 30));
      await bas(() => dugme(/^Start$/), "Start");
      await bas(() => dugme(/^Guitar/), "Guitar");
      sonuc("çalışma ekranı", await bekle(() => bul(".devam-dugme")));

      // ---------- akort aleti ----------
      await bas(() => dugme(/^Tools$/), "Tools");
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
      await bas(() => bul(".devam-dugme"), "ilk ders");
      sonuc("ders açıldı, oturuş resmi çizildi", await bekle(() => bul("svg.durus")?.getBoundingClientRect().height > 100));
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
        await kare("canli");
        await uyu(4000);
        yaz(`canlı ekran: ${duz(bul(".sahne")?.innerText).slice(0, 220)}`);
        await bas(() => dugme(/^End live teacher$/), "End live teacher");
        sonuc("canlı ders kapandı", await bekle(() => iletiler.some((x) => /^kapandı/.test(x)), 12));
      } else yaz(`ekranda: ${duz(bul(".sahne, .bilgi-kart")?.innerText).slice(0, 220)}`);
      yaz(`iletiler: ${JSON.stringify(iletiler.reduce((o, k) => ({ ...o, [k]: (o[k] || 0) + 1 }), {}))}`);
      await kare("ders-sonu");
      sonuc("sayfada hata yok", !hatalar.length, hatalar.slice(0, 5).join(" || "));
    } catch (e) {
      sonuc("deneme sonuna kadar sürdü", false, String(e?.stack ?? e).slice(0, 400));
    }
    yaz("bitti");
  });
})();
