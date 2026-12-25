# Atölyem 3.0: onaylı tasarımı uygulama koduna geçir (ortak kurallar)

Uygulama: `atolyem/uygulama` (Svelte 5 + TypeScript + Vite; `OKU.md` katları anlatır). Onaylı tasarım: `atolyem/tasarim/3-0/referans/`
(her ekranın 390x844 görüntüsü `<ad>.jpg` ve gerçek HTML/CSS'i `<ad>.html`; aydınlık hâl `aydinlik-ana`, `aydinlik-proje`;
hareket `hareket.html`; sesler `ses.js`). Ölçü, renk, yazı ve düzeni bu HTML'den al; referanstaki içerik örnektir, uygulama gerçek veriyi gösterir.

Kurallar
- Yalnız görünüş değişir. Davranış, mantık, sunucu sözleşmesi, telefondaki kayıt biçimi, proje kimlikleri ve adım sırası aynı kalır.
  Yeni özellik yok. Çizimde olmayan var olan işlevler silinmez (hesap, hatırlatma, veri silme, satın almayı geri yükleme, hocayı bildir,
  paylaş, davet kodu, haftalık öne çıkanlar, serbest ders, kendi desenlerin, ütü boncuğu): yeni görünüşle, göze batmayan bir yerde kalır.
- Rıza, aydınlatma, abonelik koşulu ve fiyat metinleri harfi harfine aynı kalır. Fiyat mağazadan gelir, elle yazılmaz.
- Görünen her yazı `t()`/`tn()` ile; yeni yazının İngilizcesi `cekirdek/en.ts`'e.
- Renk yalnız `src/tasarim/temel.css`'te tanımlanır. Varsayılan koyu "sahne"; aydınlık yalnız `@media (prefers-color-scheme: light)` ile
  (uygulamada seçici yok). Sahne ışığı için gradyan ve yumuşak ışık serbest; emoji yok.
- Başlıklar Fredoka, gövde Manrope (`@fontsource-variable/fredoka`, `/manrope` kurulu; internet yok, paket kurma). Archivo ve JetBrains Mono kalkar.
- Ürün görseli: `src/varliklar/kesim/<projeId>.webp` renkli ışık altında (arka planı saydam, kare). Kesimi olmayan projede (sashiko,
  kullanıcının desenleri, sunucudan sonradan gelen proje) fotoğrafı yuvarlak köşeli kartta göster. Ustalar `src/varliklar/hoca/`:
  suna örgü ve tığ, mina nakış, ela boncuk ve takı, kaan kil; `suna-kesik` alkış. Atölye yamaları `varliklar/atolye/`, klipler
  `varliklar/klip/` (sessiz, döngü, playsinline; `prefers-reduced-motion` ise yalnız kapak resmi).
- Hareket: "minik sıçrayış" (`hareket.html`); reduced-motion'da hareket yok.
- Ekranlar 320x568, 375x667, 390x844, 430x932 ve 768x1024'te yana kaymadan, hiçbir şey kesilmeden ya da üst üste binmeden çalışır.
  Güvenli alanlara (`--ust`, `--alt`) uy. Dokunma hedefi en az 44 px.
- Bitirmeden `cd atolyem/uygulama && npm run kontrol && npm run build` temiz geçmeli. Bir testi silme ya da gevşetme; davranış testi
  düşüyorsa kodun yanlış demektir. Git komutu çalıştırma. `atolyem/sunucu`, `atolyem/web`, `.github` klasörlerine yazma.
- Sonunda en çok 10 satırla yaz: ne yaptın, referanstan nerede ayrıldın ve neden, neyi deneyemedin.

---
