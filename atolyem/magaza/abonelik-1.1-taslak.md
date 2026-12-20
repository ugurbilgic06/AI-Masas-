# Atölyem 1.1: abonelik için mağaza ve gizlilik taslağı

Durum: TASLAK. Satış kapalı; satış açma ve mağaza incelemesine gönderim ayrıca sorulur (MK-012). Fiyat ve dakika kararı: Mirac 20 Ara 15.20 UTC "Fiyat aynı, dakika ayarlı" (ek dakika paketleri süresiz, 20 Ara 16.19 UTC); 10 dakikalık ders maliyeti ölçümünden sonra 20 Ara 21.28 UTC "Dakikalar azalsın (45/65/45)".

## 1. Ürünler (karar: Hoca 349,99 TL/ay, Usta 499,99 TL/ay, Hoca yıllık 2.999,99 TL; ek paketler 99,99 TL ve 249,99 TL)

| Plan | App Store ürün kimliği | Play abonelik : temel plan | Dakika |
|---|---|---|---|
| Hoca aylık | atolyem_hoca_aylik | atolyem_hoca : aylik | ayda 45 |
| Usta aylık | atolyem_usta_aylik | atolyem_usta : aylik | ayda 65 |
| Hoca yıllık | atolyem_hoca_yillik | atolyem_hoca : yillik | ayda 45 (12 ay) |
| Ek 10 dakika (tüketilebilir) | atolyem_ek_10 | atolyem_ek_10 (tek seferlik ürün) | 10, süresiz |
| Ek 30 dakika (tüketilebilir) | atolyem_ek_30 | atolyem_ek_30 (tek seferlik ürün) | 30, süresiz |

- Dakikalar sunucu ayarı: hoca_dk 45, usta_dk 65, paket_urun `atolyem_ek_10=600,atolyem_ek_30=1800` (saniye), paket_gun 0 (süresiz; Apple 3.1.1: satın alınan dakikanın süresi dolamaz). Önce aylık (ya da ücretsiz) dakika harcanır, sonra paket. Ek paketler aboneliksiz de alınabilir.

- App Store: tek abonelik grubu "Atölyem" (yükseltme sırası: Usta > Hoca yıllık > Hoca aylık). Görünen adlar ve açıklamalar Türkçe. İnceleme için abonelik ekranının görüntüsü.
- Sunucu eşlemesi (yönetim ayarı urun_plan): `atolyem_hoca_aylik=hoca,atolyem_usta_aylik=usta,atolyem_hoca_yillik=hoca,atolyem_hoca=hoca,atolyem_usta=usta`
- RevenueCat: proje "Atölyem", iOS (com.vardan.atolyem) ve Android uygulamaları; yetkiler `hoca`, `usta`; "default" teklifinde üç abonelik paketi, "ek_dakika" teklifinde iki tüketilebilir paket (yetkiye bağlanmaz; sunucu non_subscriptions'tan bir kez yazar). Genel SDK anahtarları yönetim ayarlarına (rc_ios, rc_android).
- Mirac'ın adımları tamam (19 Ara): Apple In-App Purchase anahtarı (.p8) ve Play hizmet hesabı JSON'u RevenueCat'te doğrulandı. RevenueCat bildirimi gizli kod istemiyor: sunucu her bildirimde müşteriyi RevenueCat API'sinden yeniden okuyor, sahte bildirim abonelik ya da paket açamaz.

## 2. Gizlilik metnine eklenecek bölüm (yayına 1.1 ile girer)

**Abonelik**
Mobil uygulamada abone olursan satın alma App Store ya da Google Play üzerinden yapılır; kart bilgin Atölyem'e ulaşmaz. Aboneliğini doğrulamak ve durumunu (başlangıç, yenileme, iptal, iade, bitiş) izlemek için RevenueCat, Inc. (ABD) hizmetini kullanırız. RevenueCat'e rastgele cihaz kimliğin, satın alma makbuzu ve işlem bilgileri (ürün, fiyat, para birimi, ülke, alım ve bitiş tarihleri) gider. Atölyem'in sunucusu bu bilgilerden abonelik türünü, mağazayı, fiyatı ve para birimini, tarihleri, ülke kodunu ve işlem numaralarını cihaz kimliğine bağlı olarak saklar; aylık canlı ders dakikan buna göre hesaplanır. Ek dakika paketi alırsan paketin ürünü, dakikası, alım zamanı ve harcanan süre de cihaz kimliğine bağlı olarak saklanır.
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
