# Enstrüman kataloğunu (web/enstrumanlar.json) bu kısa tablodan üretir. Değiştirince yeniden çalıştır:
#   python3 enstruman/araclar/katalog-uret.py
# Satır: id | ad | İngilizce ad | aile | bölge | sistem | katman | dinleme | etiketler | ülkeler | alt (tr) | alt (en) | tanıt (hocaya not, tr)
# katman: tam (Tam kurs), baslangic (Başlangıç kursu, ikinci dalga), tanis (tanışma kartı + hocayla sohbet)
# dinleme: cok (akor ve çok ses), tek (tek ses), vurmali (vuruş zamanı), ses (insan sesi)
# etiketler: ucuz (ucuza başla), yukselen (şu an yükselen), dunya (dünyada yaygın)
import json, pathlib

AILELER = [
    ("telli", "Telliler", "Plucked strings"),
    ("yayli", "Yaylılar", "Bowed strings"),
    ("klavyeli", "Klavyeliler", "Keyboards"),
    ("kamisli", "Mızıka ve akordeon", "Harmonica and accordion"),
    ("tahta", "Flütler ve nefesliler", "Flutes and woodwinds"),
    ("bakir", "Bakır nefesliler", "Brass"),
    ("davul", "Davullar ve vurmalılar", "Drums and percussion"),
    ("ezgili", "Ezgili vurmalılar", "Melodic percussion"),
    ("ses", "Ses ve şan", "Voice and singing"),
]
BOLGELER = [
    ("anadolu", "Anadolu ve Kafkasya", "Anatolia and the Caucasus"),
    ("arap", "Arap dünyası ve Kuzey Afrika", "Arab world and North Africa"),
    ("iran", "İran ve Orta Asya", "Iran and Central Asia"),
    ("guney-asya", "Güney Asya", "South Asia"),
    ("cin", "Çin", "China"),
    ("japonya-kore", "Japonya ve Kore", "Japan and Korea"),
    ("guneydogu-asya", "Güneydoğu Asya", "Southeast Asia"),
    ("avrupa", "Avrupa", "Europe"),
    ("latin", "Latin Amerika ve Karayipler", "Latin America and the Caribbean"),
    ("afrika", "Afrika", "Africa"),
    ("kuzey-amerika", "Kuzey Amerika ve Okyanusya", "North America and Oceania"),
]
SISTEMLER = [
    ("bati", "Batı (12 eşit ses)", "Western (12-tone)"),
    ("makam", "Makam (koma ve çeyrek sesler)", "Maqam (microtones)"),
    ("raga", "Raga (Hint)", "Raga (Indian)"),
    ("pentatonik", "Doğu Asya pentatoniği", "East Asian pentatonic"),
    ("gamelan", "Gamelan", "Gamelan"),
    ("ritim", "Ritim", "Rhythm"),
]
# Akort araçları: yalnız yerleşik, iyi bilinen düzenler. Bağlamada gerçek ses sazın boyuna göre değişir: oktavsız denetim.
AKORT = {
    "gitar": [{"id": "standart", "ad": "Standart", "en": "Standard", "teller": ["E2", "A2", "D3", "G3", "B3", "E4"]},
              {"id": "drop-d", "ad": "Drop D", "en": "Drop D", "teller": ["D2", "A2", "D3", "G3", "B3", "E4"]}],
    "bas-gitar": [{"id": "standart", "ad": "Standart (4 tel)", "en": "Standard (4-string)", "teller": ["E1", "A1", "D2", "G2"]}],
    "ukulele": [{"id": "standart", "ad": "Standart (G-C-E-A)", "en": "Standard (G-C-E-A)", "teller": ["G4", "C4", "E4", "A4"]}],
    "keman": [{"id": "standart", "ad": "Standart", "en": "Standard", "teller": ["G3", "D4", "A4", "E5"]}],
    "viyola": [{"id": "standart", "ad": "Standart", "en": "Standard", "teller": ["C3", "G3", "D4", "A4"]}],
    "cello": [{"id": "standart", "ad": "Standart", "en": "Standard", "teller": ["C2", "G2", "D3", "A3"]}],
    "kontrbas": [{"id": "standart", "ad": "Standart", "en": "Standard", "teller": ["E1", "A1", "D2", "G2"]}],
    "mandolin": [{"id": "standart", "ad": "Standart", "en": "Standard", "teller": ["G3", "D4", "A4", "E5"]}],
    "banjo": [{"id": "acik-sol", "ad": "Açık Sol (5 tel)", "en": "Open G (5-string)", "teller": ["G4", "D3", "G3", "B3", "D4"]}],
    # Orta teller en pes gruptur (alt tellerin beşli altı); alt ve üst grupta bir oktav pes bam teli var (La2, Sol2).
    "baglama": [{"id": "bozuk", "ad": "Bozuk düzen (kara düzen)", "en": "Bozuk tuning", "teller": ["A3", "D3", "G3"], "bam": "G2",
                 "adlar": ["Alt tel", "Orta tel", "Üst tel"], "oktavsiz": True,
                 "not": "Sazın boyuna göre gerçek ses değişebilir; akort aracı oktavı değil notayı denetler."}],
}
T = r"""
gitar|Gitar|Guitar|telli|avrupa|bati|tam|cok|dunya||Pop, rock, klasik ve flamenkonun ortak dili; altı tel.|The common language of pop, rock, classical and flamenco; six strings.|İspanya kökenli altı telli çalgı; dünyada en çok öğrenilen enstrüman. Akustik, klasik (naylon telli) ve elektro türleri var.
bas-gitar|Bas gitar|Bass guitar|telli|kuzey-amerika|bati|tam|tek|dunya,yukselen||Grubun ritim ve armoni temeli; dört kalın tel.|The rhythm and harmony foundation of a band; four heavy strings.|1950'lerde ABD'de yaygınlaşan elektro bas; parmakla ya da penayla çalınır, davulla birlikte grubun temelini kurar.
ukulele|Ukulele|Ukulele|telli|kuzey-amerika|bati|tam|cok|ucuz,dunya||Hawaii'nin dört telli küçük gitarı; ilk akorlar için en kolay başlangıç.|Hawaii's little four-string guitar; the easiest start for your first chords.|19. yüzyılda Hawaii'de Portekiz göçmenlerinin getirdiği küçük gitardan doğdu. Hafif, ucuz ve naylon telli; birkaç akorla şarkı çalınır.
baglama|Bağlama|Bağlama (saz)|telli|anadolu|makam|tam|cok||TR,AZ|Anadolu'nun uzun saplı sazı; türkünün kalbi, koma perdeleriyle.|Anatolia's long-necked lute; the heart of Turkish folk, with microtonal frets.|Türk halk müziğinin temel sazı; uzun saplı ve kısa saplı türleri, bozuk ve bağlama düzeni gibi akortları var. Perdeleri koma sesleri verir; tezeneyle (mızrapla) ya da parmakla (şelpe) çalınır.
ud|Ud|Oud|telli|arap|makam|baslangic|tek||TR,SA,EG,IQ,SY,LB,JO,AE,MA|Perdesiz, armut gövdeli; Türk ve Arap makam müziğinin temel sazı.|Fretless, pear-shaped; the core lute of Turkish and Arabic maqam music.|Perdesiz kısa saplı lavta; Türk, Arap ve Fars müziğinde makam çalmanın temel çalgısı. Mızrapla çalınır, perdesiz olduğu için koma sesleri parmakla bulunur.
kanun|Kanun|Qanun|telli|anadolu|makam|tanis|cok||TR,EG,SY,LB|Kucakta çalınan, mandallarıyla koma sesleri veren telli çalgı.|A lap zither whose small levers give microtonal pitches.|Yamuk gövdeli, üç telli sıralarla 70'ten fazla teli olan çalgı; parmaklara takılan yüksüklerle çalınır, mandallar perdeyi koma koma değiştirir.
tanbur|Tanbur|Tanbur|telli|anadolu|makam|tanis|tek||TR|Uzun saplı, ince perdeli; Klasik Türk müziğinin incelikli sesi.|Long neck, fine frets; the refined voice of Turkish classical music.|Çok uzun saplı, yuvarlak gövdeli, sık perdeli saz; Klasik Türk müziğinde makamların inceliklerini en iyi gösteren çalgılardan.
cura|Cura|Cura|telli|anadolu|makam|tanis|cok||TR|Bağlama ailesinin en küçüğü; tiz ve parlak sesli.|The smallest member of the bağlama family; bright and high.|Bağlama ailesinin en küçük ve en tiz sazı; türkülerde parlak bir renk katar.
tar|Tar|Tar|telli|iran|makam|tanis|tek||AZ,IR|Kafkasya ve İran'ın çift gövdeli, deri kapaklı uzun saplı sazı.|The double-bowled, skin-topped lute of the Caucasus and Iran.|Sekiz biçimli çift gövdeli, ince deri kapaklı uzun saplı saz; Azerbaycan muğamı ve İran dastgah müziğinin başlıca çalgısı.
setar|Setar|Setar|telli|iran|makam|tanis|tek||IR|İran'ın parmakla çalınan ince, uzun saplı sazı.|Iran's slender long-necked lute, played with the fingernail.|Adı "üç tel" demek ama bugün dört tellidir; işaret parmağının tırnağıyla çalınır, sessiz ve içe dönük bir sesi vardır.
dutar|Dutar|Dutar|telli|iran|makam|tanis|tek||TM,UZ,TJ|Orta Asya'nın iki telli uzun saplı sazı.|Central Asia's two-string long-necked lute.|Türkmen, Özbek ve Tacik müziğinde yaygın iki telli saz; perdeleri bağırsak ya da naylonla bağlanır.
dombra|Dombra|Dombra|telli|iran||tanis|tek||KZ|Kazak bozkırlarının iki telli halk sazı.|The two-string folk lute of the Kazakh steppe.|Kazakların ulusal sazı; iki telli, çoğunlukla perdeli, armut gövdeli. Kyuy denen hızlı çalgı parçalarıyla bilinir.
komuz|Komuz|Komuz|telli|iran||tanis|tek||KG|Kırgızların üç telli, perdesiz halk sazı.|The Kyrgyz three-string fretless lute.|Kırgızistan'ın ulusal sazı; üç telli ve perdesiz, tek parça ağaçtan oyulur; sağ elin hareketleriyle gösterişli çalınır.
rubab|Rebab (Afgan rubabı)|Rubab|telli|iran|makam|tanis|tek||AF|Afganistan'ın derin gövdeli, sempatik telli sazı.|Afghanistan's deep-bodied lute with sympathetic strings.|Afganistan'ın ulusal sazı; deri kaplı derin gövde, kısa sap ve titreşerek eşlik eden sempatik teller.
santur|Santur|Santur|telli|iran|makam|tanis|cok||IR|Tokmaklarla vurularak çalınan yamuk gövdeli telli çalgı.|A trapezoid hammered dulcimer played with light mallets.|İran müziğinin çok telli çalgısı; hafif tahta tokmaklarla vurularak çalınır.
gimbri|Gimbri|Guembri|telli|arap||tanis|tek||MA|Fas Gnawa müziğinin deri kaplı üç telli bas sazı.|The skin-covered three-string bass lute of Moroccan Gnawa.|Fas'ın Gnawa geleneğinde kullanılan kalın sesli üç telli saz; hem ezgi hem vurmalı ritim gibi çalınır.
sitar|Sitar|Sitar|telli|guney-asya|raga|tanis|tek|yukselen|IN|Kuzey Hint müziğinin sempatik telli, kabak gövdeli sazı.|North India's gourd-bodied lute with sympathetic strings.|Kuzey Hint klasik müziğinin simgesi; oynak perdeleri teli çekerek kayan sesler (meend) yapmayı sağlar, sempatik teller ses halesi verir.
sarod|Sarod|Sarod|telli|guney-asya|raga|tanis|tek||IN|Perdesiz, metal klavyeli Hint sazı; kayan sesleriyle bilinir.|A fretless Indian lute with a metal fingerboard and gliding tones.|Perdesiz, metal kaplı klavyeli saz; Hindustani müziğinde ragaların kayan seslerini çalmaya uygundur.
veena|Veena|Veena|telli|guney-asya|raga|tanis|tek||IN|Güney Hint (Karnatik) müziğinin büyük gövdeli perdeli sazı.|The large fretted lute of South Indian (Carnatic) music.|Saraswati veena: Karnatik müziğin en eski çalgılarından; büyük gövde, perdeli uzun sap ve dem telleri.
tanpura|Tanpura|Tanpura|telli|guney-asya|raga|tanis|cok||IN|Hint müziğinde sürekli dem veren, ezgi çalmayan telli.|Gives the continuous drone in Indian music; it never plays the melody.|Dört telli uzun saplı çalgı; telleri sırayla çekilerek şarkıcıya ve çalgıcılara sürekli bir dem (drone) sağlar.
guzheng|Guzheng|Guzheng|telli|cin|pentatonik|tanis|cok|yukselen|CN|Çin'in 21 telli, kaydırılabilir köprülü kanunu.|China's 21-string zither with movable bridges.|Çin'in en yaygın geleneksel çalgılarından; sağ el telleri çeker, sol el köprünün öte yanından basarak sesi büker. Pentatonik akortludur.
pipa|Pipa|Pipa|telli|cin|pentatonik|tanis|tek||CN|Çin'in armut gövdeli dört telli lavtası; hızlı tremolosuyla ünlü.|China's pear-shaped four-string lute, famous for fast tremolo.|Dik tutulan dört telli lavta; beş parmakla yapılan hızlı tremolo ve savaş sahnelerini anlatan virtüöz parçalarıyla bilinir.
guqin|Guqin|Guqin|telli|cin|pentatonik|tanis|tek||CN|Çin'in yedi telli, perdesiz, binlerce yıllık kanunu.|China's ancient seven-string fretless zither.|Çin'in en eski telli çalgılarından; alimlerin ve şairlerin sakin, iç dünyaya dönük sazı. Perdesizdir, armonikler ve kaydırmalarla çalınır.
yangqin|Yangqin|Yangqin|telli|cin|pentatonik|tanis|cok||CN|Çin'in tokmakla çalınan telli çalgısı.|China's hammered dulcimer.|Santurun Çin'deki akrabası; bambu tokmaklarla vurulur, hem ezgi hem armoni çalar.
shamisen|Shamisen|Shamisen|telli|japonya-kore|pentatonik|tanis|tek||JP|Japonya'nın üç telli, deri kaplı, büyük mızrapla çalınan sazı.|Japan's three-string skin-covered lute, played with a large plectrum.|Kabuki tiyatrosundan halk müziğine Japonya'nın tanınmış sazı; büyük bachi mızrabıyla hem teli çeker hem deriye vurur.
koto|Koto|Koto|telli|japonya-kore|pentatonik|tanis|cok||JP|Japonya'nın 13 telli, oynak köprülü kanunu.|Japan's 13-string zither with movable bridges.|Yere uzatılarak çalınan uzun kanun; parmak uçlarına takılan mızraplarla çalınır, köprüler kaydırılarak akort edilir.
biwa|Biwa|Biwa|telli|japonya-kore|pentatonik|tanis|tek||JP|Japonya'nın hikâye anlatıcılarının armut gövdeli lavtası.|The pear-shaped lute of Japan's storytellers.|Yüksek perdeli, büyük mızrapla çalınan lavta; tarihte gezgin anlatıcılar destanları biwa eşliğinde söylerdi.
gayageum|Gayageum|Gayageum|telli|japonya-kore|pentatonik|tanis|cok||KR|Kore'nin 12 telli, parmakla çekilen kanunu.|Korea's 12-string zither, plucked with the fingers.|Kore'nin en bilinen geleneksel çalgısı; ipek telleri parmakla çekilir, sol el köprünün öbür yanında basarak titreşim ve kaydırma yapar.
dan-bau|Đàn bầu|Đàn bầu|telli|guneydogu-asya||tanis|tek||VN|Vietnam'ın tek telli sazı; kayan, ağlayan sesler çıkarır.|Vietnam's one-string zither with crying, sliding tones.|Tek telli çalgı; esnek kol bükülerek perde değiştirilir, ezgiler armoniklerle çalınır.
sasando|Sasando|Sasando|telli|guneydogu-asya||tanis|cok||ID|Endonezya'nın palmiye yaprağı rezonatörlü tüp kanunu.|Indonesia's tube zither inside a palm-leaf resonator.|Rote adasının çalgısı; bambu bir tüpün çevresindeki teller, yelpaze gibi açılan palmiye yaprağının içinde tınlar.
arp|Arp|Harp|telli|avrupa|bati|tanis|cok|dunya||Dik duran, parmakla çekilen çok telli çalgı.|A tall many-stringed instrument plucked with the fingers.|Dünyanın en eski çalgılarından; konser arpının 47 teli ve yedi pedalı vardır, kelt arpı daha küçüktür.
mandolin|Mandolin|Mandolin|telli|avrupa|bati|tanis|cok|||Dört çift telli küçük lavta; İtalyan halk müziğinden bluegrass'a.|A small lute with four pairs of strings; from Italian folk to bluegrass.|Kemanla aynı akortlu dört çift telli küçük lavta; penayla ve hızlı tremoloyla çalınır.
buzuki|Buzuki|Bouzouki|telli|avrupa||tanis|tek||GR|Yunanistan'ın uzun saplı, metal telli sazı.|Greece's long-necked, metal-stringed lute.|Rebetiko ve Yunan halk müziğinin sazı; penayla parlak ve hızlı çalınır.
balalayka|Balalayka|Balalaika|telli|avrupa||tanis|cok||RU|Rusya'nın üçgen gövdeli üç telli halk sazı.|Russia's triangular three-string folk lute.|Üçgen gövdesiyle tanınan Rus halk sazı; parmakla hızlı tremolo ve akorlarla çalınır.
kantele|Kantele|Kantele|telli|avrupa||tanis|cok||FI|Finlandiya'nın kucakta çalınan ulusal kanunu.|Finland's national lap zither.|Fin destanı Kalevala'da geçen ulusal çalgı; kucakta tutulup parmaklarla çekilir.
cimbalom|Simbalom|Cimbalom|telli|avrupa||tanis|cok||HU|Macaristan'ın tokmakla çalınan büyük telli çalgısı.|Hungary's large hammered dulcimer.|Macar ve Roman müziğinin pedallı büyük telli çalgısı; pamuk sarılı tokmaklarla çalınır.
charango|Charango|Charango|telli|latin||tanis|cok||BO,PE|And Dağları'nın on telli küçük sazı.|The ten-string little lute of the Andes.|Bolivya ve Peru'nun küçük sazı; beş çift teli parlak ve hızlı akorlarla çalınır.
cuatro|Cuatro|Cuatro|telli|latin||tanis|cok||VE|Venezuela'nın dört telli küçük gitarı.|Venezuela's four-string little guitar.|Venezuela müziğinin ritim sazı; ukuleleye benzer ama farklı akortludur.
cavaquinho|Cavaquinho|Cavaquinho|telli|latin||tanis|cok||BR,PT|Brezilya'nın samba ve choro müziğindeki dört telli küçük sazı.|Brazil's four-string little guitar of samba and choro.|Portekiz kökenli küçük gitar; Brezilya'da sambanın ritim akorlarını ve choro ezgilerini çalar.
tres|Tres|Tres|telli|latin||tanis|cok||CU|Küba'nın üç çift telli gitarı; son müziğinin sesi.|Cuba's guitar with three pairs of strings; the voice of son.|Küba son müziğinin ayırt edici sazı; üç çift teli parlak ve ritmik ezgiler çalar.
berimbau|Berimbau|Berimbau|telli|latin|ritim|tanis|vurmali||BR|Brezilya'nın tek telli müzik yayı; capoeira'nın ritmini verir.|Brazil's one-string musical bow that drives capoeira.|Su kabağı rezonatörlü tek telli yay; tel çubukla vurulur, bir taşla perde değiştirilir.
kora|Kora|Kora|telli|afrika||tanis|cok||ML,SN,GM,GN|Batı Afrika griotlarının 21 telli kabak gövdeli arp-lavtası.|The 21-string gourd harp-lute of West African griots.|Mali, Senegal ve Gambiya'nın anlatıcı müzisyenlerinin (griot) çalgısı; iki elin başparmak ve işaret parmağıyla çalınır.
ngoni|Ngoni|Ngoni|telli|afrika||tanis|tek||ML|Batı Afrika'nın deri kaplı, kayık gövdeli lavtası.|West Africa's skin-covered, boat-shaped lute.|Malili müzisyenlerin sazı; blues'un Afrika'daki akrabalarından sayılır.
krar|Krar|Krar|telli|afrika||tanis|cok||ET,ER|Etiyopya'nın beş ya da altı telli lir çalgısı.|Ethiopia's five- or six-string lyre.|Etiyopya ve Eritre'nin lir biçimli çalgısı; şarkılara eşlik etmek için çekilir ya da penayla çalınır.
banjo|Banjo|Banjo|telli|kuzey-amerika|bati|tanis|cok|||Deri kapaklı gövdeli, parlak sesli; bluegrass ve folkun sesi.|Skin-topped and bright; the sound of bluegrass and folk.|Afrika kökenli çalgılardan ABD'de gelişti; beş telli banjo parmak mızraplarıyla hızlı "roll" desenleriyle çalınır.
keman|Keman|Violin|yayli|avrupa|bati|tam|tek|dunya||Orkestranın en tiz yaylısı; klasikten halk müziğine, Türk müziğinden caza.|The highest bowed string; from classical to folk, Turkish music to jazz.|17. yüzyılda İtalya'da bugünkü hâlini aldı; perdesizdir, sesler kulakla ve parmak yeriyle bulunur. Türk müziğinde de çok yaygındır.
viyola|Viyola|Viola|yayli|avrupa|bati|tanis|tek|||Kemandan biraz büyük, daha sıcak ve koyu sesli yaylı.|A little larger than the violin, with a warmer, darker voice.|Kemanla aynı tutulur ama beşli aralık daha pes akortludur; alto anahtarıyla okunur.
cello|Çello|Cello|yayli|avrupa|bati|baslangic|tek|dunya||Dizlerin arasında çalınan, insan sesine en yakın yaylı.|Played between the knees; the bowed string closest to the human voice.|Oturarak, ucundaki demirle yere dayanarak çalınır; geniş ses alanı insan sesine benzetilir.
kontrbas|Kontrbas|Double bass|yayli|avrupa|bati|tanis|tek|||Orkestranın ve cazın en kalın yaylısı.|The deepest bowed string of the orchestra and jazz.|Ayakta ya da yüksek tabureyle çalınır; cazda parmakla çekilir (pizzicato), orkestrada yayla çalınır.
kemence|Karadeniz kemençesi|Black Sea kemenche|yayli|anadolu|makam|tanis|cok||TR|Karadeniz'in üç telli, dizde dik tutulan yaylısı; horon ezgileri.|The Black Sea's upright three-string fiddle; the tunes of the horon dance.|Dar ve uzun gövdeli, üç telli yaylı; teller çoğunlukla ikişer ikişer birlikte çalınır, hızlı horon ezgileriyle bilinir.
klasik-kemence|Klasik kemençe|Classical kemenche|yayli|anadolu|makam|tanis|tek||TR|Armut gövdeli, üç telli; Klasik Türk müziğinin incelikli yaylısı.|Pear-shaped with three strings; the refined fiddle of Turkish classical music.|Armudi kemençe: tırnaklarla telin yanından dokunularak perdesiz çalınır, makamların ince seslerini verir.
kabak-kemane|Kabak kemane|Kabak kemane|yayli|anadolu|makam|tanis|tek||TR|Su kabağı gövdeli Anadolu halk yaylısı.|An Anatolian folk fiddle with a gourd body.|Gövdesi su kabağından yapılan, dizde dik tutulan halk yaylısı; Türkmen ve Yörük ezgileriyle bilinir.
kamancheh|Kamança|Kamancheh|yayli|iran|makam|tanis|tek||IR,AZ,AM|İran ve Kafkasya'nın dikey tutulan, uzun saplı yaylısı.|The upright spike fiddle of Iran and the Caucasus.|Küçük yuvarlak deri kapaklı gövde ve ucundaki demir çubukla dik tutulur; çalarken çalgı döndürülerek tel değiştirilir.
rebap|Rebap|Rebab|yayli|arap|makam|tanis|tek||EG,JO,SA|Arap dünyasının eski yaylı çalgısı.|An ancient bowed instrument of the Arab world.|Pek çok yaylının atası sayılan çalgı; Bedevi şiirine tek telli rebap eşlik eder.
sarangi|Sarangi|Sarangi|yayli|guney-asya|raga|tanis|tek||IN,PK|Kuzey Hindistan'ın insan sesini taklit eden yaylısı.|North India's bowed instrument that imitates the human voice.|Parmakların tırnak dibiyle telin yanından dokunarak çalınır; onlarca sempatik teliyle şan müziğine eşlik eder.
erhu|Erhu|Erhu|yayli|cin|pentatonik|tanis|tek|yukselen|CN|Çin'in iki telli, yayı teller arasında geçen yaylısı.|China's two-string fiddle with the bow between the strings.|Piton derisi kaplı küçük gövdeli iki telli yaylı; yay iki telin arasından geçer, ses insanın şarkı söylemesine benzer.
haegeum|Haegeum|Haegeum|yayli|japonya-kore|pentatonik|tanis|tek||KR|Kore'nin iki telli dikey yaylısı.|Korea's two-string upright fiddle.|Erhuya benzer iki telli yaylı; telleri klavyeye değil havada basılarak çalınır.
masenqo|Masenqo|Masenqo|yayli|afrika||tanis|tek||ET|Etiyopya'nın tek telli, elmas gövdeli yaylısı.|Ethiopia's one-string diamond-bodied fiddle.|Etiyopyalı azmari şarkıcıların tek telli yaylısı; şarkıya eşlik eder ve yorum yapar gibi çalınır.
piyano|Piyano|Piano|klavyeli|avrupa|bati|tam|cok|dunya||88 tuş; hem ezgi hem armoni, bütün müziklerin ortak dili.|88 keys; melody and harmony together, the shared language of all music.|18. yüzyılda İtalya'da icat edildi; tuşa basınca keçeli bir çekiç teli vurur. Dijital piyano ve klavye de aynı tuş düzenini kullanır.
org|Org|Organ|klavyeli|avrupa|bati|tanis|cok|||Borulardan ya da elektronik devrelerden ses veren pedallı klavyeli.|A keyboard with pipes or electronics and a pedalboard.|Kilise orgu borulara hava göndererek, elektronik org devrelerle ses verir; ayak pedallarıyla bas çalınır.
klavsen|Klavsen|Harpsichord|klavyeli|avrupa|bati|tanis|cok|||Telleri çekilerek çalınan Barok dönemin klavyelisi.|The Baroque keyboard whose strings are plucked.|Piyanodan önceki dönemin klavyelisi; tuşa basınca bir mızrap teli çeker, ses gücü değişmez.
akordeon|Akordeon|Accordion|kamisli|avrupa|bati|baslangic|cok|dunya||Körükle havalanan serbest kamışlı; tango, musette ve halk müziği.|A bellows-driven free reed; tango, musette and folk.|Sağ elde klavye ya da düğmeler, sol elde bas ve akor düğmeleri; körük açılıp kapandıkça kamışlar titreşir.
armonyum|Armonyum|Harmonium|kamisli|guney-asya|raga|tanis|cok||IN,PK|Körüğü elle basılan küçük klavyeli; Hint ve Pakistan müziğinde yaygın.|A small hand-pumped keyboard, widespread in Indian and Pakistani music.|Bir elle körük basılırken öbür elle çalınan serbest kamışlı klavye; ilahiler ve kavvali müziği eşliğinde.
bandoneon|Bandoneon|Bandoneon|kamisli|latin|bati|tanis|cok||AR,UY|Düğmeli, körüklü; Arjantin tangosunun ruhu.|Button keys and bellows; the soul of Argentine tango.|Almanya'da yapıldı, Buenos Aires'te tangonun sesi oldu; aynı düğme körük açılırken ve kapanırken farklı ses verir.
mizika|Mızıka|Harmonica|kamisli|avrupa|bati|baslangic|tek|ucuz,dunya||Cebe sığan serbest kamışlı; blues ve folkun sesi.|A pocket-sized free reed; the sound of blues and folk.|Üflerken ve çekerken farklı ses veren kamışlar; 10 delikli diatonik mızıka blues ve folkta en yaygın olanı.
hulusi|Hulusi|Hulusi|kamisli|cin|pentatonik|tanis|tek|ucuz|CN|Çin'in su kabağı hazneli serbest kamışlı flütü; yumuşak sesli ve kolay.|China's gourd free-reed pipe; mellow and easy.|Yunnan'ın çalgısı; su kabağı hazneye takılı bambu borularda serbest kamış titreşir, ses yumuşak ve kesintisizdir.
khaen|Khaen|Khaen|kamisli|guneydogu-asya||tanis|cok||LA,TH|Laos ve Tayland'ın bambu borulu ağız orgu.|The bamboo mouth organ of Laos and Thailand.|İki sıra bambu borunun her birinde metal serbest kamış vardır; üflerken ve çekerken akorlar çalınır.
flut|Flüt|Flute|tahta|avrupa|bati|baslangic|tek|dunya||Yan tutulan, kamışsız üflemeli; orkestranın parlak sesi.|Held sideways with no reed; the bright voice of the orchestra.|Metal yapılmasına rağmen tahta üflemeliler ailesindendir; dudakla yan delikten üflenir.
blok-flut|Blok flüt|Recorder|tahta|avrupa|bati|baslangic|tek|ucuz,dunya||Düz tutulan, kolay ses veren okul flütü; ucuz ve hafif.|Held straight; the easy, cheap and light school flute.|Ağızlığı sesi kendisi oluşturur; Rönesans ve Barok müziğinin de ciddi çalgısıdır.
klarnet|Klarnet|Clarinet|tahta|avrupa|bati|baslangic|tek|dunya|TR|Tek kamışlı; klasik, caz ve Roman müziğinin sesi.|Single reed; the sound of classical, jazz and Romani music.|Tek kamışlı silindirik borulu üflemeli; Türkiye'de Sol klarnet Roman ve fasıl müziğinin yıldızıdır.
saksafon|Saksafon|Saxophone|tahta|avrupa|bati|baslangic|tek|dunya||Metal gövdeli ama tek kamışlı; cazın simgesi.|Metal body but a single reed; the icon of jazz.|1840'larda Belçikalı Adolphe Sax icat etti; alto ve tenor saksafon en yaygın olanlarıdır.
obua|Obua|Oboe|tahta|avrupa|bati|tanis|tek|||Çift kamışlı, şarkı söyler gibi sesli.|Double reed with a singing voice.|Orkestra akordunu La sesiyle veren çalgı; çift kamışı çalgıcı kendisi hazırlar.
fagot|Fagot|Bassoon|tahta|avrupa|bati|tanis|tek|||Orkestranın kalın sesli çift kamışlısı.|The orchestra's deep double reed.|Uzun borusu ikiye katlanmış çift kamışlı; hem esprili hem hüzünlü sesler çıkarır.
ney|Ney|Ney|tahta|anadolu|makam|tanis|tek||TR,IR,EG|Kamıştan yapılan; Mevlevi ve Klasik Türk müziğinin üfleme sazı.|Made of reed cane; the end-blown flute of Mevlevi and Turkish classical music.|Kamıştan yapılan, uçtan üflenen flüt; ses çıkarmak sabır ister, nefesin incelikleriyle makamları dile getirir.
kaval|Kaval|Kaval|tahta|anadolu||tanis|tek||TR,BG,MK|Çobanların iki ucu açık uzun flütü.|The shepherd's long open-ended flute.|Anadolu ve Balkanlar'ın uçtan üflenen uzun flütü; dairesel nefesle uzun ezgiler çalınır.
zurna|Zurna|Zurna|tahta|anadolu|makam|tanis|tek||TR|Çift kamışlı; davulla düğünlerin gür sesi.|Double reed; the loud voice of weddings with the drum.|Konik borulu çift kamışlı üflemeli; açık havada davulla birlikte çalınır, dairesel nefes kullanılır.
tulum|Tulum|Tulum|tahta|anadolu||tanis|tek||TR,GE|Karadeniz'in keçi derisi tulumlu gaydası.|The Black Sea bagpipe with a goatskin bag.|Doğu Karadeniz'in demsiz gaydası; iki paralel borusu tulumdaki havayla sürekli çalar.
duduk|Duduk|Duduk|tahta|anadolu||tanis|tek||AM,AZ,GE|Kayısı ağacından çift kamışlı; hüzünlü sesiyle Kafkasya'nın sembolü.|Apricot wood and a wide double reed; the mournful voice of the Caucasus.|Büyük çift kamışlı, kısa üflemeli; ikinci bir duduk sürekli dem tutar. Ermeni duduğu UNESCO listesindedir.
mizmar|Mizmar|Mizmar|tahta|arap|makam|tanis|tek||EG|Arap dünyasının zurnaya benzeyen çift kamışlısı.|The Arab world's zurna-like double reed.|Mısır halk müziği ve düğünlerinde çalınan gür sesli çift kamışlı üflemeli.
bansuri|Bansuri|Bansuri|tahta|guney-asya|raga|tanis|tek||IN|Kuzey Hindistan'ın bambu yan flütü.|North India's bamboo transverse flute.|Krişna'nın flütü olarak bilinir; kayan sesler ve süslemelerle ragalar çalınır.
shehnai|Shehnai|Shehnai|tahta|guney-asya|raga|tanis|tek||IN|Hindistan'ın düğün ve tören çift kamışlısı.|India's double reed for weddings and ceremonies.|Zurnanın akrabası çift kamışlı; Kuzey Hindistan'da uğur getirdiğine inanılan sesiyle törenlerde çalınır.
dizi|Dizi|Dizi|tahta|cin|pentatonik|tanis|tek||CN|Çin'in zar kaplı delikli bambu yan flütü.|China's bamboo flute with a buzzing membrane hole.|Bir deliği ince bir zarla kaplıdır; bu zar sese parlak, vızıltılı bir renk verir.
suona|Suona|Suona|tahta|cin|pentatonik|tanis|tek||CN|Çin'in gür sesli çift kamışlısı.|China's loud double reed.|Zurnanın Çin'deki akrabası; düğün ve cenaze törenlerinde açık havada çalınır.
shakuhachi|Shakuhachi|Shakuhachi|tahta|japonya-kore|pentatonik|tanis|tek||JP|Japonya'nın uçtan üflenen bambu flütü.|Japan's end-blown bamboo flute.|Zen rahiplerinin meditasyon çalgısı; beş delikle ve baş hareketleriyle ince sesler bulunur.
daegeum|Daegeum|Daegeum|tahta|japonya-kore|pentatonik|tanis|tek||KR|Kore'nin zar delikli büyük bambu flütü.|Korea's large bamboo flute with a buzzing membrane.|Kore saray ve halk müziğinin büyük yan flütü; zar deliği sese canlı bir titreşim katar.
gayda|İskoç gaydası|Bagpipes|tahta|avrupa||tanis|tek||GB|İskoçya'nın tulumlu, dem borulu gaydası.|Scotland's bagpipe with drones.|Tulumdaki hava ezgi borusunu ve üç dem borusunu sürekli çalar; dokuz notalık ezgilerle çalınır.
tin-whistle|Tin whistle|Tin whistle|tahta|avrupa||tanis|tek|ucuz|IE|İrlanda'nın altı delikli ucuz metal düdüğü.|Ireland's cheap six-hole whistle.|İrlanda halk müziğinin cebe sığan düdüğü; blok flüt gibi kolay ses verir.
quena|Quena|Quena|tahta|latin|pentatonik|tanis|tek||PE,BO|And Dağları'nın uçtan üflenen kamış flütü.|The end-blown cane flute of the Andes.|Ağızlığı çentikli uçtan üflenen flüt; And müziğinin hüzünlü ezgilerini çalar.
zampona|Zampoña|Pan flute|tahta|latin|pentatonik|tanis|tek||PE,BO|And Dağları'nın sıra sıra borulu pan flütü.|The Andean pan pipes.|Farklı uzunlukta kamış borular yan yana bağlanır; iki sıra boru iki çalgıcı arasında bölüşülerek de çalınır.
okarina|Okarina|Ocarina|tahta|avrupa|bati|baslangic|tek|ucuz,yukselen||Kil ya da plastikten kapalı hazneli küçük flüt; ucuz ve kolay.|A small vessel flute of clay or plastic; cheap and easy.|19. yüzyılda İtalya'da bugünkü hâlini aldı; parmak delikleriyle bir ile bir buçuk oktav arası ses verir, öğrenmesi kolaydır.
didgeridoo|Didgeridoo|Didgeridoo|tahta|kuzey-amerika|ritim|tanis|tek||AU|Avustralya Aborjinlerinin dairesel nefesle çalınan uzun borusu.|The Aboriginal Australian drone pipe played with circular breathing.|Termitlerin oyduğu okaliptüs dalından yapılır; dudak titreşimiyle sürekli dem ve ritmik sesler çıkarılır.
yerli-flutu|Kuzey Amerika yerli flütü|Native American flute|tahta|kuzey-amerika|pentatonik|tanis|tek|ucuz|US|İki hazneli, kolay ses veren ahşap flüt.|A two-chamber wooden flute that sounds easily.|Hava önce bir hazneye üflenir, bir blokun altından ses hazesine geçer; pentatonik akortludur ve kolay ses verir.
trompet|Trompet|Trumpet|bakir|avrupa|bati|baslangic|tek|dunya||Üç pistonlu, parlak ve güçlü; cazdan bandoya.|Three valves, bright and strong; from jazz to marching band.|Dudakların ağızlıkta titreşmesiyle ses verir; pistonlar boru uzunluğunu değiştirir.
trombon|Trombon|Trombone|bakir|avrupa|bati|tanis|tek|||Sürgülü bakır; kayan sesleri ve caz big band'leriyle.|The slide brass; glissandos and jazz big bands.|Pistonsuz; sürgü ileri geri itilerek perde değiştirilir.
korno|Korno|French horn|bakir|avrupa|bati|tanis|tek|||Kıvrık borulu, yumuşak ve sıcak sesli orkestra bakırı.|The coiled orchestral brass with a warm, soft tone.|Yaklaşık dört metrelik kıvrık boru; sağ el kalağın içinde durarak sesi biçimlendirir.
tuba|Tuba|Tuba|bakir|avrupa|bati|tanis|tek|||Bakırların en kalını.|The deepest brass.|Bando ve orkestranın bas çalgısı; büyük ağızlığı ve geniş borusuyla derin sesler verir.
bateri|Bateri|Drum kit|davul|kuzey-amerika|ritim|baslangic|vurmali|dunya||Davul seti; pop, rock ve cazın ritim motoru.|The drum kit; the rhythm engine of pop, rock and jazz.|20. yüzyıl başında ABD'de tek kişinin çaldığı set olarak doğdu: bas davul, trampet, tomlar ve ziller.
darbuka|Darbuka|Darbuka|davul|anadolu|ritim|baslangic|vurmali||TR,EG,MA|Kadeh biçimli tek yüzlü; düm ve tek vuruşlarıyla Orta Doğu ritimleri.|The goblet drum; Middle Eastern rhythms in dum and tek.|Ortadaki "düm" (kalın) ve kenardaki "tek" (ince) vuruşlarla usuller çalınır; Roman havası, çiftetelli, maksum gibi.
davul|Davul|Davul|davul|anadolu|ritim|tanis|vurmali||TR|Anadolu'nun tokmak ve çubukla çalınan büyük davulu.|Anatolia's big drum, played with a beater and a thin stick.|İki yüzlü büyük davul; bir yüzüne kalın tokmakla, öbürüne ince çubukla (çırpı) vurulur, zurnayla birlikte çalınır.
bendir|Bendir|Bendir|davul|anadolu|ritim|tanis|vurmali||TR,MA,DZ|Çerçeve davul; Anadolu ve Kuzey Afrika'nın tasavvuf ritmi.|A frame drum; the Sufi rhythm of Anatolia and North Africa.|Büyük çerçeve davul; Kuzey Afrika türünde derinin altındaki teller vızıltılı bir ses katar.
kudum|Kudüm|Kudüm|davul|anadolu|ritim|tanis|vurmali||TR|Mevlevi müziğinin çift küçük davulu.|The pair of small kettledrums of Mevlevi music.|Bakır gövdeli iki küçük davul; Klasik Türk müziğinde usulü (ritim kalıbını) tutar.
def|Def (tef)|Def (tambourine)|davul|anadolu|ritim|tanis|vurmali||TR|Zilli çerçeve davul.|A frame drum with jingles.|Çerçevesine küçük ziller takılı çerçeve davul; halk ve sanat müziğinde ritim tutar.
riq|Rık|Riq|davul|arap|ritim|tanis|vurmali||EG,SY,LB|Arap klasik müziğinin zilli küçük çerçeve davulu.|The small jingled frame drum of Arabic classical music.|Balık derisi kaplı küçük çerçeve davul; parmaklarla incelikli vuruşlar ve zil sesleriyle çalınır.
daf|Daf|Daf|davul|iran|ritim|tanis|vurmali||IR,IQ|İran ve Kürt müziğinin halkalı büyük çerçeve davulu.|The large ringed frame drum of Iranian and Kurdish music.|İç tarafında metal halkalar olan büyük çerçeve davul; güçlü ve ritmik vuruşlarla çalınır.
tombak|Tombak|Tombak|davul|iran|ritim|tanis|vurmali||IR|İran'ın kadeh biçimli ahşap davulu.|Iran's goblet drum carved from wood.|Zarb da denir; parmak ve avuçla çok çeşitli ve hızlı vuruşlar yapılır.
tabla|Tabla|Tabla|davul|guney-asya|ritim|tanis|vurmali|yukselen|IN,PK|Kuzey Hindistan'ın iki parçalı akortlu davulu.|North India's tuned pair of hand drums.|Sağdaki küçük davul akortludur, soldaki büyük davulda avuçla ses bükülür; vuruşlar hece adlarıyla (bol) öğrenilir.
mridangam|Mridangam|Mridangam|davul|guney-asya|ritim|tanis|vurmali||IN|Güney Hindistan'ın iki yüzlü fıçı davulu.|South India's double-headed barrel drum.|Karnatik müziğin ana davulu; iki yüzüyle hem kalın hem akortlu ince sesler verir.
dholak|Dholak|Dholak|davul|guney-asya|ritim|tanis|vurmali||IN,PK|Hint ve Pakistan halk müziğinin iki yüzlü davulu.|The double-headed folk drum of India and Pakistan.|Düğün ve halk şarkılarının davulu; iki eliyle çalınır.
taiko|Taiko|Taiko|davul|japonya-kore|ritim|tanis|vurmali||JP|Japonya'nın güçlü, bagetle çalınan büyük davulları.|Japan's powerful big drums played with sticks.|Ağır bagetlerle vurulan büyük davullar; topluluk hâlinde, koreografiyle çalınır.
janggu|Janggu|Janggu|davul|japonya-kore|ritim|tanis|vurmali||KR|Kore'nin kum saati biçimli iki yüzlü davulu.|Korea's hourglass-shaped double drum.|İki yüzü farklı ses verir; bir yüzü bambu çubukla, öbürü elle ya da tokmakla çalınır.
djembe|Djembe|Djembe|davul|afrika|ritim|tanis|vurmali|yukselen|ML,GN,SN|Batı Afrika'nın elle çalınan kadeh davulu.|West Africa's hand-played goblet drum.|Keçi derisi kaplı kadeh davul; bas, açık ve tokat vuruşlarıyla üç ana ses verir.
konusan-davul|Konuşan davul|Talking drum|davul|afrika|ritim|tanis|vurmali||NG,GH|Gergisi sıkılarak perdesi değişen Batı Afrika davulu.|West Africa's drum whose pitch changes as you squeeze it.|Kum saati biçimli davul koltuk altında tutulur; gergi ipleri sıkıldıkça perde yükselir ve konuşmanın tonlarını taklit eder.
udu|Udu|Udu|davul|afrika|ritim|tanis|vurmali||NG|Nijerya'nın kilden delikli testi davulu.|Nigeria's clay pot drum with a side hole.|Kilden yapılmış testi; delik avuçla kapatılıp açılarak derin, sulu sesler çıkarılır.
bodhran|Bodhrán|Bodhrán|davul|avrupa|ritim|tanis|vurmali||IE|İrlanda'nın çift başlı tokmakla çalınan çerçeve davulu.|Ireland's frame drum played with a double-ended beater.|İrlanda halk müziğinin davulu; sol el derinin arkasından basarak perdeyi değiştirir.
cajon|Cajón|Cajón|davul|latin|ritim|tanis|vurmali|ucuz|PE|Üstüne oturulup çalınan kutu davul; akustik gruplarda bateri yerine.|A box drum you sit on; the acoustic band's drum kit.|Peru kökenli tahta kutu; ön yüzünün ortası bas, kenarı tiz ses verir. Flamenkoda da yaygındır.
bongo|Bongo|Bongos|davul|latin|ritim|tanis|vurmali||CU|Küba'nın birbirine bağlı iki küçük davulu.|Cuba's pair of small joined drums.|Dizlerin arasında tutulur; parmaklarla hızlı ve parlak ritimler çalınır.
konga|Konga|Conga|davul|latin|ritim|tanis|vurmali||CU|Küba'nın uzun, elle çalınan fıçı davulu.|Cuba's tall hand-played barrel drum.|Salsa ve rumbanın davulu; açık, kapalı ve tokat vuruşlarıyla çalınır.
kalimba|Kalimba|Kalimba|ezgili|afrika|bati|baslangic|tek|ucuz,yukselen||Başparmakla çalınan metal dilli küçük çalgı; ucuz, kolay, rahatlatıcı.|A small metal-tine instrument played with the thumbs; cheap, easy, calming.|Afrika'nın mbirasından esinlenen modern çalgı; 17 dilli kalimba genelde Do majör akortludur, şarkılar sayıyla öğrenilir.
mbira|Mbira|Mbira|ezgili|afrika||tanis|tek||ZW|Zimbabve Shona halkının kabak rezonatörlü metal dilli çalgısı.|The Shona metal-tine instrument of Zimbabwe, played inside a gourd.|Kalimbanın atası; tören müziğinde dönen, iç içe geçen ezgiler çalar.
balafon|Balafon|Balafon|ezgili|afrika||tanis|tek||ML,GN,BF|Batı Afrika'nın kabak rezonatörlü tahta ksilofonu.|West Africa's wooden xylophone with gourd resonators.|Tahta tuşların altında asılı su kabakları sesi büyütür; griot geleneğinin çalgılarından.
marimba|Marimba|Marimba|ezgili|latin|bati|tanis|cok||GT,MX|Tahta tuşlu, borulu rezonatörlü büyük ksilofon.|A large wooden-bar xylophone with tube resonators.|Guatemala'nın ulusal çalgısı; dört tokmakla akorlar da çalınabilir.
ksilofon|Ksilofon|Xylophone|ezgili|avrupa|bati|tanis|tek|||Tahta tuşlu, tokmakla çalınan vurmalı.|A wooden-bar percussion instrument played with mallets.|Piyano düzenindeki tahta tuşlara sert tokmaklarla vurulur; parlak ve kısa sesler verir.
steelpan|Steelpan|Steelpan|ezgili|latin|bati|tanis|tek||TT|Trinidad'ın varilden dövülerek yapılmış çelik tavası.|Trinidad's steel drum hammered from an oil barrel.|20. yüzyılda Trinidad ve Tobago'da petrol varillerinden yapıldı; her bölge ayrı bir nota verir.
handpan|Handpan|Handpan|ezgili|avrupa|bati|tanis|tek|yukselen||Elle vurulan, meditatif sesli çelik çalgı.|A steel instrument played with the hands, with meditative tones.|2000'de İsviçre'de yapılan Hang'den doğdu; her handpan belli bir diziye akortludur, yanlış nota çalmak zordur.
celik-dil-davulu|Çelik dil davulu|Steel tongue drum|ezgili|kuzey-amerika|bati|tanis|tek|ucuz||Kesilmiş çelik dilleri olan, ucuz ve kolay.|Cut steel tongues; cheap and easy.|Handpanın ucuz akrabası; elle ya da tokmakla çalınır, genelde pentatonik akortlu olduğu için her nota uyumlu duyulur.
gamelan|Gamelan|Gamelan|ezgili|guneydogu-asya|gamelan|tanis|cok||ID|Endonezya'nın gong ve metalofon topluluk orkestrası.|Indonesia's ensemble of gongs and metallophones.|Bali ve Cava'nın topluluk müziği; slendro ve pelog dizileri batı akortundan farklıdır, çalgılar birlikte akortlanır.
angklung|Angklung|Angklung|ezgili|guneydogu-asya||tanis|tek||ID|Endonezya'nın sallanarak çalınan bambu çalgısı.|Indonesia's shaken bamboo instrument.|Her angklung tek bir nota verir; topluluk hâlinde her kişi kendi notasını sallayarak ezgi kurulur.
kulintang|Kulintang|Kulintang|ezgili|guneydogu-asya||tanis|tek||PH|Filipinler'in sıralı küçük gonglardan oluşan çalgısı.|The Philippine row of small tuned gongs.|Yatay dizilmiş küçük gonglar tokmakla çalınır; Mindanao'nun geleneksel müziği.
ranat|Ranat ek|Ranat ek|ezgili|guneydogu-asya||tanis|tek||TH|Tayland'ın kayık biçimli tahta ksilofonu.|Thailand's boat-shaped wooden xylophone.|Tay klasik topluluğunun ezgi çalgısı; kayık biçimli gövdeye asılı tahta tuşlar.
san|Şan (ses)|Voice (singing)|ses||bati|baslangic|ses|dunya||Kendi sesin: nefes, perde ve şarkı söyleme.|Your own voice: breath, pitch and singing.|İnsan sesi; doğru nefes, rahat gırtlak ve perde kontrolüyle her yaşta geliştirilebilir.
"""

