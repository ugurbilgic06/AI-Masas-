# İlerleme

Kapsam: katalog-aday.json içinde teknik alanı zayif ya da yok olan, dersi olmayan 637 çalgı.
Sürdürmek için: `paketler.json` 64 paket (13 parti, her parti 5 paket, yaklaşık 50 çalgı). `python3 denetle.py --tam` eksikleri listeler, `--liste` liste.csv'yi yeniler. Yazım kuralı YONERGE.md.
Ağ: getir.py (curl) çalışıyor; onu reddeden sitelerde WebFetch (saatte 100 sayfa sınırlı).

| Parti | Yazım | Şüpheci denetim |
|---|---|---|
| 1 | bitti | 10 çalgı, 285 iddia, 4 hatalı, yüzde 1,4; ayrıca ilk 20 çalgının tamamı ayrı denetlendi |
| 2 | bitti | 10 çalgı, 394 iddia, 13 hatalı, yüzde 3,3; hepsi düzeltildi |
| 3 | bitti | 10 çalgı, 258 iddia, 4 hatalı, yüzde 1,55; düzeltildi, putipu YETERSİZ oldu |
| 4 | bitti | 10 çalgı, 240 iddia, 12 hatalı, yüzde 5,0 (sınırda); kalan 40 çalgı da denetlendi (parti-04-b..e), bulunanlar düzeltildi |
| 5 | bitti | 10 çalgı, 249 iddia, 8 hatalı, yüzde 3,2; düzeltildi |
| 1-3, 5 notalı dersler | | nota-a, b, c: ek parmak ve nota denetimi yapıldı |
| 6 | bitti | 10 çalgı, 229 iddia, 6 hatalı, yüzde 2,6; pandura YETERSİZ oldu |
| 7 | bitti | 10 çalgı, 226 iddia, 8 hatalı, yüzde 3,5 |
| 8 | bitti | 10 çalgı, 341 iddia, 9 hatalı, yüzde 2,6; string-ensemble-keyboard YETERSİZ oldu |
| 6-8 ve paket 41-42 notalı dersler | | nota-d, e, f yapıldı; pungi YETERSİZ oldu |
| 9 | bitti | 10 çalgı, 340 iddia, 5 hatalı, yüzde 1,5; toka YETERSİZ oldu |
| 10 | bitti | 10 çalgı, 254 iddia, 4 hatalı, yüzde 1,6; nplooj ve karinding YETERSİZ oldu |
| 9-10 notalı dersler | | nota-g |
| 11 | paket 51, 52 bitti | bekliyor |

WebSearch tur başına 1000 aramayla sınırlı (yaklaşık 10-12 paket). Paket 29-35 bu yüzden aramasız ya da eksik yazıldı: eksikleri ve YETERSİZ kararları aramayla yeniden bak.

Denetim kayıtları denetim/ içinde. Her partide örneklemin yanında bütün notalı (nota adımı olan) dersler de denetlenir.
