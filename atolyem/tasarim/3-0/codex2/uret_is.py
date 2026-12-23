import re,json,os
O='/home/user/atl/depo/AI/atolyem/tasarim/3-0/codex/ortak.md'
eski=open(O,encoding='utf-8').read(); tablo=eski[eski.index('| file | size |'):eski.index('## Your direction')].rstrip()
kay=lambda a:open(f'/home/user/atl/gorunus/son/sahne-{a}.html',encoding='utf-8').read()
ORTAK=f'''# Atölyem: options for one design question

You are a lead product designer with a strong personal point of view. Work alone, from this brief only. Do not read or write files: your whole answer is the JSON object described at the end.

## The product
Atölyem (outside Turkey: My Workshop) is a phone app that teaches handcrafts live: crochet, knitting, embroidery, beads, clay. You lean the phone against a cup, the camera watches your hands, a teacher speaks, shows the move, does it with you and checks the result. Adults of all ages, Turkey first and then the world.

## What the owner has decided
- The look "Sahne": a dark room, the light falls on the finished object. The two attached screens (sahne-ana, sahne-ders) are the chosen design and their source is below. Stay in this system: its fonts, its way of lighting, its icons, its calm.
- Every project brings its own screen colour. The room, the light and the main button are tinted by the object: strawberry gives a deep wine room with a rosy light, octopus a deep violet one, chick a dark amber one. Screens that belong to no project stay petrol green. Always dark enough that the object glows.
- The workshops are shown by craft patches: knitted, cross-stitched, beaded, clay (g/yama-*.webp).
- The teacher is a person with a face and a name, drawn, not photographed.
- In the lesson the camera fills the whole screen. Difficult moves are explained with a line drawing.
- For the owner "top level" means: fluid and alive, and understood at a glance. He likes Instagram, Nike, Zara and Netflix.

You draw the options for ONE question. The owner sees them side by side on his phone, about 170 px wide, and taps one. So the options must differ in structure, not in decoration: he has to see the difference in a thumbnail. Each option must be so good that he could choose it. Do not make a weak one to flatter another.

## Rules
- Use only the copy given in the task and the table below. No invented numbers, ratings, prices, slogans or badges. All visible text is Turkish and spelled correctly.
- Pictures: only the files in the tables, written exactly like src="g/cilek.webp". The two contact sheets show them. You may crop, rotate, scale, layer, light and shade them. Draw anything else with CSS or inline SVG.
- Not allowed: neon, black with an orange accent, purple gradients, frosted glass everywhere, emoji, small all-caps letter-spaced labels, cards with a coloured left border, rows of three equal cards, decorative chips, arrows inside buttons, sparkles.
- Touch targets at least 44 x 44 px, nothing smaller than 12 px, text contrast 4.5:1 (3:1 from 24 px up).
- Full screens are 390 x 844 px: the top 47 px belong to the status bar (copy it from the source), the bottom 34 px to the home indicator. Tabs, where the screen has them: Keşfet, Atölyeler, Fotoğraftan yap, Projelerim.
- Lesson screens: the hook tip and the last chains in g/eller.jpg stay visible (around x 20-80 %, y 38-66 % of the photo). The move comes first: "İpi tığa dola, ilmekten çek." in two lines, at least 45 px. Then the count "14 / 15 zincir". Also "Adım 3 / 8", "9 dk", close, a "Hoca bakıyor" sign, and the buttons microphone, Göster, Yakından bak: at least 64 px high with 20 px text. It is read from 65 cm with both hands busy.
- HTML: every option is one complete document, body margin 0, one root element of exactly the size named in the task with overflow hidden and position relative. Plain HTML, CSS and inline SVG; no script; nothing external except Google Fonts and the pictures. Prefer absolute positions in px. Letters with dots and tails (Ö, Ş, Ç, ğ) need room above and below the line.

## How to work
Sketch several versions of each option in your head and throw the obvious ones away. Then be your own strict art director: look at each finished option and name what makes it look average, what overlaps, what is clipped, which Turkish word breaks badly, what cannot be read. Fix all of it before you answer.

## Source of the chosen look
### sahne-ana.html
```html
{kay('ana')}
```
### sahne-ders.html
```html
{kay('ders')}
```

## Pictures: projects (transparent cut-outs)
{tablo}

## Pictures: more
| file | size | what it shows |
|---|---|---|
| g/yama-orgu.webp, g/yama-nakis.webp, g/yama-boncuk.webp, g/yama-kil.webp | 860x860 | the four craft patches: knitted, cross-stitched, beaded, clay |
| g/cizim.svg | 768x480 | line drawing of the move: the hook pulls the yarn through the loop. Light lines, coral yarn, transparent, for dark backgrounds |
| g/usta.webp | 900x900 | drawn portrait of the teacher Mina, head and shoulders, centred, plain background #0F4748 |
| g/usta-kesik.webp | 900x900 | the same portrait, transparent, cut off at the chest by the lower edge |
| g/eller.jpg | 1170x2080 | the live camera picture |
| g/masa-cilek.jpg (900x900), g/masa-boncuk.jpg (675x900), g/masa-kasnak.jpg (900x900) | | photos on a wooden table: strawberry with hook, hands threading beads, embroidery hoop |

## Your task
'''
SON='''

## Answer
Return only the JSON object. `secenekler`: exactly the options named above, in that order, each with `kod` (as given), `ad` (Turkish name, at most three words), `cumle` (one plain Turkish sentence, at most 90 characters: what the owner gets) and `html` (complete document). `zayif`: Turkish, what you are least sure about.
'''
IS={
'ana':('sahne-ana sahne-ders varliklar ek','''**Question: what does the home screen (tab Keşfet) show first?** Three full screens, 390 x 844.
Copy for all: Atölyem; Canlı derse başla; Kaldığın yer; Tığ işine ilk adım, Zincir çekmede kaldın; project names and facts from the table.
- `tek`: one object fills the stage, you swipe sideways to the next. Bolder than the source: the whole room has the object's colour and the neighbours already glow at the edges.
- `sira`: a film catalogue. One hero on top, below it rows you pull sideways: "Kaldığın yer", "Bir saatte biter" (only projects of 1 saat or less), "Hediye ve özel gün". At least two rows visible, names under the pictures, every small stage lit in its own colour.
- `akis`: a vertical feed. Every project is a full-screen stage, the next one already rises at the bottom edge. "Kaydet" and "Canlı derse başla" sit where the thumb is.'''),
'renk':('sahne-ana varliklar ek','''**Question: how far does the project's colour go?** Three options, each a triptych of 780 x 680: three stages side by side, 260 px wide each, with mantar, ahtapot, civciv. Every stage shows the object large, its name, one line of facts and the button "Canlı derse başla". No status bar, no tabs. The same layout in all three options, only the use of colour differs.
- `isik`: the room stays almost black-green, only the light and the button take the object's colour.
- `sahne`: the whole stage is a deep, saturated version of the object's colour, the object glows on it.
- `acik`: the stage is bright: a clean light version of the colour from edge to edge, dark text, soft daylight shadow. This is the one option that leaves the dark room.'''),
'yer':('sahne-ders varliklar ek sefler','''**Question: where is the teacher during the lesson?** Three full lesson screens, 390 x 844, camera on the whole screen. The teacher is Mina, she is speaking right now; the drawn faces in the attached sheet "sefler" show the drawing style. No glowing screen edge any more: the light belongs to the teacher now.
- `kose`: a small round portrait in a corner; a ring of light around it moves with the voice.
- `soz`: the portrait stands at the head of the sentence, like a subtitle that shows who is speaking.
- `boy`: the teacher cut out, larger, leaning into the picture from the lower edge; she comes forward when she speaks and shrinks when she is silent. She never covers the hook or the last chains.'''),
'goster':('sahne-ders ek varliklar','''**Question: where does the drawing appear when you tap Göster?** Three full lesson screens, 390 x 844, in the moment the drawing (g/cizim.svg) is shown. The teacher keeps watching, so the live picture never disappears completely.
Copy: "Şimdi sen de yap"; "Tığı ilmekten geçir, ipi çek."; buttons "Baştan göster" and "Tamam, anladım"; "Hoca bakıyor"; Adım 3 / 8; 9 dk; close. No count here.
- `tam`: the drawing takes the stage, glowing lines on the dark room, very large; the live camera shrinks to a small window.
- `yari`: the screen is shared: the drawing above, your hands below, the same move in the same size.
- `ustte`: the drawing lies on the live picture itself, transparent, beside the hands, so your eyes never leave your work.'''),
'menu':('sahne-ana varliklar ek','''**Question: what does the menu look like?** Three options, each only the lower part of the home screen, 390 x 300: above the menu you still see the end of the strawberry's stage (wine-coloured room) with "Minik çilek", "Orta, 50 dk, 10 adım" and the button "Canlı derse başla". The home indicator at the very bottom.
- `cubuk`: a quiet bar across the whole width, four icons with names, better drawn than in the source.
- `hap`: a floating pill; the active tab shows its name, the others only their icon.
- `orta`: the four tabs with names and in the middle, raised, a large round button that carries on with the lesson ("Devam et").'''),
'yazi':('sahne-ana varliklar','''**Question: which lettering carries the stage?** Four options, each 390 x 330: the mushroom's stage in its own colour, object cropped boldly, the title "Amigurumi mantar", the line "Başlangıç, 1 sa 10 dk, 9 adım", the button "Canlı derse başla". The lettering decides size, line break and position of the title; colour and object stay the same. Google Fonts with ğ ş ı İ ö ü ç, not Inter, Poppins, Playfair Display or Fraunces.
- `tok`: warm and solid, as in the source.
- `dar`: narrow, tall and powerful, like a sports poster.
- `ince`: fine and elegant, like a fashion house; hairlines still readable on a phone.
- `yumusak`: round and soft, like yarn.'''),
'atolye':('sahne-ana varliklar ek','''**Question: how do the workshops welcome you (tab Atölyeler)?** Three full screens, 390 x 844. The patches are the heroes: big, tactile, lit like the objects.
Copy: Atölyeler; Örgü ve tığ, 30 proje, "Tığ, şiş, amigurumi"; Nakış, 4 proje, "El nakışı, sashiko, punch needle"; Boncuk ve takı, 8 proje, "Boncuk dizme, ütü boncuğu, düğüm bileklik"; Kil, 5 proje, "Fırın istemeyen kil, polimer kil". Below, may be cut off by the lower edge: "Ne yapmak istiyorsun?" with Giyim 8, Takı 7, Oyuncak ve figür 6, Aksesuar 19, Ev ve dekor 15, Hediye ve özel gün 8.
- `duvar`: the four patches hang on one wall, two columns, sewn, slightly irregular, with real shadows.
- `sahneler`: every workshop is a full-width stage in its own colour, stacked; patch and name are huge.
- `tek`: one patch fills the stage, you swipe to the next; the other three wait small below.'''),
'proje':('sahne-ana varliklar ek','''**Question: what does a project page look like?** Three full screens, 390 x 844, project "Minik çilek" (wine-coloured room).
Copy: Minik çilek; Amigurumi; Orta, 50 dk, 10 adım; Canlı derse başla; Kaydet (icon); back; Malzemeler: Kırmızı ve yeşil pamuk amigurumi ipi, 2,5-3 mm tığ, Elyaf (dolgu), İlmek işaretleyici, Yün iğnesi, Makas; Adımlar: 1 Sihirli halka ve 6 sık iğne, 2 2. tur: 1 sık, 1 arttırma, 3 3. tur: 2 sık, 1 arttırma, 7 Çekirdekler ve doldurma, 9 9. tur ve kapatma, 10 Yapraklar. "3 / 10 bitti".
- `afis`: a film page: a large poster, the main button, below it the steps like episodes with number, name and a small picture.
- `urun`: a fashion product page: the object fills the screen, almost no text; the details wait in a sheet you pull up, its upper edge is visible.
- `yol`: the way from yarn to strawberry: one yarn runs through the page and the steps hang on it, your place is marked, the finished object waits at the end.'''),
'giris':('sahne-ana varliklar ek sefler','''**Question: what is the very first screen?** Three full screens, 390 x 844, no tabs.
Copy: Atölyem; a switch Türkçe / English; "Kameranı aç, usta yanında."; button "Başlayalım"; "İlk 10 dakika canlı ders ücretsiz. Hesap gerekmez."; for `usta` also "Merhaba, ben Mina."; for `sec` the question "Önce ne yapalım?".
- `perde`: the light goes on over one object. Almost nothing else. The moment before a film begins.
- `usta`: the teacher welcomes you: the portrait g/usta-kesik.webp large in the light, she introduces herself.
- `sec`: three objects on one stage, you touch the one you want to make: Tığla fiyonk (35 dk), Papatya bileklik (45 dk), Mantar figür (40 dk). Here "Başlayalım" is replaced by the touch.'''),
'foto':('sahne-ana varliklar ek','''**Question: what does "Fotoğraftan yap" look like?** You photograph a finished piece you like, the app works out the steps and makes it with you. Three full screens, 390 x 844.
Copy: Fotoğraftan yap; "Beğendiğin bitmiş bir işin fotoğrafını çek ya da seç. Hocan adımları çıkarır, sonra seninle yapar."; "Fotoğraf çek"; "Galeriden seç"; an unticked box "Fotoğrafımın tarifi çıkarmak için yurt dışındaki yapay zekâ hizmetine aktarılmasına açık rıza veriyorum." (legal text, always complete, at least 14 px). Example picture: g/masa-kasnak.jpg or g/masa-cilek.jpg.
- `kamera`: the camera is already open and looks at the example; a stage light frames the piece; the box sits above the shutter, the shutter waits for the tick.
- `donusum`: the screen shows the magic: the photo on the table becomes the lit object with its first steps ("1 Sihirli halka ve 6 sık iğne", "2 2. tur: 1 sık, 1 arttırma"); the two buttons below.
- `sade`: one large lit empty frame asks for the photo, everything else is silent.'''),
}
for ad,(g,t) in IS.items():
    open(f'is/s-{ad}.md','w',encoding='utf-8').write(ORTAK+t+SON); open(f'is/s-{ad}.gorsel','w').write('\n'.join(f'gorsel/{x}.jpg' for x in g.split())+'\n')
