-- Vardan paneli kullanım özeti (sunucu 0.13.5): uygulamayı açan tekil cihaz sayısı (aktif), ilk bilgisini gönderen
-- cihaz (ilk_bilinen) ve ilk açılışlar (yeni), gün ve platform başına. Kimlik tutulmaz.
CREATE TABLE IF NOT EXISTS panel_gun (gun TEXT NOT NULL, platform TEXT NOT NULL, aktif INTEGER NOT NULL DEFAULT 0, ilk_bilinen INTEGER NOT NULL DEFAULT 0, yeni INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (gun, platform));
CREATE TABLE IF NOT EXISTS panel_adim (gun TEXT NOT NULL, platform TEXT NOT NULL, adim TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, yeni INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (gun, platform, adim));
