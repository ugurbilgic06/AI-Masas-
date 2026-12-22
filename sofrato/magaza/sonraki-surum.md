# Sofrato: 1.0.0 (7)'den sonraki sürüm

Mağazadaki paket 4b0728a (1.0.0, yapı 7). Buradaki işler dalda durur, bir sonraki pakete girer. Uygulama dosyası değiştiren commit'ler `[skip ci]` ile itilir; paket hazırlanırken `YAYIN_KODU` ve `CURRENT_PROJECT_VERSION` artırılır.

## Dalda hazır

- Pişirme sonrası hatırlatma cümlesi 40 dilde bütün cümle oldu. Önceden gün sözü parçadan ekleniyordu ve İngilizcede "at Tomorrow around 1:55 PM" çıkıyordu.

## Görüldü, yapılmadı

- Gürültülü mutfak: uygulamanın gürültü tabanı (`taban`, motor.svelte.ts ve sohbet.svelte.ts) yalnız "sessizken" öğreniyor; 0,03'ten yüksek sürekli seste (davlumbaz, televizyon) her an konuşma sanıyor. Sonuçlar: saniyede bir kare (sunucu 0.16.6 fazlasını atıyor), sessizlikte beklemeye geçiş hiç başlamıyor, dakikalar boşa işliyor. Ölçüt sunucudaki `mikrofonKapisi`nden alınabilir (arka plandan sıçrayarak başlayan söz).
- Kare tasarrufu (sunucuda da yapılabilir): telefonun hoparlöründen çıkan şefin sesi mikrofonda "kullanıcı konuşuyor" sayılıyor, bu yüzden şef konuşurken de saniyede bir kare gidiyor. Gerçek Android derslerinde (22 Aralık) 71 saniyede 62, 229 saniyede 116 kare; uzun derste giriş jetonlarının %55'i görüntüydü. Şef konuşurken kare aralığını `kare_ms`'te (4 sn) tutmak yeter; kullanıcı konuşunca zaten yeni kare gidiyor. Yapmadan önce gerçek modelle maliyet ve "gördüğünü anlama" karşılaştırılır.
- Arkada televizyon varken bir ipucu: "Arkada konuşma duyuyorum; mikrofonu kapatıp Tencereme bak düğmesini kullanabilirsin." Şef televizyonun sustuğu anlarda ona da yanıt veriyor (yemeğe dönerek); talimatla azalmadı, sunucudan çözülemez.

- 320×568 ekranda aramanın ilk sonucu klavyenin 17-57 px altında kalıyor (kaydırınca görünüyor); "Tarifini çıkar" düğmesi yazarken klavyenin arkasında.
- Eski motorlarda `dialog::backdrop` karartması yok; iPhone SE'de adım başlığı boşluğu; pişirme defteri sayaçları SE'de Almanca, Yunanca ve Flemenkçede iki sıra; Malaycada hazırlık kartı ipucu düğmenin altında.
- "2'si harca, 2'si üstüne" gibi notlar porsiyonla ölçeklenmiyor; alışveriş listesi unun gramlarını birleştirmiyor.
- 320 px'te Tamilce, Bulgarca, Danca, Almanca, Macarca ve Korecede birkaç sözcük bölünüyor.
- Kullanıcının okuttuğu tarifler Keşfet aramasında ve Sofra kur'da çıkmıyor.
- Silinen tarifin zamanlayıcı bildirimi yine geliyor.
- Çeviri: Fransızca on bir kadar tarifte yer yer mastar kullanımı; bazı dillerde carbonara'nın ikinci seçeneği domuz pastırması; Tamilcede cihaz kimliği sözü; İbranice rıza metni eril.
- Gizlilik sayfasının İngilizcesi dolaba "Pantry" diyor, uygulama "Fridge" (yasal metin, değişikliği Mirac'a sorulur).
