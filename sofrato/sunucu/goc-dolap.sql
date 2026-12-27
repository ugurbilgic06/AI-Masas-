-- Dolap (20 Ara 2026): şefin dolaptaki malzemelerle hazırladığı tarifler desen tablosunda tur = 'dolap' ile durur.
-- Kendi tarifin (desen) hakkı yalnız tur IS NULL satırları sayar. sema.sql yeni kurulumda sütunu zaten açar;
-- var olan veritabanında bir kez çalıştırılır (ikinci kez "duplicate column" hatası verir, zararsız).
ALTER TABLE desen ADD COLUMN tur TEXT;
