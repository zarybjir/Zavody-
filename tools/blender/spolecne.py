# ---------- Společné funkce pro modely z Blenderu (tools/blender/*.py) ----------
# Díly se skládají z jednoduchých těles v souřadnicích hry (x, y nahoru, z); export(name, fn) zavolá fn(), spojí díly
# do jedné sítě s barvami ve vrcholech a uloží assets/models/<name>.glb. Potřebuje modul bpy (pip install bpy).
import bpy, bmesh, math, os
from mathutils import Vector
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'models')
GINGER, GINGER_D, ICING, CHOCO, GLASS, PINK, RED, GREEN, YELLOW, MINT = (0.66, 0.38, 0.16), (0.52, 0.28, 0.11), (1, 0.97, 0.93), (0.33, 0.17, 0.08), (1, 0.84, 0.36), (1, 0.6, 0.76), (0.9, 0.16, 0.2), (0.3, 0.7, 0.36), (1, 0.8, 0.2), (0.6, 0.88, 0.8)
CANDY = [RED, GREEN, YELLOW, PINK, MINT]
parts = []
def done(col, bevel=0, smooth=True, seg=1):
    o = bpy.context.active_object
    if len(col) == 4: o['tint'] = col[3]; col = col[:3]   # díl, který hra zabarví (viz T, TL)
    o['col'] = col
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
# okno na zadní ('b', −Z) nebo boční stěně ('l' = −X, 'r' = +X); x, z = poloha na stěně
def win(x, y, z, w=1.2, h=1.4, face='b'):
    if face == 'b':
        box(x, y, z, w + 0.34, h + 0.34, 0.2, ICING, 0.08); box(x, y, z - 0.06, w, h, 0.16, GLASS, 0.03)
        box(x, y, z - 0.12, 0.09, h, 0.08, ICING, 0.02); box(x, y, z - 0.12, w, 0.09, 0.08, ICING, 0.02)
        box(x, y - h / 2 - 0.22, z - 0.12, w + 0.6, 0.16, 0.36, ICING, 0.06)
        for i in range(3): ball(x - 0.45 + i * 0.45, y - h / 2 - 0.08, z - 0.2, 0.13, CANDY[i % 5], seg=6)
    else:
        s = 1 if face == 'r' else -1
        box(x, y, z, 0.2, h + 0.34, w + 0.34, ICING, 0.08); box(x + s * 0.06, y, z, 0.16, h, w, GLASS, 0.03)
        box(x + s * 0.12, y, z, 0.08, h, 0.09, ICING, 0.02); box(x + s * 0.12, y, z, 0.08, 0.09, w, ICING, 0.02)
        box(x + s * 0.12, y - h / 2 - 0.22, z, 0.36, 0.16, w + 0.6, ICING, 0.06)
        for i in range(3): ball(x + s * 0.2, y - h / 2 - 0.08, z - 0.45 + i * 0.45, 0.13, CANDY[(i + 2) % 5], seg=6)
# zadní a boční stěny domu (šířka w, výška stěn h, hloubka d): okna, zadní dvířka, lízátkové terče na bocích, bonbony u země, perly na nárožích
def around(w, h, d, door_col=CHOCO):
    zb = -d
    win(-2.3, 2.2, zb); win(2.3, 2.2, zb)
    box(0, 1.1, zb, 1.5, 2.2, 0.2, ICING, 0.08); box(0, 1.05, zb - 0.06, 1.15, 2.0, 0.16, door_col, 0.03); ball(0.35, 1.0, zb - 0.16, 0.1, YELLOW, seg=6)
    for i in range(6): ball(-3.2 + i * 1.28, 0.02, zb - 0.3, 0.3, CANDY[(i + 2) % 5], sy=1.15, seg=6)
    for sx in (-1, 1):
        for i in range(5): ball(sx * w / 2, 0.8 + i * (h - 1.2) / 4, zb, 0.17, ICING, seg=6)
        win(sx * w / 2, 2.2, -d / 2 - 1.2, 1.1, 1.3, 'r' if sx > 0 else 'l')
        cyl(sx * (w / 2 + 0.04), 2.5, -d / 2 + 1.4, 0.6, 0.16, ICING, 'x', 12); cyl(sx * (w / 2 + 0.1), 2.5, -d / 2 + 1.4, 0.44, 0.14, CANDY[1 if sx > 0 else 3], 'x', 12)
        for i in range(4): ball(sx * (w / 2 + 0.08), 0.02, -0.9 - i * 1.35, 0.3, CANDY[(i + (2 if sx > 0 else 0)) % 5], sy=1.15, seg=6)
def cane(x, z, h, col=RED):
    n = 6
    for i in range(n): cyl(x, (i + 0.5) * h / n, z, 0.2, h / n + 0.01, col if i % 2 == 0 else ICING, 'y', 8, 0)
    ball(x, h, z, 0.27, col, seg=6)
def gumdrops(x0, x1, z, n):
    for i in range(n): ball(x0 + (i + 0.5) * (x1 - x0) / n, 0.02, z, 0.3, CANDY[i % 5], sy=1.15, seg=6)
def chimney(x, y, z):
    box(x, y, z, 0.9, 1.6, 0.9, GINGER_D, 0.08); box(x, y + 0.85, z, 1.15, 0.3, 1.15, ICING, 0.1)
