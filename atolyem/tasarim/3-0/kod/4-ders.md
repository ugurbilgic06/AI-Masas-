# Görev 4: onay, hazırlık, canlı ders, göster, adım tamam, ders sonu
Bakılacak: onay, hazirlik, ders, goster, kontrol, sonu; `ses.js`, `hareket.html`.
- `Onay.svelte`: onay referansı (metinler aynı).
- `Canli.svelte` + `Gosterim`: kamera tam ekran. Sıra: önce şu anki hareket (büyük, en az 45 px üstten aralıklı, en çok iki satır; hocanın
  notu varsa o, yoksa adımın anlatımı), sonra sayı; övgü yalnız seste. Usta yüzü ve adı, "Hoca bakıyor" görünür; düğmeler 64 px, yazı 20 px;
  süre "9 dk". Bağlanıyor, mola, süre bitiyor, izin reddi, bağlantı hatası, hedefsiz/serbest ders, altyazı, yakından bak, adım listesi ve
  bildir girişleri dahil bugünkü bütün hâl ve eylemler kalır. Uzun metinlerde yazı küçülür, hiçbir şey taşmaz.
- Adım tamamlanınca: "Adım N tamam" + sayaç (kontrol referansı), tahta tık sesi (`ses.js` içindeki `tahta.bitti`; dersin var olan
  AudioContext'ini `ders/ses.ts` üzerinden kullan, mikrofonu ve hocanın sesini bozmasın) ve kısa titreşim. Ses için birim testi ekle.
- `DersSonu.svelte`: sonu referansı ("Proje bitti!" + ürün + usta alkışlıyor + hocanın son notu). Proje bitmemişse, süre bittiyse, hata ve
  yaş sonuçlarında aynı dilde bugünkü içerik ve eylemler (devam et, abonelik, ek dakika, davet, hatırlatma, paylaş) kalır; kutlama yalnız proje bitince.
