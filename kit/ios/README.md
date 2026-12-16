# AI Masası — iOS uygulaması (App Store / TestFlight)

iOS kabuğu henüz yazılmadı; bu klasör onu kurmak için gereken her şeyi anlatır. Uygulamanın kendisi yine deponun kökündeki `index.html`'dir, iOS tarafı yalnızca onu açan ince bir kabuktur.

Gerekenler: Mac, Xcode (güncel), Apple Developer hesabı.

## Yöntem

1. Xcode'da yeni bir **iOS App** (SwiftUI ya da UIKit) projesi aç. Bundle ID örneği: `com.<sirket>.aimasasi`.
2. Deponun kökündeki web dosyalarını (`index.html`, `*.js`, simgeler) projeye `web/` klasörü olarak ekle (*Create folder references*).
   `index.html` içindeki `<script>window.AIM_WEB=1</script>` satırını uygulama kopyasından sil: o satır yalnızca tarayıcı sürümü içindir.
3. Sayfayı **WKWebView** ile, bir `WKURLSchemeHandler` üzerinden `app://masa/index.html` adresinden sun (dosyalar Bundle'daki `web/` klasöründen).
4. JavaScript'e **`window.Android`** adlı köprüyü ver (aşağıdaki sözleşme). Uygulama bu köprüyü görünce "yerel uygulama" moduna geçer: web araması engelsiz çalışır, dosyalar kaydedilir, kayıtlar kalıcı olur.
   - `WKUserScript` (documentStart) ile `window.Android` nesnesini tanımla; çağrıları `webkit.messageHandlers.bridge.postMessage(...)` ile Swift'e ilet.
   - Swift'ten JS'ye cevap: `webView.evaluateJavaScript("window.__cb[id](status, base64)")`.
   - Senkron dönen yöntemler (`kvGet`, `kvSet`, `saveFile`, `share`, `openUrl`, `busy`): WKWebView'da senkron mesaj yok. En kolayı tüm `kvGet` verisini sayfa açılırken user script ile önceden yüklemek (`window.__kv={...}`), `kvSet`'i asenkron yazmak; diğerleri hemen `'ok'` dönüp işi arka planda yapar.
5. Info.plist: `NSMicrophoneUsageDescription` ve `NSSpeechRecognitionUsageDescription` (ses kullanılacaksa).
6. Simge: `icon-512.png`'den 1024×1024 App Store simgesi üret (Xcode → Assets → AppIcon).

**Claude Code ile:** Bu dosyayı ve `kit/android/` klasörünü Claude Code'a ver ve şunu söyle:
"Bu köprü sözleşmesini WKWebView + Swift ile iOS için uygula, deponun kökündeki web dosyalarını Bundle'a koy, Xcode projesini kit/ios/ altına oluştur."

## Yayın (TestFlight → App Store)

1. Xcode → *Signing & Capabilities* → Apple Developer takımını seç.
2. *Product → Archive* → *Distribute App* → *App Store Connect*.
3. App Store Connect'te uygulamayı oluştur; TestFlight ile önce kendi telefonunda dene.
4. Gizlilik politikası linki: deponun GitHub Pages adresindeki `gizlilik.html`.
5. "App Privacy" formu: geliştirici veri **toplamaz**; mesajlar kullanıcının kendi anahtarıyla doğrudan yapay zeka sağlayıcısına gider.

### Köprü sözleşmesi (`window.Android`)

Tüm metin gövdeleri **base64 (UTF-8)** olarak döner.

| Yöntem | Ne yapar | Dönüş / geri çağrı |
|---|---|---|
| `http(id, url, method, headersJson, body)` | HTTP isteği (CORS yok, istediğin başlıkları gönder: User-Agent, Referer dahil) | `window.__cb[id](status, base64Body)` · hata: `status = -1`, gövde = hata metni |
| `httpStream(id, url, method, headersJson, body)` | SSE akışı (model cevapları) | Her parça: `window.__sc[id]('d', base64Chunk)` · bitti: `('end','')` · HTTP hatası: `('e', base64("STATUS\nGÖVDE"))` · bağlantı hatası: `('x', base64(mesaj))` |
| `cancel(id)` | Süren isteği iptal et | — |
| `kvGet(key)` | Kalıcı kayıt oku | metin ya da `null` (senkron) |
| `kvSet(key, value)` | Kalıcı kayıt yaz; `value = null` ise sil | `'ok'` |
| `saveFile(name, base64Data, mime)` | Dosyayı kaydet / paylaş (iOS'ta paylaşım sayfası uygun) | kaydedilen yol ya da `'HATA: …'` |
| `share(text)` | Metni paylaş | `'ok'` |
| `openUrl(url)` | Linki dış tarayıcıda aç | `'ok'` |
| `busy(on)` | Uzun iş sürüyor: ekranı / uygulamayı uyutma | `'ok'` |
| `srStart(lang)` / `srStop()` / `srCancel()` | Ses → yazı (isteğe bağlı) | Olaylar: `window.__sr(tip, base64Metin)` — tipler `ready`, `begin`, `partial`, `end`, `final`, `error` (kod: `'6'` konuşma yok, `'7'` anlaşılamadı, `'9'` izin yok); ses seviyesi `window.__srRms(sayı)` |
| `ttsSpeak(text, lang)` / `ttsEnd(token)` / `ttsStop()` | Sesli okuma (isteğe bağlı) | `window.__tts('start','')`, kuyruk bitince `window.__tts('done', base64(token))`, dil yoksa `('nolang', …)` |

- `srStart` ve `ttsSpeak` tanımlı değilse uygulama mikrofonu ve sesli okumayı gizler; ilk sürümde atlanabilir.
- iOS'ta ses → yazı için `SFSpeechRecognizer` (+ `AVAudioEngine`), sesli okuma için `AVSpeechSynthesizer` kullanılabilir.
  Kesintisiz sesli sohbet: `final` geldikten sonra uygulama `srStart`'ı tekrar çağırır; arada okuma varken mikrofonu kapalı tut.
- Info.plist: `NSMicrophoneUsageDescription`, `NSSpeechRecognitionUsageDescription` (ses kullanılacaksa).
- Örnekler: `kit/android/app/src/main/java/com/aimasasi/app/MainActivity.java` (her yöntemin Java hâli).
  Masaüstü sürümünde ses → yazı OpenAI ile, okuma işletim sisteminin sesiyle yapılıyor.
