"""Masa nesneleri: Blender (bpy, Cycles) ile modellenip çizilir, saydam WebP olur. Hazır model ya da görsel kullanılmaz.
Kullanım: python uret.py <kaynak> <doku> <deste> <çıktı> [nesne,nesne] [örnek=96] [ölçek=1]"""
import math, sys
from pathlib import Path
import bpy, bmesh
from mathutils import Vector, noise

KAYNAK, DOKU, DESTE, CIKTI = (Path(p).resolve() for p in sys.argv[1:5])
SECIM = sys.argv[5].split(",") if len(sys.argv) > 5 and sys.argv[5] != "hepsi" else None
ORNEK = int(sys.argv[6]) if len(sys.argv) > 6 else 96
OLCEK = float(sys.argv[7]) if len(sys.argv) > 7 else 1.0
CIKTI.mkdir(parents=True, exist_ok=True)
T = math.tau
noise.seed_set(7)


# ---------- sahne ----------
def sahne(yukseklik=52, en=14, boy=14, merkez=(0, 0, 0), px=720, golge=True):
    """Kamera hep aynı yönden bakar (yukarıdan, hafif eğik); ışık soldan üstten gelir: nesneler aynı masada durur."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    s.cycles.device = "CPU"
    s.cycles.samples = ORNEK
    s.cycles.use_adaptive_sampling = True
    s.cycles.adaptive_threshold = 0.02
    s.cycles.use_denoising = True
    s.cycles.max_bounces = 8
    s.cycles.caustics_reflective = s.cycles.caustics_refractive = False
    s.render.film_transparent = True
    s.render.resolution_x = int(px * OLCEK)
    s.render.resolution_y = int(px * boy / en * OLCEK)
    s.render.image_settings.file_format = "PNG"
    s.render.image_settings.color_mode = "RGBA"
    s.render.image_settings.color_depth = "8"
    s.view_settings.view_transform = "AgX"
    s.view_settings.look = "AgX - Medium High Contrast"
    s.view_settings.exposure = 0.62
    k = bpy.data.cameras.new("k")
    k.type = "PERSP"
    k.lens = 135
    k.sensor_width = 36
    o = bpy.data.objects.new("k", k)
    a = math.radians(yukseklik)
    uzak = max(en, boy) / 36 * 135 if boy <= en else boy / (36 * boy / en) * 135
    yon = Vector((0, -math.cos(a), math.sin(a)))
    o.location = Vector(merkez) + yon * uzak
    o.rotation_euler = (-yon).to_track_quat("-Z", "Y").to_euler()
    s.collection.objects.link(o)
    s.camera = o
    w = bpy.data.worlds.new("w")
    w.use_nodes = True
    n = w.node_tree
    n.nodes.clear()
    bg, cik = n.nodes.new("ShaderNodeBackground"), n.nodes.new("ShaderNodeOutputWorld")
    # Yansımada görünen oda: üstü açık, yanı loş (metal ve sır düz durmasın).
    tc, ay, rmp = n.nodes.new("ShaderNodeTexCoord"), n.nodes.new("ShaderNodeSeparateXYZ"), n.nodes.new("ShaderNodeValToRGB")
    n.links.new(tc.outputs["Generated"], ay.inputs[0])
    n.links.new(ay.outputs["Z"], rmp.inputs[0])
    rmp.color_ramp.elements[0].color = (0.10, 0.085, 0.08, 1)
    rmp.color_ramp.elements[0].position = 0.0
    rmp.color_ramp.elements[1].color = (0.62, 0.66, 0.72, 1)
    n.links.new(rmp.outputs[0], bg.inputs[0])
    n.links.new(bg.outputs[0], cik.inputs[0])
    bg.inputs[1].default_value = 0.55
    s.world = w
    isik("ana", (-9, 7, 21), 8, 2700, (1, 0.95, 0.88))
    isik("dolgu", (15, -8, 12), 10, 480, (0.8, 0.88, 1))
    isik("kenar", (5, 17, 8), 4, 700, (1, 0.9, 0.78))
    if golge:
        bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, 0))
        bpy.context.object.is_shadow_catcher = True
    return s


def isik(ad, yer, boy, guc, renk):
    l = bpy.data.lights.new(ad, "AREA")
    l.shape = "DISK"
    l.size, l.energy, l.color = boy, guc, renk
    o = bpy.data.objects.new(ad, l)
    o.location = yer
    o.rotation_euler = (Vector((0, 0, 0)) - Vector(yer)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.collection.objects.link(o)


def ciz(ad):
    s = bpy.context.scene
    s.render.filepath = str(CIKTI / f"{ad}.png")
    bpy.ops.render.render(write_still=True)
    webp(ad)
    print("çizildi", ad, flush=True)


def webp(ad, kalite=84):
    """Gölgenin çok açık kısmı atılır ve resmin kıyısında söner (dikdörtgen iz kalmaz); dolu yerlere dokunulmaz."""
    import numpy as np
    from PIL import Image

    a = np.asarray(Image.open(CIKTI / f"{ad}.png")).astype(float)
    h, w = a.shape[:2]
    y, x = np.mgrid[0:h, 0:w]
    k = np.minimum(np.minimum(x, w - 1 - x) / (w * 0.11), np.minimum(y, h - 1 - y) / (h * 0.11)).clip(0, 1)
    k = k * k * (3 - 2 * k)
    al = a[..., 3] / 255
    golge = np.clip((0.93 - al) / 0.1, 0, 1)
    ince = np.clip((al - 0.045) / 0.955, 0, 1)
    a[..., 3] = 255 * (al * (1 - golge) + ince * k * golge)
    Image.fromarray(a.astype("uint8")).save(CIKTI / f"{ad}.webp", quality=kalite, method=6, alpha_quality=80)


# ---------- malzeme ----------
class M:
    def __init__(s, ad, renk=(0.8, 0.8, 0.8), puruz=0.4, metal=0.0, sir=0.0, **ek):
        s.m = bpy.data.materials.new(ad)
        s.m.use_nodes = True
        s.n = s.m.node_tree
        s.b = next(x for x in s.n.nodes if x.type == "BSDF_PRINCIPLED")
        s.b.inputs["Base Color"].default_value = (*renk, 1)
        s.b.inputs["Roughness"].default_value = puruz
        s.b.inputs["Metallic"].default_value = metal
        s.b.inputs["Coat Weight"].default_value = sir
        s.b.inputs["Coat Roughness"].default_value = 0.04
        for k, v in ek.items():
            s.b.inputs[k.replace("_", " ")].default_value = v

    def yeni(s, tip, **ayar):
        x = s.n.nodes.new(tip)
        for k, v in ayar.items():
            setattr(x, k, v)
        return x

    def bagla(s, a, b):
        s.n.links.new(a, b)

    def koordinat(s, uv=False, olcek=1.0, kaydir=(0.5, 0.5, 0)):
        """Üstten izdüşüm: nesnenin xy'si, olcek = resmin karşıladığı en."""
        tc = s.yeni("ShaderNodeTexCoord")
        if uv:
            return tc.outputs["UV"]
        mp = s.yeni("ShaderNodeMapping")
        mp.inputs["Scale"].default_value = (1 / olcek, 1 / olcek, 1 / olcek)
        mp.inputs["Location"].default_value = kaydir
        s.bagla(tc.outputs["Object"], mp.inputs["Vector"])
        return mp.outputs[0]

    def resim(s, yol, koor, veri=False):
        r = s.yeni("ShaderNodeTexImage")
        r.image = bpy.data.images.load(str(yol), check_existing=True)
        if veri:
            r.image.colorspace_settings.name = "Non-Color"
        r.extension = "EXTEND"
        s.bagla(koor, r.inputs[0])
        return r.outputs[0]

    def kabart(s, deger, guc=0.5, uzak=0.1):
        k = s.yeni("ShaderNodeBump")
        k.inputs["Strength"].default_value, k.inputs["Distance"].default_value = guc, uzak
        s.bagla(deger, k.inputs["Height"])
        s.bagla(k.outputs[0], s.b.inputs["Normal"])
        return k

    def gurultu(s, olcek, ayrinti=6, puruz=0.6):
        g = s.yeni("ShaderNodeTexNoise")
        g.inputs["Scale"].default_value, g.inputs["Detail"].default_value, g.inputs["Roughness"].default_value = olcek, ayrinti, puruz
        tc = s.yeni("ShaderNodeTexCoord")
        s.bagla(tc.outputs["Object"], g.inputs["Vector"])
        return g.outputs[0]

    def rampa(s, deger, *duraklar):
        r = s.yeni("ShaderNodeValToRGB")
        e = r.color_ramp.elements
        while len(e) < len(duraklar):
            e.new(0.5)
        for x, (p, c) in zip(e, duraklar):
            x.position, x.color = p, (*c, 1)
        s.bagla(deger, r.inputs[0])
        return r.outputs[0]


