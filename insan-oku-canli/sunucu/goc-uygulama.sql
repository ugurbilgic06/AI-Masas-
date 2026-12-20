-- 0.2.0 göçü: canlı veritabanına bir kez uygulanır (yeni kurulumda sema.sql yeterli).
ALTER TABLE oturum ADD COLUMN hesap TEXT;
-- hesap: "c:<cihaz>" (uygulamanın ürettiği rastgele cihaz kimliği; ücretsiz deneme) ya da "u:<üyelik>" (RevenueCat appUserID; plan önbelleği)
CREATE TABLE IF NOT EXISTS hesap (id TEXT PRIMARY KEY, tur TEXT, ilk INTEGER, son INTEGER, ucretsiz_sn INTEGER DEFAULT 0, plan TEXT, plan_etiket TEXT, plan_bitis INTEGER, plan_kok TEXT, plan_ilk INTEGER, rc_t INTEGER, rc_hata TEXT);
-- Plan dakikalarının kullanımı: abonelik kökü (mağaza + ürün + ilk satın alma) ve abonelik ayının başı
CREATE TABLE IF NOT EXISTS donem (kok TEXT NOT NULL, bas INTEGER NOT NULL, sn INTEGER DEFAULT 0, PRIMARY KEY (kok, bas));
-- Ek dakika paketleri: RevenueCat işlem kimliği başına bir kez; 12 ay geçerli
CREATE TABLE IF NOT EXISTS ek_paket (rc_id TEXT PRIMARY KEY, uye TEXT, urun TEXT, sn INTEGER, kalan_sn INTEGER, alim INTEGER, bitis INTEGER, ortam TEXT, eklendi INTEGER);
CREATE INDEX IF NOT EXISTS ek_paket_uye ON ek_paket (uye);
-- Günlük kullanım, havuza göre (ucretsiz, pro_aylik, pro_yillik, ultra_aylik, ultra_yillik, ek)
CREATE TABLE IF NOT EXISTS gunluk_havuz (gun TEXT NOT NULL, havuz TEXT NOT NULL, sn INTEGER DEFAULT 0, PRIMARY KEY (gun, havuz));
