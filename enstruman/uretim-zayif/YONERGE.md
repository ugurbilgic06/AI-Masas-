# Yazım yönergesi (paket yazan için)

Klasör: `enstruman/uretim-zayif/`. Paketindeki çalgılar `paketler.json` içinde (`paket` numarası). Her çalgı için iki dosya yaz:
`kaynaklar/<id>.json` ve `dersler/<id>.json`. Başka hiçbir dosyaya dokunma, git komutu çalıştırma, web dışında bir yere istek yapma.
Dosyası zaten iki yerde de olan ve denetimden geçen çalgıyı atla. Nitelik adetten önce gelir: tanışma dersi başarısızlık değildir, uydurma ders başarısızlıktır.

## 1. Kaynak
- Arama: WebSearch (standart yetmezse "extended"). Sayfa açma: ÖNCE `python3 -I enstruman/uretim-zayif/getir.py URL` (düz metin; `--bas N` ile sürdür, `--ara "strings|tuning"` ile yer bul; PDF de açar). Bu gerçek metni verir, alıntıyı oradan kopyala. Yalnız getir.py açamazsa WebFetch dene: saatte 100 sayfa sınırı bütün ajanlarca paylaşılır, idareli kullan ve sınır dolarsa döngüye girme, başka kaynağa geç. WebFetch özetler; alıntıyı "verbatim" iste. İkisi de açamazsa bağlantı kaynak değildir. Engeli aşmaya çalışma. Sayfa "bunu söylemiyor"sa bilgi yoktur. Kendi hafızan kaynak değildir, yalnız arama sözcüğü bulmaya yarar.
- Bir sayfayı sınır ya da zaman yüzünden okuyamadıysan YETERSİZ deme; çalgıyı yazma ve son iletinde söyle.
- Çelişkili, yapay üretilmiş görünen ya da alışveriş rehberi türü siteler (organology.net, digitalnpq.org, findingdulcinea.com ve benzerleri) kararda kaynak sayılmaz. Satıcı ya da yapımcı sayfası ancak o çalgının gerçek yapımcısıysa ya da somut kullanım bilgisi veriyorsa sayılır.
- Türkçe ve İngilizceyle yetinme: çalgının kendi dilinde ve yazısında, ülkesinin dilinde de ara. Vikipedi maddesinin o dildeki sürümü iyi başlangıçtır, onun kaynakçasına da bak. Üniversite, konservatuvar, müze, tez, kültür bakanlığı, UNESCO, usta ve yapımcı sayfaları ara. Çalgı başına en az üç arama (biri yerel dilde), genelde 4-10 sayfa açma.
- Açılmayan, engellenen, boş ya da konu dışı dönen bağlantı kaynak değildir; açılamayanı `acilamayan` listesine yaz. Arama sonucundaki başlık ya da özet kaynak değildir, sayfanın açılması gerekir.
- Bağımsızlık: Vikipedi ve onu kopyalayan siteler (wikiwand, alchetron, dbpedia, "from Wikipedia" yazanlar), farklı dildeki Vikipedi sürümleri birlikte TEK kaynaktır. Aynı metnin iki sitedeki kopyası da tektir.
- Aynı adlı başka çalgıya, akraba çalgıya ait bilgiyi bu çalgıya yazma. Katalog kaydı çalgı değilse, başka bir kaydın aynısıysa ya da belirsizse tanışma dersi yaz ve `emin_olunmayan` içinde söyle.

- Deneyim: getir.py'yi çoğunlukla reddeden siteler (doğrudan WebFetch dene): omeka-s.grinnell.edu, journal.ru.ac.za, core.ac.uk, metmuseum.org, islamansiklopedisi.org.tr, horniman.ac.uk. İkisinde de zor açılan: researchgate, academia.edu, openedition. Almanca Vikipedi'nin "Spielweise" bölümleri çoğu kez en ayrıntılıdır. Kurum PDF'leri bile Vikipedi'yi kopyalayabilir, bağımsızlığa bak. Tulumlu çalgıda ses kesilmez: orada `ritim` X parmak ya da kol değişimi olarak tanımlanır.
- Akraba bir çalgının tutuşunu kaynak ancak "aynı biçimde tutulur" diyorsa kullan; demiyorsa sayılmaz.