def porselen(ad, resim=None, uv=False, olcek=1.0):
    m = M(ad, (0.86, 0.84, 0.78), 0.22, sir=1.0, Subsurface_Weight=0.08, Subsurface_Scale=0.3)
    if resim:
        m.bagla(m.resim(resim, m.koordinat(uv, olcek)), m.b.inputs["Base Color"])
    m.kabart(m.gurultu(0.7, 2), 0.03, 0.4)
    return m.m


def pirinc(ad, koyu=(0.16, 0.085, 0.028), acik=(0.74, 0.47, 0.16), puruz=0.3):
    m = M(ad, acik, puruz, 1.0)
    g = m.gurultu(1.6, 9, 0.68)
    m.bagla(m.rampa(g, (0.36, koyu), (0.56, acik)), m.b.inputs["Base Color"])
    m.bagla(m.rampa(g, (0.3, (0.62,) * 3), (0.62, (puruz,) * 3)), m.b.inputs["Roughness"])
    return m


# ---------- biçim ----------
def ekle(ad, mesh, malzeme=None, duz=False):
    o = bpy.data.objects.new(ad, mesh)
    bpy.context.scene.collection.objects.link(o)
    if malzeme:
        mesh.materials.append(malzeme.m if isinstance(malzeme, M) else malzeme)
    if not duz:
        for p in mesh.polygons:
            p.use_smooth = True
    return o


def yumusak(noktalar, adim=8):
    """Catmull-Rom: az noktayla akıcı kesit."""
    p = [Vector(x) for x in noktalar]
    p = [p[0] * 2 - p[1]] + p + [p[-1] * 2 - p[-2]]
    c = []
    for i in range(1, len(p) - 2):
        a, b, d, e = p[i - 1], p[i], p[i + 1], p[i + 2]
        for k in range(adim):
            t = k / adim
            c.append(0.5 * ((2 * b) + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t * t + (3 * b - a - 3 * d + e) * t**3))
    return c + [p[-2]]


