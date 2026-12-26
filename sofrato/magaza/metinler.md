# Sofrato: mağaza metinleri ve form yanıtları (22 Ara 2026)

Gönderim, satış ve App Privacy yayını ayrıca sorulur (MK-012); bu belge yalnız taslakları doldurmak içindir.
Uygulama yalnız iPhone (iPad görseli gerekmez). Paket kimliği iki mağazada com.vardan.sofrato.

## Ortak bilgiler

- App Store: Apple ID 6850225734, SKU sofrato-ios, ana dil en-US. Sürüm adı **1.0.0** (taslakta 1.0 yazıyor, düzeltilir). Yayın: elle (Manually release this version). Telif: 2026 satırı Müzik Hocam'daki gibi, yayıncı adı aynı.
- Google Play: 4973238249716571310, ücretsiz uygulama, ana dil en-US.
- Destek adresi: https://sofrato.vardan.systems/support (EN ve öbür diller), https://sofrato.vardan.systems/destek (TR). E-posta info@vardan.systems.
- Gizlilik: https://sofrato.vardan.systems/privacy (EN ve öbür diller), https://sofrato.vardan.systems/gizlilik (TR).
- Kullanım koşulları: https://sofrato.vardan.systems/terms (EN), https://sofrato.vardan.systems/kosullar (TR). App Store'da standart EULA yerine açıklamadaki bağlantı kullanılır.
- Pazarlama adresi: yalnız Türkçe sayfada https://sofrato.vardan.systems/ (ana sayfa şimdilik yalnız Türkçe). Öbür dillerde boş bırakılır.
- Play web sitesi alanı: https://sofrato.vardan.systems/support
- Kategori: App Store birincil Food & Drink, ikincil Lifestyle. Google Play: App, Food & Drink.
- Fiyat: uygulama ücretsiz; uygulama içi satın alma var, reklam yok.
- Adres sorulan yerde yalnız Sofrato kaydının alanı doldurulur. Google Play yayıncı profili, Google ödeme profili ve Apple geliştirici hesabı gibi hesap düzeyindeki adreslere dokunulmaz.

## Metinler ve görseller

- İngilizce `metinler-en.json` (en-US), Türkçe `metinler-tr.json` (tr), öbür diller `yerel/<dil>.json`. Biçim: `appstore{name,subtitle,promo,keywords,description}`, `play{title,short,full}`, `urunler{grup, <ürün>{ad,aciklama}}`.
- Mağaza kodları: App Store es → es-ES ve es-MX, pt → pt-BR, de → de-DE, fr → fr-FR ve fr-CA, it, ja, ko, id. Play es → es-ES ve es-419, pt → pt-BR, de → de-DE, fr → fr-FR ve fr-CA, it → it-IT, ja → ja-JP, ko → ko-KR, id, tr → tr-TR.
- Görseller: `gorseller-en/` ana dilde, `gorseller/` yalnız Türkçe sayfada; öbür diller İngilizceyi kullanır. App Store 6,9 inç `apple-1..6.png` (1290×2796), Play telefon `play-1..6.png` (1080×2160), `play-tanitim-1024x500.png`, `play-simge-512.png`. Sıra dosya numarasıdır.
- App Store geniş başlığı ("Header", isteğe bağlı, iOS 27 ve sonrasında sayfanın üstünde): `gorseller/apple-baslik-3840x1646.png`. Yazısızdır, bütün dillerde aynısı kullanılır; `baslik.mjs` çizer.
- Play'in "yapay zekâ ile üretildi" sorusu: karelerdeki yemek ve kamera fotoğrafları yapay zekâ ile üretildi, bu yüzden 1, 2, 3, 4, 5, 6 numaralı kareler ve tanıtım görseli için "AI-generated" işaretlenir. Simge çizimdir, işaretlenmez.
- Ürün inceleme görselleri: `gorseller-en/inceleme-<ürün>.jpg` (ürün kimliğinden "sofrato_" atılmış hâli).

## Ürünler ve fiyatlar

Abonelik grubu "Sofrato". Düzey 1: sofrato_bassef_aylik. Düzey 2: sofrato_sef_aylik ve sofrato_sef_yillik. Aile Paylaşımı kapalı, tanıtım fiyatı ya da ücretsiz deneme yok (ücretsiz dakika uygulamanın içinde).

