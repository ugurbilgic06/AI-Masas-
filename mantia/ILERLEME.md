# Mantia: tasarım yenileme ve güçlendirme

Dal: `claude/project-thread-36iuau` (kökü `claude/project-thread-xc7599`, 1f4aea2c). Canlı okuma dosyalarına ve sunucuya dokunulmadı.

## Bölüm 1 · Tasarım yönleri
- [x] Bugünkü ekranlar 390x844'te çekildi (açık ve koyu), zayıf yanlar yazıldı: `tasarim/yonler/OKU.md`
- [x] Üç yön: Masa, Takvim yaprağı, Kadran (`tasarim/yonler/yan-yana.jpg`)
- [x] Yön seçimi: A · Masa

## Bölüm 2 · Güçlendirme
- [x] 2.1 İlk açılıştan ilk okumaya yol: doğum bilgisi sonraya bırakılabilir, kapalı düğmenin nedeni yazar, çevrimdışı ve yanıtsız mağaza hâlleri, satın alma düğmesi ilk görünümde
- [x] 2.2 Geri dönme nedenleri: günlük yorum telefonda saklanır, gün dönünce ekran yenilenir, yarım okuma deftere geçer, hatırlatma daveti, paylaşım kartı
- [x] 2.3 Üç özellik, `src/cekirdek/ozellikler.ts` içinden kapatılabilir: `geriBak`, `onundekiYil`, `defterArama`
- [x] 2.4 Denemeler (aşağıda)

## Bölüm 3 · Masa tasarımı
- [x] Renk, yazı ve düğmeler (`src/tasarim/temel.css`), masadaki nesneler (`Nesne.svelte`), bütün ekranlar, paneller, paylaşım kartı
- [x] Ekran ve özellik listesi: `tasarim/ozellik-listesi.md`
- [x] İki eleştiri turu ve düzeltmeleri
- [ ] Canlı ekran yalnız yama: `tasarim/canli-masa.patch`, anlatımı `tasarim/canli-masa.md`. Canlı düzeltme dala girince uygulanacak.

## Bölüm 4 · İleri tasarım turu
İstek: bütün sayfalarda çok daha özenli yerleşim ve düğme, basit simge yok, az metin, hareket, derinlik, yeni özellikler, işlev kontrolü.
- [x] Masadaki nesneler Blender ile modellenip çizildi (`tasarim/nesneler/`), Ay gerçek yüzeyiyle ve günün evresiyle
- [x] Derinlik ve hareket: `src/tasarim/temel.css`, `src/tasarim/hareket.ts`; "hareketi azalt" açıksa oynamaz
- [x] Bütün ekranlar yeniden yerleşti; ayrıntı dokunuşun arkasında (`Acilir.svelte`); süs simge kalmadı
- [x] Yeni özellikler, hepsi telefonda ve `src/cekirdek/ozellikler.ts` içinden kapatılabilir: `gununKarti`, `yeniAyNiyeti`, `ikiTakvim`, `yedek`, `gokTakvimi`, `gokBildirimleri`
- [x] İşlev kontrolü: `deneme/ozellik.mjs`, 17 bölüm; bulunan hatalar düzeltildi
- [x] Bağımsız eleştiri (25 madde) ve düzeltmeleri
- [ ] Canlı ekran yalnız yama (`tasarim/canli-masa.patch`, görüntüsü `canli-masa.jpg`)
- [ ] 78 metnin 42 dile çevirisi; çevrilmeden yayına çıkarsa o dillerde İngilizce ve yarı İngilizce cümleler görünür

## Denemeler (25-26 Aralık 2026, son sürüm)
| Deneme | Sonuç |
| --- | --- |
| `npm run kontrol` | 289 deneme geçti |
| `ozellik.mjs` | 337/337 |
| `uc.mjs` | 48/48 |
| `ekran.mjs` | açık son sürümde; koyu ve `EKRAN_DIL=he` son birleştirmeden hemen önce; hatasız |
| `pencere.mjs` | 13/13 |
| Taşma, 43 dil, 320 px, 17 ekran | yana taşma yok |
| `sunucu.mjs`, `yorumlar.mjs` | 134/134 ve 102/102 (önceki turda; sunucu kodu o zamandan beri aynı) |

Denenemeyen: gerçek telefon (bildirim, paylaşım menüsü, takvim dosyasının açılması, hareketlerin akıcılığı), gerçek mağaza alımı, `android-acilis.mjs` (öykünücü yok).
