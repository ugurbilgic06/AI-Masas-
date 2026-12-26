CREATE TABLE IF NOT EXISTS cihaz (id TEXT PRIMARY KEY, ilk INTEGER, son INTEGER, kullanilan_sn INTEGER NOT NULL DEFAULT 0, ek_sn INTEGER NOT NULL DEFAULT 0, plan TEXT NOT NULL DEFAULT 'ucretsiz', plan_bitis INTEGER, platform TEXT, notlar TEXT, plan_bas INTEGER, plan_urun TEXT, plan_olay_ms INTEGER, donem_bas INTEGER, donem_sn0 INTEGER);
CREATE TABLE IF NOT EXISTS oturum (id TEXT PRIMARY KEY, cihaz TEXT, tarif TEXT, adim INTEGER, model TEXT, basla INTEGER, bitis INTEGER, sure_sn INTEGER, kare INTEGER, yakin INTEGER, ses_sn INTEGER, tur INTEGER, kullanim TEXT, olay TEXT, kapanis TEXT, platform TEXT);
CREATE INDEX IF NOT EXISTS oturum_basla ON oturum (basla);
CREATE INDEX IF NOT EXISTS oturum_cihaz ON oturum (cihaz);
CREATE TABLE IF NOT EXISTS gunluk (gun TEXT PRIMARY KEY, sn INTEGER NOT NULL DEFAULT 0, oturum INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS ip_gun (ip TEXT NOT NULL, gun TEXT NOT NULL, sn INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (ip, gun));
CREATE TABLE IF NOT EXISTS kayit (zaman INTEGER, tur TEXT, veri TEXT);
CREATE INDEX IF NOT EXISTS kayit_tur ON kayit (tur, zaman);
CREATE TABLE IF NOT EXISTS harcama (gun TEXT NOT NULL, kanal TEXT NOT NULL, tl REAL NOT NULL DEFAULT 0, kurulum INTEGER, PRIMARY KEY (gun, kanal));
CREATE TABLE IF NOT EXISTS odeme (id TEXT PRIMARY KEY, zaman INTEGER, cihaz TEXT, tur TEXT, urun TEXT, magaza TEXT, fiyat REAL, para TEXT, fiyat_usd REAL, ham TEXT, ortam TEXT);
CREATE INDEX IF NOT EXISTS odeme_zaman ON odeme (zaman);
-- Tanıtım bağlantısı (/i/kod) tıklamaları: yalnız gün, kod ve platform başına sayı; kişisel veri yok. 400 gün tutulur.
CREATE TABLE IF NOT EXISTS tiklama (gun TEXT NOT NULL, kod TEXT NOT NULL, platform TEXT NOT NULL, adet INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (gun, kod, platform));
-- Arkadaş daveti: cihazın davet kodu ve hangi cihazın hangi kodla katıldığı; 365 gün tutulur.
CREATE TABLE IF NOT EXISTS davet_kod (kod TEXT PRIMARY KEY, cihaz TEXT NOT NULL UNIQUE, zaman INTEGER);
CREATE TABLE IF NOT EXISTS davet (davetli TEXT PRIMARY KEY, eden TEXT NOT NULL, zaman INTEGER, durum TEXT NOT NULL DEFAULT 'bekliyor', odul INTEGER NOT NULL DEFAULT 0, verildi INTEGER);
CREATE INDEX IF NOT EXISTS davet_eden ON davet (eden);
CREATE TABLE IF NOT EXISTS desen (id TEXT PRIMARY KEY, cihaz TEXT NOT NULL, zaman INTEGER NOT NULL, veri TEXT, tur TEXT);
CREATE INDEX IF NOT EXISTS desen_cihaz ON desen (cihaz, zaman);
CREATE TABLE IF NOT EXISTS desen_sayac (anahtar TEXT NOT NULL, gun TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (anahtar, gun));
CREATE TABLE IF NOT EXISTS paket (id TEXT PRIMARY KEY, cihaz TEXT NOT NULL, urun TEXT, sn INTEGER NOT NULL, harcanan INTEGER NOT NULL DEFAULT 0, zaman INTEGER NOT NULL, bitis INTEGER, ortam TEXT);
CREATE INDEX IF NOT EXISTS paket_cihaz ON paket (cihaz, bitis);
CREATE TABLE IF NOT EXISTS ceviri_is (id TEXT PRIMARY KEY, tur TEXT, diller TEXT, durum TEXT, zaman INTEGER, bitis INTEGER, maliyet REAL, istek INTEGER, sayac TEXT);
CREATE TABLE IF NOT EXISTS ceviri_parca (anahtar TEXT PRIMARY KEY, veri TEXT, zaman INTEGER);
CREATE TABLE IF NOT EXISTS ceviri_cikti (yol TEXT PRIMARY KEY, veri TEXT, zaman INTEGER);
CREATE TABLE IF NOT EXISTS sepet (anahtar TEXT PRIMARY KEY, url TEXT NOT NULL, zaman INTEGER NOT NULL);
-- Kimliksiz günlük açılış sayacı (Vardan paneli: aktif ve yeni): yalnız gün ve platform başına toplam; kimlik yok. 400 gün tutulur.
CREATE TABLE IF NOT EXISTS acilis (gun TEXT NOT NULL, platform TEXT NOT NULL, aktif INTEGER NOT NULL DEFAULT 0, yeni INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (gun, platform));

-- Vardan paneli ayrımı: açılışlar dışarıdan / biz / robot diye de sayılır (worker.js, ayrimSinifi). IP saklanmaz.
CREATE TABLE IF NOT EXISTS panel_ayrim (gun TEXT NOT NULL, platform TEXT NOT NULL, sinif TEXT NOT NULL, aktif INTEGER NOT NULL DEFAULT 0, yeni INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (gun, platform, sinif));
-- Ekibin ağ adresleri (tek IP ya da CIDR); satırlar canlı veritabanına elle eklenir, depoya yazılmaz.
CREATE TABLE IF NOT EXISTS panel_ekip (ag TEXT PRIMARY KEY, ad TEXT);

-- Kimliksiz adım sayacı (worker.js, adimSay; adim_say ayarı açıkken): gün, platform ve adım başına toplam ve dis/biz/robot ayrımı. 400 gün tutulur.
CREATE TABLE IF NOT EXISTS panel_adim (gun TEXT NOT NULL, platform TEXT NOT NULL, adim TEXT NOT NULL, sayi INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (gun, platform, adim));
CREATE TABLE IF NOT EXISTS panel_adim_ayrim (gun TEXT NOT NULL, platform TEXT NOT NULL, adim TEXT NOT NULL, sinif TEXT NOT NULL, sayi INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (gun, platform, adim, sinif));
