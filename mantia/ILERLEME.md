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
- [ ] 30 yeni metnin 42 dile çevirisi

## Denemeler (25 Aralık 2026)
| Deneme | Sonuç |
| --- | --- |
| `npm run kontrol` | 250 deneme geçti |
| `sunucu.mjs`, `yorumlar.mjs` | 134/134 ve 102/102 (yeni tasarımdan önce; sunucu kodu o zamandan beri aynı) |
| `ekran.mjs` | koyu, açık ve `EKRAN_DIL=he` hatasız |
| `pencere.mjs` | 13/13 |
| `uc.mjs` | 47/48; kalan deneme eski düğme adını arıyordu, düzeltilip yeniden çalıştırıldı, geçti |
| Taşma, 43 dil, 320 ve 390 px | yana taşma yok |

Denenemeyen: gerçek telefon (bildirim, klavye, geri tuşu, paylaşım menüsü), gerçek mağaza alımı, ekran okuyucu. `android-acilis.mjs` yeni ekrana göre düzeltildi ama burada çalıştırılamadı.