json.dump({"type":"object","additionalProperties":False,"required":["secenekler","zayif"],"properties":{"secenekler":{"type":"array","items":{"type":"object","additionalProperties":False,"required":["kod","ad","cumle","html"],"properties":{k:{"type":"string"} for k in("kod","ad","cumle","html")}}},"zayif":{"type":"string"}}},open('sema-s.json','w'),indent=1)
open('portre.md','w',encoding='utf-8').write('''Create four portraits with your image generation tool and save them as PNG files in the current folder. Nothing else.

They are the teachers of a craft app. Drawing style: exactly the style of the attached sheet (three drawn chefs): confident brown ink line, soft digital watercolour, warm natural skin, friendly and real, not a cartoon, not a photo. One person per picture, head and shoulders, facing the viewer with a slight smile, centred, eyes at 42 % of the height, the shoulders run out of the lower edge. Square, at least 1024 x 1024. Background: one flat colour #0F4748 from edge to edge, no circle, no gradient, no shadow, no text, no logo. Soft key light from the upper left. All four have the same scale, line and light, so that they look like one team.

1. suna.png: woman, about 62, silver hair in a loose bun, reading glasses on a beaded cord, moss green hand-knitted cardigan over a cream blouse, a wooden crochet hook tucked in the bun. Warm and clever.
2. mina.png: woman, about 33, dark brown chin-length bob, small gold hoop earrings, mustard linen shirt under a dark denim apron, a threaded needle pinned to the apron strap. Lively and attentive.
3. ela.png: woman, about 25, long dark curls tied with a patterned scarf, coral T-shirt, a necklace of colourful glass beads. Curious and cheerful.
4. kaan.png: man, about 41, short dark hair with a little grey, trimmed beard, off-white work shirt with rolled sleeves, a clay-stained canvas apron. Calm and kind.

Look at every picture when it is done. Repeat it once if a face looks odd, if the background is not flat or if the style differs from the others. At the end print the four file names and sizes.
''')
