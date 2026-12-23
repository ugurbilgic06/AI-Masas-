# Dört portrenin düz zeminini siler; sayfa görsellerini ve Codex ekranlarının beklediği usta.webp / usta-kesik.webp dosyalarını üretir
import numpy as np
from PIL import Image,ImageDraw,ImageFilter,ImageChops
from scipy import ndimage as N
L=Image.LANCZOS
def kes(ad):
    im=Image.open(f'portre/{ad}.jpg').convert('RGB'); a=np.asarray(im,dtype=np.float32); B=np.median(a[4:60].reshape(-1,3),axis=0)
    d=np.sqrt(((a-B)**2).sum(2)); ic=d<16; e,n=N.label(ic); boy=N.sum(ic,e,range(1,n+1)); tut=np.isin(e,1+np.flatnonzero(boy>40))
    yakin=N.binary_dilation(tut,iterations=5)                       # zemine komşu şeritte yumuşak geçiş
    al=np.where(tut,0.,np.where(yakin,np.clip((d-14)/62,0,1),1.)); al=N.gaussian_filter(al,.55)
    al=np.where(tut&~N.binary_dilation(~tut,iterations=2),0,al); m=al[...,None]
    c=np.where(m>.03,(a-(1-m)*B)/np.maximum(m,.03),a); c=np.clip(c,0,255)
    return Image.fromarray(np.dstack([c,al*255]).astype(np.uint8),'RGBA'),B
def sahne(w,h,ic,dis,cx,cy,r):
    x=np.linspace(0,1,w//4)[None]; y=np.linspace(0,1,h//4)[:,None]; t=np.clip(np.sqrt(((x-cx)*w/r)**2+((y-cy)*h/r)**2),0,1)[...,None]; t=t*t*(3-2*t)
    z=np.array(ic)*(1-t)+np.array(dis)*t; z=z+np.random.default_rng(3).uniform(-.6,.6,z.shape); return Image.fromarray(np.clip(z,0,255).astype(np.uint8)).resize((w,h),L)
if __name__=='__main__':
    K={}
    for ad in('suna','mina','ela','kaan'):
        K[ad],B=kes(ad); print(ad,B,'saydam %',round(100*(np.asarray(K[ad])[...,3]<10).mean(),1))
    Image.open('portre/mina.jpg').resize((900,900),L).save('g/usta.webp',quality=90,method=6); K['mina'].resize((900,900),L).save('g/usta-kesik.webp',quality=90,method=6)
    R={'suna':((74,104,60),(13,25,18)),'mina':((36,104,108),(7,28,33)),'ela':((150,72,58),(38,14,16)),'kaan':((140,92,58),(34,20,13))}
    for ad,(i,d) in R.items():
        z=sahne(1120,1120,i,d,.5,.4,760); p=K[ad].resize((1120,1120),L); z.paste(p,(0,0),p); z.crop((150,120,970,940)).resize((560,560),L).save(f'sayfa/g/usta-{ad}.webp',quality=86,method=6)
    W,H=1160,500; z=sahne(W,H,(38,112,104),(7,26,30),.5,.35,640)
    for ad,x,b in(('ela',-60,520),('kaan',705,540),('suna',170,560),('mina',455,545)):
        p=K[ad].resize((b,b),L); g=Image.new('L',(W,H),0); g.paste(p.getchannel('A'),(x+8,H-b+44)); g=g.filter(ImageFilter.GaussianBlur(16)).point(lambda v:v*.5); z.paste((3,14,17),(0,0),g); z.paste(p,(x,H-b+36),p)
    z.save('sayfa/g/usta-hepsi.webp',quality=86,method=6)
    T=Image.new('RGB',(1160,500+20+290),'#061c20'); T.paste(z,(0,0))
    for i,ad in enumerate(R): T.paste(Image.open(f'sayfa/g/usta-{ad}.webp').resize((280,280)),(i*293,520))
    T.save('/tmp/usta.png')
