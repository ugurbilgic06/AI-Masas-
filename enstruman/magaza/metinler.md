# Müzik Hocam / My Music Teacher: mağaza metinleri (taslak, 21 Ara 2026)

Gönderim ve satış ayrıca kartla sorulur (MK-012). Bu dosya yalnız metinlerdir; mağazaya henüz bir şey girilmedi.
Uygulama yalnız iPhone (iPad görseli gerekmez). Paket kimliği com.vardan.enstruman.

## Ortak bilgiler

- Destek adresi: https://enstruman.vardan.systems/ (site, destek bölümü)
- Gizlilik: https://enstruman.vardan.systems/gizlilik (TR), https://enstruman.vardan.systems/privacy (EN). Yayında (yasal_acik 1, 21 Ara satışa hazırlık kartı).
- Kullanım koşulları: https://enstruman.vardan.systems/kosullar (TR), https://enstruman.vardan.systems/terms (EN)
- Yaş derecesi: 18+ (canlı hoca Google Gemini API ile çalışır; Gemini ek şartları 18 yaş altını yasaklar). Kumar, şiddet, cinsellik yok. Kullanıcıların birbirine yazdığı içerik yok.
- Kategori: Eğitim (birincil), Müzik (ikincil).
- Ülkeler: Çin hariç tüm ülkeler (Mirac 17.11 UTC fiyat kartı).
- Abonelik grubu: "Müzik Hocam" (enstruman_hoca_aylik, enstruman_usta_aylik, enstruman_hoca_yillik); tüketilebilir: enstruman_ek_10, enstruman_ek_30.

## Metinler (kaynak dosyalar)

- Türkçe: `metinler-tr.json` (App Store ad, alt başlık, tanıtım, anahtar sözcük, açıklama; Play başlık, kısa, uzun; abonelik grubu ve 5 ürünün adı/açıklaması; iPhone izin metinleri).
- İngilizce (kaynak, çeviri bunu okur): `metinler-en.json`.
- Diğer 8 dil: `yerel/<dil>.json` (es, pt = pt-BR, de, fr, it, ja, ko, id). Sunucu çevirir, `araclar/ceviri-getir.mjs` sınırları denetleyip yazar (rapor `araclar/ceviri-raporu.md`).
- 21 Ara 19.15 UTC: açıklamalar Uğur'un geri bildirimine göre yenilendi ("Hocan önce gösterir": örneği imleçle çalar, yavaş tempoda birlikte çalar, sonra dinleyip düzeltir). Ad ve alt başlıkta yinelenen sözcükler anahtar sözcüklerden çıkarıldı.
- Mağaza kodları: App Store en-US, tr, es-ES (+ es-MX), pt-BR, de-DE, fr-FR (+ fr-CA), it, ja, ko, id; Play en-US, tr-TR, es-ES (+ es-419), pt-BR, de-DE, fr-FR (+ fr-CA), it-IT, ja-JP, ko-KR, id.

## App Review notu (EN)

No sign-in is required. Open the app, choose an instrument (for example Guitar) and start Lesson 1: the phone listens to the instrument on-device. To try the live AI teacher, tap "Play with the live teacher"; every install gets a one-time 10 free minutes, so no purchase is needed to review it. In a live lesson the teacher first plays the example (the app plays it with a cursor on screen), then plays along with the student at a slower tempo, then listens while the student plays alone and corrects them. The teacher is a Google Gemini model reached through our server; audio and occasional camera frames are sent only during a live lesson and are not stored by us (Google may keep them for up to 55 days for abuse monitoring). The live teacher is limited to users 18+ (Apple Declared Age Range is checked where required). Subscriptions: Teacher monthly, Master monthly, Teacher yearly; consumable extra minute packs of 10 and 30 minutes. Restore Purchases is in Settings and on the paywall.

## Veri gizliliği beyanı (App Privacy / Data safety), taslak

Yayını ayrı kartla (App Privacy). Hepsi "uygulama işlevi" amaçlı, cihaz kimliğine bağlı, izleme yok, reklam yok, üçüncü taraf analitik yok.

- Audio Data ve Photos or Videos: yalnız canlı derste, işleme için Google'a (Gemini) gider. Biz saklamayız; Google kötüye kullanım denetimi için 55 güne kadar tutabilir. "Saklanmıyor" denmez.
- Other User Content: "Hocayı bildir" ile gönderilen bildirim (sunucuda 30 gün).
- Coarse Location: ağ adresinden ülke (bölgeye göre dakika ve kötüye kullanım sınırı için); kesin konum yok.
- Purchase History: RevenueCat üzerinden abonelik ve ek dakika (hak kontrolü).
- Device ID: rastgele kurulum kimliği (dakika hakkı); reklam kimliği yok.
- Product Interaction: kullanılan canlı ders dakikası (hak ve günlük sınır) ve 0.3.4'ten beri kimliksiz günlük açılış sayacı (yalnız platform ve "ilk açılış mı"; sunucuda gün × platform toplamı). Amaçlar: App Functionality + Analytics; dakika yüzünden "kimliğe bağlı" kalır, izleme yok. Play: Uygulama etkinliği > Uygulama etkileşimleri, amaç Uygulama işlevi + Analitik, paylaşılmaz.
- Alıştırma kayıtları, ilerleme ve hocanın hafıza notları yalnız telefonda; veri silme Ayarlar'da.
