# cikti/h-hareket.json → son/hareket-<kod>.html: seçilen ana ekran + Codex'in hareketli üst bölümü.
# ac.py'den sonra çalışır (onun yazdığı eski hareket ekranlarının üstüne yazar).
import json,re
ana=open('son/birlesik-ana.html',encoding='utf-8').read()
j=json.load(open('cikti/h-hareket.json',encoding='utf-8'))
for s in j['secenekler']:
    kod=s['kod']; assert kod in('perde','ip','yay','sakin','klip'),kod
    for alan in('section','css'):
        h=s[alan]
        dis=[u for u in re.findall(r'(?:src|href)=["\']([^"\']+)',h)+re.findall(r'url\(["\']?([^"\')]+)',h) if not re.match(r'(g/|#)',u)]
        assert not dis and not re.search(r'<script|<iframe|<form|<link|@import|</style|\son\w+=',h,re.I),(kod,alan,dis[:3])
    h,n=re.subn(r"<section class=['\"]feature['\"].*?</section>",lambda m:s['section'],ana,count=1,flags=re.S); assert n==1,kod
    h=h.replace('</style>',s['css']+'</style>',1)
    open(f'son/hareket-{kod}.html','w',encoding='utf-8').write(h)
    print(kod,len(h))
print('zayıf:',j['zayif'][:300])
