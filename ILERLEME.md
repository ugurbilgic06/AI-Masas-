# İlerleme: Müzik Hocam denetimi

Dallar: `claude/hesapa-muzik` (taban `claude/project-thread-577agp`, uygulama ve katalog) ve `claude/hesapa-muzik-icerik` (taban `claude/project-thread-9yx0u3`, yalnız `enstruman/uretim-denetim/`). Birleştirilmedi, yayımlanmadı.

## 4.1 İçerik (bitti)
- Katalogdan sabit tohumla 100 kayıt iki kaynakla karşılaştırıldı; uygulamadaki 36 ders ile 84 pilot ders nota, perde, akor ve ritim yönünden denetlendi.
- Düzeltilen (on dilde): duduk, okarina, cuatro, hulusi, dutar. Yerli flütün Türkçe metninde bir yazım yanlışı. Kaynak `enstruman/araclar/katalog-uret.py`, çıktı `web/enstrumanlar.json`, çeviriler `web/ceviri/*.json`.
- Betikler `claude/hesapa-muzik-icerik` dalında: `ders-celiski.py`, `katalog-denetle.py`, aday düzeltmeleri `katalog-aday-duzeltme.json`.
- Çevirileri "enstruman-ceviri" iş akışı sunucudan yeniden yazar: birleştirdikten sonra sunucuda çeviri yenilenmeli.

## 4.2 Diller ve ekranlar (bitti)
- On dilde 320, 360 ve 390 piksel, 450 ekran: taşma yok.
- İlk ekranda dil paneli açılınca görünmeyen başlık ve üste binen "Başla" düğmesi düzeltildi; `deneme/pencere.mjs` bunu yakalıyor.

## 4.3 Yerel düzen (bitti)
- `npm run kontrol` ve `npx vitest run` geçiyor. Deneme betikleri: kapi, yazili-arac, kapi-olcum, ilk-yol, canli-ders, canli-gosterim, satin-alma, telli, baglanti, arka-ses, sunucu-deneme, pencere geçiyor.
- Metronom: uygulama arka plandan dönünce kaçan vuruşlar artık üst üste çalmıyor (`uygulama/test/metronom.test.ts`).

## Sırada
- Bu dalda bekleyen iş yok. Gerçek telefon, gerçek hoca ve paket derlemesi denenmedi. Bağlama tutuşuna bir hoca bakmalı.

## Sofrato yerel denemeleri
- Ekran görüntüleri için `sofrato/deneme/OKU.md` artık `vitrin.mjs` komutunu gösteriyor (`vitrin.test.ts`).
- `sofrato/deneme/vitrin.mjs` Hesap sekmesini açıp görünmesini bekliyor. Ekran ve panel eşleşmeleri `vitrin.test.ts` ile denetlendi.
