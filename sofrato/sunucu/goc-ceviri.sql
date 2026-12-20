-- 0.4.0: toplu çeviri işleri, model yanıt parçaları ve depoya inecek dosyalar.
CREATE TABLE IF NOT EXISTS ceviri_is (id TEXT PRIMARY KEY, tur TEXT, diller TEXT, durum TEXT, zaman INTEGER, bitis INTEGER, maliyet REAL, istek INTEGER, sayac TEXT);
CREATE TABLE IF NOT EXISTS ceviri_parca (anahtar TEXT PRIMARY KEY, veri TEXT, zaman INTEGER);
CREATE TABLE IF NOT EXISTS ceviri_cikti (yol TEXT PRIMARY KEY, veri TEXT, zaman INTEGER);
