#!/usr/bin/env python3
"""Atölyem yeni ders denetimi.  Kullanım: python3 -I atolyem/icerik-yeni/denetle.py [--sessiz]
Biçim, TR-EN eşliği, malzeme listesi, ölçü çevirileri, hesaplar, güvenlik, yasaklar ve benzerlik. Hata varsa çıkış kodu 1.
Betik metnin tutarlılığını denetler; dersin gerçek malzemeyle yapılabildiğini kanıtlamaz."""
import ast, collections, csv, json, pathlib, re, sys

BURASI = pathlib.Path(__file__).resolve().parent
WEB = BURASI.parent / "web"
HATA, UYARI = [], []
hata = lambda yer, ne: HATA.append(f"{yer}: {ne}")
uyari = lambda yer, ne: UYARI.append(f"{yer}: {ne}")
oku = lambda p: json.loads(p.read_text(encoding="utf-8"))
kucuk = lambda s: s.replace("I", "ı").replace("İ", "i").lower()

ZORUNLU = ["id", "baslik", "alt", "seviye", "sure_dk", "renk", "kategori", "etiket", "bolge", "malzemeler", "adimlar", "eklendi"]
AYNI = ["id", "seviye", "sure_dk", "renk", "kategori", "etiket", "eklendi"]
SEVIYE = {"Başlangıç", "Orta", "İleri"}
ETIKET = {"viral", "kultur"}

