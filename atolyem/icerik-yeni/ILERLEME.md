# Atölyem yeni içerik · ilerleme

Dal: `claude/project-thread-6gv04d` (oturum bu adı zorunlu kıldı; `claude/project-thread-ci1x4q` dalından açıldı). Yalnız `atolyem/icerik-yeni/` değişir. PR yok, main yok, her commit `[skip ci]`.

## Ders biçimi (var olan dosyalardan çıkarıldı)
- Dosya: `{surum, not, projeler: []}`. Atölye başına `<atolye>.json` (TR) ve `<atolye>.en.json` (EN, İngiliz yazımı; en-US'e sunucu çevirir).
- Ders: `id, baslik, alt, seviye, sure_dk, renk, kategori[], etiket[], bolge, malzemeler[], adimlar[], eklendi`. `foto` yazılmaz. `kalip`, `katalog`, `piksel` özel ekranlar içindir, yeni derslerde yok.
- Adım: `baslik` (en çok 40), `anlatim`, `kontrol`, isteğe bağlı `hedef`.
- `seviye` EN dosyasında da Türkçedir (Başlangıç, Orta, İleri). `id, seviye, kategori, etiket` iki dilde aynıdır; `bolge` çevrilir.
- EN malzemelerde iki birim: `5 × 20 cm / 2 × 8 in`; sıcaklık `75 °C (167 °F)`.
- `etiket`: `viral` ya da `kultur` rafa düşürür. Yeni derslerde `viral` yazılmadı, çünkü bugünkü ilgi ders başına ölçülmedi.

## Sunucu dersi hocaya nasıl veriyor (`sunucu/worker.js`)
- `atolyeleriDuzenle`: `hoca` ve `hoca_en` alanlarının (`rol, usta_dili, sayim, ornek, guvenlik`) her biri en çok 600 karakter; ad 40, kısa ad 20, açıklama 80, düğme 60. Aşan atölye atlanır.
- `talimat`: hocaya bütün malzemeler ve adım başlıkları (hedefleriyle) baştan verilir; `anlatim` ve `kontrol` yalnız o anki adım için verilir. Bu yüzden her adımın anlatımı kendi başına anlaşılır olmalı ve güvenlik sözü aletin kullanıldığı adımda durmalı.
- Hoca kamerayı birkaç saniyede bir kare görür. `kontrol` görülebilir bir şeyi sorar; görülemeyeni (sıcaklık, nem, sertlik) kullanıcıya sordurur.

## Dosyalar
- `harita.csv`: talep haritası. `kanit_erisim` "acildi" değilse sayfa açılamamıştır.
- `atolyeler-ek.json`: yeni atölyeler, `web/atolyeler.json` biçiminde, hepsi kapalı.
- `gorseller.csv`: her dersin bitmiş ürün fotoğrafı tarifi (görsel üretilmedi).
- `denetle.py`: `python3 -I atolyem/icerik-yeni/denetle.py`. `denetle-hesaplar.json`: her dersin sayı denklemleri, betik bunları hesaplar.

## Durum
