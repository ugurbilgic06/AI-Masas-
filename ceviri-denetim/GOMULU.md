# Koda gömülü, sözlüğe girmeyen yazılar

`node ceviri-denetim/gomulu.mjs` 227 aday buldu. Hepsine elle bakıldı.

## Kullanıcıya görünen, düzeltilen

- Atölyem `cekirdek/pdf.ts`: PDF'in "oluşturan" bilgisi her dilde "Atölyem" yazıyordu. Artık uygulamanın o dildeki adını yazıyor.
- Atölyem `icerik/kalip.ts`: sınır dışı ölçü uyarısı inç seçilince de "cm" yazıyordu. Artık seçilen birimle yazılıyor.

## Kullanıcıya görünmeyen

- Müzik Hocam `muzik/degerlendir.ts`, `ekranlar/Ders.svelte`, `ders/*.ts` (77 aday): yapay zekâ hocaya giden rapor ve araç yanıtları.
- Üç uygulamada `icerik/hafiza.ts`, `cekirdek/hafiza.ts`: modele giden özet.
- Sofrato `icerik/malzemeler.ts`, `olcu.ts` ve Atölyem `icerik/sema.ts`: Türkçe metni okumak için sözcük listeleri; ekrandaki ad sözlükten gelir.
- Marka adları (Müzik Hocam, Atölyem, Sofrato) ve iç içe `t()` çağrıları.
- iOS ve Android eklentilerindeki `reject` iletileri: geliştirici günlüğü, ekranda gösterilmiyor.
- Sunucu: kullanıcıya dönen bütün `neden` iletilerinin sözlükte karşılığı var; yalnız yönetim sayfası Türkçe.