def torna(ad, kesit, malzeme, n=160, akici=True, bozuk=0.0):
    """Kesiti (r, z) eksende döndürür; UV: yatay açı, dikey kesit boyunca 0-1."""
    k = yumusak(kesit) if akici else [Vector(x) for x in kesit]
    me = bpy.data.meshes.new(ad)
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new()
    uz = [0.0]
    for a, b in zip(k, k[1:]):
        uz.append(uz[-1] + (b - a).length)
    sira = []
    for r, z in k:
        sira.append([bm.verts.new((max(r, 1e-4) * math.cos(T * i / n) * (1 + bozuk * math.sin(3 * T * i / n + 1)), max(r, 1e-4) * math.sin(T * i / n), z)) for i in range(n)])
    for j in range(len(k) - 1):
        for i in range(n):
            f = bm.faces.new((sira[j][i], sira[j][(i + 1) % n], sira[j + 1][(i + 1) % n], sira[j + 1][i]))
            for l, (u, v) in zip(f.loops, ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))):
                l[uv].uv = (u / n, 1 - uz[v] / uz[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    return ekle(ad, me, malzeme)


def boru(ad, noktalar, kalinlik, malzeme, kapali=False, cozunur=6, incel=None):
    c = bpy.data.curves.new(ad, "CURVE")
    c.dimensions = "3D"
    c.bevel_depth, c.bevel_resolution = kalinlik, cozunur
    c.use_fill_caps = True
    c.resolution_u = 14
    s = c.splines.new("BEZIER")
    s.bezier_points.add(len(noktalar) - 1)
    for i, (b, p) in enumerate(zip(s.bezier_points, noktalar)):
        b.co = p
        b.handle_left_type = b.handle_right_type = "AUTO"
        if incel:
            b.radius = incel[i]
    s.use_cyclic_u = kapali
    c.materials.append(malzeme.m if isinstance(malzeme, M) else malzeme)
    o = bpy.data.objects.new(ad, c)
    bpy.context.scene.collection.objects.link(o)
    return o


def levha(ad, en, boy, kalin, kose, malzemeler, n=10, pah=0.0):
    """Köşesi yuvarlak levha; üst yüzün UV'si 0-1. malzemeler: (üst, yan/alt)."""
    me = bpy.data.meshes.new(ad)
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new()
    kenar = []
    for cx, cy, a0 in ((en / 2 - kose, boy / 2 - kose, 0), (-en / 2 + kose, boy / 2 - kose, 1), (-en / 2 + kose, -boy / 2 + kose, 2), (en / 2 - kose, -boy / 2 + kose, 3)):
        for i in range(n + 1):
            a = (a0 + i / n) * math.pi / 2
            kenar.append((cx + kose * math.cos(a), cy + kose * math.sin(a)))
    ust = bm.faces.new([bm.verts.new((x, y, 0)) for x, y in kenar])
    for l in ust.loops:
        l[uv].uv = (l.vert.co.x / en + 0.5, l.vert.co.y / boy + 0.5)
    g = bmesh.ops.extrude_face_region(bm, geom=[ust])
    for v in g["geom"]:
        if isinstance(v, bmesh.types.BMVert):
            v.co.z = kalin
    bm.normal_update()
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    for f in bm.faces:
        f.material_index = 0 if f.normal.z > 0.9 else 1
        for l in f.loops:
            l[uv].uv = (l.vert.co.x / en + 0.5, l.vert.co.y / boy + 0.5)
    bm.to_mesh(me)
    bm.free()
    o = ekle(ad, me, duz=True)
    for m in malzemeler:
        me.materials.append(m.m if isinstance(m, M) else m)
    if pah:
        b = o.modifiers.new("pah", "BEVEL")
        b.width, b.segments, b.limit_method = pah, 5, "ANGLE"
        o.modifiers.new("n", "WEIGHTED_NORMAL")
        for p in me.polygons:
            p.use_smooth = True
    return o


# ---------- nesneler ----------
def tabak(resim, yer=(0, 0, 0), olcek=1.0, r=6.2):
    o = torna("tabak", [(0, 0.34), (1.9, 0.34), (2.25, 0.42), (2.7, 0.36), (3.9, 0.44), (5.2, 0.82), (r, 1.25), (r + 0.07, 1.33), (r - 0.05, 1.36), (5.1, 0.70), (3.8, 0.20), (3.0, 0.06), (0, 0.06)][::1], porselen("tabak", resim, olcek=2 * r + 0.1))
    # Üst yüz kalın kalsın: kesit yukarıdan aşağı çizilir.
    o.location, o.scale = yer, (olcek,) * 3
    return o


def fincan(yer=(0, 0, 0.42), olcek=1.0, donus=0.0):
    dis = [(1.55, 0.0), (1.75, 0.02), (1.72, 0.28), (2.05, 0.75), (2.75, 2.1), (3.05, 3.6), (3.32, 4.75)]
    ic = [(3.32, 4.75), (3.27, 4.84), (3.18, 4.78), (2.92, 3.6), (2.62, 2.15), (2.0, 1.0), (1.2, 0.62), (0, 0.55)]
    g = torna("dis", dis[::-1], porselen("fd", DOKU / "fincan-dis.png", uv=True))
    m = M("telve", (0.8, 0.8, 0.8), 0.3, sir=0.7)
    k = m.koordinat(True)
    m.bagla(m.resim(DOKU / "telve.png", k), m.b.inputs["Base Color"])
    b = m.resim(DOKU / "telve-boy.png", k, True)
    m.kabart(b, 0.9, 0.12)
    m.bagla(m.rampa(b, (0.1, (0.2,) * 3), (0.5, (0.62,) * 3)), m.b.inputs["Roughness"])
    m.bagla(m.rampa(b, (0.1, (0.9,) * 3), (0.4, (0.12,) * 3)), m.b.inputs["Coat Weight"])
    i = torna("ic", ic, m)
    alt = M("altin", (0.83, 0.56, 0.2), 0.22, 1.0)
    agiz = torna("agiz", [(3.335, 4.70), (3.345, 4.79), (3.27, 4.86), (3.17, 4.80), (3.15, 4.72)], alt)
    kulp = boru("kulp", [(2.86, 0, 3.55), (3.75, 0, 4.05), (4.55, 0, 3.35), (4.2, 0, 2.2), (2.62, 0, 1.75)], 0.27, porselen("kulp"), incel=[1.25, 1, 0.95, 0.95, 1.2])
    bos = bpy.data.objects.new("fincan", None)
    bpy.context.scene.collection.objects.link(bos)
    for o in (g, i, agiz, kulp):
        o.parent = bos
    bos.location, bos.scale, bos.rotation_euler = yer, (olcek,) * 3, (0, 0, donus)
    return bos


def kart_m(k):
    m = M(f"kart-{k}", (1, 1, 1), 0.5, sir=0.12)
    m.b.inputs["Coat Roughness"].default_value = 0.3
    m.bagla(m.resim(DESTE / f"{k}.webp", m.koordinat(True)), m.b.inputs["Base Color"])
    return m


def kart(k, yer, donus, egim=(0, 0), olcek=1.0):
    yan = bpy.data.materials.get("kart-yan") or M("kart-yan", (0.80, 0.76, 0.66), 0.7).m
    o = levha("kart", 5.2, 8.52, 0.05, 0.32, (kart_m(k), yan))
    o.location, o.rotation_euler, o.scale = yer, (egim[0], egim[1], donus), (olcek,) * 3
    return o


def sirt():
    """Kartın arkası: lacivert, altın hilal ağı."""
    m = M("sirt", (0.02, 0.05, 0.13), 0.42, sir=0.3)
    return m


def para(yer, donus, egim=(0, 0), r=2.55, yazi="乾隆通寶"):
    m = pirinc("para", (0.10, 0.055, 0.022), (0.62, 0.37, 0.12), 0.34)
    m.kabart(m.gurultu(3.5, 10), 0.09, 0.1)
    govde = torna("para", [(0, 0), (r, 0), (r + 0.02, 0.05), (r + 0.02, 0.29), (r - 0.06, 0.34), (r - 0.36, 0.34), (r - 0.43, 0.22), (0, 0.22)], m, akici=False)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0))
    delik = bpy.context.object
    delik.scale = (1.15, 1.15, 2)
    bpy.context.view_layer.update()
    me = govde.modifiers.new("d", "BOOLEAN")
    me.object, me.operation, me.solver = delik, "DIFFERENCE", "EXACT"
    delik.hide_render = True
    p = govde.modifiers.new("p", "BEVEL")
    p.width, p.segments, p.limit_method = 0.045, 3, "ANGLE"
    parcalar = [govde, delik]
    # Deliğin çevresindeki kabartma çerçeve.
    for x, y, a, b in ((0, 0.66, 1.5, 0.17), (0, -0.66, 1.5, 0.17), (0.66, 0, 0.17, 1.5), (-0.66, 0, 0.17, 1.5)):
        bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, 0.27))
        c = bpy.context.object
        c.scale = (a, b, 0.14)
        c.data.materials.append(m.m)
        q = c.modifiers.new("p", "BEVEL")
        q.width, q.segments = 0.03, 3
        parcalar.append(c)
    f = bpy.data.fonts.load(str(KAYNAK / "tc.ttf"), check_existing=True)
    for h, (x, y) in zip(yazi, ((0, 1.42), (0, -1.42), (1.42, 0), (-1.42, 0))):
        t = bpy.data.curves.new("h", "FONT")
        t.body, t.font, t.size, t.extrude, t.bevel_depth = h, f, 1.95, 0.05, 0.022
        t.align_x, t.align_y = "CENTER", "CENTER"
        t.materials.append(m.m)
        o = bpy.data.objects.new("h", t)
        o.location = (x, y, 0.25)
        bpy.context.scene.collection.objects.link(o)
        parcalar.append(o)
    bos = bpy.data.objects.new("para", None)
    bpy.context.scene.collection.objects.link(bos)
    for o in parcalar:
        o.parent = bos
    bos.location, bos.rotation_euler = yer, (egim[0], egim[1], donus)
    return bos