# (ad, TR adımda, TR malzemede, EN adımda, EN malzemede)
SOZLUK = [
 ("makas", r"\bmakas", r"makas", r"\bscissors", r"scissors|snips|shears"),
 ("cetvel", r"\bcetvel", r"cetvel|gönye", r"\bruler", r"ruler|set square"),
 ("mezura", r"\bmezura", r"mezura", r"\btape measure", r"tape measure"),
 ("bıçak", r"\b(maket bıça|bıça)", r"bıça|falçata|bisturi", r"\b(craft knife|knife|scalpel)\b", r"knife|scalpel|cutter"),
 ("kesim altlığı", r"\bkesim (mat|altlı)", r"kesim (mat|altlı)", r"\bcutting mat", r"cutting mat"),
 ("ütü", r"\bütü(yü|yle|nün|den|ye|le| )", r"ütü", r"\b(the|an|a hot|hot|warm) iron\b(?! powder)", r"\biron\b"),
 ("ütü bezi", r"\bütü bez", r"bez|kumaş", r"\bpressing cloth", r"cloth|fabric"),
 ("fırın", r"\bfırın(ı|ın|a|da|dan)\b", r"fırın", r"\boven\b(?! glove)", r"oven"),
 ("fırın eldiveni", r"\bfırın eldiven", r"eldiven", r"\boven gloves?", r"gloves?"),
 ("eldiven", r"\beldiven", r"eldiven", r"\bgloves\b", r"gloves"),
 ("toz maskesi", r"\b(toz )?maske(si|yi|ni|n)? ?(tak|ni|yi)", r"maske", r"\b(dust mask|respirator)", r"mask|respirator"),
 ("gözlük", r"\bkoruyucu gözlü", r"gözlü", r"\bsafety (glasses|goggles)", r"glasses|goggles"),
 ("sıcak silikon", r"\b(sıcak silikon|silikon tabanca)", r"silikon", r"\bglue gun|\bhot glue", r"glue gun|hot glue"),
 ("tutkal", r"\btutkal", r"tutkal|yapıştırıcı", r"\b(pva|wood) glue", r"glue"),
 ("yapıştırıcı", r"\byapıştırıcı(yı|yla|dan|nın|ya)?\b", r"yapıştırıcı|tutkal|silikon|yapıştırma|derz|çimento", r"\bglue\b", r"glue|adhesive|paste"),
 ("bant", r"\bbant(ı|la|ın|tan|a)?\b", r"bant", r"\b(masking|washi|sticky|painter's|floral|double-sided) tape", r"tape"),
 ("kurşun kalem", r"\bkurşun kalem", r"kurşun kalem|kalem", r"\bpencil\b", r"pencil"),
 ("silgi", r"\bsilgi", r"silgi", r"\b(eraser|rubber eraser)\b", r"eraser|rubber"),
 ("toplu iğne", r"\btoplu iğne", r"toplu iğne", r"\bpins\b", r"\bpins?\b|t-pins"),
 ("çengelli iğne", r"\bçengelli iğne", r"çengelli", r"\bsafety pin", r"safety pin"),
 ("dikiş mandalı", r"\bdikiş mandal", r"mandal", r"\bsewing clips", r"clips"),
 ("mandal", r"\bmandal", r"mandal|kıskaç", r"\bclothes pegs?", r"peg|clip"),
 ("dikiş iğnesi", r"\biğne", r"iğne", r"\bneedle", r"needle"),
 ("kasnak", r"\bkasna", r"kasna", r"\b(embroidery )?hoop\b", r"hoop"),
 ("tığ", r"\btığ(ı|a|la|ın|dan)?\b", r"tığ", r"\b(crochet )?hook\b", r"hook"),
 ("şiş", r"\bşiş(i|e|le|ler|lerle|ten)?\b", r"şiş", r"\bknitting needles?", r"needles?"),
 ("işaretleyici", r"\bilmek işaretleyici", r"işaretleyici|iplik", r"\bstitch markers?", r"marker"),
 ("biz", r"\bbiz(i|le|in)\b", r"\bbiz\b", r"\bawl\b", r"awl"),
 ("ıstaka", r"\bıstaka|\bkat kemiği", r"ıstaka|kemiği", r"\bbone folder", r"bone folder"),
 ("pense", r"\bpense", r"pense", r"\bpliers", r"pliers"),
 ("yan keski", r"\b(yan )?keski(yi|yle|nin|den)?\b", r"keski|tel makası", r"\b(side|wire) cutters", r"cutters"),
 ("çekiç", r"\bçeki(ç|c)", r"çekiç", r"\bhammer", r"hammer"),
 ("tokmak", r"\btokma", r"tokma", r"\bmallet", r"mallet"),
 ("zımpara", r"\bzımpara", r"zımpara", r"\bsandpaper|\bsanding block", r"sandpaper|sanding"),
 ("vernik", r"\bverni", r"verni|cila", r"\bvarnish", r"varnish"),
 ("astar", r"\bgesso\b", r"gesso", r"\bgesso\b", r"gesso"),
 ("fırça", r"\bfırça(yı|yla|nın|ya|n)?\b", r"fırça", r"\b(paint)?brush\b(?! (pen|script|lettering))", r"brush"),
 ("sünger", r"\bsünger", r"sünger", r"\bsponge", r"sponge"),
 ("palet", r"\bpalet(i|e|te|ten)?\b", r"palet|tabak", r"\bpalette\b", r"palette|plate"),
 ("merdane", r"\bmerdane", r"merdane", r"\b(rolling pin|brayer|roller)\b", r"rolling pin|brayer|roller"),
 ("pişirme kâğıdı", r"\b(pişirme|yağlı) kâğı", r"(pişirme|yağlı) kâğı", r"\bbaking (paper|parchment)", r"baking (paper|parchment)"),
 ("aydınger", r"\baydınger", r"aydınger", r"\btracing paper", r"tracing paper"),
 ("terazi", r"\bterazi", r"terazi", r"\bscales\b", r"scales"),
 ("termometre", r"\btermometre", r"termometre", r"\bthermometer", r"thermometer"),
 ("mikrodalga", r"\bmikrodalga", r"mikrodalga", r"\bmicrowave", r"microwave"),
 ("ocak", r"\boca(ğı|k|kta|ktan)\b", r"oca(k|ğ)", r"\bhob\b", r"hob"),
 ("tencere", r"\btencere", r"tencere", r"\b(sauce)?pan\b", r"pan\b"),
 ("alkol", r"\balkol", r"alkol", r"\balcohol\b", r"alcohol"),
 ("pergel", r"\bpergel", r"pergel", r"\b(pair of compasses|compasses)", r"compasses"),
 ("ütü telası", r"\btela", r"tela", r"\binterfacing", r"interfacing"),
 ("elyaf", r"\belyaf", r"elyaf", r"\b(toy )?stuffing\b(?= )", r"stuffing|filling"),
 ("mulina", r"\bmulina", r"mulina|nakış ip", r"\bembroidery (floss|thread)", r"floss|thread"),
 ("tarak", r"\btara(k|ğ)(ı|la)?\b", r"tara(k|ğ)|fırça", r"\bcomb\b(?= (to|and|with)|\.)", r"comb|brush"),
 ("dikiş makinesi", r"\bdikiş makine", r"makine", r"\bsewing machine", r"machine"),
 ("kürdan", r"\bkürdan", r"kürdan", r"\b(cocktail stick|toothpick)", r"cocktail stick|toothpick"),
 ("spatula", r"\bspatula", r"spatula", r"\b(spatula|palette knife)", r"spatula|palette knife"),
 ("derz", r"\bderz(i|in|le)?\b", r"derz", r"\bgrout\b", r"grout"),
 ("kum boncuk", r"\bkum boncu", r"boncu", r"\bseed beads?", r"bead"),
 ("gliserin sabun bazı", r"\bsabun baz", r"baz", r"\bsoap base", r"base"),
]
# Riskli iş: (ad, TR iz, TR güvenlik sözü, EN iz, EN güvenlik sözü). İz geçen derste, aynı adımda güvenlik sözü olmalı.
KORU_TR = r"parmak|elini|elinden|gövde|vücu|uzağa|uzak tut|uzakta|dikkat|kapağı|kapat|sök|yetişkin|eldiven|yakma|yanık|soğu|havaland|pencere|havadar|çocuk|gözlük|maske|yutma|fişi|fişten|ıslak bez|nemli bez|başından ayrılma|elleme|dokunma"
KORU_EN = r"finger|hand|body|away|clear of|careful|\bcare\b|cap|cover|unplug|adult|glove|burn|cool|ventilat|window|child|glasses|goggles|mask|swallow|chok|switch off|turn off|damp cloth|unattended|don't touch|never touch"
RISK = [
 ("kesici", r"maket bıça|bıça(k|ğ)|falçata|bisturi|deri bıça", KORU_TR, r"craft knife|\bknife\b(?<!palette knife)|scalpel", KORU_EN),
 ("sıcak silikon", r"sıcak silikon|silikon tabanca", KORU_TR, r"glue gun|hot glue", KORU_EN),
 ("ütü", r"\bütü(yü|yle|nün|le)\b", KORU_TR, r"\b(the|a hot|hot|warm) iron\b", KORU_EN),
 ("fırın", r"\bfırın(ı|ın|a|da|dan)\b", KORU_TR, r"\boven\b(?! glove)", KORU_EN),
 ("eritme", r"benmari|mikrodalga", KORU_TR, r"double boiler|microwave", KORU_EN),
 ("delici", r"\bbiz(i|le)\b|zımba(yı|yla)", KORU_TR, r"\bawl\b|leather punch|hole punch and mallet", KORU_EN),
 ("keçe iğnesi", r"keçe(leme)? iğne", KORU_TR, r"felting needle", KORU_EN),
 ("çakma", r"\bçeki(ç|c)", KORU_TR, r"\bhammer", KORU_EN),
 ("toz", r"zımpara|derz tozu|alçı tozu", r"maske|toz|nemli bez|ıslak zımpara|soluma", r"sandpaper|grout powder|plaster powder", r"mask|dust|damp cloth|wet-sand|breath"),
 ("vernik/sprey", r"\bverni(k|ğ)|sprey", r"havaland|pencere|havadar|açık havada", r"\bvarnish|\bspray (paint|varnish|adhesive)", r"ventilat|window|outdoors|open air"),
 ("cam kırma/kesme", r"cam kes|karo kes|karo kır|mozaik pense", r"gözlük", r"cut(ting)? (the )?(glass|tile)|tile nippers", r"glasses|goggles"),
 ("tel kesme", r"tel(i|leri)? kes", KORU_TR, r"cut the wires?\b", KORU_EN),
]
YASAK = [
 (r"\b(naoh|koh|kostik|sudkostik|caustic|lye|soğuk yöntem|cold[- ]process)\b", "kostik ya da soğuk yöntem sabun"),
 (r"\b(lego|disney|pok[eé]mon|hello kitty|sanrio|minecraft|mickey|marvel|harry potter|star wars|barbie|snoopy|totoro|stitch figür|labubu|bluey|peppa)\b", "marka ya da karakter"),
 (r"\b(dmc|fimo|sculpey|cricut|mod podge|hama|perler|miyuki|posca|e6000|velcro|sharpie|vaseline|vazelin|tombow|gelli|jesmonite|pinterest|tiktok|etsy|instagram|youtube|sellotape|blu[- ]?tack|styrofoam|anchor mulina)\b", "marka"),
 (r"[—]", "uzun tire"),
]
YASAK_TR = [(r"\b(kaynak makinesi|elektrik tesisat|taşlama makinesi|daire testere|şerit testere|torna)\b", "yüksek riskli iş")]
YASAK_EN = [
 (r"\b(colou?r)(?<=color)|\b(colors?|colored|coloring|gray|centers?|centered|jewelry|molds?|molding|molded|favorite|fiber|fibers|flavor|neighbor|aluminum|stovetop|parchment paper|yarn over hook)\b", "ABD yazımı"),
 (r"\b(organize|realize|recognize|minimize|emphasize|neutralize)\w*\b", "ABD yazımı"),
 (r"[ığşİĞŞ]", "Türkçe harf"),
]
KESIR = {"¼": .25, "½": .5, "¾": .75, "⅛": .125, "⅜": .375, "⅝": .625, "⅞": .875, "⅓": 1/3, "⅔": 2/3}
SAYI = r"\d+(?:[.,]\d+)?"
METRIK_TR = r"cm|mm|m|kg|g|ml|l|°c|dakika|dk|saat|saniye|sn|gün|hafta|damla|ilmek|sıra|w"
METRIK_EN = r"cm|mm|m|kg|g|ml|l|°c|minutes?|hours?|seconds?|days?|weeks?|drops?|stitch(?:es)?|rows?|w"
BIRIM = {"dk": "dakika", "sn": "saniye", "minute": "dakika", "hour": "saat", "second": "saniye", "day": "gün", "week": "hafta",
         "drop": "damla", "stitch": "ilmek", "stitche": "ilmek", "row": "sıra"}
