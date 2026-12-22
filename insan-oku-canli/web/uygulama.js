// İnsan Oku canlı beden dili hocası: deneme sayfası.
// Aynı kod sonra İnsan Oku uygulamasının web katmanına girer (uygulamada sunucu adresi tam yazılır).
"use strict";
const SURUM = "0.4.3";
const SUNUCU = "canli.insanoku.com";
// İnsan Oku uygulamasında (Capacitor) sayfa uygulamanın yerel kökeninden açılır: sunucu adresi tam yazılır.
const KABUK = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
const AYNI = !KABUK && (location.hostname === SUNUCU || location.hostname === "127.0.0.1" || location.hostname === "localhost");
const API = AYNI ? "" : "https://" + SUNUCU;
const WS = AYNI ? (location.protocol === "https:" ? "wss://" : "ws://") + location.host : "wss://" + SUNUCU;
const PLATFORM = (window.Capacitor && window.Capacitor.getPlatform && window.Capacitor.getPlatform()) || "web";
const IZIN_SURUM = 3; // izin metni değişirse artırılır, kullanıcı yeniden onaylar (3: hafıza sorusu, web 0.4.0)
const YARIM_MS = 28 * 60000; // sunucu yarım kalan provanın izini 30 dk tutar
const Q0 = new URLSearchParams(location.search);
// Uygulama modu: erişim kodu yok; kalan dakikalar cihaz ve üyelik kimliğiyle sunucudan okunur (sitede ?uygulama=1 ile denenir).
const UYGULAMA = KABUK || Q0.get("uygulama") === "1";
// İnsan Oku ana sayfası. Uygulama "donus" ile başka bir göreli adres verebilir (ör. ../index.html?acilis=0, kodlanmış);
// başka bir siteye (//alan, şema) gidilemez.
const DONUS_GELEN = Q0.get("donus") || "";
const DONUS = /^(?!\/\/)[\w./?=&#-]{1,120}$/.test(DONUS_GELEN) ? DONUS_GELEN : "../index.html";
const donusAdresi = (hash) => DONUS.split("#")[0] + "#" + hash;
const HAK_KODLARI = new Set(["hak_yok", "ucretsiz_tavan", "ag_tavan", "kota"]);
const YENIDEN_MS = [1200, 2400, 3600, 6000, 10000, 15000]; // başlamış provada kopan bağlantı; hiç açılmayan provada ilk üçü
const ACILMA_MS = 10000; // bu sürede açılmayan bağlantı bırakılır
const UYKU_MS = 8000; // saniye sayacı bu kadar işlemediyse telefon sayfayı uyutmuştur
const KESINTI_MS = 8000; // ses bu kadar kesik kalırsa prova kapanır
const UYE_BICIM = /^[A-Za-z0-9._:-]{8,100}$/;
const enc = encodeURIComponent;
// 365 gün → "12 ay" / "12 months"; ay tutmayan süre gün olarak yazılır.
const sureYazi = (gun, dil) => {
  const ay = Math.round(gun / 30.4);
  if (gun >= 28 && Math.abs(ay * 30.4 - gun) <= 6) return dil === "tr" ? `${ay} ay` : `${ay} month${ay === 1 ? "" : "s"}`;
  return dil === "tr" ? `${gun} gün` : `${gun} day${gun === 1 ? "" : "s"}`;
};

const $ = (s, k = document) => k.querySelector(s);
const $$ = (s, k = document) => [...k.querySelectorAll(s)];
const bekle = (ms) => new Promise((c) => setTimeout(c, ms));

const M = {
  tr: {
    marka: "İnsan Oku",
    dil_dugme: "English",
    deneme_rozet: "Kapalı deneme",
    baslik: "Beden Dili Koçu",
    alt: "Kameranı aç ve prova yap. Koç duruşuna, bakışına ve ellerine bakıp sesli ipucu verir.",
    kod_baslik: "Erişim kodu",
    kod_yer: "Örnek: AB12CD",
    kod_dugme: "Devam",
    kod_bos: "Sana verilen erişim kodunu yaz.",
    kalan_hak: (dk) => `Kalan hakkın ${dk} dk`,
    plan_ucretsiz: "Ücretsiz deneme",
    plan_pro: "Pro",
    plan_ultra: "Ultra",
    plan_ek: "Ek dakika",
    hak_baslik: "Beden Dili Koçu dakikan bitti",
    hak_bos: "Ek dakika alarak provaya hemen devam edebilir ya da Pro veya Ultra üyelikle her ay yeni dakika kazanabilirsin.",
    hak_satissiz: "Bu bölümde ek dakika henüz yok. Açıldığında bu ekranda göreceksin.",
    tavan_satissiz: "Ücretsiz denemeler bugünlük doldu. Yarın tekrar dene.",
    ek_dugme: (dk) => `${dk} dakika ekle`,
    // gun: sunucudaki ek paket geçerliliği (0 = süresiz; yoksa süre yazılmaz)
    ek_aciklama: (gun) => `Tek seferlik alım. ${gun === 0 ? "Süresi dolmaz; " : gun > 0 ? `${sureYazi(gun, "tr")} geçerli; ` : ""}önce aylık dakikaların kullanılır.`,
    ek_yakinda: "Ek dakika satışı çok yakında açılıyor.",
    uyelik_dugme: "Pro ve Ultra üyeliğe bak",
    donus_dugme: "İnsan Oku'ya dön",
    alim_bekle: "Satın alma doğrulanıyor…",
    senaryo_baslik: "Neyi prova edeceksin?",
    basla: "Provayı başlat",
    gizlilik: "Gizlilik bilgisi",
    izin_baslik: "Başlamadan önce",
    izin_1: "Prova sırasında telefonunun ön kamerası ve mikrofonu açık olur.",
    izin_2: "Koçun seni görüp yanıt verebilmesi için iki saniyede bir kamera karesi ve sesin, yapay zekâ hizmetini sağlayan Google'a (Gemini) OpenRouter üzerinden aktarılır. Bu iki şirket ABD'dedir.",
    izin_3: "İnsan Oku görüntünü ve sesini kaydetmez, yüz ya da ses izi çıkarmaz, seni tanımak için kullanmaz. Prova süresi gibi kullanım bilgisi tutulur; karnen yalnız aşağıda izin verirsen saklanır.",
    izin_4: "Koç yapay zekâdır ve yanılabilir. Yalnız görünen davranışı yorumlar; duygu, niyet ya da yalan tespiti yapmaz.",
    izin_5: "Yüz görüntüsü ve ses bazı ülkelerde ve ABD eyaletlerinde (Illinois, Teksas, Washington gibi) biyometrik veri sayılır. Bunlar yalnız prova sırasında sana anlık ipucu vermek için ve yalnız prova süresince işlenir; satılmaz, kiralanmaz. Ayrıntılar gizlilik bilgisinde.",
    izin_yas: "18 yaşından büyüğüm.",
    izin_riza: "Yüz görüntümün ve sesimin, biyometrik veri sayılabilecek bilgiler dahil, yukarıda yazan amaçla ve süreyle işlenmesine ve yurt dışındaki bu hizmet sağlayıcılara aktarılmasına açık rıza veriyorum.",
    izin_hafiza: "Koç bir sonraki provada seni hatırlasın mı?",
    izin_hafiza_evetse: "Evet dersen karnelerin ve provada söylediğin hedef 180 gün sunucumuzda saklanır (en çok son 10 prova) ve her provanın başında yukarıdaki hizmet sağlayıcılara iletilir.",
    izin_hafiza_hayirsa: "Hayır dersen koç yine çalışır; karnelerin saklanmaz, yarım kalan provaya da dönemezsin.",
    izin_hafiza_genel: "Görüntün ve sesin iki durumda da saklanmaz. Seçimini Gelişimin ekranından istediğin an değiştirip kayıtlarını silebilirsin.",
    izin_hafiza_evet: "Evet, hatırlasın.",
    izin_hafiza_hayir: "Hayır, hatırlamasın.",
    izin_kalan: "Son soru: koç seni hatırlasın mı?",
    izin_dugme: "Kabul et ve başla",
    geri: "Geri",
    gelisim: "Gelişimin",
    gelisim_ritim: "Eskiden yeniye prova sürelerin",
    gelisim_bos: "Henüz karnen yok. Bir provayı Bitir düğmesiyle tamamlayınca karnen burada görünür.",
    gelisim_kapali: "Koçun hafızası kapalı. Açarsan yeni karnelerin burada toplanır.",
    gelisim_sor: "Koçun hafızası henüz açık değil. Açarsan karnelerin burada toplanır ve koç seni hatırlar.",
    gelisim_sira: "Sıradaki alıştırman",
    gelisim_hedef: "Hedefin",
    gelisim_karneler: "Karnelerin",
    gelisim_yok: "Karnelerin şu an açılamadı. İnternetini kontrol edip tekrar dene.",
    gelisim_sayi: (n, dk) => `${n} prova · ${dk} dk`,
    dk: (n) => `${n} dk`,
    gk_sira: (m) => `Sıradaki alıştırman: ${m}`,
    gk_bos: "Provanı bitirince karnen burada durur.",
    gk_dil: "Karnelerin burada duruyor.",
    gk_kapali: "Koçun hafızası kapalı.",
    kayit_meta: (tarih, dk) => `${tarih} · ${dk} dk`,
    bugun: "Bugün",
    dun: "Dün",
    hafiza_baslik: "Koçun hafızası",
    hafiza_anahtar: "Koç beni hatırlasın",
    hafiza_acik: "Karnelerin ve söylediğin hedef 180 gün sunucumuzda saklanır; en çok son 10 prova durur. Görüntün ve sesin saklanmaz.",
    hafiza_kapali: "Kapalıyken karne ve hedef saklanmaz; koç her provaya baştan başlar.",
    hafiza_sil: "Hafızamı sil",
    sil_baslik: "Hafızan silinsin mi?",
    sil_metin: "Karnelerin, hedefin ve yarım kalan provan silinir. Bu geri alınamaz.",
    sil_evet: "Sil",
    kapat_baslik: "Koç seni unutsun mu?",
    kapat_metin: "Hafıza kapanır; karnelerin ve hedefin silinir. Bu geri alınamaz.",
    kapat_evet: "Kapat ve sil",
    hafiza_silindi: "Hafızan silindi.",
    hafiza_kapandi: "Hafıza kapandı, karnelerin silindi.",
    hafiza_acildi: "Hafıza açıldı. Koç bundan sonraki provalarını hatırlar.",
    hafiza_hata: "Şu an olmadı. İnternetini kontrol edip tekrar dene.",
    yarim_baslik: "Yarım kalan provan var",
    yarim_metin: (ad, dk) => `${ad} · ${dk < 1 ? "az önce" : `${dk} dk önce`}`,
    yarim_dugme: "Kaldığın yerden devam et",
    durum: { baglaniyor: "Bağlanıyor…", dinliyor: "Seni dinliyorum", sessiz: "Mikrofon kapalı", konusuyor: "Koç konuşuyor", dusunuyor: "Koç bakıyor…", kapali: "Bağlantı yok" },
    ai_etiket: "Yapay zekâ koç · yanılabilir",
    bildir: "Bildir",
    mik: "Mikrofon",
    kontrol: "Nasıl görünüyorum?",
    bitir: "Bitir",
    karne_hazirlaniyor: "Karnen hazırlanıyor…",
    sure_uyari: "Provanın son 45 saniyesi. Karnen hazırlanıyor.",
    karne_baslik: "Prova karnen",
    iyi: "İyi gidenler",
    gelistir: "Geliştir",
    alistirma: "Bir sonraki prova için",
    karne_not: "Bu karne yapay zekâ koçun gözlemidir; yalnız görünen davranışa dayanır.",
    yeni: "Yeni prova",
    tekrar: "Başa dön",
    mesaj_baslik: "Prova durdu",
    izin_yok: "Kamera ve mikrofon izni olmadan prova başlamaz. Tarayıcı ayarlarından bu siteye kamera ve mikrofon izni verip tekrar dene.",
    izin_yok_uyg: "Kamera ve mikrofon izni olmadan prova başlamaz. Telefonunun Ayarlar bölümünden bu uygulamaya kamera ve mikrofon izni verip tekrar dene.",
    arka_plan_uyg: "Uygulamadan ayrıldın; dakikaların boşa gitmesin diye provayı kapattık.",
    arka_plan: "Sayfadan ayrıldın; süren boşa gitmesin diye provayı kapattık.",
    mesaj_yeniden: "Hazır olunca yeniden başlayabilirsin.",
    mesaj_surer: "Hazır olunca kaldığın yerden devam edebilirsin.",
    baglanti_yok: "Bağlantı kurulamadı. İnternetini kontrol edip tekrar dene.",
    ses_kesildi: "Ses ya da kamera kesildi (arama, alarm ya da başka bir uygulama olabilir). Dakikaların boşa gitmesin diye provayı kapattık.",
    karne_yok: "Bu prova için karne çıkmadı. Biraz daha uzun bir prova dene.",
    sessiz_uyari: "Sessiz kaldın. Bir şey söylemezsen prova 30 saniye içinde duracak.",
    sessiz_bitti: "Uzun süre sessiz kaldığın için provayı durdurdum.",
    bildir_baslik: "Koçu bildir",
    bildir_aciklama: "Koçun söylediği bir şey yanlış, kırıcı ya da uygunsuzsa bize bildir. Koçun son cümleleri bildirimle gönderilir; görüntün ve sesin gönderilmez.",
    bildir_nedenler: ["Yanlış ya da uydurma", "Kırıcı ya da uygunsuz", "Duygu ya da niyet yorumu yaptı", "Diğer"],
    bildir_not: "Not (isteğe bağlı)",
    gonder: "Gönder",
    vazgec: "Vazgeç",
    bildir_tamam: "Teşekkürler, bildirimin alındı.",
    bildir_hata: "Bildirim gönderilemedi.",
    meta: (ad, dk) => `${ad} · ${dk} dk`,
    senaryolar: {
      gorusme: ["İş görüşmesi", "Koç görüşmeci olur, soru sorar; her cevaptan sonra kısa not verir."],
      sunum: ["Sunum", "Bir dakikalık sunum yap; koç sonunda duruşunu ve anlatımını değerlendirir."],
      tanisma: ["İlk tanışma", "Kendini tanıt; koç gülümsemene, bakışına ve duruşuna bakar."],
      zor: ["Zor konuşma", "Zam istemek ya da geri bildirim vermek gibi zor bir konuşmayı prova et."],
      satis: ["Satış ve ikna", "Fikrini 60 saniyede anlat; koç müşteri olur ve itiraz eder."],
      serbest: ["Serbest", "Neyi çalışmak istediğini söyle, koç ona göre yönlendirir."],
    },
  },
  en: {
    marka: "Read Anybody",
    dil_dugme: "Türkçe",
    deneme_rozet: "Private beta",
    baslik: "Body Language Coach",
    alt: "Turn on your camera and practice. The coach watches your posture, eye contact and hands and gives you spoken tips.",
    kod_baslik: "Access code",
    kod_yer: "Example: AB12CD",
    kod_dugme: "Continue",
    kod_bos: "Enter the access code you were given.",
    kalan_hak: (dk) => `${dk} min left`,
    plan_ucretsiz: "Free trial",
    plan_pro: "Pro",
    plan_ultra: "Ultra",
    plan_ek: "Extra minutes",
    hak_baslik: "Your Body Language Coach minutes are used up",
    hak_bos: "Buy extra minutes to keep practicing right away, or get new minutes every month with Pro or Ultra.",
    hak_satissiz: "Extra minutes aren't available here yet. You'll see them on this screen when they are.",
    tavan_satissiz: "Free trials are used up for today. Please try again tomorrow.",
    ek_dugme: (dk) => `Add ${dk} minutes`,
    ek_aciklama: (gun) => `One-time purchase. ${gun === 0 ? "Never expires; " : gun > 0 ? `Valid for ${sureYazi(gun, "en")}; ` : ""}your monthly minutes are used first.`,
    ek_yakinda: "Extra minutes will be available very soon.",
    uyelik_dugme: "See Pro and Ultra",
    donus_dugme: "Back to Read Anybody",
    alim_bekle: "Confirming your purchase…",
    senaryo_baslik: "What will you practice?",
    basla: "Start practice",
    gizlilik: "Privacy information",
    izin_baslik: "Before you start",
    izin_1: "During practice your phone's front camera and microphone are on.",
    izin_2: "So the coach can see you and reply, a camera frame every two seconds and your voice are sent to Google (Gemini), the AI provider, through OpenRouter. Both companies are in the USA.",
    izin_3: "We don't record your video or voice, don't create face or voice prints, and don't use them to identify you. Usage details such as session length are kept; your reports are saved only if you allow it below.",
    izin_4: "The coach is an AI and can be wrong. It only comments on visible behavior; it does not detect emotions, intentions or lies.",
    izin_5: "In some countries and US states (such as Illinois, Texas and Washington), face images and voice count as biometric data. They are processed only to give you live tips during practice and only while it lasts; they are never sold or leased. Details are in the privacy notice.",
    izin_yas: "I am 18 or older.",
    izin_riza: "I explicitly consent to my face image and voice, including information that may count as biometric data, being processed for the purpose and period described above and sent to these providers.",
    izin_hafiza: "Should the coach remember you next time?",
    izin_hafiza_evetse: "If you say yes, your reports and any goal you mention during practice are kept on our server for 180 days (the last 10 practices at most) and sent to the providers above at the start of each practice.",
    izin_hafiza_hayirsa: "If you say no, the coach still works; your reports aren't saved and you can't return to an unfinished practice.",
    izin_hafiza_genel: "Your video and voice are not saved either way. You can change your choice and delete your records from the Your progress screen at any time.",
    izin_hafiza_evet: "Yes, remember me.",
    izin_hafiza_hayir: "No, don't remember me.",
    izin_kalan: "One last question: should the coach remember you?",
    izin_dugme: "Accept and start",
    geri: "Back",
    gelisim: "Your progress",
    gelisim_ritim: "Practice time, oldest to newest",
    gelisim_bos: "No reports yet. Complete a practice with the Finish button and your report will appear here.",
    gelisim_kapali: "The coach's memory is off. Turn it on and your new reports will collect here.",
    gelisim_sor: "The coach's memory isn't on yet. Turn it on to collect your reports here and have the coach remember you.",
    gelisim_sira: "Your next exercise",
    gelisim_hedef: "Your goal",
    gelisim_karneler: "Your reports",
    gelisim_yok: "Couldn't open your reports right now. Check your internet and try again.",
    gelisim_sayi: (n, dk) => `${n} practice${n === 1 ? "" : "s"} · ${dk} min`,
    dk: (n) => `${n} min`,
    gk_sira: (m) => `Your next exercise: ${m}`,
    gk_bos: "Finish a practice and your report stays here.",
    gk_dil: "Your reports are kept here.",
    gk_kapali: "The coach's memory is off.",
    kayit_meta: (tarih, dk) => `${tarih} · ${dk} min`,
    bugun: "Today",
    dun: "Yesterday",
    hafiza_baslik: "The coach's memory",
    hafiza_anahtar: "Let the coach remember me",
    hafiza_acik: "Your reports and any goal you mention are kept on our server for 180 days; the last 10 practices at most. Your video and voice are not saved.",
    hafiza_kapali: "While this is off, no report or goal is saved and the coach starts fresh every time.",
    hafiza_sil: "Delete my memory",
    sil_baslik: "Delete the coach's memory?",
    sil_metin: "Your reports, your goal and any unfinished practice will be deleted. This can't be undone.",
    sil_evet: "Delete",
    kapat_baslik: "Should the coach forget you?",
    kapat_metin: "Memory turns off, and your reports and goal are deleted. This can't be undone.",
    kapat_evet: "Turn off and delete",
    hafiza_silindi: "The coach's memory was deleted.",
    hafiza_kapandi: "Memory is off and your reports were deleted.",
    hafiza_acildi: "Memory is on. The coach will remember your practices from now on.",
    hafiza_hata: "That didn't work. Check your internet and try again.",
    yarim_baslik: "You have an unfinished practice",
    yarim_metin: (ad, dk) => `${ad} · ${dk < 1 ? "just now" : `${dk} min ago`}`,
    yarim_dugme: "Continue where you left off",
    durum: { baglaniyor: "Connecting…", dinliyor: "Listening", sessiz: "Mic off", konusuyor: "Coach speaking", dusunuyor: "Coach is looking…", kapali: "No connection" },
    ai_etiket: "AI coach · can be wrong",
    bildir: "Report",
    mik: "Microphone",
    kontrol: "How do I look?",
    bitir: "Finish",
    karne_hazirlaniyor: "Preparing your report…",
    sure_uyari: "Last 45 seconds of this practice. Preparing your report.",
    karne_baslik: "Your practice report",
    iyi: "What went well",
    gelistir: "To improve",
    alistirma: "For your next practice",
    karne_not: "This report is the AI coach's observation and is based only on visible behavior.",
    yeni: "New practice",
    tekrar: "Back to start",
    mesaj_baslik: "Practice stopped",
    izin_yok: "Practice can't start without camera and microphone access. Allow both for this site in your browser settings and try again.",
    izin_yok_uyg: "Practice can't start without camera and microphone access. Allow both for this app in your phone's Settings and try again.",
    arka_plan_uyg: "You left the app, so we closed the practice to save your minutes.",
    arka_plan: "You left the page, so we closed the practice to save your time.",
    mesaj_yeniden: "Start again whenever you're ready.",
    mesaj_surer: "When you're ready, continue where you left off.",
    baglanti_yok: "Couldn't connect. Check your internet and try again.",
    ses_kesildi: "The sound or camera was cut off (maybe a call, an alarm or another app), so we closed the practice to save your minutes.",
    karne_yok: "No report for this practice. Try a slightly longer one.",
    sessiz_uyari: "You've been quiet. If you don't say something, practice stops in 30 seconds.",
    sessiz_bitti: "I stopped the practice because you were quiet for a long time.",
    bildir_baslik: "Report the coach",
    bildir_aciklama: "If the coach said something wrong, hurtful or inappropriate, let us know. The coach's last sentences are sent with your report; your video and voice are not.",
    bildir_nedenler: ["Wrong or made up", "Hurtful or inappropriate", "Commented on emotions or intentions", "Other"],
    bildir_not: "Note (optional)",
    gonder: "Send",
    vazgec: "Cancel",
    bildir_tamam: "Thanks, your report was received.",
    bildir_hata: "Couldn't send the report.",
    meta: (ad, dk) => `${ad} · ${dk} min`,
    senaryolar: {
      gorusme: ["Job interview", "The coach plays the interviewer and gives you a quick note after each answer."],
      sunum: ["Presentation", "Give a one-minute talk; the coach reviews your posture and delivery at the end."],
      tanisma: ["Meeting someone new", "Introduce yourself; the coach watches your smile, eye contact and posture."],
      zor: ["Difficult conversation", "Practice a tough talk, like asking for a raise or giving feedback."],
      satis: ["Sales pitch", "Pitch your idea in 60 seconds; the coach plays the customer and pushes back."],
      serbest: ["Free practice", "Say what you want to work on and the coach will guide you."],
    },
  },
};

// ---------- kalıcı durum ----------
function rastgeleId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  return [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
}
let D = {};
try { D = JSON.parse(localStorage.getItem("io-canli") || "{}"); } catch {}
D.cihaz = D.cihaz || rastgeleId();
const kaydet = () => {
  try { localStorage.setItem("io-canli", JSON.stringify(D)); } catch {}
};
{
  const q = new URLSearchParams(location.search);
  if (q.get("k")) D.kod = q.get("k").toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 24);
  // Uygulama sayfayı açarken üyelik kimliğini verir (RevenueCat appUserID); "-" siler.
  if (q.get("uye") === "-") delete D.uye;
  else if (UYE_BICIM.test(q.get("uye") || "")) D.uye = q.get("uye");
  if (q.get("dil")) D.dil = q.get("dil") === "en" ? "en" : "tr";
  if (!D.dil) D.dil = (navigator.language || "tr").toLowerCase().startsWith("tr") ? "tr" : "en";
  if (!D.senaryo) D.senaryo = "gorusme";
  kaydet();
  // Kod adres çubuğunda kalmasın (ekran görüntüsünde görünmesin).
  if (q.get("k") || q.get("dil") || q.get("uye") || q.get("yokla")) history.replaceState(null, "", location.pathname + (UYGULAMA && !KABUK ? "?uygulama=1" : ""));
}
const t = (k) => M[D.dil][k];
let SON_NOTLAR = []; // "Hocayı bildir" için hocanın son sözleri (yalnız bellekte)
let PROVA = null;
let KALAN_SN = null;
let HAK = null; // uygulama modu: son /api/hak yanıtı
let HAFIZA = null; // son /api/hafiza yanıtı: karneler, hafıza açık mı
let HAFIZA_YAZ = null; // izin ekranındaki hafıza seçiminin yazımı; prova bağlanmadan önce kısaca beklenir

