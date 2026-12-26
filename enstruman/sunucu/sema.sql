-- Enstrüman sunucusu D1 şeması. Yeni kurulumda bir kez uygulanır (CREATE ... IF NOT EXISTS).
CREATE TABLE IF NOT EXISTS cihaz (id TEXT PRIMARY KEY, ilk INTEGER, son INTEGER, kullanilan_sn INTEGER NOT NULL DEFAULT 0, ek_sn INTEGER NOT NULL DEFAULT 0, plan TEXT NOT NULL DEFAULT 'ucretsiz', plan_bitis INTEGER, platform TEXT, notlar TEXT, plan_bas INTEGER, plan_urun TEXT, plan_olay_ms INTEGER, donem_bas INTEGER, donem_sn0 INTEGER);
-- Canlı ders oturumları: hangi enstrüman, ders ve alıştırma; kaç telefon raporu gitti; model kullanımı. Ses ve görüntü saklanmaz.
CREATE TABLE IF NOT EXISTS oturum (id TEXT PRIMARY KEY, cihaz TEXT, enstruman TEXT, ders TEXT, adim INTEGER, model TEXT, basla INTEGER, bitis INTEGER, sure_sn INTEGER, kare INTEGER, yakin INTEGER, ses_sn INTEGER, tur INTEGER, rapor INTEGER, kullanim TEXT, olay TEXT, kapanis TEXT, platform TEXT);
CREATE INDEX IF NOT EXISTS oturum_basla ON oturum (basla);
CREATE INDEX IF NOT EXISTS oturum_cihaz ON oturum (cihaz);
CREATE TABLE IF NOT EXISTS gunluk (gun TEXT PRIMARY KEY, sn INTEGER NOT NULL DEFAULT 0, oturum INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS ip_gun (ip TEXT NOT NULL, gun TEXT NOT NULL, sn INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (ip, gun));
CREATE TABLE IF NOT EXISTS kayit (zaman INTEGER, tur TEXT, veri TEXT);
CREATE INDEX IF NOT EXISTS kayit_tur ON kayit (tur, zaman);
CREATE TABLE IF NOT EXISTS odeme (id TEXT PRIMARY KEY, zaman INTEGER, cihaz TEXT, tur TEXT, urun TEXT, magaza TEXT, fiyat REAL, para TEXT, fiyat_usd REAL, ham TEXT, ortam TEXT);
CREATE INDEX IF NOT EXISTS odeme_zaman ON odeme (zaman);
CREATE INDEX IF NOT EXISTS odeme_cihaz ON odeme (cihaz, zaman);
-- Ek dakika paketleri (süresiz: bitis NULL).
CREATE TABLE IF NOT EXISTS paket (id TEXT PRIMARY KEY, cihaz TEXT NOT NULL, urun TEXT, sn INTEGER NOT NULL, harcanan INTEGER NOT NULL DEFAULT 0, zaman INTEGER NOT NULL, bitis INTEGER, ortam TEXT);
CREATE INDEX IF NOT EXISTS paket_cihaz ON paket (cihaz, bitis);
-- Çeviri hattı: dil × parça başına son çeviri (açık içerik; /api/ceviri/<dil>).
CREATE TABLE IF NOT EXISTS ceviri (dil TEXT NOT NULL, parca TEXT NOT NULL, zaman INTEGER, model TEXT, sonuc TEXT, maliyet REAL, kullanim TEXT, hata TEXT, PRIMARY KEY (dil, parca));
-- Vardan paneli: kimliksiz günlük açılış sayacı (gün ve platform başına toplam; cihaz kimliği, IP ya da başka bilgi yok).
CREATE TABLE IF NOT EXISTS panel_sayac (gun TEXT NOT NULL, platform TEXT NOT NULL, aktif INTEGER NOT NULL DEFAULT 0, yeni INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (gun, platform));
-- Canlı hocaya giden yolun kimliksiz sayacı (onay, mikrofon, mikrofon_yok): gün, platform ve adım başına toplam.
CREATE TABLE IF NOT EXISTS panel_adim (gun TEXT NOT NULL, platform TEXT NOT NULL, adim TEXT NOT NULL, sayi INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (gun, platform, adim));
-- Adımların dışarıdan / biz / robot ayrımı (worker.js, ayrimSinifi). Yalnız günün toplamı; kimlik ve IP yok.
CREATE TABLE IF NOT EXISTS panel_adim_ayrim (gun TEXT NOT NULL, platform TEXT NOT NULL, adim TEXT NOT NULL, sinif TEXT NOT NULL, sayi INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (gun, platform, adim, sinif));

-- Vardan paneli ayrımı: açılışlar dışarıdan / biz / robot diye de sayılır (worker.js, ayrimSinifi). IP saklanmaz.
CREATE TABLE IF NOT EXISTS panel_ayrim (gun TEXT NOT NULL, platform TEXT NOT NULL, sinif TEXT NOT NULL, aktif INTEGER NOT NULL DEFAULT 0, yeni INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (gun, platform, sinif));
-- Ekibin ağ adresleri (tek IP ya da CIDR); satırlar canlı veritabanına elle eklenir, depoya yazılmaz.
CREATE TABLE IF NOT EXISTS panel_ekip (ag TEXT PRIMARY KEY, ad TEXT);
