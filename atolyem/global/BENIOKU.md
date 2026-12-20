# Wool Workshop (Atölyem'in İngilizce yüzü)

Karar 20 Ara 2026: Atölyem'in global adı Wool Workshop, alan adı woolworkshop.com (GoDaddy'de kayıtlı, DNS Vardan Cloudflare hesabında).
Plan belgesi: https://claude.ai/artifact/LMCLKoBTFSfkHQQ5Vwc42V

- `site/`: woolworkshop.com sayfaları (tanıtım, gizlilik, koşullar, destek, 404) ve görselleri. Metinler Atölyem'in Türkçe yasal metinlerinin İngilizce karşılığıdır; Türkçe metin değişince bunlar da güncellenir.
- `sunucu/worker.js`: Cloudflare Worker `woolworkshop`. Sayfaları bu daldan (raw.githubusercontent) okur; içerik değişikliği push ile yayına girer.
- `icerik/`: uygulamanın İngilizce içeriği (1.2 için, ayrıntı `icerik/BENIOKU.md`): ABD ve İngiltere terimleriyle 9 proje, canlı hocanın İngilizce talimatı ve araç metinleri, desen okuma talimatı, mağaza metinleri.
- `araclar/`: simge ve paylaşım görseli üretimi; proje kataloğu üretimi ve denetimi (`projeler-uret.mjs`), hoca metinleri denetimi (`hoca-en-dene.mjs`), mağaza metni uzunluk denetimi (`magaza-denetle.mjs`).

Uygulama aynı kalır (com.vardan.atolyem); İngilizce arayüz, hoca ve projeler 1.2 sürümüyle gelir.
