# Deneme sesleri

Hepsi 16 kHz, 16 bit, tek kanal; yalnız denemelerde kullanılır, uygulamaya girmez.

- `gosterim-*.wav`, `darbuka-*.wav`: espeak-ng ile üretilen sorular.
- `fahrettin-*.wav`, `fettah-*.wav`: aynı sorular doğal sesle. Piper'ın Türkçe sesleri (CC0 veriyle eğitilmiş), çevrimdışı üretildi.
- `calis-gitar|keman|flut|piyano.wav`: gerçek çalgı kayıtlarından kurulan 8 saniyelik çalışlar.
  Kayıtlar: [tonejs-instruments](https://github.com/nbrosowsky/tonejs-instruments), CC BY 3.0.
- `calis-darbuka.wav`: uygulamanın kendi darbuka sesiyle Maksum.
- `haber-tr.pcm`, `tv-tr.wav`: arkada hiç susmayan konuşma (televizyon yerine); ilki espeak-ng, ikincisi doğal ses.
- Canlı modelin denemesinde doğal ses kullan (`SES=fettah`). espeak'in robot sesini model konuşma olarak her zaman tanımıyor:
  22 Aralık 2026'da "çalmadan hemen sonraki soru yanıtsız" bulgusu bundan çıktı, doğal sesle 24 sorunun 24'ü yanıt aldı.
