# Müzik Hocam: neyi koruyoruz

Bu depo herkese açıktır; buraya gizli değer, adres ya da bilinen bir açık yazılmaz. Toplanan verinin tam listesi: `web/yasal/privacy.html` ve `web/yasal/gizlilik.html`.

## Önem sırasıyla

1. **Kamera ve mikrofon.** Ses ve görüntü saklanmaz; alıştırma, akort ve metronom sesi telefondan çıkmaz; öğrenci çalarken mikrofon modele gitmez. Canlı hocaya veri yalnız açık onaydan sonra gider; onay metni değişirse sürümü artar ve yeniden sorulur.
2. **Az veri.** Hesap, ad, e-posta yok. Rastgele cihaz numarası, ders kaydı, günlük IP özeti, satın alma kaydı ve "Hocayı bildir" iletileri tutulur. Reklam ağı ve reklam kimliği yok. Yeni veri toplanacaksa önce gizlilik metni ve mağaza beyanları (Mirac onayı).
3. **Para ve maliyet.** Canlı ders dakikası sunucuda sayılır; günlük ve ağ başına tavanlar korunur. Satın alma durumu istemciden değil mağaza kaydından (RevenueCat) okunur.
4. **Yönetim ve anahtarlar.** Yönetim sayfası gizli kod ister; anahtarlar sunucu değişkenidir, depoya ve uygulamaya girmez.
5. **Girdi.** İstemciden gelen her şey şüpheli: biçimi denetlenir, sayfaya kaçışlanarak yazılır.

## Çalışırken

Deneme yerel düzende yapılır (sahte model, sahte mağaza); gerçek öğrenci kaydı okunup kopyalanmaz, canlı sunucuya deneme isteği atılmaz.

Sunucu yayımlamadan önce canlıda olup bu dalda olmayan sayım yamasını al (`claude/project-thread-m12lhb`), yoksa silinir. Sunucu istek kaydı (invocation logs) kapalı kalır: açılırsa IP saklanır ve gizlilik metniyle çelişir.

## Tehdit sayılmayanlar (gereksiz temkin yok)

- Ders içeriği ve çalgı kataloğu zaten herkese açıktır.
- Uygulamadaki RevenueCat genel anahtarları gizli sayılmaz.
