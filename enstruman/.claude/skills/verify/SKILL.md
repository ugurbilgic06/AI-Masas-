---
name: verify
description: Müzik Hocam'da bir değişikliği yerel düzende (sahte model, sahte mağaza) uçtan uca dener ve kırmaya çalışır. Uygulama, sunucu ya da ders içeriğinde davranışı veya görünümü değiştiren işi teslim etmeden önce kullan; yalnız belge için değil.
user-invocable: true
---

# Müzik Hocam'da değişikliği doğrula

Komutlar `enstruman/` klasöründen, Node 22+. İnternet, gerçek model ya da mağaza gerekmez; canlı sunucuya ve gerçek satın almaya dokunulmaz. Kurallar: `docs/PRODUCT.md`, `docs/DESIGN.md`, `docs/SECURITY.md`.

## 1. Hazırla

```bash
(cd uygulama && npm ci && npm run kontrol)     # tip denetimi + birim testleri
bash deneme/baslat.sh                          # sunucu 8787, içerik 8788, sahte model 8790, sahte mağaza 8791, uygulama 5173
export NODE_PATH=$(npm root -g)                # tarayıcı denemeleri Playwright'ı buradan bulur
```

Hepsi "açık" demeli ve `sunucu`/`vite` bu klasörden başlamış olmalı; kapı doluysa eski süreç yanıt verir. İş bitince `bash deneme/durdur.sh`. Denemeler sürerken `uygulama/src`'ye dokunma.

## 2. Değişen yere göre çalıştır (`node deneme/<ad>.mjs`)

| Değişen | Denemeler (yaklaşık süre) |
|---|---|
| `sunucu/worker.js`, `sunucu/sema.sql` | `yazili-arac`, `kapi` (saniyeler); `sunucu-deneme` (2,5 dk); `arka-ses` (2 dk) |
| canlı ders (`ders/canli.svelte.ts`, `CanliKatman`, `hat.ts`) | `canli-ders`, `canli-gosterim`, `baglanti` (her biri 1 dk altı) |
| ilk açılış, onay, izinler | `ilk-yol` |
| telli çalgı, nota, akort, sap resmi | `telli` (2,5 dk) |
| vurmalı (`muzik/vurmali.ts`) | `canli-gosterim` |
| abonelik (`cekirdek/magaza.ts`) | `satin-alma` |
| düzen, CSS, yeni ekran | `pencere` |
| `web/` (dersler, çalgılar, sayfalar) | `sunucu-deneme` |
| `store-kit/` (Android, iOS kabuğu) | GitHub Actions `enstruman-*` işleri. Bazıları CANLI sunucuya ders yazar ve `ehulwo` dalına push ile kendiliğinden başlar: önce iş dosyasını oku |

`gosterim-sonrasi.mjs` varsayılan olarak CANLI sunucuya ve ücretli modele bağlanır; doğrulamada çalıştırma.

Deneme düşerse düzelt, `durdur.sh` ve `baslat.sh` ile yeniden başlat (sunucu kopyadan çalışır), yalnız düşeni yinele.

## 3. Kırmayı dene

Değişikliğe değenleri seç; `deneme/ilk-yol.mjs`'i örnek alıp geçici klasörde (depoya koyma) kısa bir betik yaz. Uygulama `http://127.0.0.1:5173`; ekran görüntülerini kendin bak.

- Aynı düğmeye iki kez ("Başla", onay, "Hocayı çağır", satın al); açılan panelde geri.
- Mikrofon ya da kamera reddedildi, sonra verildi; onayın ortasında uygulamayı kapatıp aç.
- Derste: bağlantı koptu, uygulama 45 saniyeden kısa ve uzun arka planda kaldı, telefon araması, arkada televizyon.
- Ücretsiz süre ya da günlük tavan doldu; satın alma yarıda kesildi.
- 320 ve 360 px, iPad penceresi, gündüz ve koyu görünüm; uzun sözlü dil (`de`), `ja`; ekranda Türkçe ya da İngilizce kalmış metin.
- Kamera kapalıyken ya da karede insan yokken hoca gördüğünü söylememeli (gerçek model ister: burada denenemezse yaz).

## 4. Bildir

Ne çalıştırdın, kaç geçti/kaldı, neyi kırmaya çalıştın, ne buldun (ekran görüntüsüyle) ve neyi deneyemedin (gerçek telefon, gerçek çalgı, gerçek model). Derlenmedi ya da başlamadıysa hatayı ver. Kusur senin değişikliğindense düzelt; eski kusursa yalnız yaz.
