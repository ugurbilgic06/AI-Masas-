// Atölyem: canlı el işi hocası (web ve mağaza uygulaması aynı kodu kullanır)
const SURUM = "0.3.1";
const SUNUCU = "atolyem.vardan.systems";
// Sitede ve yerel deneme sunucusunda (127.0.0.1) aynı köken; mağaza uygulamasında tam adres.
const YEREL = location.hostname === SUNUCU || location.hostname === "127.0.0.1";
const API = YEREL ? "" : "https://" + SUNUCU;
const WS = YEREL ? (location.protocol === "https:" ? "wss://" : "ws://") + location.host : "wss://" + SUNUCU;
const PLATFORM = (window.Capacitor && window.Capacitor.getPlatform && window.Capacitor.getPlatform()) || "web";

const $ = (s, k = document) => k.querySelector(s);
const $$ = (s, k = document) => [...k.querySelectorAll(s)];
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));

function rastgeleId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  return [...b].map((x) => x.toString(16).padStart(2, "0")).join("").replace(/(.{8})(.{4})(.{4})(.{4})(.{12})/, "$1-$2-$3-$4-$5");
}
function b64(buf) {
  const u = new Uint8Array(buf);
  let s = "";
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
  return btoa(s);
}
function b64Bayt(s) {
  const b = atob(s);
  const u = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
  return u;
}
const dk = (sn) => Math.max(0, Math.floor(sn / 60)) + " dk";
const saat = (sn) => {
  sn = Math.max(0, Math.round(sn));
  return Math.floor(sn / 60) + ":" + String(sn % 60).padStart(2, "0");
};

// ---------- kalıcı durum ----------
let D = {};
try { D = JSON.parse(localStorage.getItem("atolyem") || "{}"); } catch {}
D.cihaz = D.cihaz || rastgeleId();
D.ilerleme = D.ilerleme || {};
D.ayar = Object.assign({ kamera: "user", kulaklik: false }, D.ayar || {});
const kaydet = () => localStorage.setItem("atolyem", JSON.stringify(D));
kaydet();

let PROJELER = [];
let SECILI = null;
let DURUM = { kalan_sn: null, hak_sn: 600, servis: true };
let DERS = null;
let SON_NOTLAR = []; // "Hocayı bildir" için hocanın son ekran notları (yalnız bellekte)

function alanYaz(ad, deger) {
  $$(`[data-alan="${ad}"]`).forEach((e) => (e.textContent = deger));
}
function bildir(metin, sure = 3500) {
  const b = $("#bildirim");
  b.textContent = metin;
  b.hidden = false;
  clearTimeout(bildir.z);
  bildir.z = setTimeout(() => (b.hidden = true), sure);
}
function goster(ad) {
  $$(".ekran").forEach((e) => (e.hidden = e.id !== "ekran-" + ad));
  window.scrollTo(0, 0);
  durumCubugu(ad === "canli");
  if (ad === "projeler") projeListesi();
}
// Canlı derste telefonun üst çubuğu da kamerayla aynı (siyah) olsun.
function durumCubugu(koyu) {
  document.body.classList.toggle("canli-acik", koyu);
  const m = $('meta[name="theme-color"]');
  if (m) m.setAttribute("content", koyu ? "#000000" : "#FBF6EE");
  const SB = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.StatusBar;
  if (!SB || durumCubugu.son === koyu) return;
  durumCubugu.son = koyu;
  Promise.resolve().then(() => SB.setStyle({ style: koyu ? "DARK" : "LIGHT" })).catch(() => {});
  Promise.resolve().then(() => SB.setBackgroundColor({ color: koyu ? "#000000" : "#FBF6EE" })).catch(() => {});
}

// ---------- sunucu ----------
async function projeleriYukle() {
  try {
    const r = await fetch(API + "/api/projeler", { cache: "no-store" });
    if (r.ok) {
      PROJELER = (await r.json()).projeler;
      localStorage.setItem("atolyem-projeler", JSON.stringify(PROJELER));
      return;
    }
  } catch {}
  try {
    PROJELER = (await (await fetch("projeler.json")).json()).projeler;
  } catch {
    try { PROJELER = JSON.parse(localStorage.getItem("atolyem-projeler") || "[]"); } catch {}
  }
}
async function durumYenile(yokla = false) {
  try {
    // yokla: sunucu planı RevenueCat'ten hemen yeniden okur (satın alma ve geri yüklemeden sonra).
    const r = await fetch(`${API}/api/durum?cihaz=${encodeURIComponent(D.cihaz)}${yokla ? "&yokla=1" : ""}`, { cache: "no-store" });
    const j = await r.json();
    if (j.ok) DURUM = j;
  } catch {}
  if (DURUM.kalan_sn != null) alanYaz("kalan", dk(DURUM.kalan_sn));
  const abone = aboneMi();
  if (!abone && DURUM.kalan_sn != null && DURUM.hak_sn >= 60) {
    const onEk = DURUM.donem === "ay" ? "Her ay" : DURUM.donem === "gun" ? "Her gün" : "İlk";
    alanYaz("ucretsiz-metin", `${onEk} ${Math.floor(DURUM.hak_sn / 60)} dakika canlı ders ücretsiz. Hesap gerekmez.`);
  } else alanYaz("ucretsiz-metin", "Hesap gerekmez.");
  alanYaz("kalan-etiket", abone ? "Bu ayki canlı ders süren:" : "Kalan ücretsiz süren:");
  $("#abonelik-ac").hidden = abone || !satisMumkun();
  $("#ayar-abonelik").hidden = !abone && !satisMumkun();
  alanYaz("ayar-abonelik-not", abone ? `${planAdi(DURUM.plan)} · ${dk(DURUM.kalan_sn || 0)} kaldı${DURUM.yenilenme ? " · " + tarihYaz(DURUM.yenilenme) + " yenilenir" : ""}` : "Planları gör");
}

