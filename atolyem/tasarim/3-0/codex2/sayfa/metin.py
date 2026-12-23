# İkinci grubun soruları. "alt" benim önerim; çizimler gelince doldurulur.
GIRIS=("Sahne’yi birlikte kuralım","On iki soru var. Her sırada ilk kart benim oyum; öteki seçenekler için yana kaydır. Resme dokununca büyür. Beğendiğini seç; bir şeyi başka türlü istersen notuna yaz. Dokundukça kaydediliyor, bitince alttaki düğmeyle gönder.")
SONRA=["Bunlar çizim: hareket yok, gerçek telefonda henüz denenmedi.","Son grupta hareket, ses ve titreşim, dersin bitiş anı, aydınlık görünüm, uygulama simgesi ve abonelik ekranı var.","Ondan sonra seçtiklerini bitmiş ekranlarda gösteririm. Sen onaylamadan uygulamada hiçbir şey değişmez."]
U=560
S=[
 dict(q='ana',soru='Ana ekranda önce ne gelsin?',alt='Benim oyum Proje rafları: 47 proje var; hem bir ürün büyük duruyor hem çeşidi ilk bakışta görünüyor.',sec=['sira','tek','akis']),
 dict(q='renk',soru='Ürünün rengi ekranı ne kadar boyasın?',alt='Geçen sayfada her ürüne ayrı ekran rengi istemiştin. Benim oyum Renkli sahne: bunun en dolu hâli.',sec=['sahne','isik','acik']),
 dict(q='fotodili',soru='Ürünler nasıl görünsün?',alt='Benim oyum ışığın altında tek başına. Yalnız bunun bir şartı var: 47 fotoğrafın 22’sini zemininden temiz ayırdım, kalanını henüz denemedim.',sec=['isik','masa','elde'],ad={'isik':('Işığın altında tek başına','Zemini silinir, ürün sahneye çıkar.'),'masa':('Masada, malzemesiyle','İpi, tığı ve masası da görünür.'),'elde':('Yapılırken, ellerle','Bitmiş ürün yerine yapan eller görünür.')}),
 dict(q='yazi',soru='Yazı hangi karakterde olsun?',alt='Benim oyum Tok ve sıcak. Seçtiğin Sahne ekranlarının yazısı bu.',sec=['tok','dar','ince','yumusak']),
 dict(q='menu',soru='Alttaki menü nasıl dursun?',alt='Benim oyum Sade çubuk: dört bölümün de adı yazıyor, ne nerede hemen belli.',sec=['cubuk','hap','orta']),
 dict(q='atolye',soru='Atölyeler seni nasıl karşılasın?',alt='Benim oyum Yama duvarı: dört atölye aynı anda görünüyor.',sec=['duvar','sahneler','tek'],ad={'duvar':('Yama duvarı','Dört atölyeyi aynı ekranda görür, içlerinde neler yapıldığını hemen okursun.')}),
 dict(q='proje',soru='Bir ürüne dokununca ne açılsın?',alt='Benim oyum Ders afişi: başlama düğmesi yukarıda, adımlar dizi bölümleri gibi altında.',sec=['afis','urun','yol'],ad={'urun':('Ürün sayfası','Ürünü yakından görürsün; ayrıntılar aşağıdan çekilince gelir.')}),
 dict(q='usta',soru='Ustan kim olsun?',alt='Benim oyum Dördü birden: her atölyenin kendi ustası olur. Sesleri de yüzlerine göre seçeriz.',sec=[('hepsi','Dördü birden','Her atölyenin kendi ustası olur.',1160,500),('suna','Suna','Örgü ve tığ',U,U),('mina','Mina','Nakış',U,U),('ela','Ela','Boncuk ve takı',U,U),('kaan','Kaan','Kil',U,U)]),
 dict(q='yer',soru='Usta derste nerede dursun?',alt='Çizimde Mina var, seçtiğin usta onun yerine geçer. Benim oyum Köşede: yapılacak hareket en üstte ve en büyük kalıyor.',sec=['kose','soz','boy']),
 dict(q='goster',soru='Göster’e basınca çizim nereye gelsin?',alt='Benim oyum Yarı yarıya: çizimle kendi elin aynı boyda. Üst üste bindirmek daha şık ama elin kayınca çizim tığı kapatabilir.',sec=['yari','tam','ustte']),
 dict(q='giris',soru='Uygulamayı ilk kez açan ne görsün?',alt='Benim oyum İlk projeni seç: gelen kişi daha ilk ekranda ne yapacağını seçiyor.',sec=['sec','perde','usta'],ad={'sec':('İlk projeni seç','Üç üründen birine dokunursun, dersin hazırlığı açılır.')}),
 dict(q='foto',soru='Fotoğraftan yap ekranı nasıl olsun?',alt='Benim oyum Fotoğraftan tarife: bu ekranın ne işe yaradığını resimle anlatıyor.',sec=['donusum','kamera','sade']),
]
