# İş: ilk derse kısa yol ve adımların kimliksiz sayımı (iOS 2.0.3, sunucu 0.13.14)

Uygulama atolyem/uygulama (Svelte 5, Capacitor), sunucu atolyem/sunucu/worker.js (Cloudflare Worker, tek dosya), denemeler
atolyem/deneme (Playwright, OKU.md). Kod adları ve yorumlar Türkçe: bulunduğun dosyanın üslubuna uy. Yeni bağımlılık, biçim
değişikliği, ilgisiz düzeltme yok. Fark küçük kalsın.

Sonuç: yeni kullanıcı rızayı verince ana sayfa ve proje sayfasına uğramadan ilk projenin hazırlık ekranına girer (5 ekran yerine
3, 7 dokunuş yerine 5) ve ilk derse giden yolda nereye gelindiği kimliksiz, günlük toplam olarak görülür.

## A. Uygulamada kısa yol
1. Hiç ders yapmamış (Kesfet.svelte'deki `ilkKez`) ve daha önce hiç onay vermemiş kullanıcı "Kabul ediyorum"a dokununca, `onayVer`
   ile aynı dokunuşun içinde ana sayfanın "İLK DERS İÇİN" kartındaki projenin dersi `dersBaslat` ile açılır (iOS sesi ancak dokunuşun
   içinde açar). `ilkKez` ve `ilkProje` tek yerde dursun (cekirdek/uygulama.svelte.ts), Kesfet de onu kullansın. Proje yoksa, süre
   bitmişse ya da onay yalnız sürümü eskidiği için yenileniyorsa bugünkü gibi ana sayfa açılır.
2. Yalnız bu yolla açılan hazırlık ekranında (Canli.svelte, `!d.basladi`):
   - Kontrol listesinin ilk satırı "Elinde olsun", altında projenin malzemelerinden en çok üçü, virgülle. Proje sayfası atlandığı
     için ne gerektiği burada görünür. Bu satır işaretlenmez.
   - "Hocayı çağır"ın altında yazı düğmesi "Başka bir proje seç". Kamerayı ve mikrofonu kapatır, ders sonu ekranını göstermeden
     ana sayfaya döner. Çarpı ve Android geri tuşu da hazırlıkta aynısını yapar. "İLK DERS İÇİN" kartı ana sayfada durur.
   Sonraki derslerin hazırlık ekranı, ders sonu ve izin reddinin iletisi bugünkü gibi kalır.
3. Yeni yazılar `t()` ile; İngilizceleri cekirdek/en.ts'e ("Have ready", "Choose another project").

## B. Uygulamada sayım
api.ts'te `adimSay(ad)`: `${API}/api/adim?cihaz=…&ad=…`, keepalive, yanıtı beklenmez, hatası yutulur, uygulama açıkken aynı ad bir kez
gider. Adlar: basla ("Başlayalım"), onay ("Kabul ediyorum"), proje (proje sayfası açıldı), hazirlik (hazırlık ekranı açıldı), izin ya da
izin_yok (kamera ve mikrofon açıldı ya da açılamadı), cagir ("Hocayı çağır").

## C. Sunucu 0.13.14
1. `GET /api/adim`: cihaz denetimi ve platform (`KOKEN_PLATFORM`) `durum` ile aynı. Bilinmeyen ad 400. Sayılsa da sayılmasa da 204,
   yanıt sayımı beklemez.
2. `Merkez.adimSay(cihaz, platform, ad)`: `acilisSay`'in günlük özetini ve bit bayrağını kullanır (aynı tuz, aynı kayıt, gün
   sonunda silinir; yeni kişisel kayıt yok). Bitler: 8 basla, 16 onay, 32 proje, 64 hazirlik, 128 izin, 256 izin_yok, 512 cagir, 1024 ders.
   Her adım o gün cihaz başına bir kez D1 `panel_adim(gun, platform, adim, n, yeni)` satırına eklenir, anahtar (gun, platform, adim).
   `yeni`: o gün ilk açılışı bildirilen (bit 4) cihazlar. `panel_gun` sayıları bundan etkilenmez.
3. `ders`: canlı derste hoca ilk kez hazır olunca (`hazirOl`, devam=0) sunucu kendisi sayar; platform ios ya da android ise.
4. Kimliği `ci-`, `gurultu-`, `olcum-` ile başlayan cihaz ne `adimSay` ne `acilisSay` ile sayılır.
5. Tablo öbürleriyle aynı yerde kurulur, 400 günden eskisi `panel_gun` ile birlikte silinir. `/api/panel-ozet` biçimi değişmez.

## D. Gizlilik sayfaları (Mirac'ın onayladığı cümle, sözcüğü sözcüğüne)
- web/gizlilik.html, "Günlük kullanıcı sayısı" maddesinde "Bu sayılar kimseyle eşleştirilemez."den hemen önce:
  "İlk derse giden yolda hangi adımlara gelindiği de aynı yöntemle sayılır; yalnız günlük toplamlar kalır."
- global/site/privacy.html, "Daily user count" maddesinde "These totals can't be linked to anyone."den hemen önce:
  "The steps reached on the way to the first lesson are counted the same way; only daily totals remain."
Sayfadaki son güncelleme tarihi 23 Aralık 2026 olur. Başka cümleye dokunma.

## E. Denemeler
1. Rıza ekranından geçen her deneme ("Kabul ediyorum" geçen .mjs'ler, android-acilis.mjs, ios-ders/ders.js) yeni yola uyar: ana sayfayı
   isteyen "Başka bir proje seç"e dokunur. Cihaz denemelerinde `/api/adim` de `/api/durum` gibi sunucuya gitmez.
2. uc.mjs'e: rızadan hazırlığa doğrudan geçiş, malzeme satırı, "Hocayı çağır" ile canlı ders; "Başka bir proje seç" ana sayfayı açar,
   kamera kapanır, ders sonu görünmez; ikinci açılışta ders kendiliğinden açılmaz; izin reddinde bugünkü ileti.
3. Yeni adim.mjs (yerel sunucu, tarayıcısız): her ad cihaz başına günde bir kez; ikinci istek saymaz; `yeni` yalnız ilk=1 cihazda;
   bilinmeyen ad 400; Origin'siz ve deneme kimlikli istek sayılmaz; `panel_gun.aktif` adım isteğiyle artmaz.
4. uygulama/test: ilk projenin seçimi ve onayı yenileyenin derse atılmaması. OKU.md'ye adim.mjs satırı.

## Bitti sayılması için
`node --check atolyem/sunucu/worker.js`, `node atolyem/deneme/ust-duzey.mjs`, atolyem/uygulama içinde `npm run kontrol` hatasız. Playwright ve yerel
sunucu gerektiren denemeleri çalıştıramıyorsan çalıştırmadığını yaz, geçti deme.