IMP = r"(?:in\b|inch(?:es)?|oz\b|lb\b|ft\b|yd\b|yards?|fl oz|°f|us\b)"


def olculer(s, en):
    """Metindeki (sayı, birim) kümesi; aralık ve çarpımlar tek tek ayrılır."""
    s = s.lower().replace("−", "-").replace("–", "-")
    b = METRIK_EN if en else METRIK_TR
    son = r"(?![a-z²])" if en else r"(?![a-zçğıöşü²])(?!'?[a-z]{9,})"
    k = set()
    metin = s if en else re.sub(r"\b(cm|mm|kg|ml|°c|dakika|saat|saniye|gün|hafta|damla|ilmek|sıra)('?[a-zçğıöşü]+)", r"\1 ", s)
    if not en:
        metin = re.sub(r"\b(m|g|l)'[a-zçğıöşü]+", r"\1 ", metin)
    for m in re.finditer(rf"((?:{SAYI}\s*(?:[-×x]|ile|ya da|or|to|by|and|,)?\s*)*{SAYI})[\s-]*({b}){son}", metin):
        u = m.group(2)
        u = BIRIM.get(u, BIRIM.get(u[:-1] if u.endswith("s") else u, u))
        for n in re.findall(SAYI, m.group(1))[-3:]:
            k.add((float(n.replace(",", ".")), u))
    for m in re.finditer(rf"%\s*({SAYI})|({SAYI})\s*%", s):
        k.add((float((m.group(1) or m.group(2)).replace(",", ".")), "%"))
    return k


