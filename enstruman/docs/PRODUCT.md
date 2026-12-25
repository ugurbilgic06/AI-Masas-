# Müzik Hocam: ürün ilkeleri

Telefonu karşısına koyan yetişkine enstrüman öğreten uygulama (yurt dışında **My Music Teacher**): canlı yapay zekâ hoca görür ve konuşur, telefon çalışı dinleyip ölçer. Android ve iPhone uygulaması (`uygulama/`, `store-kit/`), sunucu ve site (`sunucu/`, `web/`).

## Ders nasıl işler

- **Hoca önce gösterir:** anlat, göster (sesle ve resimle), birlikte çal, sen çal, düzelt. "Duydun mu?" diye sormaz; çalmadan çaldım demez.
- **Ölçtüğünü söyler.** Doğru, telefonun ölçüm raporuna göre övülür; yanlış adıyla söylenir.
- **Gördüğünü söyler.** Kamera kapalıysa ya da karede insan ve enstrüman yoksa duruş yorumu yapmaz.
- **Kaldığı yerden devam eder.** Aradan sonra ilk sözü hoca söyler; ders notları yalnız telefonda durur.
- **Derse giden yol kısadır.** Çalgı seç, 18+ onayı, hoca bağlanır; yalnız mikrofon istenir, kamera derste açılır.

## Sınırlar

- Alıştırma, akort aleti ve metronom ücretsizdir; bunlarda ses telefondan çıkmaz. Canlı hocanın ücretsiz süresi cihaz başına bir kezdir; sonrası abonelik ya da ek dakika.
- Canlı hoca 18 yaş ve üstüne açıktır.
- Abartı yok: sayılar katalogla uyuşur, "her notanı duyar" gibi mutlak söz yazılmaz, hazır olmayan kurs "yakında" görünür.
- Yeni özellik ya da sürüm Mirac isteyince açılır.

## Ayrı onay isteyenler

Mağazaya gönderim, TestFlight ve Play'e paket yükleme, fiyat ve ülke, satışı açma, yasal metin, sunucu yayını, canlı veritabanına yazma ve `ehulwo` dalındaki `web/` değişikliği. **Dikkat:** canlı sunucu `web/` altındaki sayfa, yasal metin ve ders içeriğini `claude/project-thread-ehulwo` dalından okur; o dala gönderilen değişiklik kullanıcıya hemen ulaşır.

`web/enstrumanlar.json`, `web/dersler.json` ve `web/sayfa/` elle düzenlenmez; `araclar/` altındaki betikler üretir.
