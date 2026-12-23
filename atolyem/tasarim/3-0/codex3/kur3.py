# Üçüncü grup sayfası: ../cizim/sablon.html + Codex seçenekleri → sayfa/index.html ve sayfa/g/*.webp
import json,os,re,sys
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from html import escape as e
from PIL import Image
from metin3 import S,GIRIS,SONRA
L=Image.LANCZOS
J={}
for ad in('birlesik','hareket','sonu','aydinlik','simge','abonelik'):
    f=f'cikti/t-{ad}.json'
    if os.path.exists(f): J[ad]={x['kod']:x for x in json.load(open(f,encoding='utf-8'))['secenekler']}
def gorsel(ad):
    im=Image.open(f'cik/{ad}.png').convert('RGB'); w=im.width
    for ek,gen,k in (('',min(w,780),84),('-k',480 if w/im.height<.7 else 600,82)):
        y=f'sayfa/g/{ad}{ek}.webp'
        if not os.path.exists(y) or os.path.getmtime(y)<os.path.getmtime(f'cik/{ad}.png'): im.resize((gen,round(im.height*gen/w)),L).save(y,quality=k,method=6)
    g=min(w,780); return g,round(g*im.height/w)
def dip(q,sen=True):
    b='<div class="ic"><div class="dip">'
    if sen: b+=f'<label class="sen"><input type="radio" name="{q}" id="{q}-sen" value="sen" data-ad="Sana bırakıyorum" data-tek><span>Sana bırakıyorum</span></label>'
    return b+f'<details class="not"><summary>Not ekle</summary><label class="gz" for="{q}-not">Not</label><textarea id="{q}-not" data-not rows="2" maxlength="600"></textarea></details></div></div></section>'
def bas(a):
    q=a['q']; return f'<section id="{q}" data-q="{q}" aria-labelledby="{q}-b"><div class="ic"><p class="sn"></p><h2 id="{q}-b">{a["soru"]}</h2><p class="ac">{a["alt"]}</p></div>'
def resim(q,v,i,ad,anim=False,ilk=False,grup=None):
    n=f'{q}-{v}'
    if anim:
        w,y=Image.open(f'sayfa/g/{n}.webp').size; k=n
    else: w,y=gorsel(n); k=n+'-k'
    return f'<button type="button" class="buyut" data-g="{grup or q}" data-i="{i}" data-b="{n}" data-ad="{e(ad)}" data-w="{w}" data-h="{y}" aria-label="{e(ad)}: büyüt"><img src="g/{k}.webp" alt="" width="{w}" height="{y}"{"" if ilk else " loading=lazy"}></button>',w,y
def sec_dugme(q,v,ad,w,y):
    return f'<label class="sec"><input type="radio" name="{q}" id="{q}-{v}" value="{v}" data-ad="{e(ad)}" data-b="{q}-{v}" data-w="{w}" data-h="{y}"><span><i></i><em class="h">Bunu seç</em><em class="s">Seçtin</em></span></label>'
def yazili(q,sec):
    return '<div class="ic"><div class="soz2">'+''.join(f'<label><input type="radio" name="{q}" id="{q}-{v}" value="{v}" data-ad="{e(ad)}"><span><b>{ad}</b><small>{c}</small><i class="im"></i></span></label>' for v,ad,c in sec)+'</div></div>'
def soru(a,ilk):
    q=a['q']; t=a['tur']; h=bas(a)
    if t=='goster_sonra_sor':   # ekranlar gösterilir (seçilmez), altında yazılı seçenekler
        k=''
        for i,v in enumerate(a['ekran']):
            x=J.get(a['is_'],{}).get(v,{}); ad=a.get('ad',{}).get(v) or x.get('ad',v); b,w,y=resim(a['is_'],v,i,ad,ilk=ilk and i<3,grup=q)
            k+=f'<div class="sk">{b}<b>{ad}</b></div>'
        return h+f'<div class="sira t-dik">{k}</div>'+yazili(q,a['sec'])+dip(q,sen=q!='birlesik')
    if t in('ekran','anim','kare'):
        k=''
        for i,v in enumerate(a['sec']):
            x=J.get(q,{}).get(v,{}); ad,c=a.get('ad',{}).get(v) or (x.get('ad',v),x.get('cumle',''))
            b,w,y=resim(q,v,i,ad,anim=t=='anim')
            k+=f'<div class="sk">{b}<b>{ad}</b><small>{c}</small>{sec_dugme(q,v,ad,w,y)}</div>'
        kl='t-kare' if t=='kare' else 't-dik'
        return h+f'<div class="sira {kl}">{k}</div>'+dip(q)
    if t=='klip':
        b,w,y=resim('hareket','klip',0,'Örülürken',anim=True,grup=q)
        return h+f'<div class="sira t-dik tek"><div class="sk">{b}</div></div>'+yazili(q,a['sec'])+dip(q)
    if t=='ses':
        parca=''
        for v,ad,c in a['sec']:
            d_=f'<button type="button" class="dinle" data-ses="{v}" aria-label="{e(ad)}: dinle">Dinle</button>' if v in('tahta','kalimba','can') else ''
            parca+=f'<div class="ssk{"" if d_ else " tekli"}"><label><input type="radio" name="{q}" id="{q}-{v}" value="{v}" data-ad="{e(ad)}"><span><b>{ad}</b><small>{c}</small><i class="im"></i></span></label>{d_}</div>'
        return h+f'<div class="ic"><div class="soz2 ses">{parca}</div></div>'+dip(q)
    return h+yazili(q,a['sec'])+dip(q)

