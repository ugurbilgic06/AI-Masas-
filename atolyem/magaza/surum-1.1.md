# Atölyem 1.1: mağaza metinleri ve görselleri

Hazırlık belgesi. Gönderim, yayın ve satış açma Mirac'ın ayrı onayıyla yapılır (MK-012). 1.0.0 iki mağazada da incelemedeyken 1.1 yüklenmez.

## Yenilikler

App Store ("Bu sürümdeki yenilikler") ve Google Play sürüm notu (500 karakter sınırına uyar):

> Atölyem baştan yenilendi.
> - Yeni tasarım: daha büyük yazılar ve düğmeler, sade ekranlar.
> - Hocanın sözleri ekranda altyazı olarak.
> - Örgü şeması ve ilmek sayacı: hangi ilmekte olduğunu hep görürsün.
> - Derse başlamadan masa kontrolü: ışık, ses ve kadraj.
> - Bir süre sessiz kalırsan ders kendiliğinden molaya geçer, süren boşa gitmez.
> - 4 yeni proje: tığla bardak altı, büyükanne karesi, minik çilek, lastik örgü.
> - Abonelikle her ay canlı ders: Hoca ve Usta planları.

Abonelik maddesi yalnız abonelik ürünleri bu sürümle birlikte incelemeye gidecekse kalır; satış kapalı yayınlanacaksa son satırı çıkar.

## Görseller

`gorseller-1.1/` (üretim: `gorsel-1.1.mjs`; ekran görüntüleri `../deneme/ekran.mjs` ile yerel düzenden):

| Dosya | Yer |
| --- | --- |
| `apple-1..5.png` (1290×2796) | App Store 6,9" |
| `apple63-1..5.png` (1206×2622) | App Store 6,3" |
| `play-1..5.png` (1080×2160) | Google Play telefon |
| `play-tanitim-1024x500.png` | Google Play öne çıkan görsel |

Sıra ve başlıklar: 1 Hocan ilmeklerini görür (canlı ders), 2 Sen ör, hocan saysın (şema ve sayaç), 3 Yakından bak, hatayı yakala, 4 Kaldığın yerden devam et (7 proje), 5 Hesap yok, hemen başla (ilk 10 dakika ücretsiz). Kamera ve proje fotoğrafları yapay zekâyla üretildiği için her görselde "Görüntüler temsilîdir, yapay zekâyla üretildi." yazar.

## İnceleme notu (App Store)

> Atölyem canlı bir el işi hocasıdır: kamera ve mikrofonla örgü/tığ işini görür ve Türkçe sesli anlatır. Hesap gerekmez; ilk 10 dakika ücretsizdir. Derse başlamak için: ana ekranda "Başla" > "Derse başla" > "Hocayı çağır". Abonelik ekranı: ana ekranın sağ üstündeki süreye dokun ya da Ayarlar (sağ üstteki düğme) > "Abonelik seçenekleri". Satın alma sandbox hesabıyla denenebilir.

## Gönderim sırası (1.0.0 sonuçlanınca)

1. App Store Connect'te 1.1.0 sürümünü aç; görselleri yükle, Yenilikler metnini gir, açıklamanın sonuna Kullanım koşulları bağlantısını ekle (`abonelik-1.1-taslak.md` §3).
2. iOS yapısını yükle (Mac 2, Mirac'ın yazılı "yükle" mesajıyla), sürüme bağla; abonelik grubunu "Add for Review" ile sürüme ekle.
3. Google Play: imzalı 1.1 AAB üretim kanalına; abonelik ürünleri bu yapıdan sonra açılır (taslak §1).
4. Gizlilik etiketi ve veri güvenliği güncellemeleri (taslak §3).
5. İncelemeye gönderim ve satış açma (`satis_acik=1`) ayrı ayrı Mirac'a sorulur.
