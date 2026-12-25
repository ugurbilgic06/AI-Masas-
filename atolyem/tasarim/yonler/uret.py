# Tasarım yönü taslaklarını birleştirir: *.kaynak.html içindeki {{SVG}}, {{DURUM:renk}} yer tutucularını doldurur.
import pathlib, re, sys
kok = pathlib.Path(__file__).parent
svg = (kok / "ortak-svg.html").read_text()
def durum(renk):
    return f'''<div class="durum" style="color:{renk}"><span>9:41</span><span class="sag">
<svg width="18" height="12" viewBox="0 0 18 12" fill="currentColor"><rect x="0" y="8" width="3" height="4" rx="1"/><rect x="5" y="5.5" width="3" height="6.5" rx="1"/><rect x="10" y="3" width="3" height="9" rx="1"/><rect x="15" y="0" width="3" height="12" rx="1"/></svg>
<svg width="16" height="12" viewBox="0 0 16 12" fill="currentColor"><path d="M8 2.2c2.3 0 4.4.9 6 2.4l1.2-1.3A10.4 10.4 0 0 0 8 .4 10.4 10.4 0 0 0 .8 3.3L2 4.6a8.6 8.6 0 0 1 6-2.4z"/><path d="M8 5.6c1.4 0 2.6.5 3.6 1.4l1.2-1.3A7 7 0 0 0 8 3.8a7 7 0 0 0-4.8 1.9L4.4 7c1-.9 2.2-1.4 3.6-1.4z"/><path d="M8 9.2c.5 0 1 .2 1.3.5L8 11.2 6.7 9.7c.3-.3.8-.5 1.3-.5z"/></svg>
<svg width="27" height="13" viewBox="0 0 27 13"><rect x=".5" y=".5" width="23" height="12" rx="3.5" fill="none" stroke="currentColor" opacity=".4"/><rect x="2" y="2" width="20" height="9" rx="2" fill="currentColor"/><path d="M25 4.5v4c.8-.3 1.3-1.1 1.3-2s-.5-1.7-1.3-2z" fill="currentColor" opacity=".45"/></svg>
</span></div>'''
for kaynak in sorted(kok.glob("*.kaynak.html")):
    metin = kaynak.read_text().replace("{{SVG}}", svg)
    metin = re.sub(r"\{\{DURUM:([^}]+)\}\}", lambda m: durum(m.group(1)), metin)
    (kok / kaynak.name.replace(".kaynak", "")).write_text(metin)
    print("yazıldı", kaynak.name.replace(".kaynak", ""))