def cay_bardagi(yer=(0, 0, 0)):
    p = porselen("cay-p")
    torna("cay-dis", [(4.3, 3.3), (4.22, 3.38), (4.1, 3.3), (3.75, 2.2), (2.9, 1.0), (1.6, 0.52), (0, 0.45)], p).location = yer
    torna("cay-ic", [(1.7, 0.0), (1.95, 0.05), (1.9, 0.35), (2.4, 0.62), (3.6, 1.5), (4.12, 2.6), (4.3, 3.3)], p).location = yer
    m = M("mavi-cizgi", (0.02, 0.07, 0.24), 0.25, sir=1.0)
    for r, z, k in ((4.27, 3.05, 0.045), (4.19, 2.78, 0.02)):
        boru("cizgi", [(yer[0] + r * math.cos(T * i / 12), yer[1] + r * math.sin(T * i / 12), yer[2] + z) for i in range(12)], k, m, True)
    s = M("cay", (0.30, 0.10, 0.01), 0.03, sir=1.0, Alpha=0.78)
    # Kıyıda sığ ve altın sarısı, ortada koyu.
    g = s.yeni("ShaderNodeTexGradient", gradient_type="SPHERICAL")
    s.bagla(s.koordinat(olcek=3.75, kaydir=(0, 0, -0.55)), g.inputs[0])
    s.bagla(s.rampa(g.outputs[0], (0.0, (0.72, 0.36, 0.045)), (0.22, (0.42, 0.16, 0.012)), (0.75, (0.20, 0.055, 0.004))), s.b.inputs["Base Color"])
    torna("sivi", [(0, 2.05), (3.60, 2.05), (3.69, 2.09)], s, akici=False).location = yer
    y = M("yaprak", (0.035, 0.05, 0.016), 0.55, sir=0.2)
    y.bagla(y.rampa(y.gurultu(5), (0.35, (0.02, 0.028, 0.008)), (0.65, (0.10, 0.11, 0.03))), y.b.inputs["Base Color"])
    for i in range(46):
        a, r = noise.random() * T, 2.75 * noise.random() ** 0.62
        # Yapraklar bir yana toplanır: okunan şekil.
        cx, cy = r * math.cos(a) * 0.95 + 0.35, r * math.sin(a) * 0.8 - 0.2
        u, e = 0.32 + 0.38 * noise.random(), noise.random() * T
        z = 2.10 if i % 3 else 1.75
        nokta = [(cx + math.cos(e) * u * k + math.sin(e) * 0.10 * math.sin(k * 3 + i), cy + math.sin(e) * u * k, yer[2] + z + 0.05 * math.cos(k * 2 + i)) for k in (-1, -0.4, 0.3, 1)]
        o = boru("y", nokta, 0.075 + 0.05 * noise.random(), y, incel=[0.15, 1.0, 1.25, 0.1], cozunur=3)
        o.location = (yer[0], yer[1], 0)


