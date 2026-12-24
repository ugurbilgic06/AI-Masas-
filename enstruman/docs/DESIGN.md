# Müzik Hocam: tasarım ilkeleri

**Durum (24 Aralık 2026):** uygulamada 21 Aralık'ta seçilen "Canlı ve neşeli" görünüm var (`uygulama/src/tasarim/temel.css`). Mirac 23 Aralık'ta baştan yeni, **yetişkinlere göre** bir görünüm istedi ("oyun gibi, çocuklara hitap ediyor gibi olmasın"); 23 Aralık'ta **Sade** yönünü seçti (her çalgıya çizim; hocayla çalışma bölümü geliştirilecek). Tıklanabilir deneme henüz onaylanmadı: uygulama kodu onaydan sonra yazılır ve bu dosya o zaman güncellenir.

## Görünümden bağımsız kurallar

- Yetişkine hitap eder; oyuncak gibi görünmez.
- Açık görünüm varsayılandır; koyu yalnız ayardan seçilir.
- Derste ilk yapılacak iş tek bakışta belli olur; hoca ve asıl düğme küçük bir şeride sıkışmaz.
- Az ekran, kısa onay, büyük dokunma hedefi; katalog çalgı ailesi ve hedefe göre sınıflanır.
- Dil seçimi ilk ekranda. Arayüz 10 dilde (`src/diller/`); yeni metin hepsinde.
- 320 ve 360 px, katlanan iPhone ve iPad penceresinde yana taşma yok; düğmeler sistemin kapladığı kenarlardan uzak (`--sol`, `--sag`, `--ust`, `--alt`). `deneme/pencere.mjs` bunu ölçer.
- Yazı kontrastı açık ve koyu görünümde en az 4,5:1.
- Eski Android WebView: yeni CSS birimi ya da işlevi `@supports` içine yazılır.
- `temel.css`'te genel `.anahtar` sınıfı aç/kapa düğmesidir; bileşende bu adı kullanma.
