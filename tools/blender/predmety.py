# ---------- Modely z Blenderu: předměty (krabice, rybička, bonbón, šlehačka, klubíčko, lízátkový štít), kluzák, plamen, jiskra ----------
# Spuštění: python3 tools/blender/predmety.py. Počátek je ve středu předmětu (šlehačka stojí na zemi).
import math, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from spolecne import *
WHITE, GOLD, BLUE, ORANGE, ORANGE_L, VIOLET, VIOLET_D = (1, 1, 1), (1, 0.78, 0.2), (0.35, 0.75, 1), (1, 0.55, 0.16), (1, 0.75, 0.38), (0.58, 0.42, 1), (0.42, 0.28, 0.85)
SPR = [RED, YELLOW, BLUE, GREEN, WHITE, (0.7, 0.5, 1)]
def turn(o, rx=0, ry=0, rz=0):   # otočení dílu v souřadnicích Blenderu (kolem počátku dílu) a zapečení
    o.rotation_euler = (rx, ry, rz); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.transform_apply(rotation=True); return o
def text(s, x, y, z, size, col, ry=0, depth=0.05):
    bpy.ops.object.text_add(location=(0, 0, 0)); o = bpy.context.active_object
    o.data.body = s; o.data.size = size; o.data.extrude = depth; o.data.align_x = 'CENTER'; o.data.align_y = 'CENTER'
    bpy.ops.object.convert(target='MESH'); turn(o, math.pi / 2, 0, ry); o.location = P(x, y, z); bpy.ops.object.transform_apply(location=True)
    return done(col, smooth=False)
def krabice():   # dárková krabice: barvu dává hra, stuha a mašle bílé, na bocích otazník
    box(0, 0, 0, 1.3, 1.3, 1.3, T(), 0.16).data.polygons   # zaoblené hrany
    box(0, 0, 0, 1.36, 1.36, 0.3, WHITE, 0.04); box(0, 0, 0, 0.3, 1.36, 1.36, WHITE, 0.04)
    for sx in (-1, 1):
        torus(sx * 0.27, 0.82, 0, 0.2, 0.085, WHITE, 'z', sx=1.25, sy=0.8, seg=14, mseg=6)
        tube((0, 0.68, 0), (sx * 0.42, 0.66, 0.3), 0.07, WHITE, 6)
    ball(0, 0.74, 0, 0.14, GOLD, seg=8)
    for i, (x, z, ry) in enumerate([(0.42, 0.67, 0), (-0.42, -0.67, math.pi), (0.67, -0.42, math.pi / 2), (-0.67, 0.42, -math.pi / 2)]): text('?', x, 0.02, z, 0.62, GOLD, ry)
def rybicka():   # rybička hlavou k +X
    ell(0, 0, 0, 0.52, 0.34, 0.2, ORANGE, 14)
    ell(0.12, -0.06, 0, 0.36, 0.22, 0.205, ORANGE_L, 10)   # světlé bříško
    for sy in (0.2, -0.2): ell(-0.68, sy, 0, 0.26, 0.2, 0.07, ORANGE_L, 8)   # ocasní ploutev ze dvou laloků
    ell(-0.48, 0, 0, 0.16, 0.12, 0.1, ORANGE, 8)
    ell(-0.02, 0.36, 0, 0.26, 0.14, 0.06, ORANGE_L, 8); ell(0.05, -0.34, 0, 0.14, 0.09, 0.05, ORANGE_L, 6)
    for sz in (-1, 1):
        ball(0.3, 0.08, sz * 0.15, 0.085, WHITE, seg=8); ball(0.33, 0.08, sz * 0.2, 0.05, CHOCO, seg=6)
        ell(0.0, -0.05, sz * 0.2, 0.13, 0.09, 0.04, ORANGE_L, 6)   # prsní ploutev
    for i in range(3): torus(-0.08 - i * 0.14, 0, 0, 0.2 - i * 0.03, 0.018, GOLD, 'x', sy=1.4, sz=0.9, seg=10, mseg=4)   # šupiny
