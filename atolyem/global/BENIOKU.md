# Wool Workshop (Atölyem'in İngilizce yüzü)

Karar 20 Ara 2026: Atölyem'in global adı Wool Workshop, alan adı woolworkshop.com (GoDaddy'de kayıtlı, DNS Vardan Cloudflare hesabında).
Plan belgesi: https://claude.ai/artifact/LMCLKoBTFSfkHQQ5Vwc42V

- `site/`: woolworkshop.com sayfaları (tanıtım, gizlilik, koşullar, destek, 404) ve görselleri. Metinler Atölyem'in Türkçe yasal metinlerinin İngilizce karşılığıdır; Türkçe metin değişince bunlar da güncellenir.
- `sunucu/worker.js`: Cloudflare Worker `woolworkshop`. Sayfaları bu daldan (raw.githubusercontent) okur; içerik değişikliği push ile yayına girer.
- `araclar/`: simge ve paylaşım görseli üretimi.

Uygulama aynı kalır (com.vardan.atolyem); İngilizce arayüz, hoca ve projeler 1.2 sürümüyle gelir.
