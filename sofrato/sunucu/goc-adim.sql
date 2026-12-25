-- Kimliksiz adım sayacı (worker.js, adimSay; adim_say ayarı açıkken): gün, platform ve adım başına toplam ve dis/biz/robot ayrımı. 400 gün tutulur.
-- Önce goc-ayrim.sql: ayrım panel_ekip tablosuna bakar; o yoksa adım yazılmaz.
CREATE TABLE IF NOT EXISTS panel_adim (gun TEXT NOT NULL, platform TEXT NOT NULL, adim TEXT NOT NULL, sayi INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (gun, platform, adim));
CREATE TABLE IF NOT EXISTS panel_adim_ayrim (gun TEXT NOT NULL, platform TEXT NOT NULL, adim TEXT NOT NULL, sinif TEXT NOT NULL, sayi INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (gun, platform, adim, sinif));