## 2. Karar
YETERLİ: tutuş (nasıl tutulur, nereye konur, el ve ağız konumu) VE ses üretimi (neyle, nasıl) iki bağımsız kaynakta okundu; ayrıca en az birinde akort, ses aralığı ya da ritim bilgisi var. Bu üçüncüsü somut olmalı: tel ya da perde sesleri, aralıklar, ses sınırları, ölçü ya da yazılı bir vuruş kalıbı. "Bir yüzü kalın, öbürü ince ses verir" ya da "danslara eşlik eder" yetmez. Biri eksikse YETERSİZ. Sınırdaysa YETERSİZ.

## 3. Kaynak dosyası (tam bu alanlar)
```json
{"ses_araligi":{"id":"<id>","alt":null,"ust":null,"dizi":null,"kaynak":["url"]},
 "teknik":[{"url":"https://...","neyi":"Kurum ya da site. Bu bağlantıdan hangi bilginin geldiği, Türkçe.","alinti":"sayfadan özgün dilde en çok 20 sözcük","dil":"en"}],
 "nota_kaynagi":[{"url":"https://...","neyi":"hangi notaların ya da akordun buradan geldiği"}],
 "ezgiler":[{"ders":"<id>-2","ezgi":"Alıştırmanın adı","durum":"özgün","kaynak":"Bu ders için yazıldı."}],
 "emin_olunmayan":["..."],
 "karar":{"sonuc":"YETERLİ","tutus_ses":["url1","url2"],"olcu":["url"],"gerekce":"Kısa Türkçe gerekçe"},
 "acilamayan":["url"]}
```
- `alt` ve `ust` duyulan sesin sınırlarıdır (C4 = orta Do, bemol `Bb3`). Yalnız kaynak bunu ya da akordu veriyorsa doldur; yoksa null ve `kaynak` boş dizi. Yalnız akort belliyse sınırları en pes ve en tiz açık tel olarak yazıp `emin_olunmayan` içinde söyle ve yalnız açık telleri kullan. `dizi` yalnız çalgı sadece Do majör sesleri veriyorsa "DO_MAJOR".
- `karar` ve `ses_araligi.kaynak` içindeki her bağlantı `teknik` listesinde de olmalı. Tanışma dersinde `ezgiler` boş dizi, `nota_kaynagi` boş dizi olabilir.
- Kişi adı ve e-posta yazma: yazar ya da usta yerine kurumu, siteyi, "bir usta anlatımı"nı yaz (bağlantının içinde geçen ad sorun değil).

## 4. Dersler
Örnek biçim için `../uretim/dersler/agogo.json` ve `ruan.json` dosyalarına bak (yalnız biçim için, oradaki durus/serbest oranını taklit etme).
Ders: `id` ("<id>-<sıra>"), `enstruman`, `seviye` ("Çırak"), `sira`, `baslik`, `en`, `alt`, `alt_en`, `dk` (2-6), `adimlar` (3-6).
Adım: `tur`, `baslik`, `anlatim`, `bak`, `kontrol`, `kurtarma`, `ipucu`, gerekiyorsa `hedef`, `en` {`baslik`,`anlatim`,`bak`,`kurtarma`,`ipucu`, hedefte `yer` varsa `yer`}.
- `anlatim` 50-300 karakter, sade Türkçe, "sen" dili, kısa cümle. İngilizce doğal ve aynı içerikte. Uzun tire (—) yok. Telaffuzu bilinmeyen terimi açıkla.
- `kontrol`: öğrencinin kendi görüp duyabileceği bir şey. Puan, yüzde, "rapor", "sent", "x notanın en az y'si" YASAK; telefonun dinleyip puanladığını ima etme.
- Türler: `durus`, `serbest` (hedefsiz), `ritim` {"vurus":"X - X X","tempo":60,"olcu":4}: her simge bir vuruş, X tek ses, A aşağı, Y yukarı, - sus, boşlukla ayrılır; `vurmali` {"desen":"D-T-","tempo":60,"bolum":1}: D kalın/ana ses, T ikinci/ince ses, K üçüncü ses, - sus (H kullanma), `bolum` vuruş başına simge sayısı, boy en çok 64 ve `bolum`a tam bölünür; `nota` {"notalar":"D4 E4","sureler":"1 1","tempo":60, isterse "yer"}: notalar İngiliz harfiyle, süreler vuruş sayısı; `bul` aynı alanlar.
- Metindeki harf ve sayım hedefle birebir uyuşmalı: "birde ve üçte çal" ise desen `D-D-`. D, T harflerini ilk kullanımda açıkla. Say ve doğrula.
- Üflemelide `ritim` X tek dille ya da nefesle başlatılan ses demektir; yaylıda A ve Y yayın iki yönü, metinde açıkla. Vuruşun iki ayrı sesi kaynakta yoksa yalnız D kullan.

