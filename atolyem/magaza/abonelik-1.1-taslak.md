# Atölyem 1.1: abonelik için mağaza ve gizlilik taslağı

Durum: TASLAK. Satış kapalı. Fiyat kararı (Mirac) gelmeden mağaza ürünleri açılmaz; satış açma ayrıca sorulur.

## 1. Ürünler (öneri: Hoca 349,99 TL/ay, Usta 499,99 TL/ay, yıllık 1.999,99 TL)

| Plan | App Store ürün kimliği | Play abonelik : temel plan | Dakika |
|---|---|---|---|
| Hoca aylık | atolyem_hoca_aylik | atolyem_hoca : aylik | ayda 60 |
| Usta aylık | atolyem_usta_aylik | atolyem_usta : aylik | ayda 120 |
| Hoca yıllık | atolyem_hoca_yillik | atolyem_hoca : yillik | ayda 60 (12 ay) |

- App Store: tek abonelik grubu "Atölyem" (yükseltme sırası: Usta > Hoca yıllık > Hoca aylık). Görünen adlar ve açıklamalar Türkçe. İnceleme için abonelik ekranının görüntüsü.
- Sunucu eşlemesi (yönetim ayarı urun_plan): `atolyem_hoca_aylik=hoca,atolyem_usta_aylik=usta,atolyem_hoca_yillik=hoca,atolyem_hoca=hoca,atolyem_usta=usta`
- RevenueCat: proje "Atölyem", iOS (com.vardan.atolyem) ve Android uygulamaları; yetkiler `hoca`, `usta`; "default" teklifinde üç paket. Genel SDK anahtarları yönetim ayarlarına (rc_ios, rc_android).
- Mirac'ın adımları (gizli değer, MB-019): Apple In-App Purchase anahtarı (.p8) ve Play hizmet hesabı JSON'unun RevenueCat'e yüklenmesi; RevenueCat bildirimi için Authorization değerinin hem RevenueCat'e hem Worker gizlisi RC_WEBHOOK_KODU'na girilmesi (Claude değeri ekrana yazmadan panoya koyan komut hazırlar).

## 2. Gizlilik metnine eklenecek bölüm (yayına 1.1 ile girer)

**Abonelik**
Mobil uygulamada abone olursan satın alma App Store ya da Google Play üzerinden yapılır; kart bilgin Atölyem'e ulaşmaz. Aboneliğini doğrulamak ve durumunu (başlangıç, yenileme, iptal, iade, bitiş) izlemek için RevenueCat, Inc. (ABD) hizmetini kullanırız. RevenueCat'e rastgele cihaz kimliğin, satın alma makbuzu ve işlem bilgileri (ürün, fiyat, para birimi, ülke, alım ve bitiş tarihleri) gider. Atölyem'in sunucusu bu bilgilerden abonelik türünü, mağazayı, fiyatı ve para birimini, tarihleri, ülke kodunu ve işlem numaralarını cihaz kimliğine bağlı olarak saklar; aylık canlı ders dakikan buna göre hesaplanır.
- Amaç ve dayanak: aboneliğin kurulması ve ifası (KVKK m. 5/2-c), muhasebe ve iade yükümlülükleri (m. 5/2-ç).
- Saklama: abonelik kayıtları aboneliğin bitişinden sonra 2 yıl (iade ve itirazlar için). [Mirac/hukuk onayı]
- Yurt dışı aktarım (RevenueCat, ABD): dayanak hukuken netleşmeli. [AÇIK KONU: standart sözleşme + KVKK bildirimi ya da abonelik ekranında ayrı açık rıza]

English summary ek cümlesi: "If you subscribe in the mobile app, the purchase is processed by the App Store or Google Play. We use RevenueCat, Inc. (USA) to validate purchases and track subscription status; it receives your random device ID and transaction details. Our server keeps subscription events (product, store, price, currency, dates, country, transaction IDs) linked to your device ID for 2 years after the subscription ends."

"Saklama süreleri" listesine: "Abonelik kayıtları: aboneliğin bitişinden sonra 2 yıl." Sunucuya da aynı süreli temizlik eklenecek (odeme tablosu).

## 3. Mağaza beyanları

- Apple gizlilik etiketi: "Purchases > Purchase History" ekle (amaç: App Functionality; kullanıcıya bağlı: cihaz kimliğine bağlı olduğu için Evet; izleme: Hayır). "Identifiers > User ID" (rastgele cihaz kimliği RevenueCat'e app user ID olarak gidiyor; amaç App Functionality).
- Play veri güvenliği: "Financial info > Purchase history" toplanıyor (amaç: App functionality; paylaşım yok, RevenueCat hizmet sağlayıcı). "Device or other IDs" zaten var mı kontrol et.
- App Store açıklamasının sonuna: "Kullanım koşulları: https://atolyem.vardan.systems/kosullar" (abonelikli uygulamada EULA bağlantısı şart) ve gizlilik bağlantısı.
- İnceleme notu: 1.1 arayüzüne göre güncel metin `surum-1.1.md` içinde (abonelik ekranına ana ekrandaki süreden ya da Ayarlar > "Abonelik seçenekleri"nden gidilir).

## 4. Sürüm

- iOS 1.1 ve Android 1.1 yapıları (RevenueCat eklentisi store-kit'te, b209a94). Satış sunucudan açılır: yönetim ayarında satis_acik=1 (Mirac'ın onayıyla).
