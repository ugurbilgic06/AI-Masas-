-- 0.3.1 göçü: hafızaya kabul kaydı. Canlı veritabanına bir kez uygulanır (yeni kurulumda sema.sql yeterli).
CREATE TABLE IF NOT EXISTS hafiza_izin (kim TEXT PRIMARY KEY, zaman INTEGER NOT NULL, kaynak TEXT);
