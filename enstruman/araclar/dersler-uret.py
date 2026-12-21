# Tam okul enstrümanlarının Çırak dersleri (web/dersler.json). Değiştirince yeniden çalıştır:
#   python3 enstruman/araclar/dersler-uret.py
# Perde konumları ve akor şekilleri akorttan hesaplanıp denetlenir: yanlış bir konum yazılırsa betik durur.
import json, pathlib, re

KOK = pathlib.Path(__file__).resolve().parent.parent
KATALOG = json.loads((KOK / "web" / "enstrumanlar.json").read_text(encoding="utf-8"))
ENST = {e["id"]: e for e in KATALOG["enstrumanlar"]}
HARF = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}
SOLFEJ = {"C": "Do", "D": "Re", "E": "Mi", "F": "Fa", "G": "Sol", "A": "La", "B": "Si"}


def midi(n):
    m = re.fullmatch(r"([A-G])(#|b)?(-?\d)", n)
    assert m, n
    return 12 * (int(m.group(3)) + 1) + HARF[m.group(1)] + {"#": 1, "b": -1, None: 0}[m.group(2)]


def tr(n):
    m = re.fullmatch(r"([A-G])(#|b)?(-?\d)?", n)
    return SOLFEJ[m.group(1)] + (m.group(2) or "")


def teller(enst):
    return ENST[enst]["akortlar"][0]["teller"]


def yer(enst, *konumlar):
    """yer("gitar", "C4@2:1", ...) -> 'Do: 2. tel 1. perde; ...' (tel 1 en ince). Akorttan denetlenir."""
    t = teller(enst)
    parca = []
    for k in konumlar:
        nota, tp = k.split("@")
        tel, perde = map(int, tp.split(":"))
        acik = t[len(t) - tel]
        assert midi(acik) + perde == midi(nota), f"{enst}: {k} tutmuyor ({acik}+{perde})"
        parca.append(f"{tr(nota)}: {tel}. tel {'boş' if perde == 0 else f'{perde}. perde'}")
    return "; ".join(parca)


def sap(enst, notalar, yerler):
    """Aynı nota iki telde çalınabiliyorsa dersin seçtiği yer (uygulamadaki sap resmi; yoksa eşiğe en yakın yer).
    yerler: {"D2": "3:5"} ya da notalarla aynı sırada liste ("-" seçilmemiş). "3:5" 3. tel 5. perde, "5:2:2" sonda parmak;
    bağlamada "alt:5" (yarım ses). Çıktı "tel sırası:yarım ses[:parmak]"; sıra akorttaki gibi 0'dan. Akorttan denetlenir."""
    t = teller(enst)
    n = notalar.split()
    liste = [yerler.get(x, "-") for x in n] if isinstance(yerler, dict) else yerler
    assert len(liste) == len(n), (enst, notalar)
    cikti = []
    for nota, k in zip(n, liste):
        if k == "-":
            cikti.append("-")
            continue
        tel, perde, *parmak = k.split(":")
        i = {"alt": 0, "orta": 1, "ust": 2}[tel] if not tel.isdigit() else len(t) - int(tel)
        assert midi(t[i]) + int(perde) == midi(nota), f"{enst}: {nota} {k} tutmuyor ({t[i]})"
        cikti.append(":".join([str(i), perde, *parmak]))
    assert any(x != "-" for x in cikti), (enst, notalar, "boş konum")
    return " ".join(cikti)


AKOR_ARALIK = {"": [0, 4, 7], "m": [0, 3, 7], "7": [0, 4, 7, 10], "m7": [0, 3, 7, 10], "maj7": [0, 4, 7, 11], "sus2": [0, 2, 7], "sus4": [0, 5, 7], "5": [0, 7]}


def akor_sinif(ad):
    m = re.fullmatch(r"([A-G])(#|b)?(.*)", ad)
    kok = (HARF[m.group(1)] + {"#": 1, "b": -1, None: 0}[m.group(2)]) % 12
    return kok, {(kok + a) % 12 for a in AKOR_ARALIK[m.group(3)]}


# Akor şekilleri: perdeler kalın telden inceye (x = çalınmaz), parmak 1 işaret ... 4 serçe.
SEKIL = {
    "gitar": {"Em": ("022000", "023000"), "Am": ("x02210", "x02310"), "C": ("x32010", "x32010"), "G": ("320003", "210003"), "D": ("xx0232", "xx0132")},
    "ukulele": {"C": ("0003", "0003"), "Am": ("2000", "2000"), "F": ("2010", "2010"), "G": ("0232", "0132")},
}
# Piyanoda sol el akorları (Do pozisyonu).
PIYANO_AKOR = {"C": "C3 E3 G3", "G7": "B2 F3 G3", "F": "C3 F3 A3"}


def sekil_denetle():
    for enst, s in SEKIL.items():
        t = teller(enst)
        for ad, (perde, parmak) in s.items():
            kok, sinif = akor_sinif(ad)
            caldi = {(midi(t[i]) + int(p)) % 12 for i, p in enumerate(perde) if p != "x"}
            assert caldi <= sinif and kok in caldi and len(caldi) >= 3, f"{enst} {ad} şekli tutmuyor: {caldi} / {sinif}"
            assert len(perde) == len(t) == len(parmak)
    for ad, notalar in PIYANO_AKOR.items():
        kok, sinif = akor_sinif(ad)
        caldi = {midi(n) % 12 for n in notalar.split()}
        assert caldi <= sinif and kok in caldi, f"piyano {ad}"


sekil_denetle()


def sekilYaz(enst, ad):
    perde, parmak = SEKIL[enst][ad]
    t = teller(enst)
    adlar = {1: "işaret", 2: "orta", 3: "yüzük", 4: "serçe"}
    parca, bos, cal = [], [], []
    for i, (p, f) in enumerate(zip(perde, parmak)):
        tel = len(t) - i
        if p == "x":
            cal.append(tel)
        elif p == "0":
            bos.append(tel)
        else:
            parca.append(f"{adlar[int(f)]} parmak {tel}. tel {p}. perde")
    s = ", ".join(parca)
    if cal:
        s += f"; {', '.join(map(str, sorted(cal)))}. tel çalınmaz"
    return s


# ---------- adım yapıcıları ----------
def durus(cizim, baslik, anlatim, bak, kontrol, kurtarma, ipucu=None):
    """cizim: uygulamadaki duruş resminin adı (uygulama/src/tasarim/durus.ts)."""
    return {"tur": "durus", "cizim": cizim, "baslik": baslik, "anlatim": anlatim, "bak": bak, "kontrol": kontrol, "kurtarma": kurtarma, "ipucu": ipucu}


def akort(baslik, anlatim, kontrol, kurtarma, bak="Hangi burguyu çevirdiği ve teli çalarken mi çevirdiği.", ipucu=None):
    return {"tur": "akort", "baslik": baslik, "anlatim": anlatim, "bak": bak, "kontrol": kontrol, "kurtarma": kurtarma, "ipucu": ipucu, "hedef": {}}


def nota(baslik, notalar, anlatim, kontrol, kurtarma, tempo=60, sureler=None, yer=None, eslik=None, bak=None, ipucu=None, konum=None):
    n = notalar.split()
    for x in n:
        if x != "-":
            midi(x)
    if sureler:
        assert len(sureler.split()) == len(n), (baslik, len(sureler.split()), len(n))
    h = {"notalar": notalar, "tempo": tempo}
    if sureler:
        h["sureler"] = sureler
    if konum:
        assert len(konum.split()) == len(n), baslik
        h["konum"] = konum
    if yer:
        h["yer"] = yer
    if eslik:
        h["eslik"] = eslik
    return {"tur": "nota", "baslik": baslik, "anlatim": anlatim, "bak": bak, "kontrol": kontrol, "kurtarma": kurtarma, "ipucu": ipucu, "hedef": h}


def bul(baslik, notalar, anlatim, kontrol, kurtarma, yer=None, bak=None, ipucu=None, konum=None):
    for x in notalar.split():
        midi(x)
    h = {"notalar": notalar}
    if konum:
        assert len(konum.split()) == len(notalar.split()), baslik
        h["konum"] = konum
    if yer:
        h["yer"] = yer
    return {"tur": "bul", "baslik": baslik, "anlatim": anlatim, "bak": bak, "kontrol": kontrol, "kurtarma": kurtarma, "ipucu": ipucu, "hedef": h}


def akor(baslik, akorlar, anlatim, kontrol, kurtarma, olcu=4, vurus="A A A A", tempo=60, tekrar=2, yer=None, bak=None, ipucu=None):
    for a in akorlar.split():
        akor_sinif(a)
    h = {"akorlar": akorlar, "olcu": olcu, "vurus": vurus, "tempo": tempo, "tekrar": tekrar}
    if yer:
        h["yer"] = yer
    return {"tur": "akor", "baslik": baslik, "anlatim": anlatim, "bak": bak, "kontrol": kontrol, "kurtarma": kurtarma, "ipucu": ipucu, "hedef": h}


def resim(akorlar=None, notalar=None, konum=None, birlikte=False):
    """Ritim ve serbest alıştırmada ekrandaki resim (akor şekilleri ya da sapta notalar); ritimde örnek ses de bundan çalar.
    Birden çok nota her ölçüde sırayla, birlikte=True ise aynı anda çalınır."""
    assert bool(akorlar) != bool(notalar)
    for x in (akorlar or "").split():
        akor_sinif(x)
    for x in (notalar or "").split():
        midi(x)
    r = {"akorlar": akorlar, "notalar": notalar, "konum": konum, "birlikte": birlikte or None}
    return {k: v for k, v in r.items() if v}


def ritim(baslik, vurus, anlatim, kontrol, kurtarma, tempo=60, olcu=4, tel=None, bak=None, ipucu=None, resim=None):
    h = {"vurus": vurus, "tempo": tempo, "olcu": olcu}
    if tel:
        h["tel"] = tel
    if resim:
        h["resim"] = resim
    return {"tur": "ritim", "baslik": baslik, "anlatim": anlatim, "bak": bak, "kontrol": kontrol, "kurtarma": kurtarma, "ipucu": ipucu, "hedef": h}


def serbest(baslik, anlatim, kontrol, sure_sn=60, bak=None, ipucu=None, resim=None):
    h = {"sure_sn": sure_sn}
    if resim:
        h["resim"] = resim
    return {"tur": "serbest", "baslik": baslik, "anlatim": anlatim, "bak": bak, "kontrol": kontrol, "kurtarma": None, "ipucu": ipucu, "hedef": h}


def tekrarla(s, n):
    return " ".join([s] * n)


DERSLER = []
# Ekranda görünen ders metinlerinin İngilizcesi: araclar/dersler-en.json (Türkçe metin → İngilizce).
# Türkçe bir metni değiştirince ya da eklerken buraya da yaz; eksik kalan metin uygulamada Türkçe görünür ve betik sonunda listelenir.
# Hocanın ölçütü (kontrol) çevrilmez: hoca dersi Türkçe okur, öğrencinin dilinde konuşur.
EN = json.loads((KOK / "araclar" / "dersler-en.json").read_text(encoding="utf-8"))
EN_ALANLAR = ("baslik", "anlatim", "ipucu", "bak", "kurtarma")
EN_EKSIK, EN_KULLANILAN = [], set()


def ingilizce(metin):
    if not metin:
        return None
    if metin not in EN:
        EN_EKSIK.append(metin)
        return None
    EN_KULLANILAN.add(metin)
    return EN[metin]


