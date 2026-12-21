-- 0.3.0 göçü: koçun hafızası. Canlı veritabanına bir kez uygulanır (yeni kurulumda sema.sql yeterli).
CREATE TABLE IF NOT EXISTS hafiza (kim TEXT NOT NULL, zaman INTEGER NOT NULL, son INTEGER, parca INTEGER, dil TEXT, senaryo TEXT, sure_sn INTEGER DEFAULT 0, karne TEXT, hedef TEXT, iz TEXT, iz_bitis INTEGER, PRIMARY KEY (kim, zaman));
CREATE INDEX IF NOT EXISTS hafiza_zaman ON hafiza (zaman);
CREATE INDEX IF NOT EXISTS hafiza_iz_bitis ON hafiza (iz_bitis);
CREATE TABLE IF NOT EXISTS hafiza_kapali (kim TEXT PRIMARY KEY, zaman INTEGER);
