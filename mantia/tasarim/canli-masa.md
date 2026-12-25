# Canlı ekran, Masa yönü (yama)

`canli-masa.patch`, `uygulama/src/ekranlar/Canli.svelte` içindir; canlı okuma düzeltmesi dala girince uygulanır: `git apply --3way mantia/tasarim/canli-masa.patch`.

- Betik (script), olaylar ve metinler aynıdır. İşaretlemede iki değişiklik var: altyazı görüntünün üstünden alttaki kâğıda, bölüm adının altına indi; sesli sahnenin yıldızları kalktı (`Yildizlar` içe aktarımı boşta kalır, betiğe dokunulunca silinir).
- Stil, dosyanın sonunda tek bölümdür ("Masa" yönü) ve üstteki kuralları ezer; başka satır değişmez, düzeltmeyle çakışmasın diye.
- Görüntü boş kalır: tür, süre, düğmeler, uyarı, kartlar ve altıgram küçük kâğıtlardır; son dakikada süre kâğıdı vurgu rengi olur.
- Alttaki kâğıt köşesizdir. Altyazı kısa ekranda da hep görünür (bölüm onun arkasında kayar).
- "Interrupt" dolu, ötekiler çizgili; "Finish" gelince dolu olan odur. 370 px ve altında simge yazının üstündedir.
- Bakılan: 390 açık ve koyu, 320 açık ve koyu Almanca, 390 İbranice, 844x390 yatay (kahve, tarot, el, harita, sayı, I Ching, mola, zamanlayıcı). Gerçek telefonda denenmedi.