def el(yer=(0, 0, 0)):
    """Porselen el: kapsül parmaklar tek gövdede eritilir, çizgiler üstüne boyanır."""
    me = bpy.data.metaballs.new("el")
    me.resolution = me.render_resolution = 0.12
    me.threshold = 0.35

    def kapsul(a, b, ra, rb, n=9):
        for i in range(n):
            t = i / (n - 1)
            e = me.elements.new()
            e.co = Vector(a).lerp(Vector(b), t)
            e.radius = (ra + (rb - ra) * t) * 1.42

    # Avuç
    for x, y, z, r in ((-1.3, 0.3, 0.95, 1.35), (0.0, 0.5, 0.9, 1.4), (1.25, 0.35, 0.92, 1.3), (-1.2, -1.2, 1.0, 1.35), (0.1, -1.1, 0.88, 1.35), (1.2, -1.2, 1.02, 1.3), (-0.7, -2.4, 0.98, 1.2), (0.7, -2.4, 1.0, 1.15), (1.65, -0.9, 1.1, 1.0), (-1.55, -0.6, 1.08, 1.05)):
        e = me.elements.new()
        e.co, e.radius = (x, y, z), r * 1.35
    kapsul((0, -2.6, 0.95), (0, -5.0, 1.0), 1.12, 1.18)
    # Parmaklar: serçe, yüzük, orta, işaret; hafif kıvrık.
    for kok, orta, uc, r in (((-1.95, 1.3, 1.0), (-2.65, 3.1, 1.15), (-3.0, 4.45, 1.5), 0.47), ((-0.78, 1.8, 1.0), (-1.05, 4.0, 1.12), (-1.15, 5.75, 1.45), 0.54), ((0.45, 1.9, 1.0), (0.5, 4.4, 1.12), (0.52, 6.35, 1.42), 0.57), ((1.65, 1.65, 1.0), (2.05, 3.85, 1.12), (2.25, 5.5, 1.42), 0.54)):
        kapsul(kok, orta, r * 1.1, r)
        kapsul(orta, uc, r, r * 0.86)
    kapsul((1.55, -1.7, 1.15), (3.05, -0.2, 1.35), 0.82, 0.62)
    kapsul((3.05, -0.2, 1.35), (3.75, 1.35, 1.55), 0.62, 0.5)
    o = bpy.data.objects.new("el", me)
    bpy.context.scene.collection.objects.link(o)
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    mesh = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
    bpy.data.objects.remove(o)
    p = porselen("el-p")
    g = ekle("el", mesh, p)
    # Bilek düz kesilir, kesiği altın bilezik kapatır.
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, -4.35, 0), plane_no=(0, -1, 0), clear_outer=True)
    bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if e.is_boundary], sides=0)
    bm.to_mesh(mesh)
    bm.free()
    k = g.modifiers.new("y", "SMOOTH")
    k.factor, k.iterations = 0.5, 6
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    ev = g.evaluated_get(dg)
    mavi, kirm = M("ç-m", (0.015, 0.06, 0.22), 0.25, sir=1.0), M("ç-k", (0.42, 0.02, 0.02), 0.25, sir=1.0)

    def cizgi(n2, m, kal=0.05):
        yol = yumusak([(x, y) for x, y in n2], 6)
        nk = []
        for v in yol:
            ok, yr, nr, _ = ev.ray_cast(Vector((v[0], v[1], 8)), Vector((0, 0, -1)))
            if ok:
                nk.append(yr + nr * 0.005)
        if len(nk) > 2:
            u = len(nk)
            boru("ç", nk[::2] + [nk[-1]], kal, m, incel=[0.35 + 0.65 * math.sin(math.pi * min(1, (i + 0.5) / (u / 2 + 1))) for i in range(len(nk[::2]) + 1)], cozunur=3)

    cizgi([(-2.35, 0.55), (-1.2, 0.35), (0.2, 0.75), (1.15, 1.65)], kirm, 0.065)  # kalp
    cizgi([(2.05, 0.15), (0.9, -0.05), (-0.6, -0.7), (-1.9, -1.55)], mavi, 0.065)  # akıl
    cizgi([(2.0, 0.0), (0.75, -0.75), (0.25, -2.0), (0.42, -2.85)], kirm, 0.065)  # yaşam
    cizgi([(-0.35, -2.8), (-0.3, -1.4), (0.25, 0.4), (0.42, 1.5)], mavi, 0.045)  # kader
    for x, y in ((-1.5, 2.9), (-2.45, 2.65)):
        pass
    for (ax, ay), (bx, by) in (((0.12, 3.35), (0.86, 3.3)), ((0.16, 4.9), (0.86, 4.85)), ((-1.35, 3.1), (-0.6, 3.2)), ((-1.45, 4.5), (-0.75, 4.55)), ((1.55, 3.1), (2.25, 2.95)), ((1.75, 4.4), (2.42, 4.3))):
        cizgi([(ax, ay), ((ax + bx) / 2, (ay + by) / 2 - 0.05), (bx, by)], mavi, 0.028)
    # Bilekte iki bilezik çizgisi ve altın kenar.
    alt = M("altin", (0.83, 0.56, 0.2), 0.22, 1.0)
    uclar = [v.co for v in mesh.vertices if v.co.y < -4.2]
    cx, cz = sum(v.x for v in uclar) / len(uclar), sum(v.z for v in uclar) / len(uclar)
    rx, rz = (max(v.x for v in uclar) - min(v.x for v in uclar)) / 2, (max(v.z for v in uclar) - min(v.z for v in uclar)) / 2
    for y1, kal in ((-4.38, 0.2), (-4.12, 0.06)):
        boru("el-altin", [(cx + (rx + 0.02) * math.cos(T * i / 16), y1, cz + (rz + 0.02) * math.sin(T * i / 16)) for i in range(16)], kal, alt, True)
    for y0, m, kal in ((-3.3, mavi, 0.045), (-3.5, kirm, 0.028)):
        cizgi([(-1.15, y0), (-0.5, y0 - 0.12), (0.5, y0 - 0.12), (1.15, y0)], m, kal)
    for ob in list(bpy.context.scene.objects):
        if ob.name.startswith(("el", "ç")):
            ob.location = Vector(ob.location) + Vector(yer) + Vector((0, 0, max(0, rz + 0.22 - cz)))


