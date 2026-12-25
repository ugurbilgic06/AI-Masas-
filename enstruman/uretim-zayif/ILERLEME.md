# İlerleme

Kapsam: katalog-aday.json içinde teknik alanı zayif ya da yok olan, dersi olmayan 637 çalgı.
Sürdürmek için: `paketler.json` 64 paket (13 parti, her parti 5 paket, yaklaşık 50 çalgı). `python3 denetle.py --tam` eksikleri listeler, `--liste` liste.csv'yi yeniler. Yazım kuralı YONERGE.md.
Ağ: getir.py (curl) çalışıyor; onu reddeden sitelerde WebFetch (saatte 100 sayfa sınırlı).

| Parti | Yazım | Şüpheci denetim |
|---|---|---|
| 1 | bitti | 10 çalgı, 285 iddia, 4 hatalı, yüzde 1,4; ayrıca ilk 20 çalgının tamamı ayrı denetlendi |
| 2 | bitti | 10 çalgı, 394 iddia, 13 hatalı, yüzde 3,3; hepsi düzeltildi |
| 3 | bitti | 10 çalgı, 258 iddia, 4 hatalı, yüzde 1,55; düzeltildi, putipu YETERSİZ oldu |
| 4 | bitti | sürüyor |
| 5 | bitti | sürüyor |