def adim_en(a):
    c = {k: ingilizce(a.get(k)) for k in EN_ALANLAR}
    c["yer"] = ingilizce((a.get("hedef") or {}).get("yer"))
    return {k: v for k, v in c.items() if v} or None


def ders(enst, sira, baslik, en, alt, dk, adimlar):
    assert enst in ENST and ENST[enst]["katman"] == "tam", enst
    DERSLER.append({"id": f"{enst}-{sira}", "enstruman": enst, "seviye": "Çırak", "sira": sira, "baslik": baslik, "en": en, "alt": alt,
                    "alt_en": ingilizce(alt), "dk": dk,
                    "adimlar": [{k: v for k, v in {**a, "en": adim_en(a)}.items() if v is not None} for a in adimlar]})


ODE_1 = "E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 E4 D4 D4"
ODE_2 = "E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 D4 C4 C4"
ODE_S = "1 1 1 1 1 1 1 1 1 1 1 1 1.5 0.5 2"
TW_A = "C4 C4 G4 G4 A4 A4 G4 F4 F4 E4 E4 D4 D4 C4"
TW_B = "G4 G4 F4 F4 E4 E4 D4 G4 G4 F4 F4 E4 E4 D4"
TW_S = "1 1 1 1 1 1 2 1 1 1 1 1 1 2"
ODE_NOT = "Ezgi Beethoven'ın 9. Senfonisi'nden (kamu malı)."
TW_NOT = "Ezgi 18. yüzyıldan kalma bir Fransız halk şarkısı (kamu malı)."
DESEN = "A - A Y - Y A Y"

# =====================================================================
# GİTAR
# =====================================================================
ders("gitar", 1, "Gitarla tanış: tutuş ve boş teller", "Meet the guitar: posture and open strings", "Doğru oturuş, akort ve altı boş tel", 10, [
    durus("gitar-tutus", "Oturuş ve tutuş",
          "Sandalyenin önüne, sırtın dik otur. Gitarın belini sağ bacağına koy (klasik gitarda sol bacak da olur); gövde göğsüne yaslansın, sap hafif yukarı baksın. Sağ kolun gövdenin üstünden rahatça sarksın.",
          "Sırt dik mi; gitar gövdeye yaslı mı; sap yere paralel ya da hafif yukarıda mı; omuzlar kalkık mı.",
          "Kamerada sırt dik, gitar sabit, sap hafif yukarı; öğrenci elini çekince gitar kaymıyor.",
          "Gitar kayıyorsa sandalyeyi değiştir ya da ayağının altına bir kitap koy. Sap aşağı düşüyorsa gövdeyi biraz daha çapraz tut.",
          "Sırt dik, gitar göğsüne yaslı, sap hafif yukarı."),
    durus("pena", "Sağ el: pena ya da başparmak",
          "Penayı başparmakla işaret parmağının yan tarafı arasında tut; ucu yalnız 2-3 milimetre dışarıda kalsın. Pena yoksa başparmağınla çal. Hareket bilekten gelsin, bütün kol sallanmasın.",
          "Penanın ucu kısa mı; bilek gevşek mi; hareket dirsekten değil bilekten mi geliyor.",
          "Pena ucu kısa, bilek gevşek; pena telleri takılmadan geçiyor.",
          "Pena elden kayıyorsa biraz daha sıkı tut ama parmak uçların beyazlamasın. Tele takılıyorsa ucu daha az çıkar."),
    akort("Akort: standart akort",
          "Telefon her teli dinler. Kalın telden başla: teli çal, ekrandaki ibre ortaya gelene kadar burguyu yavaşça çevir. Burguyu çevirirken teli çalmayı sürdür.",
          "Telefon raporunda altı telin hepsi ±10 sent içinde.",
          "İbre ters yöne gidiyorsa burguyu öbür yöne çevir. Tel çok gergin geliyorsa dur: büyük olasılıkla bir üst sese çıkmışsın, teli gevşetip yeniden yaklaş."),
    nota("Altı boş tel", "E2 A2 D3 G3 B3 E4",
         "Kalın telden (6. tel) inceye doğru her teli metronomla bir kez çal: Mi, La, Re, Sol, Si, Mi. Telin adını içinden söylemek akılda kalmasını kolaylaştırır.",
         "Raporda altı nota da doğru sırada; zamanlama ortalaması 100 ms'nin altında.",
         "Komşu tel de çınlıyorsa vuruşu küçült: pena teli geçip bir sonraki telin üstünde dursun.",
         tempo=60, yer=yer("gitar", "E2@6:0", "A2@5:0", "D3@4:0", "G3@3:0", "B3@2:0", "E4@1:0"),
         bak="Pena tek teli mi geçiyor, komşu tele çarpıyor mu; sol el tellere değmiyor mu."),
    ritim("Metronomla düz vuruş", "A A A A",
          "6. teli (kalın Mi) metronomla birlikte her vuruşta bir kez aşağı çal. Dört ölçü boyunca hızlanma ya da yavaşlama olmasın; ayağınla tempoyu tutmak işe yarar.",
          "Raporda 16 vuruşun en az 14'ü zamanında (±80 ms).",
          "Hızlanıyorsan metronomun sesini aç ve içinden 'bir, iki, üç, dört' say.",
          tempo=60, olcu=4, tel="6. tel (Mi) boş", resim=resim(notalar="E2"), bak="Ayağıyla ya da başıyla tempo tutuyor mu; vuruş bilekten mi."),
])

ders("gitar", 2, "İlk akor: Mi minör (Em)", "First chord: E minor (Em)", "Sol el parmak uçları ve ilk akor", 12, [
    durus("sol-el", "Sol el: parmak uçları ve başparmak",
          "Sol el başparmağın sapın arkasında, aşağı yukarı orta parmağının hizasında dursun. Teli parmak ucuyla, perde telinin hemen gerisinden bas; tırnakların kısa olsun. Avucun sapa yapışmasın.",
          "Parmak uçları dik mi; avuç sapa yapışık mı; başparmak sapın üstünden taşıyor mu; bilek aşırı bükük mü.",
          "Kamerada parmak uçları dik, başparmak sapın arkasında, bilek rahat.",
          "Parmak yatıyorsa bileği biraz öne it. Tel boğuk çıkıyorsa parmağı perde teline yaklaştır."),
    nota("Akorun iki notası tek tek", "B2 E3",
         "Orta parmağını 5. telin 2. perdesine, yüzük parmağını 4. telin 2. perdesine koy. Önce 5. teli, sonra 4. teli ayrı ayrı çal; ikisi de net çınlasın.",
         "Raporda Si ve Mi doğru, net (boğuk ya da vızıltılı değil).",
         "Vızıltı varsa parmağı perde teline yaklaştırıp biraz daha bastır. Boğuksa parmak komşu tele değiyordur, parmağı dikleştir.",
         tempo=60, yer=yer("gitar", "B2@5:2", "E3@4:2"), konum=sap("gitar", "B2 E3", ["5:2:2", "4:2:3"]), bak="Orta parmak 5. telde, yüzük 4. telde mi; parmaklar perdenin gerisinde mi."),
    akor("Em: dört aşağı vuruş", "Em",
         "Parmakların yerindeyken altı telin hepsini yukarıdan aşağı tek hareketle çal. Her vuruşta bir kez aşağı; akor çınlamayı sürdürsün.",
         "Raporda Em tanındı ve altı tel de net; vuruşların en az %80'i zamanında.",
         "Bir tel boğuksa akoru tel tel çal, boğuk teli bul; o teli kapatan parmağı dikleştir.",
         olcu=4, vurus="A A A A", tempo=60, tekrar=4, yer=sekilYaz("gitar", "Em"), bak="Altı teli birden geçiyor mu; parmaklar akor boyunca yerinde kalıyor mu."),
    akor("Em: kaldır ve yeniden kur", "Em",
         "Akoru bir ölçü çal, parmaklarını kaldır, sonra iki parmağı birden aynı anda yerine koy ve yeniden çal. Hedef: her ölçünün başında akor hazır olsun.",
         "Raporda akor her ölçü başında yeniden kuruluyor; kurulma boşluğu 0,5 saniyenin altında, teller net.",
         "Parmaklar tek tek geliyorsa önce havada akor şeklini yap, sonra ikisini birden indir.",
         olcu=4, vurus="A A A A", tempo=60, tekrar=4, yer=sekilYaz("gitar", "Em")),
    serbest("Em ile kendi ritmin",
            "Em akorunu bir dakika boyunca istediğin gibi çal: yavaş, hızlı, yumuşak, güçlü. Tek bir akorla bile müzik yapılabildiğini duy.",
            "Öğrenci bir dakika durmadan çaldı; akor net.", resim=resim(akorlar="Em")),
])

ders("gitar", 3, "La minör (Am) ve ilk geçiş", "A minor (Am) and your first chord change", "Üç parmaklı akor ve Em'den Am'ye geçiş", 12, [
    akor("La minör (Am)", "Am",
         "La minörde üç parmak çalışır. 5. telden başlayarak aşağı çal; en kalın 6. teli çalma.",
         "Raporda Am tanındı; 1. tel net çınlıyor, 6. tel çalınmamış ya da çok zayıf.",
         "1. tel susuyorsa işaret parmağının kemerini yükselt. 6. tel çalıyorsa vuruşa 5. telden başla.",
         olcu=4, vurus="A A A A", tempo=60, tekrar=4, yer=sekilYaz("gitar", "Am"), bak="6. teli çalıyor mu; işaret parmağı 1. tele değip susturuyor mu."),
    akor("Em → Am: dört vuruşta bir", "Em Am",
         "Em'den Am'ye geçerken orta ve yüzük parmakları şeklini koruyup birer tel aşağı kayar, işaret parmağı eklenir. Dördüncü vuruşta yeni akora hazırlanmaya başla.",
         "Raporda iki akor da doğru; geçiş boşluğu 1 saniyenin altında.",
         "Geçiş gecikiyorsa her ölçünün son vuruşunu boş bırak ve o anı geçişe ayır; ya da tempoyu 50'ye indir.",
         olcu=4, vurus="A A A A", tempo=60, tekrar=4, bak="Geçişte parmaklar tek tek mi geliyor, şekil olarak mı; geçişte duraksama."),
    akor("Em → Am: iki vuruşta bir", "Em Am",
         "Aynı geçişi bu kez iki vuruşta bir yap. Parmakları tellerden fazla kaldırma; az hareket hızlı geçiş demek.",
         "Raporda geçişler zamanında (boşluk 0,5 saniyenin altında) ve akorlar net.",
         "Takılıyorsan önce dört vuruşa dön, iki temiz turdan sonra yeniden dene.",
         olcu=2, vurus="A A", tempo=60, tekrar=4),
    serbest("Em ve Am ile çal",
            "İki akoru istediğin sırayla ve ritimle çal; metronoma uy. Hüzünlü bir hava çıktığını fark et: iki akor da minör.",
            "Öğrenci iki akor arasında durmadan geçebildi.", resim=resim(akorlar="Em Am")),
])