| Ürün kimliği | Tür | Türkiye | Diğer ülkeler (ABD tabanı) | Verdiği | Play temel planı |
|---|---|---|---|---|---|
| sofrato_sef_aylik | 1 aylık abonelik | 349,99 TL | 6,99 $ | ayda 45 dk | sofrato_sef : aylik |
| sofrato_bassef_aylik | 1 aylık abonelik | 499,99 TL | 9,99 $ | ayda 65 dk | sofrato_bassef : aylik |
| sofrato_sef_yillik | 1 yıllık abonelik | 2.999,99 TL | 59,99 $ | ayda 45 dk | sofrato_sef : yillik |
| sofrato_ek_10 | tüketilebilir | 99,99 TL | 1,99 $ | 10 dk, süresiz | sofrato_ek_10 |
| sofrato_ek_30 | tüketilebilir | 249,99 TL | 4,99 $ | 30 dk, süresiz | sofrato_ek_30 |

- Fiyatın dayanağı: Türkiye dışı fiyatlar Mirac'ın 22 Ara 00.47 UTC kartı ("6,99 / 9,99 $, yıllık 59,99 $"; soruda "Türkiye fiyatı ve dakikalar aynı kalıyor"). Türkiye fiyatları ve dakikalar 20 Ara kartı ("Dakikalar 45/65/45, fiyat aynı", Atölyem ile aynı liste).
- Taban ülke ABD. Türkiye elle yazılır, öbür ülkeler mağazanın kendi çevirisiyle gelir. Türkiye fiyatının sonraki otomatik eşitlemede değişmemesi için App Store'da Türkiye ayrı fiyat olarak bırakılır.
- Play'de ürünler ancak bir paket yüklendikten sonra tanımlanır; kimlikler RevenueCat'tekiyle birebir aynı olmalı (`abonelik:temel plan`). Play'de taslak kalır, etkinleştirme satış kararıyla birlikte sorulur.
- Vergi kategorisi: App Store "App Store software" (varsayılan), Play "Digital app sales".

### Ürün inceleme notu (EN, beş üründe aynı)

> Adds live cooking time with the AI chef. In the app: Account > Subscription options. Extra minute packs are on the same screen below the plans. No sign-in is needed.

## Ülkeler

Google Gemini API yalnız Google'ın listesindeki yerlerde sunulabiliyor (ai.google.dev/available_regions). Gönderimden hemen önce liste yeniden okunur.

- App Store: 168 yer açık. Kapalı: Çin (CHN), Hong Kong (HKG), Makao (MAC), Rusya (RUS), Belarus (BLR), Myanmar (MMR), Afganistan (AFG). İran ve Küba Apple'ın listesinde yok. Yeni ülkelerin kendiliğinden açılması kapalı. Uygulama ve beş ürün aynı listeyi kullanır.
- Play: 169 yer açık. Kapalı: aynı yerler, İran, Küba ve "Rest of World".

## Yaş ve içerik yanıtları

### App Store yaş anketi

| Soru | Yanıt | Neden |
|---|---|---|
| Parental Controls | No | |
| Age Assurance | Yes | İlk açılışta 18 yaş onayı; mağaza zorunlu dediği yerde Declared Age Range |
| Unrestricted Web Access | No | Uygulamada tarayıcı yok; bağlantılar telefonun tarayıcısında açılır |
| User-Generated Content | No | Kullanıcıların içeriği başkasına gösterilmez |
| Social Media | No | |
| Messaging and Chat | No | Kullanıcılar birbiriyle konuşmaz; konuşulan yalnız yapay zekâ şef |
| Shared Location | No | |
| Advertising | No | |
| Profanity or Crude Humor, Horror/Fear | None | |
| Alcohol, Tobacco, or Drug Use or References | Infrequent | İki tarifte malzeme olarak şarap (mantarlı risotto, çıtır derili levrek) |
| Dating and Relationships | No | |
| Medical or Treatment Information | None | |
| Health or Wellness Topics | Yes | "Sağlıklı ve diyet" kategorisi, vejetaryen ve vegan süzgeci |
| Sexuality or Nudity, Violence (bütün sorular) | None | Bıçak yalnız mutfak aleti olarak görünür |
| Gambling, Simulated Gambling, Contests, Loot Boxes | No / None | |
| Age Categories and Override | 18+ | Gemini API ek şartları 18 yaş altını yasaklıyor |

