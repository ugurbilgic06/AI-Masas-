-- Vardan paneli ayrımı: açılışlar dışarıdan / biz / robot diye de sayılır (worker.js, ayrimSinifi). IP saklanmaz.
CREATE TABLE IF NOT EXISTS panel_ayrim (gun TEXT NOT NULL, platform TEXT NOT NULL, sinif TEXT NOT NULL, aktif INTEGER NOT NULL DEFAULT 0, yeni INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (gun, platform, sinif));
-- Ekibin ağ adresleri (tek IP ya da CIDR); satırlar canlı veritabanına elle eklenir, depoya yazılmaz.
CREATE TABLE IF NOT EXISTS panel_ekip (ag TEXT PRIMARY KEY, ad TEXT);
