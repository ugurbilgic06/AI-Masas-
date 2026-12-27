-- 21 Ara 2026: kimliksiz günlük açılış sayacı (worker 0.15.0'dan önce uygulanır). Yalnız gün ve platform başına toplam; kimlik yok.
CREATE TABLE IF NOT EXISTS acilis (gun TEXT NOT NULL, platform TEXT NOT NULL, aktif INTEGER NOT NULL DEFAULT 0, yeni INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (gun, platform));
