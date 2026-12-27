-- 0.13.0: Instacart liste bağlantıları (aynı liste 25 gün yeniden üretilmez).
CREATE TABLE IF NOT EXISTS sepet (anahtar TEXT PRIMARY KEY, url TEXT NOT NULL, zaman INTEGER NOT NULL);