def usturlap(yer=(0, 0, 0)):
    m = pirinc("ust", (0.20, 0.10, 0.03), (0.86, 0.56, 0.19), 0.27)
    r = 6.0
    k = m.koordinat(olcek=2 * r)
    h = m.resim(DOKU / "usturlap.png", k, True)
    # Oyuklar koyulaşır.
    renk = m.b.inputs["Base Color"].links[0].from_socket
    kar = m.yeni("ShaderNodeMixRGB", blend_type="MULTIPLY")
    kar.inputs[0].default_value = 1
    m.bagla(renk, kar.inputs[1])
    m.bagla(m.rampa(h, (0.1, (0.09, 0.05, 0.03)), (0.8, (1, 1, 1))), kar.inputs[2])
    m.bagla(kar.outputs[0], m.b.inputs["Base Color"])
    m.kabart(h, 1.0, 0.08)
    torna("ana", [(0, 0.55), (5.72, 0.55), (5.76, 0.62), (5.9, 0.64), (6.0, 0.56), (6.02, 0.3), (5.95, 0.02), (0, 0)], m, akici=False)
    c = pirinc("rete", (0.30, 0.16, 0.05), (0.95, 0.66, 0.26), 0.2)
    halka = lambda cx, cy, rr, z, kal: boru("h", [(cx + rr * math.cos(T * i / 16), cy + rr * math.sin(T * i / 16), z) for i in range(16)], kal, c, True)
    halka(0, 0, 4.02, 0.76, 0.10)
    halka(0, 1.15, 2.55, 0.76, 0.085)
    for a, r0, r1 in ((0.3, 0.4, 4.0), (0.3 + math.pi, 0.4, 4.0), (0.3 + math.pi / 2, 0.4, 4.0)):
        boru("k", [(r0 * math.cos(a), r0 * math.sin(a), 0.76), (r1 * math.cos(a), r1 * math.sin(a), 0.76)], 0.075, c)
    # Yıldız iğneleri: alev biçimli uçlar.
    for a, r0, b, r1 in ((0.9, 2.6, 1.25, 3.55), (2.2, 3.6, 2.55, 2.5), (3.7, 1.7, 4.1, 2.9), (4.7, 3.9, 5.0, 2.6), (5.5, 1.4, 5.85, 3.0), (1.7, 3.7, 1.95, 2.9)):
        p0, p1 = Vector((r0 * math.cos(a), r0 * math.sin(a), 0.78)), Vector((r1 * math.cos(b), r1 * math.sin(b), 0.80))
        o_ = (p0 + p1) / 2 + Vector((-(p1 - p0).y, (p1 - p0).x, 0)) * 0.28
        boru("i", [p0, o_, p1], 0.12, c, incel=[1.1, 0.8, 0.04])
    a = -0.62
    boru("alidad", [(-5.4 * math.cos(a), -5.4 * math.sin(a), 0.95), (0, 0, 0.98), (5.4 * math.cos(a), 5.4 * math.sin(a), 0.95)], 0.17, c, incel=[0.15, 1.35, 0.15])
    torna("pim", [(0, 1.42), (0.28, 1.36), (0.40, 1.15), (0.5, 0.85), (0.5, 0.7)], c)
    # Gezegen taşları: emaye damlalar.
    for a, rr, renk_ in ((0.55, 3.3, (0.5, 0.02, 0.02)), (2.9, 3.0, (0.01, 0.06, 0.28)), (4.35, 3.45, (0.02, 0.22, 0.17)), (5.4, 2.2, (0.75, 0.34, 0.02))):
        t = M("tas", renk_, 0.08, sir=1.0)
        torna("tas", [(0, 0.34), (0.22, 0.30), (0.36, 0.12), (0.38, 0)], t, 48).location = (rr * math.cos(a), rr * math.sin(a), 0.62)
    # Askı halkası
    boru("aski", [(-0.75, 5.85, 0.35), (0, 6.75, 0.4), (0.75, 5.85, 0.35)], 0.24, c, incel=[1.5, 1, 1.5])
    boru("aski2", [(0.62 * math.cos(T * i / 10), 7.15 + 0.62 * math.sin(T * i / 10), 0.4) for i in range(10)], 0.12, c, True)
    for ob in list(bpy.context.scene.objects):
        if ob.type in ("MESH", "CURVE") and not ob.is_shadow_catcher:
            ob.location = Vector(ob.location) + Vector(yer)


