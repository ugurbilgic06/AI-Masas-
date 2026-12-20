-- İnsan Oku canlı hoca D1 şeması. Görüntü, ses ya da konuşma metni saklanmaz.
CREATE TABLE IF NOT EXISTS kayit (zaman INTEGER NOT NULL, tur TEXT NOT NULL, veri TEXT);
CREATE INDEX IF NOT EXISTS kayit_tur_zaman ON kayit (tur, zaman);
CREATE TABLE IF NOT EXISTS oturum (
  id TEXT PRIMARY KEY,
  kod TEXT,
  cihaz TEXT,
  dil TEXT,
  senaryo TEXT,
  model TEXT,
  basla INTEGER,
  bitis INTEGER,
  sure_sn INTEGER DEFAULT 0,
  kare INTEGER DEFAULT 0,
  ses_sn INTEGER DEFAULT 0,
  tur INTEGER DEFAULT 0,
  kontrol INTEGER DEFAULT 0,
  notlar INTEGER DEFAULT 0,
  karne INTEGER DEFAULT 0,
  kullanim TEXT,
  olay TEXT,
  maliyet REAL,
  kapanis TEXT,
  platform TEXT
);
CREATE INDEX IF NOT EXISTS oturum_kod ON oturum (kod);
CREATE INDEX IF NOT EXISTS oturum_basla ON oturum (basla);
CREATE TABLE IF NOT EXISTS gunluk (gun TEXT PRIMARY KEY, sn INTEGER DEFAULT 0, oturum INTEGER DEFAULT 0);
