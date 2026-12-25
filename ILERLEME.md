# İlerleme: Sofrato denetimi

Dal: `claude/hesapa-sofrato`, taban `claude/project-thread-znysq4`. Birleştirilmedi, yayımlanmadı.

## 5.1 Tarifler (bitti)
- 55 tarif ve 40 çevirisi okundu. Altı tarifte yanlış vardı: ördek göğsü (kanatlı için 74 °C), levrek (63 °C), pad thai (filiz süresi, gluten), ayva ve portakal reçeli (kavanoz ters çevrilmez, kaynar suda tutulur), tabağa sunum (süt alerjeni). On tarife eksik uyarı eklendi (histamin, bal, 2 saat kuralı).
- Değişiklikler 41 dilde yapıldı. Yeni betik `sofrato/deneme/tarif-denetle.mjs`.
- Çevirileri "sofrato-ceviri" iş akışı sunucudan yeniden yazar: birleştirdikten sonra değişen tarifler sunucuda yeniden çevrilmeli.

## 5.2 Yeni beş özellik (bitti)
- Aramada anlamsız yazıya (yalnız noktalama, rakam ya da emoji) artık şef önerilmiyor; Çince, Japonca ve Korecede iki harfli yemek adı şefe yazdırılabiliyor, Çince ve Japoncada kelime içindeki eşleşme de bulunuyor. Arama kutusu sunucunun aldığı 60 harfle sınırlı.
- Şefin yazdığı tariflerde malzeme adı yalnız Türkçede küçük harfe çevriliyor ("Italian" artık "ıtalian" olmuyor).
- Şef okulu karnesinde uzun ders adları dar ekranda kesilmiyor.
- 41 dil, 320, 360 ve 390 piksel, 15'er ekran: taşma yok.
- `tavan.mjs` artık kendi istediği ayarı (tarif okuma açık) kendisi açıyor.

## Sırada
- Bu dalda bekleyen iş yok. Gerçek telefon, gerçek şef ve paket derlemesi denenmedi.
