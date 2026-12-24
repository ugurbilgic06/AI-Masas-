# Müzik Hocam / My Music Teacher: mağaza metinleri (21 Ara 2026)

Gönderim ve satış ayrıca kartla sorulur (MK-012). Metinler 21 Ara akşamı iki mağazaya da taslak olarak girildi; incelemeye gönderilmedi.
Uygulama yalnız iPhone (iPad görseli gerekmez). Paket kimliği com.vardan.enstruman.

## Ortak bilgiler

- Destek adresi: https://enstruman.vardan.systems/ (site, destek bölümü)
- Gizlilik: https://enstruman.vardan.systems/gizlilik (TR), https://enstruman.vardan.systems/privacy (EN). Yayında (yasal_acik 1, 21 Ara satışa hazırlık kartı).
- Kullanım koşulları: https://enstruman.vardan.systems/kosullar (TR), https://enstruman.vardan.systems/terms (EN)
- Yaş derecesi: 18+ (canlı hoca Google Gemini API ile çalışır; Gemini ek şartları 18 yaş altını yasaklar). Kumar, şiddet, cinsellik yok. Kullanıcıların birbirine yazdığı içerik yok.
- Kategori: Eğitim (birincil), Müzik (ikincil).
- Ülkeler: Çin ve Google Gemini API'nin desteklemediği yerler kapalı (Mirac 21 Ara 17.11 ve 20.35 UTC kartları). Kaynak: ai.google.dev/available_regions; Gemini API şartları uygulamayı yalnız bu listedeki yerlerde sunmaya izin veriyor.
  - App Store: 168 yer açık. Kapalı: Çin, Hong Kong, Makao, Rusya, Belarus, Myanmar, Afganistan (İran ve Küba Apple'ın listesinde yok). Uygulama ve beş ürün aynı listeyi kullanır.
  - Play: 169 yer açık. Kapalı: aynı yerler, İran, Küba ve "Rest of World". Afganistan Play'de yalnız "Rest of World" içinde kapatılabildiği için App Store'da açık olan 15 küçük yer de Play'de kapandı: Karadağ, Kosova, Madagaskar, Malavi, Moritanya, Esvatini, Brunei, Butan, Guyana, Barbados, St. Vincent ve Grenadinler, São Tomé ve Príncipe, Nauru, Anguilla, Montserrat.
- Abonelik grubu: "Müzik Hocam" (enstruman_hoca_aylik, enstruman_usta_aylik, enstruman_hoca_yillik); tüketilebilir: enstruman_ek_10, enstruman_ek_30.

## Metinler (kaynak dosyalar)

- Türkçe: `metinler-tr.json` (App Store ad, alt başlık, tanıtım, anahtar sözcük, açıklama; Play başlık, kısa, uzun; abonelik grubu ve 5 ürünün adı/açıklaması; iPhone izin metinleri).
- İngilizce (kaynak, çeviri bunu okur): `metinler-en.json`.
- Diğer 8 dil: `yerel/<dil>.json` (es, pt = pt-BR, de, fr, it, ja, ko, id). Sunucu çevirir, `araclar/ceviri-getir.mjs` sınırları denetleyip yazar (rapor `araclar/ceviri-raporu.md`).
- 21 Ara 19.15 UTC: açıklamalar Uğur'un geri bildirimine göre yenilendi ("Hocan önce gösterir": örneği imleçle çalar, yavaş tempoda birlikte çalar, sonra dinleyip düzeltir). Ad ve alt başlıkta yinelenen sözcükler anahtar sözcüklerden çıkarıldı.
- Mağaza kodları: App Store en-US, tr, es-ES (+ es-MX), pt-BR, de-DE, fr-FR (+ fr-CA), it, ja, ko, id; Play en-US, tr-TR, es-ES (+ es-419), pt-BR, de-DE, fr-FR (+ fr-CA), it-IT, ja-JP, ko-KR, id.

## App Review notu (EN)

No sign-in is required. Open the app, choose an instrument (for example Guitar) and start Lesson 1: the phone listens to the instrument on-device. To try the live AI teacher, tap "Play with the live teacher". A consent sheet names the services that receive your voice and camera frames (Google Gemini and OpenRouter), links the privacy policy and asks you to confirm that you are 18 or older. Live lessons are free to try without a purchase: every new install gets free live minutes: 10 today, and 5 from the moment version 1.1.0 is released, which is what the description states. In a live lesson the teacher first plays the example (the app plays it with a cursor on screen), then plays along with the student at a slower tempo, then listens while the student plays alone and corrects them. The teacher is a Google Gemini model reached through our server and OpenRouter; audio and occasional camera frames are sent only during a live lesson and are not stored by us (Google may keep them for up to 55 days for abuse monitoring). The live teacher is limited to users 18+ (Apple Declared Age Range is checked where required). Subscriptions: Teacher monthly, Master monthly, Teacher yearly; consumable extra minute packs of 10 and 30 minutes. They only add live minutes; no feature is behind the paywall. Restore Purchases is in Settings and on the paywall. Terms of use and privacy policy are linked on the paywall and in the description.

## Google Play "App access" (EN)

Play, giriş istemeyen ama ücretli bölümü olan uygulamadan da incelemecinin o bölümü ücretsiz deneyebileceği yolu istiyor (support.google.com/googleplay/android-developer/answer/15748846). Kullanıcı adı ve parola boş bırakılır, açıklama alanına şu girilir:

> No sign-in, no codes. Nothing is behind the paywall except more live minutes: lessons, tuner, metronome and the live AI teacher all work right after install. Every new install gets free live minutes. To open the teacher: choose an instrument, open Lesson 1, tap "Play with the live teacher", tap "I'm 18 or older and I agree", allow the microphone (the camera is optional). Works from any network; internet is required.

Sunucu ayarı (yalnız henüz yayında olmayan mağaza için işler; yayin_ios ve yayin_android 1 iken inceleme süresi kimseye verilmez, incelemeci de olağan süreyi alır): gönderim onaylanınca yönetim işiyle `inceleme_bitis` ileri bir tarihe alınır (cihaz başına 60 dk, ağ başına günde 4 saat); uygulama yayına girince geçmiş bir tarihe çekilir, zaten süresi dolunca kendiliğinden kapanır.

## Veri gizliliği beyanı (App Privacy / Data safety), taslak

App Privacy'nin tek kaynağı `app-gizlilik.json`: App Store Connect'te kayıtlı yanıtlar, iOS PrivacyInfo.xcprivacy ve bu tablo aynıdır (test/gizlilik-bildirimi.test.ts denetler). Yayını ayrı kartla. Hepsi cihaz kimliğine bağlı, izleme yok, reklam yok, üçüncü taraf analitik yok.

- Audio Data ve Photos or Videos: yalnız canlı derste, işleme için Google'a (Gemini) gider. Biz saklamayız; Google kötüye kullanım denetimi için 55 güne kadar tutabilir. "Saklanmıyor" denmez.
- Other User Content: hocanın telefonda duran notları (her derste gider, sunucuda saklanmaz; amaç ayrıca kişiselleştirme) ve "Hocayı bildir" ile gönderilen bildirim (sunucuda 30 gün).
- Coarse Location: ağ adresinden ülke (bölgeye göre dakika ve kötüye kullanım sınırı için); kesin konum yok.
- Purchase History: RevenueCat üzerinden abonelik ve ek dakika (hak kontrolü).
- Device ID: rastgele kurulum kimliği (dakika hakkı); reklam kimliği yok.
- Product Interaction: kullanılan canlı ders dakikası (hak ve günlük sınır) ve 0.3.4'ten beri kimliksiz günlük açılış sayacı (yalnız platform ve "ilk açılış mı"; sunucuda gün × platform toplamı); 1.0.0 (4) ve sunucu 0.3.14'ten beri hocaya giden adımlar da aynı yolla (18+ onayı, mikrofon izni verildi ya da reddedildi). Amaçlar: App Functionality + Analytics; dakika yüzünden "kimliğe bağlı" kalır, izleme yok. Play: Uygulama etkinliği > Uygulama etkileşimleri, amaç Uygulama işlevi + Analitik, paylaşılmaz.
- Alıştırma kayıtları, ilerleme ve hocanın hafıza notları yalnız telefonda; veri silme Ayarlar'da.
