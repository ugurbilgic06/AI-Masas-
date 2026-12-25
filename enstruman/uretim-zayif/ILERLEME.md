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
| 11 | bitti | 10 çalgı, 268 iddia, 8 hatalı, yüzde 3,0 |
| 12 | bitti | 10 çalgı, 277 iddia, 8 hatalı, yüzde 2,9 |
| 13 | bitti | 10 çalgı, 222 iddia, 7 hatalı, yüzde 3,2 |
| 11-13 notalı dersler, sınırdaki kararlar, geleneksel ritimler | | nota-h, sinir-a, ritim-a |

WebSearch tur başına 1000 aramayla sınırlı (yaklaşık 10-12 paket). Paket 29-35 bu yüzden aramasız ya da eksik yazıldı: eksikleri ve YETERSİZ kararları aramayla yeniden bak.

Denetim kayıtları denetim/ içinde. Her partide örneklemin yanında bütün notalı (nota adımı olan) dersler de denetlenir.

## Sonuç (25 Aralık 2026)

- 637 çalgı: 365 YETERLİ, 272 YETERSİZ. 2.300 ders.
- 273 çalgı 6 derslik; 87 çalgı 3-5 derslik; 277 çalgı tek tanışma dersi (5'i kaynağı YETERLİ ama kutsal ya da çalınamaz olduğu için).
- Çok derslik çalgılarda duruş ve serbest adımların payı yüzde 13,8.
- Betik: 0 hata. Açılamayan ayrı bağlantı: en az 1.135 (bazı yazarlar listeyi eksik tuttu).
- Rastgele örneklem (130 çalgı): 3.583 iddianın 96'sı hatalı ya da desteksiz, yüzde 2,7. Hepsi düzeltildi.
- Ek denetimlerle birlikte 299 çalgı denetlendi, 338 çalgı kaynağı açılarak ayrıca denetlenmedi; onlarda da benzer oranda hata beklenir.
- Kopya kontrolü: metotlardan alınmış alıştırmalar bulundu (dangjeok, cabrette, khaen, svirel, triple-harp, khong-wong-yai, bundengan, slenthem, thappu) ve yenileriyle değiştirildi.

## Zayıf kalan ve denetlenemeyen yerler

- Yaklaşık 120 kaynak bağlantısını betik açamadı (Grinnell, Met, Horniman ve benzeri); bunlar özetleyen bir araçla okundu, alıntıları harfi harfine doğrulanmadı.
- Oktavı tek kaynağa, ses kaydına ya da forum iletisine dayananlar: chalumeau, tonkori, accordina, arbajo, dramyin, pinkillu, yatga, xalam.
- Tutuşu ya da ölçüsü sınırda kalanlar: sapp, tarol, anise-bottle, inanga, afoxe, tinya, aztec-death-whistle, calliope, keyboard-glockenspiel.
- Kopya kontrolünde notası açılamayanlar: jouhikko, psalmodicon, sapeh, banhu, simsimiyya, tarka, valiha, shehnai.
- Hiçbir ders gerçek çalgıyla ya da bir öğretmenle sınanmadı.
