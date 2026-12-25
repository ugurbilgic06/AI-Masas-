# İlerleme: Atölyem denetimi

Dal: `claude/hesapa-atolyem`, taban `claude/project-thread-ci1x4q`. Birleştirilmedi, yayımlanmadı.

## 3.1 Projeler (bitti)
- Açık atölyelerin 48 dersi (örgü ve tığ 31, nakış 4, boncuk 8, kil 5) Türkçe ve İngilizce baştan sona okundu. İlmek hesapları tutuyor, yanlış çıkmadı.
- Düzeltilen: üç derste adımda kullanılan ama listede olmayan alet (atkıda ve ilk örgüde tığ, kova şapkada ütü), çanta süsünde havlu, punch needle bardak altında 10 cm'lik işin arkasına 11 cm keçe, İngilizcede eksik kalan ölçüler (civcivin tüyü, gözler, benekler, bandana).
- Bağımsız okumadan sonra: üç çanta ve sepet dersine mezura eklendi, İngilizcede kova şapkanın ve bebek beresinin inç ölçüsü düzeltildi. Betik artık hocanın baktığı "kontrol" sayılarını ve inç ile santimin tutmasını da denetliyor.
- Yeni deneme: `atolyem/deneme/ders-sayi.mjs`. Kapalı beş atölye (dikiş, kâğıt, boya, mum ve sabun, deri) yalnız okunuyor, uyarı yazıyor; dosyalarına dokunulmadı.

## 3.2 Yerel düzen (bitti)
- Yerelde çalışabilen 28 deneme çalıştırıldı, 27'si geçiyor. `kalip-arayuz` 18/19: deneme Dikiş hocasının adsız olmasını bekliyor, oysa ad verildi; Dikiş atölyesi başkalarının işi olduğu için dokunulmadı. Canlı sunucu isteyen `gurultu` ve öykünücü isteyen `android-acilis` çalıştırılmadı.
- `arayuz2` ve `kare` denemelerinin kendi kusurları düzeltildi (var olmayan resim, geç ölçüm).
- 320, 360 ve 390 piksel, Türkçe ve İngilizce, açık ve koyu: 200 ekranda taşma yok.
- Ekran okuyucu adları, ana bölüm etiketi, adım sayısı, şema açıklaması ve vitrin noktalarının dokunma alanı düzeltildi.
- `npx svelte-check`: 0 hata.

## Sırada
- Bu dalda bekleyen iş yok. Gerçek telefon, gerçek hoca ve paket derlemesi denenmedi.
