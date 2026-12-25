# Çeviri denetimi: Müzik Hocam, Atölyem, Sofrato

## Taban

- Sofrato: `claude/project-thread-071jw8` (hesapa-sofrato ve znysq4'ü içerir)
- Müzik Hocam: `claude/project-thread-9yx0u3` (hesapa-muzik ve 577agp'yi içerir)
- Atölyem: `claude/project-thread-ci1x4q` (hesapa-atolyem'i içerir)
- Üçü bu dalda birleştirildi (`2633fe38`). Daha yeni dallarda yalnız ders ve tarif içeriği vardı, alınmadı.
- Evpark-si bu oturuma bağlı değildi, atlandı. Bu üç uygulama orada yok.

## Dosyalar

- `topla.mjs` metinleri çıkarır (dil, anahtar, metin). `denetle.mjs` anahtar, yer tutucu, etiket, çoğul biçim ve yasal metni denetler.
- `duzeltmeler/<dil>.json` her düzeltmenin eskisi, yenisi ve nedeni. `uygula.mjs` bunları sözlüklere yeniden işler.
- `ekran320.mjs` bütün ekranları, `teklif320.mjs` teklif ekranını sahte mağazayla 320 pt genişlikte dener.
- `SAYILAR.md`, `EMIN-DEGIL.md`, `ONERILER.md`, `GOMULU.md`.

DİKKAT: `enstruman-ceviri` ve `sofrato-ceviri` GitHub işleri sözlükleri yeniden üretirse elle yapılan düzeltmeler kaybolabilir. Sonra `node ceviri-denetim/uygula.mjs` çalıştırın; Atölyem (`en.ts`, `worker.js`) kodda düzeltildi.

## Çalıştırılan denetimler

- `denetle.mjs --taban=2633fe38`: 46.534 metin, 0 hata. 276 uyarı kaldı (uzunluk ve benzeri, hata değil). Yasal metinler tabanla aynı.
- `npm run kontrol`: Müzik Hocam 126 geçti, 3 atlandı (önceden de atlanıyordu); Atölyem 139 geçti; Sofrato 207 geçti.
- 320 pt ekran: Sofrato 41 dil × 27 ekran, Müzik Hocam 10 dil × 15, Atölyem tr/en/en-GB × 20. Hepsi geçti. Arapça ve İbranice ekranların bir bölümüne gözle bakıldı.
- 320 pt teklif ekranı (sahte mağaza, uzun fiyat): 41, 10 ve 3 dilde geçti.
- Bağımsız eleştiri iki tur: ilkinde 506, ikincisinde 43 ek düzeltme; aynı kusurun öbür dillerdeki eşi için 14 ek düzeltme yapıldı.

## Metin dışındaki düzeltmeler

- Çoğul biçimi ilk sayıya göre seçiliyor (ad önce geldiğinde yanlış biçim çıkıyordu).
- Rusça, Ukraynaca, Çekçe, Slovakça, Lehçede kesirden sonra doğru biçim ("½ стакана").
- Bengalce ve Marathide rakamlar tek yazımda. Almancada "C-Dur", "A-Moll".
- Müzik Hocam: çalgı seçici ve "Zusammen" düğmesi taşıyordu; dar ekranda ek dakika fiyatı ortadan bölünüyordu.
- Sofrato: Korece kumanda düğmeleri sözcük arasından bölünüyor; Felemenkçe ve Norveççe sekme adı kısaltıldı.
- 15 Türkçe metin düzeltildi; bunlar anahtar olduğu için kod ve bütün sözlükler birlikte değişti.

## Zayıf kalan ve denetlenemeyen

- Anadili konuşan bir insan bakmadı. Denetimi ve eleştiriyi yapay zekâ yaptı.
- Eleştirmenler ikinci turda da bir dilde düzeltilip öbüründe kalan eş kusurlar buldu; az sayıda daha olabilir.
- İkinci turdan sonra yapılan son 54 düzeltme (43 + 11 "Beslenme" başlığı) yeniden eleştirilmedi; yalnız betik ve ekran denemesinden geçti.
- Çekçe ve Ukraynacada "živý AI šéf / живий ШІ-шеф" biraz yapay; değişecekse yaklaşık 25 metin birlikte değişmeli.
- Müzik Hocam'da "Pes" ve "Tiz" hem akort göstergesinde hem vuruşta kullanılıyor. Tam çözüm anahtarı ikiye ayırmak.
- Telugu maydanoz adı tariflerdeki adla, Çince "Şef okulu" adı içerikteki adla aynı değil; tarif içeriğine dokunulmadı.
- Gerçek telefonda ve gerçek mağazada denenmedi. iOS ve Android derlenmedi. Android/iOS deneme betiklerinde değişen "End live lesson" düğme adı çalıştırılmadı.
- Yapay zekânın canlı söylediği cümleler, ders ve tarif içeriği, web sitesi, mağaza sayfası, hukuk sayfaları kapsam dışı.
- Mağazanın kendi ödeme penceresinin dili mağazadan gelir, denetlenemedi.
