-- 19 Ara 2026: tanıtım bağlantısı tıklama sayacı (worker 0.2.0'dan önce uygulanır).
CREATE TABLE IF NOT EXISTS tiklama (gun TEXT NOT NULL, kod TEXT NOT NULL, platform TEXT NOT NULL, adet INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (gun, kod, platform));
