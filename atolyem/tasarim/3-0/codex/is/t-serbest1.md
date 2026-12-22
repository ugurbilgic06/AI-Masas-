# Atölyem: design two screens

You are a lead product designer with a strong personal point of view. Work alone, from this brief only. Do not read or write any files: your whole answer is the JSON object described at the end.

## The product
Atölyem (outside Turkey: My Workshop) is a phone app that teaches handcrafts live: crochet, knitting, embroidery, beads, clay. You lean the phone against a cup. The camera watches your hands. A teacher speaks, shows the move, does it with you and checks the result. Adults, all ages, Turkey first and then the world.

The owner rejected the first design as "AI slop" and now asks for a top-level design. He chooses by looking at pictures on his phone. A proposal wins when:
1. it is recognisable from a 150 px wide thumbnail and could not belong to another app;
2. the finished object sells the project, not the interface;
3. the lesson screen can be read from an arm's length (65 cm) while both hands are busy;
4. every detail looks decided: optical alignment, spacing, type sizes, colour relations.

## The two screens (iPhone, 390 x 844 CSS px, static)
**ana**: home, tab "Keşfet". It must hold
- the name Atölyem;
- one hero project from the table below, with its real level, duration and number of steps;
- one main action: "Canlı derse başla";
- a clear sign that there is more to discover (your idea decides how);
- the unfinished project "Tığ işine ilk adım", "Zincir çekmede kaldın" (you may leave it out if your idea is stronger without it, say so);
- four tabs: Keşfet (active), Atölyeler, Fotoğraftan yap, Projelerim.

**ders**: the live lesson "Tığ işine ilk adım". It must hold
- the live camera picture: g/eller.jpg, 1170 x 2080, two hands with a crochet hook and a cream chain. The hands and the hook tip sit around x 20-80 %, y 38-66 % of the photo. Keep the hook tip and the last chains visible, never cover them;
- "3. adım / 8", the remaining time "9:40", close;
- the count: 14 of 15 chains ("14", "/ 15 zincir");
- the teacher's sentence, large: "Güzel gidiyor. Son bir tane kaldı: ipi dola, halkadan çek.";
- a visible sign that the teacher is speaking right now;
- three actions: mute (Sustur, may be an icon with an accessible name), "Göster" (shows the move) and "Yakından bak" (camera close-up).

