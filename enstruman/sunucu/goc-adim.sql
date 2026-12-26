-- Adımların dışarıdan / biz / robot ayrımı (worker.js, ayrimSinifi). Yalnız günün toplamı; kimlik ve IP yok.
CREATE TABLE IF NOT EXISTS panel_adim_ayrim (gun TEXT NOT NULL, platform TEXT NOT NULL, adim TEXT NOT NULL, sinif TEXT NOT NULL, sayi INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (gun, platform, adim, sinif));