# Keşif için ek özellikler (21 Ara tasarım revizyonu). Satır: id | hedefler | zorluk | bütçe | sessiz | taşınır
# hedef: eslik (şarkılara eşlik), grup (grup ve sahne), klasik, halk (halk ve gelenek), caz (caz ve doğaçlama), rahat (rahatlamak), ritim
# zorluk: başlamanın zorluğu 1 kolay, 2 orta, 3 zor. bütçe: başlangıç çalgısı 1 uygun (~100 $ altı), 2 orta, 3 yüksek.
# sessiz: apartmanda komşuyu rahatsız etmeden çalışılabilir (kulaklıkla elektrikli/dijital dahil). taşınır: çantada taşınır.
HEDEFLER = [
    ("eslik", "Şarkılara eşlik", "Accompany songs"),
    ("grup", "Grup ve sahne", "Band and stage"),
    ("klasik", "Klasik müzik", "Classical music"),
    ("halk", "Halk ve gelenek", "Folk and tradition"),
    ("caz", "Caz ve doğaçlama", "Jazz and improvisation"),
    ("rahat", "Rahatlamak için", "To relax"),
    ("ritim", "Ritim tutmak", "Keep the beat"),
]
OZ = r"""
gitar|eslik,grup,klasik,caz|2|1|1|1
bas-gitar|grup,caz,ritim|1|2|1|1
ukulele|eslik,rahat|1|1|1|1
baglama|halk,eslik|2|1|1|1
ud|halk,klasik|3|2|1|1
kanun|klasik,halk|3|3|1|0
tanbur|klasik|3|2|1|1
cura|halk|2|1|1|1
tar|halk,klasik|3|2|1|1
setar|klasik,rahat|2|2|1|1
dutar|halk|2|1|1|1
dombra|halk|2|1|1|1
komuz|halk|2|1|1|1
rubab|halk|3|2|1|1
santur|klasik,rahat|2|2|0|0
gimbri|halk,ritim|2|2|1|1
sitar|klasik,rahat|3|2|1|0
sarod|klasik|3|3|0|0
veena|klasik|3|3|1|0
tanpura|rahat,klasik|1|2|1|0
guzheng|klasik,rahat|2|2|1|0
pipa|klasik|3|2|1|1
guqin|rahat,klasik|3|2|1|0
yangqin|halk|2|3|0|0
shamisen|halk|3|2|0|1
koto|klasik,rahat|2|3|1|0
biwa|halk|3|3|1|1
gayageum|halk,rahat|2|3|1|0
dan-bau|halk|3|2|1|1
sasando|halk,rahat|2|2|1|1
arp|klasik,rahat|2|3|1|0
mandolin|halk,eslik|2|1|1|1
buzuki|halk|2|2|1|1
balalayka|halk|2|1|1|1
kantele|halk,rahat|1|2|1|1
cimbalom|halk|3|3|0|0
charango|halk|2|2|1|1
cuatro|eslik,halk|2|2|1|1
cavaquinho|eslik,halk|2|1|1|1
tres|halk|2|2|1|1
berimbau|ritim,halk|2|1|1|1
kora|halk,rahat|2|2|1|0
ngoni|halk|2|2|1|1
krar|halk|2|1|1|1
banjo|halk,eslik|2|2|0|1
keman|klasik,halk|3|2|0|1
viyola|klasik|3|2|0|1
cello|klasik|3|2|0|0
kontrbas|klasik,caz|3|3|0|0
kemence|halk|3|2|1|1
klasik-kemence|klasik|3|2|1|1
kabak-kemane|halk|2|1|1|1
kamancheh|halk,klasik|3|2|1|1
rebap|halk|3|2|1|1
sarangi|klasik|3|2|1|1
erhu|halk,klasik|3|1|0|1
haegeum|halk|3|2|0|1
masenqo|halk|2|1|1|1
piyano|klasik,eslik,caz,grup|1|2|1|0
org|klasik|2|3|0|0
klavsen|klasik|2|3|1|0
akordeon|halk,eslik|2|2|0|1
armonyum|eslik|2|2|0|0
bandoneon|halk|3|3|0|1
mizika|caz,eslik|1|1|1|1
hulusi|rahat|1|1|1|1
khaen|halk|2|1|0|1
flut|klasik,caz|2|2|0|1
blok-flut|klasik|1|1|1|1
klarnet|klasik,caz,halk|2|2|0|1
saksafon|caz,grup|2|2|0|1
obua|klasik|3|3|0|1
fagot|klasik|3|3|0|0
ney|klasik,rahat|3|1|1|1
kaval|halk,rahat|3|1|1|1
zurna|halk|3|1|0|1
tulum|halk|3|2|0|1
duduk|halk,rahat|3|1|1|1
mizmar|halk|3|1|0|1
bansuri|klasik,rahat|2|1|1|1
shehnai|klasik|3|1|0|1
dizi|halk|2|1|0|1
suona|halk|3|1|0|1
shakuhachi|rahat|3|2|1|1
daegeum|halk|3|2|1|1
gayda|halk|3|3|0|1
tin-whistle|halk|1|1|0|1
quena|halk|3|1|1|1
zampona|halk|2|1|1|1
okarina|rahat|1|1|1|1
didgeridoo|rahat,ritim|2|1|0|1
yerli-flutu|rahat|1|1|1|1
trompet|caz,grup,klasik|2|2|0|1
trombon|caz,klasik|2|2|0|1
korno|klasik|3|3|0|1
tuba|klasik|2|3|0|0
bateri|grup,ritim|2|3|0|0
darbuka|ritim,halk|1|1|0|1
davul|ritim,halk|2|2|0|1
bendir|ritim,rahat|1|1|0|1
kudum|ritim,klasik|2|2|0|1
def|ritim,halk|1|1|0|1
riq|ritim|2|2|0|1
daf|ritim,halk|2|2|0|1
tombak|ritim|2|2|0|1
tabla|ritim,klasik|3|2|0|1
mridangam|ritim,klasik|3|2|0|1
dholak|ritim,halk|2|1|0|1
taiko|ritim|2|3|0|0
janggu|ritim,halk|2|2|0|1
djembe|ritim|1|1|0|1
konusan-davul|ritim|2|1|0|1
udu|ritim,rahat|2|2|1|1
bodhran|ritim,halk|2|1|0|1
cajon|ritim,grup|1|1|0|1
bongo|ritim|1|1|0|1
konga|ritim|1|2|0|0
kalimba|rahat|1|1|1|1
mbira|rahat,halk|2|2|1|1
balafon|halk,ritim|2|2|0|0
marimba|klasik,halk|2|3|0|0
ksilofon|klasik|1|2|0|0
steelpan|halk|2|3|0|0
handpan|rahat|1|3|0|1
celik-dil-davulu|rahat|1|1|1|1
gamelan|halk|2|3|0|0
angklung|halk|1|1|0|1
kulintang|halk|2|3|0|0
ranat|halk|2|3|0|0
san|grup,klasik,halk|2|1|0|1
"""

