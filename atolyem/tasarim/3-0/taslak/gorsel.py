# Çekilen ekranlardan sayfanın görsellerini üretir. Görünüşler ../gorunus/cik (Codex tasarımları), gerisi cik/
from PIL import Image
L=Image.LANCZOS
def yaz(im,ad,w,q=82): im.convert('RGB').resize((w,round(im.height*w/im.width)),L).save(f'sayfa/g/{ad}.webp',quality=q,method=6)
A=lambda a:Image.open(f'cik/{a}.png')
G=lambda a:Image.open(f'../gorunus/cik/{a}.png')
for g in ('vitrin','sahne','dokuma','dergi','aski','igne'):
    for e in ('ana','ders'): im=G(f'{g}-{e}'); yaz(im,f'{g}-{e}',780,84); yaz(im,f'{g}-{e}-k',500)
for p in ('urun','sayac','yazi','baslik','dergi','boncuk','kadran'): yaz(G('p-'+p),'p-'+p,480)
for p in ('renk','isik','yama'): yaz(A('parca-'+p),'p-'+p,480)
for h in ('ip','isik','usta','yumak','eller','cizim','model'): yaz(A('hoca-'+h),'h-'+h,560)
