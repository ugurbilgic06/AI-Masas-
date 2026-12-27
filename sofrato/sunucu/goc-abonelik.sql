-- Var olan veritabanına abonelik sütunları (bir kez çalıştırılır; sema.sql yeni kurulumda bunları zaten içerir).
ALTER TABLE cihaz ADD COLUMN plan_bas INTEGER;
ALTER TABLE cihaz ADD COLUMN plan_urun TEXT;
ALTER TABLE cihaz ADD COLUMN plan_olay_ms INTEGER;
ALTER TABLE cihaz ADD COLUMN donem_bas INTEGER;
ALTER TABLE cihaz ADD COLUMN donem_sn0 INTEGER;
ALTER TABLE odeme ADD COLUMN ortam TEXT;
