# ---------- Modely z Blenderu: stupně vítězů z dortů a dortový podstavec pro výběr auta ----------
# Spuštění: python3 tools/blender/stupne.py. Příď aut míří k +Z, čísla na dortech jsou proto na straně +Z.
import math, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from spolecne import *
SPONGE, COOKIE, WHITE, GOLD, BLUE = (0.95, 0.76, 0.46), (0.87, 0.64, 0.36), (1, 1, 1), (1, 0.78, 0.2), (0.35, 0.75, 1)
SPR = [RED, YELLOW, BLUE, GREEN, WHITE, (0.7, 0.5, 1)]
def text(s, x, y, z, size, col, depth=0.07):
    bpy.ops.object.text_add(location=P(x, y, z)); o = bpy.context.active_object
    o.data.body = s; o.data.size = size; o.data.extrude = depth; o.data.align_x = 'CENTER'; o.data.align_y = 'CENTER'; o.data.bevel_depth = 0.015
    o.rotation_euler = (math.pi / 2, 0, 0); bpy.ops.object.convert(target='MESH'); bpy.ops.object.transform_apply(rotation=True)
    return done(col, smooth=False)
# dort o poloměru R a výšce h se středem v x: korpus, proužek krému, poleva s kapkami, šlehačka a kuličky po obvodu
def cake(x, R, h, icing, band, n=None):
    lathe([(0.001, 0), (R, 0), (R, h), (0.001, h)], SPONGE, 32, x=x)
    lathe([(0.001, h * 0.42), (R + 0.02, h * 0.42), (R + 0.02, h * 0.42 + 0.14), (0.001, h * 0.42 + 0.14)], band, 32, x=x)
    d = min(0.5, h * 0.45)
    lathe([(0.001, h + 0.1), (R * 0.7, h + 0.09), (R * 0.97, h + 0.04), (R + 0.08, h - 0.08), (R + 0.08, h - 0.2), (R + 0.01, h - 0.2), (0.001, h - 0.1)], icing, 32, x=x,
          wob=lambda a, i: -d * max(0, math.sin(a * 7) + 0.5 * math.sin(a * 12 + 1)) / 1.5 if i in (4, 5) else 0)
    for i in range(14):
        a = i * 2 * math.pi / 14 + 0.22; cx, cz = x + math.cos(a) * (R - 0.22), math.sin(a) * (R - 0.22)
        lathe([(0.001, 0), (0.2, 0.02), (0.17, 0.14), (0.1, 0.24), (0.001, 0.34)], WHITE, 8, x=cx, y=h + 0.07, z=cz)
        if i % 2 == 0: ball(cx, h + 0.42, cz, 0.09, RED, seg=6)
    for i in range(18):
        a = i * 2 * math.pi / 18; box(x + math.cos(a) * (R + 0.03), h * 0.2 + 0.08 * (i % 3), math.sin(a) * (R + 0.03), 0.16, 0.05, 0.05, SPR[i % 6], 0, a * 2 + i)
    if n:   # číslo na kulaté sušence vpředu
        cy = max(0.55, h * 0.5)
        cyl(x, cy, R + 0.05, 0.5, 0.14, COOKIE, 'z', 20, 0.04); torus(x, cy, R + 0.1, 0.44, 0.045, WHITE, 'z', seg=20, mseg=5)
        text(n, x, cy, R + 0.13, 0.62, CHOCO)
def stupne():
    cake(0, 2.0, 1.7, PINK, WHITE, '1'); cake(-4.15, 2.0, 1.05, MINT, PINK, '2'); cake(4.15, 2.0, 0.6, CHOCO, PINK, '3')
    for sx in (-1, 1):   # lízátka mezi dorty
        cyl(sx * 2.08, 1.1, -1.6, 0.06, 2.2, WHITE, 'y', 6, 0); ball(sx * 2.08, 2.5, -1.6, 0.5, GOLD if sx < 0 else BLUE, seg=14)
    ball(0, 0, 0, 0.01, WHITE)
def podstavec():
    lathe([(0.001, 0), (2.5, 0), (2.5, 0.5), (0.001, 0.5)], SPONGE, 36)
    lathe([(0.001, 0.2), (2.52, 0.2), (2.52, 0.32), (0.001, 0.32)], WHITE, 36)
    lathe([(0.001, 0.58), (1.8, 0.57), (2.45, 0.53), (2.57, 0.44), (2.57, 0.32), (2.51, 0.32), (0.001, 0.45)], T(), 36,
          wob=lambda a, i: -0.2 * max(0, math.sin(a * 9) + 0.5 * math.sin(a * 14 + 1)) / 1.5 if i in (4, 5) else 0)
    for i in range(18):
        a = i * 2 * math.pi / 18; cx, cz = math.cos(a) * 2.28, math.sin(a) * 2.28
        if abs(math.sin(a)) > 0.93 and math.sin(a) > 0: continue   # vpředu volno, aby šlehačka nezakrývala auto
        lathe([(0.001, 0), (0.2, 0.02), (0.17, 0.14), (0.1, 0.24), (0.001, 0.34)], WHITE, 8, x=cx, y=0.54, z=cz)
        if i % 3 == 0: ball(cx, 0.9, cz, 0.09, RED, seg=6)
for name, fn in [('stupne', stupne), ('podstavec', podstavec)]: export(name, fn)