// Model ara sıra aracı çağırmak yerine çağrıyı konuşmasının yazısına döküyor: (Ekrana yazalım) ekrana_yaz(metin="…")
// ya da <tool_code> ekrana_yaz(metin="…") </tool_code>. Altyazıda yalnız koçun sözü kalır; yazıya dökülen ipucu, araç
// çağrılmış gibi ekrana düşer. Yazı parça parça geldiği için bitmemiş çağrı, etiket ve yarım araç adı da gösterilmez.
const ARAC_BASI = /(?:\([^()\n]*\)\s*)?(?:print\s*\(\s*)?(?:default_api\.)?\b(?:(ekrana_yaz)|hafiza|karne(?=\s*[({][({\s"']*(?:ozet|iyi|gelistir)))\s*[({]+/;
const KOD_BLOGU = /<((?:tool|code|execute|function)\w*)>([\s\S]*?)(<\/\1>|$)|```(?:\w+\s*\n)?([\s\S]*?)(```|$)/gi;
function aracYazisi(ham) {
  let metin = "";
  let ipucu = "";
  let kalan = String(ham || "").replace(KOD_BLOGU, (_, ad, ic1, son1, ic2, son2) => {
    const ic = ad ? ic1 : ic2;
    // Kapanmamış blokta çağrı bittiyse koç söze dönmüş olabilir: çağrıyı aşağıdaki döngü ayıklar, sözü kalır.
    if (!(ad ? son1 : son2) && /[)}]/.test(ic)) return " " + ic;
    ipucu = aracYazisi(ic).ipucu || ipucu;
    return " ";
  });
  for (let b = kalan.match(ARAC_BASI); b; b = kalan.match(ARAC_BASI)) {
    metin += kalan.slice(0, b.index);
    kalan = kalan.slice(b.index + b[0].length);
    const son = kalan.search(/[)}]/);
    if (son < 0) {
      kalan = "";
      break;
    }
    if (b[1]) ipucu = kalan.slice(0, son).replace(/^[\s"']*metin["']?\s*[:=]\s*/, "").replace(/^["'“]+|["'”\s]+$/g, "").trim().slice(0, 60);
    kalan = kalan.slice(son).replace(/^[)}\s]+/, " ");
  }
  metin = (metin + kalan)
    .replace(/<\/?\w*>|<\/?\w*$|`+/g, " ")
    .replace(/(?:[\w.]*_[\w.]*|\bkarne\s*[({][\w\s"'({]*)$/, "")
    .replace(/\n\s*\([^()\n]*\)?\s*\w*$/, "")
    .replace(/\s+/g, " ")
    .trim();
  return { metin, ipucu };
}

// ---------- ekran ----------
function metinleriYaz() {
  document.documentElement.lang = D.dil;
  document.title = D.dil === "en" ? "Read Anybody · Body Language Coach" : "İnsan Oku · Beden Dili Koçu";
  // Gizlilik bilgisi sunucudadır (uygulamada tam adres); İngilizcede sayfanın İngilizce bölümünden açılır (web 0.3.3).
  $$("[data-gizlilik]").forEach((a) => (a.href = (AYNI ? "gizlilik" : API + "/gizlilik") + (D.dil === "en" ? "#en" : "")));
  $$("[data-m]").forEach((e) => {
    const v = t(e.dataset.m);
    if (typeof v === "string") e.textContent = v;
  });
  $$("[data-m-ph]").forEach((e) => (e.placeholder = t(e.dataset.mPh)));
  $$("[data-m-etiket]").forEach((e) => e.setAttribute("aria-label", t(e.dataset.mEtiket)));
  senaryolariCiz();
  if (UYGULAMA && HAK) {
    hakYaz(HAK);
    if (!$("#ekran-hak").hidden) hakEkrani(HAK);
  } else if (KALAN_SN != null) $("#kalan-hak").textContent = t("kalan_hak")(Math.floor(KALAN_SN / 60));
  const nedenler = $("#bildir-nedenler");
  nedenler.textContent = "";
  t("bildir_nedenler").forEach((n, i) => {
    const l = document.createElement("label");
    const r = document.createElement("input");
    r.type = "radio";
    r.name = "neden";
    r.value = n;
    if (i === 0) r.checked = true;
    const s = document.createElement("span");
    s.textContent = n;
    l.append(r, s);
    nedenler.append(l);
  });
  if (PROVA) PROVA.durum(PROVA.sonDurum || "baglaniyor");
  girisCiz();
  if (!$("#ekran-gelisim").hidden) gelisimCiz();
}
function goster(ad) {
  if (ad === "giris") girisCiz();
  $$(".ekran").forEach((e) => (e.hidden = e.id !== "ekran-" + ad));
  window.scrollTo(0, 0);
}
function bildir(metin, sure = 3500) {
  const b = $("#bildirim");
  b.textContent = metin;
  b.hidden = false;
  clearTimeout(bildir.z);
  bildir.z = setTimeout(() => (b.hidden = true), sure);
}
function senaryolariCiz() {
  const ul = $("#senaryolar");
  ul.textContent = "";
  for (const [id, [ad, aciklama]] of Object.entries(t("senaryolar"))) {
    const li = document.createElement("li");
    const b = document.createElement("button");
    b.type = "button";
    b.className = "senaryo";
    b.dataset.senaryo = id;
    b.setAttribute("aria-pressed", String(D.senaryo === id));
    const s = document.createElement("strong");
    s.textContent = ad;
    const a = document.createElement("span");
    a.textContent = aciklama;
    b.append(s, a, document.createElement("i"));
    b.addEventListener("click", () => {
      D.senaryo = id;
      kaydet();
      $$(".senaryo").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      baslaYaz();
    });
    li.append(b);
    ul.append(li);
  }
}

// ---------- kod ----------
async function kodKontrol(kodHam) {
  const kod = String(kodHam || "").toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 24);
  if (!kod) {
    kodEkrani(null);
    return false;
  }
  try {
    const r = await fetch(`${API}/api/kod?k=${encodeURIComponent(kod)}&dil=${D.dil}`, { cache: "no-store" });
    const j = await r.json();
    if (!j.ok) {
      kodEkrani(j.neden);
      return false;
    }
    D.kod = kod;
    kaydet();
    KALAN_SN = j.kalan_sn;
    $("#kalan-hak").textContent = t("kalan_hak")(Math.floor(j.kalan_sn / 60));
    const h = $("#servis-hata");
    h.hidden = !!j.servis;
    h.textContent = j.servis ? "" : j.neden || "";
    $("#basla").disabled = !j.servis || j.kalan_sn < 20;
    goster("giris");
    return true;
  } catch {
    kodEkrani(t("baglanti_yok"));
    return false;
  }
}
function kodEkrani(hata) {
  const h = $("#kod-hata");
  h.hidden = !hata;
  h.textContent = hata || "";
  $("#kod-girdi").value = D.kod || "";
  goster("kod");
}

// ---------- uygulama: kalan dakikalar, ek paket ----------
function planAdi(j) {
  if (j.plan && j.plan.kalan_sn > 0) return t("plan_" + j.plan.ad) || j.plan.ad;
  if (j.ek_kalan_sn > 0) return t("plan_ek");
  if (j.ucretsiz_kalan_sn > 0) return t("plan_ucretsiz");
  return j.plan ? t("plan_" + j.plan.ad) || j.plan.ad : t("plan_ucretsiz");
}
function hakYaz(j) {
  HAK = j;
  KALAN_SN = j.toplam_kalan_sn;
  $("#kalan-hak").textContent = t("kalan_hak")(Math.floor(j.toplam_kalan_sn / 60));
  $("#giris-rozet").textContent = planAdi(j);
}
async function hakSor(yokla) {
  const r = await fetch(`${API}/api/hak?cihaz=${enc(D.cihaz)}&uye=${enc(D.uye || "")}&platform=${PLATFORM}&dil=${D.dil}${yokla ? "&yokla=1" : ""}`, { cache: "no-store" });
  return r.json();
}
async function hakKontrol(yokla = false) {
  let j;
  try {
    j = await hakSor(yokla);
    // Satın almadan hemen sonra mağaza kaydı birkaç saniye gecikebilir: bir kez daha sorulur.
    if (yokla && j.ok && (HAK ? j.toplam_kalan_sn <= HAK.toplam_kalan_sn : j.toplam_kalan_sn < 20)) {
      bildir(t("alim_bekle"), 4500);
      await bekle(4000);
      j = await hakSor(true);
    }
  } catch {
    mesajGoster(t("baglanti_yok"));
    return false;
  }
  if (!j.ok) {
    mesajGoster(j.neden || t("baglanti_yok"));
    return false;
  }
  hakYaz(j);
  if (HAK_KODLARI.has(j.kod)) {
    hakEkrani(j);
    return false;
  }
  const h = $("#servis-hata");
  h.hidden = !j.kod;
  h.textContent = j.kod ? j.neden || "" : "";
  $("#basla").disabled = !!j.kod || j.toplam_kalan_sn < 20;
  goster("giris");
  return true;
}
// Satışın kapalı olduğu bölüm (ör. uygulamanın İngilizce bölümü): uygulama sayfayı "satis=0" ile açar ya da
// köprüde IOCanli.satis = false verir. O zaman ek paket ve üyelik düğmeleri gösterilmez.
const satisKapali = () => Q0.get("satis") === "0" || !!(window.IOCanli && window.IOCanli.satis === false);
function hakEkrani(j) {
  const kapali = satisKapali();
  const tavan = (j.kod === "ucretsiz_tavan" || j.kod === "ag_tavan") && j.neden;
  // Sunucunun "ucretsiz_tavan" iletisi ek dakika almayı önerir: satış kapalıyken yerine satışsız metin yazılır.
  $("#hak-metin").textContent = !kapali ? (tavan ? j.neden : t("hak_bos")) : j.kod === "ucretsiz_tavan" ? t("tavan_satissiz") : tavan ? j.neden : t("hak_satissiz");
  $("#hak-ileti").hidden = true;
  const ul = $("#ek-paketler");
  ul.textContent = "";
  const urunler = kapali ? [] : j.urunler || [];
  for (const p of urunler) {
    const li = document.createElement("li");
    const b = document.createElement("button");
    b.type = "button";
    b.className = "senaryo";
    const s = document.createElement("strong");
    s.textContent = t("ek_dugme")(p.dk);
    const a = document.createElement("span");
    a.textContent = t("ek_aciklama")(typeof j.ek_gun === "number" ? j.ek_gun : -1);
    b.append(s, a, document.createElement("i"));
    b.dataset.urun = p.urun;
    b.addEventListener("click", () => ekPaketAl(p.urun));
    li.append(b);
    ul.append(li);
  }
  $("#ek-yakinda").hidden = kapali || urunler.length > 0;
  if (UYGULAMA) $("#uyelik-ac").hidden = kapali || (!KABUK && !window.IOCanli);
  goster("hak");
  fiyatlariYaz(urunler);
}
// Mağaza fiyatı (yerel para birimiyle) uygulamanın köprüsünden gelir: IOCanli.fiyatlar([ürün]) → {ürün: "99,99 ₺"}.
async function fiyatlariYaz(urunler) {
  const k = window.IOCanli;
  if (!urunler.length || !k || typeof k.fiyatlar !== "function") return;
  let f = null;
  try {
    f = await k.fiyatlar(urunler.map((p) => p.urun));
  } catch {}
  if (!f || typeof f !== "object") return;
  for (const p of urunler) {
    const b = $(`#ek-paketler [data-urun="${CSS.escape(p.urun)}"] strong`);
    const fiyat = typeof f[p.urun] === "string" ? f[p.urun].slice(0, 24) : "";
    if (b && fiyat) b.textContent = `${t("ek_dugme")(p.dk)} · ${fiyat}`;
  }
}
// Satın alma İnsan Oku'nun kendi mağaza köprüsüyle yapılır (RevenueCat, üyelik kimliği). Köprü bu sayfada
// tanımlıysa (window.IOCanli.ekPaketAl) doğrudan çağrılır; değilse ana sayfaya "#canli-ek=<ürün>" ile gidilir,
// ana sayfa alımdan sonra buraya "?uye=<kimlik>&yokla=1" ile döner.
// Köprü sözleşmesi: alım tamamlanınca {uye: "<üyelik kimliği>"} döner; vazgeçilirse {iptal: true} ya da hata.
// Hata kullanıcıya gösterilecekse {iptal: true, ileti: "<kısa metin>"} döner; ileti hak ekranında yazılır.
async function kopruSonucu(is) {
  let s = null;
  try {
    s = await is();
  } catch {}
  if (!s || s.iptal) {
    const ileti = s && typeof s.ileti === "string" ? s.ileti.trim().slice(0, 200) : "";
    const sonuc = await hakKontrol();
    if (ileti && !$("#ekran-hak").hidden) {
      $("#hak-ileti").textContent = ileti;
      $("#hak-ileti").hidden = false;
    }
    return sonuc;
  }
  if (UYE_BICIM.test(s.uye || "")) {
    D.uye = s.uye;
    kaydet();
  }
  return hakKontrol(true);
}
async function ekPaketAl(urun) {
  const k = window.IOCanli;
  if (k && typeof k.ekPaketAl === "function") return kopruSonucu(() => k.ekPaketAl(urun));
  location.href = donusAdresi("canli-ek=" + enc(urun));
}
async function uyelikAc() {
  const k = window.IOCanli;
  if (k && typeof k.uyelikAc === "function") return kopruSonucu(() => k.uyelikAc());
  location.href = donusAdresi("uyelik");
}
const yenile = () => (UYGULAMA ? hakKontrol() : kodKontrol(D.kod));

// ---------- hafıza: Gelişimin ekranı, yarım kalan prova (web 0.4.0) ----------
// Karneler ve hedef sunucudadır (GET/POST /api/hafiza); telefonda yalnız seçim (D.hafiza: evet / hayir; sunucuya
// ulaşmadıysa D.hafizaBekler) ve yarım kalan provanın senaryosu ile saati (D.yarim) durur. Sunucunun kaydı esastır:
// her okumada seçim ona eşitlenir.
async function hafizaIste(islem) {
  const r = islem
    ? await fetch(`${API}/api/hafiza`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ cihaz: D.cihaz, islem }) })
    : await fetch(`${API}/api/hafiza?cihaz=${enc(D.cihaz)}`, { cache: "no-store" });
  const j = await r.json();
  if (!j.ok) throw new Error("hafiza");
  return j;
}
async function hafizaSecimiYaz() {
  await hafizaIste(D.hafiza === "evet" ? "ac" : "kapat");
  delete D.hafizaBekler;
  kaydet();
}
async function hafizaOku() {
  try {
    if (D.hafizaBekler && !PROVA) await hafizaSecimiYaz();
    const j = await hafizaIste();
    HAFIZA = { kapali: !!j.kapali, izin: j.izin || null, provalar: (Array.isArray(j.provalar) ? j.provalar : []).filter((x) => x && x.karne && x.karne.ozet) };
    if (HAFIZA.kapali) {
      D.hafiza = "hayir";
      delete D.yarim;
    } else if (HAFIZA.izin) D.hafiza = "evet";
    kaydet();
  } catch {
    return false;
  }
  $$(".alt-cubuk [data-gelisim]").forEach((b) => (b.hidden = !gelisimVar()));
  girisCiz();
  return true;
}
const hafizaAcik = () => !!HAFIZA && !HAFIZA.kapali && (!!HAFIZA.izin || D.hafiza === "evet");
// İlk kez gelen kullanıcıya boş ekranın kapısı gösterilmez; hafıza seçimi yapılmışsa ya da karne varsa görünür.
const gelisimVar = () => !!HAFIZA && (HAFIZA.kapali || hafizaAcik() || HAFIZA.provalar.length > 0);
function yarimAl() {
  const y = D.yarim;
  const gecen = y ? Date.now() - y.zaman : 0;
  return y && D.hafiza !== "hayir" && M.tr.senaryolar[y.senaryo] && gecen > -60000 && gecen < YARIM_MS ? { senaryo: y.senaryo, dk: Math.max(0, Math.floor(gecen / 60000)) } : null;
}
function yarimYaz(senaryo) {
  if (senaryo) D.yarim = { senaryo, zaman: Date.now() };
  else delete D.yarim;
  kaydet();
}
function baslaYaz() {
  const y = yarimAl();
  $("#basla").textContent = y && y.senaryo === D.senaryo ? t("yarim_dugme") : t("basla");
}
function girisCiz() {
  const y = yarimAl();
  $("#yarim-not").hidden = !y;
  if (y) $("#yarim-metin").textContent = t("yarim_metin")(t("senaryolar")[y.senaryo][0], y.dk);
  baslaYaz();
  const g = gelisimVar();
  $("#gelisim-ac").hidden = !g;
  $("#ekran-giris").classList.toggle("dolu", !!y || g); // geri gelen kullanıcıda küre küçülür
  if (!g) return;
  const son = sonKarne(HAFIZA.provalar);
  $("#gk-metin").textContent = son ? (son.karne.alistirma ? t("gk_sira")(son.karne.alistirma) : son.karne.ozet) : HAFIZA.kapali ? t("gk_kapali") : t(HAFIZA.provalar.length ? "gk_dil" : "gk_bos");
}
// Alıştırma, provanın dilinde yazılmıştır: dilini değiştiren kullanıcıya öne çıkan yerde yalnız ekranın dilindeki karne gösterilir.
const sonKarne = (provalar) => provalar.find((x) => !x.dil || x.dil === D.dil);
const provaDk = (sn) => Math.max(1, Math.round((sn || 0) / 60));
function tarihYaz(ms) {
  const d = new Date(ms);
  const g = new Date();
  const fark = Math.round((new Date(g.getFullYear(), g.getMonth(), g.getDate()) - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 86400e3);
  if (fark === 0) return t("bugun");
  if (fark === 1) return t("dun");
  return new Intl.DateTimeFormat(D.dil === "tr" ? "tr-TR" : "en-US", { day: "numeric", month: "long", ...(d.getFullYear() !== g.getFullYear() ? { year: "numeric" } : {}) }).format(d);
}
function oge(ad, sinif, metin) {
  const e = document.createElement(ad);
  if (sinif) e.className = sinif;
  if (metin) e.textContent = metin;
  return e;
}
// Son provaların süreleri, eskiden yeniye. Süreler karne listesinde de yazdığı için ekran okuyucuya kapalıdır.
function ritimCiz(provalar) {
  const kap = $("#gelisim-ritim");
  const p = provalar.filter((x) => x.sure_sn > 0).slice(0, 10).reverse();
  kap.hidden = p.length < 2; // tek provada karşılaştıracak bir şey yok
  const imza = D.dil + p.map((x) => x.zaman + ":" + x.sure_sn).join();
  if (kap.dataset.imza === imza) return;
  kap.dataset.imza = imza;
  kap.textContent = "";
  const tavan = Math.max(300, ...p.map((x) => x.sure_sn)); // sütunlar sıfırdan başlar; kısa provalar kutuyu doldurmaz
  const alan = oge("div", "ritim-alan");
  p.forEach((x, i) => {
    const son = i === p.length - 1;
    const s = oge("div", son ? "ritim-prova son" : "ritim-prova");
    s.dataset.senaryo = x.senaryo;
    s.style.setProperty("--oran", (x.sure_sn / tavan).toFixed(3));
    s.style.setProperty("--sira", i);
    if (son) s.append(oge("span", "ritim-deger", t("dk")(provaDk(x.sure_sn))));
    s.append(oge("span", "ritim-isik"), oge("span", "ritim-boncuk"));
    s.addEventListener("click", () => {
      const k = $(`.kayit[data-zaman="${x.zaman}"]`);
      if (!k) return;
      k.open = true;
      k.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    });
    alan.append(s);
  });
  kap.append(alan, oge("p", "ritim-aciklama", t("gelisim_ritim")));
}
// alistirmasiz: alıştırması ekranın başında ayrıca duran karnenin kartında yinelenmez.
function kayitCiz(x, acik, alistirmasiz) {
  const k = x.karne;
  const d = oge("details", "kayit");
  d.dataset.senaryo = x.senaryo;
  d.open = acik;
  const s = oge("summary");
  const ust = oge("span", "kayit-ust");
  ust.append(oge("strong", "", (t("senaryolar")[x.senaryo] || [x.senaryo])[0]), oge("span", "", t("kayit_meta")(tarihYaz(x.zaman), provaDk(x.sure_sn))));
  s.append(ust);
  const g = oge("div", "kayit-ic");
  g.append(oge("p", "kayit-ozet", k.ozet));
  for (const [ad, liste] of [["iyi", k.iyi], ["gelistir", k.gelistir]]) {
    if (!Array.isArray(liste) || !liste.length) continue;
    const ul = oge("ul", "karne-liste " + ad);
    liste.forEach((m) => ul.append(oge("li", "", m)));
    g.append(oge("h3", ad, t(ad)), ul);
  }
  if (k.alistirma && !alistirmasiz) g.append(oge("h3", "alistirma-baslik", t("alistirma")), oge("p", "kayit-alistirma", k.alistirma));
  d.append(s, g);
  return d;
}
function gelisimCiz() {
  const p = HAFIZA ? HAFIZA.provalar : [];
  const son = sonKarne(p);
  const hedef = (p.find((x) => x.hedef) || {}).hedef;
  $("#gelisim-meta").hidden = !p.length;
  $("#gelisim-meta").textContent = t("gelisim_sayi")(p.length, p.reduce((a, x) => a + provaDk(x.sure_sn), 0));
  $("#gelisim-alt").hidden = p.length > 0;
  $("#gelisim-alt").textContent = !HAFIZA ? t("gelisim_yok") : HAFIZA.kapali ? t("gelisim_kapali") : hafizaAcik() ? t("gelisim_bos") : t("gelisim_sor");
  ritimCiz(p);
  $("#gelisim-alistirma-blok").hidden = !(son && son.karne.alistirma);
  $("#gelisim-alistirma").textContent = (son && son.karne.alistirma) || "";
  $("#gelisim-hedef-blok").hidden = !hedef;
  $("#gelisim-hedef").textContent = hedef || "";
  $("#gelisim-liste-blok").hidden = !p.length;
  const liste = $("#gelisim-liste");
  const acikKalan = new Set($$("details[open]", liste).map((e) => e.dataset.zaman));
  const ilk = !liste.childElementCount;
  liste.textContent = "";
  p.forEach((x, i) => {
    const d = kayitCiz(x, ilk ? i === 0 : acikKalan.has(String(x.zaman)), x === son);
    d.dataset.zaman = x.zaman;
    liste.append(d);
  });
  $("#hafiza-blok").hidden = !HAFIZA;
  $("#hafiza-anahtar").setAttribute("aria-checked", String(hafizaAcik()));
  $("#hafiza-aciklama").textContent = hafizaAcik() ? t("hafiza_acik") : t("hafiza_kapali");
  $("#hafiza-sil").hidden = !p.length;
}
let GELISIM_GERI = "giris"; // Gelişimin ekranından dönülecek ekran; "uygulama": İnsan Oku'ya dönülür
async function gelisimAc(geri) {
  GELISIM_GERI = geri;
  $("#gelisim-liste").textContent = "";
  if (HAFIZA) gelisimCiz();
  await hafizaOku();
  gelisimCiz();
  goster("gelisim");
}
// Geri alınamayan işler bir kez sorulur.
function sor(baslik, metin, evet) {
  const p = $("#onay-pencere");
  $("#onay-baslik").textContent = baslik;
  $("#onay-metin").textContent = metin;
  $("#onay-evet").textContent = evet;
  p.returnValue = "";
  if (!p.showModal) return Promise.resolve(window.confirm(baslik + "\n" + metin));
  p.showModal();
  return new Promise((c) => p.addEventListener("close", () => c(p.returnValue === "evet"), { once: true }));
}
async function hafizaDegistir(islem, tamam) {
  const a = $("#hafiza-anahtar");
  const s = $("#hafiza-sil");
  a.disabled = s.disabled = true;
  try {
    await hafizaIste(islem);
    if (islem !== "sil") {
      D.hafiza = islem === "ac" ? "evet" : "hayir";
      delete D.hafizaBekler;
    }
    if (islem !== "ac") delete D.yarim;
    kaydet();
    await hafizaOku();
    bildir(t(tamam));
  } catch {
    bildir(t("hafiza_hata"));
  }
  a.disabled = s.disabled = false;
  gelisimCiz();
}

// ---------- canlı prova ----------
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
const saat = (sn) => {
  sn = Math.max(0, Math.round(sn));
  return Math.floor(sn / 60) + ":" + String(sn % 60).padStart(2, "0");
};

class Prova {
  constructor(senaryo) {
    this.senaryo = senaryo;
    this.calan = new Set();
    this.sonraki = 0;
    this.hocaKonusuyor = false;
    this.yanitVar = false;
    this.mikrofonAcik = true;
    this.kareMs = 2000;
    this.karePx = 640;
    this.durtSn = 30;
    this.kalanSn = 0;
    this.kalanT = Date.now();
    this.bitti = false;
    this.hazir = false;
    this.acildi = false;
    this.deneme = 0;
    this.saniyeT = 0;
    this.kesikT = 0;
    this.sesSaati = -1;
    this.sonKonusma = Date.now();
    this.taban = 0.01;
    this.basla = Date.now();
    this.zaman = [];
    this.karne = null;
    this.karneIstendi = false;
    this.durtuldu = false;
    this.altyazi = "";
    this.yaziIpucu = "";
  }
  durum(d) {
    this.sonDurum = d;
    const p = $("#durum");
    const g = d === "dinliyor" && !this.mikrofonAcik ? "sessiz" : d;
    p.dataset.durum = g;
    p.querySelector("span").textContent = t("durum")[g] || g;
  }
  async baslat() {
    const AC = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AC({ latencyHint: "interactive" });
    this.ctx.resume();
    try { if (navigator.audioSession) navigator.audioSession.type = "play-and-record"; } catch {}
    this.uyanikTut(); // WebKit ekran kilidini ancak dokunuşun hemen ardından verir, izin penceresini beklemeden istenir
    goster("canli");
    this.durum("baglaniyor");
    $("#ipucu").hidden = true;
    $("#uyari").hidden = true;
    $("#karne-bekle").hidden = true;
    $("#altyazi").textContent = "";
    $("#mikrofon").setAttribute("aria-pressed", "false");
    $("#kalan").textContent = saat(KALAN_SN || 0);
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error("medya yok");
      this.akis = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 },
        video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
      });
      const v = $("#kamera");
      v.srcObject = this.akis;
      await v.play().catch(() => {});
      await this.sesHatti();
    } catch (e) {
      console.warn(e);
      this.bitir(t(KABUK ? "izin_yok_uyg" : "izin_yok"), "izin");
      return;
    }
    this.uyanikTut(); // ilk istek reddedildiyse (ör. izin penceresi) bir kez daha
    // İzin ekranındaki hafıza seçimi sunucuya yazılmadan bağlanılmaz (koç yeniden sormasın); en çok 2,5 sn beklenir.
    if (HAFIZA_YAZ) await Promise.race([HAFIZA_YAZ, bekle(2500)]);
    if (this.bitti) return;
    this.baglan(false);
    this.zaman.push(setInterval(() => this.saniye(), 1000));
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
    if (konusma) {
      this.sonKonusma = Date.now();
      this.durtuldu = false;
    } else this.taban = this.taban * 0.97 + rms * 0.03;
    if (!this.hazir || !this.mikrofonAcik || document.hidden) return;
    if (this.hocaKonusuyor) return; // hoca konuşurken dinlemeyiz: hoparlörden gelen ses geri dönmesin
    this.gonder({ type: "ses", d: b64(pcm) });
  }
  baglan(devam) {
    const giris = UYGULAMA ? `uye=${enc(D.uye || "")}` : `k=${enc(D.kod || "")}`;
    const u = `${WS}/api/canli?${giris}&dil=${D.dil}&senaryo=${encodeURIComponent(this.senaryo)}&cihaz=${encodeURIComponent(D.cihaz)}&platform=${PLATFORM}&surum=${SURUM}&devam=${devam ? 1 : 0}${D.hafiza === "evet" ? `&izin=${IZIN_SURUM}` : ""}`;
    this.hazir = false;
    const ws = new WebSocket(u);
    this.ws = ws;
    const acilmadi = setTimeout(() => ws.readyState === 0 && ws.close(), ACILMA_MS);
    ws.onopen = () => clearTimeout(acilmadi);
    ws.onmessage = (e) => this.mesaj(e.data);
    ws.onclose = () => {
      clearTimeout(acilmadi);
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
      case "io.hazir":
        this.hazir = this.acildi = true;
        this.deneme = 0;
        this.kareMs = x.kare_ms || 2000;
        this.karePx = x.kare_px || 640;
        this.durtSn = x.sessiz_durt_sn == null ? 30 : x.sessiz_durt_sn; // `??` Chrome 80 ister, Android'de eski WebView var
        this.kalanSn = x.kalan_sn;
        this.kalanT = Date.now();
        this.durum("dinliyor");
        this.kareDongusu();
        break;
      case "response.created":
        this.yanitVar = true;
        this.altyazi = "";
        this.yaziIpucu = "";
        this.altyaziYaz();
        if (!this.hocaKonusuyor) this.durum("dusunuyor");
        break;
      case "io.altyazi":
        this.altyazi += x.d;
        this.altyaziYaz();
        break;
      case "response.done":
        this.yanitVar = false;
        if (this.altyazi.trim()) {
          SON_NOTLAR.push(this.altyazi.trim().slice(0, 400));
          if (SON_NOTLAR.length > 8) SON_NOTLAR.shift();
        }
        if (!this.calan.size) this.konusmaBitti(300);
        this.karneyiBitir();
        break;
      case "io.not":
        this.ipucu(x.metin);
        break;
      case "io.karne":
        this.karne = x.karne;
        yarimYaz(null);
        clearTimeout(this.karneZ);
        // Hoca teşekkür cümlesini bitirsin; en çok 8 sn beklenir.
        this.karneZ = setTimeout(() => this.bitir(null, "karne"), 8000);
        this.karneyiBitir();
        break;
      case "io.uyari":
        this.uyari(t("sure_uyari"));
        this.karneIste();
        break;
      case "io.durdu":
        this.durdu(x);
        break;
      default:
        break;
    }
  }
  sesCal(veri) {
    if (this.bitti) return;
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
    const zaman = Math.max(this.sonraki, this.ctx.currentTime + 0.08);
    k.start(zaman);
    this.sonraki = zaman + tampon.duration;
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
      this.karneyiBitir();
    }, ms);
  }
  altyaziYaz() {
    const a = $("#altyazi");
    const { metin: m, ipucu } = aracYazisi(this.altyazi);
    if (ipucu && ipucu !== this.yaziIpucu) this.ipucu((this.yaziIpucu = ipucu));
    a.textContent = m.length > 260 ? "…" + m.slice(-260) : m;
    a.classList.toggle("solgun", !m);
  }
  ipucu(metin) {
    const p = $("#ipucu");
    p.textContent = metin;
    p.hidden = false;
    SON_NOTLAR.push("[ekran] " + metin);
    if (SON_NOTLAR.length > 8) SON_NOTLAR.shift();
    clearTimeout(this.ipucuZ);
    this.ipucuZ = setTimeout(() => (p.hidden = true), 10000);
    try { navigator.vibrate && navigator.vibrate(40); } catch {}
  }
  uyari(metin) {
    const b = $("#uyari");
    b.textContent = metin;
    b.hidden = false;
    clearTimeout(this.uyariZ);
    this.uyariZ = setTimeout(() => (b.hidden = true), 8000);
  }
  kare() {
    const v = $("#kamera");
    if (!v.videoWidth) return null;
    const o = Math.min(1, this.karePx / Math.max(v.videoWidth, v.videoHeight));
    const c = (this.tuval = this.tuval || document.createElement("canvas"));
    c.width = Math.round(v.videoWidth * o);
    c.height = Math.round(v.videoHeight * o);
    c.getContext("2d").drawImage(v, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.6).split(",")[1];
  }
  kareDongusu() {
    clearTimeout(this.kareZ);
    const tur = () => {
      if (this.bitti) return;
      if (this.hazir && !document.hidden) {
        const k = this.kare();
        if (k) this.gonder({ type: "kare", d: k });
      }
      this.kareZ = setTimeout(tur, this.kareMs);
    };
    tur();
  }
  kontrol() {
    if (!this.hazir || this.karneIstendi) return;
    this.gonder({ type: "kontrol" });
    this.durum("dusunuyor");
  }
  karneIste() {
    if (this.karneIstendi || this.bitti) return;
    if (!this.hazir || Date.now() - this.basla < 20000) {
      this.bitir(null, "kullanici");
      return;
    }
    this.karneIstendi = true;
    this.gonder({ type: "karne" });
    $("#karne-bekle").hidden = false;
    clearTimeout(this.karneZ);
    this.karneZ = setTimeout(() => this.bitir(this.karne ? null : t("karne_yok"), this.karne ? "karne" : "karne_yok"), 30000);
  }
  karneyiBitir() {
    if (this.karne && !this.yanitVar && !this.calan.size && !this.bitti) setTimeout(() => !this.calan.size && !this.yanitVar && this.bitir(null, "karne"), 600);
  }
  // Arama, Siri ya da alarm iPhone'da ses hattını durdurabilir (durum "interrupted" olur ya da "running" iken saati ilerlemez),
  // kamerayı ve mikrofonu kapatabilir. Kısa kesintide hat yeniden açılır; uzunsa koç duyulmadan dakika işlemesin diye prova
  // kapanır, kullanıcı kaldığı yerden sürdürür.
  sesKesik() {
    if (this.ctx.state !== "running") this.ctx.resume().catch(() => {});
    const an = this.ctx.currentTime;
    const durdu = an === this.sesSaati;
    const kapandi = this.akis.getTracks().some((x) => x.readyState === "ended");
    this.sesSaati = an;
    if (!durdu && !kapandi) this.kesikT = 0;
    else if (!this.kesikT) this.kesikT = Date.now();
    return !!this.kesikT && Date.now() - this.kesikT >= (kapandi ? 2000 : KESINTI_MS);
  }
  saniye() {
    const simdi = Date.now();
    const uyudu = this.saniyeT && simdi - this.saniyeT > UYKU_MS;
    this.saniyeT = simdi;
    if (uyudu && ayrildi()) return;
    if (this.sesKesik()) {
      this.bitir(t("ses_kesildi"), "kesinti");
      return;
    }
    const kalan = this.kalanSn - (Date.now() - this.kalanT) / 1000;
    $("#kalan").textContent = saat(this.hazir || this.kalanSn ? kalan : KALAN_SN || 0);
    // Uygulama kapanırsa bile yarım kalan provaya dönülebilsin.
    if (this.hazir && !this.karne && Date.now() - this.basla > 20000 && Date.now() - (this.yarimT || 0) > 10000) {
      this.yarimT = Date.now();
      yarimYaz(this.senaryo);
    }
    if (!this.hazir || this.karneIstendi) return;
    const sessiz = Date.now() - this.sonKonusma;
    if (this.hocaKonusuyor || this.yanitVar) return;
    // Bir süre sessizlikte hoca bir kez hatırlatır; uzun sessizlikte prova durur (boşuna süre harcanmasın).
    if (this.durtSn > 0 && sessiz > this.durtSn * 1000 && !this.durtuldu) {
      this.durtuldu = true;
      this.gonder({ type: "durt" });
    }
    if (sessiz > 120000 && !this.sessizUyari) {
      this.sessizUyari = true;
      this.uyari(t("sessiz_uyari"));
    }
    if (this.sessizUyari && sessiz < 5000) this.sessizUyari = false;
    if (sessiz > 150000) this.bitir(t("sessiz_bitti"), "sessiz");
  }
  durdu(x) {
    const kod = x.kod || "";
    if (kod === "istemci_bitirdi" || kod === "istemci_kapatti") return;
    if (kod.startsWith("yukari") || kod === "sunucu" || (kod === "acik_oturum" && this.deneme > 0)) {
      this.kopukluk();
      return;
    }
    if ((kod === "kota" || kod === "sure") && this.karne) {
      this.bitir(null, "karne");
      return;
    }
    this.bitir(x.neden || t("baglanti_yok"), kod);
  }
  kopukluk() {
    if (this.bitti) return;
    this.hazir = false;
    if (this.karneIstendi && this.karne) {
      this.bitir(null, "karne");
      return;
    }
    if (this.deneme >= (this.acildi ? YENIDEN_MS.length : 3)) {
      this.bitir(t("baglanti_yok"), "baglanti");
      return;
    }
    this.durum("baglaniyor");
    setTimeout(() => !this.bitti && this.baglan(true), YENIDEN_MS[this.deneme++]);
  }
  // Prova sürerken ekrana dokunulmaz: telefon ekranı kapatırsa prova da kapanır.
  async uyanikTut() {
    if (!navigator.wakeLock || this.kilit) return;
    try {
      const kilit = await navigator.wakeLock.request("screen");
      if (this.bitti || this.kilit) kilit.release();
      else this.kilit = kilit;
    } catch {}
  }
  bitir(neden, kod) {
    if (this.bitti) return;
    this.bitti = true;
    this.zaman.forEach(clearInterval);
    [this.kareZ, this.kuyrukZ, this.karneZ, this.ipucuZ, this.uyariZ].forEach(clearTimeout);
    try { this.gonder({ type: "bitir" }); } catch {}
    try { this.ws && this.ws.close(); } catch {}
    for (const k of this.calan) try { k.stop(); } catch {}
    try { this.akis && this.akis.getTracks().forEach((x) => x.stop()); } catch {}
    try { this.ctx && this.ctx.close(); } catch {}
    try { this.kilit && this.kilit.release(); } catch {}
    $("#kamera").srcObject = null;
    $("#karne-bekle").hidden = true;
    PROVA = null;
    // Karnesi çıkan ya da kullanıcının hemen bitirdiği prova yarım sayılmaz.
    if (this.karne || kod === "kullanici") yarimYaz(null);
    else if (this.yarimT) yarimYaz(this.senaryo);
    const dk = Math.max(1, Math.round((Date.now() - this.basla) / 60000));
    if (this.karne) karneGoster(this.karne, this.senaryo, dk);
    else if (UYGULAMA && HAK_KODLARI.has(kod)) hakKontrol();
    else if (neden) mesajGoster(neden, kod);
    else yenile();
    if (this.karne || neden) setTimeout(() => (tazeKalan(), hafizaOku()), 1500);
  }
}