def tas(sayi, yer=(0, 0, 0), donus=0.0):
    f = M("fildisi", (0.86, 0.80, 0.66), 0.3, sir=0.5, Subsurface_Weight=0.15, Subsurface_Scale=0.4)
    k = f.koordinat(olcek=5.6)
    h = f.resim(DOKU / f"sayi-{sayi}.png", k, True)
    f.bagla(f.rampa(h, (0.25, (0.36, 0.012, 0.014)), (0.6, (0.87, 0.81, 0.68))), f.b.inputs["Base Color"])
    f.kabart(h, 1.0, 0.22)
    alt = M("kemik-alt", (0.03, 0.12, 0.10), 0.3, sir=0.6)
    a = levha("alt", 5.4, 6.4, 0.9, 0.7, (alt, alt), pah=0.22)
    b = levha("ust", 5.4, 6.4, 1.35, 0.7, (f, f), pah=0.3)
    b.location.z = 0.85
    for o in (a, b):
        o.location = Vector(o.location) + Vector(yer)
        o.rotation_euler.z = donus


def madalyon(ad, renk):
    m = M("mad", renk, 0.16, sir=1.0)
    k = m.koordinat(olcek=8.4)
    h = m.resim(DOKU / f"rehber-{ad}.png", k, True)
    alt = (0.88, 0.60, 0.22)
    m.bagla(m.rampa(h, (0.35, renk), (0.55, alt)), m.b.inputs["Base Color"])
    m.bagla(m.rampa(h, (0.35, (0, 0, 0)), (0.55, (1, 1, 1))), m.b.inputs["Metallic"])
    m.kabart(h, 0.9, 0.18)
    c = pirinc("cerceve", (0.30, 0.16, 0.05), (0.9, 0.6, 0.22), 0.22)
    torna("emaye", [(0, 0.62), (2.6, 0.58), (4.1, 0.42)], m)
    torna("cer", [(4.05, 0.36), (4.12, 0.62), (4.35, 0.78), (4.62, 0.74), (4.8, 0.5), (4.75, 0.1), (4.5, 0)], c)
    n = 60
    for i in range(n):
        a = T * i / n
        bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=0.085, location=(4.36 * math.cos(a), 4.36 * math.sin(a), 0.78))
        bpy.context.object.data.materials.append(c.m)


def defter(yer=(0, 0, 0), donus=-0.1):
    deri = M("deri", (0.20, 0.018, 0.022), 0.5, sir=0.12)
    deri.kabart(deri.gurultu(7, 10, 0.7), 0.28, 0.06)
    kagit = M("kagit", (0.80, 0.74, 0.62), 0.8)
    a = levha("alt", 7.2, 9.8, 0.22, 0.4, (deri, deri), pah=0.07)
    k = levha("yaprak", 6.9, 9.45, 1.0, 0.3, (kagit, kagit))
    k.location.z = 0.2
    u = levha("kapak", 7.2, 9.8, 0.24, 0.4, (deri, deri), pah=0.08)
    u.location.z = 1.2
    alt = M("yaldiz", (0.85, 0.57, 0.2), 0.3, 1.0)
    parca = [a, k, u]
    for r, z in ((1.5, 0.05), (1.28, 0.025)):
        parca.append(boru("h", [(r * math.cos(T * i / 14), 0.6 + r * math.sin(T * i / 14), 1.44) for i in range(14)], z, alt, True))
    parca.append(boru("hilal", [(0.45, 1.45, 1.44), (-0.55, 1.2, 1.44), (-0.75, 0.45, 1.44), (-0.25, -0.2, 1.44), (0.5, -0.25, 1.44)], 0.16, alt, incel=[0.05, 1, 1.5, 1, 0.05]))
    for x, y in ((3.05, 4.35), (-3.05, 4.35), (3.05, -4.35), (-3.05, -4.35)):
        parca.append(boru("kose", [(x, y - math.copysign(1.1, y), 1.44), (x, y, 1.44), (x - math.copysign(1.1, x), y, 1.44)], 0.035, alt))
    serit = M("serit", (0.75, 0.42, 0.04), 0.5)
    s = levha("serit", 0.42, 3.4, 0.05, 0.02, (serit, serit))
    s.location, s.rotation_euler = (1.7, -5.8, 0.10), (0.02, 0, 0.1)
    parca.append(s)
    b = bpy.data.objects.new("defter", None)
    bpy.context.scene.collection.objects.link(b)
    for o in parca:
        o.parent = b
    b.location, b.rotation_euler = yer, (0, 0, donus)


