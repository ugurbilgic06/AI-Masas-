# İnsan Oku · canlı beden dili hocası

Kullanıcı ön kamerayla prova yapar (iş görüşmesi, sunum, ilk tanışma, zor konuşma, satış, serbest).
Telefon iki saniyede bir kamera karesi ve mikrofon sesini gönderir; hoca (Gemini Live 1, OpenRouter
üzerinden) sesli ipucu verir, prova sonunda karne çıkarır. En önemli ipucu koçun sözünden çıkarılıp ekrana yazılır.
Türkçe (İnsan Oku) ve İngilizce (Read Anybody) aynı kodla çalışır.

Adı (Mirac 20 Ara 2026 17.01 Amsterdam, kart): **Beden Dili Koçu** / **Body Language Coach**. Uygulamaya giren
gizlilik metni taslağı `taslak/gizlilik-1.2.0.html` (Mirac onayıyla `web/gizlilik.html` olur).

Karar: Mirac 20 Ara 2026 02.19 UTC "Görüntülü hoca, 20 USD deneme" seçti, 02.20 UTC "hemen kuralım,
yarın 1-2 kişiyle denerim" dedi. Mağazaya gönderim ve satış açma ayrıca Mirac'ın yazılı onayıyla.

## Parçalar

- `sunucu/worker.js`: Cloudflare Worker `insanoku-canli` (alan: canli.insanoku.com).
  - `Merkez` (Durable Object): ayarlar, erişim kodları, OpenRouter anahtarı (OAuth, telefona gitmez),
    deneme bütçesi ve günlük süre tavanı (yalnız ödenmemiş süre; aşağıda "Tavanlar").
  - `Oturum` (Durable Object): tek prova; telefon WebSocket'i ile OpenRouter Realtime arasında aktarım.
  - `Deneme` (Durable Object): sunucu içinden gerçek modelle uçtan uca öz deneme (alarm ile).
  - Cron her dakika: D1 `kayit` tablosundaki `tur='iste'` işlerini yürütür (aşağıda).
- `sunucu/sema.sql`: D1 şeması (`insanoku-canli-db`). Görüntü, ses ya da kullanıcının sözleri saklanmaz; koçun hafızası `hafiza` tablosunda.
- `web/`: deneme sayfası (aynı kod uygulamanın web katmanına girecek). Worker bu dosyaları depodan,
  ayarlardaki `web_surum` commit'inden okur (boşsa dal).
- `deneme/`: yerel deneme (wrangler dev + sahte OpenRouter + sahte RevenueCat).

## Uygulama kullanıcıları (0.2.0)

Dakikalar Mirac'ın 20 Ara 2026 16.12 kararıyla: Pro 15 dk/ay, Ultra 40 dk/ay (yıllık planda da her ay),
ücretsiz bir kez 5 dk, ek paket 10 dk (99,99 TL) ve 30 dk (249,99 TL), ek dakika 12 ay geçerli.

- Uygulama erişim kodu göndermez: `cihaz` (uygulamanın ürettiği rastgele kimlik, 16-64 harf/rakam/tire)
  ve varsa `uye` (İnsan Oku sunucusunun ürettiği üyelik kimliği = RevenueCat appUserID) gönderir.
  WebSocket: `/api/canli?cihaz=..&uye=..&platform=ios|android&dil=tr|en&senaryo=..`.
- `/api/hak?cihaz=..&uye=..&platform=..&dil=..[&yokla=1]`: kalan dakikalar (`ucretsiz_kalan_sn`, `plan`,
  `ek_kalan_sn`, `toplam_kalan_sn`), `kod`/`neden` (açılamıyorsa), `urunler` (satış açıksa).
  Satın alma ya da geri yüklemeden hemen sonra `yokla=1` ile çağrılır. CORS: yalnız uygulama kökenleri.
- Plan ve ek paketler uygulamanın beyanından değil, RevenueCat `GET /v1/subscribers/{uye}` (genel SDK
  anahtarı, `rc_ios`/`rc_android`) ile okunur. Okuma 60 sn önbellekte; yoklamada en sık 3 sn'de bir.
  Ultra yetkisi Pro'dan önce gelir. Plan kullanımı aboneliğin köküne (mağaza + ürün + ilk satın alma)
  yazılır: geri yüklemeyle başka üyeliğe geçen abonelik o ayın dakikalarını sıfırlamaz. Ek paket her
  RevenueCat işlem kimliğiyle bir kez eklenir; satın alma başka üyeliğe taşınırsa kalanı da taşınır.
- Süre şu sırayla düşülür: ücretsiz deneme, plan (abonelik ayı), ek paket (bitişi en yakın önce).
  Aynı hesapla ikinci cihazda eşzamanlı prova açılmaz.
