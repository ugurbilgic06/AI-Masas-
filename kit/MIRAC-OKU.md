# AI Masası v3.1 — Uygulama kiti (Miraç için)

Bu depo, AI Masası'nı Google Play'de ve App Store'da yayınlamak için gereken her şeyi içerir.

**Uygulamanın tamamı deponun kökündeki `index.html` dosyasıdır** (tek dosya, framework yok). Android, iOS ve web aynı dosyayı çalıştırır; yalnızca dıştaki kabuk farklıdır. Uygulamada bir şeyi değiştirmek için yalnızca `index.html` düzenlenir.

## Depodaki klasörler

| Yer | İçerik |
|---|---|
| kök (`index.html`, `*.js`, simgeler) | Uygulamanın kendisi + web sürümü (GitHub Pages bu klasörü yayınlar) |
| `gizlilik.html` | Mağazaların istediği gizlilik politikası sayfası |
| `kit/android/` | Android Studio projesi (WebView kabuğu + `window.Android` köprüsü, Java) |
| `kit/ios/` | iOS kabuğunu kurma rehberi ve köprü sözleşmesi |

Web sürümü: https://ugurbilgic06.github.io/AI-Masas-/
Gizlilik politikası linki: https://ugurbilgic06.github.io/AI-Masas-/gizlilik.html

---

## 1) Google Play

Gerekenler: Android Studio (güncel), Google Play Console geliştirici hesabı.

### Derleme
1. Android Studio → **Open** → `kit/android` klasörünü seç. İlk açılışta Gradle kendini kurar (Gradle wrapper yoksa Android Studio önerince "OK" de).
2. `app/build.gradle` içinde **`applicationId`**'yi kendi yayıncı adına göre belirle (ör. `com.pixelsius.aimasasi`). **Play'e ilk yüklemeden sonra bir daha değiştirilemez.**
3. Derleme sırasında `syncWeb` görevi kökteki `index.html` ve kütüphaneleri otomatik olarak `assets/www` içine kopyalar ve web sürümüne özel satırları çıkarır. Elle kopyalamaya gerek yok.
4. Önce telefonda dene: **Run ▶**.
5. Mağaza paketi: **Build → Generate Signed App Bundle / APK → Android App Bundle (.aab)**.
   - Burada bir **yükleme anahtarı (upload key)** oluşturulur. Anahtar dosyasını ve şifresini güvenli yerde sakla; **depoya koyma** (`.gitignore` zaten engelliyor).
   - Play Console'da **Play App Signing** açık kalsın: asıl imza anahtarını Google saklar, upload key kaybolursa sıfırlatılabilir.

### Play Console'da
- Uygulamayı oluştur → `.aab`'ı önce **Dahili test** kanalına yükle, telefonunda dene, sonra **Üretim**'e geçir.
- **Gizlilik politikası:** yukarıdaki `gizlilik.html` linki. (İletişim e-postası sayfada `pixelsiusstudios@gmail.com`; farklı olacaksa `gizlilik.html`'i düzenle.)
- **Veri güvenliği formu:** Geliştirici veri **toplamaz** ve **paylaşmaz**. Kullanıcının mesajları, kullanıcının kendi API anahtarıyla doğrudan seçtiği yapay zeka sağlayıcısına gider; kayıtlar cihazda kalır.
- **İzinler:** Mikrofon yalnızca sesle yazma için; ön plan hizmeti (dataSync) uzun araştırmalar ekran kapalıyken kesilmesin diye. Play bunun gerekçesini sorarsa: "Kullanıcının başlattığı uzun yapay zeka görevinin tamamlanması".
- **Hedef kitle:** 13 yaş altına yönelik değil. İçerik derecelendirme anketini doldur.
- **Hesapsız giriş:** Uygulama hesap istemez; Play inceleme ekibine "kendi OpenRouter anahtarınızı ⚙ Ayarlar'a girin" notunu ve gerekirse bir test anahtarı ver.

### Sürüm güncellemek
`index.html`'i güncelle → `app/build.gradle`'da `versionCode`'u bir artır (31 → 32), `versionName`'i değiştir → yeni `.aab` → Play Console.

---

## 2) App Store (iOS)

`kit/ios/README.md` dosyasını oku. Kısaca: Xcode'da WKWebView'li küçük bir kabuk açılır, web dosyaları içine konur ve aynı `window.Android` köprüsü Swift ile yazılır. Claude Code'a o dosyayı verip "bunu uygula" demek yeterli.

---

## Bilinmesi gerekenler

- **Anahtarlar:** Uygulamada hiçbir API anahtarı yok. Her kullanıcı kendi OpenRouter (ve mikrofon için OpenAI) anahtarını ⚙ Ayarlar'dan girer; anahtar yalnızca o cihazda saklanır.
- **Android kabuğunun durumu:** Java kodu v2.7 kabuğudur; v3.0'daki mikrofon düzeltmesi (Android 13+ kesintisiz dinleme, doğru sessizlik ayarları, dinlerken bip seslerini kısma, cihaz içi tanıma) bu kopyaya yeniden yazıldı. Bu proje bu ortamda derlenip denenmedi: ilk derlemede küçük bir hata çıkarsa Android Studio'nun gösterdiği satırı düzeltmek yeterli olur. Mikrofonu ilk denemede mutlaka telefonda test et.
- **Web araması:** Uygulama (Android/iOS) aramayı doğrudan yapar, engel yok. Yalnızca tarayıcı sürümünde (GitHub Pages) arama daha zayıftır; Netlify'da `_redirects` dosyası bunu çözer.
- **İsim:** Yayından önce "AI Masası" adının Google Play, App Store ve TÜRKPATENT / USPTO kayıtlarında çakışmadığını kontrol et. İlk taramada mağazalarda aynı adlı bir uygulama görünmedi, marka kayıtları ayrıca bakılmalı.
- **Uğur'un kendi APK'sı:** Uğur kendi telefonundaki sürümü Mac'inde kendi anahtarıyla imzalıyor. Mağaza sürümü farklı bir `applicationId` ve Play imzası ile gelirse ikisi aynı telefonda yan yana durabilir.