ders("gitar", 4, "Do (C) ve Sol (G) majör", "C and G major", "İki majör akor ve ortak parmakla geçiş", 14, [
    akor("Do majör (C)", "C",
         "Do majör, La minörün akrabasıdır: işaret ve orta parmak aynı yerde kalır, yüzük parmağı 5. telin 3. perdesine gider. 5. telden başlayarak çal.",
         "Raporda C tanındı; 1. ve 3. teller net.",
         "3. tel susuyorsa orta parmak ona yaslanıyordur, orta parmağı dikleştir.",
         olcu=4, vurus="A A A A", tempo=60, tekrar=4, yer=sekilYaz("gitar", "C")),
    akor("Sol majör (G)", "G",
         "Sol majörde altı telin hepsi çalınır. Parmaklar sapın iki kenarına yayılır; önce kalın teldeki orta parmağı yerleştir.",
         "Raporda G tanındı; altı tel de net.",
         "5. tel boğuksa orta parmak ona değiyordur; orta parmağın ucunu dikleştir. 1. teldeki yüzük parmağı kayıyorsa bileği biraz öne al.",
         olcu=4, vurus="A A A A", tempo=60, tekrar=4, yer=sekilYaz("gitar", "G")),
    akor("Am → C geçişi", "Am C",
         "Bu geçişte yalnız yüzük parmağı hareket eder: 3. telden 5. telin 3. perdesine. Diğer iki parmak yerinden kalkmasın.",
         "Raporda iki akor da doğru; geçiş boşluğu 0,5 saniyenin altında.",
         "İşaret ve orta parmak kalkıyorsa onları bilerek tellere bastırılmış bırak, yalnız yüzük parmağını oynat.",
         olcu=4, vurus="A A A A", tempo=60, tekrar=4),
    akor("C → G geçişi", "C G",
         "C'den G'ye geçişte üç parmak birden yer değiştirir. Önce havada G şeklini kur, sonra hepsini birlikte indir.",
         "Raporda C ve G doğru; geçiş boşluğu 1 saniyenin altında.",
         "Geçiş yavaşsa yalnız geçişi çalış: C, kaldır, G; on kez, tempo olmadan.",
         olcu=4, vurus="A A A A", tempo=60, tekrar=4),
    akor("Dört akor: C G Am Em", "C G Am Em",
         "Şimdi bildiğin dört akoru sırayla çal; her akorda bir ölçü.",
         "Raporda dört akor da doğru; geçişlerin çoğu zamanında.",
         "Bir geçiş hep takılıyorsa o ikisini ayrıca çalış, sonra diziye dön.",
         olcu=4, vurus="A A A A", tempo=60, tekrar=2),
])

ders("gitar", 5, "Re majör (D) ve vuruş deseni", "D major and a strumming pattern", "Dördüncü akor ve aşağı-yukarı vuruş", 14, [
    akor("Re majör (D)", "D",
         "Re majörde yalnız dört ince tel çalınır. Üç parmak küçük bir üçgen oluşturur.",
         "Raporda D tanındı; 5. ve 6. teller çalınmamış.",
         "1. tel susuyorsa yüzük parmağı ona değiyordur; yüzük parmağını dikleştir. Kalın teller çalıyorsa vuruşa 4. telden başla.",
         olcu=4, vurus="A A A A", tempo=60, tekrar=4, yer=sekilYaz("gitar", "D")),
    ritim("Aşağı ve yukarı", "A Y A Y A Y A Y",
          "Kol bir sarkaç gibi hep hareket etsin: vuruşta aşağı, aradaki 've'de yukarı. Yukarı vuruşta yalnız ince üç dört teli geçmen yeter.",
          "Raporda vuruşların en az %80'i zamanında, aşağı ve yukarı vuruşlar eşit aralıklı.",
          "Yukarı vuruşlar erken geliyorsa içinden 'bir ve iki ve' say; kol hiç durmasın.",
          tempo=60, olcu=4, tel="Em akoru", resim=resim(akorlar="Em"), bak="Kol sürekli hareket ediyor mu; yukarı vuruşta bilek mi çalışıyor."),
    ritim("En çok kullanılan desen", DESEN,
          "Desen: aşağı, (boş), aşağı yukarı, (boş) yukarı, aşağı yukarı. Boş yerde de kol hareket eder ama telleri geçmez.",
          "Raporda desenin vuruşlarının en az %80'i zamanında ve tempo sabit.",
          "Desen karışıyorsa önce yalnız aşağı vuruşları çal, sonra yukarıları ekle.",
          tempo=70, olcu=4, tel="Em akoru", resim=resim(akorlar="Em")),
    akor("G D Em C desenle", "G D Em C",
         "Bu dört akorluk dizi sayısız popüler şarkının iskeletidir. Her akorda bir ölçü desen çal.",
         "Raporda dört akor doğru; desen çoğunlukla korunuyor.",
         "Geçişte desen bozuluyorsa her ölçünün son yukarı vuruşunu boş tel olarak bırak ve o anda akoru değiştir.",
         olcu=4, vurus=DESEN, tempo=70, tekrar=2),
    serbest("Dizi senin", "G, D, Em ve C'yi istediğin sırayla ve desenle çal; bir sıralamayı seç ve iki dakika sürdür.", "Öğrenci desenle birlikte akor değiştirebiliyor.", sure_sn=120, resim=resim(akorlar="G D Em C")),
])

ders("gitar", 6, "İlk ezgi: Neşeye Övgü", "First melody: Ode to Joy", "Tek notayla ezgi çalmak", 12, [
    nota("Ezginin beş notası", "C4 D4 E4 F4 G4",
         "Ezginin beş notasını tanı: Do ve Re 2. telde; Mi, Fa ve Sol 1. telde. Her notayı yavaşça çal ve sesini dinle.",
         "Raporda beş nota da doğru ve net.",
         "Nota yarım ses yanlışsa perdeyi say: 1. perde gövdeden en uzak perdedir (burguya en yakın).",
         tempo=60, yer=yer("gitar", "C4@2:1", "D4@2:3", "E4@1:0", "F4@1:1", "G4@1:3")),
    nota("İlk cümle", ODE_1, f"{ODE_NOT} Metronomla yavaş çal; doğru nota hızdan önemli.",
         "Raporda 15 notanın en az 13'ü doğru, zamanlama düzenli.",
         "Bir yerde takılıyorsan o iki notayı beş kez tekrarla, sonra cümleye dön.", tempo=60, sureler=ODE_S),
    nota("İkinci cümle", ODE_2, "İkinci cümle birinciye çok benzer; yalnız sonu Do'da biter.",
         "Raporda 15 notanın en az 13'ü doğru.", "Sonu karışıyorsa son dört notayı ayrıca çalış: Mi Re Do Do.", tempo=60, sureler=ODE_S),
    nota("Tamamı, biraz daha hızlı", f"{ODE_1} {ODE_2}", "İki cümleyi arka arkaya, tempo 80'de çal.",
         "Raporda 30 notanın en az 26'sı doğru, tempo sabit.", "Hızda hata artıyorsa 70'e in; iki temiz turdan sonra 80'e çık.",
         tempo=80, sureler=f"{ODE_S} {ODE_S}"),
    serbest("Kendi ezgin", "Bu beş notayla kendi kısa ezgini uydur ve çal. Ezginin Do'da bitmesi kulağa 'bitti' hissi verir.", "Öğrenci kendi ezgisini çaldı.", resim=resim(notalar="C4 D4 E4 F4 G4")),
])

# =====================================================================
# BAS GİTAR
# =====================================================================
ders("bas-gitar", 1, "Bas gitarla tanış: tutuş ve boş teller", "Meet the bass: posture and open strings", "Tutuş, iki parmakla çalma ve akort", 10, [
    durus("bas-tutus", "Tutuş ve askı",
          "Oturuyorsan basın belini sağ bacağına koy, sap hafif yukarı baksın. Ayaktaysan askıyı gövde belinin hizasında kalacak gibi ayarla. Sağ el başparmağın manyetiğin ya da en kalın telin üstünde dinlensin.",
          "Sap yukarı mı; bas kayıyor mu; sağ başparmak bir yere dayalı mı.",
          "Bas sabit, sap hafif yukarı, sağ başparmak dayalı.",
          "Bas öne düşüyorsa askıyı kısalt ya da oturarak çalış."),
    durus("bas-iki-parmak", "Sağ el: iki parmakla çalma",
          "İşaret ve orta parmaklarını sırayla kullan: işaret, orta, işaret, orta. Teli yukarı çekme; parmak teli geçip bir üstteki telin üstünde dursun.",
          "Parmaklar sırayla mı çalışıyor; hep aynı parmakla mı çalıyor; teli yukarı mı çekiyor.",
          "Kamerada işaret ve orta parmak sırayla çalışıyor, parmak bir sonraki tele dayanıyor.",
          "Hep aynı parmak çalıyorsa çok yavaş başla ve sesli say: 'bir' işaret, 'iki' orta."),
    akort("Akort: Mi La Re Sol",
          "Telefon her teli dinler. Kalın telden başla: teli çal, ibre ortaya gelene kadar burguyu yavaşça çevir. Bas telleri kalın olduğundan ses biraz geç oturur; teli çaldıktan sonra bir saniye bekle.",
          "Telefon raporunda dört tel de ±10 sent içinde.",
          "İbre kararsızsa teli daha yumuşak çal ve sapın ortasına yakın bir yerden çek."),
    nota("Dört boş tel", "E1 A1 D2 G2",
         "Kalın telden inceye her teli metronomla bir kez çal: Mi, La, Re, Sol. Gitarın dört kalın teliyle aynı adlar, bir oktav pes.",
         "Raporda dört nota doğru sırada ve zamanında.",
         "Çalmadığın teller de uğulduyorsa sol elinin parmaklarını hafifçe tellerin üstüne koyarak sustur.",
         tempo=60, yer=yer("bas-gitar", "E1@4:0", "A1@3:0", "D2@2:0", "G2@1:0")),
    ritim("Mi telinde düz dörtlük", "V V V V",
          "Kalın Mi telini metronomla her vuruşta bir kez çal; işaret ve orta parmak sırayla. Notalar birbirine eşit uzunlukta olsun.",
          "Raporda 16 vuruşun en az 14'ü zamanında (±60 ms).",
          "Hızlanıyorsan metronomun sesini aç; her vuruşu metronomun tıkıyla aynı anda duymaya çalış.",
          tempo=70, olcu=4, tel="4. tel (Mi) boş, işaret ve orta parmak sırayla", resim=resim(notalar="E1")),
])

ders("bas-gitar", 2, "Sol el: parmak başına bir perde", "Fretting hand: one finger per fret", "Kromatik alıştırma ve sol el düzeni", 12, [
    durus("bas-dort-perde", "Bir parmak, bir perde",
          "Sol elin dört parmağı yan yana dört perdeyi tutar: işaret 1., orta 2., yüzük 3., serçe 4. perde. Başparmak sapın arkasında, orta parmağın hizasında; parmak uçları perde telinin hemen gerisinde.",
          "Dört parmak dört perdeye yayılabiliyor mu; başparmak sapın üstünden taşıyor mu; parmaklar dik mi.",
          "Kamerada dört parmak dört ayrı perdenin üstünde, başparmak arkada.",
          "Serçe parmak uzanmıyorsa ilk haftalarda 5-8. perdeler arasında çalış: orada perdeler daha dar."),
    nota("Mi telinde kromatik", "E1 F1 F#1 G1 G#1",
         "Mi telinde boş, sonra 1-2-3-4. perdeler: her perdede kendi parmağı. Bir sonraki parmağı koyunca öncekini kaldırma.",
         "Raporda beş nota doğru ve eşit aralıklı.", "Vızıltı varsa parmak perde teline uzak; biraz ileri al.",
         tempo=60, yer=yer("bas-gitar", "E1@4:0", "F1@4:1", "F#1@4:2", "G1@4:3", "G#1@4:4")),
    nota("La telinde kromatik", "A1 A#1 B1 C2 C#2", "Aynı düzen La telinde.",
         "Raporda beş nota doğru.", "Komşu Mi teli de uğulduyorsa sağ el başparmağını Mi telinin üstüne koy.",
         tempo=60, yer=yer("bas-gitar", "A1@3:0", "A#1@3:1", "B1@3:2", "C2@3:3", "C#2@3:4")),
    nota("Dört telde kromatik", "E1 F1 F#1 G1 G#1 A1 A#1 B1 C2 C#2 D2 D#2 E2 F2 F#2 G2 G#2 A2 A#2 B2",
         "Dört telde de boş, 1, 2, 3, 4: yirmi nota. Sağ elde işaret-orta sırasını bozma.",
         "Raporda 20 notanın en az 17'si doğru ve tempo sabit.",
         "Tel değiştirirken gecikiyorsan yalnız geçiş anını çalış: 4. perde, sonraki telin boşu.", tempo=70),
])