- Tavanlar (0.3.7): hepsi yalnız ödenmemiş süreyi, yani erişim kodlarını ve ücretsiz dakikaları sayar ve yalnız onu
  durdurur. Üyelik ya da ek paket dakikası olan kişi yalnız koç kapalıyken (`acik`), anahtar yokken ya da anahtarın
  OpenRouter'daki kendi sınırı bitince giremez (`kredi_bitti`; dakikası düşmez).
  - Ağ başına günde `ag_ucretsiz_sn` ücretsiz (sayaç DO deposunda, günlük tuzlu IP özetiyle).
  - Bütün ücretsiz denemeler için günde `ucretsiz_gunluk_sn`; kodlar ve ücretsiz denemeler birlikte günde
    `gunluk_tavan_sn`. Ödenmemiş süre = `gunluk` eksi `gunluk_havuz`'daki plan ve ek paket satırları.
  - Deneme bütçesi `harcama_tavan_usd`: anahtarın harcamasının ödenmemiş payı (dakika oranıyla). Yeni prova bütçenin
    sonuna 0,3 $ kala açılmaz; açık prova dakikada bir bakılır, plan ya da ek paketle süren prova kesilmez.
  - `odeyen_payi_usd` (5): anahtarın sınırından son bu kadar dolar ödeyenlere kalır, kod ve ücretsiz deneme önce durur.
  - 0.3.6'ya kadar günlük tavan ve bütçe herkesi durduruyordu. Deneme: `tavan-deneme.cjs` (31 kontrol).
- Koça bağlanılamazsa (0.3.10): OpenRouter hesabında aynı anda açık canlı oturum ve anahtar başına dakikada açılan yeni
  bağlantı sayısı sınırlıdır (canlı oturum sınırı bütün uygulamalarda ortak); aşılınca bağlantı 429 ile geri çevrilir.
  - 402 iki anlama gelir: `limit_source` "openrouter_in_flight_budget" geçicidir (her açık prova için bakiyeden 0,50 $
    ayrılır, yeni biten provanın hesabı kapanana kadar da gelebilir); "openrouter_key_limit" ve "openrouter_credits"
    bütçe bitti demektir.
  - Sunucu 429, geçici 402, 408, 5xx ve ağ hatasında 2, 3,5 ve 5 sn arayla (`Retry-After` daha uzunsa o kadar) üç kez
    daha dener; kullanıcı en çok 20 sn bekler. Bekleme dakikadan düşmez, süre koça bağlanınca başlar.
  - Yine olmazsa `io.durdu` kodu: `yogun` (429 ve geçici 402, "çok yoğun, dakikaların duruyor"), `kredi_bitti` (öteki
    402 ve 403; yeniden denenmez), `koc_yok` (ötekiler). Kayda ve dakikaya girmez; ayrıntı D1 `kayit` tablosunda `yukari_hata` satırı.
  - Bu kodlar bilerek `yukari` ile başlamaz: uygulama 1.2.0 ve 1.2.1 `yukari…` ve `sunucu` kodlarında üç kez yeniden
    bağlanıp sonunda "İnternetini kontrol edip tekrar dene" der. Öteki kodlarda sunucunun yazdığı nedeni gösterir.
  - Bağlantı kurulurken (hak, hafıza okunurken ya da yeniden deneme beklenirken) kapanan telefon koçta açık oturum,
    kayıt ve kilit bırakmaz.
