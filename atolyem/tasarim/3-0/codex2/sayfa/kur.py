# İkinci grup soru sayfası: ../cizim/sablon.html + Codex seçenekleri → sayfa/index.html ve sayfa/g/*.webp
import json,os,re
from html import escape as e
from PIL import Image
from metin import S,GIRIS,SONRA   # sorular ve benim cümlelerim
L=Image.LANCZOS
J={}
for a in S:
    f=f"cikti/s-{a['q']}.json"
    if os.path.exists(f): J[a['q']]={s['kod']:s for s in json.load(open(f,encoding='utf-8'))['secenekler']}
def gorsel(q,v):
    ad=f'{q}-{v}'; im=Image.open(f'cik/{ad}.png').convert('RGB'); w=im.width
    for ek,gen,k in (('',min(w,780 if w<1000 else 1170),84),('-k',480 if w/im.height<.7 else 640,82)):
        y=f'sayfa/g/{ad}{ek}.webp'
        if not os.path.exists(y) or os.path.getmtime(y)<os.path.getmtime(f'cik/{ad}.png'): im.resize((gen,round(im.height*gen/w)),L).save(y,quality=k,method=6)
    b=im.height/im.width; g=min(w,780 if w<1000 else 1170); return g,round(g*b)
def son(q,cok=False):
    return f'<div class="ic"><div class="dip"><label class="sen"><input type="radio" name="{q}" id="{q}-sen" value="sen" data-ad="Sana bırakıyorum" data-tek><span>Sana bırakıyorum</span></label><details class="not"><summary>Not ekle</summary><label class="gz" for="{q}-not">Not</label><textarea id="{q}-not" data-not rows="2" maxlength="600"></textarea></details></div></div></section>'
def soru(a,ilk):
    q=a['q']; h=f'<section id="{q}" data-q="{q}" aria-labelledby="{q}-b"><div class="ic"><p class="sn"></p><h2 id="{q}-b">{a["soru"]}</h2><p class="ac">{a["alt"]}</p></div>'
    if q=='usta': return h+f'<div class="ic"><div class="iz dort ust">'+"".join(f'<label class="kart{" genis" if v=="hepsi" else ""}"><input type="radio" name="usta" id="usta-{v}" value="{v}" data-ad="{e(ad)}"><span class="res"><img src="g/usta-{v}.webp" alt="" width="{w}" height="{y}" loading="lazy"><i class="im"></i></span><b>{ad}</b><small>{c}</small></label>' for v,ad,c,w,y in a['sec'])+'</div></div>'+son(q)
    k=''
    for i,v in enumerate(a['sec']):
        s=J.get(q,{}).get(v,{}); ad,c=a.get('ad',{}).get(v) or (s['ad'],s['cumle']); w,y=gorsel(q,v)
        k+=f'<div class="sk"><button type="button" class="buyut" data-g="{q}" data-i="{i}" aria-label="{e(ad)}: büyüt"><img src="g/{q}-{v}-k.webp" alt="" width="{w}" height="{y}"{"" if ilk else " loading=lazy"}></button><b>{ad}</b><small>{c}</small><label class="sec"><input type="radio" name="{q}" id="{q}-{v}" value="{v}" data-ad="{e(ad)}" data-b="{q}-{v}" data-w="{w}" data-h="{y}"><span><i></i><em class="h">Bunu seç</em><em class="s">Seçtin</em></span></label></div>'
    t='t-dik' if y/w>1.5 else 't-yatay'
    return h+f'<div class="sira {t}">{k}</div>'+son(q)
s=open('../cizim/sablon.html',encoding='utf-8').read()
def d(a,b,n=1):
    global s
    assert s.count(a)>=1,a[:90]; s=s.replace(a,b) if n==0 else s.replace(a,b,n)
