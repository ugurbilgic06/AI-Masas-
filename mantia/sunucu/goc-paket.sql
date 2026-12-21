-- 20 Ara 2026: ek dakika paketleri (worker 0.9.0'dan önce uygulanır). Satın alma kimliği RevenueCat'ten;
-- harcanan, plan/ücretsiz süre bittikten sonra paketten düşen saniye. bitis NULL: süresiz (Apple 3.1.1).
CREATE TABLE IF NOT EXISTS paket (id TEXT PRIMARY KEY, cihaz TEXT NOT NULL, urun TEXT, sn INTEGER NOT NULL, harcanan INTEGER NOT NULL DEFAULT 0, zaman INTEGER NOT NULL, bitis INTEGER, ortam TEXT);
CREATE INDEX IF NOT EXISTS paket_cihaz ON paket (cihaz, bitis);
