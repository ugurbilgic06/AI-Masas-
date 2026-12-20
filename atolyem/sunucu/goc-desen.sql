-- 20 Ara 2026: kendi desenin (worker 0.8.0'dan önce uygulanır). Ayar desen_acik = 0 iken kapalıdır.
-- veri: okunan tarif (JSON). Kullanıcı silince ya da "Verilerimi sil"de NULL olur; satır hak sayımı için kalır, 365 gün sonra silinir.
CREATE TABLE IF NOT EXISTS desen (id TEXT PRIMARY KEY, cihaz TEXT NOT NULL, zaman INTEGER NOT NULL, veri TEXT);
CREATE INDEX IF NOT EXISTS desen_cihaz ON desen (cihaz, zaman);
CREATE TABLE IF NOT EXISTS desen_sayac (anahtar TEXT NOT NULL, gun TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (anahtar, gun));
