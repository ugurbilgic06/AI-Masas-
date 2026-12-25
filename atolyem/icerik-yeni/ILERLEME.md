# Atölyem yeni içerik · ilerleme

Dal: `claude/project-thread-6gv04d` (oturum bu adı zorunlu kıldı; `claude/project-thread-ci1x4q` dalından açıldı). Yalnız `atolyem/icerik-yeni/` değişir. PR yok, main yok, her commit `[skip ci]`.

## Ders biçimi (var olan dosyalardan çıkarıldı)
- Dosya: `{surum, not, projeler: []}`. Atölye başına `<atolye>.json` (TR) ve `<atolye>.en.json` (EN, İngiliz yazımı; en-US'e sunucu çevirir).
- Ders: `id, baslik, alt, seviye, sure_dk, renk, kategori[], etiket[], bolge, malzemeler[], adimlar[], eklendi`. `foto` yazılmaz. `kalip`, `katalog`, `piksel` özel ekranlar içindir, yeni derslerde yok.
- Adım: `baslik` (en çok 40), `anlatim`, `kontrol`, isteğe bağlı `hedef`.
- `seviye` EN dosyasında da Türkçedir (Başlangıç, Orta, İleri). `id, seviye, kategori, etiket` iki dilde aynıdır; `bolge` çevrilir.
- EN malzemelerde iki birim: `5 × 20 cm / 2 × 8 in`; sıcaklık `75 °C (167 °F)`.
- `etiket`: `viral` ya da `kultur` rafa düşürür. Yeni derslerde `viral` yazılmadı, çünkü bugünkü ilgi ders başına ölçülmedi.

## Sunucu dersi hocaya nasıl veriyor (`sunucu/worker.js`)
- `atolyeleriDuzenle`: `hoca` ve `hoca_en` alanlarının (`rol, usta_dili, sayim, ornek, guvenlik`) her biri en çok 600 karakter; ad 40, kısa ad 20, açıklama 80, düğme 60. Aşan atölye atlanır.
- `talimat`: hocaya bütün malzemeler ve adım başlıkları (hedefleriyle) baştan verilir; `anlatim` ve `kontrol` yalnız o anki adım için verilir. Bu yüzden her adımın anlatımı kendi başına anlaşılır olmalı ve güvenlik sözü aletin kullanıldığı adımda durmalı.
- Hoca kamerayı birkaç saniyede bir kare görür. `kontrol` görülebilir bir şeyi sorar; görülemeyeni (sıcaklık, nem, sertlik) kullanıcıya sordurur.

## Dosyalar
- `harita.csv`: talep haritası. `kanit_erisim` "acildi" değilse sayfa açılamamıştır.
- `atolyeler-ek.json`: yeni atölyeler, `web/atolyeler.json` biçiminde, hepsi kapalı.
- `gorseller.csv`: her dersin bitmiş ürün fotoğrafı tarifi (görsel üretilmedi).
- `denetle.py`: `python3 -I atolyem/icerik-yeni/denetle.py`. `denetle-hesaplar.json`: her dersin sayı denklemleri, betik bunları hesaplar.

## Durum

### Aşama 1 · harita (bitti)
`harita.csv`: 141 satır, 141 ayrı kaynak; 140'ı araçla açılıp okundu, 1'i yalnız arama sonucu (Origami hayvanlar). Bazı sayfalar aracın saklı kopyasından okundu, sayılar bugünkü olmayabilir. `talep`, `zorluk`, `maliyet`, `guvenlik` ve `kamera` bizim yargımızdır; ölçülmüş değer değildir. Talep çoğunlukla tek sayfaya dayanır.

Sıralama puanı = 3 × talep (1-5) + kamera (iyi 3, kısmen 1,5, zayıf 0) + kolaylık (Başlangıç 2, Orta 1, İleri 0) + ucuzluk (düşük 2, orta 1, yüksek 0) - risk (düşük 0, orta 1, yüksek 3).

En güçlü 10 yeni atölye adayı (sayılar açılan sayfada yazan sayılardır):
1. **Çizim**: en ucuz malzeme, kamera sonucu tam görür. Temel çizim kursunda 540.949 öğrenci yazıyor.
2. **Makrome**: kesici dışında risk yok, düğüm sayısı kamerada sayılır. Duvar süsü kursunda 30.159 öğrenci.
3. **Çiçek ve bitki**: şönil çiçeğin arama ilgisi yüksek (eğilim sitesinin kendi tahmini: ABD'de ayda yaklaşık 27,1 bin arama, oynak). Kokedama kursunda 6.167, kapı çelengi kursunda 3.485 öğrenci.
4. **Dokuma**: mukavva tezgâhla neredeyse bedava başlar, çözgü ve sıra sayılabilir. Çerçeve tezgâh kursunda 8.389 öğrenci.
5. **Güzel yazı**: harf biçimi ve eğim kamerada açık görülür. Zarf yazısı dersinde 7.179 öğrenci.
6. **Keçe**: hazır keçe dikişi başlangıca uygun; bir kalıp mağazasında 3.511 satış. İğneyle keçelemede sertlik kamerada görülmez, iğne riski orta.
7. **Minyatür ve figür boyama**: figür boyama kursunda 27.064 öğrenci. Küçük parça ve yakın çekim gerektiği için kamera kısmen yardım eder.
8. **Yenileme ve dekupaj**: mobilya boyama kursunda 10.519 öğrenci. Büyük eşya kadraja sığmaz, toz ve vernik havalandırma ister.
9. **Sepet örme**: rattan kursunda 5.451 öğrenci. Sıra ve çubuk sayılır; gerginlik ancak elle anlaşılır.
10. **Mozaik ve cam boyama**: talep kanıtı daha zayıf (sayısız tarif sayfaları), ama sonuç kamerada iyi görülür. Yalnız hazır kesilmiş parçayla.

Listeye girmeyenler: ahşap yakma ve yontma, epoksi, beton (güvenlik), kart dokuma (kamera zayıf), bebek dönencesi (beşik üstü ip ve küçük parça).
Ders yazılanlar: 1-6, 9 ve 10. 7 ve 8 için atölye tanımı henüz yok.


### Aşama 2 · dersler (bitti)
467 ders, her biri TR ve EN. Var olan atölyeler: boya 37, dikiş 37, nakış 37, örgü 37, kâğıt 36, kil 36, boncuk 25, deri 25, mum-sabun 25. Yeni atölyeler: çiçek 25, çizim 25, makrome 25, dokuma 24, kaligrafi 24, keçe 24, mozaik 13, sepet 12.
1.000'e gidilmedi: ikinci okumada hâlâ hata çıktığı için yeni ders yerine var olanların hepsi yeniden okundu.

### Aşama 3 · denetim (bitti)
- `denetle.py`: 467 derste 0 hata, 0 uyarı. Betik biçimi, sayıları ve listeleri denetler; dersin gerçekten yapılabildiğini kanıtlamaz.
- Okumaları, dersi yazmamış alt ajanlar yaptı. Kararlar düzeltmeden önceki hâle göredir; bulunan hatalar iki dilde düzeltildi.
- İlk okuma: 467 dersin hepsi. İlk 359 derste 110 bitirir, 216 takılır, 33 bitiremez; kalan 108 derste 7 bitiremez.
- İkinci okuma: 467 dersin hepsi. 250 bitirir, 210 takılır, 7 bitiremez.
- Üçüncü yoklama: 33 ders (o 7 ders ve rastgele 26). 7 dersin hepsi bitirir. Rastgele 26'da 22 bitirir, 4 takılır, 0 bitiremez. Okunmayan derslerde de benzer oranda küçük eksik kalmış olabilir.

### Denenmemiş ve zayıf yerler
- **Hiçbir ders gerçek malzemeyle denenmedi.** Denetim yalnız okuma ve hesapla yapıldı.
- Tahmin olanlar: ip, iplik ve tel tüketimi, süreler, kuruma ve donma süreleri, taşıma sınırları (raf, file, çanta askısı 1 kg; ayna 500 g), renk karışımları, keçede çekme oranı.
- Önce gerçek malzemeyle denenmesi iyi olanlar: `tig-granny-sapka` (57 cm başa dar gelebilir), `makrome-kitap-ayraci` ve makrome servis altlığı (ip payı çok az), sepet gazete rulosu (örgü boyu payı az), kille kaplı kavanoz (kururken çatlama), deri perçin ve çıtçıtları (boy markaya göre değişir), `dikis-pijama-sortu`, `dikis-acik-hirka`, `tig-buzgulu-kova-canta`.
- Mozaikte derz tozu ve suyu gramla yazıyor, listede tartı yok. Yakma adımı olan mum derslerinde çakmak ya da kibrit listede yok; var olan mum dersleri de yazmıyor.
- Talep puanları bizim yargımızdır ve çoğu tek sayfaya dayanır.
- Boncuk atölyesinde küpe, yüzük, kolye kategorisi yok; bu dersler en yakın kategoride duruyor.
- 7. ve 8. adayın (minyatür boyama, yenileme ve dekupaj) atölye tanımı yok.
