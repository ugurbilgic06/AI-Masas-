# Codex çizimlerine elle düzeltme. D: metin değişimi, F: ekranı yeniden dizen işlev.
import re
D={}
# Proje sayfasında 4, 5, 6 ve 8. adımların adı yoktu; adlar uygulamanın katalogundan (web/projeler.json).
ADLAR=['Sihirli halka ve 6 sık iğne','2. tur: 1 sık, 1 arttırma','3. tur: 2 sık, 1 arttırma','4. tur: 3 sık, 1 arttırma','5. tur: 4 sık, 1 arttırma','6-7. turlar: düz turlar','Çekirdekler ve doldurma','8. tur: 1 sık, 1 eksiltme','9. tur ve kapatma','Yapraklar']
def yol(h,y0,ara,boy,nokta,yazi,cilek,kuyruk,x0,x1):
    tik="<svg viewBox='0 0 20 20' aria-hidden='true'><path d='M3 10L8 15L17 5'/></svg>"
    P=[((x0 if i%2==0 else x1),y0+i*ara) for i in range(10)]
    dugme=''.join(f"<button class='step{' done' if i<3 else ''} s{i+1}' style='left:{x}px;top:{y}px;right:auto'><b>{i+1}</b>{ADLAR[i]}{tik if i<3 else ''}</button>" for i,(x,y) in enumerate(P))
    h,n=re.subn(r"(<section aria-label='Adımlar'>).*?(</section>)",lambda m:m[1]+dugme+m[2],h,count=1,flags=re.S); assert n==1,'adım'
    C=[(x+nokta/2,y+boy/2) for x,y in P]; k=ara*.5
    d=f'M58 196C52 214 {C[0][0]} {C[0][1]-k} {C[0][0]} {C[0][1]}'+''.join(f'C{a} {b+k} {c} {e_-k} {c} {e_}' for (a,b),(c,e_) in zip(C,C[1:]))+kuyruk
    h,n=re.subn(r"(id='strand' d=')[^']*",lambda m:m[1]+d,h,count=1); assert n==1,'ip'
    h,n=re.subn(r"<g stroke='#[0-9A-Fa-f]{6}' stroke-width='2\.5' fill='#[0-9A-Fa-f]{6}'>(?:<ellipse[^>]*/>)+</g>",'',h,count=1)
    if not n: h=re.sub(r"<use href='#loop'[^>]*/>",'',h)
    css=(f'.step{{height:{boy}px!important;font-size:{yazi}px!important;gap:12px!important}}.step b{{width:{nokta}px!important;height:{nokta}px!important;font-size:{yazi+1}px!important;line-height:1!important}}'
         f'.finish{{left:{cilek[0]}px!important;top:{cilek[1]}px!important;width:{cilek[2]}px!important}}')
    return h.replace('</style>',css+'</style>',1)
def tasi(h,dx,dy):
    # çileğin arkasındaki ışık ve zemin, çilekle birlikte sağa gider
    m=re.search(r"<ellipse [^>]*fill='url\(#air\)'[^>]*/>",h); S=list(re.finditer(r"<ellipse [^>]*filter='url\(#blur\)'[^>]*/>",h))
    assert m and S and S[-1].end()>m.start(),'ışık'; n=S[-1]
    return h[:m.start()]+f"<g transform='translate({dx} {dy})'>"+h[m.start():n.end()]+'</g>'+h[n.end():]
F={
 'birlesik-proje':lambda h:tasi(yol(h,212,42,44,32,15,(272,500,108),'C68 642 120 644 176 642C240 640 300 638 326 604',30,52),232,8),
 'aydinlik-proje':lambda h:tasi(yol(h,218,48,44,36,16,(280,588,100),'C72 724 150 724 220 718C276 714 312 706 330 672',30,54),228,30),
}