// ---------- ekranlar ----------
const SIMGE = { "tig-ilk-adim": "🪡", "amigurumi-top": "🧸", "sis-ilk-orgu": "🧣", "tig-bardak-alti": "☕", "tig-buyukanne-karesi": "🌼", "amigurumi-cilek": "🍓", "sis-lastik-orgu": "🧤", serbest: "💬" };
function ilerlemeAl(id) {
  return (D.ilerleme[id] = D.ilerleme[id] || { adim: 0, tamam: [] });
}
function projeListesi() {
  const l = $("#proje-listesi");
  l.innerHTML = "";
  for (const p of PROJELER) {
    if (p.id === "serbest") continue;
    const il = ilerlemeAl(p.id);
    const b = document.createElement("button");
    b.className = "proje-kart";
    b.innerHTML = `<span class="proje-simge"></span><span class="proje-bilgi"><h3></h3><p></p></span><span class="proje-sag"></span>`;
    const simge = b.querySelector(".proje-simge");
    simge.textContent = SIMGE[p.id] || "🧶";
    simge.style.background = p.renk || "#D9734E";
    b.querySelector("h3").textContent = p.baslik;
    b.querySelector("p").textContent = p.alt;
    const sag = b.querySelector(".proje-sag");
    const n = il.tamam.length;
    if (n >= p.adimlar.length) sag.textContent = "✓";
    else if (n > 0) sag.textContent = `${n}/${p.adimlar.length}`;
    else {
      sag.textContent = "›";
      sag.classList.add("ok");
    }
    b.onclick = () => projeAc(p);
    l.appendChild(b);
  }
}
function serbestBaslat() {
  const p = PROJELER.find((x) => x.id === "serbest");
  if (!p) return PROJELER[0] && projeAc(PROJELER[0]);
  D.ilerleme.serbest = { adim: 0, tamam: [] }; // her serbest ders baştan başlar
  kaydet();
  SECILI = p;
  dersBaslat(p);
}
function projeAc(p) {
  SECILI = p;
  const il = ilerlemeAl(p.id);
  alanYaz("proje-baslik", p.baslik);
  alanYaz("proje-alt", p.alt);
  $("#malzeme-listesi").innerHTML = "";
  for (const m of p.malzemeler) {
    const li = document.createElement("li");
    li.textContent = m;
    $("#malzeme-listesi").appendChild(li);
  }
  const ol = $("#adim-listesi");
  ol.innerHTML = "";
  p.adimlar.forEach((a, i) => {
    const li = document.createElement("li");
    if (il.tamam.includes(i)) li.classList.add("tamam");
    if (i === il.adim) li.classList.add("simdi");
    li.textContent = a.baslik;
    ol.appendChild(li);
  });
  alanYaz("adim-ozet", `${p.adimlar.length} adım${p.sure_dk ? ` · yaklaşık ${p.sure_dk} dk` : ""}`);
  $("#ilerleme-sifirla").hidden = il.adim === 0 && il.tamam.length === 0;
  $("#canli-basla").textContent = il.adim > 0 ? `${il.adim + 1}. adımdan devam et` : "Canlı derse başla";
  goster("proje");
}

// ---------- canlı ders ----------
class Ders {
  constructor(proje) {
    this.proje = proje;
    this.calan = new Set();
    this.sonraki = 0;
    this.hocaKonusuyor = false;
    this.yanitVar = false;
    this.susturuldu = false;
    this.mikrofonAcik = true;
    this.kareMs = 2000;
    this.kalanSn = DURUM.kalan_sn || 0;
    this.kalanT = Date.now();
    this.bitti = false;
    this.hazir = false;
    this.deneme = 0;
    this.sonKonusma = Date.now();
    this.taban = 0.01;
    this.basla = Date.now();
    this.zaman = [];
    this.sayac = {};
  }
  get il() {
    return ilerlemeAl(this.proje.id);
  }
  durum(d) {
    const p = $("#durum-pill");
    const g = d === "dinliyor" && !this.mikrofonAcik ? "sessiz" : d;
    p.dataset.durum = g;
    p.querySelector("span").textContent =
      { baglaniyor: "Bağlanıyor…", dinliyor: "Seni dinliyorum", sessiz: "Mikrofon kapalı", konusuyor: "Hoca konuşuyor · sustur", dusunuyor: "Hoca bakıyor…", kapali: "Bağlantı yok" }[g] || g;
  }
  adimYaz() {
    const p = this.proje;
    const i = this.il.adim;
    const a = p.adimlar[i];
    const serbest = p.id === "serbest";
    alanYaz("adim-no", serbest ? "" : `${i + 1}/${p.adimlar.length}`);
    alanYaz("adim-baslik", serbest ? "Serbest ders" : a.baslik);
    alanYaz("adim-panel-baslik", serbest ? "Serbest ders" : `${i + 1}. adım: ${a.baslik}`);
    const h = $('[data-alan="adim-hedef"]');
    h.textContent = a.hedef ? "Hedef: " + a.hedef : "";
    h.hidden = serbest || !a.hedef;
    alanYaz("adim-anlatim", serbest ? "Hocana ne ördüğünü ve nerede takıldığını anlat, işini kameraya göster. Bir yeri net göstermek için Yakından bak'a dokun." : a.anlatim);
    $("#adim-gezinti").hidden = serbest;
    $("#adim-geri").disabled = i === 0;
    $("#adim-ileri").disabled = i >= p.adimlar.length - 1;
  }
  sayacYaz() {
    const parca = [];
    if (this.sayac.sira != null) parca.push(`Sıra ${this.sayac.sira}`);
    if (this.sayac.ilmek != null) parca.push(`İlmek ${this.sayac.ilmek}`);
    alanYaz("sayac-metin", parca.join(" · "));
    $("#sayac-satir").hidden = !parca.length;
  }