async function tazeKalan() {
  try {
    if (UYGULAMA) {
      const j = await hakSor(false);
      if (j.ok) {
        hakYaz(j);
        $("#basla").disabled = !!j.kod || j.toplam_kalan_sn < 20;
      }
      return;
    }
    const r = await fetch(`${API}/api/kod?k=${encodeURIComponent(D.kod || "")}&dil=${D.dil}`, { cache: "no-store" });
    const j = await r.json();
    if (j.ok) {
      KALAN_SN = j.kalan_sn;
      $("#kalan-hak").textContent = t("kalan_hak")(Math.floor(j.kalan_sn / 60));
      $("#basla").disabled = !j.servis || j.kalan_sn < 20;
    }
  } catch {}
}

function karneGoster(k, senaryo, dk) {
  $("#karne-meta").textContent = t("meta")(t("senaryolar")[senaryo][0], dk);
  $("#karne-ozet").textContent = k.ozet || "";
  const doldur = (id, liste) => {
    const ul = $(id);
    ul.textContent = "";
    (liste || []).forEach((m) => {
      const li = document.createElement("li");
      li.textContent = m;
      ul.append(li);
    });
    ul.parentElement.hidden = !(liste && liste.length);
  };
  doldur("#karne-iyi", k.iyi);
  doldur("#karne-gelistir", k.gelistir);
  $("#karne-alistirma").textContent = k.alistirma || "";
  $("#karne-alistirma-blok").hidden = !k.alistirma;
  goster("karne");
}
function mesajGoster(metin, kod) {
  // Prova yarım kaldıysa ilk düğme kaldığı yerden sürdürür; söz ve işaret de onu söyler.
  const y = yarimAl();
  const ek = y ? t("mesaj_surer") : kod === "arka_plan" || kod === "kesinti" ? t("mesaj_yeniden") : "";
  $("#mesaj-metin").textContent = ek ? `${metin} ${ek}` : metin;
  $("#ekran-mesaj").classList.toggle("duraklatildi", !!y);
  $("#mesaj-devam").hidden = !y;
  $("#mesaj-basa").className = y ? "ikincil genis" : "birincil genis";
  $("#mesaj-donus").hidden = !!y || !UYGULAMA || (!KABUK && !window.IOCanli);
  goster("mesaj");
}

