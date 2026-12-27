-- 20 Ara 2026: arkadaş daveti (worker 0.7.0'dan önce uygulanır). Ayar davet_sn = 0 iken kapalıdır.
CREATE TABLE IF NOT EXISTS davet_kod (kod TEXT PRIMARY KEY, cihaz TEXT NOT NULL UNIQUE, zaman INTEGER);
CREATE TABLE IF NOT EXISTS davet (davetli TEXT PRIMARY KEY, eden TEXT NOT NULL, zaman INTEGER, durum TEXT NOT NULL DEFAULT 'bekliyor', odul INTEGER NOT NULL DEFAULT 0, verildi INTEGER);
CREATE INDEX IF NOT EXISTS davet_eden ON davet (eden);