def bonbon():   # bonbón v papírku, osa X; střed růžový s bílými proužky
    ell(0, 0, 0, 0.5, 0.36, 0.36, PINK, 14)
    for x in (-0.22, 0, 0.22): torus(x, 0, 0, 0.36 * math.sqrt(max(0.05, 1 - (x / 0.5) ** 2)), 0.035, WHITE, 'x', seg=14, mseg=4)
    for sx in (-1, 1):
        o = lathe([(0.001, 0), (0.07, 0.02), (0.16, 0.2), (0.34, 0.42), (0.3, 0.44), (0.001, 0.3)], WHITE, 10, rib=0.18); turn(o, 0, sx * math.pi / 2, 0); o.location = P(sx * 0.44, 0, 0); bpy.ops.object.transform_apply(location=True)
        torus(sx * 0.5, 0, 0, 0.085, 0.03, GOLD, 'x', seg=8, mseg=4)
    ball(0.16, 0.2, 0.2, 0.07, WHITE, seg=6)
def slehacka():   # kopeček šlehačky s třešní: past na trati, stojí na zemi, poloměr asi 1,4
    lathe([(0.001, 0), (1.42, 0), (1.4, 0.16), (1.15, 0.26), (0.001, 0.3)], WHITE, 20, wob=lambda a, i: 0.04 * math.sin(a * 8) if i in (2, 3) else 0)
    for y, r, n in [(0.2, 1.05, 12), (0.5, 0.78, 10), (0.78, 0.5, 8), (1.0, 0.26, 6)]:
        lathe([(0.001, 0), (r, 0.02), (r * 1.02, 0.14), (r * 0.8, 0.3), (0.001, 0.38)], WHITE, n * 2, y=y, rib=0.12)
    ball(0, 1.46, 0, 0.17, RED, seg=8); tube((0, 1.6, 0), (0.08, 1.82, 0.03), 0.02, (0.45, 0.6, 0.3), 5)
    for i in range(10): a = i * 0.63 + 0.2; q = 0.95 - 0.06 * i; box(math.cos(a) * q, 0.42 + i * 0.06, math.sin(a) * q, 0.16, 0.05, 0.05, SPR[i % 6], 0, a * 2)
def klubicko():   # klubíčko vlny: koule ovinutá nitěmi v různých směrech
    ball(0, 0, 0, 0.56, VIOLET_D, seg=14)
    for i in range(7):
        o = torus(0, 0, 0, 0.555, 0.045, VIOLET if i % 2 else (0.72, 0.6, 1), 'y', seg=20, mseg=5); turn(o, 0.5 + i * 0.83, i * 1.31, i * 0.47)
    for i in range(5):
        o = torus(0, 0, 0, 0.56, 0.04, VIOLET, 'y', sx=1, seg=20, mseg=5); turn(o, 1.2 + i * 0.3, 0.4, 0.2 + i * 0.25)
    tube((0.3, 0.46, 0.1), (0.62, 0.62, 0.2), 0.035, VIOLET, 5); tube((0.62, 0.62, 0.2), (0.78, 0.5, 0.36), 0.035, VIOLET, 5)   # volný konec nitě
def stit():   # lízátko se spirálou (štít): plochý kotouč čelem k ±Z, tyčka dolů
    cyl(0, 0, 0, 0.5, 0.2, BLUE, 'z', 22, 0.07)
    for sz in (-1, 1):
        prev = None
        for j in range(26):
            a = j * 0.5; q = 0.03 + j * 0.0165; p = (math.cos(a) * q, math.sin(a) * q, sz * 0.105)
            if prev: tube(prev, p, 0.03, WHITE, 4)
            prev = p
    cyl(0, -0.75, 0, 0.04, 0.6, WHITE, 'y', 6, 0); torus(0, -0.5, 0, 0.06, 0.03, PINK, seg=8, mseg=4)
    ball(0.2, 0.26, 0.1, 0.06, WHITE, seg=6)