  async baslat() {
    const AC = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AC({ latencyHint: "interactive" });
    this.ctx.resume();
    try { if (navigator.audioSession) navigator.audioSession.type = "play-and-record"; } catch {}
    goster("canli");
    this.adimYaz();
    this.durum("baglaniyor");
    $("#not-kart").hidden = true;
    $("#sayac-satir").hidden = true;
    $("#uyari-bant").hidden = true;
    $("#adim-panel").hidden = true;
    const mik = $("#mikrofon");
    mik.classList.remove("kapali");
    mik.setAttribute("aria-label", "Mikrofonu kapat");
    mik.querySelector("small").textContent = "Mikrofon";
    alanYaz("kalan-sure", saat(this.kalanSn));
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error("medya yok");
      await this.medyaAc(D.ayar.kamera);
      await this.sesHatti();
    } catch (e) {
      console.warn(e);
      this.bitir("Kamera ve mikrofon izni olmadan canlı ders başlamaz. Ayarlardan Atölyem'e kamera ve mikrofon izni verip tekrar dene.", "izin");
      return;
    }
    this.uyanikTut();
    this.baglan(false);
    this.zaman.push(setInterval(() => this.saniye(), 1000));
  }

  async medyaAc(yon) {
    this.akis = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 },
      video: { facingMode: yon, width: { ideal: 1280 }, height: { ideal: 720 } },
    });
    this.yon = yon;
    const v = $("#kamera");
    v.srcObject = this.akis;
    v.classList.toggle("ayna", yon === "user");
    await v.play().catch(() => {});
  }
  async kameraCevir() {
    const yeni = this.yon === "user" ? "environment" : "user";
    try {
      const vid = await navigator.mediaDevices.getUserMedia({ video: { facingMode: yeni, width: { ideal: 1280 }, height: { ideal: 720 } } });
      this.akis.getVideoTracks().forEach((t) => t.stop());
      const akis = new MediaStream([...vid.getVideoTracks(), ...this.akis.getAudioTracks()]);
      this.akis = akis;
      this.yon = yeni;
      const v = $("#kamera");
      v.srcObject = akis;
      v.classList.toggle("ayna", yeni === "user");
      await v.play().catch(() => {});
    } catch {
      bildir("Kamera değiştirilemedi.");
    }
  }
  async sesHatti() {
    await this.ctx.audioWorklet.addModule("mikrofon.js");
    const kaynak = this.ctx.createMediaStreamSource(new MediaStream(this.akis.getAudioTracks()));
    this.isleyici = new AudioWorkletNode(this.ctx, "mikrofon");
    kaynak.connect(this.isleyici);
    const sifir = this.ctx.createGain();
    sifir.gain.value = 0;
    this.isleyici.connect(sifir).connect(this.ctx.destination);
    this.isleyici.port.onmessage = (e) => this.mikrofonParcasi(e.data);
  }
  mikrofonParcasi({ pcm, rms }) {
    const konusma = rms > Math.max(0.018, this.taban * 3);
    if (konusma) this.sonKonusma = Date.now();
    else this.taban = this.taban * 0.97 + rms * 0.03;
    if (!this.hazir || !this.mikrofonAcik || document.hidden) return;
    if (this.hocaKonusuyor && !D.ayar.kulaklik) return; // yankı olmasın diye hoca konuşurken dinlemeyiz
    this.gonder({ type: "ses", d: b64(pcm) });
  }

  baglan(devam) {
    const u = `${WS}/api/canli?cihaz=${encodeURIComponent(D.cihaz)}&proje=${encodeURIComponent(this.proje.id)}&adim=${this.il.adim}&devam=${devam ? 1 : 0}&platform=${PLATFORM}&surum=${SURUM}`;
    this.hazir = false;
    const ws = new WebSocket(u);
    this.ws = ws;
    ws.onmessage = (e) => this.mesaj(e.data);
    ws.onclose = () => {
      if (this.ws !== ws || this.bitti) return;
      this.hazir = false;
      this.kopukluk();
    };
  }
  gonder(x) {
    if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(x));
  }
  mesaj(veri) {
    let x;
    try { x = JSON.parse(veri); } catch { return; }
    switch (x.type) {
      case "response.output_audio.delta":
        this.sesCal(x.delta);
        break;
      case "atolyem.hazir":
        this.hazir = true;
        this.deneme = 0;
        this.kareMs = x.kare_ms || 2000;
        this.kalanSn = x.kalan_sn;
        this.kalanT = Date.now();
        this.durum("dinliyor");
        this.kareDongusu();
        break;
      case "response.created":
        this.yanitVar = true;
        this.susturuldu = false;
        if (!this.hocaKonusuyor) this.durum("dusunuyor");
        break;
      case "response.done":
        this.yanitVar = false;
        this.susturuldu = false;
        if (!this.calan.size) this.konusmaBitti(300);
        break;
      case "speech_started":
        if (this.calan.size && D.ayar.kulaklik) this.sesiKes();
        break;
      case "atolyem.arac":
        this.arac(x);
        break;
      case "atolyem.uyari":
        this.uyari(x.kota ? "Ücretsiz sürenin son 30 saniyesi." : "Bağlantı birazdan tazelenecek, ders sürüyor.");
        break;
      case "atolyem.durdu":
        this.durdu(x);
        break;
      default:
        break;
    }
  }
  sesCal(veri) {
    if (this.susturuldu || this.bitti) return;
    const bayt = b64Bayt(veri);
    const n = bayt.length >> 1;
    if (!n) return;
    const tampon = this.ctx.createBuffer(1, n, 24000);
    const kanal = tampon.getChannelData(0);
    const dv = new DataView(bayt.buffer, bayt.byteOffset, n * 2);
    for (let i = 0; i < n; i++) kanal[i] = dv.getInt16(i * 2, true) / 32768;
    const k = this.ctx.createBufferSource();
    k.buffer = tampon;
    k.connect(this.ctx.destination);
    const t = Math.max(this.sonraki, this.ctx.currentTime + 0.08);
    k.start(t);
    this.sonraki = t + tampon.duration;
    this.calan.add(k);
    clearTimeout(this.kuyrukZ);
    if (!this.hocaKonusuyor) {
      this.hocaKonusuyor = true;
      this.durum("konusuyor");
    }
    k.onended = () => {
      this.calan.delete(k);
      if (!this.calan.size) this.konusmaBitti(this.yanitVar ? 2500 : 350);
    };
  }
  konusmaBitti(ms) {
    clearTimeout(this.kuyrukZ);
    this.kuyrukZ = setTimeout(() => {
      if (this.calan.size) return;
      this.hocaKonusuyor = false;
      this.sonKonusma = Date.now();
      if (!this.bitti) this.durum(this.hazir ? "dinliyor" : "baglaniyor");
    }, ms);
  }
  sesiKes() {
    for (const k of this.calan) try { k.stop(); } catch {}
    this.calan.clear();
    this.sonraki = 0;
    this.susturuldu = this.yanitVar;
    this.hocaKonusuyor = false;
    this.durum("dinliyor");
  }
  kare(maks, kalite) {
    const v = $("#kamera");
    if (!v.videoWidth) return null;
    const o = Math.min(1, maks / Math.max(v.videoWidth, v.videoHeight));
    const c = (this.tuval = this.tuval || document.createElement("canvas"));
    c.width = Math.round(v.videoWidth * o);
    c.height = Math.round(v.videoHeight * o);
    c.getContext("2d").drawImage(v, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", kalite).split(",")[1];
  }
  kareDongusu() {
    clearTimeout(this.kareZ);
    const tur = () => {
      if (this.bitti) return;
      const konusuyor = Date.now() - this.sonKonusma < 2500;
      if (this.hazir && !document.hidden && !this.yakinda) {
        const k = this.kare(640, 0.6);
        if (k) this.gonder({ type: "kare", d: k });
      }
      this.kareZ = setTimeout(tur, konusuyor ? Math.min(1000, this.kareMs) : this.kareMs);
    };
    tur();
  }
  async yakindanBak() {
    if (this.yakinda || !this.hazir) return;
    this.yakinda = true;
    const k = $("#yakin-katman");
    const g = $("#yakin-geri-sayim");
    // Geri sayım sırasında not kartı gizlenir; görünen not ve bu arada gelen yeni not sonra gösterilir.
    const nk = $("#not-kart");
    this.bekleyenNot = nk.hidden ? null : nk.textContent;
    clearTimeout(this.notZ);
    nk.hidden = true;
    k.hidden = false;
    for (let i = 3; i > 0; i--) {
      g.textContent = i;
      await bekle(800);
    }
    g.textContent = "📸";
    const foto = this.kare(1280, 0.85);
    k.classList.add("flas");
    await bekle(350);
    k.classList.remove("flas");
    k.hidden = true;
    this.yakinda = false;
    if (this.bekleyenNot) this.notCiz(this.bekleyenNot);
    this.bekleyenNot = null;
    if (foto) this.gonder({ type: "yakin", d: foto });
  }
  arac(x) {
    if (x.ad === "adim") this.adimaGec(x.n, true);
    else if (x.ad === "yaz") this.notGoster(x.metin);
    else if (x.ad === "yakin") this.yakindanBak();
    else if (x.ad === "sayac") {
      if (x.sira != null) this.sayac.sira = x.sira;
      if (x.ilmek != null) this.sayac.ilmek = x.ilmek;
      this.sayacYaz();
    } else if (x.ad === "proje_bitti") {
      this.proje.adimlar.forEach((_, i) => this.il.tamam.includes(i) || this.il.tamam.push(i));
      kaydet();
      this.notGoster("🎉 Proje tamamlandı!");
    }
  }
  adimaGec(n, hocadan) {
    const il = this.il;
    const eski = il.adim;
    const son = this.proje.adimlar.length - 1;
    const istenen = n;
    n = Math.max(0, Math.min(son, n));
    // Hoca adımı onayladığında ya da kullanıcı ileri geçtiğinde eski adım tamam sayılır.
    if ((hocadan || istenen > eski) && !il.tamam.includes(eski)) il.tamam.push(eski);
    il.adim = n;
    kaydet();
    this.adimYaz();
    if (!hocadan && istenen > son) {
      this.notGoster("✓ Son adım tamam");
      return;
    }
    if (hocadan) {
      // Hoca az önce ekrana bir not yazdıysa (ör. "12 zincir ✓") onu silmeden altına ekle.
      const ek = `✓ ${eski + 1}. adım tamam`;
      const k = $("#not-kart");
      this.notGoster(!k.hidden && Date.now() - (this.notT || 0) < 4000 ? `${k.textContent}\n${ek}` : ek);
      try { navigator.vibrate && navigator.vibrate(60); } catch {}
    } else this.gonder({ type: "adim", n });
  }
  notGoster(metin) {
    SON_NOTLAR.push({ t: Date.now(), adim: this.il ? this.il.adim : null, metin: String(metin).slice(0, 300) });
    if (SON_NOTLAR.length > 10) SON_NOTLAR.shift();
    this.notCiz(metin);
  }
  notCiz(metin) {
    // Yakından bakma geri sayımı sürerken not, sayının üstüne binmesin diye sonra gösterilir.
    if (this.yakinda) {
      this.bekleyenNot = metin;
      return;
    }
    const k = $("#not-kart");
    k.textContent = metin;
    k.hidden = false;
    this.notT = Date.now();
    clearTimeout(this.notZ);
    this.notZ = setTimeout(() => (k.hidden = true), 30000);
  }
  uyari(metin) {
    const b = $("#uyari-bant");
    b.textContent = metin;
    b.hidden = false;
    clearTimeout(this.uyariZ);
    this.uyariZ = setTimeout(() => (b.hidden = true), 8000);
  }
  saniye() {
    const kalan = this.kalanSn - (Date.now() - this.kalanT) / 1000;
    alanYaz("kalan-sure", saat(kalan));
    // 3 dakika ses yoksa ders duraklar (boşuna süre harcanmasın).
    const sessiz = Date.now() - this.sonKonusma;
    if (!this.hocaKonusuyor && sessiz > 180000 && !this.sessizUyari) {
      this.sessizUyari = true;
      this.uyari("Sessiz kaldın. Bir şey söylemezsen ders 30 saniye içinde duraklayacak.");
    }
    if (this.sessizUyari && sessiz < 5000) this.sessizUyari = false;
    if (!this.hocaKonusuyor && sessiz > 210000) this.bitir("Uzun süre sessiz kaldığın için dersi duraklattım. Hazır olunca devam et.", "sessiz");
  }
  durdu(x) {
    const kod = x.kod || "";
    if (kod === "yenile") {
      setTimeout(() => !this.bitti && this.baglan(true), 300);
      return;
    }
    if (kod.startsWith("yukari") || kod === "sunucu" || kod === "acik_oturum") {
      this.kopukluk();
      return;
    }
    if (kod === "istemci_bitirdi" || kod === "istemci_kapatti") return;
    this.bitir(x.neden || "Ders bitti.", kod);
  }
  kopukluk() {
    if (this.bitti) return;
    this.hazir = false;
    if (this.deneme >= 3) {
      this.bitir("Bağlantı kurulamadı. İnternetini kontrol edip tekrar dene.", "baglanti");
      return;
    }
    this.deneme++;
    this.durum("baglaniyor");
    setTimeout(() => !this.bitti && this.baglan(true), 1200 * this.deneme);
  }
  async uyanikTut() {
    try { if (navigator.wakeLock) this.kilit = await navigator.wakeLock.request("screen"); } catch {}
  }
  bitir(neden, kod) {
    if (this.bitti) return;
    this.bitti = true;
    this.zaman.forEach(clearInterval);
    clearTimeout(this.kareZ);
    clearTimeout(this.kuyrukZ);
    try { this.gonder({ type: "bitir" }); } catch {}
    try { this.ws && this.ws.close(); } catch {}
    for (const k of this.calan) try { k.stop(); } catch {}
    try { this.akis && this.akis.getTracks().forEach((t) => t.stop()); } catch {}
    try { this.ctx && this.ctx.close(); } catch {}
    try { this.kilit && this.kilit.release(); } catch {}
    $("#kamera").srcObject = null;
    $("#adim-panel").hidden = true;
    DERS = null;
    const sure = Math.round((Date.now() - this.basla) / 60000);
    const tamam = this.il.tamam.length;
    const bitti = tamam >= this.proje.adimlar.length && this.proje.id !== "serbest";
    alanYaz("ozet-simge", kod === "kota" ? "⏳" : bitti ? "🎉" : "🧶");
    alanYaz("ozet-baslik", kod === "kota" ? kotaBasligi() : bitti ? "Tebrikler, proje bitti!" : neden && kod !== "kullanici" ? "Ders durdu" : "Güzel çalıştın!");
    alanYaz(
      "ozet-metin",
      kod === "kullanici" || !neden
        ? `${sure || 1} dakika çalıştın.${this.proje.id !== "serbest" ? ` ${tamam}/${this.proje.adimlar.length} adım tamam.` : ""} İlerlemen kaydedildi.`
        : neden
    );
    $("#ozet-devam").hidden = kod === "kota" || kod === "gunluk_tavan" || kod === "ip_tavan" || kod === "anahtar_yok";
    $("#ozet-abonelik").hidden = !(kod === "kota" && satisMumkun() && !aboneMi());
    if (kod === "kota" && satisMumkun() && !aboneMi()) alanYaz("ozet-metin", "Canlı ders için ücretsiz süren bitti. Devam etmek için bir abonelik seçebilirsin.");
    goster("ozet");
    setTimeout(durumYenile, 1500);
  }
}

