# ---------- Měkké domy Bonbónového města v Blenderu: python3 tools/blender/mesto.py ----------
# Vyrobí assets/models/mdum1.glb … mdum3.glb a jejich díly k zabarvení (mdum*-t.glb): tělo domu z marshmallow barví hra.
# Rozměry jako u perníkových domů (domy.py): šířka 8 m, hloubka 6 m, čelo v z = 0 míří k +Z, základ 2 m pod zemí.
import math, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from spolecne import *
JELLY = [(1, 0.35, 0.45), (1, 0.8, 0.25), (0.4, 0.85, 0.5), (0.45, 0.7, 1), (0.75, 0.55, 1)]
def soft(x, y, z, w, h, d, col, r=0.7):   # měkký kvádr se silně zaoblenými hranami
    bpy.ops.mesh.primitive_cube_add(size=1, location=P(x, y, z)); o = bpy.context.active_object; o.scale = (w, d, h); bpy.ops.object.transform_apply(scale=True); return done(col, r, True, 3)
def body(h, w=7.6, d=5.8, x=0): soft(x, h / 2 - 1.0, -d / 2, w, h + 2.0, d, T())
def shine(x, y, z, r=0.3): ell(x, y, z, r, r * 0.6, r * 0.5, (1, 1, 1), 6)
def dome(x, y, z, rx, ry, rz, col): ell(x, y, z, rx, ry, rz, col, 12); shine(x + rx * 0.35, y + ry * 0.62, z + rz * 0.5, rx * 0.14)
def sugar(x0, x1, y, z, n):   # řada cukrových perel
    for i in range(n): ball(x0 + (i + 0.5) * (x1 - x0) / n, y, z, 0.16, ICING, seg=6)
def mdum1():   # marshmallow dům s želé kopulí
    H = 4.0; body(H); around(7.6, H, 5.8, (0.95, 0.45, 0.6)); dome(0, H - 0.3, -2.9, 4.1, 2.6, 3.2, JELLY[0])
    door(0, 0.05, 1.5, 2.4, (0.95, 0.45, 0.6)); window(-2.5, 2.2, 0.05, 1.2, 1.3); window(2.5, 2.2, 0.05, 1.2, 1.3)
    sugar(-3.5, 3.5, H - 0.25, 0.1, 9); gumdrops(-3.5, -1.3, 0.35, 3); gumdrops(1.3, 3.5, 0.35, 3)
    ball(0, H + 2.5, -2.9, 0.4, JELLY[1], seg=8)
def mdum2():   # dvoupatrová věž ze dvou marshmallow, žvýkačkové koule na střeše
    body(3.2); around(7.6, 3.2, 5.8, (0.45, 0.4, 0.9)); soft(0, 4.6, -2.9, 6.6, 3.0, 5.0, ICING, 0.7); soft(0, 3.2, -2.9, 7.9, 0.5, 6.1, JELLY[3], 0.2)
    soft(0, 6.25, -2.9, 7.0, 0.5, 5.4, JELLY[0], 0.2)
    for i in range(3): dome(-2.2 + i * 2.2, 6.4, -2.9, 0.95, 1.1 + 0.25 * (i % 2), 0.95, JELLY[(i + 1) % 5])
    door(-2.2, 0.05, 1.4, 2.3, (0.45, 0.4, 0.9)); window(1.5, 1.8, 0.05, 1.8, 1.3); window(-1.6, 4.7, -0.35, 1.1, 1.1); window(1.6, 4.7, -0.35, 1.1, 1.1)
    cane(-3.7, 0.35, 3.0); cane(3.7, 0.35, 3.0, GREEN); gumdrops(-0.4, 3.4, 0.35, 4)
def mdum3():   # cukrárna: želé oblouková střecha, markýza, výloha
    H = 3.8; body(H); around(7.6, H, 5.8, (1, 0.6, 0.3))
    cyl(0, H, -2.9, 3.0, 7.7, JELLY[2], 'x', 14, 0.2); shine(1.6, H + 2.7, -1.7, 0.5)
    box(-1.3, 1.9, 0.05, 3.9, 2.2, 0.2, ICING, 0.08); box(-1.3, 1.9, 0.11, 3.5, 1.8, 0.16, GLASS, 0.03)
    for i in range(6): box(-3.0 + i * 0.68, 3.2, 0.5, 0.68, 0.14, 1.1, JELLY[0] if i % 2 == 0 else ICING, 0.04)
    for i in range(3): ball(-2.3 + i, 1.35, 0.2, 0.3, JELLY[i + 1], seg=8)
    door(2.5, 0.05, 1.4, 2.4, (1, 0.6, 0.3)); sugar(-3.5, 3.5, H - 0.2, 0.1, 9); gumdrops(-3.4, 0.8, 0.35, 5)
    cyl(2.5, 3.3, 0.3, 0.5, 0.12, ICING, 'z', 14); cyl(2.5, 3.3, 0.36, 0.36, 0.1, JELLY[4], 'z', 14)
for name, fn in [('mdum1', mdum1), ('mdum2', mdum2), ('mdum3', mdum3)]: export(name, fn)
