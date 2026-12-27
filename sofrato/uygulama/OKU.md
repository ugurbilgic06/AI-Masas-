# Sofrato uygulaması (1.1)

Mağaza uygulamasının arayüzü: Svelte 5 + TypeScript + Vite. Derlenmiş çıktı
`store-kit/www`'ye girer (`store-kit/scripts/web-kopyala.sh`). Tasarım yönü "Desen defteri":
kâğıt beyazı, mürekkep siyahı, her tarifin kendi ip rengi tek vurgu, Archivo + JetBrains Mono,
örgü şeması işaretleri. Taslaklar ve gerekçe: `sofrato/tasarim/yonler/OKU.md`.

## Katlar

```
ekranlar/ ve paneller/      ne görünür (yalnız durumu okur, eylem çağırır)
  ├─ ders/motor.svelte.ts   canlı dersin bütün hâlleri: hazırlık → bağlanıyor → canlı ⇄ bekliyor → bitti
  ├─ tasarim/               renk, yazı, simge ve bileşenler (temel.css tek renk kaynağı)
  └─ icerik/                tarifler, örgü şeması çıkarma (sema.ts), fotoğraflar
cekirdek/                   uygulama durumu, sunucu (api), telefon deposu, mağaza, platform
```

Kurallar:

- Ekran sunucuya, kameraya, mikrofona ya da Capacitor'a doğrudan dokunmaz; `cekirdek/` ya da
  `ders/` üzerinden gider. Yeni özellik önce bu katlarda bir işlev olur, sonra ekrana bağlanır.
- Renk yalnız `src/tasarim/temel.css`'te tanımlanır. Emoji, gradyan, bulanık gölge yok;
  ayrım çizgiyle yapılır. `npm run denetle` bunları denetler.
- Sunucuyla konuşma biçimi 1.0 ile geriye uyumludur. Yeni olay eklenebilir (1.0 bilmediğini yok
  sayar), var olan alanın anlamı değişmez. Telefondaki kayıt anahtarı (`sofrato`) ve biçimi aynı kalır.
- Var olan tarifin kimliği ve adım sırası değişmez (kullanıcıların kayıtlı adım numaraları bozulur).

## Komutlar

```
npm ci
npm run dev        # http://127.0.0.1:5173, /api istekleri 127.0.0.1:8787'deki yerel sunucuya
npm run kontrol    # tip denetimi + tasarım denetimi + testler (CI da çalıştırır)
npm run build      # dist/
```

Yerel denemede sunucu `wrangler dev` ile 8787'de, sahte model 8790'da çalışır; uygulama 127.0.0.1
üzerinden açıldığında tam arayüzü gösterir. Mağaza uygulamasında istekler
`https://sofrato.vardan.systems`'e gider. Düzeni tek komutla kurmak, ekran çekmek ve uç durumları
(izin reddi, bağlantı kopması, arka plan, süre bitişi, geri tuşu) denemek için: `../deneme/OKU.md`.
