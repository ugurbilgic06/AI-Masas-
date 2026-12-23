# cik/h-<ad>/*.jpg (6 sn, 72 kare) → sayfa/g/hareket-<ad>.webp (hareketli)
import glob,os
from PIL import Image
L=Image.LANCZOS
os.makedirs('sayfa/g',exist_ok=True)
for d_ in sorted(glob.glob('cik/h-*')):
    ad=os.path.basename(d_)[2:]; k=sorted(glob.glob(d_+'/*.jpg'))
    kare=[Image.open(f).convert('RGB').resize((390,844),L) for f in k]
    y=f'sayfa/g/hareket-{ad}.webp'
    kare[0].save(y,save_all=True,append_images=kare[1:],duration=[83+(i%3==0) for i in range(len(kare))],loop=0,quality=72,method=3)
    print(ad,len(kare),'kare',os.path.getsize(y)//1024,'KB')
