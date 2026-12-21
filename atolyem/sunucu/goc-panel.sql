-- Vardan paneli kullanım özeti (sunucu 0.13.5): uygulamayı açan tekil cihaz sayısı, gün ve platform başına. Kimlik tutulmaz.
CREATE TABLE IF NOT EXISTS panel_gun (gun TEXT NOT NULL, platform TEXT NOT NULL, aktif INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (gun, platform));
