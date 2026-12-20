# Willow Workshop (Atölyem'in İngilizce yüzü)

Karar 20 Ara 2026 (19.02 UTC): Atölyem'in global adı Willow Workshop (eski adı Wool Workshop), kapsam el işi ve sanat. Alan adı alınmadı (Mirac 20 Ara 19.11 UTC: önce uygulamalar çıksın); sayfalar Vardan'ın alt alan adında: https://willow.vardan.systems. Destek adresi info@vardan.systems (konu: Willow Workshop).
Plan belgesi: https://claude.ai/artifact/LMCLKoBTFSfkHQQ5Vwc42V

- `site/`: willow.vardan.systems sayfaları (tanıtım, gizlilik, koşullar, destek, 404) ve görselleri. Metinler Atölyem'in Türkçe yasal metinlerinin İngilizce karşılığıdır; Türkçe metin değişince bunlar da güncellenir.
- `sunucu/worker.js`: Cloudflare Worker `willow` (özel alan adı willow.vardan.systems). Sayfaları `claude/project-thread-bl9i9y` dalından (raw.githubusercontent) okur; içerik değişikliği push ile yayına girer. Eski `woolworkshop` Worker'ı woolworkshop.com'da olduğu gibi kaldı.
- `icerik/`: uygulamanın İngilizce içeriği (1.2 için, ayrıntı `icerik/BENIOKU.md`): ABD ve İngiltere terimleriyle 9 proje, canlı hocanın İngilizce talimatı ve araç metinleri, desen okuma talimatı, mağaza metinleri.
- `araclar/`: simge ve paylaşım görseli üretimi; proje kataloğu üretimi ve denetimi (`projeler-uret.mjs`), hoca metinleri denetimi (`hoca-en-dene.mjs`), mağaza metni uzunluk denetimi (`magaza-denetle.mjs`).

Uygulama aynı kalır (com.vardan.atolyem); İngilizce arayüz, hoca ve projeler 1.2 sürümüyle gelir.
