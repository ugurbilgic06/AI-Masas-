# Mantia yerel deneme düzeni

Sunucuyu (`sunucu/worker.js`), sahte bir canlı modeli ve sahte RevenueCat'i yerelde çalıştırır; uygulama (`uygulama/`) vite ile açılır. İnternet, OpenRouter, mağaza ya da gerçek gizli değer gerekmez.

## Başlat ve durdur

    mantia/deneme/baslat.sh
    mantia/deneme/durdur.sh

İlk seferde wrangler kurulur ve yerel veritabanına `sunucu/sema.sql` uygulanır (yaklaşık 20 sn). Her şey `/tmp/mantia-deneme` altında durur (`MANTIA_DENEME` ile değişir); süreç kayıtları `kayit/` klasöründe. Sahte kamera görüntüsü (`kamera.y4m`, fincana benzer bir halka) ve `fincan.jpg` ilk açılışta ffmpeg ile üretilir.

| Port | Ne |
| --- | --- |
| 8787 | sunucu (`wrangler dev --local`, depodaki worker.js; dış adresler yerele çevrilir) |
| 8788 | `mantia/` klasörü (sunucu site sayfalarını, gök verisini ve arayüz metinlerini buradan okur) |
| 8790 | sahte model (`sahte-model.mjs`): canlı okumada okuma türüne göre araç sırası (kahve: sembol, yakın çekim, bekleyen zamanlayıcı, bitiş; tarot: kart, yakın çekim, bitiş; I Ching: çizgiler; harita sohbeti: araçsız), altyazı ve maliyet olayı; günlük burç, kişisel yorum, uyum, harita portresi ve rehberin anlatacağı yorum için sohbet tamamlama (davranış kişinin sorusundaki işaretten seçilir: `[derin]`, `[dur]`, `[uzun]`, `[hata]`, `[hep-hata]`, `[yavas]`). `GET /gunluk` günlük, `GET /ayar?bekle=0` zamanlayıcıyı beklemesiz kurar (`bekle=1` geri alır), `metin_hata=1` yazılı yorumları hataya düşürür, `gercek=1` avuçta ve fincanda gerçek modelin `girdi/avuc.jpg` ve `girdi/fincan.jpg` için verdiği yanıtı kullanır (aydınlanan çizgiye ve şekle ekranda bakmak için) |
| 8791 | sahte RevenueCat (`sahte-rc.mjs`, yanıtlar `kayit/rc-durum.json`) |
| 5173 | uygulama (vite; `/api` isteklerini 8787'ye iletir) |

Yerel yönetim sayfası: `http://127.0.0.1:8787/yonetim?kod=yerel-test-kodu-1234` (yalnız yerel, sahte kod). Yerelde bölge denemesi için sunucuya `?_ulke=US&_eyalet=PA&_sehir=Baltimore` eklenebilir (yalnız 127.0.0.1'de geçerli).

## Dene

    node mantia/deneme/sunucu.mjs          # sunucu uçtan uca (134 kontrol, ~2,5 dk)
    node mantia/deneme/yorumlar.mjs [parçalar]   # yazılı harita portresi ve rehberin anlattığı yorum (102 kontrol, ~1,5 dk)
    node mantia/deneme/yenileme.mjs [süre_sn=75] [yenile_sn=20]   # model bağlantısının arka planda yenilenmesi (21 kontrol)
    node mantia/deneme/paket.mjs           # dakika paketleri ve abonelik dakikaları (12 kontrol, ~2,5 dk)
    node mantia/deneme/kapi.mjs            # mikrofon kapısı, modelsiz ve sunucusuz (61 kontrol, birkaç saniye)
    SUNUCU=ws://127.0.0.1:8787 node mantia/deneme/gurultu.mjs [senaryolar]   # arkada televizyon, uğultu ya da sessizlik varken rehber (ölçüm, ~2,5 dk)
    node mantia/deneme/ekran.mjs [ekranlar=hepsi] [çıktı]   # ekran görüntüleri (Playwright)
    node mantia/deneme/uc.mjs [izin,kopma,sessiz,kesinti,arka,kota,geri,satis,yas]   # canlı okuma uç durumları, iPhone'da satın alma, mağazanın yaş sinyali (41 kontrol, ~5 dk)
    node mantia/deneme/ozellik.mjs [bölüm,…]   # her özellik gerçek kullanıcı gibi dokunarak (332 kontrol, ~6 dk; her bölüm bir dakikadan kısa)
    node mantia/deneme/pencere.mjs [pencere adı]   # katlanan iPhone Duo, iPad pencereleri, tablet, küçük telefon: 13 boyda 30'ar ekran (~2 dk)

- `sunucu.mjs`: sağlık, durum ve bölge kapıları (Türkiye, Pennsylvania, Baltimore, New York), davet kapalı, günlük burç (tek model çağrısı, gökyüzü sunucudaki aylık `web/gok/` dosyalarından), kişisel yorum ve uyum (yalnız Plus/Pro; önbellek), canlı kahve, tarot ve I Ching okumaları (araçlar, altyazı, yakın çekim, bekleyen zamanlayıcı, özet, süre düşümü), kota, azalan yapay zekâ bütçesinde yalnız ücretsiz denemelerin durması (sahte modelde `/butce?kalan=3`), ülkenin kriz hattı, bildirim, veri silme, yönetim ve gelir monitörü, site sayfaları.
- `yorumlar.mjs`: harita portresi (kapılar, plan, önbellek, sınırlar, model hatası) ve rehberin yorumu ayrı modele yazdırıp parça parça anlatması (harita, avuç fotoğrafı, soru üzerine derine inme, "dur" deme, araya girme, yorumun iki istekte yazılması (ilk söz hemen, kalanı düşünülerek), model hatası ve yavaşlığı, yeniden bağlanma, aynı telefonun açık kalan eski bağlantısını devralma, sessiz dinleyici, dakikaların bitmesi). Parça adları dosyanın başında; okumalar kendi içinde birlikte çalışır.
- `sunucu.mjs` ve `yorumlar.mjs` aynı sunucunun ayarlarını değiştirir: aynı anda çalıştırılmaz. Ortak yardımcılar (sahte uygulama bağlantısı `canli`, `ayarla`, `d1`, model günlüğü) `ortak.mjs` içindedir. `d1` süreci iki üç saniye durdurur; okumalar sürerken `d1Bekle` kullanılır, yoksa mikrofon sesi kesilir ve sunucu rehberin sözünü bitmiş sayar.
- `yenileme.mjs`: oturum kopmadan model bağlantısı yenilenir; yeni bağlantıya özet gider, selamlama tekrarlanmaz, maliyet bağlantıların toplamıdır. Karşılıklı konuşmada kişi rehberden 0,3-6 sn sonra konuşsa da, yeni bağlantı açılamasa ya da geç açılsa da sorusu bölünmez.
- `paket.mjs`: `mantia_dk_15` ve `mantia_dk_45` paketleri bir kez yazılır; önce ücretsiz ya da plan süresi, sonra paket harcanır; geri yüklemede paket yeni cihaza geçer.
- `kapi.mjs`: `mikrofonKapisi` (sunucu/worker.js) arkada hiç susmayan konuşma varken 100 ms'lik parçaların hangisini iletir, hangisinin yerine sessizlik koyar, hangisini bekletir; sessiz odada ve düz uğultuda araya girmez. Kısık televizyon (0,005 ve 0,01), rehber susar susmaz gelen yanıt, ara verilen söz, yumuşak biten cümle ve kart tıkırtısı da denenir.
- `gurultu.mjs`: gerçek sunucu ve gerçek modelle ölçer (GitHub iş akışı `mantia-gurultu.yml`, elle; senaryo başına 90 sn, ~7 sent). Arkada televizyon varken Gemini Live söz sırasının geldiğini anlamıyor: 22 Ara 2026'da kapısız sunucuda 75 saniyenin 19'unda, kulaklıkta 3'ünde konuştu (sessiz odada 71); 0.6.3'te kulaklıkla kısık televizyonda (`tv05b`) 90 saniyenin 17'sinde, 0.6.4'ün kapısıyla 78'inde. Senaryo adının sonuna `+` konursa (`tv05b+`) ses önce depodaki kapıdan geçer: kapı canlıya alınmadan gerçek rehberle denenir. Yerelde önce sahte modele `curl "http://127.0.0.1:8790/ayar?dinle=1"` (biri konuştukça susar; `dinle_esik=N` duyduğu en düşük düzey, olağanı 250), `/yonetim/ayar` ile `ip_gunluk_sn` 100000; kapısız karşılaştırma için `ses_tut_ms` ve `ses_kat` 0.
- `uzun_test` (bu klasörde değil; canlı sunucunun yönetim işi, worker.js `uzunTest`): gerçek modelle, rehberin sözleri ve çağırdığı araçlar saniyesiyle yazılır. Kare, fotoğraf ve ses raw.githubusercontent.com adresiyle verilir: `girdi/kart-*.jpg` kendi destesiyle tarot, `girdi/para-*.jpg` para atma, `girdi/fincan.jpg` kahve, `girdi/ses/soru-*-en.pcm` sorular (`ses_hz: 16000`). 2,5 dakikalık okuma ~9 sent. Altıgramı uygulama kurduğundan para denemesi altıncı çizgide durur.
- `ekran.mjs`: Oku, Bugün, Harita (dört sekme), yazılı portre, Gökyüzü, Defter, Uyum, Abonelik ve Sen ekranları; örnek profil, kişi ve defter kayıtlarıyla. `canli` tarot, kahve ve el falı okumasını hazırlıktan sona çeker (tek okuma: `canli-tarot`, `canli-kahve`, `canli-el`); rehberin sözleri `girdi/okumalar.en.json` içindeki gerçek model okumalarıdır. Sayfa içi kaydırma alanı olduğundan görüntü ekran boyundadır. `teklif` satışı yerel sunucuda geçici açar ve mağazayı sahte fiyatlarla taklit eder (aylık, yıllık, alt yazı).
- `uc.mjs`: kamera izni yok (açıklamalı bitiş, "Try again"), bağlantı kopması (tek kopmada kendiliğinden yeniden bağlanır; kalıcı kopmada 7 denemeden, yaklaşık 40 sn sonra bitiş), sessizce ölen bağlantı (`sessiz`: ağ değişti, kapanış haberi gelmedi; uygulama 8 sn'de bir yoklar, 20 sn yanıt gelmezse yeniden bağlanır; sunucu susan telefonun okumasını 30 sn'de kapatır), arka plan (kısa süre sorun değil, 45 sn'de okuma biter), ücretsiz süre bitişi (son 30 sn uyarısı, bitiş, Oku'da "Get minutes"), Android geri tuşu (okuma öncesi, panel, Sen, canlı okuma, Oku'da küçültme), iPhone'da satın alma (köprü taklidi veriyi iPhone'un web görünümü gibi yapısal kopyayla alır: ekranın sarılı nesnesi mağazaya gidemez), mağazanın yaş sinyali (`yas`, köprü taklidi: yalnız mağaza zorunlu derse; 18 altında kapalı, paylaşılmayınca doğrulama ekranı, yanıt gelmezse açık). Deneme boyunca ağ sınırı kalkar, sonunda varsayılana döner.
- `ozellik.mjs`: `tasarim/ozellik-listesi.md`'deki özellikler; yalnız ekranın açıldığına değil sonuca bakar (kayıt, yeniden açınca durması, sayı ve tarih, geri tuşu, çift dokunuş, boş ve bozuk girdi). Bölümler: `acilis`, `oku`, `hazirlik`, `canli`, `bugun`, `kart`, `niyet`, `harita`, `gokyuzu`, `uyum`, `defter`, `yedek`, `sen`, `takvim`, `abonelik`, `cevrimdisi`, `rtl`. Günü önemli olanlarda telefonun saati Playwright ile kurulur; plan ve bölge `/api/durum` yanıtı, bildirim eklentisi ve mağaza taklit edilir. `canli` ve `harita` sunucu ayarını geçici değiştirip geri alır: sunucu denemeleriyle aynı anda çalıştırılmaz. Başka vite için `EKRAN_ADRES=http://127.0.0.1:PORT/`. Kalan bölümün ekranı `/tmp/mantia-deneme/ozellik` altında.
- `pencere.mjs`: sistemin kapladığı kenarlar (Duo kapalıyken sağda 84 pt'lik kamera şeridi, iPad'de üstte pencere düğmesi (iPadOS 26'da 28, 27'de 32 pt), iPadOS 27'de altta büyütme ve döndürme düğmeleri: dik iPad'de 76, yatayda 140 pt) güvenli alan payı olarak verilir; düğme ve yazılar o kenarların dışında kalmalı, sayfa yana kaymamalı. Ekran görüntüleri `/tmp/mantia-deneme/pencere`.

## GitHub makinelerinde (gerçek kabuk)

Sonuçlar ve ekranlar `mantia-derleme` dalında `acilis/` altına yazılır; uygulama derlemesi o dalı baştan kurar, eski sonuçlar silinir.

- `mantia-android-acilis.yml` (`android-acilis.mjs`): derlenen AAB öykünücüde açılır, gerçek sunucuyla kısa canlı okuma yapılır (birkaç sent).
- `mantia-ios-kabuk.yml` (`ios-kabuk/`): iOS kabuğu iPhone, iPad ve katlanan iPhone benzeticilerinde açılır; satın alma çağrısı, canlı okuma, kesilen mikrofon, arka plan, takılan bağlantıda uygulamanın kendi hattı (`kapi.py`), klavye açıkken görünen alan. Okumasız kısa bölüm ~3 dk: `inputs[bolum]=kisa` ya da Mac'te `BOLUM=kisa kabuk.sh …`. Uygulama değişmediyse `inputs[paket]=<derlemesi geçmiş çalıştırma>` yeniden derlemeden aynı paketi açar.
- `mantia-ios-satinalma.yml` (`ios-satinalma/`): Plus aboneliği ve 15 dakikalık paket Xcode'un sahte mağazasıyla baştan sona alınır; para geçmez, anahtar gerekmez. GitHub'ın iOS 27.2 makinesi alımda Apple hesabı istediği için orada yalnız satın alma penceresine bakılır.

Wrangler'ın telemetri bağlantıları (sparrow, workers.cloudflare.com) bu ortamda reddedilir; denemeyi etkilemez.
