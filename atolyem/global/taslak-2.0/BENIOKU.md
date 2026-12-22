# myworkshop.si 2.0 taslağı (22 Ara 2026, YAYINDA DEĞİL)

Yayındaki site (`../site/`) yalnız tığ ve örgüyü anlatıyor. Bu klasör 2.0'ı anlatır: dört atölye, 47 proje, fotoğraftan yapma, dünyada öne çıkanlar, ütü boncuğu deseni, 18 yaş sınırı, ücret. Metin App Store'un onaylı İngilizce açıklamasından (`magaza/surum-2.0.md`). Gizlilik ve koşullar metni değişmedi; o iki sayfada yalnız üst şeritteki "Live craft lessons" yazısı farklı.

Bu klasör sunulmaz. Mirac onaylayınca iki adımda yayına girer (push = yayın):

1. `site.css` ve `og.png` dosyalarını `../site/` içine, sayfanın istediği on iki yeni proje fotoğrafını (`index.html` içindeki `/projects/<kimlik>.jpg`) `../../web/projeler/`den `../site/projects/` içine kopyala, push et, 10 dakika bekle. Yayındaki sayfa `site.css?v=3` istediği için görünüşü değişmez.
2. `index.html`, `support.html`, `privacy.html`, `terms.html`, `404.html` dosyalarını kopyala, push et. Tarayıcıda bak.

Sonra bu klasör silinir. Yayındaki sayfa bu arada değiştiyse (ör. Google Play düğmesi) önce o değişikliği buraya al. Aynı içeriğin Türkçesi `sunucu/worker.js`'te (0.13.10): sunucu güncellemesiyle yayına girer.

Paylaşım resmi: `araclar/og.html`, `../araclar/og.html`'in yeni metinli hâli (1200×630, site dosyalarının yanında açılıp ekran görüntüsü alınır).
