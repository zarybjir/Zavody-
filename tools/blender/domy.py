#!/usr/bin/env python3
# ---------- Perníkové domy v Blenderu: python3 tools/blender/domy.py ----------
# Vyrobí assets/models/dum1.glb … dum3.glb. Potřebuje modul bpy (pip install bpy). Jeden dům = jedna síť s barvami
# ve vrcholech (bez textur). Rozměry: šířka 8 m (osa X), hloubka 6 m (čelo v z = 0, dům sahá do z = −6), stojí na y = 0
# (v Blenderu je nahoru osa Z; export ji převádí na Y). Čelo míří k +Z (k silnici). Základ sahá 2 m pod zem kvůli svahům.
import bpy, bmesh, math, os
from mathutils import Vector
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'models')
GINGER, GINGER_D, ICING, CHOCO, GLASS, PINK, RED, GREEN, YELLOW, MINT = (0.66, 0.38, 0.16), (0.52, 0.28, 0.11), (1, 0.97, 0.93), (0.33, 0.17, 0.08), (1, 0.84, 0.36), (1, 0.6, 0.76), (0.9, 0.16, 0.2), (0.3, 0.7, 0.36), (1, 0.8, 0.2), (0.6, 0.88, 0.8)
CANDY = [RED, GREEN, YELLOW, PINK, MINT]
parts = []
def done(col, bevel=0, smooth=True, seg=1):
    o = bpy.context.active_object; o['col'] = col
    if bevel: m = o.modifiers.new('b', 'BEVEL'); m.width = bevel; m.segments = seg; bpy.ops.object.modifier_apply(modifier='b')
    if smooth: bpy.ops.object.shade_smooth()
    parts.append(o); return o
# souřadnice hry (x, y nahoru, z k silnici) → Blender (x, −z, y)
def P(x, y, z): return (x, -z, y)
def box(x, y, z, w, h, d, col, bevel=0.06, rot=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=P(x, y, z)); o = bpy.context.active_object; o.scale = (w, d, h); o.rotation_euler = (0, rot, 0)
    bpy.ops.object.transform_apply(scale=True, rotation=True); return done(col, bevel)
def ball(x, y, z, r, col, sy=1.0, seg=8):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, segments=seg, ring_count=max(4, seg // 2), location=P(x, y, z)); o = bpy.context.active_object; o.scale = (1, 1, sy); bpy.ops.object.transform_apply(scale=True); return done(col)
def cyl(x, y, z, r, h, col, axis='y', seg=10, bevel=0.03):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, vertices=seg, location=P(x, y, z)); o = bpy.context.active_object
    if axis == 'z': o.rotation_euler = (math.pi / 2, 0, 0)
    if axis == 'x': o.rotation_euler = (0, math.pi / 2, 0)
    bpy.ops.object.transform_apply(rotation=True); return done(col, bevel)
def mesh(verts, faces, col, bevel=0.08):
    me = bpy.data.meshes.new('m'); me.from_pydata([P(*v) for v in verts], [], faces); me.update(); o = bpy.data.objects.new('m', me); bpy.context.collection.objects.link(o)
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
    return done(col, bevel, smooth=False)
# sedlová střecha: hřeben podél X; x0…x1, okap ve výšce y0 v z = zf a zb, hřeben ve výšce y1
def roof(x0, x1, y0, y1, zf, zb, col, t=0.35):
    zm = (zf + zb) / 2
    v = [(x0, y0, zf), (x1, y0, zf), (x1, y1, zm), (x0, y1, zm), (x0, y0, zb), (x1, y0, zb), (x0, y0 - t, zf), (x1, y0 - t, zf), (x0, y0 - t, zb), (x1, y0 - t, zb), (x0, y1 - t, zm), (x1, y1 - t, zm)]
    mesh(v, [(0, 1, 2, 3), (4, 3, 2, 5), (6, 7, 1, 0), (9, 8, 4, 5), (0, 3, 10, 6), (3, 4, 8, 10), (1, 7, 11, 2), (2, 11, 9, 5), (6, 10, 11, 7), (10, 8, 9, 11)], col, 0.1)
# stékající poleva podél předního okapu
def drips(x0, x1, y, z, n, col, r=0.3):
    for i in range(n):
        x = x0 + (i + 0.5) * (x1 - x0) / n; L = 0.55 if i % 2 else 1.0
        ball(x, y - 0.1 * L, z, r, col, sy=1.6 * L, seg=6)