function dersBaslat(p) {
  if (DERS) return;
  if (DURUM.kalan_sn != null && DURUM.kalan_sn < 15) {
    alanYaz("ozet-simge", "⏳");
    alanYaz("ozet-baslik", kotaBasligi());
    alanYaz("ozet-metin", kotaMetni());
    $("#ozet-devam").hidden = true;
    $("#ozet-abonelik").hidden = !(satisMumkun() && !aboneMi());
    goster("ozet");
    return;
  }
  DERS = new Ders(p);
  DERS.baslat();
}

// ---------- abonelik ----------
// Mağaza uygulamasında RevenueCat ile satın alma. Sunucu satışı açmadıkça (DURUM.satis) hiçbir şey görünmez;
// web sürümünde satın alma yoktur. Plan ve dakikalar sunucuda tutulur (RevenueCat bildirimi cihaz kimliğiyle gelir).
const RC = () => window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Purchases;
let RC_HAZIR = null;
let PAKETLER = [];
let SECILI_PAKET = null;
const aboneMi = () => !!DURUM.plan && DURUM.plan !== "ucretsiz";
const satisMumkun = () => !!(DURUM.satis && PLATFORM !== "web" && RC() && DURUM.rc && DURUM.rc[PLATFORM]);
const tarihYaz = (ms) => new Date(ms).toLocaleDateString("tr-TR", { day: "numeric", month: "long" });
function planAdi(plan) {
  return plan === "usta" ? "Usta" : plan === "hoca" ? "Hoca" : "Ücretsiz";
}
function kotaBasligi() {
  return aboneMi() ? "Bu ayki süren doldu" : "Ücretsiz süren doldu";
}
function kotaMetni() {
  if (aboneMi()) return `Bu ayki canlı ders süren bitti.${DURUM.yenilenme ? " " + tarihYaz(DURUM.yenilenme) + " günü yenilenir." : ""}`;
  if (DURUM.donem === "ay") return "Bu ayki ücretsiz canlı ders süren bitti. Yeni ayda yenilenir.";
  if (DURUM.donem === "gun") return "Bugünkü ücretsiz canlı ders süren bitti. Yarın yenilenir.";
  if (satisMumkun()) return "Canlı ders için ücretsiz süren bitti. Devam etmek için bir abonelik seçebilirsin.";
  return "Canlı ders için ücretsiz süren bitti. Abonelik seçenekleri yakında bu ekranda olacak.";
}
function paketBilgi(p) {
  const id = ((p.product && p.product.identifier) || p.identifier || "").toLowerCase();
  const yillik = p.packageType === "ANNUAL" || id.includes("yillik") || (p.product && p.product.subscriptionPeriod === "P1Y");
  const usta = id.includes("usta");
  const dkAy = (DURUM.planlar && (usta ? DURUM.planlar.usta_dk : DURUM.planlar.hoca_dk)) || (usta ? 120 : 60);
  return { ad: usta ? "Usta" : yillik ? "Hoca yıllık" : "Hoca", dkAy, yillik, sira: usta ? 2 : yillik ? 3 : 1 };
}
function abonelikDurum(metin) {
  alanYaz("abonelik-durum", metin || "");
}
function yasalMetin() {
  const ios = PLATFORM === "ios";
  return `Ödeme, satın almayı onayladığında ${ios ? "Apple Kimliği" : "Google Play"} hesabından alınır. Abonelik, dönem bitmeden en az 24 saat önce iptal edilmezse aynı ücretle kendiliğinden yenilenir. Yönetme ve iptal ${ios ? "App Store" : "Google Play"} abonelik ayarlarındadır. Kullanılmayan dakikalar sonraki aya geçmez.`;
}
async function rcHazirla() {
  if (!satisMumkun()) return false;
  if (!RC_HAZIR) {
    RC_HAZIR = RC()
      .configure({ apiKey: DURUM.rc[PLATFORM], appUserID: D.cihaz })
      .then(() => true)
      .catch(() => {
        RC_HAZIR = null;
        return false;
      });
  }
  return RC_HAZIR;
}
function paketSec(p) {
  SECILI_PAKET = p;
  $$(".plan-kart").forEach((k) => k.setAttribute("aria-checked", String(k._paket === p)));
  $("#abone-ol").disabled = !p;
}
async function abonelikAc() {
  goster("abonelik");
  const liste = $("#plan-listesi");
  liste.textContent = "";
  SECILI_PAKET = null;
  $("#abone-ol").disabled = true;
  $("#abonelik-yonet").hidden = !aboneMi();
  alanYaz("abonelik-yasal", yasalMetin());
  if (aboneMi()) abonelikDurum(`Şu an ${planAdi(DURUM.plan)} abonesisin. Bu ay ${dk(DURUM.kalan_sn || 0)} kaldı.`);
  else abonelikDurum("Planlar yükleniyor…");
  if (!(await rcHazirla())) return abonelikDurum("Abonelik şu an açılamıyor. Biraz sonra tekrar dene.");
  try {
    const o = await RC().getOfferings();
    PAKETLER = ((o && o.current && o.current.availablePackages) || []).slice().sort((a, b) => paketBilgi(a).sira - paketBilgi(b).sira);
  } catch {
    PAKETLER = [];
  }
  if (!PAKETLER.length) return abonelikDurum("Planlar şu an yüklenemedi. Bağlantını kontrol edip tekrar dene.");
  if (!aboneMi()) abonelikDurum("");
  for (const p of PAKETLER) {
    const b = paketBilgi(p);
    const k = document.createElement("button");
    k.className = "plan-kart";
    k.setAttribute("role", "radio");
    k._paket = p;
    const ad = document.createElement("b");
    ad.textContent = b.ad;
    if (b.yillik) {
      const r = document.createElement("span");
      r.className = "plan-rozet";
      r.textContent = "En uygun";
      ad.append(r);
    }
    const fiyat = document.createElement("span");
    fiyat.className = "plan-fiyat";
    fiyat.textContent = `${p.product.priceString}${b.yillik ? "/yıl" : "/ay"}`;
    const not = document.createElement("small");
    not.textContent = `Ayda ${b.dkAy} dk canlı ders. ${b.yillik ? `12 ay${p.product.pricePerMonthString ? `, aylık ${p.product.pricePerMonthString}'ye gelir` : ""}` : "1 ay"}, iptal edilmezse yenilenir.`;
    k.append(ad, fiyat, not);
    k.onclick = () => paketSec(p);
    liste.append(k);
  }
  paketSec(PAKETLER[0]);
}
async function planBekle() {
  // Mağaza onayından sonra sunucu planı RevenueCat'ten okur; kayıt RevenueCat'e birkaç saniyede düşer.
  for (let i = 0; i < 12; i++) {
    await durumYenile(true);
    if (aboneMi()) {
      bildir(`${planAdi(DURUM.plan)} aboneliğin etkin. İyi çalışmalar!`);
      goster("projeler");
      return true;
    }
    await bekle(2500);
  }
  abonelikDurum("Ödemen alındı, abonelik birkaç dakika içinde görünür. Görünmezse Satın alımları geri yükle'ye dokun.");
  return false;
}
async function aboneOl() {
  if (!SECILI_PAKET) return;
  const d = $("#abone-ol");
  d.disabled = true;
  abonelikDurum("Mağaza açılıyor…");
  try {
    await RC().purchasePackage({ aPackage: SECILI_PAKET });
    abonelikDurum("Abonelik etkinleşiyor…");
    await planBekle();
  } catch (e) {
    abonelikDurum(e && (e.userCancelled || e.code === "1") ? "" : "Satın alma tamamlanamadı. Ödeme alınmadıysa tekrar deneyebilirsin.");
  } finally {
    d.disabled = !SECILI_PAKET;
  }
}
async function geriYukle() {
  if (!(await rcHazirla())) return abonelikDurum("Abonelik şu an açılamıyor. Biraz sonra tekrar dene.");
  abonelikDurum("Satın alımların aranıyor…");
  try {
    const r = await RC().restorePurchases();
    const aktif = r && r.customerInfo && r.customerInfo.entitlements && Object.keys(r.customerInfo.entitlements.active || {}).length;
    if (!aktif) return abonelikDurum("Bu mağaza hesabında etkin bir Atölyem aboneliği bulunamadı.");
    abonelikDurum("Abonelik bulundu, etkinleşiyor…");
    await planBekle();
  } catch {
    abonelikDurum("Geri yükleme şu an yapılamadı. Biraz sonra tekrar dene.");
  }
}
async function abonelikYonet() {
  let adres = PLATFORM === "ios" ? "https://apps.apple.com/account/subscriptions" : "https://play.google.com/store/account/subscriptions";
  try {
    if (await rcHazirla()) {
      const r = await RC().getCustomerInfo();
      if (r && r.customerInfo && r.customerInfo.managementURL) adres = r.customerInfo.managementURL;
    }
  } catch {}
  window.open(adres, "_blank", "noopener");
}

