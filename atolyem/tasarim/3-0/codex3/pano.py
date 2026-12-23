import sys
from PIL import Image
def pano(cikis,satirlar,w=330,ara=10):
    R=[]
    for s in satirlar:
        L=[Image.open(f'cik/{a}.png').convert('RGB') for a in s]; L=[i.resize((round(w*k),round(i.height*w*k/i.width)),Image.LANCZOS) for i,k in((i,1.0) for i in L)]
        W=sum(i.width for i in L)+ara*(len(L)-1); r=Image.new('RGB',(W,max(i.height for i in L)),'#888'); x=0
        for i in L: r.paste(i,(x,0)); x+=i.width+ara
        R.append(r)
    Z=Image.new('RGB',(max(r.width for r in R),sum(r.height for r in R)+ara*(len(R)-1)),'#888'); y=0
    for r in R: Z.paste(r,(0,y)); y+=r.height+ara
    Z.save(cikis); print(cikis,Z.size)
if __name__=='__main__':
    pano(sys.argv[1],[x.split(',') for x in sys.argv[3:]],int(sys.argv[2]))