ders("bas-gitar", 3, "Kök notalarla şarkı iskeleti", "Root notes: the skeleton of a song", "Dört akor dizisinin bas notaları", 12, [
    nota("Dört kök nota", "G1 D2 E1 C2",
         "Gitarın G, D, Em ve C akorlarının bas notaları: Sol, Re, Mi, Do. Önce yerlerini tek tek bul ve çal.",
         "Raporda dört nota doğru.", "Do'yu bulamıyorsan: La telinde 3. perde, yüzük parmağı.",
         tempo=60, yer=yer("bas-gitar", "G1@4:3", "D2@2:0", "E1@4:0", "C2@3:3")),
    nota("Ölçü başına bir nota", "G1 D2 E1 C2",
         "Her notayı bir ölçü (dört vuruş) boyunca çınlat; bir sonraki ölçünün başında yenisine geç.",
         "Raporda dört nota doğru ve ölçü başlarında zamanında.", "Nota erken kesiliyorsa sol el parmağını ölçü bitene kadar kaldırma.",
         tempo=70, sureler="4 4 4 4"),
    nota("Dörtlüklerle kök notalar", " ".join(tekrarla(n, 4) for n in ["G1", "D2", "E1", "C2"]),
         "Şimdi her ölçüde aynı notayı dört kez çal. Grubun davulcusuyla birlikte yürüyen bas budur.",
         "Raporda 16 notanın en az 14'ü doğru ve zamanında.", "Geçişte gecikiyorsan dördüncü vuruşta sol eli bir sonraki notaya hazırla.",
         tempo=70),
    nota("Sekizliklerle kök notalar", " ".join(tekrarla(n, 8) for n in ["G1", "D2", "E1", "C2"]),
         "Her vuruşta iki nota: 'bir ve iki ve'. Rock baslarının temel kalıbı.",
         "Raporda notaların en az %85'i doğru, sekizlikler eşit aralıklı.", "Sekizlikler düzensizse tempoyu 60'a indir.",
         tempo=70, sureler=" ".join(["0.5"] * 32)),
])

ders("bas-gitar", 4, "Kök ve beşli", "Root and fifth", "En çok kullanılan bas kalıbı", 12, [
    nota("Beşli aralığı", "A1 E2",
         "Beşli, kök notanın bir tel incesinde iki perde ileridedir. La telinin boşu ile Re telinin 2. perdesini çal.",
         "Raporda iki nota doğru.", "Beşli yanlış çıkıyorsa tel atlamış olabilirsin; kökün hemen yanındaki tel.",
         tempo=60, yer=yer("bas-gitar", "A1@3:0", "E2@2:2")),
    nota("La ve Re'de kök-beşli", "A1 E2 A1 E2 D2 A2 D2 A2", "Kök, beşli, kök, beşli; sonra aynı kalıp Re'de.",
         "Raporda sekiz notanın en az yedisi doğru.", "Re'deki beşli: Sol telinin 2. perdesi.", tempo=70,
         yer=yer("bas-gitar", "D2@2:0", "A2@1:2")),
    nota("Sol ve Do'da kök-beşli", "G1 D2 G1 D2 C2 G2 C2 G2", "Aynı kalıp perdeli köklerle: el şekli aynı kalır, sadece yer değişir.",
         "Raporda sekiz notanın en az yedisi doğru.", "Kök ile beşlinin el şeklini koru: bir tel ince, iki perde ileri.", tempo=70,
         yer=yer("bas-gitar", "G1@4:3", "D2@3:5", "C2@3:3", "G2@2:5"),
         konum=sap("bas-gitar", "G1 D2 G1 D2 C2 G2 C2 G2", {"D2": "3:5", "G2": "2:5"})),
    nota("Dört akorda kök-beşli", "G1 D2 G1 D2 D2 A2 D2 A2 E1 B1 E1 B1 C2 G2 C2 G2",
         "G, D, Em ve C akorlarının altında kök-beşli. Gitarcı bu diziyi çalarken sen bunu çalarsın.",
         "Raporda 16 notanın en az 14'ü doğru, tempo sabit.", "Takılan geçişi ayrıca çalış, sonra diziye dön.", tempo=70,
         yer=yer("bas-gitar", "E1@4:0", "B1@3:2"),
         # Sol'un ve Do'nun beşlisi perdeli kalıpla (önceki adım); Re kök olarak boş tel.
         konum=sap("bas-gitar", "G1 D2 G1 D2 D2 A2 D2 A2 E1 B1 E1 B1 C2 G2 C2 G2", "- 3:5 - 3:5 - - - - - - - - - 2:5 - 2:5".split())),
])

ders("bas-gitar", 5, "Sekizlikler ve sabit tempo", "Eighth notes and steady time", "Metronomla güçlü bir ritim duygusu", 10, [
    ritim("Mi telinde sekizlik", "V V V V V V V V",
          "Her vuruşta iki nota, işaret-orta sırayla. Notalar eşit uzunlukta ve eşit güçte olsun.",
          "Raporda sekizliklerin en az %85'i zamanında (±50 ms).", "Bir parmak daha güçlü çalıyorsa yavaşla ve iki parmağın sesini eşitle.",
          tempo=70, olcu=4, tel="4. tel (Mi) boş", resim=resim(notalar="E1")),
    ritim("Tempo 90", "V V V V V V V V", "Aynı alıştırma, tempo 90. Omuz ve bilek gevşek kalsın.",
          "Raporda sekizliklerin en az %80'i zamanında.", "Kasılıyorsan 80'e in.", tempo=90, olcu=4, tel="4. tel (Mi) boş", resim=resim(notalar="E1")),
    nota("Sekizlikle dört akor", " ".join(tekrarla(n, 8) for n in ["A1", "F1", "C2", "G1"]),
         "La, Fa, Do, Sol: her birinde bir ölçü sekizlik. Sol eli bir sonraki notaya son sekizlikte hazırla.",
         "Raporda notaların en az %85'i doğru ve zamanında.", "Fa: Mi telinin 1. perdesi, işaret parmağı.",
         tempo=80, sureler=" ".join(["0.5"] * 32), yer=yer("bas-gitar", "A1@3:0", "F1@4:1", "C2@3:3", "G1@4:3")),
    serbest("Kendi bas çizgin", "Bildiğin kök notalarla metronom eşliğinde kendi bas çizgini çal; kök-beşli ve sekizlikleri karıştır.", "Öğrenci tempoyu koruyarak kendi çizgisini çaldı.", sure_sn=90, resim=resim(notalar="E1 F1 G1 A1 C2 D2")),
])

ders("bas-gitar", 6, "Do majör dizisi ve ilk yürüyüş", "C major scale and a first walking line", "Dizi ve basit bas yürüyüşü", 12, [
    nota("Do majör dizisi: çıkış", "C2 D2 E2 F2 G2 A2 B2 C3", "Do'dan Do'ya sekiz nota. Boş telleri kullan, el sapın başında kalsın.",
         "Raporda sekiz nota doğru.", "Si'de serçe parmak zorlanıyorsa yüzük ve serçeyi birlikte bastır.", tempo=60,
         yer=yer("bas-gitar", "C2@3:3", "D2@2:0", "E2@2:2", "F2@2:3", "G2@1:0", "A2@1:2", "B2@1:4", "C3@1:5")),
    nota("İniş", "C3 B2 A2 G2 F2 E2 D2 C2", "Aynı dizi yukarıdan aşağı.", "Raporda sekiz nota doğru.", "İnişte notalar kısalıyorsa her notayı bir sonraki çalınana dek bastılı tut.", tempo=60),
    nota("İlk yürüyüş", "C2 E2 G2 E2 F2 A2 C3 A2 G1 B1 D2 B1 C2 C2 C2 C2",
         "Do, Fa, Sol ve yine Do akorlarının notaları üzerinde yürüyen bir çizgi: her ölçüde akorun notaları.",
         "Raporda 16 notanın en az 14'ü doğru ve tempo sabit.", "Üçüncü ölçüde Sol Mi telinde (3. perde), Si La telinde (2. perde).", tempo=70,
         yer=yer("bas-gitar", "G1@4:3", "B1@3:2")),
])

# =====================================================================
# PİYANO / KLAVYE
# =====================================================================
ders("piyano", 1, "Klavyeyle tanış: Do'yu bul", "Meet the keyboard: find C", "Oturuş, el şekli, parmak numaraları ve beş nota", 10, [
    durus("piyano-oturus", "Oturuş ve el şekli",
          "Tabureyi dirseklerin tuşlarla aynı yükseklikte olacak gibi ayarla ve klavyenin ortasına otur. Elini dizinin üstüne koyup gevşet, sonra o yuvarlak şekille tuşlara taşı: parmaklar kavisli, bilek düz.",
          "Omuzlar gevşek mi; bilek çok düşük ya da yüksek mi; parmaklar düz mü yatıyor.",
          "Kamerada bilek tuşlarla aynı hizada, parmaklar kavisli.",
          "Bilek düşüyorsa tabureyi yükselt; parmaklar düzse eline küçük bir top tutar gibi şekil ver."),
    durus("piyano-parmaklar", "Parmak numaraları",
          "Başparmak 1, işaret 2, orta 3, yüzük 4, serçe 5; iki elde de aynı. Hocan bir numara söyleyince o parmakla bir tuşa bas.",
          "Söylenen parmağı doğru oynatıyor mu.", "Öğrenci üç numarayı doğru parmakla bastı.",
          "Karışıyorsa parmak numaralarını elinin üstüne kalemle küçükçe yazabilirsin."),
    bul("Orta Do'yu bul", "C4",
        "Siyah tuşlar ikili ve üçlü gruplar hâlindedir. İkili grubun hemen solundaki beyaz tuş Do'dur. Klavyenin ortasındaki Do'yu bul ve sağ elinin başparmağıyla çal.",
        "Raporda orta Do (Do4) duyuldu.", "Telefon başka bir Do duyuyorsa bir oktav sağa ya da sola kay: klavyenin ortasına en yakın olanı seç.",
        yer="İki siyah tuşun hemen solundaki beyaz tuş, klavyenin ortasında"),
    nota("Üç Do", "C3 C4 C5", "Orta Do'nun bir aşağısındaki ve bir yukarısındaki Do'ları da bul; sırayla çal.",
         "Raporda üç Do da doğru oktavda.", "Bir Do'dan başlayıp beyaz tuşları say: sekizinci tuş yine Do'dur.", tempo=60),
    nota("Do'dan Sol'e beş parmak", "C4 D4 E4 F4 G4 F4 E4 D4 C4",
         "Sağ el: başparmak Do, işaret Re, orta Mi, yüzük Fa, serçe Sol. Her parmak kendi tuşunda; çık ve in.",
         "Raporda dokuz notanın en az sekizi doğru ve eşit aralıklı.", "Yüzük parmağı zayıf kalıyorsa o notayı birkaç kez tek başına bas.",
         tempo=60, yer="Sağ el: 1 Do, 2 Re, 3 Mi, 4 Fa, 5 Sol"),
])