# Keşif kartları ve koleksiyon başlıkları için kısa adlar ve tek satırlık açıklamalar (tr, en).
AILE_EK = {
    "telli": ("Telli", "Plucked", "Parmakla ya da mızrapla çekilen teller: gitardan bağlamaya.", "Strings you pluck or strum: from guitar to bağlama."),
    "yayli": ("Yaylı", "Bowed", "Yayla çalınan teller: kemandan erhuya.", "Strings played with a bow: from violin to erhu."),
    "klavyeli": ("Klavyeli", "Keys", "Tuşlarla çalınanlar: piyano, org ve klavsen.", "Played with keys: piano, organ and harpsichord."),
    "kamisli": ("Kamışlı", "Free reed", "Nefesle ya da körükle titreşen kamışlar: mızıka ve akordeon.", "Reeds moved by breath or bellows: harmonica and accordion."),
    "tahta": ("Üflemeli", "Wind", "Nefesin şarkısı: flüt, ney, klarnet ve saksafon.", "The song of the breath: flute, ney, clarinet and saxophone."),
    "bakir": ("Bakır", "Brass", "Dudakla titreşen parlak sesler: trompet, trombon ve tuba.", "Bright sounds buzzed by the lips: trumpet, trombone and tuba."),
    "davul": ("Vurmalı", "Drums", "Elle ya da tokmakla ritim: darbukadan bateriye.", "Rhythm by hand or stick: from darbuka to drum kit."),
    "ezgili": ("Ezgili vurmalı", "Melodic percussion", "Ezgi çalan vurmalılar: kalimba, handpan ve marimba.", "Percussion that plays melodies: kalimba, handpan and marimba."),
    "ses": ("Ses", "Voice", "Kendi sesin: nefes, perde ve şarkı.", "Your own voice: breath, pitch and song."),
}
BOLGE_EK = {
    "anadolu": ("Anadolu", "Anatolia", "Sazın, neyin ve darbukanın toprakları; makamlar ve türküler.", "Land of the saz, ney and darbuka; maqams and folk songs."),
    "arap": ("Arap dünyası", "Arab world", "Udun ve kanunun dünyası; çeyrek sesli makamlar.", "The world of the oud and qanun; quarter-tone maqams."),
    "iran": ("İran ve Orta Asya", "Iran and Central Asia", "Tar, setar, santur ve bozkırın iki telli sazları.", "Tar, setar, santur and the two-string lutes of the steppe."),
    "guney-asya": ("Güney Asya", "South Asia", "Sitar, tabla ve bansuri; ragaların incelikli dünyası.", "Sitar, tabla and bansuri; the subtle world of ragas."),
    "cin": ("Çin", "China", "Guzheng, erhu ve pipa; beş sesli ezgilerin binlerce yılı.", "Guzheng, erhu and pipa; thousands of years of five-note melodies."),
    "japonya-kore": ("Japonya ve Kore", "Japan and Korea", "Koto, shamisen, shakuhachi ve taikonun sade gücü.", "The quiet power of koto, shamisen, shakuhachi and taiko."),
    "guneydogu-asya": ("Güneydoğu Asya", "Southeast Asia", "Gamelan gongları, bambu angklung ve tek telli đàn bầu.", "Gamelan gongs, bamboo angklung and the one-string đàn bầu."),
    "avrupa": ("Avrupa", "Europe", "Gitar, piyano ve kemandan handpana; dünyanın en çok çalınanları.", "From guitar, piano and violin to handpan; the world's most played."),
    "latin": ("Latin Amerika", "Latin America", "Charango, cajón, konga ve steelpan; ritmin ve neşenin sesi.", "Charango, cajón, conga and steelpan; the sound of rhythm and joy."),
    "afrika": ("Afrika", "Africa", "Kora, djembe, kalimba ve balafon; müziğin ilk ritimleri.", "Kora, djembe, kalimba and balafon; music's first rhythms."),
    "kuzey-amerika": ("Kuzey Amerika", "North America", "Bas gitar, ukulele, banjo, bateri ve Avustralya'nın didgeridoosu.", "Bass guitar, ukulele, banjo, drum kit and Australia's didgeridoo."),
}
HEDEF_EK = {
    "eslik": ("Akorlarla şarkı söyleyenlere eşlik et.", "Strum chords while you or your friends sing."),
    "grup": ("Bir grupta çal, sahneye çık.", "Play in a band and get on stage."),
    "klasik": ("Eserleri notasıyla, inceliğiyle çal.", "Play pieces from the score, with finesse."),
    "halk": ("Türküler ve dünyanın geleneksel ezgileri.", "Folk songs and traditional melodies of the world."),
    "caz": ("Doğaçla, kendi cümlelerini kur.", "Improvise and find your own phrases."),
    "rahat": ("Sakinleştiren, meditatif sesler.", "Calming, meditative sounds."),
    "ritim": ("Davul ve vurmalılarla ritmi tut.", "Keep the beat with drums and percussion."),
}

