# Canlı ekran, Masa yönü (yama)

`canli-masa.patch`, `uygulama/src/ekranlar/Canli.svelte` içindir; canlı okuma düzeltmesi dala girince depo kökünden uygulanır: `git apply --3way mantia/tasarim/canli-masa.patch`. Görüntüsü: `canli-masa.jpg` (soldan: hazırlık, okuma, mola, zamanlayıcı önerisi; koyuda okuma ve bitiş).

- Betikte tek satır değişir: artık kullanılmayan `Yildizlar` içe aktarımının yerine `Nesne` gelir. Olaylar, koşullar, metinler ve erişilebilirlik etiketleri aynıdır.
- İşaretleme: altyazı görüntünün üstünden alttaki kâğıda indi; düğme ve satır başlarındaki simgeler kalktı. Türün plakasında ve kadraj satırında okunan nesnenin kendisi, molada rehberin madalyonu durur. Işık ve ses için gömük bir lamba yanar.
- Stil, dosyanın sonunda tek bölümdür ("Masa" yönü) ve üstteki kuralları ezer. Üstte yalnız kullanılmayan `.kontrol-simge` ve `.dogru` kuralları silinir.
- Düğmeler kabarık kâğıttır, basınca iner. "Interrupt" mürekkep düğmedir; "Finish" gelince mürekkep olan odur. Tek başına duran kamera, çevir ve kapat düğmelerinde işaret kalır.
- Altyazı kısa ekranda da hep görünür (bölüm onun arkasında kayar).
- Bakılan: 390 açık ve koyu, 320 koyu Almanca, 390 İbranice, 844x390 yatay. Okuma hâlleri ekranda elle kuruldu (sunucuya bağlanmadan). Gerçek telefonda ve süren bir okumada denenmedi.
