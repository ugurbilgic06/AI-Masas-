# Atölyem 2.0.3 (iOS yapı 11) mağaza metinleri

2.0.2'den (yapı 10, satın alma düzeltmesi) sonraki sürüm. İçerik: canlı ders arama, Siri ya da uygulama değişiminden sonra kendini toparlar (`48728160`, `14f444e3`); ağ değişince ya da sessizce gidince uygulama 13 saniyede anlayıp derse yeniden bağlanır, beklemeden sesle dönenin söylediği hocaya gider (sunucu 0.13.9 ile); katlanan iPhone Duo ve iPad penceresinde düğmeler sistemin kapladığı kenarların altında kalmaz, enine geniş pencerede kamera ile anlatım yan yana durur; ilmek şeması küçük ekranda tek satıra sığar; üç teknik çiziminde numara ve ok yerleri düzeltildi; ABD'de ilk açılışta İngiliz yazımı görünmez; hiç abone olmamış telefon açılışta RevenueCat'e bağlanmaz (abonelik ekranı açılınca bağlanır), iOS gizlilik bildirimi (PrivacyInfo.xcprivacy) yedi veri türünün hepsini yazar; kaydırılan yazı saatin ve pilin altından geçmez, yatay iPad'de sistemin düğmeleri sekmeleri örtmez (`f31499f9`); uygulamadan 45 saniyeden uzun çıkıp dönünce kamera ve hoca kendiliğinden açılmaz, ders "duraklatıldı" ekranıyla bekler, hoca bağlanamazsa gerçek neden yazar (`d5d265a2`); uygulamadan çıkılmışken kopan bağlantı dönünce kurulur, "internetini kontrol et" diye ders bitmez, kamera izni verilmeyince "Fotoğraf çek" nedenini söyler (`1aea680f`); ekran yalnız derste ve proje adımları okunurken açık kalır, unutulan mola yarım saatte kapanır (`da870d96`); telefon uygulamayı ders sürerken kapatırsa kaldığı yer ilk adımda da ana ekranda durur (`c74941da`); fotoğraf okunurken de ekran açık kalır, okuma yarıda kalmaz (`6904ee1a`); "Bitirdim" kartı nakış, boncuk ve kil işinde tığ şeması yerine o atölyenin şeridini çizer, altında "Canlı el işi hocası" yazar; klavye açılınca sayfa kısalır, sorun bildirirken yazı alanı ve "Gönder" klavyenin altında kalmaz (`b82b31e3`; önce iOS 27'de alan bütünüyle, Android'de düğme örtülüyordu). İlk açılışta onaydan sonra doğrudan ilk projenin hazırlık ekranı açılır (5 ekran yerine 3), üstünde "Elinde olsun" satırı, altında "Başka bir proje seç" düğmesi durur; ilk derse giden adımlar kimliksiz, yalnız günlük toplam olarak sayılır (sunucu 0.13.14; Mirac'ın onayı 23 Ara 2026, gizlilik metnindeki cümle dahil). Kısa ekranda hazırlığın düğmeleri hep görünür. Ad, alt başlık, anahtar sözcükler, açıklamalar ve görseller 2.0.2 ile aynı.

Yükleme ve gönderim Mirac'ın onayını bekliyor.

Yaş anketi (App Information > Age Ratings > In-App Controls): "Age Assurance" YES olmalı, uygulama Declared Age Range API kullanıyor (Apple'ın tanımı bunu sayıyor); derece 18+ kalır. 2.0.2 gönderilirken okunur, NO ise düzeltilir.

App Privacy (App Store Connect) bu sürümle güncellenmeli, yayını da karta yazılır: "Coarse Location" eklenir (App Functionality, Analytics; izleme yok). RevenueCat bağlanan telefonun IP adresinden ülkeyi belirliyor ve bunu zorunlu tür olarak yazıyor (revenuecat.com/docs, Apple App Privacy). Aynı belgeye göre Purchase History hem App Functionality hem Analytics için toplanır: App Store Connect'te ikisi de işaretli mi bakılır, değilse eklenir (Google Play taslağında 22 Ara'da eklendi). Uygulama konum izni istemez. Kardeş uygulamalar (Sofrato, Müzik Hocam) yedi türü de "linked to the user" yazdı; Atölyem'de 1.0.0'dan beri "not linked" duruyor, ikisi aynı olsun diye kartta sorulur.

## App Store, Türkçe

### Bu sürümdeki yenilikler
- İlk dersine daha az dokunuşla başlarsın: onaydan sonra hazırlık ekranı açılır, elinde ne olması gerektiği orada yazar.
- Ders yarıda kalmaz: arama gelince, başka bir uygulamaya geçip dönünce ya da kablosuz ağdan çıkınca hoca seni yeniden duyar ve görür. Ses gelmezse hoca bekler, süren işlemez.
- Moladan "Hocam, bu doğru mu?" diye dönebilirsin: hoca sorunu duyar, bir daha sormana gerek kalmaz.
- Katlanan iPhone'larda ve geniş ekranlarda daha rahat düzen.
- Teknik çizimlerinde daha okunaklı numaralar, küçük ekrana sığan ilmek şeması.
- Sorun bildirirken yazdığın yer klavyenin altında kalmaz.

## App Store, English (U.S.)

### What's New
- Fewer taps to your first lesson: right after you agree, the setup screen opens and lists what to have ready.
- Lessons pick up where they left off: after a phone call, a quick switch to another app or a change of network, your teacher can hear and see you again. If the sound doesn't come back, your teacher waits and your minutes stop counting.
- Come back from a break by simply asking "Does this look right?" Your teacher hears the question, so you don't have to repeat it.
- A better layout on foldable iPhones and wider screens.
- Clearer numbers in the technique drawings, and stitch charts that fit smaller screens.
- The keyboard no longer covers what you type when you report a problem.

## İnceleme notu (App Store)

2.0.2 notunun sonuna eklenecek paragraf:

New in 2.0.3: during a live lesson the app now reopens the microphone and camera after a phone call or an app switch, reconnects when the network changes, and pauses the lesson (no minutes are used) if the sound does not come back. Layout fixes for foldable iPhones, iPad windows and the on-screen keyboard. On the first launch, agreeing on the consent screen now opens the setup screen of the first project directly, and the camera and microphone are requested there; "Choose another project" goes to the home screen. The app now also counts how many devices reach each step on the way to the first lesson; the counts are daily totals that can't be linked to anyone (declared as Product Interaction, Analytics, not linked to the user; the privacy policy says so). No new permissions.
