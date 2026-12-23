# Üçüncü ve son grubun soruları. "alt" benim önerim.
GIRIS=("Sahne’nin son soruları","Dokuz soru var. En üstte seçtiklerinin bir araya gelmiş hâli duruyor. Her sırada ilk seçenek benim oyum; öteki seçenekler için yana kaydır. Resme dokununca büyür. Bir şeyi başka türlü istersen notuna yaz. Dokundukça kaydediliyor, bitince alttaki düğmeyle gönder.")
SONRA=["Bunlar çizim: gerçek telefonda henüz denenmedi.","Yanıtların gelince bitmiş ekranları ve dersin akışını sana gösteririm.","Sen onaylamadan uygulamada hiçbir şey değişmez; incelemedeki sürümlere dokunulmaz."]
S=[
 dict(q='birlesik',tur='goster_sonra_sor',soru='Seçtiklerin bir arada: böyle mi olsun?',alt='Proje rafları, renkli ışık, yün gibi yazı, yüzen menü, tek sahne, ipin izi ve derste Sözün Başında. Yedi ekranı yana kaydırarak gez.',is_='birlesik',ekran=['ana','atolye','proje','ders','goster','giris','foto'],
      ad={'ana':'Ana ekran','atolye':'Atölyeler','proje':'Proje sayfası','ders':'Ders','goster':'Göster','giris':'İlk açılış','foto':'Fotoğraftan yap'},
      sec=[('evet','Evet, bu yönde devam','Benim oyum. Küçük düzeltmeleri notuna yazabilirsin.'),('degissin','Bir şeyler değişsin','Nesi olduğunu notuna yaz.')]),
 dict(q='hareket',tur='anim',soru='Uygulama nasıl hareket etsin?',alt='Akıcı ve canlı olsun demiştin. Aynı geçiş dört ayrı biçimde, altı saniyede bir dönüyor. Benim oyum ilk sıradaki.',sec=['perde','ip','yay','sakin']),
 dict(q='klip',tur='klip',soru='Ana sayfada ürün yapılırken görünsün mü?',alt='Her atölye için kısa bir video: eller çalışırken ürün birkaç saniyede ortaya çıkıyor. Aşağıdaki çizimde el yok, yalnız fikri anlatıyor. Video üretmek ücretli; başlamadan önce tutarını yazar, onayını isterim.',
      sec=[('klip','Her atölyeden bir klip','Benim oyum. Ana sayfa ilk bakışta canlanır, reklamda da kullanılır.'),('foto','Fotoğraf yeter','Ürün fotoğrafı ışık altında durur.')]),
 dict(q='ses',tur='ses',soru='Derste sayarken hangi ses çıksın?',alt='Dinle’ye dokununca üç sayım sesi, ardından adımın bittiğini bildiren ses çalar. Telefonun sesi açık olsun. Benim oyum Tahta tık: kısa olduğu için ustanın sözünün önüne geçmez.',
      sec=[('tahta','Tahta tık','İki şişin değmesi gibi kuru ve kısa.'),('kalimba','Yumuşak tını','Tahta tuşlu küçük bir çalgı gibi.'),('can','Küçük çan','İnce, uzayan bir çınlama.'),('yok','Sessiz olsun','Yalnız ustanın sesi duyulur.'),('kutu','Ses kütüphanemden seçilsin','Nerede durduğunu notuna yaz.')]),
 dict(q='titresim',tur='yazi',soru='Telefon ne zaman titresin?',alt='Derste telefon bir yere yaslı durur; sık titreşim kamerayı oynatabilir. Bu yüzden benim oyum yalnız adım bitince.',
      sec=[('adim','Yalnız adım bitince','Benim oyum.'),('sayi','Her sayımda ve adım sonunda','Ekrana bakmadan da sayıyı hissedersin.'),('yok','Titreşim olmasın','Yalnız ses ve ekran.')]),
 dict(q='sonu',tur='ekran',soru='Proje bitince nasıl kutlansın?',alt='Dersin en güzel anı. Benim oyum ilk kart.',sec=['sahne','yanyana','raf']),
 dict(q='aydinlik',tur='goster_sonra_sor',soru='Aydınlık görünüm de olsun mu?',alt='Sahne koyu bir tasarım. Gündüz kullananlar için açık hâlini de çizdirdim.',is_='aydinlik',ekran=['ana','proje'],
      ad={'ana':'Açık hâli: ana ekran','proje':'Açık hâli: proje sayfası'},
      sec=[('telefon','Yalnız telefonun ayarını izlesin','Benim oyum. Uygulamada ek bir ayar olmaz.'),('hesap','Uygulamada ayrıca seçilsin','Hesap bölümünden koyu, açık ya da telefona göre.'),('koyu','Aydınlık olmasın, yalnız koyu','Tek görünüm, daha az iş.')]),
 dict(q='simge',tur='kare',soru='Uygulamanın simgesi hangisi olsun?',alt='Mağazada ve telefonda görünen kare. Benim oyum ilk sıradaki. Simge ancak yeni bir sürümle değişir.',sec=['yumak','tig','sahne','yama']),
 dict(q='abonelik',tur='ekran',soru='Abonelik ekranı hangisi gibi olsun?',alt='Planlar, fiyatlar ve yazılar bugün uygulamadaki gibi; görseller ve planların gösterilişi değişiyor. Çizimlerde yıllık plan seçili duruyor, istemezsen notuna yaz. Benim oyum ilk kart.',sec=['kart','usta','dakika']),
]