def imp_sayi(t):
    t = t.strip()
    m = re.match(r"(\d+(?:\.\d+)?)?\s*([¼½¾⅛⅜⅝⅞⅓⅔])?$", t)
    if not m or not (m.group(1) or m.group(2)):
        return None
    return float(m.group(1) or 0) + KESIR.get(m.group(2), 0)


CEVIR = [("cm", r"in\b|inch(?:es)?", 2.54), ("mm", r"in\b|inch(?:es)?", 25.4), ("m", r"yd\b|yards?", .9144), ("m", r"ft\b", .3048),
         ("g", r"oz\b", 28.35), ("kg", r"lb\b", .4536), ("ml", r"fl oz", 28.8)]
PAR = r"((?:\d+(?:\.\d+)?|[¼½¾⅛⅜⅝⅞⅓⅔])(?:[\d.¼½¾⅛⅜⅝⅞⅓⅔ ×x-]*[\d¼½¾⅛⅜⅝⅞⅓⅔])?)"


def cevirileri_denetle(yer, s):
    s = s.replace("–", "-")
    for u, i, k in CEVIR:
        for m in re.finditer(rf"{PAR}\s*{u}(?:\s+[a-z]+)?\s*[(/]\s*(?:about |around )?{PAR}\s*(?:{i})", s):
            a = [imp_sayi(x) for x in re.split(r"[×x-]", m.group(1))]
            b = [imp_sayi(x) for x in re.split(r"[×x-]", m.group(2))]
            if None in a or None in b or len(a) != len(b):
                continue
            for x, y in zip(a, b):
                if abs(y * k - x) > max(.1 * x, .17 * k if u != "mm" else 1.7):
                    hata(yer, f"çeviri yanlış: {m.group(0)!r}")
                    break
    for m in re.finditer(rf"({SAYI})(?:-({SAYI}))?\s*°C\s*[(/]\s*({SAYI})(?:-({SAYI}))?\s*°F", s):
        for c, f in ((m.group(1), m.group(3)), (m.group(2), m.group(4))):
            if c and f and abs(float(c) * 1.8 + 32 - float(f)) > 3:
                hata(yer, f"sıcaklık çevirisi yanlış: {m.group(0)!r}")