function provaBaslat() {
  if (PROVA) return;
  PROVA = new Prova(D.senaryo || "gorusme");
  PROVA.baslat();
}

// ---------- bildir ----------
function bildirAc() {
  const p = $("#bildir-pencere");
  $("#bildir-not").value = "";
  if (p.showModal) p.showModal();
  else p.setAttribute("open", "");
}
async function bildirGonder() {
  const neden = ($("input[name=neden]:checked") || {}).value || "";
  try {
    const r = await fetch(`${API}/api/bildir`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ k: UYGULAMA ? "" : D.kod, senaryo: D.senaryo, dil: D.dil, neden, not: $("#bildir-not").value.slice(0, 600), notlar: SON_NOTLAR.slice(-6), surum: SURUM }),
    });
    bildir(r.ok ? t("bildir_tamam") : t("bildir_hata"));
  } catch {
    bildir(t("bildir_hata"));
  }
}

// ---------- olaylar ----------
$("#kod-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const v = $("#kod-girdi").value.trim();
  if (!v) {
    kodEkrani(t("kod_bos"));
    return;
  }
  kodKontrol(v);
});
$$("[data-dil-degis]").forEach((b) =>
  b.addEventListener("click", () => {
    D.dil = D.dil === "tr" ? "en" : "tr";
    kaydet();
    metinleriYaz();
  })
);
$("#basla").addEventListener("click", () => {
  if (D.izin !== IZIN_SURUM) {
    $("#onay-yas").checked = false;
    $("#onay-riza").checked = false;
    // Hafıza için önceden verilmiş bir yanıt varsa (koçun sorusuna ya da Gelişimin'de) o seçili gelir; yoksa boş.
    $$("input[name=hafiza]").forEach((r) => (r.checked = r.value === D.hafiza));
    izinDurum();
    goster("izin");
    return;
  }
  provaBaslat();
});
const hafizaSecimi = () => ($("input[name=hafiza]:checked") || {}).value || "";
const izinDurum = () => {
  const onay = $("#onay-yas").checked && $("#onay-riza").checked;
  $("#izin-kabul").disabled = !(onay && hafizaSecimi());
  $("#izin-kalan").hidden = !onay || !!hafizaSecimi(); // düğmenin neden kapalı olduğu görünsün
};
$("#onay-yas").addEventListener("change", izinDurum);
$("#onay-riza").addEventListener("change", izinDurum);
$$("input[name=hafiza]").forEach((r) => r.addEventListener("change", izinDurum));
$("#izin-kabul").addEventListener("click", () => {
  if ($("#izin-kabul").disabled) return;
  D.izin = IZIN_SURUM;
  D.izinT = Date.now();
  D.hafiza = hafizaSecimi();
  D.hafizaBekler = 1;
  if (D.hafiza === "hayir") delete D.yarim;
  kaydet();
  HAFIZA_YAZ = hafizaSecimiYaz().catch(() => {});
  provaBaslat();
});
$("#yarim-not").addEventListener("click", () => {
  const y = yarimAl();
  if (!y) return girisCiz();
  D.senaryo = y.senaryo;
  kaydet();
  senaryolariCiz();
  baslaYaz();
  $("#basla").click();
});
$$("[data-gelisim]").forEach((b) => b.addEventListener("click", () => gelisimAc((b.closest(".ekran").id || "").replace("ekran-", "") || "giris")));
$("[data-gelisim-geri]").addEventListener("click", () => {
  if (GELISIM_GERI === "uygulama") location.href = DONUS;
  else if (GELISIM_GERI === "giris") yenile();
  else goster(GELISIM_GERI);
});
$("#hafiza-anahtar").addEventListener("click", async () => {
  if (!hafizaAcik()) hafizaDegistir("ac", "hafiza_acildi");
  else if (!HAFIZA.provalar.length || (await sor(t("kapat_baslik"), t("kapat_metin"), t("kapat_evet")))) hafizaDegistir("kapat", "hafiza_kapandi");
});
$("#hafiza-sil").addEventListener("click", async () => {
  if (await sor(t("sil_baslik"), t("sil_metin"), t("sil_evet"))) hafizaDegistir("sil", "hafiza_silindi");
});
$("#mesaj-devam").addEventListener("click", () => {
  // Dakika bittiyse ya da koç kapalıysa önce kalan hak ekranı gelir.
  const y = yarimAl();
  if (!y || (UYGULAMA && HAK && (HAK.kod || HAK.toplam_kalan_sn < 20))) {
    yenile();
    return;
  }
  D.senaryo = y.senaryo;
  kaydet();
  senaryolariCiz();
  provaBaslat();
});
$$("[data-geri]").forEach((b) => b.addEventListener("click", () => goster("giris")));
$("#mikrofon").addEventListener("click", () => {
  if (!PROVA) return;
  PROVA.mikrofonAcik = !PROVA.mikrofonAcik;
  $("#mikrofon").setAttribute("aria-pressed", String(!PROVA.mikrofonAcik));
  PROVA.durum(PROVA.hocaKonusuyor ? "konusuyor" : "dinliyor");
});
$("#kontrol").addEventListener("click", () => PROVA && PROVA.kontrol());
$("#bitir").addEventListener("click", () => PROVA && PROVA.karneIste());
$$("[data-yeni]").forEach((b) => b.addEventListener("click", yenile));
$("#uyelik-ac").addEventListener("click", uyelikAc);
$$("[data-donus]").forEach((b) => b.addEventListener("click", () => (location.href = DONUS)));
$$("[data-bildir]").forEach((b) => b.addEventListener("click", bildirAc));
$("#bildir-pencere").addEventListener("close", () => {
  if ($("#bildir-pencere").returnValue === "gonder") bildirGonder();
});
// Telefonda uygulama ya da tarayıcı arka plana geçince kamera durur ama prova sunucuda sürer ve dakika harcanır:
// kamera açılmış bir prova hemen kapatılır (izin penceresi sırasında değil). Masaüstünde sekme değiştirmek bitirmez.
const ARKADA_BITIR = KABUK || (window.matchMedia && matchMedia("(pointer: coarse)").matches);
function ayrildi() {
  if (!ARKADA_BITIR || !PROVA || !PROVA.akis || PROVA.bitti) return false;
  PROVA.bitir(t(KABUK ? "arka_plan_uyg" : "arka_plan"), "arka_plan");
  return true;
}
// iPhone (iOS 27) çıkışı bazen ancak dönüşte haber verir: iki olay da sayfa görünürken gelir ya da hiç gelmez. Kamera ve koç
// kimse dokunmadan yeniden başlamasın: art arda ikinci "görünür" olayı, kabuğun "pause" olayı ve uyuyan sayaç (saniye)
// da ayrılma sayılır.
let gorunurdu = !document.hidden;
document.addEventListener("visibilitychange", () => {
  const gorunur = !document.hidden;
  const cikti = !gorunur || gorunurdu;
  gorunurdu = gorunur;
  if (cikti && ayrildi()) return;
  if (gorunur && PROVA && PROVA.ctx && PROVA.ctx.state !== "running") PROVA.ctx.resume().catch(() => {});
});
document.addEventListener("pause", ayrildi);

metinleriYaz();
if (UYGULAMA) {
  // Uygulamada dönüş ve üyelik düğmeleri görünür; dil uygulamadan gelir. Gizlilik metni sunucudadır.
  $$("[data-donus], #uyelik-ac").forEach((e) => (e.hidden = !KABUK && !window.IOCanli));
  if (KABUK) $$("[data-dil-degis]").forEach((e) => (e.hidden = true));
  // Uygulama "ekran=gelisim" ile (ör. Profil'den) doğrudan Gelişimin ekranını açabilir; geri tuşu uygulamaya döner.
  if (Q0.get("ekran") === "gelisim") gelisimAc(KABUK || window.IOCanli ? "uygulama" : "giris");
  else {
    hakKontrol(Q0.get("yokla") === "1");
    hafizaOku();
  }
} else {
  kodKontrol(D.kod);
  hafizaOku();
}
