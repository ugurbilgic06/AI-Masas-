# My Workshop (Atölyem'in global yüzü)

Karar 21 Ara 2026 (Mirac, 01.17 UTC): Atölyem'in global adı My Workshop; her dilde ad Atölyem'in çevirisi, kapsam el becerisi isteyen bütün işler. Önceki adlar Willow Workshop (20 Ara) ve Wool Workshop, ikisi de geçersiz. Alan adı myworkshop.si (GoDaddy); bağlanana kadar sayfalar https://willow.vardan.systems adresinde, bağlanınca eski adres yeni alana yönlenir, kapatılmaz. Destek adresi info@vardan.systems (konu: My Workshop).
Plan belgesi: https://claude.ai/artifact/NE9sMrK27hYBte51smTGUi (eski Willow planı: https://claude.ai/artifact/LMCLKoBTFSfkHQQ5Vwc42V)

- `site/`: myworkshop.si sayfaları (eski adres willow.vardan.systems 301 ile yönlenir) (tanıtım, gizlilik, koşullar, destek, 404) ve görselleri. Metinler Atölyem'in Türkçe yasal metinlerinin İngilizce karşılığıdır; Türkçe metin değişince bunlar da güncellenir.
- `sunucu/worker.js`: Cloudflare Worker `willow` (özel alan adları myworkshop.si ve www.myworkshop.si; willow.vardan.systems ve www köke 301). Sayfaları `claude/project-thread-bl9i9y` dalından (raw.githubusercontent) okur; içerik değişikliği push ile yayına girer. Eski `woolworkshop` Worker'ı woolworkshop.com'da olduğu gibi kaldı.
- `icerik/`: uygulamanın İngilizce içeriği (1.2 için, ayrıntı `icerik/BENIOKU.md`): ABD ve İngiltere terimleriyle 9 proje, canlı hocanın İngilizce talimatı ve araç metinleri, desen okuma talimatı, mağaza metinleri.
- `araclar/`: simge ve paylaşım görseli üretimi; proje kataloğu üretimi ve denetimi (`projeler-uret.mjs`), hoca metinleri denetimi (`hoca-en-dene.mjs`), mağaza metni uzunluk denetimi (`magaza-denetle.mjs`).

Uygulama aynı kalır (com.vardan.atolyem); İngilizce arayüz, hoca ve projeler 1.2 sürümüyle gelir.
