# ---------- Převod modelů ze sady Kenney Food Kit (CC0) pro dekorace: python3 tools/blender/kenney.py <složka sady> ----------
# Sada: https://opengameart.org/content/food-kit (Kenney, licence CC0). Složka sady = rozbalený archiv (obsahuje
# „Models/GLB format“). Každý vybraný model se načte, díly se spojí, barvy ze společné palety (colormap.png) se
# přepíšou do barev vrcholů (hra pak nepotřebuje texturu), model se postaví na zem do počátku, zvětší na jednotkovou
# velikost a uloží jako assets/models/s-<název>.glb. mode 'h' = sjednotit výšku, 'w' = sjednotit šířku; stand = postavit
# plochý model na hranu.
import bpy, sys, os, math
SRC = os.path.join(sys.argv[-1], 'Models', 'GLB format')
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'models')
LIST = [  # (soubor, výstup, mode, velikost, stand)
    ('pudding', 's-pudink', 'h', 1.2, False), ('cake-birthday', 's-dort', 'w', 1.5, False), ('pancakes', 's-livance', 'w', 1.5, False), ('pie', 's-kolac', 'w', 1.5, False), ('muffin', 's-muffin', 'h', 1.3, False),
    ('popsicle', 's-nanuk', 'h', 2.5, False), ('popsicle-chocolate', 's-nanuk2', 'h', 2.5, False), ('sundae', 's-pohar', 'h', 2.4, False),
    ('strawberry', 's-jahoda', 'h', 1.7, False), ('croissant', 's-rohlik', 'w', 2.0, False), ('ginger-bread', 's-pernicek', 'h', 2.0, True), ('chocolate', 's-cokolada', 'w', 2.2, True), ('donut-sprinkles', 's-kobliha', 'h', 1.9, True),
    ('whipped-cream', 's-slehacka', 'w', 1.2, False), ('cherries', 's-tresne', 'h', 1.5, False),
]
for src, out, mode, size, stand in LIST:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=os.path.join(SRC, src + '.glb'))
    meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    bpy.ops.object.select_all(action='DESELECT')
    for o in meshes: o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    if len(meshes) > 1: bpy.ops.object.join()
    o = bpy.context.active_object
    bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM'); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    if stand: o.rotation_mode = 'XYZ'; o.rotation_euler = (math.pi / 2, 0, 0); bpy.ops.object.transform_apply(rotation=True)
    me = o.data
    # barvy z palety do vrcholů
    img = next((i for i in bpy.data.images if i.size[0] > 0), None); W, H = img.size; px = list(img.pixels)
    uv = me.uv_layers.active.data; ca = me.color_attributes.new('Col', 'BYTE_COLOR', 'CORNER')
    for li in range(len(me.loops)):
        u, v = uv[li].uv; x = min(W - 1, max(0, int(u % 1.0 * W))); y = min(H - 1, max(0, int(v % 1.0 * H))); i = (y * W + x) * 4
        ca.data[li].color = (px[i] ** 1.6, px[i + 1] ** 1.6, px[i + 2] ** 1.6, 1)
    while me.uv_layers: me.uv_layers.remove(me.uv_layers[0])
    # na zem, do středu, jednotková velikost
    xs = [v.co.x for v in me.vertices]; ys = [v.co.y for v in me.vertices]; zs = [v.co.z for v in me.vertices]
    cx, cy, z0 = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2, min(zs)
    k = size / ((max(zs) - z0) if mode == 'h' else max(max(xs) - min(xs), max(ys) - min(ys)))
    for v in me.vertices: v.co = ((v.co.x - cx) * k, (v.co.y - cy) * k, (v.co.z - z0) * k)
    me.color_attributes.active_color = ca; me.color_attributes.render_color_index = 0
    me.materials.clear(); me.materials.append(bpy.data.materials.new(out)); o.name = me.name = out
    bpy.ops.object.modifier_add(type='TRIANGULATE'); bpy.ops.object.modifier_apply(modifier=o.modifiers[-1].name)
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, out + '.glb'), export_format='GLB', use_selection=True, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_materials='EXPORT', export_yup=True, export_apply=True, export_texcoords=False)
    print(out, 'trojúhelníků', len(me.polygons), 'rozměry', [round(d, 2) for d in o.dimensions])
