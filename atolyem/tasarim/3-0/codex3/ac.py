# cikti/t-*.json → son/<iş>-<kod>.html (varsa duzelt.py içindeki düzeltmelerle)
import json,glob,os,re
try: from duzelt import D,F
except ImportError: D={}; F={}
for f in sorted(glob.glob('cikti/t-*.json')):
    j=json.load(open(f,encoding='utf-8')); a=os.path.basename(f)[2:-5]
    for s in j['secenekler']:
        h=s['html']; k=f"{a}-{s['kod']}"
        for x,y in D.get(k,[]):
            assert x in h,(k,x[:80]); h=h.replace(x,y)
        if k in F: h=F[k](h)
        dis=[u for u in re.findall(r'(?:src|href)=["\']([^"\']+)',h)+re.findall(r'url\(["\']?([^"\')]+)',h) if not re.match(r'(g/|#|https://fonts\.(googleapis|gstatic)\.com)',u)]
        if dis or re.search(r'<script|<iframe|<form|onload=|onclick=',h,re.I): print('DIŞ',k,dis[:3])
        open(f'son/{k}.html','w',encoding='utf-8').write(h)
    print(a,'|',' / '.join(f"{s['kod']}: {s['ad']} - {s['cumle']}" for s in j['secenekler'])); print('   zayıf:',j['zayif'][:260])