// ---------- olaylar ----------
function bagla() {
  document.addEventListener("click", (e) => {
    const git = e.target.closest("[data-git]");
    if (git) return goster(git.dataset.git);
    const ac = e.target.closest("[data-ac]");
    if (ac) return ($("#" + ac.dataset.ac).hidden = false);
    const kapat = e.target.closest("[data-kapat]");
    if (kapat) return ($("#" + kapat.dataset.kapat).hidden = true);
    const dis = e.target.closest("a[data-dis]");
    if (dis) {
      e.preventDefault();
      window.open("https://" + SUNUCU + "/" + dis.getAttribute("href").replace(".html", ""), "_blank", "noopener");
    }
  });
  $("#abonelik-ac").onclick = abonelikAc;
  $("#ozet-abonelik").onclick = abonelikAc;
  $("#ayar-abonelik").onclick = () => { $("#ayarlar").hidden = true; abonelikAc(); };
  $("#abone-ol").onclick = aboneOl;
  $("#geri-yukle").onclick = geriYukle;
  $("#abonelik-yonet").onclick = abonelikYonet;
  // Alttan açılan paneller: boş alana dokununca kapanır.
  $$(".perde").forEach((perde) => perde.addEventListener("click", (e) => {
    if (e.target === perde) perde.hidden = true;
  }));
  // Hocayı bildir: Google Play yapay zekâ içerik kuralı (uygulama içinden bildirim).
  $$('input[name="bildir-neden"]').forEach((r) => (r.onchange = () => ($("#bildir-gonder").disabled = false)));
  $("#bildir-gonder").onclick = async (e) => {
    const neden = ($('input[name="bildir-neden"]:checked') || {}).value;
    if (!neden) return;
    e.currentTarget.disabled = true;
    const govde = { cihaz: D.cihaz, neden, not: $("#bildir-not").value.slice(0, 500), proje: SECILI ? SECILI.id : null, adim: DERS && DERS.il ? DERS.il.adim : null, ders_suruyor: !!DERS, notlar: SON_NOTLAR.slice(-8), platform: PLATFORM, surum: SURUM };
    let ok = false;
    try {
      const r = await fetch(API + "/api/bildir", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(govde) });
      ok = r.ok;
    } catch {}
    $("#bildir-panel").hidden = true;
    $("#ayarlar").hidden = true;
    $("#bildir-not").value = "";
    $$('input[name="bildir-neden"]').forEach((r) => (r.checked = false));
    bildir(ok ? "Teşekkürler, bildirimin bize ulaştı." : "Gönderilemedi. info@vardan.systems adresine yazabilirsin.", 5000);
  };
  const onayKontrol = () => {
    const tamam = $("#onay-aktarim").checked && $("#onay-yas").checked;
    $("#onay-dugme").disabled = !tamam;
    $("#onay-ipucu").hidden = tamam;
    // Küçük ekranda düğme kutuların altında kalabilir; iki kutu da işaretlenince görünür yere kaydır.
    if (tamam) $("#onay-dugme").parentElement.scrollIntoView({ block: "nearest", behavior: "smooth" });
  };
  $("#onay-aktarim").onchange = onayKontrol;
  $("#onay-yas").onchange = onayKontrol;
  $("#onay-dugme").onclick = () => {
    D.onay = { t: Date.now(), surum: 1 };
    kaydet();
    goster("projeler");
  };
  $("#canli-basla").onclick = () => SECILI && dersBaslat(SECILI);
  $("#ilerleme-sifirla").onclick = () => {
    D.ilerleme[SECILI.id] = { adim: 0, tamam: [] };
    kaydet();
    projeAc(SECILI);
  };
  $("#ozet-devam").onclick = () => SECILI && dersBaslat(SECILI);
  $("#bitir").onclick = () => DERS && DERS.bitir(null, "kullanici");
  $("#durum-pill").onclick = () => DERS && DERS.hocaKonusuyor && DERS.sesiKes();
  $("#yakin-dugme").onclick = () => DERS && DERS.yakindanBak();
  $("#kamera-cevir").onclick = () => DERS && DERS.kameraCevir();
  const adimGit = (fark) => {
    if (!DERS) return;
    DERS.adimaGec(DERS.il.adim + fark, false);
    $("#adim-panel").hidden = true;
  };
  $("#adim-ileri").onclick = () => adimGit(1);
  $("#adim-geri").onclick = () => adimGit(-1);
  $("#hemen-basla").onclick = serbestBaslat;
  $("#mikrofon").onclick = (e) => {
    if (!DERS) return;
    DERS.mikrofonAcik = !DERS.mikrofonAcik;
    const d = e.currentTarget;
    d.classList.toggle("kapali", !DERS.mikrofonAcik);
    d.setAttribute("aria-label", DERS.mikrofonAcik ? "Mikrofonu kapat" : "Mikrofonu aç");
    d.querySelector("small").textContent = DERS.mikrofonAcik ? "Mikrofon" : "Kapalı";
    if (["dinliyor", "sessiz"].includes($("#durum-pill").dataset.durum)) DERS.durum("dinliyor");
  };
  $("#ayar-kamera").value = D.ayar.kamera;
  $("#ayar-kamera").onchange = (e) => {
    D.ayar.kamera = e.target.value;
    kaydet();
  };
  $("#ayar-kulaklik").checked = !!D.ayar.kulaklik;
  $("#ayar-kulaklik").onchange = (e) => {
    D.ayar.kulaklik = e.target.checked;
    kaydet();
  };
  let silOnay = 0;
  $("#verileri-sil").onclick = async (e) => {
    const d = e.currentTarget;
    if (Date.now() - silOnay > 4000) {
      silOnay = Date.now();
      d.textContent = "Silmek için tekrar dokun";
      setTimeout(() => (d.textContent = "Verilerimi sil"), 4000);
      return;
    }
    try {
      await fetch(API + "/api/sil", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ cihaz: D.cihaz }) });
    } catch {}
    D = { cihaz: D.cihaz, ilerleme: {}, ayar: { kamera: "user", kulaklik: false } };
    kaydet();
    $("#ayarlar").hidden = true;
    bildir("Ders geçmişin ve ilerlemen silindi.");
    goster("karsilama");
  };
  document.addEventListener("visibilitychange", () => {
    if (!DERS) return;
    if (document.hidden) {
      DERS.gizliZ = setTimeout(() => DERS && document.hidden && DERS.bitir("Uygulamadan çıktığın için dersi duraklattım.", "arka_plan"), 45000);
    } else {
      clearTimeout(DERS.gizliZ);
      DERS.uyanikTut();
    }
  });
}