def satirlar():
    for s in T.strip().splitlines():
        p = s.split("|")
        assert len(p) == 13, (len(p), s)
        yield p

enst = []
gorulen = set()
aile_id = {a[0] for a in AILELER}
bolge_id = {b[0] for b in BOLGELER} | {""}
for p in satirlar():
    id_, ad, en, aile, bolge, sistem, katman, dinleme, etiket, ulke, alt, alt_en, tanit = [x.strip() for x in p]
    assert id_ not in gorulen, id_
    gorulen.add(id_)
    assert aile in aile_id, (id_, aile)
    assert bolge in bolge_id, (id_, bolge)
    assert katman in ("tam", "baslangic", "tanis"), (id_, katman)
    assert dinleme in ("cok", "tek", "vurmali", "ses"), (id_, dinleme)
    x = {"id": id_, "ad": ad, "en": en, "aile": aile, "bolge": bolge or None, "sistem": sistem or None, "katman": katman, "dinleme": dinleme,
         "etiket": [e for e in etiket.split(",") if e], "ulke": [u for u in ulke.split(",") if u], "alt": alt, "alt_en": alt_en, "tanit": tanit}
    if id_ in AKORT:
        x["akortlar"] = AKORT[id_]
    enst.append(x)
for k in AKORT:
    assert k in gorulen, k