s=open('../cizim/sablon.html',encoding='utf-8').read()
def d(a,b,n=1):
    global s
    assert s.count(a)>=1,a[:90]; s=s.replace(a,b) if n==0 else s.replace(a,b,n)
s=re.sub(r'<meta name="claude:search" content="[^"]*">','<meta name="claude:search" content="Bir el işi uygulamasının Sahne adlı yeni tasarımı için son soru grubu. Seçilenlerin birleşmiş ekranları, hareket, ses, titreşim, dersin bitişi, gündüz görünümü, uygulama simgesi ve abonelik ekranı dokunarak yanıtlanır, yanıtlar dokundukça kaydedilir.">',s,count=1)
s=re.sub(r'<link rel="stylesheet" href="https://fonts[^>]*>','<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fredoka:wght@600;700&family=Onest:wght@400..800&display=swap">',s,count=1)
s=re.sub(r':root\{color-scheme:light dark;.*?\n',':root{color-scheme:dark;--bg:#061c20;--ink:#f4faf7;--ink2:#abc6c1;--cizgi:#1f4549;--dolgu:#0e3135;--ters:#081f24;--ip:#b9f3d9}\n',s,count=1); d(':root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}','')
a=s.index('/* görünüşler: her biri'); b=s.index('.kucuk{position:absolute')
s=s[:a]+'''/* seçenek sırası: telefonda yana kayar, bilgisayarda yan yana */
h1,h2{font-family:Fredoka,Onest,sans-serif;font-weight:700;letter-spacing:-.015em}h1{font-size:clamp(40px,10.500vw,64px)}h2{font-size:clamp(28px,7vw,40px)}
body{background:radial-gradient(120% 620px at 72% 0,#1f6a60,#0d3b3e 46%,#061c20) no-repeat #061c20}
.sira{display:grid;grid-auto-flow:column;grid-auto-columns:min(59vw,236px);gap:16px;overflow-x:auto;scroll-snap-type:x mandatory;padding:4px 18px 6px;scroll-padding:18px;scrollbar-width:none}
.sira::-webkit-scrollbar{display:none}.t-kare{grid-auto-columns:min(40vw,180px)}
.sk{scroll-snap-align:start;display:grid;grid-template-rows:auto auto 1fr auto}
.sk b{margin-top:14px;font-weight:700;font-size:18px;line-height:1.2;letter-spacing:-.015em}.sk small{font-size:15px;line-height:1.4;color:var(--ink2);margin-top:4px}
.buyut{padding:0;border:0;background:none;border-radius:24px;overflow:hidden;cursor:zoom-in;display:block;width:100%;box-shadow:0 0 0 1px rgba(255,255,255,.12),0 16px 34px rgba(0,0,0,.34);transition:box-shadow .2s}.t-kare .buyut{border-radius:23%}
.buyut img{width:100%;height:auto}
.tek{justify-content:center}
.sec{display:block;margin-top:12px;position:relative;border-radius:25px}
.sec span{display:flex;align-items:center;justify-content:center;gap:10px;min-height:50px;padding:0 18px;border-radius:25px;font-weight:700;font-size:16.500px;box-shadow:inset 0 0 0 1.500px #3f6f6e}
.t-kare .sec span{padding:0 8px;gap:6px;font-size:15px}
.sec em{font-style:normal}.sec .s{display:none}
.sec i,.im{width:26px;height:26px;border-radius:50%;border:2px solid currentColor;display:grid;place-items:center;flex:none}
.sec i::after,.im::after{content:"";width:12px;height:6px;border:solid transparent;border-width:0 0 3px 3px;transform:translateY(-2px) rotate(-45deg)}
.sec input:checked+span{background:var(--ip);color:var(--ters);box-shadow:none}.sec input:checked+span i{background:var(--ters);border-color:var(--ters)}.sec input:checked+span i::after{border-color:var(--ip)}
.sec input:checked+span .h{display:none}.sec input:checked+span .s{display:inline}
.sk:has(input:checked) .buyut{box-shadow:0 0 0 4px var(--bg),0 0 0 7px var(--ip)}
.sira+.ic{margin-top:14px}.soz2 span .im{border-radius:50%}
.ses{align-items:start}.ssk{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:stretch}.ssk.tekli{grid-template-columns:minmax(0,1fr)}.ssk label{display:block;position:relative}
.dinle{min-width:84px;min-height:48px;border-radius:18px;border:1.500px solid #3f6f6e;background:none;color:inherit;font:700 15px Onest,sans-serif;cursor:pointer}.dinle.cal{background:var(--ip);color:var(--ters);border-color:var(--ip)}
.kay .yatay{height:auto;width:calc(100vw - 40px);max-width:560px;max-height:100%;align-self:center;border-radius:20%}

'''+s[b:]
a=s.index(' .bant .ic{grid-template-columns'); b=s.index(' .sec span{display:inline-flex}'); s=s[:a]+' .sira{grid-auto-columns:minmax(0,272px);max-width:1180px;margin:0 auto;gap:26px}.t-kare{grid-auto-columns:200px}\n'+s[b+len(' .sec span{display:inline-flex}'):]
s=re.sub(r'<header><div class="ic">.*?</header>',f'<header><div class="ic"><h1>{GIRIS[0]}</h1><p>{GIRIS[1]}</p></div></header>',s,count=1,flags=re.S)
s=re.sub(r'<h2>Sonra ne olacak\?</h2>.*?(?=<div id="kopya")','<h2>Sonra ne olacak?</h2>\n'+''.join(f'<p>{x}</p>' for x in SONRA)+'\n',s,count=1,flags=re.S)
d('atolyem-tasarim-grup1','atolyem-tasarim-grup3'); d('"grup1/"','"grup3/"'); d('"gonderim/grup1"','"gonderim/grup3"'); d('collection("grup1")','collection("grup3")'); d('birinci grup:','son grup:'); d('İkinci grubu hazırlayıp sohbete yazacağım.','Bitmiş ekranları hazırlayıp sohbete yazacağım.')
a=s.index('// Birbirine bağlı sorular'); b=s.index('const V="M12 23C7'); s=s[:a]+'function bagla(){numara();return[]}\n'+s[b:]
a=s.index('const duzenler='); b=s.index('function pGuncel()')
s=s[:a]+'const liste=g=>{const r=$$(`input[name="${g}"]`).filter(i=>i.dataset.b).map(i=>({g:i.dataset.b,ad:i.dataset.ad,w:i.dataset.w,h:i.dataset.h,i}));return r.length?r:$$(`.buyut[data-g="${g}"]`).map(b=>({g:b.dataset.b,ad:b.dataset.ad,w:b.dataset.w,h:b.dataset.h,i:null}))};\n'+s[b:]
d('$("#p-sec").textContent=a.i.checked?"Seçtin":"Bunu seç"','$("#p-sec").hidden=!a.i;$("#p-sec").textContent=a.i?.checked?"Seçtin":"Bunu seç"')
d('const i=acik[sayfa].i;if(!i.checked)','const i=acik[sayfa].i;if(i&&!i.checked)')
d('''<img src="g/${a.g}.webp" width="780" height="1688" alt="${a.ad}">''','''<img src="g/${a.g}.webp" width="${a.w}" height="${a.h}" class="${a.w/a.h>.7?"yatay":""}" alt="${a.ad}">''')
s=s.replace('<!--SORULAR-->','\n'.join(soru(a,i==0) for i,a in enumerate(S)))
s=s.replace('</body>','<script>\n'+open('ses.js',encoding='utf-8').read()+'</script>\n</body>')
open('sayfa/index.html','w',encoding='utf-8').write(s)
print(len(s),'harf',len(S),'soru',re.findall(r'grup1|grup2',s)[:4])
