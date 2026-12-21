-- 0.3.4 göçü (canlıya bir kez): Vardan paneli günlük sayıları.
CREATE TABLE IF NOT EXISTS panel_gun (gun TEXT PRIMARY KEY, bas INTEGER, ios INTEGER DEFAULT 0, android INTEGER DEFAULT 0, ilk_ios INTEGER DEFAULT 0, ilk_android INTEGER DEFAULT 0, ilk_olcum INTEGER DEFAULT 0);