def window(x, y, z, w=1.2, h=1.5, round_top=False):
    box(x, y, z, w + 0.34, h + 0.34, 0.2, ICING, 0.08); box(x, y, z + 0.06, w, h, 0.16, GLASS, 0.03)
    box(x, y, z + 0.12, 0.09, h, 0.08, ICING, 0.02); box(x, y, z + 0.12, w, 0.09, 0.08, ICING, 0.02)
    box(x, y - h / 2 - 0.22, z + 0.12, w + 0.6, 0.16, 0.36, ICING, 0.06)                     # parapet
    for i in range(3): ball(x - 0.45 + i * 0.45, y - h / 2 - 0.08, z + 0.2, 0.13, CANDY[(i + int(x * 3)) % 5], seg=6)   # bonbony na parapetu
def door(x, z, w=1.5, h=2.5, col=CHOCO):
    box(x, h / 2, z, w + 0.4, h + 0.2, 0.2, ICING, 0.08); cyl(x, h, z, (w + 0.4) / 2, 0.2, ICING, 'z', 12)
    box(x, h / 2, z + 0.06, w, h, 0.16, col, 0.03); cyl(x, h, z + 0.06, w / 2, 0.16, col, 'z', 12)
    ball(x + w * 0.3, h * 0.45, z + 0.17, 0.11, YELLOW, seg=6); ball(x, h + 0.05, z + 0.17, 0.2, RED, seg=6)
def cane(x, z, h, col=RED):
    n = 6
    for i in range(n): cyl(x, (i + 0.5) * h / n, z, 0.2, h / n + 0.01, col if i % 2 == 0 else ICING, 'y', 8, 0)
    ball(x, h, z, 0.27, col, seg=6)
def gumdrops(x0, x1, z, n):
    for i in range(n): ball(x0 + (i + 0.5) * (x1 - x0) / n, 0.02, z, 0.3, CANDY[i % 5], sy=1.15, seg=6)
def chimney(x, y, z):
    box(x, y, z, 0.9, 1.6, 0.9, GINGER_D, 0.08); box(x, y + 0.85, z, 1.15, 0.3, 1.15, ICING, 0.1)
def body(w, h, d, x=0, col=GINGER):
    box(x, h / 2 - 1.0, -d / 2, w, h + 2.0, d, col, 0.15)                                    # stěny včetně základu pod zemí
    box(x, 0.25, -d / 2 + 0.03, w + 0.12, 0.5, d + 0.06, GINGER_D, 0.08)                      # sokl
    for sx in (-1, 1):                                                                         # zvlněná poleva na nárožích
        for i in range(5): ball(x + sx * w / 2, 0.8 + i * (h - 1.2) / 4, 0.0, 0.17, ICING, seg=6)

def dum1():   # nízký dům: dvoje okna, dveře uprostřed, bílá střecha
    H = 4.2; body(7.7, H, 5.8)
    roof(-4.15, 4.15, H - 0.05, H + 2.5, 0.45, -6.25, ICING); drips(-3.9, 3.9, H - 0.2, 0.42, 9, ICING)
    door(0, 0.02); window(-2.5, 2.2, 0.02); window(2.5, 2.2, 0.02)
    gumdrops(-3.6, -1.3, 0.3, 3); gumdrops(1.3, 3.6, 0.3, 3); chimney(2.4, H + 1.9, -3.6)
    for i in range(7): ball(-3 + i, H + 2.5, -2.9, 0.22, CANDY[i % 5], seg=6)                  # bonbony na hřebeni
