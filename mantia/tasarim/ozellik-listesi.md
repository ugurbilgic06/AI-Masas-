# Mantia: ekran ve özellik listesi (Masa tasarımı)

Yenilemeden önce çıkarıldı, uygulandıktan sonra ekranda bakılarak işaretlendi. İşlevi `deneme/ozellik.mjs` ve `deneme/uc.mjs` ile dokunarak denendi (25 Ara 2026). İşaretsiz satır denenmedi, nedeni yanında. Gerçek telefon, mağaza ve bildirim hâlleri tarayıcıda taklitle açıldı.

### Oku (ana ekran) ve alt menü
- [x] Tarih, selam ve ad; kalan ücretsiz süre, plan süresi ya da "Get minutes"
- [x] Ay evresi, burcu ve gerileyen gezegenler; dokununca Bugün
- [x] Servis ve çevrimdışı iletisi
- [x] Yedi okuma, süreleriyle; kapalı bölgede el falı yok
- [x] Yarıda kalan okuma, son okumayı sürdürme (ikisi de kapatılabilir), doğum bilgisi ekleme
- [x] Eğlence ve yapay zekâ bildirimi
- [x] Alt menü: beş sekme, etkin sekme; okumanın kısa açıklaması artık hazırlık ekranında

### Onay (adım 1)
- [x] Marka, slogan, dil düğmesi (birden çok dil varsa, aria-label)
- [x] Başlık, üç tanıtım maddesi (kamera, harita, gök) açıklamalarıyla
- [x] Begin düğmesi, ücretsiz dakika notu
### Onay (adım 2)
- [x] Geri, "Before you start", adım göstergesi (aria-label)
- [x] Dört dürüstlük maddesi (YZ, eğlence, giden veri, yüz yok)
- [x] 18+ kutusu, koşullar kutusu, Terms ve Privacy bağlantıları
- [x] Onay düğmesi (kapalı/açık), "Tick both boxes" bağlantısı kutulara iner
### Kurulum
- [x] Geri ya da Not now; ad, tarih, saat, bilmiyorum, şehir arama/sonuç/bulunamadı/seçili/değiştir
- [x] Tarih hatası, eksik alan bağlantısı, doğum adı ekleme, kaydet
- [x] Sonuç: büyük üçlü (Ay belirsiz "?", yükselen bilinmiyor), açıklama, dört değer, saat yok notu, giriş düğmesi
### Hazırlık
- [x] Geri, nesne, ad, kisa, gelenek, adımlar
- [x] Tarot açılım ve deste, I Ching para, fincan hazır mı seçimleri
- [x] El falı onayı: verilmemiş, verilmiş ve geri alma, kapalı bölge
- [x] (yeni) I Ching: paraları uygulama atar ("Throw for me"), altı çizgi deftere yazılır
- [x] Soru alanı, beş öneri, rehber ve değiştir, dil ve hafıza notları
- [x] Alt düğme: başlat, doğum bilgisi ekle, yeniden dene, dakika al, kapalı; süre ve izin notları, servis iletisi
### Abonelik
- [x] Kapat, başlık, faydalar, karşılaştırma tablosu, eğlence notu
- [x] Abone: kalan dakika, yenilenme, dakika ekle, yönet; inceleme erişimi
- [x] Kapalı bölge, çevrimdışı ve yeniden dene, yükleniyor, cihazda açılamıyor
### Teklif
- [x] Dönem seçimi, planlar (fiyat, dakika, aylık karşılığı), satın al, iptal notu, geri yükle, yasal metin, Terms, Privacy
- [x] Yükleniyor, yüklenemedi ve yeniden dene, ileti, dakika paketleri
### App
- [x] Kapalı bölge (Android'de inceleme girişi), yaş: küçük ve onay bekleyen, bildirim
### Paneller
- [x] Bildir (beş neden, not, gönder, kriz numaraları), Dakika, Dil, İnceleme (kod, hata), Rehber seçimi, panel kabuğu (kapat, perde)

### Bugün
- [x] uzun tarih, "Today" başlığı
- [x] başlık: "{burç} today" / abonede "Your reading" + "Personal"
- [x] doğum bilgisi yokken 12 burç seçimi (radyo, etiketli)
- [x] yorum: yükleniyor iskeleti, başlık, metin, hata, "Try again", çevrimdışı
- [x] paylaşım satırı
- [x] sabah hatırlatması daveti (aç, kapat)
- [x] çağrı: doğum bilgisi ekle / Mantia Plus
- [x] Ay: evre, yüzde, burç, anlam, boşta Ay, giriş saati
- [x] Coming up: yarın Ay, sıradaki olay
- [x] transitler (5, hepsini göster), boş hâl, Satürn dönüşü, Güneş dönüşü (yarın, o gün boyunca kutlama, ertesi gün gelecek yıl)
- [x] kişisel yıl, ay, gün ve anlamı
- [x] bu ay gökyüzü (31 gün): retrolar, duruş, evre, giriş; tutulmalar kendi bölümünde; hesap iskeleti
- [x] melek sayısı girdisi ve okuması
- [x] eğlence notu
- [x] (yeni) günün kartı: kapalı kart, dönme, düz/ters söz, deftere kayıt, gün dönünce yenilenme
- [x] (yeni) yeni ay niyeti: yazma (3 gün), düzenleme, ara günlerde satır, dolunayda geri bakış ve deftere not; bakılmayan niyet sonraki ay yenisi yazılınca deftere geçer
### Harita
- [x] kimin haritası, başlık, doğum bilgisi düzenleme
- [x] haritasız boş hâl ve düğmesi
- [x] 4 sekme (tablist)
- [x] çark, saat bilinmiyor notu
- [x] portre: davet, yazılıyor, hata, başlık/açılış, 5 bölüm, kilitli bölümler, imza, dayanaklar, paylaşım
- [x] büyük üçlü (saat yoksa ?), Ay belirsiz notu
- [x] gezegenler: işaret, burç, derece, ev, söz, R; AC, MC; ev sistemi
- [x] açılar, orb; element dengesi
- [x] Vedik: tanıtım, Ay/lagna/Güneş, nakşatra, daşa, 9 dönem
- [x] Çin: yıl burcu, dört sütun, gün ustası, beş element, Nine Star Ki
- [x] Numeroloji: yaşam yolu, doğum günü, ad sayıları ya da ad ekleme; Maya, Tay rengi, Kelt ağacı
- [x] paylaşım; rehberle konuş, önündeki yıl, yıldız haritası; eğlence notu
### Yıl
- [x] geri, başlık, tanıtım, bilgisiz hâl, saat bilinmiyor notu, iskelet
- [x] Now evleri; aylar; açılan satır (aria-expanded), sakin ay; eğlence notu
### Gökyüzü
- [x] geri (açıldığı sekmeye: Harita ya da Sen), başlık; paylaşım yalnız altta
- [x] kişisiz hâl, kişi seçimi, yükleniyor
- [x] harita: çizgi, ad, yönler, gezegen, Ay; başlık, yer, saat, koordinat
- [x] saat yok notu, gündüz notu, çizgi/ad anahtarları, paylaşım, kaynak
### Uyum
- [x] geri (iki kişiden listeye, listeden Sen'e), başlık, düzenle; bilgisiz hâl
- [x] kişi listesi, ekle, gizlilik notu
- [x] iki kişi: ad, Güneş, Ay, ilişki; ton
- [x] burçlar, Çin burcu, yaşam yolu; 7 açı; saat notu
- [x] ikinizin takvimi: 30 günlük cetvel, 3-5 boncuk, dokununca tek cümle
- [x] uzun yorum: abone düğmesi, yazılıyor, hata, sonuç, abone değil çağrısı
- [x] paylaşım, eğlence notu
### Kişi
- [x] geri, başlık ekle/düzenle, ad, ilişki radyosu, doğum formu, tarih hatası
- [x] gizlilik notu, sil (iki dokunuş), kaydet kapalı/eksik nedeni
### Sen
- [x] ad, büyük üçlü / bilgi ekle, düzenle
- [x] plan: ücretsiz, abone; dakika, yönet, Plus
- [x] plan: inceleme erişimi (taklit durum yanıtıyla)
- [x] insanlar, rehber, yıldız haritası
- [x] hatırlatma anahtarı, saati, izin kapalı yazısı; görünüm; hafıza; kulaklık; dil
- [x] ev sistemi, güneş saati; yardım, koşullar, gizlilik, kaynaklar, inceleme girişi
- [x] verileri sil (iki dokunuş); sürüm notu
- [x] (yeni) gök takvimi: 12 ayın yeni ay, dolunay, tutulma ve Güneş dönüşü günleri; tek gün ya da hepsi .ics
- [x] (yeni) gök bildirimleri anahtarı: taklit eklentiyle kurma, saat değişimi, iptal, izin yok

### Okuma sonu
- [x] kapat düğmesi (Back to readings), tür ve saat
- [x] durum başlıkları: izin, başlamadı, bağlantı, yoğun, arka plan, durdu, kota (abone/abone değil/inceleme), süre, bitti
- [x] açıklama satırı (yenilenme günü, neden)
- [x] fotoğraf
- [x] tarot kartları (konum, ad, ters)
- [x] altıgram, adı, dönüştüğü
- [x] özet / rehberin son notu, rehber adı
- [x] yorumun tamamı: Read it all / Show less, sorulan konular, dayanak etiketleri, el çizimi, şekil kesiti
- [x] bölüm yoksa sembol listesi
- [x] paylaşım
- [x] teklif (abonelik) ve ek dakika
- [x] deftere kaydedildi, not yazma, Open journal, geri bak hatırlatması
- [x] devam et, yeniden dene, okumalara dön, sorun bildir
- [x] eğlence ve yapay zekâ bildirimi
### Defter kaydı
- [x] geri, tür adı, tarih, saat, süre, "Continued"
- [x] geri bakma zamanı kutusu (Dismiss, Write a note)
- [x] fotoğraf, soru, kartlar, altıgram, özet/not, yorum, semboller
- [x] paylaşım, not alanı (çıkınca kaydolur), hatırlatma
- [x] devam et, yeni okuma, iki dokunuşla sil, silinmiş kayıt yazısı
- [x] (yeni) eğlence ve yapay zekâ bildirimi
### Defter
- [x] sayı, başlık, not ekleme (iptal, kaydet)
- [x] geri bakılacaklar (aç, kapat)
- [x] arama, temizle, süzgeç (All/Readings/Notes), sonuç sayısı
- [x] örüntüler: kart, takım, ters, sembol; seçince süzme
- [x] aya göre gruplar, tür, zaman, soru, özet, ayrıntı, küçük fotoğraf
- [x] parça parça çizim, dönünce kaldığı yer, süzgeç/arama saklanır
- [x] boş defter, boş sonuç
- [x] (yeni) yedekle ve geri yükle: defter ve kişiler tek dosyada, var olana eklenir
### Ortak parçalar
- [x] paylaşım: 6 hedef, meşgul hâli, bildirimler
- [x] geri bak: 1 hafta/1 ay, değiştir, kaldır, izin kapalı notu
- [x] canlı ekranda kart, altıgram, el çizimi, kesit, net fotoğraf çalışır

### Canlı okuma (yamasız ve yamalı)
- [x] Hazırlık: ışık, ses, kadraj denetimi, ses çubuğu, "Call", dakika notu
- [x] Tür ve süre, kamera çevir, canlı görüntüye dön, bitir
- [x] Okuma: durum, altyazı, ipucu, bölüm, anlam, dayanaklar, şekil kesiti, avuç çizimi
- [x] Sahne: harita, sayılar, tarot, altıgram; kendi kartı ve paraları
- [x] Uyarı, zamanlayıcı kur, iptal onayı, bekleyen mola, devam, bitir
- [x] Kes, mikrofon kapalı, yakından bak, tabak, bir şey göster, çizgiyi geri al, bitir
- [x] Kapanış sözü ve "kaydedildi"
- [x] Arka plan molası, son 30 saniye uyarısı; rehber çağrılmadan çıkılan okuma deftere girmez
- [x] (yeni) rehber kartı çevirince kart döner
- [ ] Yakın çekim sayımı, rehberin notu: ekranda denenmedi, yalnız koddan bakıldı
### Paylaşım kartı
- [x] Tür ve tarih, başlık, söz, alt satır, metin, etiketler
- [x] Fincan fotoğrafı, tarot (ters kart), altıgram; el fotoğrafı ve kişinin sorusu yok
- [x] Mantia, adres, yapay zekâ ve eğlence bildirimi
### Yalnız gerçek telefonda ya da mağazada denenebilen
- [ ] Bildirimin telefona düşmesi, titreşim, sistem paylaşım menüsü, .ics dosyasının takvimde açılması
- [ ] Gerçek satın alma, geri yükleme, mağazanın yaş yanıtı
- [ ] Rehberin gerçek sesi ve gördüğünü yorumlaması (yerelde sahte model)