def hesapla(ifade):
    izin = (ast.Expression, ast.BinOp, ast.UnaryOp, ast.Compare, ast.Constant, ast.Add, ast.Sub, ast.Mult, ast.Div, ast.FloorDiv,
            ast.Mod, ast.USub, ast.Eq, ast.LtE, ast.GtE, ast.Lt, ast.Gt)
    a = ast.parse(ifade, mode="eval")
    if not isinstance(a.body, ast.Compare) or not all(isinstance(n, izin) for n in ast.walk(a)):
        raise ValueError("yalnız karşılaştırmalı aritmetik")
    e = ifade
    if "==" in e:
        s, t = e.split("==")
        return abs(eval(s, {"__builtins__": {}}) - eval(t, {"__builtins__": {}})) < .051
    return eval(compile(a, "h", "eval"), {"__builtins__": {}})


def kelime(s):
    return re.findall(r"\w+", kucuk(s))


def dersi_denetle(w, t, e, kategoriler, hesap):
    y = f"{w}/{t.get('id')}"
    for d, dil in ((t, "TR"), (e, "EN")):
        yy = f"{y} [{dil}]"
        if [k for k in ZORUNLU if k not in d]:
            hata(yy, f"eksik alan {[k for k in ZORUNLU if k not in d]}")
            return
        if set(d) - set(ZORUNLU):
            hata(yy, f"fazla alan {set(d) - set(ZORUNLU)}")
        if not (3 <= len(d["baslik"]) <= 42): hata(yy, "başlık boyu")
        if not (15 <= len(d["alt"]) <= 125): hata(yy, f"alt boyu {len(d['alt'])}")
        if not (4 <= len(d["malzemeler"]) <= 16): hata(yy, f"malzeme sayısı {len(d['malzemeler'])}")
        if any(not isinstance(m, str) or not 2 <= len(m) <= 190 for m in d["malzemeler"]): hata(yy, "malzeme maddesi biçimi")
        if not (5 <= len(d["adimlar"]) <= 12): hata(yy, f"adım sayısı {len(d['adimlar'])}")
        for i, a in enumerate(d["adimlar"], 1):
            if set(a) - {"baslik", "anlatim", "kontrol", "hedef"} or not {"baslik", "anlatim", "kontrol"} <= set(a):
                hata(yy, f"{i}. adım alanları {list(a)}"); return
            if not 3 <= len(a["baslik"]) <= 42: hata(yy, f"{i}. adım başlığı {len(a['baslik'])}")
            if not 60 <= len(a["anlatim"]) <= 690: hata(yy, f"{i}. adım anlatımı {len(a['anlatim'])}")
            if not 45 <= len(a["kontrol"]) <= 480: hata(yy, f"{i}. adım kontrolü {len(a['kontrol'])}")
            if "hedef" in a and not 2 <= len(a["hedef"]) <= 75: hata(yy, f"{i}. adım hedefi {len(a['hedef'])}")
            kosul = r"\w(sa|se)\b" if dil == "TR" else r"\bif\b|\bunless\b|\bwhere\b"
            if not re.search(kosul, kucuk(a["kontrol"]) if dil == "TR" else a["kontrol"].lower()): hata(yy, f"{i}. adım kontrolünde hata düzeltmesi yok")
        metin = " ".join([d["baslik"], d["alt"], *d["malzemeler"], *(" ".join(a.values()) for a in d["adimlar"])])
        for r, ne in YASAK + (YASAK_TR if dil == "TR" else YASAK_EN):
            m = re.search(r, metin if "ığş" in r else (kucuk(metin) if dil == "TR" else metin.lower()))
            if m: hata(yy, f"yasak ({ne}): {m.group(0)!r}")
        dl = kucuk if dil == "TR" else str.lower
        mal = dl(" | ".join(d["malzemeler"]))
        adim = [dl(a["baslik"] + ". " + a["anlatim"]) for a in d["adimlar"]]
        for ad, ta, tm, ea, em in SOZLUK:
            r, rm = (ta, tm) if dil == "TR" else (ea, em)
            m = next((m for x in adim if (m := re.search(r, x))), None)
            if m and not re.search(rm, mal): hata(yy, f"listede yok: {ad} ({m.group(0)!r})")
        for ad, ti, tk, ei, ek in RISK:
            r, rk = (ti, tk) if dil == "TR" else (ei, ek)
            izli = [x for x in adim if re.search(r, x)]
            if izli and not any(re.search(rk, x) for x in izli): hata(yy, f"güvenlik sözü yok: {ad}")
    for k in AYNI:
        if t[k] != e[k]: hata(y, f"TR ve EN farklı: {k}")
    if not re.fullmatch(r"[a-z0-9-]{3,30}", t["id"]): hata(y, "id biçimi")
    if t["seviye"] not in SEVIYE: hata(y, "seviye")
    if not (isinstance(t["sure_dk"], int) and 15 <= t["sure_dk"] <= 900 and t["sure_dk"] % 5 == 0): hata(y, f"süre {t['sure_dk']}")
    if not re.fullmatch(r"#[0-9A-F]{6}", t["renk"]): hata(y, "renk")
    if not t["kategori"] or set(t["kategori"]) - kategoriler: hata(y, f"kategori {t['kategori']}")
    if set(t["etiket"]) - ETIKET: hata(y, f"etiket {t['etiket']}")
    if "kultur" in t["etiket"] and not t["bolge"]: hata(y, "kultur etiketi bölgesiz")
    if bool(t["bolge"]) != bool(e["bolge"]): hata(y, "bölge bir dilde boş")
    if len(t["malzemeler"]) != len(e["malzemeler"]): hata(y, "malzeme sayısı TR ve EN'de farklı")
    if len(t["adimlar"]) != len(e["adimlar"]): hata(y, "adım sayısı TR ve EN'de farklı"); return
    for i, m in enumerate(e["malzemeler"], 1):
        if re.search(r"\d\s*(cm|g|kg|ml|m)\b", m) and not re.search(rf"[\d¼½¾⅛⅜⅝⅞⅓⅔]\s*{IMP}", m.lower()):
            hata(f"{y} [EN]", f"{i}. malzemede ikinci birim yok: {m[:60]}")
        cevirileri_denetle(f"{y} [EN] m{i}", m)
    for i, (m, n) in enumerate(zip(t["malzemeler"], e["malzemeler"]), 1):
        a, b = olculer(m, 0), olculer(n, 1)
        if a != b: hata(y, f"{i}. malzeme ölçüleri farklı: TR {sorted(a - b)} EN {sorted(b - a)}")
    for i, (a, b) in enumerate(zip(t["adimlar"], e["adimlar"]), 1):
        if ("hedef" in a) != ("hedef" in b): hata(y, f"{i}. adımda hedef bir dilde yok")
        for k in ("anlatim", "kontrol", "hedef"):
            p, q = olculer(a.get(k, ""), 0), olculer(b.get(k, ""), 1)
            if p != q: hata(y, f"{i}. adım {k} ölçüleri farklı: TR {sorted(p - q)} EN {sorted(q - p)}")
            cevirileri_denetle(f"{y} [EN] a{i}", b.get(k, ""))
        for x in re.findall(rf"{SAYI}\s*°C(?!\s*[(/])", b["anlatim"]):
            hata(f"{y} [EN]", f"{i}. adımda °F yok: {x}")
    tum = " ".join([*t["malzemeler"], *(" ".join(a.values()) for a in t["adimlar"])]).replace(",", ".")
    sayilar = {float(x) for x in re.findall(r"\d+(?:\.\d+)?", tum)}
    if w in {"orgu", "dikis", "mum-sabun", "deri", "kagit", "makrome", "dokuma"} and not hesap: hata(y, "hesap yok")
    for h in hesap or []:
        ifade = h.split(":")[-1].strip()
        try:
            if not hesapla(ifade): hata(y, f"hesap tutmuyor: {h}")
        except Exception as x:
            hata(y, f"hesap okunmadı: {h} ({x})"); continue
        ic = {float(x) for x in re.findall(r"\d+(?:\.\d+)?", ifade)}
        if ic and len([x for x in ic if x in sayilar or x < 10]) < max(1, len(ic) / 2): hata(y, f"hesaptaki sayılar derste yok: {h}")
    if w == "mum-sabun":
        for ad, r, ust in (("esans", r"(esans|koku)", .10),):
            for a in t["adimlar"]:
                m = re.search(rf"%\s*({SAYI})[^.]{{0,25}}{r}", kucuk(a["anlatim"]))
                if m and float(m.group(1).replace(",", ".")) > ust * 100: hata(y, "esans oranı %10 üstünde")
        if "sabun" in t["kategori"]:
            if not re.search(r"erit", kucuk(" ".join(t["malzemeler"]))): hata(y, "sabun hazır erit-dök bazdan değil")
        if "mum" in t["kategori"] and re.search(r"eritme kabı|benmari", kucuk(tum)):
            if not re.search(r"su dökme|su atma", kucuk(tum)): hata(y, "mum yangını uyarısı yok (su dökme)")