ders("piyano", 2, "İlk ezgi: Neşeye Övgü", "First melody: Ode to Joy", "Sağ elle beş parmak pozisyonunda ezgi", 12, [
    nota("Isınma: Mi Fa Sol", "E4 F4 G4 G4 F4 E4", "Orta, yüzük ve serçe parmaklar: Mi Fa Sol, Sol Fa Mi.",
         "Raporda altı nota doğru.", "Serçe parmak çökmesin; ucunda dur.", tempo=60),
    nota("İlk cümle", ODE_1, f"{ODE_NOT} Eller Do pozisyonunda: başparmak Do'da.", "Raporda 15 notanın en az 13'ü doğru, zamanlama düzenli.",
         "Takıldığın yerdeki iki notayı beş kez tekrarla, sonra cümleye dön.", tempo=60, sureler=ODE_S),
    nota("İkinci cümle", ODE_2, "İkinci cümlenin sonu Do'da biter.", "Raporda 15 notanın en az 13'ü doğru.",
         "Sonu karışıyorsa son dört notayı ayrıca çalış.", tempo=60, sureler=ODE_S),
    nota("Tamamı", f"{ODE_1} {ODE_2}", "İki cümle arka arkaya, tempo 80.", "Raporda 30 notanın en az 26'sı doğru, tempo sabit.",
         "Hata artıyorsa 70'e in.", tempo=80, sureler=f"{ODE_S} {ODE_S}"),
])

ders("piyano", 3, "Sol el: beş parmak", "Left hand: five-finger position", "Sol el Do pozisyonu ve iki elin sırayla çalması", 10, [
    nota("Sol el Do pozisyonu", "C3 D3 E3 F3 G3",
         "Orta Do'nun bir aşağısındaki Do'ya sol elinin serçe parmağını koy: serçe Do, yüzük Re, orta Mi, işaret Fa, başparmak Sol.",
         "Raporda beş nota doğru ve doğru oktavda.", "Sol elde numaralar tersten gider: Do'yu 5 çalar.", tempo=60,
         yer="Sol el: 5 Do, 4 Re, 3 Mi, 2 Fa, 1 Sol"),
    nota("Geri dönüş", "G3 F3 E3 D3 C3", "Başparmaktan serçeye doğru in.", "Raporda beş nota doğru.", "Serçe parmak zayıfsa son notayı bilerek biraz daha güçlü bas.", tempo=60),
    nota("Sol elle ezgi", "E3 E3 F3 G3 G3 F3 E3 D3 C3 C3 D3 E3 E3 D3 D3",
         "Neşeye Övgü'nün ilk cümlesi, bu kez sol elle ve bir oktav pes.", "Raporda 15 notanın en az 13'ü doğru.", "Önce yavaş, tempo 50.",
         tempo=60, sureler=ODE_S),
    nota("İki el sırayla", "C3 E3 G3 C4 E4 G4 E4 C4 G3 E3 C3",
         "Sol el Do, Mi, Sol (5-3-1), sağ el Do, Mi, Sol (1-3-5) ve geri. Ses bir elden ötekine kesintisiz geçsin.",
         "Raporda 11 notanın en az 10'u doğru ve eşit aralıklı.", "Eller arasında boşluk oluyorsa sağ eli önceden Do'nun üstünde hazır beklet.", tempo=60),
])

ders("piyano", 4, "İlk akorlar: Do, Sol7, Fa", "First chords: C, G7 and F", "Sol elde üç temel akor", 12, [
    akor("Do akoru (sol el)", "C", "Üç parmağı aynı anda bas: serçe Do, orta Mi, başparmak Sol. Üç ses aynı anda ve eşit güçte çıksın.",
         "Raporda C akoru; üç nota aynı anda (50 ms içinde).", "Bir nota geç geliyorsa parmakları tuşların üstüne önceden yerleştir ve birlikte bastır.",
         olcu=4, vurus="V", tempo=60, tekrar=4, yer=f"Sol el: 5 Do, 3 Mi, 1 Sol ({PIYANO_AKOR['C'].replace('C3', 'Do3').replace('E3', 'Mi3').replace('G3', 'Sol3')})"),
    akor("Sol7 akoru (sol el)", "G7", "Do akorundan Sol7'ye: serçe parmak bir tuş aşağı Si'ye, işaret parmağı Fa'ya iner, başparmak Sol'de kalır.",
         "Raporda Sol7 (Si, Fa, Sol) tanındı.", "Si'yi bulamıyorsan: Do'nun hemen solundaki beyaz tuş.", olcu=4, vurus="V", tempo=60, tekrar=4,
         yer="Sol el: 5 Si, 2 Fa, 1 Sol"),
    akor("Fa akoru (sol el)", "F", "Do akorundan Fa'ya: serçe Do'da kalır, işaret Fa'ya, başparmak La'ya geçer.", "Raporda Fa akoru (Do, Fa, La) tanındı.",
         "Başparmak La'ya uzanmakta zorlanıyorsa eli hafifçe sağa kaydır, serçe yine Do'da kalsın.", olcu=4, vurus="V", tempo=60, tekrar=4,
         yer="Sol el: 5 Do, 2 Fa, 1 La"),
    akor("Do → Sol7 → Do → Fa → Do", "C G7 C F C", "Beş akor, her birinde bir ölçü. Bu dizi binlerce şarkının eşliğidir.",
         "Raporda beş akor doğru; geçişler zamanında.", "Geçişte el kalkıyorsa yalnız değişen parmakları oynat.", olcu=4, vurus="V", tempo=60, tekrar=2),
])

ders("piyano", 5, "İki el: Parla Parla Küçük Yıldız", "Hands together: Twinkle, Twinkle", "Sağ elde ezgi, sol elde bas notaları", 12, [
    nota("Ezginin ilk bölümü (sağ el)", TW_A, f"{TW_NOT} La için serçe parmağını bir tuş sağa aç.",
         "Raporda 14 notanın en az 12'si doğru.", "La'dan sonra el kaymasın: serçe yeniden Sol'e döner.", tempo=70, sureler=TW_S),
    nota("Orta bölüm (sağ el)", TW_B, "Orta bölüm iki kez aynı cümle: Sol Sol Fa Fa Mi Mi Re.", "Raporda 14 notanın en az 12'si doğru.",
         "Re'de bitmesi doğru, ezgi orada nefes alıyor.", tempo=70, sureler=TW_S),
    nota("Sol el bas notaları", "C3 C3 F3 C3 F3 C3 G3 C3",
         "İlk bölümün altındaki bas: her iki vuruşta bir nota. Sol el ezgiyle aynı hızda ama yavaş adımlarla yürür.",
         "Raporda sekiz notanın en az yedisi doğru.", "Fa ve Sol için el Do pozisyonunda kalır: işaret Fa, başparmak Sol.", tempo=70, sureler="2 2 2 2 2 2 2 2"),
    nota("İki el birlikte", TW_A, "Sağ elde ezgi, sol elde bas notaları aynı anda. Çok yavaş başla: önemli olan iki elin aynı anda basması.",
         "Raporda ezgi notalarının en az %80'i doğru ve bas notaları ölçü başlarında.", "Eller karışıyorsa önce yalnız iki vuruşu çalış: ezginin ilk iki notası + bas Do.",
         tempo=60, sureler=TW_S, eslik="C3 C3 F3 C3 F3 C3 G3 C3"),
])

ders("piyano", 6, "Ezginin tamamı ve ses gücü", "The whole melody and dynamics", "Yumuşak ve güçlü çalmak", 12, [
    nota("Ezginin tamamı (sağ el)", f"{TW_A} {TW_B} {TW_A}", "Üç bölüm arka arkaya: baştaki bölüm sonda tekrar gelir.",
         "Raporda 42 notanın en az 37'si doğru, tempo sabit.", "Bölüm geçişlerinde durma; hata olsa da devam et.", tempo=70, sureler=f"{TW_S} {TW_S} {TW_S}"),
    nota("Yumuşak, sonra güçlü", f"{TW_A} {TW_A}",
         "İlk tur yumuşak (piyano), ikinci tur güçlü (forte). Güç parmaktan değil kolun ağırlığından gelsin; tuşa vurma, ağırlığını bırak.",
         "Raporda ikinci turun ses düzeyi belirgin biçimde yüksek (en az 6 dB) ve notalar doğru.",
         "Güçlü çalarken sertleşiyorsan omzunu gevşet; ses kolun ağırlığından gelmeli.", tempo=70, sureler=f"{TW_S} {TW_S}"),
    nota("İki elle tamamı", f"{TW_A} {TW_B} {TW_A}", "Sol el her bölümde bas notalarıyla eşlik etsin.",
         "Raporda ezginin en az %85'i doğru, bas notaları yerinde.", "Orta bölümün bası: Do Sol Do Sol / Do Sol Do Sol (iki vuruşta bir).",
         tempo=70, sureler=f"{TW_S} {TW_S} {TW_S}", eslik="C3 C3 F3 C3 F3 C3 G3 C3 C3 G3 C3 G3 C3 G3 C3 G3 C3 C3 F3 C3 F3 C3 G3 C3"),
])

# =====================================================================
# KEMAN
# =====================================================================
ders("keman", 1, "Kemanla tanış: tutuş ve yay", "Meet the violin: hold and bow", "Kemanın ve yayın tutuşu, akort, ilk uzun ses", 12, [
    durus("keman-tutus", "Kemanın tutuşu",
          "Kemanı sol omzuna koy; çenen çenelikte, sol tarafta dursun. Kafanı fazla eğmeden kemanı çenenle hafifçe tutabilmelisin. Sol el bileği düz kalsın, sap avucunun içine yapışmasın.",
          "Keman yere paralele yakın mı; omuz kalkık mı; kafa çok eğik mi; sol bilek bükülüp sapın altına yapışıyor mu.",
          "Öğrenci kemanı birkaç saniye eli olmadan çeneyle tutabiliyor; sol bilek düz.",
          "Keman kayıyorsa omuzluk kullan ya da omuzluğun yüksekliğini ayarla; omzu kaldırarak tutma."),
    durus("yay-tutus", "Yay tutuşu",
          "Başparmak bükülü, kurbağanın (yayın tutma yeri) yanında; serçe parmak yuvarlak, sopanın üstünde. Diğer parmaklar sopanın üstüne gevşekçe kıvrılır. Yayı sıkma.",
          "Başparmak bükük mü düz mü; serçe parmak sopanın üstünde dik mi; avuç sıkık mı.",
          "Kamerada başparmak bükük, serçe parmak yuvarlak, el gevşek.",
          "Başparmak düzleşiyorsa ucunu kurbağanın köşesine yerleştir ve hafifçe bük."),
    akort("Akort: Sol Re La Mi",
          "Önce La teliyle başla. Küçük ayarları kuyruktaki ince akort vidalarıyla yap; burguları yalnız çok bozuksa, içeri bastırarak ve yavaşça çevir.",
          "Telefon raporunda dört tel de ±10 sent içinde.",
          "Teli fazla germe, kopabilir: notaya hep pesten yukarı doğru yaklaş. İnce akort vidası sonuna geldiyse yarıya geri al ve burguyla ayarla.",
          bak="Burgu mu ince akort vidası mı çeviriyor; teli fazla germe riski."),
    nota("La telinde uzun yay", "A4 A4 A4 A4",
         "Yayı köprü ile klavyenin arasında, köprüye paralel çek. Dört vuruş aşağı yay, dört vuruş yukarı yay; ses baştan sona eşit kalsın.",
         "Raporda La4 kesintisiz, perde sabit (±15 sent) ve ses düzeyi dengeli.",
         "Gıcırdıyorsa yay köprüye çok yakın ya da çok bastırıyorsun; hışırdıyorsa basınç az. Yay eğri gidiyorsa ayna karşısında çalış.",
         tempo=60, sureler="4 4 4 4", bak="Yay köprüye paralel mi; yay köprü ile klavye arasında mı; dirsek yay boyunca açılıyor mu."),
])