s=re.sub(r'<meta name="claude:search" content="[^"]*">','<meta name="claude:search" content="Bir el işi uygulamasının Sahne adlı yeni tasarımı için ikinci soru grubu. Ana sayfa, renk, yazı, menü, fotoğraf, atölyeler, proje sayfası, ilk ekran, fotoğraftan yapma, usta ve ders ekranı seçenekleri dokunarak yanıtlanır, yanıtlar dokundukça kaydedilir.">',s,count=1)
s=re.sub(r'<link rel="stylesheet" href="https://fonts[^>]*>','<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@800&family=Onest:wght@400..800&display=swap">',s,count=1)
s=re.sub(r':root\{color-scheme:light dark;.*?\n',':root{color-scheme:dark;--bg:#061c20;--ink:#f4faf7;--ink2:#abc6c1;--cizgi:#1f4549;--dolgu:#0e3135;--ters:#081f24;--ip:#b9f3d9}\n',s,count=1); d(':root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}','')
a=s.index('/* görünüşler: her biri'); b=s.index('.kucuk{position:absolute')
s=s[:a]+'''/* seçenek sırası: telefonda yana kayar, bilgisayarda yan yana */
h1,h2{font-family:"Bricolage Grotesque",Onest,sans-serif;font-weight:800;letter-spacing:-.045em}h1{font-size:clamp(40px,10.500vw,64px)}h2{font-size:clamp(28px,7vw,40px)}
body{background:radial-gradient(120% 620px at 72% 0,#1f6a60,#0d3b3e 46%,#061c20) no-repeat #061c20}
.sira{display:grid;grid-auto-flow:column;grid-auto-columns:min(59vw,236px);gap:16px;overflow-x:auto;scroll-snap-type:x mandatory;padding:4px 18px 6px;scroll-padding:18px;scrollbar-width:none}
.sira::-webkit-scrollbar{display:none}.t-yatay{grid-auto-columns:min(78vw,340px)}
.sk{scroll-snap-align:start;display:grid;grid-template-rows:auto auto 1fr auto}
.sk b{margin-top:14px;font-weight:700;font-size:18px;line-height:1.2;letter-spacing:-.015em}.sk small{font-size:15px;line-height:1.4;color:var(--ink2);margin-top:4px}
.buyut{padding:0;border:0;background:none;border-radius:24px;overflow:hidden;cursor:zoom-in;display:block;width:100%;box-shadow:0 0 0 1px rgba(255,255,255,.12),0 16px 34px rgba(0,0,0,.34);transition:box-shadow .2s}.t-yatay .buyut{border-radius:18px}
.buyut img{width:100%;height:auto}
.sec{display:block;margin-top:12px;position:relative;border-radius:25px}
.sec span{display:flex;align-items:center;justify-content:center;gap:10px;min-height:50px;padding:0 18px;border-radius:25px;font-weight:700;font-size:16.500px;box-shadow:inset 0 0 0 1.500px #3f6f6e}
.sec em{font-style:normal}.sec .s{display:none}
.sec i,.im{width:26px;height:26px;border-radius:50%;border:2px solid currentColor;display:grid;place-items:center;flex:none}
.sec i::after,.im::after{content:"";width:12px;height:6px;border:solid transparent;border-width:0 0 3px 3px;transform:translateY(-2px) rotate(-45deg)}
.sec input:checked+span{background:var(--ip);color:var(--ters);box-shadow:none}.sec input:checked+span i{background:var(--ters);border-color:var(--ters)}.sec input:checked+span i::after{border-color:var(--ip)}
.sec input:checked+span .h{display:none}.sec input:checked+span .s{display:inline}
.sk:has(input:checked) .buyut{box-shadow:0 0 0 4px var(--bg),0 0 0 7px var(--ip)}
.oneri{color:var(--ip)}
.ust .genis{grid-column:1/-1}.ust{max-width:760px}.ust.dort{grid-template-columns:repeat(2,minmax(0,1fr))}
@media(max-width:639px){#renk .sira{grid-auto-flow:row;grid-auto-columns:auto;grid-template-columns:minmax(0,1fr);overflow:visible;gap:26px}}
.kay .yatay{height:auto;width:calc(100vw - 40px);max-width:900px;max-height:100%;align-self:center;border-radius:20px}

'''+s[b:]
a=s.index(' .bant .ic{grid-template-columns'); b=s.index(' .sec span{display:inline-flex}'); s=s[:a]+' .sira{grid-auto-columns:minmax(0,272px);max-width:1180px;margin:0 auto;gap:26px;overflow:visible}.t-yatay{grid-auto-columns:minmax(0,370px)}.ust.dort{grid-template-columns:repeat(4,minmax(0,1fr))}\n'+s[b+len(' .sec span{display:inline-flex}'):]
s=re.sub(r'<header><div class="ic">.*?</header>',f'<header><div class="ic"><h1>{GIRIS[0]}</h1><p>{GIRIS[1]}</p></div></header>',s,count=1,flags=re.S)
s=re.sub(r'<h2>Sonra ne olacak\?</h2>.*?(?=<div id="kopya")','<h2>Sonra ne olacak?</h2>\n'+''.join(f'<p>{x}</p>' for x in SONRA)+'\n',s,count=1,flags=re.S)
d('atolyem-tasarim-grup1','atolyem-tasarim-grup2'); d('"grup1/"','"grup2/"'); d('"gonderim/grup1"','"gonderim/grup2"'); d('collection("grup1")','collection("grup2")'); d('birinci grup:','ikinci grup:'); d('İkinci grubu hazırlayıp sohbete yazacağım.','Üçüncü ve son grubu hazırlayıp sohbete yazacağım.')
a=s.index('// Birbirine bağlı sorular'); b=s.index('const V="M12 23C7'); s=s[:a]+'function bagla(){numara();return[]}\n'+s[b:]
a=s.index('const duzenler='); b=s.index('function pGuncel()')
s=s[:a]+'const liste=g=>$$(`input[name="${g}"]`).filter(i=>i.dataset.b).map(i=>({g:i.dataset.b,ad:i.dataset.ad,w:i.dataset.w,h:i.dataset.h,i}));\n'+s[b:]
d('''<img src="g/${a.g}.webp" width="780" height="1688" alt="${a.ad}">''','''<img src="g/${a.g}.webp" width="${a.w}" height="${a.h}" class="${a.w/a.h>.7?"yatay":""}" alt="${a.ad}">''')
s=s.replace('<!--SORULAR-->','\n'.join(soru(a,i==0) for i,a in enumerate(S)))
open('sayfa/index.html','w',encoding='utf-8').write(s)
kalan=re.findall(r'grup1|gorunus-|class="bant',s); print(len(s),'harf',len(S),'soru',kalan[:4])