WAFFLE, WAFFLE_D, CREAM = (0.94, 0.76, 0.46), (0.82, 0.6, 0.32), (1, 0.95, 0.96)
def kluzak():   # kluzák z oplatky: křídlo v rovině y = 0 (rozpětí v ose X), dvě lízátkové vzpěry dolů k autu
    for sx in (-1, 1):
        for j in range(4):   # čtyři díly, ke konci užší a lehce zvednuté
            w, d, x, y = 0.56, 1.3 - j * 0.2, sx * (0.28 + j * 0.55), j * 0.075
            box(x, y, -j * 0.06, w, 0.07, d, WAFFLE, 0.025).rotation_euler = (0, 0, 0)
            for i in range(3): box(x + (i - 1) * 0.18, y + 0.04, -j * 0.06, 0.035, 0.03, d - 0.08, WAFFLE_D, 0)   # mřížka oplatky
            for i in range(4): box(x, y + 0.04, -j * 0.06 + (i - 1.5) * (d - 0.2) / 3, w - 0.04, 0.03, 0.035, WAFFLE_D, 0)
            tube((x - sx * 0.28, y, -j * 0.06 + d / 2), (x + sx * 0.28, y + 0.07, -j * 0.06 + d / 2 - 0.1), 0.06, CREAM, 6)   # krém na náběžné hraně
            tube((x - sx * 0.28, y, -j * 0.06 - d / 2), (x + sx * 0.28, y + 0.07, -j * 0.06 - d / 2 + 0.1), 0.045, PINK, 6)
        ball(sx * 2.3, 0.3, -0.2, 0.13, RED, seg=8)   # třešnička na konci křídla
        for i in range(6): cyl(sx * 0.45, -0.07 - i * 0.125, 0.1, 0.045, 0.125, RED if i % 2 else WHITE, 'y', 8, 0)   # pruhovaná vzpěra
    ell(0, 0.06, 0, 0.3, 0.12, 0.5, CREAM, 10); ball(0, 0.2, 0.1, 0.1, RED, seg=8)
def plamen():   # plamen zrychlení: tři vrstvy, špička míří k −Z, počátek u výfuku
    for r, L, col in [(0.3, 0.95, (1, 0.45, 0.1)), (0.2, 1.25, (1, 0.8, 0.15)), (0.11, 1.5, (1, 1, 0.8))]:
        o = lathe([(0.001, -0.12), (r * 0.8, -0.02), (r, 0.18), (r * 0.72, L * 0.5), (r * 0.3, L * 0.82), (0.001, L)], col, 10, wob=lambda a, i: 0.1 * math.sin(a * 3) if i in (3, 4) else 0)
        turn(o, math.pi / 2, 0, 0)
def jiskra():   # pěticípá hvězdička (jiskra při driftu), bílá: barvu dává hra
    n = 5; pts = [(math.sin(i * math.pi / n) * (0.2 if i % 2 == 0 else 0.09), math.cos(i * math.pi / n) * (0.2 if i % 2 == 0 else 0.09)) for i in range(2 * n)]
    verts = [(x, y, 0) for x, y in pts] + [(0, 0, 0.07), (0, 0, -0.07)]; faces = []
    for i in range(2 * n): j = (i + 1) % (2 * n); faces += [(i, j, 2 * n), (j, i, 2 * n + 1)]
    mesh(verts, faces, WHITE, 0)
for name, fn in [('p-krabice', krabice), ('p-rybicka', rybicka), ('p-bonbon', bonbon), ('p-slehacka', slehacka), ('p-klubicko', klubicko), ('p-stit', stit), ('kluzak', kluzak), ('plamen', plamen), ('jiskra', jiskra)]: export(name, fn)