hedef_id = {h[0] for h in HEDEFLER}
oz = {}
for s_ in OZ.strip().splitlines():
    q = [x.strip() for x in s_.split("|")]
    assert len(q) == 6 and q[0] in gorulen and q[0] not in oz, s_
    hed = [h for h in q[1].split(",") if h]
    assert hed and all(h in hedef_id for h in hed), s_
    assert q[2] in "123" and q[3] in "123" and q[4] in "01" and q[5] in "01", s_
    oz[q[0]] = {"hedef": hed, "zorluk": int(q[2]), "butce": int(q[3]), "sessiz": q[4] == "1", "tasinir": q[5] == "1"}
assert set(oz) == gorulen, gorulen - set(oz)
for e in enst:
    e.update(oz[e["id"]])
cikti = {
    "surum": 1,
    "aileler": [{"id": a, "ad": b, "en": c, **dict(zip(("kisa", "kisa_en", "acik", "acik_en"), AILE_EK[a]))} for a, b, c in AILELER],
    "bolgeler": [{"id": a, "ad": b, "en": c, **dict(zip(("kisa", "kisa_en", "acik", "acik_en"), BOLGE_EK[a]))} for a, b, c in BOLGELER],
    "sistemler": [{"id": a, "ad": b, "en": c} for a, b, c in SISTEMLER],
    "hedefler": [{"id": a, "ad": b, "en": c, **dict(zip(("acik", "acik_en"), HEDEF_EK[a]))} for a, b, c in HEDEFLER],
    "katmanlar": [{"id": "tam", "ad": "Tam kurs", "en": "Full course"}, {"id": "baslangic", "ad": "Başlangıç kursu (yakında)", "en": "Starter course (soon)"}, {"id": "tanis", "ad": "Hocayla tanış", "en": "Meet it with the teacher"}],
    "enstrumanlar": enst,
}
yol = pathlib.Path(__file__).resolve().parent.parent / "web" / "enstrumanlar.json"
yol.write_text(json.dumps(cikti, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
from collections import Counter
print(len(enst), "enstrüman;", dict(Counter(e["katman"] for e in enst)), dict(Counter(e["aile"] for e in enst)))
