# Görev: Müzik Hocam uygulamasına onaylı "Atölye" görünüşünü işle

Uygulama sahibinin onayladığı tıklanabilir deneme: `enstruman/tasarim/atolye/deneme.html` (durumlar `#d=<ad>`, koyu için `&koyu=1`; ad listesi ve davranış notları `NOTLAR.md`). Çalışan uygulama: `enstruman/uygulama/src` (Svelte 5 + TS). Önce `enstruman/CLAUDE.md` ve `enstruman/docs/DESIGN.md`.

## İş
Uygulamanın BÜTÜN ekranlarını, panellerini ve ders durumlarını denemedeki görünüşe getir: renkler, yazı tipleri (başlık Source Serif 4, gövde Inter), ahşap ve pirinç yüzeyler, çalgı resimleri, akor sapı, kartlar, düğmeler, alt menü, koyu hâl (koyu ahşap). Denemedeki SVG resim ve dokuları bileşenlere taşı; "benzerini" sade çizme. `temel.css`'teki marka değişkenlerini yenile; eski "Canlı ve neşeli" yeşil/pembe görünüşten iz kalmasın (Karsilama, Calis, Kesfet, Koleksiyon, Test, Enstruman, Ders, Araclar, Hesap, Abonelik, paneller, bileşenler, index.html açılış rengi, store-kit dışındaki simge/renk tanımları).

## Değişmeyecekler
- Davranış ve içerik: hiçbir işlev, satır, ekran ya da durum silinmez; yeni özellik eklenmez. Denemede olup uygulamada olmayan davranışı EKLEME (ör. denemedeki 6 soruluk öneri deneme için yazıldı: uygulamanın kendi testi aynen kalır). Denemedeki veriler örnektir; uygulama gerçek verisini gösterir. Eklemediklerini raporda say.
- Onay paneli metni, onay dizilişi, ekran sırası, fiyat ve satın alma mantığı, `sunucu/`, `web/`, `store-kit/`'in yerel kodu, sürüm kodları, `.github/`.
- Ücretsiz süre sayısı sunucudan gelir (`ui.durum.kalan_sn`); "5 dk" ya da "10 dk" elle yazılmaz.
- "Telefonun her notayı dinler" gibi kesin iddia yazılmaz. Uydurma sayı, yorum, indirim yok.

## Kurallar
- Yazı tipleri uygulamaya gömülür (`@fontsource-variable/source-serif-4` ekle, kullanılmayan Bricolage paketini kaldır, `package-lock.json` güncel).
- Yeni ya da değişen her arayüz yazısı `t()` ile ve `src/diller/` altındaki bütün dillerde (`npm run metinler` sonrası eksik anahtar kalmasın).
- 320x640, 360x740, 390x700, 390x844 ve iPad penceresi: yatay taşma yok; derste mikrofon/duraklat/kamera çubuğu ve asıl düğme kaydırmadan görünür, orta bölüm kayar; güvenli paylar `--ust --alt --sol --sag` korunur.
- Dokunma hedefi en az 48px, yazı en az 12px, kontrast en az 4,5:1 (renk geçişi ve resim üstünde de).
- Açık görünüm varsayılan; koyu yalnız ayardan.
- Android WebView 91: yeni CSS birimi ya da işlevi (`color-mix`, `svh`, `:has` vb.) yalnız `@supports` içinde, altında yedek satırla; `mask-image` için `-webkit-` de yaz. `.anahtar` adı aç/kapa düğmesine aittir.
- `enstruman/deneme/*.mjs` denemelerinin kullandığı seçici ve metinleri koru; değişmesi şartsa betiği de güncelle, denetimi zayıflatma.
- `enstruman/docs/DESIGN.md`'nin "Durum" paragrafını yeni görünüşe göre güncelle.

## Bitti sayılması için
`cd enstruman/uygulama && npm ci && npm run kontrol && npm run build` geçer. Küçük, anlamlı commitler at (ileti Türkçe, sonunda `[skip ci]`). Push etme. Son olarak 15 satırı geçmeyen rapor: ne değişti, denemede olup eklemediklerin, emin olmadıkların.