## Rules
- Use only the copy above and the table below. No invented numbers, ratings, user counts, prices, slogans or badges. All visible text is Turkish and spelled correctly.
- Pictures: only the files in the table, transparent cut-outs, plus g/eller.jpg. The attached contact sheet shows them. Reference them exactly as written, for example <img src="g/canta.webp">. You may crop, rotate, scale, layer and shade them. No other pictures; draw anything else with CSS or inline SVG.
- Type: any families from Google Fonts that contain ğ ş ı İ ö ü ç, loaded with one <link>. Choose with intent, do not reach for Inter, Poppins, Playfair Display or Fraunces.
- Do not make: cream paper with a warm serif and terracotta or red (that is today's look), black with an orange accent, purple gradients, frosted glass everywhere, emoji, small all-caps letter-spaced labels, cards with a coloured left border, rows of three equal cards, decorative chips, arrows inside buttons, sparkles.
- Touch targets at least 44 x 44 px, nothing smaller than 12 px, contrast 4.5:1 for text (3:1 from 24 px up).
- Leave the top 47 px for the status bar and draw it simply (9:41, signal, wifi, battery) and the bottom 34 px for the home indicator.
- HTML: each screen is one complete document, body margin 0, one root element of exactly 390 x 844 px with overflow hidden and position relative. Plain HTML, CSS and inline SVG; no script, no external files other than the font link and the pictures. Prefer absolute positions in px. Before you answer, walk through every element's box in your head and make sure that nothing overlaps by accident, nothing is clipped and no Turkish word breaks badly. Letters with dots and tails (Ö, Ş, Ç, ğ) need room above and below the line.

## How to think
Sketch at least five different ideas in your head. Throw away the first two, they are what everybody would do. Take the boldest one that still meets the rules and refine it for a long time: scale contrast, one memorable gesture, few elements. The two screens must clearly belong to the same app.

## Pictures
| file | size | what it shows | project name | level, duration, steps | project colour |
|---|---|---|---|---|---|
| g/canta.webp | 900x1000 | crocheted granny-square tote, dusty pink, cream and mustard, handles up | Büyükanne karesi çanta | Orta, 7 saat, 9 adım | #C76A8E |
| g/kasnak.webp | 993x1000 | embroidery hoop with a flower bouquet | Kasnakta çiçek buketi | Başlangıç, 1 sa 30 dk, 8 adım | #C77D8E |
| g/sapka.webp | 1000x996 | sage green crocheted bucket hat | Tığla kova şapka | Orta, 4 saat, 9 adım | #8AA67A |
| g/lale.webp | 611x1000 | crocheted tulip with stem | Tığla lale | Orta, 1 sa 10 dk, 9 adım | #D2556E |
| g/file.webp | 765x1000 | yellow crocheted net market bag | Tığla file pazar çantası | Orta, 4 saat, 10 adım | #C7A33A |
| g/bere.webp | 904x1000 | dark blue ribbed knitted beanie | Şişle lastikli bere | Orta, 5 saat, 10 adım | #3E5C76 |
| g/atki.webp | 775x1000 | terracotta knitted scarf | Şişle haraşo atkı | Başlangıç, 5 saat, 8 adım | #A65E4E |
| g/ahtapot.webp | 1000x933 | purple amigurumi octopus | Amigurumi ahtapot | Orta, 1 sa 40 dk, 10 adım | #8A63B0 |
| g/cilek.webp | 794x1000 | red amigurumi strawberry | Minik çilek | Orta, 50 dk, 10 adım | #D04B57 |
| g/civciv.webp | 1000x974 | yellow amigurumi chick | Amigurumi civciv | Başlangıç, 1 saat, 9 adım | #E8C547 |
| g/mantar.webp | 753x1000 | red amigurumi mushroom | Amigurumi mantar | Başlangıç, 1 sa 10 dk, 9 adım | #C0473E |
| g/tabak.webp | 997x1000 | clay daisy dish | Papatya takı tabağı | Başlangıç, 45 dk, 7 adım | #E9C46A |
| g/kilmantar.webp | 801x1000 | red clay mushroom | Mantar figür | Başlangıç, 40 dk, 6 adım | #C1413A |
| g/aski.webp | 687x1000 | beaded phone strap | Çiçekli telefon askısı | Orta, 1 saat, 7 adım | #7FA7D9 |
| g/bileklik.webp | 1000x990 | daisy bead bracelet | Papatya bileklik | Başlangıç, 45 dk, 6 adım | #E9C46A |
| g/fiyonk.webp | 1000x934 | red crocheted bow | Tığla fiyonk | Başlangıç, 35 dk, 8 adım | #C8463D |
| g/gunes.webp | 991x1000 | punch needle sun coaster | Punch needle bardak altı | Başlangıç, 1 saat, 7 adım | #D9A23D |
| g/motif.webp | 1000x1000 | single granny square | Büyükanne karesi | Başlangıç, 50 dk, 7 adım | #C25B85 |
| g/puskul.webp | 349x1000 | Korean knot tassel charm | Kore düğümlü püsküllü süs | Orta, 50 dk, 6 adım | #B6322D |
| g/cuzdan.webp | 1000x871 | brown leather wallet | (no project, use only as a visual) |  |  |
| g/sepet.webp | 1000x998 | blue-grey crocheted basket with yarn balls | Penye ipten sepet | Başlangıç, 1 sa 30 dk, 8 adım | #6E8B9E |
| g/lastik.webp | 1000x990 | lilac crocheted scrunchie | Tığla saç lastiği | Başlangıç, 35 dk, 5 adım | #9B7EC8 |
## Your direction
**Free, constraint one.** Take one real thing from the physical world of a workshop (a colour card, a drawer cabinet, a peg wall, a spool rack, a paper pattern, a ruler) and turn its logic into the structure of the interface, not into decoration. Someone who never saw the object should still find it obvious. It must not resemble these known directions: a product on a full colour field, a dark stage, an interface made of knitted textures, a white fashion magazine.

## Answer
Return only the JSON object: `ad` (short Turkish name of the proposal), `fikir` (the idea in two Turkish sentences), `ana_html`, `ders_html` (complete documents), `hareket` (Turkish, at most three sentences: what moves when), `renkler` (hex values), `yazilar` (font families), `zayif` (Turkish: what you are least sure about).
