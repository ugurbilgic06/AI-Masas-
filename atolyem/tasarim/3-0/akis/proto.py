# son/*.html ekranları + klip/out/web → akis/ (dokunarak gezilen tek sayfa)
import glob, json, os, re, shutil

K = os.path.dirname(os.path.abspath(__file__))
C = os.path.join(K, 'akis')
os.makedirs(os.path.join(C, 'g'), exist_ok=True)
os.makedirs(os.path.join(C, 'klip'), exist_ok=True)

# ad, dosya, başlık, grup, ürün rengi
EKRAN = [
    ('giris', 'birlesik-giris', 'İlk proje seçimi', 'İlk açılış'),
    ('onay', 'akis-onay', 'Onay', 'İlk açılış'),
    ('hazirlik', 'akis-hazirlik', 'Hazırlık', 'İlk açılış'),
    ('ders', 'birlesik-ders', 'Canlı ders', 'Ders'),
    ('goster', 'birlesik-goster', 'Göster', 'Ders'),
    ('kontrol', 'akis-kontrol', 'Adım tamam', 'Ders'),
    ('sonu', 'sonu-sahne', 'Ders sonu', 'Ders'),
    ('ana', 'hareket-yay', 'Ana sayfa', 'Uygulama'),
    ('atolye', 'birlesik-atolye', 'Atölyeler', 'Uygulama'),
    ('liste', 'akis-liste', 'Atölye listesi', 'Uygulama'),
    ('proje', 'birlesik-proje', 'Proje sayfası', 'Uygulama'),
    ('foto', 'birlesik-foto', 'Fotoğraftan yap', 'Uygulama'),
    ('projelerim', 'akis-projelerim', 'Projelerim', 'Uygulama'),
    ('abonelik', 'abonelik-kart', 'Abonelik', 'Uygulama'),
]


# Akışta tek örnek proje: Tığla fiyonk (katalogda 8 adım, ilk adım 32 zincir). Yalnız bu sayfada, tasarım dosyaları aynı kalır.
PROJE = ('Tığ işine ilk adım', 'Tığla fiyonk')
DEGIS = {
    'giris': [('Mantar figür', 'Mantar figürü')],
    'hazirlik': [PROJE],
    'ders': [PROJE, ('Adım 3 / 8', 'Adım 1 / 8'), ('>14<', '>30<'), ('/ 15 zincir', '/ 32 zincir')],
    'goster': [('Adım 3 / 8', 'Adım 1 / 8')],
    'kontrol': [PROJE, ('Adım 3 / 8', 'Adım 1 / 8'), ('Adım 4 / 8', 'Adım 2 / 8'), ('Adım 3 tamam', 'Adım 1 tamam'), ('>15<', '>32<')],
    'sonu': [('Minik çilek', 'Tığla fiyonk'), ('10 / 10 adım tamam', '8 / 8 adım tamam'), ('g/cilek.webp', 'g/fiyonk.webp'), ('Sapı dikerken', 'Orta bandı sararken')],
    'projelerim': [PROJE],
    'ana': [PROJE, ('Mantar figür', 'Mantar figürü')],
    'proje': [('arttırma', 'artırma')],
    'foto': [('arttırma', 'artırma')],
    'abonelik': [('<span>Hoca, yıllık</span> ile devam et', 'Yıllık planla devam et')],
}


def cevir(css):
    css = css.replace(':root', ':host')
    css = re.sub(r'(?<![\w.#\-])html(?=\s*[{,])', ':host', css)
    css = re.sub(r'(?<![\w.#\-])body(?=\s*[{,.:\[ >])', '.kok', css)
    return css


sablon, liste, yazi, gorsel, eksik = [], [], set(), set(), []
for ad, dosya, baslik, grup in EKRAN:
    yol = os.path.join(K, 'son', dosya + '.html')
    if not os.path.exists(yol):
        eksik.append(ad)
        continue
    h = open(yol, encoding='utf-8').read()
    for eski, yeni in DEGIS.get(ad, []):
        assert eski in h, (ad, eski)
        h = h.replace(eski, yeni)
    for u in re.findall(r'href=["\'](https://fonts\.googleapis\.com/[^"\']+)', h):
        yazi.add(u.replace('&amp;', '&'))
    for u in re.findall(r'\bg/([\w.\-]+)', h):
        gorsel.add(u)
    stil = ''.join(re.findall(r'<style[^>]*>(.*?)</style>', h, re.S))
    govde = re.search(r'<body[^>]*>(.*?)</body>', h, re.S)
    govde = govde.group(1) if govde else h[h.index('</style>') + 8:].replace('</html>', '')
    govde = re.sub(r'<style[^>]*>.*?</style>', '', govde, flags=re.S)
    sinif = re.search(r'<body[^>]*class=["\']([^"\']*)', h)
    sablon.append(f'<template id="e-{ad}"><style>{cevir(stil)}</style><div class="kok {sinif.group(1) if sinif else ""}">{govde}</div></template>')
    liste.append([ad, baslik, grup])

for u in gorsel:
    for kaynak in (os.path.join(K, 'g', u), os.path.join(K, '..', 'gorunus', 'g2', u)):
        if os.path.exists(kaynak):
            shutil.copy(kaynak, os.path.join(C, 'g', u))
            break
    else:
        print('GÖRSEL YOK', u)

klipler = []
for ad, urun, atolye, bilgi, renk, koyu in [
    ('orgu', 'Minik çilek', 'Örgü ve tığ', 'Orta · 50 dk', '#FFC0C7', '#3D101A'),
    ('nakis', 'Kasnakta çiçek buketi', 'Nakış', 'Başlangıç · 1 sa 30 dk', '#F6D3A8', '#3A2408'),
    ('boncuk', 'Papatya bileklik', 'Boncuk ve takı', 'Başlangıç · 45 dk', '#B9F3D9', '#0C2F27'),
    ('kil', 'Mantar figürü', 'Kil', 'Başlangıç · 40 dk', '#FFB49C', '#3B1508'),
]:
    v = os.path.join(K, 'klip', 'out', 'web', ad + '.mp4')
    if os.path.exists(v):
        shutil.copy(v, os.path.join(C, 'klip', ad + '.mp4'))
        shutil.copy(v[:-4] + '.jpg', os.path.join(C, 'klip', ad + '.jpg'))
        klipler.append(dict(ad=ad, urun=urun, atolye=atolye, bilgi=bilgi, renk=renk, koyu=koyu))

yazi_etiket = ''.join(f'<link rel="stylesheet" href="{u}">' for u in sorted(yazi))
kabuk = open(os.path.join(K, 'kabuk.html'), encoding='utf-8').read()
cikti = (kabuk.replace('<!--YAZI-->', yazi_etiket)
         .replace('<!--SABLON-->', '\n'.join(sablon))
         .replace('/*EKRANLAR*/[]', json.dumps(liste, ensure_ascii=False))
         .replace('/*KLIPLER*/[]', json.dumps(klipler, ensure_ascii=False)))
open(os.path.join(C, 'index.html'), 'w', encoding='utf-8').write(cikti)
print('ekran', len(liste), 'eksik', eksik, 'görsel', len(gorsel), 'klip', len(klipler), 'bayt', len(cikti))