ders("keman", 2, "Dört boş tel ve tel geçişi", "Four open strings and string crossing", "Kol yükseklikleri ve yay yönü", 10, [
    nota("Dört boş tel", "G3 D4 A4 E5", "Her tel için kol yüksekliği farklıdır: Sol telinde dirsek yüksek, Mi telinde alçak. Her teli dört vuruş çal.",
         "Raporda dört nota doğru; yan teller çok az çınlıyor.", "İki tel birden çalıyorsa kol yüksekliğini biraz değiştir.", tempo=60, sureler="4 4 4 4",
         bak="Tel değiştirirken dirsek yüksekliği değişiyor mu."),
    ritim("Aşağı-yukarı yay", "A Y A Y", "Her vuruşta yay yönü değişir: aşağı, yukarı. Yayın ortasını kullan, eşit uzunlukta.",
          "Raporda vuruşların en az %85'i zamanında ve sesler eşit uzunlukta.", "Yukarı yay kısa kalıyorsa yayın ortasından başla ve iki yönde aynı uzunluğu kullan.",
          tempo=60, olcu=4, tel="La teli boş", resim=resim(notalar="A4")),
    nota("Re ve La arasında geçiş", "D4 D4 A4 A4 D4 D4 A4 A4", "İki tel arasında yalnız dirseğin yüksekliği değişir; yay yönünü bozma.",
         "Raporda sekiz notanın en az yedisi doğru ve temiz.", "Geçişte iki tel birden çalıyorsa geçişi yayın yön değiştirdiği ana denk getir.", tempo=60),
    nota("Dört telde gezinti", "A4 A4 E5 E5 A4 A4 D4 D4 G3 G3 D4 D4 A4 A4", "La, Mi, La, Re, Sol, Re, La: her telde iki yay.",
         "Raporda notaların en az %85'i doğru.", "Sol teline inerken dirseği önceden yükselt.", tempo=70),
])

ders("keman", 3, "İlk parmaklar: La telinde 1-2-3", "First fingers on the A string", "Perdesiz klavyede notayı kulakla bulmak", 12, [
    bul("Si: birinci parmak", "B4",
        "Kemanda perde yok; parmağın yerini kulağın ve telefonun göstergesi bulur. İşaret parmağını La telinde eşiğe yakın koy, yayla çal ve ibre Si'nin ortasına gelene kadar parmağını kaydır.",
        "Raporda Si4 ±15 sent içinde.", "Çok pesse parmağı köprüye doğru, çok tizse eşiğe doğru kaydır. Başta bulduğun yere küçük bir bant yapıştırmak yardımcı olur.",
        yer="La teli, 1. parmak (işaret)"),
    bul("Do diyez: ikinci parmak", "C#5",
        "İkinci parmağı birinciden bir parmak arası ileri koy. Bu dizide ikinci ve üçüncü parmak birbirine yapışık durur.",
        "Raporda Do#5 ±15 sent içinde.", "Do natürel çıkıyorsa (pes) ikinci parmağı köprüye doğru it.", yer="La teli, 2. parmak (orta)"),
    bul("Re: üçüncü parmak", "D5", "Üçüncü parmak ikinciye yapışık, yarım ses yukarıda. Bu Re, yandaki boş Re telinin bir oktav tizidir: yerini bulunca ikisi dalgalanmadan birlikte çınlar.",
        "Raporda Re5 ±15 sent içinde.", "Doğru yerde komşu Re teli de hafifçe titreşir; bunu dinle.", yer="La teli, 3. parmak (yüzük)"),
    nota("La Si Do# Re ve geri", "A4 B4 C#5 D5 C#5 B4 A4", "Dört notayı çıkıp in; her notada parmak yerini korusun.",
         "Raporda notaların en az %80'i ±20 sent içinde.", "Bir nota sürekli pes ya da tizse yalnız o notayı telefonla yeniden bul.", tempo=60, sureler="1 1 1 1 1 1 2"),
])

ders("keman", 4, "Re majör dizisi", "D major scale", "İki telde aynı parmak düzeni", 12, [
    nota("Re telinde Re Mi Fa# Sol", "D4 E4 F#4 G4", "La telindeki parmak düzeninin aynısı Re telinde: 2 ve 3 yapışık.",
         "Raporda dört nota ±20 sent içinde.", "Fa# pes kalıyorsa ikinci parmağı üçüncüye yapıştır.", tempo=60, yer="Re teli: boş, 1, 2, 3 (2 ve 3 yapışık)"),
    nota("La telinde La Si Do# Re", "A4 B4 C#5 D5", "Şimdi La telinde aynı düzen.", "Raporda dört nota ±20 sent içinde.", "Geçen dersteki bandı kullan.", tempo=60),
    nota("Re majör dizisi", "D4 E4 F#4 G4 A4 B4 C#5 D5 C#5 B4 A4 G4 F#4 E4 D4", "Sekiz nota çık, yedi nota in. Sol'den La'ya geçerken tel değişir.",
         "Raporda 15 notanın en az 12'si ±20 sent içinde.", "Tel geçişinde parmak yerinden kayıyorsa geçişi ayrıca çalış: Sol, La, Sol, La.", tempo=60),
    nota("Her notada iki yay", " ".join(f"{n} {n}" for n in "D4 E4 F#4 G4 A4 B4 C#5 D5".split()), "Her notayı aşağı ve yukarı yayla iki kez çal.",
         "Raporda notaların en az %80'i doğru ve tempo sabit.", "İkinci yayda nota kayıyorsa parmağın basıncını koru.", tempo=70),
])

ders("keman", 5, "İlk ezgi: Parla Parla Küçük Yıldız", "First melody: Twinkle, Twinkle", "La majörde ezgi", 12, [
    bul("Mi telinde Fa diyez", "F#5", "Mi telinde birinci parmak: La telindeki Si'nin bir tel ötesindeki karşılığı.", "Raporda Fa#5 ±15 sent içinde.",
        "Fa natürel çıkıyorsa parmağı köprüye doğru kaydır.", yer="Mi teli, 1. parmak"),
    nota("İlk bölüm", "A4 A4 E5 E5 F#5 F#5 E5 D5 D5 C#5 C#5 B4 B4 A4", f"{TW_NOT} La telinden başla, Mi teline geç, sonra La teline dön.",
         "Raporda 14 notanın en az 12'si ±20 sent içinde.", "Mi teline geçişte yay iki teli birden çalıyorsa dirseği önceden indir.", tempo=60, sureler=TW_S),
    nota("Orta bölüm", "E5 E5 D5 D5 C#5 C#5 B4 E5 E5 D5 D5 C#5 C#5 B4", "Aynı cümle iki kez; Mi telinin boşu ile La telindeki üç parmak arasında gidip gel.",
         "Raporda 14 notanın en az 12'si doğru.", "Re'den Mi'ye her geçişte tel değişir; yayı tellerin arasında bekletme.", tempo=60, sureler=TW_S),
    nota("Tamamı", "A4 A4 E5 E5 F#5 F#5 E5 D5 D5 C#5 C#5 B4 B4 A4 E5 E5 D5 D5 C#5 C#5 B4 E5 E5 D5 D5 C#5 C#5 B4 A4 A4 E5 E5 F#5 F#5 E5 D5 D5 C#5 C#5 B4 B4 A4",
         "Üç bölüm arka arkaya.", "Raporda notaların en az %85'i doğru, tempo sabit.", "Yorgunluk olursa omzu ve çeneyi bir an gevşet, sonra devam et.",
         tempo=66, sureler=f"{TW_S} {TW_S} {TW_S}"),
])

ders("keman", 6, "Neşeye Övgü (Re majör)", "Ode to Joy in D major", "İki telde ezgi ve temiz ses", 12, [
    nota("İlk cümle", "F#4 F#4 G4 A4 A4 G4 F#4 E4 D4 D4 E4 F#4 F#4 E4 E4", f"{ODE_NOT} Re telinde başlar, La teline uğrar.",
         "Raporda 15 notanın en az 13'ü ±20 sent içinde.", "Sol'den La'ya geçişte üçüncü parmak kalkmadan yay La teline geçsin.", tempo=60, sureler=ODE_S),
    nota("İkinci cümle", "F#4 F#4 G4 A4 A4 G4 F#4 E4 D4 D4 E4 F#4 E4 D4 D4", "Sonu boş Re teline iner.", "Raporda 15 notanın en az 13'ü doğru.",
         "Son Re'yi tam yay uzunluğuyla çınlat.", tempo=60, sureler=ODE_S),
    nota("Tamamı", "F#4 F#4 G4 A4 A4 G4 F#4 E4 D4 D4 E4 F#4 F#4 E4 E4 F#4 F#4 G4 A4 A4 G4 F#4 E4 D4 D4 E4 F#4 E4 D4 D4",
         "İki cümle arka arkaya, tempo 72.", "Raporda notaların en az %85'i doğru, perde sapması ortalama 15 sentin altında.", "Perde kayıyorsa tempoyu 60'a indir.",
         tempo=72, sureler=f"{ODE_S} {ODE_S}"),
    serbest("Temiz ses", "Bildiğin bir ezgiyi seç ve yalnız güzel sese odaklanarak çal: yay köprüye paralel, ses eşit.", "Öğrenci ezgiyi temiz ve dengeli sesle çaldı.", resim=resim(notalar="D4 E4 F#4 G4 A4 B4 C#5 D5 E5 F#5")),
])

# =====================================================================
# UKULELE
# =====================================================================
ders("ukulele", 1, "Ukuleleyle tanış: tutuş ve akort", "Meet the ukulele: hold and tuning", "Tutuş, parmakla vuruş ve akort", 10, [
    durus("ukulele-tutus", "Tutuş",
          "Ukuleleyi göğsünün önünde, sağ ön kolunla gövdeye hafifçe bastırarak tut; sap hafif yukarı baksın. Sol el başparmağı sapın arkasında. Oturarak da ayakta da çalınır.",
          "Ukulele sabit mi; sap hafif yukarı mı; sol el sapı sıkıyor mu.", "Ukulele sağ kolla sabit, sol el serbestçe sapı tutuyor.",
          "Ukulele kayıyorsa sağ ön kolunla biraz daha bastır ya da askı kullan."),
    durus("ukulele-vurus", "Sağ el: işaret parmağıyla vuruş",
          "Aşağı vuruşu işaret parmağının tırnak tarafıyla, yukarı vuruşu parmak ucunun etli kısmıyla yap. Teller, sapın gövdeyle birleştiği yerin üstünde çalınır.",
          "Vuruş bilekten mi; parmak tellere takılıyor mu; nerede çalıyor.", "Kamerada vuruş bilekten ve sap-gövde birleşiminin üstünde.",
          "Ses sertse tırnağı daha az, parmağın etli kısmını daha çok kullan."),
    akort("Akort: Sol Do Mi La",
          "Ukulelenin en üstteki teli (Sol) en kalın değildir: bu tel inceltilmiştir ve buna tekrar giren akort denir. Telefon her teli dinler; üstten başla: Sol, Do, Mi, La.",
          "Telefon raporunda dört tel de ±10 sent içinde.",
          "Naylon teller yeni takıldıysa akort çabuk kaçar; birkaç gün her çalışmada yeniden akort et."),
    nota("Dört boş tel", "G4 C4 E4 A4", "Üstten alta her teli metronomla bir kez çal: Sol, Do, Mi, La.",
         "Raporda dört nota doğru sırada.", "Sol teli Do'dan daha tiz çıkar, bu doğru.", tempo=60, yer=yer("ukulele", "G4@4:0", "C4@3:0", "E4@2:0", "A4@1:0")),
    ritim("Boş tellerle düz vuruş", "A A A A", "Dört teli birlikte her vuruşta bir kez aşağı çal. Dört ölçü boyunca tempo sabit kalsın.",
          "Raporda 16 vuruşun en az 14'ü zamanında.", "Hızlanıyorsan metronomu aç ve içinden say.", tempo=70, olcu=4, tel="Dört boş tel birlikte", resim=resim(notalar="G4 C4 E4 A4", birlikte=True)),
])