YETERLİ: 6 ders, kolaydan zora, her biri YENİ bir şey öğretsin (yeni ses, yeni el, yeni süre, sus, ikiye bölme, yön değişimi, vurgu, geleneksel kalıp, soru-cevap, küçük bir parça). Toplam adımların en çok üçte biri `durus`+`serbest` olabilir; kalanı `nota`, `ritim`, `vurmali`. Kaynak nota ya da parmak yeri vermiyorsa ritim ve dinlemeyle çalış. Altı gerçek ders çıkmıyorsa 2-5 ders yaz, o da çıkmıyorsa tek tanışma dersi (karar yine YETERLİ kalabilir, gerekçede söyle). Doldurma yok.
- Kendi yazdığın kalıp için "alıştırma" de; geleneksel olduğunu ancak kaynak o kalıbı veriyorsa söyle. Ezgi yalnız geleneksel ya da telifi düşmüş ve kaynağı açılmış olursa kullanılır; metot kitabından nota ve cümle kopyalama.
- Parmak yeri, akort, nota, perde, delik sayısı, malzeme: her biri açtığın bir kaynakta yazmalı.
YETERSİZ: TEK tanışma dersi, 3-6 adım: ne çalgısı, nereden, nasıl ses verir, dinlerken neye kulak verilir; tutuş yalnız kaynakta varsa. Türler `durus`, `serbest`; el çırpma gibi zararsız bir `ritim` olabilir. `nota`, `bul`, `akor`, `akort` ve nota adı yok. Öğrencide çalgı olmadığını varsay. Metni kalıpla üretme: her tanışma dersi o çalgıya özgü somut bilgilerle yazılsın, başka çalgının cümlesini adını değiştirerek kullanma.
- Güvenlik: üfleme basıncı ve dairesel nefes (başın dönerse bırak ve dinlen), tel gerginliği, ağır çalgı, yüksek ses, dişe dayanan çalgı, keskin ya da yanan parça varsa ilgili adımda açık güvenlik cümlesi. Üflemeli 2+ derslik çalgıda zorunlu. Tarihî ya da koruma altındaki çalgıya, hayvana, türe zarar verecek öneri yok. Kutsal ya da çalması sınırlı çalgıda bunu saygıyla söyle ve taklit ettirme.

- Denetimlerde çıkan sık hatalar: (a) `ipucu`, `kurtarma`, `bak`, `neyi` alanlarına sığdırılmış kaynaksız ayrıntı (boyut, malzeme, oturuş, "uzunsa pes olur"); bu alanlar da kaynak ister; (b) parmak düzenini hesapla ya da tahminle yazmak: parmak tablosu resimse indirip gözle oku, okuyamıyorsan parmak yazma; (c) kaynağa, içinde geçmeyen bir adı ya da bilgiyi yüklemek; (d) metindeki sayımın hedefle uyuşmaması; (e) `bak`, `kontrol` ya da `kurtarma` ile `anlatim`ın çelişmesi; sağ ve sol elin etiketsiz çizimden tahmin edilmesi; Türkçe ile İngilizcenin ayrı şey söylemesi; (f) tek sözcüklük alıntı, hiçbir şey kanıtlamaz.

## 5. Denetim
`python3 enstruman/uretim-zayif/denetle.py id1 id2 ...` 0 hata verene kadar düzelt. Ardından `python3 -I enstruman/uretim-zayif/getir.py --dogrula id1 ...` çalıştır: "ALINTI YOK" çıkan her alıntıyı sayfadaki gerçek metinle değiştir ya da kaynağı çıkar; "AÇILAMADI" çıkanı yalnız WebFetch ile açtıysan bırak. Hatayı içeriği düzelterek gider, denetimi atlatmak için kaynak ya da nota uydurma. Sonra her dersi bir kez de kendin oku: her olgu cümlesinin yanında hangi bağlantı var? Bağlantısı olmayanı sil.
