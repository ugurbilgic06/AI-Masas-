# Bugün sekmesi: Beden Dili Koçu vitrin kartı

İnsan Oku uygulamasının Bugün sekmesindeki tek satırlık koç düğmesinin yerine konacak büyük kart.
Koçun web 0.3.1 görünümüyle aynı dil: parlayan küre, ses çubukları, vizör köşeleri, göz ve el simgeleri.

Dosyalar:
- `kart.css`: bütün kurallar `kv-` önekli; uygulamanın başka kurallarına dokunmaz. Yazı tipi uygulamanınki (Hanken Grotesk) miras alınır.
- `kart.html` (Türkçe) ve `kart-en.html` (Read Anybody, İngilizce): işaretleme. Yalnız metinler farklı.
- `onizleme.html`: sahte Bugün ekranında kartın üç durumu (tarayıcıda açılır, yazı tipi `../web/f/`).

## Yerleştirme

- Yeri: hafta şeridinin hemen altı, Düello'nun üstü. Koç kartına bölüm numarası konmaz; sonrakiler 02 Düello, 03 Oyunlar, 04 Seviye... diye kayar.
- Tıklama ve görünürlük bugünkü gibi: kartın tamamı koçu açar; yalnız telefonda ve 18 yaş beyanından sonra görünür.
- İçteki "Koçla prova yap" yalnız görünüştür (span); ayrı düğme değildir.

## Rozet ve erişilebilir ad

| Durum | Rozet (TR / EN) | aria-label sonu |
| --- | --- | --- |
| Abone değil, ücretsiz dakikası var | "N dk ücretsiz" / "N free minutes" (N = kalan dk, en çok 5) | "N dakika ücretsiz." / "N free minutes." |
| Pro | "Ayda 15 dk" / "15 min a month" | "Ayda 15 dakika." / "15 minutes a month." |
| Ultra | "Ayda 40 dk" / "40 min a month" | "Ayda 40 dakika." / "40 minutes a month." |
| Ücretsiz bitmiş ya da bilinmiyor | rozet `hidden` | yalnız "Beden Dili Koçu: kamerayla canlı prova." |

Dakikalar koç sunucusundan okunur: `https://canli.insanoku.com/api/hak` (koç sayfasının gönderdiği parametrelerle) yanıtında `planlar.pro_dk`, `planlar.ultra_dk`, `toplam_kalan_sn`. Yanıt gelmezse Pro 15, Ultra 40; ücretsiz rozeti gizlenir. "YENİ" rozeti bu sürüm boyunca kalır.

## Animasyon

Ekranda değilken animasyonlar durur:

```js
const kart = document.querySelector(".kv-kart");
if (kart && "IntersectionObserver" in window) {
  new IntersectionObserver(([g]) => kart.classList.toggle("kv-durgun", !g.isIntersecting)).observe(kart);
}
```

`prefers-reduced-motion` açıksa hiçbir şey kıpırdamaz, tarama çizgisi gizlenir. 359 px altında görsel 96 px'e küçülür.
