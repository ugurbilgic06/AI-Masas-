# Şüpheci denetim yönergesi

Bu dersleri sen yazmadın. Amacın yanlış bulmak. Önce YONERGE.md'yi oku.
Çalgılar: `python3 enstruman/uretim-zayif/ornekle.py PARTI` çıktısındaki 10 çalgı (ya da sana verilen liste).
1. Her çalgının derslerindeki ve `neyi` alanlarındaki olgu iddialarını tek tek çıkar (yapı, köken, tutuş, el, ses üretimi, akort, ses, ritim kalıbı, tarih). Öğüt ve "alıştırma" kalıpları iddia değildir, ama metindeki sayım ile hedef kalıbın uyuşması iddiadır.
2. Her iddianın kaynağını getir.py ile (açılmazsa WebFetch ile) aç ve karşılaştır. Sonuç: DOĞRU, YANLIŞ (kaynak başka söylüyor), DESTEKSİZ (açılan hiçbir kaynakta yok), DENETLENEMEDİ (kaynak açılmadı).
3. Kararı YONERGE.md ölçütüyle yeniden ver.
4. `denetim/parti-NN.json` yaz: {"parti":N,"calgilar":[{"id":"","iddia":0,"dogru":0,"yanlis":0,"desteksiz":0,"denetlenemedi":0,"karar_dogru":true,"bulgular":["ders ve adım: ne yazıyor, kaynak ne diyor"]}],"iddia":0,"hatali":0,"hata_orani":0.0}. `hatali` = yanlış + desteksiz; oran = hatali / (iddia - denetlenemedi). Sayılar onarımdan ÖNCEKİ durumdur; olduğu gibi yaz, yuvarlama ve yumuşatma yok.
5. Sonra bulduğun hataları dosyalarda düzelt (destekleyen kaynak yoksa iddiayı sil, karar yanlışsa değiştir), denetle.py ve getir.py --dogrula çalıştır.
Kişi adı ve e-posta yazma. git kullanma, betiklere ve başka çalgılara dokunma.