// Android geri tuşu: önce açık paneli kapatır, derste dersi bitirip özete geçer, alt ekranlardan ana sayfaya döner;
// ana sayfada uygulamayı arka plana alır. (Dinleyici yokken Android geri tuşu uygulamayı kapatıp dersi kesiyordu.)
function geriTusu() {
  const AppP = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App;
  if (!AppP || !AppP.addListener) return;
  Promise.resolve()
    .then(() =>
      AppP.addListener("backButton", () => {
        const perde = $$(".perde").find((x) => !x.hidden);
        if (perde) return (perde.hidden = true);
        if (DERS) return DERS.bitir(null, "kullanici");
        const ekran = ($(".ekran:not([hidden])") || {}).id;
        if (ekran === "ekran-izin") return goster("karsilama");
        if (ekran === "ekran-proje" || ekran === "ekran-ozet") return goster("projeler");
        Promise.resolve().then(() => AppP.minimizeApp()).catch(() => {});
      })
    )
    .catch(() => {});
}

// Mağaza aboneliği etkin ama sunucu henüz bilmiyorsa (yenilenme bildirimi gecikti) sunucuya yeniden okutur.
async function abonelikTazele() {
  if (aboneMi() || !(await rcHazirla())) return;
  try {
    const r = await RC().getCustomerInfo();
    if (Object.keys((r && r.customerInfo && r.customerInfo.entitlements && r.customerInfo.entitlements.active) || {}).length) await durumYenile(true);
  } catch {}
}

async function basla() {
  alanYaz("surum", SURUM);
  bagla();
  geriTusu();
  await Promise.all([projeleriYukle(), durumYenile()]);
  goster(D.onay ? "projeler" : "karsilama");
  abonelikTazele();
}
basla();