def main():
    mevcut = oku(WEB / "atolyeler.json")["atolyeler"]
    ek = oku(BURASI / "atolyeler-ek.json")["atolyeler"]
    kat = {a["id"]: {k["id"] for k in a["kategoriler"]} for a in mevcut + ek}
    if {a["id"] for a in mevcut} & {a["id"] for a in ek}: hata("atolyeler-ek", "var olan atölye id'si")
    ornek = next(a for a in mevcut if a["id"] == "mum-sabun")
    neler = {n["id"] for n in oku(WEB / "atolyeler.json")["ne"]}
    for a in ek:
        if set(a) != set(ornek): hata(f"ek/{a['id']}", f"alanlar farklı {set(a) ^ set(ornek)}")
        for h in ("hoca", "hoca_en"):
            if set(a[h]) != set(ornek[h]): hata(f"ek/{a['id']}", f"{h} alanları")
            for k, v in a[h].items():
                if not 0 < len(v) <= 600: hata(f"ek/{a['id']}", f"{h}.{k} {len(v)} karakter (sınır 600)")
        for k, n in (("ad", 40), ("kisa", 20), ("ad_en", 40), ("kisa_en", 20), ("aciklama", 80), ("aciklama_en", 80), ("foto_dugme", 60), ("foto_dugme_en", 60)):
            if not 0 < len(a[k]) <= n: hata(f"ek/{a['id']}", f"{k} {len(a[k])} karakter (sınır {n})")
        if any(set(k["ne"]) - neler for k in a["kategoriler"]): hata(f"ek/{a['id']}", "ne listesi")
        if a["durum"] != "kapali": hata(f"ek/{a['id']}", "durum kapali olmalı")
    hesaplar = oku(BURASI / "denetle-hesaplar.json") if (BURASI / "denetle-hesaplar.json").exists() else {}
    eski = [("eski", p) for p in oku(WEB / "projeler.json")["projeler"]]
    for f in sorted((WEB / "atolyeler").glob("*.json")):
        if not f.name.endswith(".en.json"): eski += [("eski", p) for p in oku(f)["projeler"]]
    hepsi, sayim = list(eski), {}
    for f in sorted(BURASI.glob("*.json")):
        if f.name.endswith(".en.json") or f.stem in {"atolyeler-ek", "denetle-hesaplar"}: continue
        w = f.stem
        if w not in kat: hata(f.name, "tanımsız atölye"); continue
        g = BURASI / f"{w}.en.json"
        if not g.exists(): hata(f.name, "EN dosyası yok"); continue
        T, E = oku(f), oku(g)
        if set(T) != {"surum", "not", "projeler"} or set(E) != set(T): hata(f.name, "üst alanlar")
        if [p["id"] for p in T["projeler"]] != [p["id"] for p in E["projeler"]]: hata(f.name, "id sırası TR ve EN'de farklı"); continue
        for t, e in zip(T["projeler"], E["projeler"]):
            dersi_denetle(w, t, e, kat[w], hesaplar.get(t["id"], []))
            hepsi.append((w, t))
        sayim[w] = len(T["projeler"])
    for k, n in collections.Counter(p["id"] for _, p in hepsi).items():
        if n > 1: hata(k, "id yineleniyor")
    # benzerlik: aynı başlık, aynı adım metni, 5 sözcüklük parçalarda yüksek ortaklık
    basliklar, adimlar, parca = {}, {}, []
    for w, p in hepsi:
        b = " ".join(sorted(set(kelime(p["baslik"]))))
        if w != "eski" and b in basliklar: hata(f"{w}/{p['id']}", f"başlık yineleniyor: {basliklar[b]}")
        basliklar.setdefault(b, p["id"])
        s = set()
        for a in p["adimlar"]:
            k = kelime(a["anlatim"])
            n = " ".join(k)
            if w != "eski" and n in adimlar and len(k) > 12: hata(f"{w}/{p['id']}", f"adım metni aynen {adimlar[n]} dersinde")
            adimlar.setdefault(n, p["id"])
            s |= {tuple(k[i:i + 5]) for i in range(len(k) - 4)}
        parca.append((w, p["id"], s))
    dizin = collections.defaultdict(list)
    for i, (_, _, s) in enumerate(parca):
        for x in s: dizin[x].append(i)
    ortak = collections.Counter()
    for l in dizin.values():
        if 1 < len(l) < 40:
            for a in range(len(l)):
                for b in range(a + 1, len(l)): ortak[l[a], l[b]] += 1
    for (a, b), n in ortak.items():
        o = n / max(1, min(len(parca[a][2]), len(parca[b][2])))
        if parca[b][0] == "eski": continue
        if o > .35: hata(f"{parca[b][0]}/{parca[b][1]}", f"çok benzer ({o:.0%}): {parca[a][1]}")
        elif o > .22: uyari(f"{parca[b][0]}/{parca[b][1]}", f"benzer ({o:.0%}): {parca[a][1]}")
    g = BURASI / "gorseller.csv"
    yeni = {p["id"] for w, p in hepsi if w != "eski"}
    if g.exists():
        s = list(csv.DictReader(g.open(encoding="utf-8")))
        if {r["id"] for r in s} != yeni: hata("gorseller.csv", f"derslerle eşleşmiyor: {sorted({r['id'] for r in s} ^ yeni)[:8]}")
        for r in s:
            if len(r["tarif"]) < 60: hata("gorseller.csv", f"{r['id']} tarifi kısa")
    elif yeni: hata("gorseller.csv", "yok")
    if "--sessiz" not in sys.argv:
        for x in UYARI: print("UYARI", x)
    for x in HATA: print("HATA", x)
    print("Dersler:", ", ".join(f"{k} {v}" for k, v in sayim.items()), "| toplam", sum(sayim.values()))
    print(f"{len(HATA)} hata, {len(UYARI)} uyarı")
    return 1 if HATA else 0


if __name__ == "__main__":
    sys.exit(main())
