# Seçilen tasarımın kaynak görselleri ve usta dosyaları
import sys; sys.path.insert(0,'../tur2')
from PIL import Image
import os
os.chdir('../tur2'); from usta import kes; os.chdir('../tur3')
L=Image.LANCZOS
os.chdir('../tur2')
K={a:kes(a)[0] for a in('suna','mina','ela','kaan')}
os.chdir('../tur3')
for a,p in K.items():
    Image.open(f'../tur2/portre/{a}.jpg').resize((600,600),L).save(f'g/{a}.webp',quality=88,method=6); p.resize((900,900),L).save(f'g/{a}-kesik.webp',quality=88,method=6)
# seçilenlerin paftası ve portre paftası
S=['ana-sira','renk-isik','yazi-yumusak','menu-hap','atolye-tek','proje-yol','yer-soz','goster-tam','giris-sec','foto-donusum']
ims=[Image.open(f'../tur2/cik/{a}.png').convert('RGB') for a in S]
ims=[i.resize((round(i.width*620/i.height),620),L) for i in ims]
W=Image.new('RGB',(1600,1280),'#777'); x=y=0
for i in ims:
    if x+i.width>1600: x=0; y+=630
    W.paste(i,(x,y)); x+=i.width+8
W.crop((0,0,1600,y+620)).save('gorsel/secilen.jpg',quality=82)
P=Image.new('RGB',(1600,400),'#777')
for n,a in enumerate(('suna','mina','ela','kaan')): P.paste(Image.open(f'g/{a}.webp').resize((400,400)),(n*400,0))
P.save('gorsel/ustalar.jpg',quality=82); print(W.size, os.listdir('g'))