ders("ukulele", 2, "İlk akor: Do (C)", "First chord: C", "Tek parmakla ilk akor", 10, [
    akor("Do majör (C)", "C", "Tek parmak yeter: yüzük parmağını 1. telin 3. perdesine koy, dört teli birlikte çal.",
         "Raporda C akoru; dört tel de net.", "1. tel boğuksa parmak ucunu dikleştir; 2. tel susuyorsa yüzük parmağı ona değiyordur.",
         olcu=4, vurus="A A A A", tempo=60, tekrar=4, yer=sekilYaz("ukulele", "C")),
    akor("Do: kaldır ve yeniden koy", "C", "Bir ölçü çal, parmağı kaldır, yeniden koy ve çal. Parmak her seferinde aynı yere düşsün.",
         "Raporda akor her ölçü başında net.", "Parmak yer bulamıyorsa önce perdeye bakarak koy, sonra bakmadan dene.", olcu=4, vurus="A A A A", tempo=60, tekrar=4),
    serbest("Do ile ritim oyunu", "Do akorunu farklı ritimlerle çal: yavaş, hızlı, bazen yukarı vuruş ekleyerek.", "Öğrenci bir dakika durmadan çaldı.", resim=resim(akorlar="C")),
])

ders("ukulele", 3, "La minör (Am) ve Fa (F)", "A minor and F", "İki yeni akor ve ortak parmak", 12, [
    akor("La minör (Am)", "Am", "Orta parmağını 4. telin (Sol) 2. perdesine koy.", "Raporda Am tanındı; dört tel net.",
         "Orta parmak 3. teli susturuyorsa parmağı dikleştir.", olcu=4, vurus="A A A A", tempo=60, tekrar=4, yer=sekilYaz("ukulele", "Am")),
    akor("C → Am", "C Am", "Do'dan La minöre: yüzük parmağını kaldır, orta parmağı koy.", "Raporda iki akor doğru, geçişler zamanında.",
         "Geçişte gecikiyorsan dördüncü vuruşta parmağı kaldırmaya başla.", olcu=4, vurus="A A A A", tempo=60, tekrar=4),
    akor("Fa (F)", "F", "La minörden Fa'ya geçerken orta parmak yerinde kalır, işaret parmağı 2. telin 1. perdesine eklenir.",
         "Raporda F tanındı; dört tel net.", "2. tel boğuksa işaret parmağını perde teline yaklaştır.", olcu=4, vurus="A A A A", tempo=60, tekrar=4,
         yer=sekilYaz("ukulele", "F")),
    akor("Am → F", "Am F", "Orta parmak hiç kalkmaz; yalnız işaret parmağı iner ve kalkar.", "Raporda iki akor doğru.", "Orta parmağı bilerek bastılı tut.", olcu=4, vurus="A A A A", tempo=60, tekrar=4),
    akor("C Am F", "C Am F", "Üç akor, her birinde bir ölçü.", "Raporda üç akor doğru, geçişler zamanında.", "Takılan geçişi ayrıca çalış.", olcu=4, vurus="A A A A", tempo=60, tekrar=2),
])

ders("ukulele", 4, "Sol (G) ve dört akor dizisi", "G and a four-chord progression", "Dördüncü akor ve sayısız şarkının dizisi", 14, [
    akor("Sol majör (G)", "G", "Üç parmak küçük bir üçgen yapar. Önce işaret, sonra orta, sonra yüzük parmağını koy.",
         "Raporda G tanındı; dört tel net.", "1. tel susuyorsa yüzük parmağı ona değiyordur.", olcu=4, vurus="A A A A", tempo=60, tekrar=4, yer=sekilYaz("ukulele", "G")),
    akor("F → G", "F G", "Fa'dan Sol'e geçiş en zorlusudur: üç parmak birden yer değiştirir. Havada şekli kurup birlikte indir.",
         "Raporda iki akor doğru, geçiş boşluğu 1 saniyenin altında.", "Yalnız geçişi tempo olmadan on kez çalış.", olcu=4, vurus="A A A A", tempo=60, tekrar=4),
    akor("C → G", "C G", "Do'dan Sol'e: yüzük parmağı 1. telden 2. tele kayar, iki parmak eklenir.", "Raporda iki akor doğru.", "Önce yüzük parmağını yerleştir, sonra diğerlerini.", olcu=4, vurus="A A A A", tempo=60, tekrar=4),
    akor("C Am F G", "C Am F G", "Bu dört akor dizisi sayısız şarkının eşliğidir. Her akorda bir ölçü.", "Raporda dört akor doğru, geçişler çoğunlukla zamanında.",
         "Bir geçiş takılıyorsa o ölçünün son vuruşunu boş bırak.", olcu=4, vurus="A A A A", tempo=60, tekrar=2),
])

ders("ukulele", 5, "Vuruş deseni", "Strumming pattern", "Aşağı-yukarı ve en çok kullanılan desen", 12, [
    ritim("Aşağı ve yukarı", "A Y A Y A Y A Y", "El bir sarkaç gibi hep hareket etsin: vuruşta aşağı, aradaki 've'de yukarı.",
          "Raporda vuruşların en az %80'i zamanında.", "Yukarı vuruşlar güçsüzse parmağın etli kısmıyla biraz daha bastır.", tempo=60, olcu=4, tel="C akoru", resim=resim(akorlar="C")),
    ritim("En çok kullanılan desen", DESEN, "Desen: aşağı, (boş), aşağı yukarı, (boş) yukarı, aşağı yukarı. Boş yerde el hareket eder ama telleri geçmez.",
          "Raporda desenin vuruşlarının en az %80'i zamanında.", "Önce sesli söyle: 'aşağı, aşağı-yukarı, yukarı-aşağı-yukarı'.", tempo=70, olcu=4, tel="C akoru", resim=resim(akorlar="C")),
    akor("C G Am F desenle", "C G Am F", "Dört akor, her birinde bir ölçü desen.", "Raporda dört akor doğru ve desen çoğunlukla korunuyor.",
         "Desen geçişte bozuluyorsa son yukarı vuruşu boş tellerle çal ve o anda akoru değiştir.", olcu=4, vurus=DESEN, tempo=70, tekrar=2),
    serbest("Dizi ve desen senin", "Bildiğin akorlarla kendi sıralamanı seç ve desenle iki dakika çal.", "Öğrenci desenle akor değiştirebiliyor.", sure_sn=120, resim=resim(akorlar="C Am F G")),
])

ders("ukulele", 6, "İlk ezgi: Parla Parla Küçük Yıldız", "First melody: Twinkle, Twinkle", "Tek notayla ezgi", 12, [
    nota("Altı nota", "C4 D4 E4 F4 G4 A4", "Ezginin notalarını tanı: Do ve Re 3. telde, Mi, Fa ve Sol 2. telde, La 1. telde.",
         "Raporda altı nota da doğru.", "Sol'ü 4. telin boşuyla da çalabilirsin; aynı nota.", tempo=60,
         yer=yer("ukulele", "C4@3:0", "D4@3:2", "E4@2:0", "F4@2:1", "G4@2:3", "A4@1:0")),
    nota("İlk bölüm", TW_A, TW_NOT, "Raporda 14 notanın en az 12'si doğru.", "La'dan Sol'e dönerken 2. telin 3. perdesini hatırla.", tempo=70, sureler=TW_S),
    nota("Orta bölüm", TW_B, "Aynı cümle iki kez; Re'de biter.", "Raporda 14 notanın en az 12'si doğru.", "Sol Sol Fa Fa: parmak 3. perdeden 1. perdeye iner.", tempo=70, sureler=TW_S),
    nota("Tamamı", f"{TW_A} {TW_B} {TW_A}", "Üç bölüm arka arkaya, tempo 80.", "Raporda notaların en az %85'i doğru, tempo sabit.", "Hata artıyorsa 70'e in.",
         tempo=80, sureler=f"{TW_S} {TW_S} {TW_S}"),
])

# =====================================================================
# BAĞLAMA (bozuk düzen; oktavsız değerlendirme; perde numarası yerine telefonla notayı bulma)
# =====================================================================
# Ezgi alt telde çalınır; orta teller alt tellerin beşli altıdır (Re3): oradaki Re Mi Fa Sol, boş alt telin La'sına çıkar.
# Orta teldeki Sol, üst telin boşuyla aynı ses olduğundan yeri ayrıca yazılır.
SOL_ORTADA = {"G3": "orta:5"}
BG_EZGI = "A3 A3 B3 C4 D4 C4 B3 A3 B3 C4 D4 C4 B3 A3"
BG_EZGI_CIFT = " ".join(f"{n} {n}" for n in BG_EZGI.split())
BG_ORTA = "D3 E3 F3 G3 F3 E3 D3"
BG_DIZI = "D3 E3 F3 G3 A3 B3 C4 B3 A3 G3 F3 E3 D3"
BG_HAVA_1 = "A3 B3 C4 D4 E4 D4 C4 B3 C4 D4 E4 D4 C4 B3 A3"
BG_HAVA_2 = "D4 C4 B3 C4 D4 E4 D4 C4 B3 C4 B3 A3 A3"
BG_NOT = "Bağlamada perdeler sık ve koma sesleri vardır; bu derslerde perde numarası yerine telefonun gösterdiği nota adıyla ilerliyoruz."
ders("baglama", 1, "Bağlamayla tanış: tutuş ve tezene", "Meet the bağlama: hold and plectrum", "Oturuş, tezene, bozuk düzen akordu", 10, [
    durus("baglama-tutus", "Oturuş ve tutuş",
          "Sandalyede dik otur. Sazın gövdesini sağ bacağının üstüne koy, sağ ön kolunla gövdenin üstünden hafifçe tut. Sap yukarı doğru açılı dursun; sol el sapı sıkmadan tutsun, parmaklar perdelere rahat uzanabilsin.",
          "Sırt dik mi; saz kayıyor mu; sap yukarı açılı mı; sol el sapı sıkıyor mu.",
          "Saz sağ kolla sabit, sap açılı, sol el serbest.",
          "Saz kayıyorsa bacak bacak üstüne atabilir ya da dizine kaymaz bir bez koyabilirsin."),
    durus("tezene", "Tezene tutuşu",
          "Tezeneyi başparmak ile işaret parmağının arasında tut; ucu kısa kalsın. Tezene hareketi bilekten gelsin, kol gevşek kalsın.",
          "Tezene ucu kısa mı; bilek gevşek mi; hareket kolun tamamından mı geliyor.",
          "Kamerada tezene ucu kısa, hareket bilekten.",
          "Tezene elden kaçıyorsa biraz daha sıkı tut; tellere takılıyorsa ucu kısalt."),
    akort("Akort: bozuk düzen (La Re Sol)",
          "Bu derslerde bozuk düzen (kara düzen) kullanıyoruz: alt teller La, orta teller Re, üst teller Sol. En pes grup orta tellerdir: La'dan aşağı inince gelen Re (La, Sol, Fa, Mi, Re). Bir gruptaki teller aynı nota olur (bam teli bir oktav pes).",
          "Telefon raporunda üç tel grubu da doğru notada (±10 sent).",
          "Burgu kayıyorsa içeri bastırarak çevir. Tel çok gergin geliyorsa dur. Orta teller alt tellerden daha tiz çıkıyorsa bir oktav fazla gerilmiş demektir: gevşet."),
    nota("Üç tel grubu", "A3 D3 G3", "Alt teller, orta teller ve üst teller: La, Re, Sol. Her grubu tezeneyle bir kez aşağı çal.",
         "Raporda üç nota doğru sırada.", "Yanlış grup çalıyorsa tezeneyle önce teli bul, sonra çal.", tempo=60, yer="Alt teller La, orta teller Re, üst teller Sol"),
    ritim("Alt tellerde düz tezene", "A A A A", "Alt telleri metronomla her vuruşta bir kez aşağı tezeneyle çal; dört ölçü boyunca tempo sabit.",
          "Raporda 16 vuruşun en az 14'ü zamanında.", "Hızlanıyorsan ayağınla tempo tut.", tempo=60, olcu=4, tel="Alt teller (La) boş", resim=resim(notalar="A3")),
])

