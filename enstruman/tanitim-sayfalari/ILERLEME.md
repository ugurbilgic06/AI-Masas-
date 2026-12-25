# Çalgı tanıtım sayfaları

Google'dan gelen kişiyi uygulamaya götüren sayfalar. Durum (25 Aralık 2026): üretici, içerik, denetim ve sunucu yaması hazır; **hiçbir şey siteye bağlanmadı, yayımlanmadı.**

## Kullanım

```bash
node enstruman/tanitim-sayfalari/uret.mjs            # üretir ve denetler (tek komut, 10 saniye kadar; Node 22 ve Playwright ister)
python3 enstruman/tanitim-sayfalari/kaynak-denetle.py <boş klasör>   # kaynakları yeniden açar, alıntıları arar (birkaç dakika)
node enstruman/tanitim-sayfalari/denetle.mjs --onayla # metin kanıtla yeniden karşılaştırılıp okunduktan sonra
```

| Dosya | Ne |
|---|---|
| `icerik/<id>.json` | Sayfa metni, Türkçe ve İngilizce; her paragrafta kaynak numarası. Metin burada düzeltilir |
| `kanit/<id>.json` | Her paragrafın kaynaktaki dayanağı (kısa alıntı) |
| `kaynak-durumu.json`, `KAYNAKLAR.md` | Bağlantıların son açılışı; kaynak ve okunma tarihi tablosu |
| `onay.json` | Okunmuş metnin özeti; metin değişirse denetim hata verir |
| `cikti/web/calgi/` | Üretilen sayfalar ve `liste.json` (elle düzenlenmez) |
| `yama/` | Sunucu ve site haritası yaması, onu kopyada deneyen betik |

## Siteye neyin bağlanacağı

Sırayla. Hepsi ayrı onay ister; canlı sunucu `claude/project-thread-ehulwo` dalındaki `web/` klasörünü okur.

1. `cikti/web/calgi/` klasörünü `enstruman/web/calgi/` olarak kopyala.
2. **Yazı tipi:** sayfalar yeni Atölye görünümündedir. `web/site/source-serif-4-latin.woff2` ve `source-serif-4-latin-ext.woff2` bugün canlı dalda yok; onlar da gitmeli. Yoksa başlıklar Georgia ile görünür, sayfa bozulmaz.
3. `git apply enstruman/tanitim-sayfalari/yama/sunucu-ve-site-haritasi.patch`, sonra sunucuyu yayımla. Yama hem 577agp hem ehulwo dalındaki `worker.js`'e uyar. `/calgi/<id>` ve `/en/instrument/<id>` adreslerini açar, sayfaları site haritasına ekler. Yayından önce `verify` skill'indeki `sunucu-deneme` koşulmalı; burada koşulmadı, çünkü depodaki sunucu değişmedi.
4. Ayarlarda `yasal_acik` 1 olmalı (bugün canlıda açık); yoksa gizlilik bağlantıları kırılır.
5. **Ana sayfadan bağlantı:** bugün bu sayfalara yalnız site haritasından ve birbirlerinden ulaşılır. `araclar/site-uret.mjs` içindeki altı çalgı adı (`aletler` listesi) Türkçe ve İngilizce sayfada `/calgi/<id>` ve `/en/instrument/<id>` adreslerine bağlanmalı. Yaması yazılmadı.
6. Yayından sonra: Search Console'a site haritasını bildir.

Yeni bir çalgının dersi `web/dersler.json`'a girince üretici yeniden çalıştırılır; sayfa kendiliğinden "dersi var"a döner (o çalgının Atölye çizimi de gerekir).

## Sayfalar (30 çalgı, 60 sayfa)

