# Atölyem yerel deneme düzeni

Sunucuyu (`sunucu/worker.js`), sahte bir canlı modeli ve sahte RevenueCat'i yerelde çalıştırır; uygulama (`uygulama/`) vite ile açılır. Playwright ekran çeker ve uç durumları dener. İnternet, OpenRouter, mağaza ya da gerçek gizli değer gerekmez.

## Başlat

    atolyem/deneme/baslat.sh

İlk seferde wrangler kurulur ve yerel veritabanına `sunucu/sema.sql` uygulanır (yaklaşık 20 sn). Her şey `/tmp/atolyem-deneme` altında durur (`ATOLYEM_DENEME` ile değişir); süreç kayıtları `kayit/` klasöründe.

| Port | Ne |
| --- | --- |
| 8787 | sunucu (`wrangler dev --local`, depodaki worker.js; dış adresler yerele çevrilir) |
| 8788 | site dosyaları (sunucu projeleri buradan okur) |
| 8790 | sahte model (`sahte-model.mjs`: altyazı, adım, yakın çekim, sayaç, not; desen okuma: küçük görselde "desen değil", yoksa 4 adımlı "Deneme atkısı") |
| 8791 | sahte RevenueCat (`sahte-rc.mjs`, yanıtlar `kayit/rc-durum.json`) |
| 5173 | uygulama (vite; `/api` isteklerini 8787'ye iletir) |

Yerel yönetim sayfası: `http://127.0.0.1:8787/yonetim?kod=yerel-test-kodu-1234` (yalnız yerel, sahte kod).
Site (tanıtım ve proje sayfaları): yerelde `/` uygulamayı açar; tanıtım sayfası `http://127.0.0.1:8787/indir`, proje tarifleri `/p/<proje-id>`, ayrıca `/robots.txt` ve `/sitemap.xml`. Biçim `atolyem/web/site.css`'te; sayfaların HTML'i `sunucu/worker.js` içinde (`sitedenSayfa`).

## Dene

    NODE_PATH=$(npm root -g) node atolyem/deneme/ekran.mjs [çıktı klasörü]
    NODE_PATH=$(npm root -g) node atolyem/deneme/uc.mjs [ilk,izin,kopma,arka,cikis,kapatma,kota,geri,kesinti]
    node atolyem/deneme/adim.mjs
    NODE_PATH=$(npm root -g) node atolyem/deneme/paylas.mjs
    NODE_PATH=$(npm root -g) node atolyem/deneme/davet.mjs
    NODE_PATH=$(npm root -g) node atolyem/deneme/hatirlatma.mjs
    NODE_PATH=$(npm root -g) node atolyem/deneme/kare.mjs
    NODE_PATH=$(npm root -g) node atolyem/deneme/desen.mjs
    NODE_PATH=$(npm root -g) node atolyem/deneme/ek.mjs
    NODE_PATH=$(npm root -g) node atolyem/deneme/hafiza.mjs
    NODE_PATH=$(npm root -g) node atolyem/deneme/donus.mjs
    NODE_PATH=$(npm root -g) node atolyem/deneme/mesgul.mjs
    NODE_PATH=$(npm root -g) node atolyem/deneme/pencere.mjs [pencere adı]
    NODE_PATH=$(npm root -g) node atolyem/deneme/site.mjs
    NODE_PATH=$(npm root -g) node atolyem/deneme/yol.mjs [çıktı klasörü]

- `ekran.mjs`: 15 ekran, iPhone 13 boyutunda (390×844, 3x): giriş, izin, masa, proje, hazırlık, canlı ders (altyazı, yakın çekim, sayaç, not), adımlar, ders sonu, hesap, abonelik teklifi (sahte mağaza eklentisiyle).
- `adim.mjs`: ilk derse giden adımların günlük tekil sayıları, yeni cihazlar, yinelenen istekler, köken ve deneme kimlikleri; kimliksiz adım sayacı (`adim_say`): kapalıyken yeni adım da ayrım da yazılmaz (önceki adımların toplamı sürer), açıkken toplam ile dışarıdan / biz ayrımı, `panel_adim_ayrim` tablosu yokken sessizlik, panel özeti ve yönetim tablosu. Sonda sayaç kapanır. Yerel sunucu ve sahte modelle, tarayıcısız ve tek başına çalışır.
- `uc.mjs`: ilk onaydan doğrudan hazırlığa geçiş, başka proje seçme ve ikinci açılış, kamera izni reddi, bağlantı kopması ve yeniden bağlanma, arka plana geçiş (45 sn), telefonun uyuttuğu uygulamaya uzun aradan sonra dönüş (`cikis`: kamera ve hoca kendiliğinden açılmaz), telefonun ders sürerken kapattığı uygulamayı baştan açma (`kapatma`: "Kaldığın yer" kartı ilk adımda da çıkar), ücretsiz sürenin bitmesi (yerel süre geçici olarak 45 sn yapılır, sonra 600'e döner), Android geri tuşu, ses kesintisi (iPhone'da arama ya da uygulama değişimi gibi: mikrofon ve kamera biter, ses saati durur; hat kendisi toparlanır, 20 saniyede dönmezse hoca bekler ve süre işlemez). Sonda "ÖZET: n / n geçti" yazar.
- `paylas.mjs`: "Bitirdim" paylaşım kartı: biten projede kart (dersin son karesiyle), galeriden fotoğraf seçme, paylaşma (tarayıcıda indirme), ders sonunda ilerleme kartı, fotoğrafsız projede "Fotoğraf çek". Kartlar (1080×1350) ve ekranlar `paylas/` klasörüne yazılır.
- `davet.mjs`: arkadaş daveti, iki cihazla: kod paylaşma, ilk açılışta "Davet kodun var mı?", yanlış ve geçersiz kod, kabul, ikinci kez/kendi kodu/karşılıklı davet reddi, eşik geçilince ikisine 10 dk ve bir kez duyuru, süre bitince ders sonunda davet düğmesi, davet kapalıyken hiçbir yerde görünmemesi. Denemede davet açılır (eşik 5 sn), sonda kapalı hâline döner.
- `kare.mjs`: durgun görüntüde kare atlama, üç 20 saniyelik derste hocaya giden kareyi sayar: eşik 0 (her tur kare), durgun kamera eşik 3 (yalnız 3-6 sn'de bir), 3 sn'de bir değişen kamera (her değişimden sonra bir turda kare; sayfada parlaklık ölçülür, yakın çekim geri sayımı hariç). Sonda yerel ayar `kare_esik` 3'e döner.
- `desen.mjs`: "Kendi desenin": masada giriş, en çok 3 fotoğraf, ilk okumadan önce açık rıza, "desen değil" yanıtında hakkın düşmemesi, okuma (modele giden görsellerin boyutu, şema), okunan tarifle ders (hoca talimatında desen ve "desenine güven" notu), "Kendi işin" satırı, deneme hakkının bitmesi (sunucu da 402 döner), günlük tavanlı plan yazısı, sunucu doğrulaması, "Deseni sil" (sunucuda tarif NULL, silinen desenle ders 4004 ile kapanır), okuma kayıtları ve ayar kapalıyken gizlenme. Denemede desen açılır, sonda kapalı hâline döner.
- `ek.mjs`: ek dakika (tüketilebilir paket) arayüzü, dört cihazla: RevenueCat'in açılışta değil teklif görününce başlaması, eski abonenin sunucuya ulaşmamış yenilenmesinin açılışta tanınması; deneme süresi bitince planların altında "Ya da tek seferlik ek dakika al", paket sırası ve dakika başı fiyat, süresiz yasal metin, satın alma (sahte mağaza eklentisi alımı sahte RevenueCat dosyasına yazar, sunucu yoklamada bakiyeye çevirir), "Dakikaların eklendi." ve derse dönüş, masada ve hesapta "ek dakika" yazısı; abonenin aylık süresi bitince ek dakikanın ana teklif olması, Abonelik ekranında bakiye ve paketler; süre sonu teklifinden abone olunca "Canlı ders süren hazır." ve dersin kaldığı adımdan sürmesi. Denemede satış açılır, ücretsiz süre ve Hoca dakikası 0 olur; sonda varsayılana döner. Ekranlar `ek/` klasörüne yazılır.
- `hafiza.mjs`: hoca hafızası (2.0): telefonun notu (ozet, dondu, ders, sira, ilmek) yeni dersin talimatına bağlam olarak girer, hoca "tekrar hoş geldin"le kaldığınız yeri hatırlatır, 30 dakika içindeki dönüşte selamlamadan sürdürür (İngilizcede yapay zekâ beyanı kalır), yeniden bağlanmada (devam=1) not özet olur, parametresiz (1.x) istek değişmez, `hafiza=0` notu yok sayar, uzun ve bozuk not temizlenir. Uygulamada ders bitince notun telefona yazılması, proje sayfasında "Kaldığın yer", ikinci derste notun hocaya gitmesi ve Hesap'taki "Hocanın hafızasını sil". Sahte model hafıza bölümünü `hafiza`/`memory`, yeniden bağlanma özetini `ozet`/`summary` satırıyla günlüğe yazar. Ekranlar `hafiza/` klasörüne.
- `donus.mjs`: derse dönüş (sunucu 0.13.9, uygulama 2.0.3): telefonun ağı değişip eski bağlantı sunucuda açık kalınca yeni bağlantının dersi devralması, beklemeden ve yarıda kesilen sözden sonra ilk sözü hocanın söylemesi (eski uygulamada önceki oturumdan, yenisinde `donus` parametresinden), sesle dönenin söylediğinin hocaya gitmesi, anlaşılmadıysa hocanın söze girmesi, hocanın ilk sözünden önce kopan dersin selamla baştan açılması, internetsiz geçen 9 saniyeden ve sessizce ölen bağlantıdan sonra dersin sürmesi, unutulan molanın ve açık bırakılan masa kontrolünün yarım saatte kapanması (kamera ve mikrofon da), susan telefonun dersinin kapanması ve süresinin işlememesi. Sayfada saat ileri alınır, 3,5 dakikalık sessizlik beklenmez. Yaklaşık 75 saniye; ekranlar `donus/` klasörüne.
- `mesgul.mjs`: hoca bağlanamayınca (sunucu 0.13.10, uygulama 2.0.3): geçici rette (429, 503, ayrılmış harcama yüzünden 402) sunucunun yeniden denemesi, kalıcı rette (bakiye ya da anahtar sınırı bitmiş) denememesi, nedenin iki dilde söylenmesi, sürenin işlememesi, uygulamanın telefonun internetini suçlamaması, kopan dersin denemeyi sürdürmesi; bağlanır bağlanmaz kapanan telefonun dersinin açık kalmaması. Sahte modelin bağlantı kabulünü değiştirir, tek başına koşar. Yaklaşık 50 saniye.
- `pencere.mjs`: alışılmış telefon boyunun dışındaki pencereler: katlanan iPhone Duo'nun beş duruşu, iPhone uygulamasının iPad'deki penceresi, küçük telefon ve Android tablet; 13 pencerede 20'şer ekran. Sistemin kapladığı kenarda (kamera şeridi, saat, ana ekran çizgisi) kalan düğme, taşan ya da kesilen yazı KALDI yazar. Yaklaşık 25 saniye; ekranlar `pencere/` klasörüne. Gerçek benzeticide aynı bakış: `ios-ders/` (27:ipad ve 27:duo).
- `site.mjs`: Türkçe site (sunucu 0.13.10): telefonda ve bilgisayarda tanıtım sayfası, açık atölyeler ve bütün projeler, ücretsiz süre ve yaş sınırı yazısı, her projenin tarif sayfası (malzeme, adım, yapısal veri), olmayan proje, site haritası. Ekranlar `site/` klasörüne. Yaklaşık 15 saniye.
- `tavan.mjs`: günlük süre tavanları: ağın ücretsiz süresi ya da ücretsiz denemelerin günlük tavanı dolunca yeni ücretsiz cihaz durur, abone ve ek dakikası olan derse girer; ödenmiş süre ücretsiz hakları doldurmaz; ödenmiş süre için ayrı güvenlik tavanı (`odemeli_tavan_sn`); OpenRouter anahtarında az para kalınca yalnız ücretsiz derslerin durması (`butce_pay_usd`, sunucu 0.13.10); ret yanıtında `satin_alinca` (abone ders alabiliyorsa 1) ve `/api/durum`da `ag_dolu`, `ucretsiz_dolu`. Yaklaşık 2 dakika sürer.
- `yol.mjs`: ilk ekrandan ders sonuna, sahte mağazayla: ilk ekrandaki tanışma cümlesi (üç boyda kaydırmadan görünür; ders yapanda, süresinden harcayanda ve abonede çıkmaz), ücretsiz dersler bugünlük ya da bu ağda doluyken ana ekranda uyarı, planlara geçiş ve ders sonunda planlar, abone olunca ya da ek dakika alınca dersin açılması ve uyarının kalkması, planların gösterilmediği durumlar, kimliksiz adım sayacının istekleri (kapalıyken hiç, açıkken adım başına bir kez). Denemede satış ve sayaç açılır, tavanlar değişir; sonda varsayılana döner. Yaklaşık 1 dakika; ekranlar `yol/` klasörüne.
- `paket.mjs`: ek dakika paketinin sunucu tarafı (bakiyeye bir kez yazılma, önce plan ya da ücretsiz sürenin harcanması, geri yüklemede cihaz değişimi). Yaklaşık 2,5 dakika sürer.
- `kapi.mjs`: arkada televizyon varken hocanın susmaması için sunucudaki mikrofon kapısı (`mikrofonKapisi`, sunucu 0.13.12), modelsiz ve ağsız: kısık ve yüksek televizyonda sorunun bittiği anlaşılır, sessiz odada ve atölye seslerinde (dikiş makinesi, çekiç, zımpara) kapı hiçbir şeye karışmaz, kulaklıkta televizyon hocanın sözünü kesmez. `baslat.sh` gerekmez, birkaç saniye sürer. Sesleri `ses.mjs` üretir.
- `arka-ses.mjs`: aynı kapı sunucunun içinde, sahte modelle (`/dinle/1`: model konuşma duydukça yanıt vermez). Kapı kapalıyken dersin bozulduğunu da gösterir. Yaklaşık 1 dakika.
- `komut.mjs`: hocanın aracı çağırmak yerine söz gibi söylediği komut (`KOMUTLAR` ile başlayan bölüm, sunucu 0.13.13), modelsiz ve ağsız: görülen bütün yazılışlarda araç ve parametreleri bulunur, komutun hiçbir harfi ekrana gitmez, olağan hoca sözü ve bütün proje metinleri değişmez. `baslat.sh` gerekmez. `gurultu.mjs` günlüğü verilirse gerçek hoca sözlerinde komut arar. Hoca yeni bir yazılış bulursa önce buraya eklenir.
- `ders-sayi.mjs`: ders metinlerindeki sayılar, modelsiz ve ağsız: örgü ve tığ derslerinde her turun ilmek sayısı bir öncekinden yeniden hesaplanır, adımda geçen alet malzeme listesinde aranır, Türkçe ve İngilizce derslerin adımları ve sayıları karşılaştırılır. Kapalı atölyelerde yalnız uyarı yazar. `baslat.sh` gerekmez, bir saniyeden kısa sürer. Ders eklenince ya da değişince çalıştır.
- `komut-ders.mjs`: aynı iş sunucunun içinde, sahte modelle (`POST /soyle`: hocanın sıradaki sözü): komutun sesi ve yazısı telefona gitmez, araç yine çalışır ve bir kez çalışır, hoca uyarılır, ikinci komuttan sonra bağlantı temiz bir özetle tazelenir, soru sorulurken tazelenmez. Ayar (`komut_kes`) kapalıyken kusurun göründüğü de denenir. Yaklaşık 1 dakika.
- Ekran ya da akış değiştiğinde ikisini de çalıştır; geçmeyen denemeyi düzelt, kapatma.

## Canlı sunucuyla denemeler (GitHub Actions)

- `atolyem-android-acilis.yml` (`canli`: 1) ve `atolyem-ios-ders.yml`: mağazaya giden paketin kendisi öykünücüde ve benzeticide açılır, canlı sunucuda iki kısa ders yapar. Sunucu yayınlandıktan sonra koşulur.
- İkisi de klavyeyi gerçekten açar: davet kodu ve "Hocayı bildir" panelinde yazı alanı ile düğmesi klavyenin üstünde, saatin altında kalmalı. Yazı alanı eklenince oraya da bir `klavyede` satırı eklenir. Ders açmadan yalnız buna bakmak için: iPhone'da `kisa`: 1 (Mac'te `KISA=1`), Android'de `canli`: 0.
- `atolyem-canli-deneme.yml`: `gurultu.mjs` gerçek hocayla konuşur: sessiz oda, televizyon (0,005-0,05 rms), kalabalık, dikiş makinesi, çekiç, zımpara; hoparlör ya da kulaklık. Elle başlatılır, senaryo adları verilir (boşsa hepsi; ders başına ~0,03 $). Adı `kapi` ile başlayan senaryoda kapı denemenin içinde çalışır: sunucuya konmadan önce denemek içindir. Cihazlar `gurultu-` ile başlar, aşağıdaki gibi silinir.
- Cihaz kimlikleri `ci-android-` ve `ci-ios-` ile başlar; `/api/durum`, `/api/adim` ve `/api/davet` sunucuya gitmez, günlük kullanıcı sayacı kirlenmez. Dersler ise canlı kayda düşer: panelde ders yapan kişi görünür ve günün ücretsiz 300 dakikasını yer (22 Ara 2026'da 57 cihaz 78 dakika). Denemeler bitince canlı D1'de bu kimliklerin `oturum`, `davet_kod` ve `cihaz` satırları silinir, süreleri o günün `gunluk` ve `ip_gun` (ip = '*') satırından düşülür.
- Hata postası (22 Ara 2026'dan beri): düşen çalıştırmanın postası depo sahibine gider, iptal edilenin ve yeşil bitenin gitmez. Bu yüzden deneme işleri (`ac`, `ders`, `dene`) `continue-on-error` taşır: denetim kalsa da çalıştırma yeşil biter. **Yeşil çalıştırma "geçti" demek değildir**: sonuca özetten ya da işin kendi durumundan bak (`gh api repos/<depo>/actions/runs/<no>/jobs --jq '.jobs[]|[.name,.conclusion]|@tsv'`). Android ve iPhone derlemesi (`atolyem-uygulama.yml`, `atolyem-ios-ders.yml` içindeki `derle`) düşünce kırmızı kalır.
- Boş Mac bulunamayınca GitHub işi 15-30 dakika sonra düşürür; `mac-bekci.sh` bundan önce (12. dakikada) çalıştırmayı iptal eder, neden özette yazar. İptal edilen çalıştırma yeniden başlatılır.

## Durdur

    atolyem/deneme/durdur.sh