- Ağı sessizce kopan telefon (0.3.10): kapanış hiç gelmeyebilir. Canlı telefon `kare_ms`'de bir kare gönderir (mikrofon
  kapalıyken de), bu yüzden kare göndermiş bir telefondan 20 sn hiçbir şey gelmezse prova `istemci_sustu` ile biter
  (hiç kare gelmemişse 180 sn). Dakika son gelen veriden en çok 4 sn sonrasına kadar düşülür; 0.3.9'da koç oturumu
  kendiliğinden kapanana kadar işliyordu.
  - Uygulamaya yalnız kapanış gider: telefon aslında açıksa kendisi yeniden bağlanıp sürdürür (1.2.0'da da). Sitede
    nedeni yazılır.
  - Kendi kendini deneme (`oz_test`) az kare gönderdiği için 5 sn'de bir `ping` atar.
- Ağ değişimi (0.3.10): aynı telefon yeniden bağlanınca Merkez eski provayı hemen kapatır (`yeni_baglanti`); yenisi, eski
  prova son yazımını yaptıktan sonra başlar (kalan dakika ve yarım provanın izi doğru okunur).
- Uzun kopma (0.3.10): iPhone uygulamayı uyutursa çıkış haberi gelmeyebilir ve dönüşte sayfa kendiliğinden yeniden bağlanır
  (`devam=1`). Son veriden 150 sn'den uzun geçmişse prova `uzun_ara` ile kapanır: kamera ve koç kimse dokunmadan
  başlamaz, kullanıcı isterse kendisi sürdürür. Kullanıcının bitirdiği provadan sonra uygulanmaz.
- Deneme: `yogun-deneme.cjs` (46 kontrol, yaklaşık 4 dk; `YALNIZ=ekran` yalnız tarayıcı bölümü).
- Arkada televizyon ya da konuşma (0.3.11, `mikrofonKapisi`): Gemini Live, arkada konuşan biri susmadıkça kullanıcının
  sözünün bittiğini anlamıyor. Ölçüm (22 Ara 2026, 0.3.10): 0,02 düzeyindeki televizyonda selam yarıda kaldı, cevaptan sonra
  20 sn yanıt gelmedi (Atölyem'in ölçümünde 0,005'te de); düz uğultuda (0,06) kusur yok. OpenRouter'da eşik ya da gürültü ayarı yok, çözüm sunucuda.
  - Koçtan söz beklenirken mikrofon, koçun sesi başlayana dek bekletilir (`ses_tut_ms`, 4000; sonra biriken ses topluca gider).
  - Kullanıcı susunca modele televizyon yerine sessizlik gider: son 1,2 sn'nin düzeyi, önceki 4 sn'deki sözün `ses_oran`
    (0,45) katının altına inince. Koç söze başlayınca, kullanıcı sürdürünce ya da 5 sn sonra biter.
  - Yalnız arka plan konuşma gibi inip çıkıyorsa çalışır; sessiz odada ve düz uğultuda her parça olduğu gibi gider. İki ayar
    0 iken kapalı. Uygulamada değişiklik gerekmez.
  - Sınır: televizyon kullanıcının sesine yakınsa söz sonu her zaman bulunmaz (0,07 düzeyde kısa sözlerin yarısı).
  - Deneme: `mikrofon-deneme.mjs` (modelsiz, 36 kontrol, 5 sn) ve `gurultu-deneme.mjs` (gerçek model, canlı sunucu; GitHub iş
    akışı `insan-oku-canli-gurultu.yml`, senaryo başına yaklaşık 0,03 $). `kapi…` senaryoları kapıyı sunucuya kurmadan,
    `worker.js`'teki kodla telefon tarafında dener. Oturumlar D1'e `oztest-gurultu-…` cihazıyla yazılır.
- Sayfa tarafı (web 0.4.1, İnsan Oku 1.2.1 yapı 24; sunucu sürümünden bağımsız çalışır):
  - Çıkış: iOS 27.3 benzeticisinde yapı 23 ile ölçüldü, haber zamanında geliyor ve prova kapanıyor. Haber ancak dönüşte
    gelirse (art arda ikinci "görünür" olayı), kabuğun `pause` olayında ve saniye sayacı 8 sn'den uzun durmuşsa da prova
    kapanır. Masaüstü tarayıcıda uygulanmaz.
  - Kısa internet kopması: başlamış provada altı deneme (1,2 / 2,4 / 3,6 / 6 / 10 / 15 sn, toplam yaklaşık 40 sn). Hiç
    açılmamış provada eskisi gibi üç deneme. 10 sn'de açılmayan bağlantı bırakılır.
  - Arama, Siri, alarm: ses hattı durursa her saniye yeniden açılmaya çalışılır. 8 sn durursa ya da kamera veya mikrofon izi
    biterse (2 sn) prova `ses_kesildi` metniyle kapanır, kullanıcı kaldığı yerden sürdürür. Eskiden koç "konuşuyor"da
    takılı kalıp dakika işleyebiliyordu. Gerçek aramayla denenmedi.
  - Deneme: `kesinti-deneme.cjs` (27 kontrol; `YALNIZ=ekran`, `cikis`, `ses` ya da `internet`, dördü ayrı klasörlerde yan
    yana yaklaşık 1,5 dk).
- Sayfa 0.4.2 (iPhone 1.2.1 yapı 25 ve Android 1.2.1 yapı 26):
  - Ekran kilidi (`navigator.wakeLock`) provayı başlatan dokunuşla birlikte istenir. Eskiden kamera izninden sonra
    isteniyordu; WebKit ilk izni ancak dokunuşun hemen ardından verir. Reddedilirse kamera açılınca bir kez daha denenir,
    prova bitince bırakılır. WebKit'in "kamera çeken sayfa ekranı açık tutar" kuralı (245726) uygulama kabuğunda
    işlemedi (iOS 27.2 ve 27.3 benzeticisi); iPhone kabuğu yapı 25'ten beri kamera açıkken ekranı kendisi de açık tutar.
  - Dilini değiştiren kullanıcı: "Sıradaki alıştırman" yalnız ekranın dilindeki en yeni karneden gelir. O dilde karne yoksa
    girişte "Karnelerin burada duruyor." yazar, alıştırma kendi kartında kalır.
  - Kamera öğesinde saydam `poster`: Android WebView kamera açılana kadar ortada dev oynat simgesi gösterir.
- Sayfa 0.4.3 (1.2.1'den sonraki uygulama sürümüne): `??` kalktı, sayfa artık öteki sayfalarla aynı eski WebView'da da
  (Chrome 66) ayrıştırılır. Davranış 0.4.2 ile aynı.
- Ayarlar: `uygulama_acik` (0: kodsuz giriş kapalı), `satis_acik` (0: ürünler gösterilmez; Mirac'ın onayıyla
  açılır), `ucretsiz_sn`, `pro_dk`, `ultra_dk`, `ek_urunler` (`com.insanoku.app.canli10=10,...`), `ek_gun`.
- Yönetim sayfası "Uygulama (son 30 gün)": plan başına kişi, süre, maliyet, kişi başı ve dakika başı maliyet
  (tam kullanımda Ultra yıllık zarar edebilir, buradan izlenir).
- Kapalı ülkeler (0.2.1): `kapali_ulkeler` (varsayılan `NZ,US`, öneri belgesindeki hukuk görüşüne kadar)
  uygulama yolunu Cloudflare'in IP ülkesine göre kapatır (`bolge_kapali`); deneme kodları etkilenmez.
  Ülke saklanmaz; istemcinin gönderdiği `_ulke` yok sayılır. Apple incelemesi çoğunlukla ABD'den yapılır:
  inceleme süresince `NZ` bırakılıp onaydan sonra `NZ,US`'ye dönülmesi Mirac'a sorulur.
- D1: `hesap`, `donem`, `ek_paket`, `gunluk_havuz`; `oturum.hesap` (hesabın kısa özeti). Canlı veritabanına
  `sunucu/goc-uygulama.sql` bir kez uygulanır.

## Koçun hafızası ve kaldığı yerden devam (sunucu 0.3.0-0.3.3)

Mirac 21 Ara 2026 11.49 Amsterdam kartta "Evet, sunucuda kur" seçti (Gemini Live kullanan her uygulamada
kaldığı yerden devam ve hafıza kuralı). Uygulama güncellemesi gerekmez: hepsi sunucuda.

- D1 `hafiza` (bir satır bir prova; anahtar `kim` = `hex16("hafiza|" + cihaz)`): `karne` (özet, iyi, geliştir,
  alıştırma), `hedef` (kullanıcı söylediyse, karne aracının isteğe bağlı alanı), `iz` (yarım provada koçun son
  6 sözü ve ekran notları, 30 dk), `sure_sn`, `parca` (son bağlantının başı). Karne 180 gün, en çok son 10 prova.
  `hafiza_kapali`: "beni unut" diyen telefonlar (400 gün). Canlı veritabanına `sunucu/goc-hafiza.sql` bir kez uygulanır.
- Prova başında talimatın sonuna "Hafıza" bölümü eklenir (son karne, önceki iki karnenin geliştirilecekleri, hedef).
  Açılış `KOMUT.ilkHafiza` ile geçen seferi tek cümleyle hatırlatır.
- Yarım kalan prova: karnesiz biten ya da kopan provanın izi 30 dk durur. Yeniden bağlanma (`devam=1`) ve 30 dk içinde
  aynı senaryoyla yeni prova bu izi alır; ikincisinde açılış `KOMUT.donus` ("kaldığınız yeri hatırlat, oradan sür").
  Dönülen prova aynı kaydı sürdürür (tek kayıt). Başka senaryo izi kullanmaz.
- "Beni unut": `hafiza` aracı (`hatirla=false`) bu telefonun hafızasını siler ve kaydı kapatır; `hatirla=true` açar.
  Araç çıktısından sonra sunucu `response.create` gönderir (koç sonucu söyler).
- Hafıza okunamazsa ya da tablo yoksa koç hafızasız çalışır; hafıza yazımı dakika yazımından ayrı yığındadır.
- `/api/hafiza?cihaz=..` (GET: karneli provalar) ve `POST /api/hafiza {cihaz, islem: sil|kapat|ac|sifirla}`: 1.2.1'deki
  "Gelişimin" ekranı ve "Hafızamı sil" düğmesi için.
- Temizlik: her dakika süresi geçen iz silinir; saatte bir (dakika 11) 180 günü geçen karne, izi bitmiş karnesiz
  kayıt ve 400 günü geçen "beni unut" işareti.
- Kabul (0.3.1): 1.2.0'ın izin ekranı "yalnız prova süresi gibi kullanım bilgisi tutulur" diyor. Bu yüzden karne ve
  hedef yalnız kullanıcı kabul edince yazılır. `hafiza_izin` (kim, zaman, kaynak: ses / uygulama) kaydı olmayan
  telefonda koç ilk provanın başında bir kez sorar (`KOMUT.ilkIzin`): evet `hafiza(hatirla=true)` kabul kaydı yazar
  ve o provanın karnesi saklanır; hayır `hatirla=false` ile "beni unut" gibi kapatır (iz de tutulmaz); yanıtsızsa
  karne saklanmaz, yalnız yarım provanın 30 dk izi tutulur ve sonraki provada yine sorulur. Kabulsüz telefonda eski
  karneler okunmaz. İzin ekranı hafızayı anlatan sayfa `izin=3` (`HAFIZA_IZIN_SURUM`) gönderirse sorulmaz; 1.2.0
  (sayfa 0.3.2) göndermez. Canlıya `sunucu/goc-hafiza-izin.sql` bir kez uygulanır. Kabul kaydı, hafızası kalmayan
  telefonda 180 gün sonra silinir. 0.3.2: soru tek başına sorulur (`KOMUT.ilkIzin` provayı başlatmaz); yanıttan sonra
  provaya geçişi talimattaki "Not tutma izni" bölümü (`IZIN_NOTU`) ve `hafiza` aracının çıktısı söyler.
- Güvence (0.3.3): gerçek model "beni unut"a bir kez aracı çağırmadan "notlarını sildim" dedi. Koç birinci ağızdan
  silindiğini söyler (`SILME_SOZU`, koşullu sözler eşleşmez) ve o yanıtta `hafiza` aracı çağrılmadıysa sunucu siler ve
  kapatır (`oturum.olay.hafiza_kapat_guvence`). İlk açılış yanıtına bakılmaz. Kabul ise yalnız araçla olur.
- Deneme: `NODE_PATH=<ws> WRANGLER=<wrangler> node hafiza-deneme.cjs` (69 kontrol).
- Gizlilik: `web/gizlilik.html` "Koçun hafızası" maddesi (koç sorar, evet dersen saklanır); insanoku.com gizlilik
  sayfasına kısa cümleler.
- Sayfa tarafı (web 0.4.0, İnsan Oku 1.2.1; canlıya alınması izin metninin onayına bağlı):
  - İzin ekranının sonunda hafıza sorusu (evet / hayır; hiçbiri seçili gelmez, daha önce yanıt verildiyse o seçilidir).
    İki yanıt aynı görünür, sonuçları sorunun altında yazar; yalnız bu soru kaldıysa düğmenin üstünde söylenir.
    `IZIN_SURUM` 3: eski onaylılar bir kez yeniden onaylar. Seçim `POST /api/hafiza ac|kapat` ile yazılır; prova bu
    yazımı en çok 2,5 sn bekler. Yazılamazsa `io-canli.hafizaBekler` kalır, sonraki açılışta yeniden denenir. Sayfa
    `izin=3`'ü yalnız yanıt "evet" ise gönderir.
  - "Gelişimin" ekranı: son 10 karne, söylenen hedef, sıradaki alıştırma, hafıza anahtarı, "Hafızamı sil". Kapatmak
    siler ve yeni karne saklanmaz; silmek hafızayı açık bırakır. Puan yoktur, ekranda da puan izlenimi verilmez.
    Prova ritmi (`ritimCiz`, en az iki prova): her sütun bir prova, boyu süresi, altında senaryo simgesi; sütuna
    dokununca o karne açılır. Sütunlar tek renktir, çünkü ölçü tektir; senaryo renkleri renk körlüğünde ayrılmaz,
    o yüzden provayı renk değil simge söyler.
  - Yarım kalan prova: 20 sn'yi geçen prova telefonda `io-canli.yarim` ({senaryo, zaman}) olarak işaretlenir, 28 dk
    geçerlidir (sunucudaki iz 30 dk). Girişte ve "Prova durdu" ekranında ana düğme "Kaldığın yerden devam et" olur;
    girişteki mavi kart başka senaryo seçiliyken de o provayı açar.
  - Girişte küre, hafızası ya da yarım provası olan kullanıcıda küçülür (`#ekran-giris.dolu`): senaryolar ilk bakışta
    görünür. İlk kez gelen büyük küreyi görür.
  - Canlı altyazı (`aracYazisi`): model ara sıra aracı çağırmak yerine çağrıyı yazıya döküyor (21 Ara'da dokuz gerçek
    denemenin birinde "ekrana_yaz(metin=…", 0.3.8 denemesinde iki yanıtta <tool_code> … </tool_code> içinde). Sayfa bunu
    altyazıdan ayıklar. Sunucu 0.3.9 aynı ayıklamayı istemciye göndermeden
    yapar, çünkü mağazadaki 1.2.0 kendi paketindeki eski sayfayı kullanır ve altyazıyı olduğu gibi gösterir. İki kopya
    aynı kalmalı (`yazi-deneme.cjs` denetler). Yazıya dökülen `hafiza(hatirla=false)` da hafızayı siler (gerçek çağrı
    yoksa).
  - Ekrandaki ipucu (sunucu 0.3.12): koçun `ekrana_yaz` aracı kalktı. Gemini Live her araç sonucuna istenmeden bir yanıt
    daha veriyor (22 Ara, 12 gerçek deneme: on sessiz provanın beşinde; aynı söz ikinci kez, bir kez 50 sn boyunca kendi
    İngilizce notları) ve OpenRouter sonucu "sessiz" gönderme ayarını geçirmiyor. İpucunu artık koçun biten sözünden
    küçük bir yazı modeli çıkarır (`ipucuCikar`, ayar `ipucu_model`, '-' kapatır; çağrısı ~0,0001 USD) ve `io.not` ile
    aynı yere yazılır. Öneri yoksa ya da 4 sn'de yanıt gelmezse ipucu görünmez, prova sürer (`olay.ipucu_hata`).
  - Koç yine de araç adı ya da kendine not okumaya başlarsa (`IC_NOT`: alt çizgili ad, `{`, "• **Tone:**", "### ") o
    yanıtın kalanı telefona gitmez, sesi de susar. `oturum.olay.ic_not` kaç yanıtta olduğunu sayar; yazının kendisi
    saklanmaz. 22 Ara'daki 215 gerçek koç sözünde yanlış alarm yok.
  - Görüntü yoksa (sunucu 0.3.9): "Nasıl görünüyorum?" anında son karenin üstünden 12 sn geçmişse koça göremediğini
    söylemesi istenir; provada hiç kare gelmediyse karne yalnız konuşmadan yazılır.
  - Uygulama `&ekran=gelisim` ile bu ekranı doğrudan açabilir; geri tuşu `donus` adresine döner.
  - Uygulamada sosyal veriler silinirken uygulama da `POST /api/hafiza sifirla` çağırır (sunucu 0.3.8: karne, kabul ve
    "beni unut" işareti birlikte gider) ve `io-canli` içinden `izin`, `izinT`, `hafiza`, `hafizaBekler`, `yarim`
    alanlarını siler; `cihaz` kalır (ücretsiz dakika ona bağlı). Koç yeniden açılınca izin ve hafıza soruları boş gelir.
  - Deneme: `node gelisim-deneme.cjs [A B C D]` (51 kontrol; `CIKTI=<klasör>` ekran görüntüsü yazar).

## Uygulama sayfası ve köprü (web 0.2.1, 0.2.2 eklemeleri)

- Uygulamada sayfa paketin içinden açılır (ör. `canli/index.html`; `web/` klasöründeki `index.html`,
  `uygulama.js`, `mikrofon.js`, `stil.css`, `simge.svg`). Capacitor kabuğu sezilince istekler
  `https://canli.insanoku.com`'a gider, dil düğmesi gizlenir (dil uygulamadan gelir), gizlilik bağlantısı
  sunucudaki `/gizlilik` olur; İngilizcede `/gizlilik#en` (sayfanın İngilizce bölümü, web 0.3.3). Sitede aynı ekran
  `?uygulama=1` ile denenir.
- Açılış adresi: `canli/index.html?uye=<üyelik kimliği>&dil=tr|en[&yokla=1][&satis=0][&donus=<ana sayfa>][&ekran=gelisim]`.
  `uye` İnsan Oku'nun RevenueCat appUserID'sidir (yoksa verilmez; cihaz kimliği sayfada üretilir ve
  `localStorage`'da kalır). `donus` verilmezse `../index.html`; göreli adres ve sorgu kabul edilir
  (ör. `../index.html?acilis=0`, URL kodlanmış verilir), `//alan` ya da şemalı adres kabul edilmez.
- `satis=0` (ya da köprüde `IOCanli.satis = false`): satışın kapalı olduğu bölüm (ör. İngilizce bölüm).
  Dakika bitince ek paket ve Pro/Ultra düğmeleri gösterilmez, metin satın almadan söz etmez.
- Dönüş düğmesi giriş, dakika bitti ve "Prova durdu" ekranlarında görünür (bağlantı yokken de çıkılır).
  Kamera izni reddedilince uygulamada telefonun Ayarlar bölümü söylenir.
- Dakika bitince "ek paket" ekranı açılır. Uygulama sayfaya `window.IOCanli` köprüsünü koyarsa:
  - `ekPaketAl(ürün)` → alım bitince `{uye}`; vazgeçilirse `{iptal: true}` (ya da hata). Kullanıcıya
    gösterilecek bir hata varsa `{iptal: true, ileti: "<kısa metin>"}`: ileti dakika bitti ekranında yazılır.
  - `uyelikAc()` → Pro/Ultra ekranı; aynı dönüş biçimi.
  - `fiyatlar([ürün])` → `{ürün: "99,99 ₺"}` (mağazanın yerel fiyatı, düğmede gösterilir).
  Alımdan sonra sayfa `/api/hak?yokla=1` ile RevenueCat'i hemen okur (gecikirse 4 sn sonra bir kez daha).
  Köprü yoksa ana sayfaya `#canli-ek=<ürün>` ya da `#uyelik` ile gidilir; ana sayfa alımdan sonra
  `canli/index.html?uye=<kimlik>&yokla=1` ile geri döner.
- Ek paket geçerliliği yönetimdeki `ek_gun` (0 = süresiz, varsayılan; `/api/hak` yanıtında `ek_gun`, sayfa
  paket açıklamasına "Süresi dolmaz" ya da "12 ay geçerli" yazar). Apple 3.1.1: uygulama içi alınan kredi
  süreyle dolamaz; tek istisna Apple'ın süreli yapay zekâ kredisi programı (hesap sahibi başvurur, en az 12 ay,
  süre satın alma düğmesinin yanında yazar, bitişten 30 ve 7 gün önce e-posta hatırlatması). Süresiz pakette
  bitiş 100 yıl sonradır ve kayıt silinmez (aynı alım ikinci kez yazılmasın diye).
- Paketli sayfada CSP başlığı yoktur; sitede sunucunun CSP'si `connect-src 'self'` olduğu için kabuk taklidi
  denemesinde başlık kaldırılır.

## Hoca kuralları

Yalnız görülen ve duyulan davranış: duruş, kameraya bakış, eller, yüz hareketleri, konuşma hızı,
dolgu sözcükleri. Duygu, niyet, kişilik, dürüstlük, sağlık çıkarımı yok; yalan tespiti, akıl okuma,
puan, kesinlik iddiası yok; dış görünüş yorumu yok; kadrajdaki başka kişi yorumlanmaz.
Ekranda her zaman "Yapay zekâ hoca · yanılabilir" yazar, "Bildir" düğmesi var (Google Play kuralı).
Başlamadan önce 18 yaş ve yurt dışına aktarım için açık rıza onayı alınır.

## Telefon ile sunucu arasındaki iletiler

Telefon → sunucu: `ses` (16 kHz PCM16, base64), `kare` (JPEG base64), `kontrol` ("Nasıl görünüyorum?"),
`durt` (sessizlik hatırlatması), `metin`, `karne`, `ping`, `bitir`.
Sunucu → telefon: `io.hazir`, `response.output_audio.delta` (24 kHz PCM16), `response.created`,
`response.done`, `io.altyazi`, `io.not` (ekran ipucu), `io.karne`, `io.uyari` (son 45 sn), `io.durdu`, `io.hata`.
Uygulama düğmelerinden gelen istekler modele "(Uygulama: ...)" diye başlayan kullanıcı mesajı olarak
gider; oturum talimatı (kurallar) her yanıtta korunur.

## Yerel deneme

```
cd deneme
npm i -g wrangler   # ya da npx
NODE_PATH=<ws paketinin node_modules'u> node sahte-model.cjs &
node sahte-rc.cjs &   # sahte RevenueCat (8792): test-pro-aylik-0001, test-ultra-yillik-0001, test-ek-0001 ...
wrangler d1 execute DB --local --file ../sunucu/sema.sql
wrangler dev --local --port 8787 --test-scheduled
curl -X POST "http://127.0.0.1:8787/yonetim/ayar?kod=yerel" --data-urlencode "kodlar=TEST01:12:Yerel"
# tarayıcı: http://127.0.0.1:8787/?k=TEST01
# uygulama yolu: ayarlarda uygulama_acik=1, rc_ios=appl_yerel; sonra
# curl "http://127.0.0.1:8787/api/hak?cihaz=cihaz-0000-0000-0001&uye=test-pro-aylik-0001"
node e2e-uygulama.cjs   # Playwright: uygulama modu, ek paket ekranı, köprü, kabuk taklidi, kod modu (36 kontrol)
# Sıra: önce hafiza-deneme.cjs (rc_ios=appl_yerel ayarını o yazar), sonra e2e-uygulama.cjs.
NODE_PATH=<ws> node yazi-deneme.cjs   # yazıya dökülen araç çağrısı, okunan notlar, ipucu ve görüntüsüz prova, ham akışta (13 kontrol, 25 sn)
NODE_PATH=<ws> WRANGLER=<wrangler> node tavan-deneme.cjs   # süre ve harcama tavanları (31 kontrol, 70 sn; ayarları kendi yazar)
# İki deneme yan yana: klasörü kopyala, her zinciri kendi ağ alanında çalıştır (unshare -rn + lo'yu aç): portlar çakışmaz.
# workers.cloudflare.com'a erişilemeyen ortamda wrangler dev Request.cf yerine ülkesi US olan yer tutucu kullanır ve
# koç "bölge kapalı" der: deneme/node_modules/.mf/cf.json dosyasına {"country":"TR", ...} yazıp wrangler dev'i yeniden başlat.
CIKTI=/tmp/ekran OLCEK=2 KAMERA=kamera.y4m node ekranlar.cjs   # 14 ekranın görüntüsü; EN=320 BOY=568 ile dar telefon, yatay taşma denetimi
python3 uyum.py eski/index.html ../web/index.html   # JS'in dayandığı kimlik, data-* ve alt çubuk sırası korunmuş mu
```

Görünüm (web 0.3.0): İnsan Oku marka sistemi. Hanken Grotesk (OFL, `web/f/`, sunucu `/f/...` yollarından sunar; uygulama paketine `f/` klasörü de girer), mavi #0A64F0, açık mavi #7CC8FF, 10 px köşeli düğmeler ve içlerinde vizör köşeleri. CSP gereği satır içi stil ve dış adres yok.

## Kurulum (Cloudflare API, kod yazmadan)

Hesap 22a1b847941243d99cb5309552948969. Worker `insanoku-canli`, D1 `insanoku-canli-db`,
DO `Merkez`, `Oturum`, `Deneme` (SQLite), cron `* * * * *`, özel alan canli.insanoku.com.
Gizli: `YONETIM_KODU` (yönetim sayfası `/yonetim?kod=...`).

1. Değişikliği bu dala gönder, 40 haneli commit'i al.
2. D1'e iş ekle: `INSERT INTO kayit (zaman, tur, veri) VALUES (<ms>, 'iste', '{"is":"getir","ad":"worker","url":"https://raw.githubusercontent.com/ugurbilgic06/AI-Masas-/<commit>/insan-oku-canli/sunucu/worker.js"}')`
3. Bir dakika sonra `getir:worker:N` parçalarını birleştir (base64), sha256'yı yereldekiyle karşılaştır,
   betiği PUT et (bağlantılar: D1 `DB`, DO `MERKEZ`/`OTURUM`/`DENEME`, `IMAGES`; `keep_bindings: ["secret_text"]`).
   Önce açık prova olmadığına bak (`oturum` tablosunda `kapanis IS NULL` ve `bitis` son 90 sn).
4. Web dosyası değiştiyse yalnız ayar yeter: `{"is":"ayar","ayar":{"web_surum":"<commit>"}}`.

## İş kanalı (D1 `kayit`, `tur='iste'`)

- `{"is":"ayar","ayar":{...}}`: ayar kaydı (kodlar: `"KOD:dk:ad,KOD2:dk:ad"`, silmek için `"-"`).
- `{"is":"anahtar_durumu"}`: OpenRouter anahtarı ve harcaması.
- `{"is":"oz_test","kod":"<test kodu>","dil":"tr","senaryo":"gorusme","kare_url":"<OpenRouter görsel adresi>","sorular":["..."]}`:
  gerçek modelle prova; sonuç `tur='oz_test'` (hocanın sözleri, ekran notları, karne, dakika maliyeti).
- `{"is":"yol_test","yol":"/"}`: sitenin bir yolunu içeriden dener.
- `{"is":"hak_test","cihaz":"...","uye":"...","platform":"ios","yokla":true}`: uygulama haklarını (RevenueCat dahil) dener.
- `{"is":"getir","ad":"...","url":"<depo adresi>"}`: yayın için dosya alır.

## Mağaza sürümü için sonraki adımlar (onay gerekir)

- İnsan Oku uygulamasının web katmanına bu sayfanın eklenmesi (Capacitor; kamera ve mikrofon izin metinleri).
- Gizlilik metni, App Store gizlilik etiketi ve Play veri güvenliği formunun güncellenmesi
  (kamera, ses, üçüncü taraf yapay zekâ; Apple 5.1.2(i) açık izin ekranı).
- Ek paket ürünleri (`com.insanoku.app.canli10`, `com.insanoku.app.canli30`) iki mağazada ve RevenueCat'te.
- Canlı hoca NZ ve ABD'de hukuk görüşüne kadar kapalı.

## Vardan paneli özeti (sunucu 0.3.4, 2. sürüm 0.3.5, yeni kapısı 0.3.6)

- `GET /api/panel-ozet`: yalnız `CF-Connecting-IP` 178.105.28.169 (esystems, IPv4) olan isteğe yanıt verir; başka IP ve
  POST bilinmeyen yol gibi 404 alır. Anahtar yok. Yanıtta kişi, cihaz, üyelik kimliği ve IP yoktur:
  `{"v":1,"olcum_ts":<unix>,"olcum_bas":<unix>,"gunler":[{"gun","ios","android","ilk_ios","ilk_android","prova"}]}`.
  Son 14 Türkiye günü, yalnız ölçülen günler (0 = ölçülmüş sıfır), eskiden yeniye. `olcum_bas`: ölçümün başladığı an
  (o günün sayıları bu andan sonrasıdır).
- Sayım `/api/hak`'tan (uygulama her açılışta sorar): `yokla=1`, `platform=web`, `oztest` cihazı ve `test-` üyeliği
  sayılmaz; platform yoksa iOS. Tekil cihaz: Merkez DO deposunda günün rastgele tuzuyla `pg:<gün>:<hex16 özet>`; gün
  değişince (ilk istekte ya da saatlik temizlikte) özetler ve tuz silinir. D1 `panel_gun` yalnız sayıları tutar (400 gün);
  saatlik temizlik her güne bir satır açar (istek gelmese de ölçülmüş sıfır).
- `ilk_*`: uygulama `/api/hak`'a `ilk=1` (cihaz kimliğini bu açılışta üretti) ya da `ilk=0` gönderdiği günlerde ölçülür,
  öteki günlerde `null`. 1.2.0 göndermez; ilk görülmeyi sunucu cihazları günler arası hatırlamadan bilemez.
- `prova`: `oturum` tablosunda platformu `ios`/`android` olan, o Türkiye gününde başlayan provalar.
- 2. sürüm (0.3.5, Mirac'ın 21 Ara panel isteği): `GET /api/panel-ozet?v=2`, aynı IP kuralı; 1. sürüm `v`siz aynen sürer.
  `{"v":2,"olcum_ts":<unix>,"olcum_bas":"<gün>","ekip_dahil":true,"gunler":[{"gun","aktif":{"ios","android"},
  "yeni":{"ios","android"}|null,"kullanim":{"koc":{"kisi","adet","dakika"}}}],"adlar":{"koc":"Beden Dili Koçu"}}`.
  Son 35 Türkiye günü, eskiden yeniye, her gün bir satır; `olcum_bas` (panel_gun'un ilk günü, o gün yarım) öncesinde
  `aktif` ve `kullanim.koc` null. `aktif` = 1. sürümün ios/android sayısı (web yok: sitedeki koç yalnız ekip koduyla
  açılır). `yeni` (0.3.6) = `ilk=1` gönderen tekil cihaz, platform başına ayardaki `yeni_ios` / `yeni_android`
  gününden (YYYY-AA-GG) itibaren; öncesi ve ayar boşken null (`{"ios":3,"android":null}` olabilir). Ayar, ilk açılışı
  bildiren uygulama sürümü (1.2.1) o mağazada yayına girdikten SONRAKİ gün yazılır: `{"is":"ayar","ayar":{"yeni_ios":
  "<gün>"}}` ('-' boşaltır). Böylece eski sürümü indirenler varken TestFlight ve simülatör kurulumları "yeni"yi
  ölçülmüş göstermez. `kayit` alanı yok: oyuncu kaydı oyun sunucusunda. `kullanim.koc`:
  o gün uygulamadan (ios/android) başlayan provalar; `kisi` tekil cihaz, `adet` prova, `dakika` `sure_sn` toplamı
  (bir ondalık); `oztest` cihazı ve `test-` üyeliği sayılmaz. Ekibin gerçek telefondaki denemeleri ayrılamaz:
  `ekip_dahil: true`. Bölüm anahtarı `[a-z0-9_]{2,30}`, en çok 12 bölüm, `adlar` Türkçe ≤30 harf.
- Canlıdan örnek: `iste` `{"is":"panel_ozet"}` (2. sürüm için `"v":2`) → `kayit` `tur='panel_ozet'`.
  Göç: `sunucu/goc-panel.sql`. Deneme: `deneme/panel-deneme.cjs` (yerelde `PANEL_IP=127.0.0.1`, 29 kontrol; örnek
  provaları `WRANGLER` ile yerel D1'e yazar ve siler).