| Çalgı | Türkçe | İngilizce | Uygulamada ders |
|---|---|---|---|
| Gitar | /calgi/gitar | /en/instrument/gitar | var |
| Bas gitar | /calgi/bas-gitar | /en/instrument/bas-gitar | var |
| Ukulele | /calgi/ukulele | /en/instrument/ukulele | var |
| Bağlama | /calgi/baglama | /en/instrument/baglama | var |
| Keman | /calgi/keman | /en/instrument/keman | var |
| Piyano | /calgi/piyano | /en/instrument/piyano | var |
| Ud | /calgi/ud | /en/instrument/ud | yakında |
| Kanun | /calgi/kanun | /en/instrument/kanun | yakında |
| Arp | /calgi/arp | /en/instrument/arp | yakında |
| Mandolin | /calgi/mandolin | /en/instrument/mandolin | yakında |
| Banjo | /calgi/banjo | /en/instrument/banjo | yakında |
| Viyola | /calgi/viyola | /en/instrument/viyola | yakında |
| Kontrbas | /calgi/kontrbas | /en/instrument/kontrbas | yakında |
| Akordeon | /calgi/akordeon | /en/instrument/akordeon | yakında |
| Mızıka | /calgi/mizika | /en/instrument/mizika | yakında |
| Flüt | /calgi/flut | /en/instrument/flut | yakında |
| Klarnet | /calgi/klarnet | /en/instrument/klarnet | yakında |
| Saksafon | /calgi/saksafon | /en/instrument/saksafon | yakında |
| Ney | /calgi/ney | /en/instrument/ney | yakında |
| Tin whistle | /calgi/tin-whistle | /en/instrument/tin-whistle | yakında |
| Okarina | /calgi/okarina | /en/instrument/okarina | yakında |
| Didgeridoo | /calgi/didgeridoo | /en/instrument/didgeridoo | yakında |
| Trompet | /calgi/trompet | /en/instrument/trompet | yakında |
| Trombon | /calgi/trombon | /en/instrument/trombon | yakında |
| Bateri | /calgi/bateri | /en/instrument/bateri | yakında |
| Darbuka | /calgi/darbuka | /en/instrument/darbuka | yakında |
| Djembe | /calgi/djembe | /en/instrument/djembe | yakında |
| Kalimba | /calgi/kalimba | /en/instrument/kalimba | yakında |
| Handpan | /calgi/handpan | /en/instrument/handpan | yakında |

- **Bendir sayfası** birleştirirken çıkarıldı (25 Aralık): en zayıf sayfaydı. Sayfa sayısı 29 çalgı, 58.

## Üretilmeyenler

- **Çello:** ders kaynaklarının sitesi indirmeyi reddetti (429); ısrar edilmedi. Yalnız Vikipedi kalıyordu.
- **Tanbur, klasik kemençe, kabak kemane, zurna, tulum, kaval, davul, def, cajon, cura:** açılabilen teknik kaynaklar az ya da kısaydı; ayrıntılı okunmadan sonraya bırakıldı.
- **Kaynağı açılan ama bu turda yazılmayanlar:** buzuki, korno, tuba, obua, duduk, tombak, konga, bongo, blok flüt, marimba, çelik dil davulu, sitar, tabla, shakuhachi, erhu, guzheng, balalayka, org, bodhran. Sıradaki adaylar.
- Katalogdaki geri kalan çalgıların kaynakları bu işte açılmadı.

## Denetim

- Betik: başlık, özet, canonical, hreflang, ders vaadi, 18+ ve yapay zekâ yazısı, yasak sözler, kaynak ve kanıt, sayfalar arası benzerlik, iç bağlantı ve çapa, 320 ve 390 px'te taşma, yamalı sunucunun yanıtı, site haritası. Bilerek bozulmuş kopyada hataları yakaladığı görüldü.
- İki tur bağımsız eleştiri yapıldı. İlk turda altı önemli kusur ve çok sayıda küçük düzeltme, ikinci turda yedi orta kusur çıktı; hepsi düzeltildi. Elenmesi istenen sayfa olmadı. İkinci tur düzeltmelerini ayrı bir göz yeniden okumadı.

## Zayıf kalan ve denetlenemeyen

- **Kanıtın anlamı:** betik alıntının kaynakta geçtiğini bulur, cümlenin ona uyduğunu bilemez; onu yazan ve eleştiren ajanlar okudu. Bir müzik öğretmeni bakmadı.
- **Bağlama:** `web/dersler.json` bağlama derslerini yayından önce bir öğretmenin gözden geçirmesini istiyor; bu sayfa için de geçerli. Tezenenin parmakla tutuluşu kaynakta bulunamadı, yazılmadı.
- **Bendir:** en zayıf sayfa; hata bölümü çoğunlukla tek satıcı yazısına dayanır, sofyan vuruş süreleri kaynakta yoktu.
- **Tek teknik kaynağa yaslananlar:** kanun, okarina, darbuka, akordeon, ney.
- **Köken ve tarih** bilgisi çoğunlukla İngilizce Vikipedi'den.
- **Kaynakta birebir yazmayan çıkarımlar:** kanunda mandal kaldırınca sesin tizleşmesi, udda Türk akordundaki Si-Do yeri, trombonda sürgü kilidini açma, flütte baş dönünce dinlenme, küçük akordeonda Do'yu akort aletiyle bulma.
- **Arama hacmi** ölçülmedi; başlıklar tahmine dayanır.
- Görsel yalnız dersi olan altı çalgıda var (uygulamanın kendi çizimi). İngilizce adreslerde kimlikler Türkçe kalır (`/en/instrument/keman`), istendiği gibi.
