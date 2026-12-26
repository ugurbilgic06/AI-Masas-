# Sofrato yerel deneme düzeni

Sunucuyu (`sunucu/worker.js`), sahte bir canlı modeli ve sahte RevenueCat'i yerelde çalıştırır; uygulama (`uygulama/`) vite ile açılır. Playwright ekran çeker ve uç durumları dener. İnternet, OpenRouter, mağaza ya da gerçek gizli değer gerekmez.

## Başlat

    sofrato/deneme/baslat.sh

İlk seferde wrangler kurulur ve yerel veritabanına `sunucu/sema.sql` uygulanır (yaklaşık 20 sn). Her şey `/tmp/sofrato-deneme` altında durur (`SOFRATO_DENEME` ile değişir); süreç kayıtları `kayit/` klasöründe.

| Port | Ne |
| --- | --- |
| 8787 | sunucu (`wrangler dev --local`, depodaki worker.js; dış adresler yerele çevrilir) |
| 8788 | site dosyaları (sunucu tarifleri buradan okur) |
| 8790 | sahte model (`sahte-model.mjs`: altyazı, adım, yakın çekim, zamanlayıcı ve bekleme, maliyet olayı; kendi tarifin ve dolap için sohbet tamamlama; `GET /gunluk` günlük, `GET /ayar?bekle=0` zamanlayıcıyı beklemesiz kurar, `bekle=1` geri alır) |
| 8791 | sahte RevenueCat (`sahte-rc.mjs`, yanıtlar `kayit/rc-durum.json`) |
| 5173 | uygulama (vite; `/api` isteklerini 8787'ye iletir) |

Yerel yönetim sayfası: `http://127.0.0.1:8787/yonetim?kod=yerel-test-kodu-1234` (yalnız yerel, sahte kod).
Site (tanıtım ve tarif sayfaları): yerelde `/` uygulamayı açar; tanıtım sayfası `http://127.0.0.1:8787/indir`, tarif tarifleri `/p/<tarif-id>`, ayrıca `/robots.txt` ve `/sitemap.xml`. Biçim `sofrato/web/site.css`'te; sayfaların HTML'i `sunucu/worker.js` içinde (`sitedenSayfa`).

## Dene

    NODE_PATH=$(npm root -g) node sofrato/deneme/vitrin.mjs [çıktı klasörü]
    NODE_PATH=$(npm root -g) node sofrato/deneme/uc.mjs [izin,kopma,arka,kota,geri]
    NODE_PATH=$(npm root -g) node sofrato/deneme/dolap.mjs
    NODE_PATH=$(npm root -g) node sofrato/deneme/geribildirim.mjs
    node sofrato/deneme/yenileme.mjs
    NODE_PATH=$(npm root -g) node sofrato/deneme/paylas.mjs
    NODE_PATH=$(npm root -g) node sofrato/deneme/davet.mjs
    NODE_PATH=$(npm root -g) node sofrato/deneme/hatirlatma.mjs
    NODE_PATH=$(npm root -g) node sofrato/deneme/kare.mjs
    NODE_PATH=$(npm root -g) node sofrato/deneme/desen.mjs
    node sofrato/deneme/paket.mjs
    node sofrato/deneme/tavan.mjs
    node sofrato/deneme/panel.mjs
    NODE_PATH=$(npm root -g) node sofrato/deneme/adim.mjs
    NODE_PATH=$(npm root -g) node sofrato/deneme/satin-alma.mjs [--dil=en]
    node sofrato/deneme/odeme.mjs [alim,bildirim,yenileme,erken,gecikme,yanitsiz,ay,dakika]
    NODE_PATH=$(npm root -g) node sofrato/deneme/odeme-ekran.mjs [askida,acilis,kesilen,sahip,sunucu,iki,android,tazele,geri,diger]
    NODE_PATH=$(npm root -g) node sofrato/deneme/izin.mjs
    NODE_PATH=$(npm root -g) node sofrato/deneme/yas.mjs

- `vitrin.mjs` Sofrato ekranlarını varsayılan olarak yerel deneme klasöründeki `vitrin/` dizinine kaydeder. Eski `ekran.mjs` Atölyem'den kaldı.
- `uc.mjs`: kamera izni reddi, bağlantı kopması ve yeniden bağlanma, arka plana geçiş (45 sn), ücretsiz sürenin bitmesi (yerel süre geçici olarak 45 sn yapılır, sonra 600'e döner), Android geri tuşu. Deneme boyunca sahte modelin bekleme modu kapatılır. Sonda "ÖZET: n / n geçti" yazar.
- `dolap.mjs`: alt menü, Keşfet (kategori, arama, süzgeç), Dolap (malzeme ekleme, eşleşen tarifler, "Şef önersin", öneriden tarif ve canlı şef), Hesap; ekran görüntüleri `dolap/` klasörüne.
- `geribildirim.mjs` ana sayfadan aramayı, sahte şefe falafel tarifi yazdırmayı, porsiyonları, canlı Tarif panelini, dar ekranda kumandayı ve Şef okulunu dener. Elle molada mikrofon sesi verir, bağlantının yalnız Devam et ile yeniden açıldığını doğrular.
- `yenileme.mjs`: model bağlantısının arka planda özetle yenilenmesi (tarayıcısız WebSocket istemcisi; `yenile_sn` geçici olarak 20 sn yapılır, sonda 300'e döner): kopma olmadan en az 2 yenileme, eski bağlantıların "yenilendi" ile kapanması, özetin yeni bağlantıya gitmesi, selamlamanın tekrarlanmaması, yenilemeden sonra yanıt, `oturum.kullanim.yenileme` ve maliyetin bağlantı başına toplanması.
- Not (20 Ara): GPT-6.3 Astra yeniden tasarımından sonra `uc.mjs`, `dolap.mjs` ve `yenileme.mjs` güncel; diğer betikler Atölyem'den kalan ekran adlarını kullanabilir, çalıştırmadan önce seçicilerini denetle.
- `paylas.mjs`: "Tabağını paylaş" kartı: biten tarifte kart (pişirmenin son karesiyle), galeriden fotoğraf seçme, paylaşma (tarayıcıda indirme), pişirme sonunda ilerleme kartı, fotoğrafsız tarifte "Fotoğraf çek", açılmayan fotoğraf ve mağaza uygulamasında paylaşım menüsüne giden dosya ile yazı (sahte eklenti; vazgeçince panel açık kalır). Kartlar (1080×1350) ve ekranlar `paylas/` klasörüne yazılır.
- `davet.mjs`: arkadaş daveti, iki cihazla: kod paylaşma, ilk açılışta "Davet kodun var mı?", yanlış ve geçersiz kod, kabul, ikinci kez/kendi kodu/karşılıklı davet reddi, eşik geçilince ikisine 10 dk ve bir kez duyuru, süre bitince ders sonunda davet düğmesi, davet kapalıyken hiçbir yerde görünmemesi. Denemede davet açılır (eşik 5 sn), sonda kapalı hâline döner. Davet kapalı (`davet_sn` 0) olduğu için Sofrato'ya uyarlanmadı; açılmadan önce uyarlanıp çalıştırılmalı.
- `kare.mjs`: durgun görüntüde kare atlama, üç 20 saniyelik pişirmede şefe giden kareyi sayar: eşik 0 (her tur kare), durgun kamera eşik 3 (yalnız 3-6 sn'de bir), 3 sn'de bir değişen kamera (her değişimden sonra bir turda kare; değişim sayfada küçük karenin piksel farkıyla ölçülür).
- `desen.mjs`: "Gördüğünü pişir > Tarif sayfası": en çok 3 fotoğraf, ilk okumadan önce açık rıza, tarif olmayan fotoğrafta hakkın düşmemesi, okuma (modele giden görsellerin boyutu, şema), ana sayfadaki "Tariflerim" bölümü (sayfa baştan yüklenince de), okunan tarifle canlı şef (talimatta "elindeki tarife güven" notu), hakkın bitmesi, günlük tavanlı plan, iki dokunuşla silme (sunucuda tarif boşalır, canlı şef açılmaz), sunucu doğrulaması, günlük deneme sınırları, kayıttaki maliyet, ayar kapalıyken kartın gizlenmesi. Yerel ayarları başta okur, sonunda geri koyar.
- `paket.mjs`: ek dakika paketi: satın alma bir kez yazılır, ücretsiz ya da plan süresi bitince ders paketten düşer, abonede paket bekler, geri yüklemede kalan süre yeni cihaza geçer.
- `tavan.mjs`: süre tavanları: ağın ücretsiz süresi ya da ücretsiz denemelerin günlük bütçesi dolunca yalnız ücretsiz deneme durur, abone ve ek dakikası olan girer; ücretli süre ücretsiz sayaçlara yazılmaz; ücretli sürenin kendi güvenlik tavanı vardır. Şefin OpenRouter bütçesi azalınca (`butce_pay_usd`) ücretsiz canlı şef, tarif okuma ve dolap istekleri durur, ödeyenlerinki sürer; satış kapalıyken ve mağaza incelemesinde durmaz. Ret yanıtındaki `odemeli` alanı (parasını ödeyen şu an girebilir mi) ve `/api/durum`daki `ag_dolu` ile `satin_alinca` (yalnız ücretsiz süre dolu, ödeyen girebilir) da denenir.
- `adim.mjs`: kimliksiz adım sayacı (`adim_say`): kapalıyken uygulama ne gönderir ne işaretler, sunucu yazmaz; açıkken ilk ekrandan satın almaya her adım kurulum başına bir kez gider, istekte yalnız platform ve adım vardır, dış/biz/robot ayrımı ve yönetim tablosu doğrudur; abonenin geri çevrilmesi ve çevrimdışıyken gelmeyen ürün sayılmaz; tablolar yokken (ekip tablosu dahil) uygulama aynı çalışır, sınıfsız adım yazılmaz. Ayarı, sahte ekip ağını ve tabloları sonda geri koyar.
- `satin-alma.mjs`: satın alma ekranları, sahte mağaza eklentisiyle: planlar ve ek dakika paketleri, vazgeçme, mağaza hatası, süre bitince ek dakika alıp kaldığı adımdan sürdürme, abonelik ekranından geri dönüş, abonenin yalnız ek dakika görmesi, paketler yüklenemezse yeniden deneme; ücretsiz denemenin günlük ya da ağ sınırı doluyken ana sayfa, tarif ve hazırlıktaki uyarıdan planlara gidip dönme, pişirme sonunda ve Şefe sor'da süre alıp kaldığı yere dönme. Denemede satış açılır, sonda kapanır.
- `odeme.mjs`: ödeme durumları, sunucu tarafı (tarayıcısız, yaklaşık 3 dakika): bildirim gelmediğinde, RevenueCat yanıt vermediğinde, yenileme erken ya da geç geldiğinde, plan değiştiğinde ve pişirme sürerken abonelik ayı döndüğünde plan ve dakikalar yerinde mi; dakika yalnız şef bağlıyken ve bir kez mi düşüyor. Ödeme denemelerini (`odeme.mjs`, `odeme-ekran.mjs`) birer dakika arayla çalıştır.
- `odeme-ekran.mjs`: ödeme durumları, uygulama tarafı (sahte mağaza eklentisi, yaklaşık 4 dakika): onay bekleyen ödeme, eski sürümden güncelleyen alıcı, mağazaya ne zaman bağlanıldığı, para alınıp hata dönen alım, yeni telefon, yanıt vermeyen sunucu, ikinci kez ödetmeme, Android'de yavaş mağaza, eski bakiye, geri yükleme, yanlış telefon saati.
- `izin.mjs`: kamera ve mikrofon izni penceresi açıkken şef bağlanmaz, süre işlemez (yaklaşık 15 saniye).
- `ios-satinalma/`: iPhone'da satın almanın uçtan uca denemesi (macOS gerekir; iş akışı `sofrato-ios-satinalma.yml`): uygulamanın kendisi benzeticide açılır, Xcode'un sahte mağazasından ek dakika ve abonelik alır, yeni telefonda geri yükler; plan ve dakikaları depodaki sunucu kodu verir. Yalnız RevenueCat'in sunucusu taklittir, para geçmez.
- `yas.mjs`: mağazanın yaş sinyali, sahte eklentiyle: 18 yaş altında ve yaş paylaşılmadığında canlı şef ve Şefe sor açılmaz, sunucuya bağlanılmaz; 18 ve üstünde, eklenti yokken ve mağaza zorunlu demezken şef olağan başlar.
- `tarif-denetle.mjs [--bozma]` (tarayıcı ve yerel düzen istemez): `web/tarifler.json` ile bütün çevirileri denetler: kümes hayvanı, kıyma, balık ve bütün et sıcaklıkları, reçel kavanozu, 8 alerjen (kereviz, hardal, sülfit gibi ötekiler yok), malzeme ile adım uyumu, çeviride eksik uyarı ve kayan derece, dakika, saat sayıları. `--bozma` bilerek bozulan 17 veriyi yakalayıp yakalamadığını sınar. Uyarılar kusur değildir, elle bakılır.
- Ekran ya da akış değiştiğinde ikisini de çalıştır; geçmeyen denemeyi düzelt, kapatma.

## Durdur

    sofrato/deneme/durdur.sh