def export(name, fn):
    bpy.ops.wm.read_factory_settings(use_empty=True); parts.clear(); fn()
    for o in parts:
        me = o.data; ca = me.color_attributes.new('Col', 'BYTE_COLOR', 'CORNER'); c = [v ** 1.5 for v in o['col']]   # sytější barvy (ve hře vycházely vybledle)
        zmin = min(v.co.z for v in me.vertices) if me.vertices else 0
        for li, loop in enumerate(me.loops):
            v = me.vertices[loop.vertex_index]; n = (o.matrix_world.to_3x3() @ v.normal)
            k = 0.9 + 0.1 * max(0.0, n.z) - 0.12 * max(0.0, -n.z)                               # jemné zesvětlení shora, ztmavení zdola
            ca.data[li].color = (min(1, c[0] * k), min(1, c[1] * k), min(1, c[2] * k), 1)
    # díly označené T() jdou do zvláštního souboru <name>-t.glb: hra je zabarví (barva hráče, odstín dekorace)
    for suffix, group in (('', [o for o in parts if not o.get('tint')]), ('-t', [o for o in parts if o.get('tint') == 't']), ('-l', [o for o in parts if o.get('tint') == 'l'])):
        if not group: continue
        bpy.ops.object.select_all(action='DESELECT')
        for o in group: o.select_set(True)
        bpy.context.view_layer.objects.active = group[0]; bpy.ops.object.join(); o = bpy.context.active_object; o.name = o.data.name = name + suffix
        bpy.context.scene.cursor.location = (0, 0, 0); bpy.ops.object.origin_set(type='ORIGIN_CURSOR')   # počátek modelu v počátku souřadnic
        o.data.color_attributes.active_color = o.data.color_attributes['Col']; o.data.color_attributes.render_color_index = 0
        mat = bpy.data.materials.new(name + suffix); o.data.materials.clear(); o.data.materials.append(mat)
        bpy.ops.object.modifier_add(type='TRIANGULATE'); bpy.ops.object.modifier_apply(modifier=o.modifiers[-1].name)
        bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, name + suffix + '.glb'), export_format='GLB', use_selection=True, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_materials='EXPORT', export_yup=True, export_apply=True)
        print(name + suffix, 'trojúhelníků', len(o.data.polygons), 'rozměry', [round(v, 2) for v in o.dimensions])

def T(k=1.0): return (k, k, k, 't')   # barva dílu, který zabarví hra (k = světlost); soubor <name>-t.glb
def TL(k=1.0): return (k, k, k, 'l')   # díl zabarvený světlejším odstínem téže barvy; soubor <name>-l.glb
# rotační těleso z profilu [(poloměr, výška), …] kolem svislé osy; profil má začínat i končit u osy (uzavřené těleso)
def lathe(pts, col, seg=12, x=0, y=0, z=0, sx=1, sz=1, wob=None, rib=0, flat=False, alt=None):
    if alt is not None:   # střídavé pruhy: liché díly po obvodu mají barvu alt
        _lathe(pts, col, seg, x, y, z, sx, sz, wob, rib, flat, 0); return _lathe(pts, alt, seg, x, y, z, sx, sz, wob, rib, flat, 1)
    return _lathe(pts, col, seg, x, y, z, sx, sz, wob, rib, flat, None)
def _lathe(pts, col, seg, x, y, z, sx, sz, wob, rib, flat, part):
    n = len(pts); verts = []; faces = []
    for j in range(seg):
        a = 2 * math.pi * j / seg
        for i, (r, h) in enumerate(pts):
            rr = r * (1 + (rib if j % 2 and r > 0.01 else 0)); hh = h + (wob(a, i) if wob else 0)
            verts.append(P(x + math.cos(a) * rr * sx, y + hh, z + math.sin(a) * rr * sz))
    for j in range(seg):
        k = (j + 1) % seg
        if part is not None and j % 2 != part: continue
        for i in range(n - 1): faces.append((j * n + i, k * n + i, k * n + i + 1, j * n + i + 1))
    me = bpy.data.meshes.new('l'); me.from_pydata(verts, [], faces); me.update(); o = bpy.data.objects.new('l', me); bpy.context.collection.objects.link(o)
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=0.004); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
    return done(col, smooth=not flat)
# elipsoid a prstenec (osa prstence: 'y' svisle, 'x' napříč)
def ell(x, y, z, rx, ry, rz, col, seg=8):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1, segments=seg, ring_count=max(4, seg // 2), location=P(x, y, z)); o = bpy.context.active_object; o.scale = (rx, rz, ry); bpy.ops.object.transform_apply(scale=True); return done(col)
def torus(x, y, z, R, r, col, axis='y', sx=1, sy=1, sz=1, seg=12, mseg=6):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=seg, minor_segments=mseg, location=P(x, y, z)); o = bpy.context.active_object
    if axis == 'x': o.rotation_euler = (0, math.pi / 2, 0); bpy.ops.object.transform_apply(rotation=True)
    if axis == 'z': o.rotation_euler = (math.pi / 2, 0, 0); bpy.ops.object.transform_apply(rotation=True)
    o.scale = (sx, sz, sy); bpy.ops.object.transform_apply(scale=True); return done(col)

# válec mezi dvěma body (souřadnice hry)
def tube(p0, p1, r, col, seg=8):
    a, b = Vector(P(*p0)), Vector(P(*p1)); d = b - a
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=d.length, vertices=seg, location=(a + b) / 2); o = bpy.context.active_object
    o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); bpy.ops.object.transform_apply(rotation=True); return done(col)
