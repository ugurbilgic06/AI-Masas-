# İnsan Oku · canlı beden dili hocası

Kullanıcı ön kamerayla prova yapar (iş görüşmesi, sunum, ilk tanışma, zor konuşma, satış, serbest).
Telefon iki saniyede bir kamera karesi ve mikrofon sesini gönderir; hoca (Gemini Live 1, OpenRouter
üzerinden) sesli ipucu verir, en önemli ipucunu ekrana yazar, prova sonunda karne çıkarır.
Türkçe (İnsan Oku) ve İngilizce (Read Anybody) aynı kodla çalışır.

Karar: Mirac 20 Ara 2026 02.19 UTC "Görüntülü hoca, 20 USD deneme" seçti, 02.20 UTC "hemen kuralım,
yarın 1-2 kişiyle denerim" dedi. Mağazaya gönderim ve satış açma ayrıca Mirac'ın yazılı onayıyla.

## Parçalar

- `sunucu/worker.js`: Cloudflare Worker `insanoku-canli` (alan: canli.insanoku.com).
  - `Merkez` (Durable Object): ayarlar, erişim kodları, OpenRouter anahtarı (OAuth, telefona gitmez),
    harcama tavanı (anahtarın `/v1/key` harcaması `harcama_tavan_usd`'yi geçemez), günlük süre tavanı.
  - `Oturum` (Durable Object): tek prova; telefon WebSocket'i ile OpenRouter Realtime arasında aktarım.
  - `Deneme` (Durable Object): sunucu içinden gerçek modelle uçtan uca öz deneme (alarm ile).
  - Cron her dakika: D1 `kayit` tablosundaki `tur='iste'` işlerini yürütür (aşağıda).
- `sunucu/sema.sql`: D1 şeması (`insanoku-canli-db`). Görüntü, ses ya da konuşma metni saklanmaz.
- `web/`: deneme sayfası (aynı kod uygulamanın web katmanına girecek). Worker bu dosyaları depodan,
  ayarlardaki `web_surum` commit'inden okur (boşsa dal).
- `deneme/`: yerel deneme (wrangler dev + sahte OpenRouter).

## Hoca kuralları

Yalnız görülen ve duyulan davranış: duruş, kameraya bakış, eller, yüz hareketleri, konuşma hızı,
dolgu sözcükleri. Duygu, niyet, kişilik, dürüstlük, sağlık çıkarımı yok; yalan tespiti, akıl okuma,
puan, kesinlik iddiası yok; dış görünüş yorumu yok; kadrajdaki başka kişi yorumlanmaz.
Ekranda her zaman "Yapay zekâ hoca · yanılabilir" yazar, "Bildir" düğmesi var (Google Play kuralı).
Başlamadan önce 18 yaş ve yurt dışına aktarım için açık rıza onayı alınır.

## Telefon ile sunucu arasındaki iletiler

Telefon → sunucu: `ses` (16 kHz PCM16, base64), `kare` (JPEG base64), `kontrol` ("Nasıl görünüyorum?"),
`durt` (sessizlik hatırlatması), `metin`, `karne`, `ping`, `bitir`.
Sunucu → telefon: `io.hazir`, `response.output_audio.delta` (24 kHz PCM16), `response.created`,
`response.done`, `io.altyazi`, `io.not` (ekran ipucu), `io.karne`, `io.uyari` (son 45 sn), `io.durdu`, `io.hata`.
Uygulama düğmelerinden gelen istekler modele "(Uygulama: ...)" diye başlayan kullanıcı mesajı olarak
gider; oturum talimatı (kurallar) her yanıtta korunur.

## Yerel deneme

```
cd deneme
npm i -g wrangler   # ya da npx
NODE_PATH=<ws paketinin node_modules'u> node sahte-model.cjs &
wrangler d1 execute DB --local --file ../sunucu/sema.sql
wrangler dev --local --port 8787 --test-scheduled
curl -X POST "http://127.0.0.1:8787/yonetim/ayar?kod=yerel" --data-urlencode "kodlar=TEST01:12:Yerel"
# tarayıcı: http://127.0.0.1:8787/?k=TEST01
```

## Kurulum (Cloudflare API, kod yazmadan)

Hesap 22a1b847941243d99cb5309552948969. Worker `insanoku-canli`, D1 `insanoku-canli-db`,
DO `Merkez`, `Oturum`, `Deneme` (SQLite), cron `* * * * *`, özel alan canli.insanoku.com.
Gizli: `YONETIM_KODU` (yönetim sayfası `/yonetim?kod=...`).

1. Değişikliği bu dala gönder, 40 haneli commit'i al.
2. D1'e iş ekle: `INSERT INTO kayit (zaman, tur, veri) VALUES (<ms>, 'iste', '{"is":"getir","ad":"worker","url":"https://raw.githubusercontent.com/ugurbilgic06/AI-Masas-/<commit>/insan-oku-canli/sunucu/worker.js"}')`
3. Bir dakika sonra `getir:worker:N` parçalarını birleştir (base64), sha256'yı yereldekiyle karşılaştır,
   betiği PUT et (bağlantılar: D1 `DB`, DO `MERKEZ`/`OTURUM`/`DENEME`, `IMAGES`; `keep_bindings: ["secret_text"]`).
   Önce açık prova olmadığına bak (`oturum` tablosunda `kapanis IS NULL` ve `bitis` son 90 sn).
4. Web dosyası değiştiyse yalnız ayar yeter: `{"is":"ayar","ayar":{"web_surum":"<commit>"}}`.

## İş kanalı (D1 `kayit`, `tur='iste'`)

- `{"is":"ayar","ayar":{...}}`: ayar kaydı (kodlar: `"KOD:dk:ad,KOD2:dk:ad"`, silmek için `"-"`).
- `{"is":"anahtar_durumu"}`: OpenRouter anahtarı ve harcaması.
- `{"is":"oz_test","kod":"<test kodu>","dil":"tr","senaryo":"gorusme","kare_url":"<OpenRouter görsel adresi>","sorular":["..."]}`:
  gerçek modelle prova; sonuç `tur='oz_test'` (hocanın sözleri, ekran notları, karne, dakika maliyeti).
- `{"is":"yol_test","yol":"/"}`: sitenin bir yolunu içeriden dener.
- `{"is":"getir","ad":"...","url":"<depo adresi>"}`: yayın için dosya alır.

## Mağaza sürümü için sonraki adımlar (onay gerekir)

- İnsan Oku uygulamasının web katmanına bu sayfanın eklenmesi (Capacitor; kamera ve mikrofon izin metinleri).
- Gizlilik metni, App Store gizlilik etiketi ve Play veri güvenliği formunun güncellenmesi
  (kamera, ses, üçüncü taraf yapay zekâ; Apple 5.1.2(i) açık izin ekranı).
- Pro/Ultra dakika hakları (RevenueCat), NZ ve ABD'de hukuk görüşüne kadar kapalı.
