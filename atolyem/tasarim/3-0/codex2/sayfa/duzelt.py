# Codex eleştirisinden sonra elle yapılan düzeltmeler: ac.py bunları yanıtların HTML'ine uygular
ESKI="<span>Fotoğrafımın tarifi çıkarmak için<br>yurt dışındaki yapay zekâ hizmetine<br>aktarılmasına açık rıza veriyorum.</span>"
YENI="<span>Fotoğrafımın tarifi çıkarmak için yurt dışındaki yapay zekâ hizmetine aktarılmasına açık rıza veriyorum. Fotoğraf Atölyem’de saklanmaz; Google kötüye kullanım denetimi için 55 güne kadar tutabilir. <u>Aydınlatma metni</u></span>"
ORTAK=".consent span{font-size:14px;line-height:19px;letter-spacing:-.12px}.consent u{color:#B9F3D9;font-weight:800;text-underline-offset:3px}"
def css(x): return ('</style>',ORTAK+x+'</style>')
ISIK="radial-gradient(circle at 195px 290px,transparent 0,transparent 100px,rgba(5,28,30,.09) 127px,rgba(4,26,29,.55) 165px,rgba(4,26,29,.78) 232px),linear-gradient(180deg,#081F24 0px,#081F24 56px,rgba(5,27,30,.91) 86px,rgba(5,27,30,.77) 134px,rgba(5,27,30,.28) 170px,transparent 206px,transparent 362px,rgba(6,30,33,.28) 388px,#081F24 424px)"
MOVE=("<h1 class='move'>Tığı ilmekten<br><b>geçir, ipi çek.</b></h1>","<h1 class='move'>İpi tığa dola,<br><b>ilmekten çek.</b></h1>")
ALT=("alt='Tığı ilmekten geçir, ipi çek.'","alt='İpi tığa dola, ilmekten çek.'")
def kucuk(o,t,l,w): return (o,f"<span class='thumb detail'><img src=\"g/cilek.webp\" alt='' style=\"top:{t}px;left:{l}px;width:{w}px\"></span>")
D={
 'foto-kamera':[(ESKI,YENI),css(f".photo{{top:36px}}.light{{background:{ISIK}}}.floor{{top:380px}}.finder{{top:168px;height:248px}}.consent{{top:420px}}.shutter{{top:550px}}")],
 'foto-donusum':[(ESKI,YENI),css(".stage{top:118px}.print{top:187px}.thread{top:247px}.berry{top:161px}.steps{top:370px}.divider{top:460px}.consent{top:466px}.action{opacity:.4;height:55px}.take{top:595px}.gallery{top:657px}")],
 'foto-sade':[(ESKI,YENI),css(".stage{transform-origin:195px 264px;transform:translateY(-28px) scale(.909)}.frame{transform:translateY(-28px) scale(.909)}.intro{top:382px}.consent{top:468px}.actions{top:630px}.actions button{opacity:.4}")],
 'goster-tam':[MOVE,ALT],'goster-yari':[MOVE,ALT],'goster-ustte':[MOVE,ALT],
 'proje-afis':[kucuk("<span class='thumb'><img src=\"g/eller.jpg\" alt=''></span><span class='label'>Sihirli",-92,-22,128)[:1]+(kucuk('',-92,-22,128)[1]+"<span class='label'>Sihirli",),
               kucuk("<span class='thumb drawing'><img src=\"g/cizim.svg\" alt=''></span>",-64,-40,172),
               kucuk("<span class='thumb'><img src=\"g/eller.jpg\" alt=''></span><span class='label'>9. tur",-30,-46,190)[:1]+(kucuk('',-30,-46,190)[1]+"<span class='label'>9. tur",)],
}