ders("baglama", 2, "Aşağı-yukarı tezene", "Down-up plectrum strokes", "Tezenenin iki yönü ve ilk desen", 10, [
    ritim("Aşağı-yukarı", "A Y A Y", "Tezene aşağı inerken de yukarı çıkarken de teli çalar; iki vuruş eşit güçte olsun.",
          "Raporda vuruşların en az %85'i zamanında ve eşit aralıklı.", "Yukarı tezene zayıfsa bileği yukarı doğru da aynı genişlikte oynat.", tempo=60, olcu=4, tel="Alt teller boş", resim=resim(notalar="A3")),
    ritim("Sekizlik tezene", "A Y A Y A Y A Y", "Her vuruşta iki tezene: aşağı, yukarı. El hiç durmasın.", "Raporda vuruşların en az %80'i zamanında.",
          "Kasılıyorsan tempoyu 60'a indir.", tempo=70, olcu=4, tel="Alt teller boş", resim=resim(notalar="A3")),
    ritim("Bütün teller birlikte", "A Y A Y", "Şimdi tezene üç tel grubunu birlikte geçsin. Sesin dolgunlaştığını duy.", "Raporda vuruşların en az %85'i zamanında.",
          "Teller dengesiz çınlıyorsa tezeneyi tellere daha paralel tut.", tempo=60, olcu=4, tel="Bütün teller boş", resim=resim(notalar="G3 D3 A3", birlikte=True)),
    ritim("İlk tezene deseni", "A - A Y A - A Y", "Aşağı, (bekle), aşağı-yukarı. Halk müziğinde sık duyulan bir hareket.", "Raporda desenin en az %80'i zamanında.",
          "Bekleme yerinde el durmasın, tezene teli geçmeden havada insin.", tempo=70, olcu=4, tel="Alt teller boş", resim=resim(notalar="A3")),
])

ders("baglama", 3, "Alt telde ilk notalar: La Si Do Re", "First notes on the bottom strings", "Telefonla nota bulma ve ilk ezgi", 12, [
    bul("Si'yi bul", "B3", f"{BG_NOT} Alt teli bas ve tezeneyle çal; parmağını perde perde ilerlet. Ekranda Si görününce dur: Si'nin perdesi orası.",
        "Raporda Si ±20 sent içinde.", "Si bemol (Si♭) görünüyorsa bir perde daha ilerle. Aradaki koma perdesinde ibre Si'nin biraz altında kalır; bir sonraki perdeyi dene.",
        yer="Alt teller; sapın başından gövdeye doğru"),
    bul("Do ve Re'yi bul", "C4 D4", "Aynı yolla Si'den sonra Do'yu, sonra Re'yi bul. Bulduğun perdeleri akılda tut.",
        "Raporda Do ve Re ±20 sent içinde.", "Re'yi doğrulamak için orta teli boş çal: o da Re, bir oktav pes.", yer="Alt teller"),
    nota("La Si Do Re ve geri", "A3 B3 C4 D4 C4 B3 A3", "Bulduğun notaları sırayla çal; her notada bir aşağı tezene.",
         "Raporda yedi notanın en az altısı doğru.", "Bir nota sürekli kayıyorsa yalnız o notayı yeniden bul.", tempo=60),
    nota("Isınma ezgisi", BG_EZGI, "Bu uygulama için yazılmış kısa bir ezgi; dört notanın içinde gezinir.",
         "Raporda 14 notanın en az 12'si doğru.", "Önce tempo 50'de çal.", tempo=60, sureler="1 1 1 1 1 1 1 1 1 1 1 1 2 2"),
])

ders("baglama", 4, "Orta tel ve iki telde dizi", "The middle strings and a scale on two strings", "Re telinde notalar ve teller arası geçiş", 12, [
    bul("Orta telde Mi ve Fa", "E3 F3", "Orta teller boşken Re'dir. Aynı yolla Mi'yi, sonra Fa'yı bul.", "Raporda Mi ve Fa ±20 sent içinde.",
        "Fa ile Fa diyez arasında kaldıysan ibrenin ortasını bekle.", yer="Orta teller"),
    nota("Re Mi Fa Sol", BG_ORTA, "Orta telde dört nota çık ve in. Sol'ü de aynı telde bul.", "Raporda yedi notanın en az altısı doğru.",
         "Sol'ü doğrulamak için üst telleri boş çal: o da Sol (oktav farklı olabilir).", tempo=60,
         konum=sap("baglama", BG_ORTA, SOL_ORTADA)),
    nota("İki telde dizi", BG_DIZI, "Orta telde Re'den Sol'e çık, sonra alt tele geç: La boş tel, ardından Si ve Do; ve geri.",
         "Raporda 13 notanın en az 11'i doğru.", "Tel geçişinde boşluk oluyorsa acele etme: boş La çınlarken parmağın Si'nin perdesine gitsin.", tempo=60,
         konum=sap("baglama", BG_DIZI, SOL_ORTADA)),
])

ders("baglama", 5, "Notalarda tezene", "Plectrum patterns on melody notes", "Her notaya aşağı-yukarı tezene", 12, [
    nota("Her notada iki tezene", "A3 A3 B3 B3 C4 C4 D4 D4 C4 C4 B3 B3 A3 A3", "Her notayı aşağı-yukarı iki tezeneyle çal; parmak iki tezene boyunca yerinde.",
         "Raporda notaların en az %85'i doğru ve sekizlikler eşit.", "Yukarı tezenede nota kayboluyorsa parmağın basıncını koru.", tempo=70, sureler=" ".join(["0.5"] * 14)),
    nota("Isınma ezgisi, çift tezene", BG_EZGI_CIFT,
         "Geçen dersin ezgisi, her notada aşağı-yukarı.", "Raporda notaların en az %85'i doğru.", "Önce tempo 60.", tempo=70, sureler=" ".join(["0.5"] * 28)),
    ritim("Desenli tezene", "A - A Y A - A Y", "Alt tellerde öğrendiğin deseni bu kez La ve Re notalarında dene: bir ölçü La, bir ölçü Re.",
          "Raporda desenin en az %80'i zamanında.", "Nota değişince desen bozuluyorsa değişikliği ölçü başına sakla.", tempo=70, olcu=4, tel="Alt teller La, sonra orta teller Re", resim=resim(notalar="A3 D3")),
])

ders("baglama", 6, "Çırak ezgisi: tezene ve notalar birlikte", "Apprentice tune: notes and strokes together", "Sekiz ölçülük ezgi", 12, [
    bul("Alt telde Mi", "E4", "Ezgide yeni bir nota var: Mi. Alt telde Re'den gövdeye doğru perde perde ilerle; ekranda Mi görününce dur.",
        "Raporda Mi ±20 sent içinde.", "Mi bemol (Mi♭) görünüyorsa biraz daha ilerle; arada bir koma perdesi vardır.", yer="Alt teller"),
    nota("Ezginin ilk yarısı", BG_HAVA_1, "Bu uygulama için yazılmış sekiz ölçülük bir ezginin ilk dört ölçüsü.",
         "Raporda 15 notanın en az 13'ü doğru.", "Re'den Mi'ye parmağını germe: elini sap boyunca kaydır, dönüşte geri getir.", tempo=60, sureler="1 1 1 1 1 1 1 1 1 1 1 1 1 1 2"),
    nota("Ezginin ikinci yarısı", BG_HAVA_2, "Son dört ölçü La'ya iner.", "Raporda 13 notanın en az 11'i doğru.",
         "Son La'yı uzun çınlat.", tempo=60, sureler="1 1 1 1 1 1 1 1 1 1 1 1 4"),
    nota("Tamamı", f"{BG_HAVA_1} {BG_HAVA_2}", "Sekiz ölçü arka arkaya, tempo 70.",
         "Raporda notaların en az %85'i doğru, tempo sabit.", "Ortada takılıyorsan iki yarıyı ayrı ayrı bir kez daha çal.", tempo=70,
         sureler="1 1 1 1 1 1 1 1 1 1 1 1 1 1 2 1 1 1 1 1 1 1 1 1 1 1 1 4"),
    serbest("Kendi havan", "Bildiğin notalarla ve tezene deseniyle kendi kısa havanı çal.", "Öğrenci kendi havasını çaldı.", sure_sn=90, resim=resim(notalar="A3 B3 C4 D4 E4")),
])

# ---------- denetim ve yazım ----------
ids = [d["id"] for d in DERSLER]
assert len(ids) == len(set(ids))
for d in DERSLER:
    assert 3 <= len(d["adimlar"]) <= 6, d["id"]
    for a in d["adimlar"]:
        assert a["anlatim"] and a["kontrol"], (d["id"], a["baslik"])
cikti = {
    "surum": 1,
    "not": "Bağlama dersleri yalnız bozuk düzen; mağazadan önce bir bağlama öğretmeninin gözden geçirmesi gerekir.",
    "sekiller": {e: {ad: {"perde": p, "parmak": f} for ad, (p, f) in s.items()} for e, s in SEKIL.items()},
    "piyano_akor": PIYANO_AKOR,
    "dersler": DERSLER,
}
(KOK / "web" / "dersler.json").write_text(json.dumps(cikti, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
from collections import Counter
print(len(DERSLER), "ders,", sum(len(d["adimlar"]) for d in DERSLER), "adım;", dict(Counter(d["enstruman"] for d in DERSLER)))
print(dict(Counter(a["tur"] for d in DERSLER for a in d["adimlar"])))
if EN_EKSIK:
    print(f"İngilizcesi eksik {len(set(EN_EKSIK))} metin (araclar/dersler-en.json'a ekle):")
    for m in dict.fromkeys(EN_EKSIK):
        print("  -", m)
artan = [m for m in EN if m not in EN_KULLANILAN]
if artan:
    print(f"dersler-en.json'da artık kullanılmayan {len(artan)} metin var.")