- Made for Kids: hayır.
- Regulated medical device: hayır.
- Content rights: "Yes, it contains, shows, or accesses third-party content, and I have the necessary rights". Kullanıcının yapıştırdığı bağlantının başlığı, sahibi ve küçük görseli kaynak olarak gösterilir; video indirilmez, uygulamada oynatılmaz. Tarif, uygulamanın kendi sözleriyle yazılır.
- Export compliance: yalnız standart HTTPS (Info.plist'te ITSAppUsesNonExemptEncryption = false).

### Google Play "App content"

- Target audience: yalnız 18 and over. "Restrict Minor Access" açık. Çocuklara çekici mi: hayır.
- Content rating (IARC): kategori "All other app types"; şiddet, cinsellik, küfür, kumar, korku, nefret yok; alkol: malzeme olarak anılıyor, teşvik yok; kullanıcılar birbiriyle etkileşmez, konum paylaşılmaz; dijital satın alma var; sınırsız web erişimi yok. Üretken yapay zekâ sorulursa: evet, yemek konusuyla sınırlı sesli ve yazılı şef; uygunsuz yanıt uygulamadan bildirilir.
- Ads: yok. Advertising ID: kullanılmıyor.
- Health apps: "Nutrition and weight management". Google'ın tanımı yemek planlamayı da sayıyor ("planning meals, managing diets"): haftalık menü ve beslenme tercihi süzgeci var. Kalori ya da kilo takibi, sağlık verisi ve Health Connect yok.
- Financial features: yok. Government: hayır. News: hayır.

## App Review notu (EN)

No sign-in is required and there are no codes.

HOW TO TRY IT
1. Open the app and tap "Let's start". The consent screen names the service that receives camera images and voice (Google Gemini, through OpenRouter), links the privacy notice and asks the user to confirm they are 18 or older. Check both boxes, tap "I agree", choose a chef, then "Continue" and "Skip for now".
2. Pick any recipe, for example Menemen, and tap "Cook with the chef", then "Start cooking". Allow camera and microphone and tap "Call the chef".
3. Point the camera at a pan, a plate or any kitchen object and talk. The chef explains the step, answers questions, looks closer on request and sets timers.
Recipes, Fridge, Plan (weekly menu), Grocery list and Cooking journal work without the live chef.

FREE TIME
The live chef is free to try without a purchase: the app shows the available trial time on the welcome screen. During review, each new install gets 60 free live minutes.

SUBSCRIPTIONS AND CONSUMABLES
Account > Subscription options. Chef (monthly, 45 live minutes every month), Head Chef (monthly, 65), Chef annual (45 every month), and consumable packs of 10 and 30 extra minutes that never expire. Subscriptions also include daily use of "Cook what you see", which anyone can try a few times for free. Restore Purchases, Terms of Use and Privacy Policy are on the same screen.

AI
The chef is a Google Gemini model reached through our own server and OpenRouter. Audio and a camera frame every few seconds are sent only while the user cooks with the chef or asks a question. We do not store them; Google may keep them for up to 55 days for abuse monitoring. Users can report a response from the end screen after cooking and from Account > Help & legal. The live chef is limited to ages 18 and over; where the App Store requires age assurance, the app uses the Declared Age Range and closes the chef for minors.

COOK WHAT YOU SEE
The user pastes a link to a public cooking video or recipe page, or takes a photo of a dish. The AI reads the public post or page (for YouTube it can also watch the public video) and writes its own step-by-step recipe. The source is always shown and linked. Videos are not downloaded or played in the app.

Sofrato gives cooking help, not medical or dietary advice.

## Google Play "App access" (EN)

Play, giriş istemeyen ama ücretli bölümü olan uygulamadan da incelemecinin o bölümü ücretsiz deneyebileceği yolu istiyor (support.google.com/googleplay/android-developer/answer/15748846). Kullanıcı adı ve parola boş bırakılır, açıklama alanına şu girilir:

> No sign-in, no codes. Recipes, fridge, weekly menu and grocery list are free. The live AI chef works right after install: while in review, every install gets 60 free live minutes. To open the chef: tap "Let's start", check both boxes, "I agree", "Continue", "Skip for now"; pick a recipe, "Cook with the chef", "Start cooking", allow camera and microphone, "Call the chef". Works from any network; internet is required.

## Veri gizliliği beyanı (App Privacy / Data safety)

App Privacy'nin tek kaynağı `app-gizlilik.json`: App Store Connect'teki yanıtlar, iOS PrivacyInfo.xcprivacy ve bu tablo aynıdır (uygulama/test/gizlilik-bildirimi.test.ts denetler). Taslak kaydedilir, yayını ayrıca sorulur. İzleme yok, reklam yok, üçüncü taraf analitik yok.

| App Store | Google Play | Amaç | Ne |
|---|---|---|---|
| Audio Data | Audio: Voice or sound recordings | App functionality | Yalnız canlı şefle pişirirken ve Şefe sor'da |
| Photos or Videos | Photos and videos: Photos | App functionality | Canlı pişirmede kamera kareleri; tarif, yemek ve dolap fotoğrafları |
| Other User Content | App activity: Other user-generated content | App functionality, Personalization | Dolap malzemeleri, mutfak profili, şefin notları, okunan tarif, bildirim notu |
| Purchase History | Financial info: Purchase history | App functionality, Analytics | Abonelik ve ek dakika (RevenueCat) |
| Coarse Location | Location: Approximate location | App functionality, Analytics | Yalnız ülke: RevenueCat, uygulama ona doğrudan bağlandığı için IP adresinden belirler; konum izni istenmez |
| Device ID | Device or other IDs | App functionality, Analytics | Uygulamanın ürettiği rastgele kimlik |
| Product Interaction | App activity: App interactions | App functionality, Analytics | Pişirme kayıtları; kimliksiz günlük açılış sayacı |

- App Store: yedisi de "linked to the user", hiçbiri izleme için değil.
- Play'de iki türe bir amaç daha eklenir: "Device or other IDs" ve "Purchase history" için "Fraud prevention, security, and compliance" (ücretsiz sürenin yeniden başlamaması; satın alma kayıtlarının vergi ve tüketici mevzuatı için saklanması). Apple bunu App Functionality içinde sayar.
- Play: yedisi "collected"; "shared" değil (Google, OpenRouter ve RevenueCat adımıza işleyen hizmet sağlayıcı). Ses ve fotoğraf "processed ephemerally" işaretlenmez: Google 55 güne kadar tutabilir. Ses, fotoğraf ve kullanıcı içeriği isteğe bağlı (kullanıcı şefi çağırmazsa gitmez); cihaz kimliği, uygulama etkileşimi, satın alma geçmişi ve yaklaşık konum zorunlu (son ikisini RevenueCat bütün müşterilerinden ister, kapatılamaz: revenuecat.com/docs, Google Play Data Safety ve Apple App Privacy sayfaları).
- Aktarımda şifreleme: evet. Silme: uygulamada Account > Delete my data ve https://sofrato.vardan.systems/support sayfasındaki e-posta yolu.
- "Saklanmıyor" denmez: Sofrato saklamaz, Google kötüye kullanım denetimi için 55 güne kadar tutabilir.

## Sürüm notu (Play üretim, 1.0.0)

`surum-notu-play.txt`: mağaza sayfasıyla aynı 12 dilde, Play Console'un "Release notes" kutusuna olduğu gibi yapıştırılır. App Store ilk sürümde not istemez.

## Test notu (TestFlight ve Play dahili test, 1.0.0 (6) ve (7))

Google Play sınırı 500 karakter; ikisi de altında.

TR:

> Yeni: ana sayfada Tariflerim. TikTok'tan, fotoğraftan ya da yazıdan okutulan tarifler orada durur, silinebilir. Dolapta daha doğru öneriler, bütün dillerde düzeltilmiş yazı ve ölçüler. Telefon çalınca, internet kesilince ya da uygulamadan çıkınca pişirme kaldığın yerden sürer. Abonelik ekranı inceleme için yakında açılacak. En çok canlı şefi merak ediyoruz: telefonu tezgâha yasla, tarif seç, "Şefle pişir"e dokun ve gerçekten pişir. Tencereyi doğru görüyor mu, sesi net mi, beklerken susuyor mu?

EN:

> New: My recipes on the home page. Recipes read from TikTok, a photo or text stay there and can be deleted. Better matches in Fridge, corrected wording and measures in every language. After a call, a lost connection or leaving the app, cooking picks up where you left off. The subscription screen will open soon for review. We most want to hear about the live chef: prop up your phone, pick a recipe, tap "Cook with the chef" and cook for real. Does it see the pan? Clear voice? Quiet when you wait?

## Gönderimden önce (sırayla)

Mirac 22 Aralık 2026 12.35'te satışı onayladı ("onay veriyorum satışa açılsın"). Hepsi yapıldı: App Store 14.55'te, Google Play 15.11'de incelemede. Yalnız 5. adım yapılmadı: Mirac 17.24'te kartta sınırın 50 $ kalmasını seçti.

1. Mirac RevenueCat'e App Store .p8 anahtarını ve Play hizmet hesabı JSON'unu yükler; denetim validate-app-credentials ile.
2. Yasal sayfaların satış metni (yenileme, iptal, ek dakika, RevenueCat) Mirac'ın onayıyla yayınlanır.
3. Sunucu 0.16.4 yayınlanır: inceleme süresi (cihaz başına 60 dk) ve RevenueCat genel anahtarları. İnceleme notundaki "60 while the app is in review" ancak bundan sonra doğrudur; o güne kadar gönderilmez.
4. Test ayarları geri alınır: ucretsiz_sn 600, ip_gunluk_sn 2400, desen_deneme 3, desen_cihaz_gunluk 10, desen_ag_gunluk 6.
5. Canlı şefin OpenRouter anahtarının 50 $ toplam sınırı yükseltilir.
6. App Privacy yayını, beş ürünün sürüm sayfasında seçilmesi, incelemeye gönderim. Google Play'de yönetilen yayın ilk yayından önce açılamaz: doğrudan üretim gönderimi, Google onaylayınca kendiliğinden yayına girer; seçenek önce kapalı test.
