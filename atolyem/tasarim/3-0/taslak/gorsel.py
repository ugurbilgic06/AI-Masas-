# Çekilen ekranlardan sayfanın görsellerini üretir
from PIL import Image
L=Image.LANCZOS
def yaz(im,ad,w,q=82): im.convert('RGB').resize((w,round(im.height*w/im.width)),L).save(f'sayfa/g/{ad}.webp',quality=q,method=6)
A=lambda a:Image.open(f'cik/{a}.png')
for g in ('vitrin','sahne','dokuma','dergi'):
    for e in ('ana','ders'): im=A(f'{g}-{e}'); yaz(im,f'{g}-{e}',780,84); yaz(im,f'{g}-{e}-k',500)
for ad,k,c in (('urun','vitrin-ana',(0,180,780,765)),('sayac','parca-sayac',(0,0,1280,960)),('isik','parca-isik',(0,0,1280,960)),('yazi','sahne-ders',(0,850,780,1435)),('baslik','dokuma-ana',(0,0,780,585)),('dergi','dergi-ana',(0,760,780,1345))): yaz(A(k).crop(c),'p-'+ad,480)
for h in ('ip','isik','usta','yumak','eller','cizim','model'): yaz(A('hoca-'+h),'h-'+h,560)
for d in ('tam','yari','adim'): yaz(A('duzen-'+d),'d-'+d,520); yaz(A('duzen-'+d),f'd-{d}-b',780,84)
yaz(Image.open('g/d-keten.png').crop((0,0,600,600)),'keten',600,80)
