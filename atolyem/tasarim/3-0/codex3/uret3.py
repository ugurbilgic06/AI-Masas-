import json,re
T2='../tur2'
tablo=open(T2+'/uret_is.py',encoding='utf-8').read()
esk=open(T2+'/is/s-ana.md',encoding='utf-8').read(); tab=esk[esk.index('| file | size |'):esk.index('## Pictures: more')].rstrip()
kay=lambda q,k:[s for s in json.load(open(f'{T2}/cikti/s-{q}.json',encoding='utf-8'))['secenekler'] if s['kod']==k][0]['html']
def son(q,k):
    h=open(f'{T2}/son/{q}-{k}.html',encoding='utf-8').read(); return h
SEC=[('ana','sira','home screen: shelves'),('renk','isik','colour: the room stays petrol, only the light and the main button take the colour of the object'),('yazi','yumusak','lettering "Yün gibi" (Fredoka)'),('menu','hap','menu: floating pill'),('atolye','tek','workshops: one patch on stage'),('proje','yol','project page: the yarn path'),('yer','soz','teacher in the lesson: at the head of the sentence'),('goster','tam','Göster: the drawing takes the stage'),('giris','sec','first screen: pick your first project'),('foto','donusum','photo: from photo to recipe')]
kaynak=lambda adlar:'\n'.join(f'### {q}-{k} ({a})\n```html\n{son(q,k)}\n```' for q,k,a in SEC if q in adlar)
ORTAK=f'''# Atölyem: the chosen design and the last questions
You are a lead product designer with a strong personal point of view. Work alone, from this brief only. Do not read or write files: your whole answer is the JSON object described at the end.

## The product
Atölyem (outside Turkey: My Workshop) is a phone app that teaches handcrafts live: crochet, knitting, embroidery, beads, clay. You lean the phone against a cup, the camera watches your hands, a teacher speaks, shows the move, does it with you and checks the result. Adults of all ages, Turkey first and then the world. For the owner "top level" means: fluid and alive, understood at a glance. He likes Instagram, Nike, Zara and Netflix.

## What the owner has chosen (the sheet "secilen" shows the chosen screens)
- The look "Sahne": a dark room, the light falls on the finished object.
- Colour: the room stays deep petrol green (#081F24 family) on every screen. Only the light on the object, the main button and small accents take the object's colour. No full wine or violet rooms any more, also on the project page.
- Lettering "Yün gibi": titles in Fredoka (round, soft, weight 600-700), text in Manrope. Letters on a curved arc only for a hero title of at most two short words; everywhere else straight. Buttons stay Manrope 800.
- Menu: the floating pill (menu-hap): the active tab shows icon and name, the others only the icon. Tabs: Keşfet, Atölyeler, Fotoğraftan yap, Projelerim.
- Home: shelves. Workshops: one craft patch on stage, the others small below. Project page: the yarn path (for clay projects the path is a clay coil, for bead projects a string of beads, for embroidery a thread).
- Four teachers, drawn, one per workshop: Suna (Örgü ve tığ, g/suna*.webp), Mina (Nakış), Ela (Boncuk ve takı), Kaan (Kil). g/<name>.webp is the portrait on plain #0F4748, g/<name>-kesik.webp the same cut out (transparent, cut at the chest).
- In the lesson the camera fills the screen and the teacher sits at the head of the sentence. When you tap Göster the drawing takes the stage and the camera shrinks to a small window.
- First screen: "Önce ne yapalım?", three objects, you touch one. Photo screen: from photo to recipe. Photos of products: the object alone under the light.

## Rules
- Use only the copy given in the task and the table below. No invented numbers, ratings, prices, slogans or badges. All visible text is Turkish and spelled correctly.
- Pictures: only the files in the tables, written exactly like src="g/cilek.webp".
- Not allowed: neon, black with an orange accent, purple gradients, frosted glass everywhere, emoji, small all-caps letter-spaced labels, cards with a coloured left border, rows of three equal cards, decorative chips, arrows inside buttons, sparkles.
- Touch targets at least 44 x 44 px, nothing smaller than 12 px, text contrast 4.5:1 (3:1 from 24 px up).
- Full screens are 390 x 844 px: the top 47 px belong to the status bar (copy it from the sources), the bottom 34 px to the home indicator.
- Lesson screens: the hook tip and the last chains in g/eller.jpg stay visible (around x 20-80 %, y 38-66 % of the photo). The move comes first, in two lines, at least 45 px. Buttons at least 64 px high with 20 px text. It is read from 65 cm with both hands busy.
- HTML: every option is one complete document, body margin 0, one root element of exactly the size named in the task with overflow hidden and position relative. Plain HTML, CSS and inline SVG; no script; nothing external except Google Fonts and the pictures. Prefer absolute positions in px. Ö, Ş, Ç, ğ need room above and below the line.

## How to work
Sketch several versions in your head and throw the obvious ones away. Then be your own strict art director: look at each finished screen, name what makes it look average, what overlaps, what is clipped, which Turkish word breaks badly, what cannot be read. Fix all of it before you answer.

## Pictures: projects (transparent cut-outs)
{tab}

## Pictures: more
| file | size | what it shows |
|---|---|---|
| g/yama-orgu.webp, g/yama-nakis.webp, g/yama-boncuk.webp, g/yama-kil.webp | 860x860 | the four craft patches |
| g/cizim.svg | 768x480 | line drawing of the move: the hook pulls the yarn through the loop; light lines, coral yarn, transparent |
| g/suna.webp, g/mina.webp, g/ela.webp, g/kaan.webp | 600x600 | the four teachers, plain background |
| g/suna-kesik.webp ... g/kaan-kesik.webp | 900x900 | the same, transparent |
| g/eller.jpg | 1170x2080 | the live camera picture |
| g/masa-cilek.jpg (900x900), g/masa-boncuk.jpg (675x900), g/masa-kasnak.jpg (900x900) | | photos on a wooden table |

## Sources of the chosen screens
'''
ANSWER='''

## Answer
Return only the JSON object. `secenekler`: exactly the items named above, in that order, each with `kod` (as given), `ad` (Turkish name, at most three words), `cumle` (one plain Turkish sentence, at most 90 characters: what the owner gets) and `html` (complete document). `zayif`: Turkish, what you are least sure about.
'''
IS={
'birlesik':(['ana','renk','yazi','menu','atolye','proje','yer','goster','giris','foto'],'secilen varliklar ustalar','''## Your task: the chosen design as finished screens
Draw seven screens, 390 x 844, that belong to one app: same petrol room, same Fredoka titles, same floating menu, same spacing, same icons. Start from the chosen sources, apply the colour rule and the lettering to all of them and polish every detail. Keep their copy. Changes:
- `ana`: home, shelves, with the floating menu.
- `atolye`: workshops, Örgü ve tığ on stage; the teacher of that workshop appears small beside the name.
- `proje`: "Minik çilek" with the yarn path, petrol room, rose light and button.
- `ders`: the lesson "Tığ işine ilk adım" with Suna at the head of the sentence "İpi tığa dola, ilmekten çek.", "14 / 15 zincir", "Adım 3 / 8", "9 dk", "Hoca bakıyor", microphone, Göster, Yakından bak.
- `goster`: the drawing on stage, "İpi tığa dola, ilmekten çek.", "Şimdi sen de yap", camera small, "Baştan göster", "Tamam, anladım".
- `giris`: the first screen. `foto`: the photo screen with the complete consent text from the source and both buttons disabled.'''),
'hareket':(['ana','renk','yazi','menu'],'secilen varliklar','''## Your task: how does it move?
The hero of the home screen, 390 x 844 (object on stage, title, facts, button "Canlı derse başla", floating menu; no shelves needed). Two projects take turns: "Amigurumi civciv" (Başlangıç, 1 saat, 9 adım) and "Minik çilek" (Orta, 50 dk, 10 adım). Animate with CSS keyframes only: every animation has animation-duration exactly 6s (delays as percentages inside the keyframes, not animation-delay), animation-iteration-count infinite, no transitions, no script, no SMIL. The loop must join without a jump and the frame at 0 s must already be a good still. It will be filmed frame by frame and shown on the owner's phone.
- `perde`: theatre: the light dims, the next object appears as the light comes back.
- `ip`: a thread of yarn draws across and pulls the next screen in.
- `yay`: springy: the object hops out, the next one drops in and settles, the button gives a little.
- `sakin`: almost still: the object floats and breathes, a soft cross-fade.
- `klip`: not a transition: "Minik çilek" knits itself row by row from the bottom up (reveal the picture with a clip path, a hook moving at the edge), then rests finished. It stands for a short making film on the home screen.'''),
'sonu':(['ana','renk','yazi','menu','yer'],'secilen varliklar ustalar','''## Your task: what happens when the project is finished?
Three full screens, 390 x 844, no menu. Teacher Suna. Copy: "Proje bitti!", "Minik çilek", "10 / 10 adım tamam", "Hocanın son notu", "İlmeklerin düzgün. Sapı dikerken ipi biraz daha sıkı çek.", buttons "İşini paylaş" and "Yeni proje seç".
- `sahne`: the curtain call: the object takes the stage, the teacher applauds from the side.
- `yanyana`: your work next to the sample: g/masa-cilek.jpg labelled "Seninki", the cut-out labelled "Örnek". This picture is what you would share.
- `raf`: your work moves onto your own shelf among patches, title "Projelerim".'''),
'aydinlik':(['ana','renk','yazi','menu','proje'],'secilen varliklar','''## Your task: the daytime version
The same design in a bright version for people whose phone is set to light: warm paper-white or pale mint room, soft daylight on the object, dark petrol text. Two screens, 390 x 844:
- `ana`: the home screen with shelves and floating menu.
- `proje`: "Minik çilek" with the yarn path.'''),
'simge':(['ana','renk'],'secilen varliklar','''## Your task: the app icon
Four icons, each 390 x 390, full-bleed square (the phone rounds the corners), no text, readable at 60 px: one strong shape each.
- `yumak`: a ball of yarn whose thread makes the loop mark of the logo.
- `tig`: a hook pulling yarn through a loop, very close.
- `sahne`: the strawberry under the stage light.
- `yama`: the four craft patches as one.'''),
'abonelik':(['ana','renk','yazi','menu'],'secilen varliklar ustalar','''## Your task: the subscription screen
Three full screens, 390 x 844, no menu, a close button. Exact copy, all of it on every screen: title "Hocanla her ay çalış."; "Canlı derste hoca işine bakar, sesle adım adım anlatır. Dakikaların her abonelik ayının başında yenilenir."; three plans, one selectable list: "Hoca" "Ayda 45 dk canlı ders" "349,99 TL / ay"; "Usta" "Ayda 65 dk canlı ders" "499,99 TL / ay"; "Hoca, yıllık" "Ayda 45 dk canlı ders" "2.999,99 TL / yıl" (selected); button "Hoca, yıllık ile devam et"; "Şimdilik değil" and "Satın alımları geri yükle"; legal text, at least 12 px: "Ödeme, satın almayı onayladığında Apple Kimliği hesabından alınır. Abonelik, dönem bitmeden en az 24 saat önce iptal edilmezse aynı ücretle kendiliğinden yenilenir. Yönetme ve iptal App Store abonelik ayarlarındadır. Kullanılmayan dakikalar sonraki aya geçmez."; links "Kullanım koşulları" and "Gizlilik". No discounts, no "most popular", no per-month recalculation.
- `kart`: calm and clear: the plans as large rows.
- `usta`: the four teachers invite you, then the plans.
- `dakika`: the minutes are the hero: you see what 45 and 65 minutes of lesson are.'''),
}
for ad,(k,g,t) in IS.items():
    m=ORTAK+kaynak(k)+'\n\n'+t+ANSWER
    open(f'is/t-{ad}.md','w',encoding='utf-8').write(m); open(f'is/t-{ad}.gorsel','w').write('\n'.join(f'gorsel/{x}.jpg' for x in g.split())+'\n')
    print(ad,len(m))