# ---------- listeler ----------
def n_kahve():
    sahne(en=16.4, boy=14, merkez=(0.15, 0, 1.6), px=840)
    tabak(DOKU / "tabak.png")
    fincan(donus=-0.62)
    ciz("kahve")


def n_cay():
    sahne(en=12, boy=10.8, merkez=(0, 0, 1.4), px=600)
    cay_bardagi()
    ciz("cay")


def deste_yigini(yer, donus, n=16):
    yan = M("kart-yan2", (0.80, 0.76, 0.66), 0.7)
    for i in range(n):
        o = levha("y", 5.2, 8.52, 0.05, 0.32, (sirt(), yan))
        o.location, o.rotation_euler = (yer[0] + 0.05 * math.sin(i * 2.1), yer[1] + 0.05 * math.cos(i * 1.7), yer[2] + i * 0.058), (0, 0, donus + 0.012 * math.sin(i * 1.3))


def n_tarot():
    sahne(en=16.5, boy=12.2, merkez=(0.2, 0, 0.5), px=840)
    kart("two-of-cups", (-4.1, -0.45, 0.02), 0.24)
    kart("tower", (-0.1, 0.35, 0.25), 0.02, (0.0, -0.035))
    kart("star", (4.0, -0.35, 0.50), -0.22, (0.0, -0.05))
    ciz("tarot")


def n_iching():
    sahne(en=12.2, boy=10.8, merkez=(0, 0.1, 0.4), px=640)
    para((-2.45, 1.5, 0.0), 0.15)
    para((2.6, 0.9, 0.0), -0.5)
    para((0.1, -2.05, 0.30), 0.9, (0.075, 0.03))
    ciz("iching")


def n_el():
    sahne(en=12.6, boy=12.2, merkez=(0.5, 0.95, 0.8), px=640)
    el()
    ciz("el")


def n_harita():
    sahne(en=14.2, boy=12.4, merkez=(0, 0.55, 0.4), px=760)
    usturlap()
    ciz("harita")


def n_sayi():
    for s in ["7"] if SECIM and "sayi7" in SECIM else ["1", "2", "3", "4", "5", "6", "7", "8", "9", "11", "22", "33", "soru"]:
        sahne(en=10.2, boy=9.4, merkez=(0, 0, 1.1), px=480)
        tas(s, donus=0.14)
        ciz(f"sayi-{s}")


def n_rehber():
    for ad, renk in (("selene", (0.012, 0.055, 0.20)), ("orion", (0.015, 0.16, 0.13)), ("nova", (0.36, 0.014, 0.02))):
        sahne(yukseklik=78, en=10.6, boy=10.6, merkez=(0, 0, 0.3), px=320)
        madalyon(ad, renk)
        ciz(f"rehber-{ad}")


def n_defter():
    sahne(en=13.8, boy=12.6, merkez=(0.2, -0.7, 0.6), px=640)
    defter()
    ciz("defter")


def n_tabak():
    """Boş tabaklar: uyumda iki kişi, Bugün'de Ay."""
    for ad in ("tabak", "tabak2"):
        sahne(en=14, boy=12, merkez=(0, 0, 0.6), px=600)
        tabak(DOKU / f"{ad}.png")
        ciz(ad)


def n_sahne():
    """Karşılama: masanın kendisi. Zemin saydamdır, örtü sayfanın kendisidir."""
    sahne(yukseklik=54, en=20.5, boy=20.5, merkez=(0.6, 0.4, 0.6), px=1170)
    kart("tower", (-1.6, 7.0, 0.02), 0.34)
    kart("two-of-cups", (2.2, 7.6, 0.2), 0.04, (0.0, -0.035))
    kart("star", (6.0, 6.7, 0.42), -0.28, (0.0, -0.05))
    tabak(DOKU / "tabak.png", (-3.1, -1.9, 0), 1.0)
    fincan((-3.1, -1.9, 0.42), donus=-0.5)
    para((5.4, -1.9, 0), 0.3)
    para((7.7, -6.5, 0), -0.7)
    para((2.5, -6.9, 0.0), 1.0)
    ciz("sahne")


def n_paradon():
    """Havada dönen para: 16 kare, tek şerit (para atma hareketi)."""
    import numpy as np
    from PIL import Image

    kareler = []
    sahne(yukseklik=62, en=6.4, boy=6.4, merkez=(0, 0, 0), px=200, golge=False)
    p = para((0, 0, 0), 0.0)
    for i in range(16):
        p.rotation_euler = (T * i / 16, 0.18, 0.2)
        ciz(f"paradon-{i:02d}")
        kareler.append(Image.open(CIKTI / f"paradon-{i:02d}.png"))
    w, h = kareler[0].size
    s = Image.new("RGBA", (w * 16, h))
    for i, k in enumerate(kareler):
        s.paste(k, (i * w, 0))
    s.save(CIKTI / "paradon.webp", quality=80, method=6)
    for i in range(16):
        for u in ("png", "webp"):
            (CIKTI / f"paradon-{i:02d}.{u}").unlink()


if __name__ == "__main__":
    for ad, f in list(globals().items()):
        if ad.startswith("n_") and (not SECIM or ad[2:] in SECIM or (ad == "n_sayi" and "sayi7" in SECIM)):
            f()