def dum2():   # vyšší dům s růžovou střechou a štítem k silnici
    H = 5.2; body(7.7, H, 5.8)
    roof(-4.15, 4.15, H - 0.05, H + 2.2, 0.45, -6.25, PINK); drips(-3.9, 3.9, H - 0.2, 0.42, 9, PINK)
    # vikýř se štítem nad dveřmi
    box(0, H + 0.6, -0.9, 2.6, 1.6, 2.4, GINGER, 0.1)
    mesh([(-1.6, H + 1.35, 0.5), (1.6, H + 1.35, 0.5), (0, H + 2.7, 0.5), (-1.6, H + 1.35, -2.4), (1.6, H + 1.35, -2.4), (0, H + 2.7, -2.4)], [(0, 1, 2), (3, 5, 4), (0, 2, 5, 3), (1, 4, 5, 2), (0, 3, 4, 1)], ICING, 0.1)
    cyl(0, H + 0.7, 0.34, 0.55, 0.16, ICING, 'z', 12); cyl(0, H + 0.7, 0.4, 0.4, 0.14, GLASS, 'z', 12)
    door(-2.3, 0.02, col=(0.75, 0.2, 0.25)); window(1.6, 1.9, 0.02, 1.6, 1.4); window(-2.3, 4.0, 0.02, 1.1, 1.0); window(1.6, 4.0, 0.02, 1.1, 1.0)
    gumdrops(-0.6, 3.6, 0.3, 5); cane(-3.75, 0.3, 3.2); cane(3.75, 0.3, 3.2, GREEN)
def dum3():   # obchod: velká výloha s markýzou, čokoládová střecha
    H = 4.6; body(7.7, H, 5.8, col=(0.72, 0.45, 0.2))
    roof(-4.15, 4.15, H - 0.05, H + 2.0, 0.45, -6.25, CHOCO); drips(-3.9, 3.9, H - 0.2, 0.42, 9, CHOCO); drips(-3.9, 3.9, H + 0.75, -0.9, 7, ICING, 0.24)
    box(-1.3, 1.9, 0.02, 3.9, 2.2, 0.2, ICING, 0.08); box(-1.3, 1.9, 0.08, 3.5, 1.8, 0.16, GLASS, 0.03)
    for i in range(1, 3): box(-3.05 + i * 1.17, 1.9, 0.14, 0.09, 1.8, 0.08, ICING, 0.02)
    for i in range(6):                                                                        # pruhovaná markýza
        box(-3.0 + i * 0.68, 3.25, 0.5, 0.68, 0.14, 1.1, RED if i % 2 == 0 else ICING, 0.04, rot=0)
    for i in range(3): ball(-2.3 + i, 1.35, 0.16, 0.3, CANDY[i], seg=8)                        # zboží ve výloze
    door(2.5, 0.02, 1.4, 2.4, (0.2, 0.55, 0.5)); window(2.5, 3.75, 0.02, 1.0, 0.8)
    gumdrops(-3.4, 0.8, 0.3, 5); chimney(-2.4, H + 1.5, -3.6)
    cyl(0.9, 4.05, 0.3, 0.5, 0.12, ICING, 'z', 14); cyl(0.9, 4.05, 0.36, 0.36, 0.1, PINK, 'z', 14)   # vývěsní štít (lízátko)

for name, fn in (('dum1', dum1), ('dum2', dum2), ('dum3', dum3)):
    bpy.ops.wm.read_factory_settings(use_empty=True); parts.clear(); fn()
    for o in parts:
        me = o.data; ca = me.color_attributes.new('Col', 'BYTE_COLOR', 'CORNER'); c = [v ** 1.5 for v in o['col']]   # sytější barvy (ve hře vycházely vybledle)
        zmin = min(v.co.z for v in me.vertices) if me.vertices else 0
        for li, loop in enumerate(me.loops):
            v = me.vertices[loop.vertex_index]; n = (o.matrix_world.to_3x3() @ v.normal)
            k = 0.9 + 0.1 * max(0.0, n.z) - 0.12 * max(0.0, -n.z)                               # jemné zesvětlení shora, ztmavení zdola
            ca.data[li].color = (min(1, c[0] * k), min(1, c[1] * k), min(1, c[2] * k), 1)
    bpy.ops.object.select_all(action='DESELECT')
    for o in parts: o.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.join(); o = bpy.context.active_object; o.name = o.data.name = name
    o.data.color_attributes.active_color = o.data.color_attributes['Col']; o.data.color_attributes.render_color_index = 0
    mat = bpy.data.materials.new(name); o.data.materials.clear(); o.data.materials.append(mat)
    bpy.ops.object.modifier_add(type='TRIANGULATE'); bpy.ops.object.modifier_apply(modifier=o.modifiers[-1].name)
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, name + '.glb'), export_format='GLB', use_selection=True, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_materials='EXPORT', export_yup=True, export_apply=True)
    print(name, 'trojúhelníků', len(o.data.polygons), 'rozměry', [round(v, 2) for v in o.dimensions])
