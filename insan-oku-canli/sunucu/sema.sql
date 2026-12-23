-- İnsan Oku canlı hoca D1 şeması. Görüntü, ses ya da kullanıcının sözleri saklanmaz.
-- Koçun hafızası (0.3.0): karne, söylenen hedef ve yarım provada koçun son sözleri 'hafiza' tablosunda.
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
  platform TEXT,
  hesap TEXT
);
CREATE INDEX IF NOT EXISTS oturum_kod ON oturum (kod);
CREATE INDEX IF NOT EXISTS oturum_basla ON oturum (basla);
CREATE TABLE IF NOT EXISTS gunluk (gun TEXT PRIMARY KEY, sn INTEGER DEFAULT 0, oturum INTEGER DEFAULT 0);

-- 0.2.0: İnsan Oku uygulaması kullanıcıları. Ad, e-posta, IP saklanmaz.
-- hesap: "c:<cihaz>" (uygulamanın ürettiği rastgele cihaz kimliği; ücretsiz deneme) ya da "u:<üyelik>" (RevenueCat appUserID; plan önbelleği)
CREATE TABLE IF NOT EXISTS hesap (id TEXT PRIMARY KEY, tur TEXT, ilk INTEGER, son INTEGER, ucretsiz_sn INTEGER DEFAULT 0, plan TEXT, plan_etiket TEXT, plan_bitis INTEGER, plan_kok TEXT, plan_ilk INTEGER, rc_t INTEGER, rc_hata TEXT);
-- Plan dakikalarının kullanımı: abonelik kökü (mağaza + ürün + ilk satın alma) ve abonelik ayının başı
CREATE TABLE IF NOT EXISTS donem (kok TEXT NOT NULL, bas INTEGER NOT NULL, sn INTEGER DEFAULT 0, PRIMARY KEY (kok, bas));
-- Ek dakika paketleri: RevenueCat işlem kimliği başına bir kez; 12 ay geçerli
CREATE TABLE IF NOT EXISTS ek_paket (rc_id TEXT PRIMARY KEY, uye TEXT, urun TEXT, sn INTEGER, kalan_sn INTEGER, alim INTEGER, bitis INTEGER, ortam TEXT, eklendi INTEGER);
CREATE INDEX IF NOT EXISTS ek_paket_uye ON ek_paket (uye);
-- Günlük kullanım, havuza göre (ucretsiz, pro_aylik, pro_yillik, ultra_aylik, ultra_yillik, ek)
CREATE TABLE IF NOT EXISTS gunluk_havuz (gun TEXT NOT NULL, havuz TEXT NOT NULL, sn INTEGER DEFAULT 0, PRIMARY KEY (gun, havuz));
-- 0.3.0: Koçun hafızası (Mirac 21 Ara 2026 kartı). Bir satır bir prova. kim: hex16("hafiza|" + cihaz kimliği).
-- karne: JSON {ozet, iyi[], gelistir[], alistirma}, 180 gün; en çok son 10 prova. hedef: kullanıcının söylediği çalışma hedefi.
-- iz: yarım kalan provada koçun son sözleri ve ekran notları (JSON [{m, e?}]), iz_bitis'te (30 dk) silinir. parca: son bağlantının başı.
CREATE TABLE IF NOT EXISTS hafiza (kim TEXT NOT NULL, zaman INTEGER NOT NULL, son INTEGER, parca INTEGER, dil TEXT, senaryo TEXT, sure_sn INTEGER DEFAULT 0, karne TEXT, hedef TEXT, iz TEXT, iz_bitis INTEGER, PRIMARY KEY (kim, zaman));
CREATE INDEX IF NOT EXISTS hafiza_zaman ON hafiza (zaman);
CREATE INDEX IF NOT EXISTS hafiza_iz_bitis ON hafiza (iz_bitis);
-- "Beni unut" diyen telefonlar: hafıza tutulmaz (400 gün).
CREATE TABLE IF NOT EXISTS hafiza_kapali (kim TEXT PRIMARY KEY, zaman INTEGER);
-- Hafızaya kabul (0.3.1): koçun sorusuna "evet" (ses), "beni yine hatırla" ya da uygulamadaki düğme (uygulama).
CREATE TABLE IF NOT EXISTS hafiza_izin (kim TEXT PRIMARY KEY, zaman INTEGER NOT NULL, kaynak TEXT);

-- 0.3.4: Vardan paneli için günlük sayılar (Türkiye günü). Kimlik yok: tekil cihaz sayımı Merkez DO'da günün tuzuyla
-- yapılır, özetler gün bitince silinir. bas: satırın (ölçümün) başladığı an. ilk_olcum: uygulama ilk=0|1 gönderdi mi.
CREATE TABLE IF NOT EXISTS panel_gun (gun TEXT PRIMARY KEY, bas INTEGER, ios INTEGER DEFAULT 0, android INTEGER DEFAULT 0, ilk_ios INTEGER DEFAULT 0, ilk_android INTEGER DEFAULT 0, ilk_olcum INTEGER DEFAULT 0);

-- Vardan paneli ayrımı: açılışlar dışarıdan / biz / robot diye de sayılır (worker.js, ayrimSinifi). IP saklanmaz.
CREATE TABLE IF NOT EXISTS panel_ayrim (gun TEXT NOT NULL, platform TEXT NOT NULL, sinif TEXT NOT NULL, aktif INTEGER NOT NULL DEFAULT 0, yeni INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (gun, platform, sinif));
-- Ekibin ağ adresleri (tek IP ya da CIDR); satırlar canlı veritabanına elle eklenir, depoya yazılmaz.
CREATE TABLE IF NOT EXISTS panel_ekip (ag TEXT PRIMARY KEY, ad TEXT);
