# İlerleme: Sofrato denetimi

Dal: `claude/hesapa-sofrato`, taban `claude/project-thread-znysq4`. Birleştirilmedi, yayımlanmadı.

## 5.1 Tarifler (bitti)
- 55 tarif ve 40 çevirisi okundu. Altı tarifte yanlış vardı: ördek göğsü (kanatlı için 74 °C), levrek (63 °C), pad thai (filiz süresi, gluten), ayva ve portakal reçeli (kavanoz ters çevrilmez, kaynar suda tutulur, yüksek yerde daha uzun), tabağa sunum (süt alerjeni). Az pişmiş yumurta (6 tarif), bal (3), histamin (1) ve buzdolabına 2 saat (7) uyarıları eklendi ya da tamamlandı.
- Değişiklikler 41 dilde yapıldı. Yeni betik `sofrato/deneme/tarif-denetle.mjs`: 0 yanlış.
- Birleştirdikten sonra sunucuda önce "ceviri_kur" (tarif, 40 dil) çalışmalı: depodaki metni esas alır. Yeniden çevirtmek elle yazılan cümleleri siler. Çeviri iş akışını ondan önce tetiklemeyin.

## 5.2 Yeni beş özellik (bitti)
- Aramada anlamsız yazıya (yalnız noktalama, rakam ya da emoji) artık şef önerilmiyor; Çince, Japonca ve Korecede iki harfli yemek adı şefe yazdırılabiliyor, Çince ve Japoncada kelime içindeki eşleşme (Çincede tek harfte de) bulunuyor. Arama kutusu sunucunun aldığı 60 harfle sınırlı.
- Şefin yazdığı tariflerde malzeme adı yalnız Türkçede küçük harfe çevriliyor ("Italian" artık "ıtalian" olmuyor).
- Şef okulu karnesinde uzun ders adları dar ekranda kesilmiyor.
- 41 dil, 320, 360 ve 390 piksel, 15'er ekran: taşma yok.
- `tavan.mjs` ve `gor.mjs` artık istedikleri yerel ayarları kendileri açıyor. `davet.mjs` eski ekran adlarını kullandığı için geçmiyor; davetin sunucu yolu ayrıca denendi, çalışıyor.

## Sırada
- Bu dalda bekleyen iş yok. Gerçek telefon, gerçek şef ve paket derlemesi denenmedi.
