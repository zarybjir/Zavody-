# ---------- Modely z Blenderu: dekorace krajiny, auta a kolo (podle cílového obrázku: čisté barvy, lesklé bonbony) ----------
# Spuštění: python3 tools/blender/krajina.py. Díly s barvou T() se ukládají zvlášť (<název>-t.glb) a hra je zabarví.
import math, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from spolecne import *
SPONGE, SPONGE_D, WAFFLE, COOKIE, PAPER, METAL, STEM, WHITE = (0.95, 0.76, 0.46), (0.9, 0.66, 0.36), (0.93, 0.74, 0.44), (0.87, 0.64, 0.36), (1, 0.9, 0.9), (0.72, 0.7, 0.86), (0.45, 0.6, 0.3), (1, 1, 1)
SPR = [RED, YELLOW, (0.35, 0.75, 1), GREEN, WHITE, (0.7, 0.5, 1)]
def sprinkles(n, R, y, sz=1, a0=0.3, L=0.1, yf=None):
    for i in range(n):
        a = a0 + i * 2 * math.pi / n; q = R * (0.75 + 0.25 * ((i * 7) % 3) / 2)
        box(math.cos(a) * q, yf(q / R) if yf else y, math.sin(a) * q * sz, L, 0.035, 0.035, SPR[i % len(SPR)], 0, a * 3)
def shine(cx, cy, cz, R, r, both=True):   # odlesk: bílá kulička zapuštěná do koule (střed, poloměr R), vyčnívá jen vrchlík
    d = (0.45, 0.62, 0.64); q = R - r + 0.045
    ball(cx + d[0] * q, cy + d[1] * q, cz + d[2] * q, r, WHITE, seg=6)
    if both: ball(cx - d[0] * q, cy + d[1] * q, cz - d[2] * q, r, WHITE, seg=6)

def kosicek():
    lathe([(0.001, 0), (0.38, 0), (0.5, 0.52), (0.001, 0.52)], PAPER, 12, rib=0.07, alt=(0.95, 0.78, 0.8))
    ell(0, 0.55, 0, 0.56, 0.24, 0.56, SPONGE, 10)
    lathe([(0.001, 0.6), (0.5, 0.62), (0.53, 0.76), (0.36, 0.9), (0.38, 0.99), (0.22, 1.1), (0.2, 1.17), (0.001, 1.27)], T(), 10)
    ball(0, 1.27, 0, 0.1, RED, seg=6); sprinkles(6, 0.5, 0.8, L=0.11)
def zmrzlina():
    lathe([(0.001, 0), (0.42, 1.25), (0.45, 1.36), (0.001, 1.36)], WAFFLE, 8)
    ball(0, 1.62, 0, 0.5, T(), seg=10); ball(0, 2.14, 0, 0.36, ICING, seg=8); ball(0, 2.48, 0, 0.09, RED, seg=6)
    shine(0, 1.62, 0, 0.5, 0.13)
def lizatko():
    cyl(0, 0.45, 0, 0.05, 0.9, ICING, 'y', 6, 0)
    ball(0, 1.2, 0, 0.5, T(), seg=18); shine(0, 1.2, 0, 0.5, 0.14)
    torus(0, 0.92, 0, 0.07, 0.03, ICING, seg=8, mseg=4)   # mašle pod hlavou
def zele():
    lathe([(0.001, 0), (1, 0), (0.97, 0.35), (0.8, 0.8), (0.5, 1.07), (0.001, 1.15)], T(), 18)
    shine(0, 0.1, 0, 1.0, 0.2)
def susenka():
    cyl(0, 0.72, 0, 1, 0.3, COOKIE, 'z', 20, 0.07)
    for i, (x, y) in enumerate([(-0.5, 1.1), (0.3, 1.25), (0.55, 0.7), (-0.15, 0.6), (-0.55, 0.45)]):
        for s in (1, -1): ball(x * s, y, 0.14 * s, 0.13, CHOCO, seg=6)
def dort():
    lathe([(0.001, 0), (1, 0), (1, 2.1), (0.001, 2.1)], SPONGE, 24)
    lathe([(0.001, 1.52), (1.012, 1.52), (1.012, 1.66), (0.001, 1.66)], PINK, 24)
    lathe([(0.001, 2.34), (0.7, 2.31), (0.98, 2.22), (1.06, 2.06), (1.06, 1.86), (0.99, 1.86), (0.001, 2.0)], T(), 24, wob=lambda a, i: -0.22 * max(0, math.sin(a * 6) + 0.5 * math.sin(a * 11 + 1)) if i in (4, 5) else 0)
    for i in range(6): a = i * math.pi / 3; ball(math.cos(a) * 0.68, 2.36, math.sin(a) * 0.68, 0.12, RED, seg=6)
    sprinkles(10, 0.5, 2.345, L=0.12)
def susenky():   # hromádka tří ležících sušenek
    for i, (x, z, r) in enumerate([(0, 0, 1.0), (0.12, -0.08, 0.92), (-0.08, 0.1, 0.85)]):
        cyl(x, 0.14 + i * 0.27, z, r, 0.26, COOKIE, 'y', 12, 0.06)
    for i in range(6): a = i * 1.05 + 0.4; ball(-0.08 + math.cos(a) * 0.5, 0.82, 0.1 + math.sin(a) * 0.5, 0.12, CHOCO, seg=6)
    for i in range(5): a = i * 1.26; ball(math.cos(a) * 0.98, 0.16, math.sin(a) * 0.98, 0.1, CHOCO, seg=6)

# ---------- auta: korba bez kol; jezdec sedí v z = −0,1, příď míří k +Z ----------
def spr(x, y, z, a, i): box(x, y, z, 0.1, 0.022, 0.034, SPR[i % 6], 0, a)   # posypka: plochý váleček ležící na polevě
def exhausts(z, y=0.42):
    plate(z, y)
    for sx in (1, -1):
        cyl(sx * 0.28, y, z, 0.085, 0.3, METAL, 'z', 12, 0.015); ball(sx * 0.3, y + 0.2, z + 0.04, 0.065, RED, seg=8)   # výfuk a koncové světlo z bonbonu
        cyl(sx * 0.28, y, z - 0.17, 0.115, 0.07, METAL, 'z', 8, 0.02); cyl(sx * 0.28, y, z - 0.2, 0.075, 0.03, YELLOW, 'z', 8, 0)
def plate(z, y):   # čokoládová tabulka mezi výfuky
    box(0, y, z - 0.13, 0.3, 0.16, 0.05, CHOCO, 0.02)
    for i in range(3): box(-0.09 + i * 0.09, y, z - 0.16, 0.07, 0.11, 0.02, (0.5, 0.28, 0.14), 0.01)
def cream(x, y, z, s=1.0):   # kopeček šlehačky s třešní a stopkou
    ell(x, y, z, 0.22 * s, 0.11 * s, 0.22 * s, ICING); ell(x, y + 0.1 * s, z, 0.16 * s, 0.09 * s, 0.16 * s, ICING, 6); ell(x, y + 0.19 * s, z, 0.09 * s, 0.07 * s, 0.09 * s, ICING, 6)
    ball(x, y + 0.33 * s, z, 0.14 * s, RED, seg=8); ball(x + 0.05 * s, y + 0.4 * s, z + 0.06 * s, 0.04 * s, WHITE, seg=6); tube((x, y + 0.44 * s, z), (x + 0.08 * s, y + 0.62 * s, z - 0.03), 0.016, STEM, 5)
def steering(y, z):
    tube((0, y - 0.12, z + 0.08), (0, y, z), 0.025, CHOCO, 5); torus(0, y, z, 0.11, 0.028, CHOCO, 'z', seg=10, mseg=5)
def bumper(z, y=0.3, w=0.5):   # nárazník: pruhovaná cukrová tyčka napříč
    n = 6
    for i in range(n): cyl(-w + (i + 0.5) * 2 * w / n, y, z, 0.07, 2 * w / n + 0.005, RED if i % 2 == 0 else ICING, 'x', 8, 0)
    for sx in (1, -1): ball(sx * w, y, z, 0.085, RED, seg=6)
def spoiler(z, y):   # oplatkové křídlo na dvou tyčkách
    for sx in (1, -1): cane_x = sx * 0.36; tube((cane_x, y - 0.3, z + 0.08), (cane_x, y, z), 0.035, ICING, 6)
    box(0, y + 0.02, z, 1.05, 0.06, 0.3, WAFFLE, 0.02); box(0, y + 0.06, z, 0.95, 0.03, 0.2, TL(), 0.01)
    for sx in (1, -1): box(sx * 0.53, y + 0.05, z, 0.05, 0.2, 0.34, T(), 0.02)
def headlights(z, y, x=0.3):
    for sx in (1, -1): ball(sx * x, y, z, 0.1, YELLOW, sy=1.0, seg=6); ball(sx * x + 0.03, y + 0.04, z + 0.07, 0.03, WHITE, seg=6)
def auto_kosicek():
    lathe([(0.001, 0.18), (0.42, 0.18), (0.6, 0.72), (0.001, 0.72)], TL(), 32, sz=1.3, rib=0.08, flat=True, alt=TL(0.8))       # papírový košíček se zřetelnými záhyby
    ell(0, 0.75, 0, 0.67, 0.19, 0.87, SPONGE, 18)                                                                     # korpus
    lathe([(0.001, 1.02), (0.3, 1.01), (0.5, 0.95), (0.62, 0.87), (0.68, 0.79), (0.58, 0.77), (0.001, 0.82)], T(), 30, sz=1.3, wob=lambda a, i: -0.12 * max(0, math.sin(a * 5) + 0.4 * math.sin(a * 9 + 1)) if i in (4, 5) else 0)   # poleva se stékajícími kapkami
    cyl(0, 1.02, -0.15, 0.33, 0.08, CHOCO, 'y', 12, 0.02)                                                             # okraj kabiny
    cream(0, 1.0, 0.6, 1.0); steering(1.2, 0.2)
    for i in range(24):
        a = 0.2 + i * 2 * math.pi / 24; q = (0.5, 0.38, 0.26)[i % 3]; spr(math.cos(a) * q, (0.945, 0.985, 1.0)[i % 3], math.sin(a) * q * 1.3, a * 3, i)
    exhausts(-0.9); bumper(0.86, 0.34, 0.42); headlights(0.84, 0.56, 0.3)
    for sx in (1, -1): ell(sx * 0.3, 1.0, -0.62, 0.13, 0.1, 0.13, ICING, 6); ball(sx * 0.3, 1.1, -0.62, 0.07, CANDY[1 + sx], seg=6)   # dva kopečky krému s bonbonem vzadu
def auto_kobliha():
    torus(0, 0.5, 0, 0.37, 0.27, SPONGE_D, sz=1.25, seg=18, mseg=8)
    torus(0, 0.6, 0, 0.37, 0.278, T(), sy=0.72, sz=1.25, seg=18, mseg=8)
    for i in range(9): a = 0.35 + i * 2 * math.pi / 9; ell(math.cos(a) * 0.63, 0.5, math.sin(a) * 0.63 * 1.25, 0.07, 0.13 + 0.05 * (i % 2), 0.07, T(), 6)   # kapky polevy po obvodu
    for i in range(14):
        a = 0.2 + i * 2 * math.pi / 14; q = 0.28 + 0.14 * (i % 2); spr(math.cos(a) * q, 0.795 - 0.025 * (i % 2), math.sin(a) * q * 1.25, a * 3, i)
    steering(1.0, 0.22); exhausts(-0.8); bumper(0.8, 0.32, 0.4); headlights(0.74, 0.62, 0.26)
    cream(0, 0.72, -0.62, 0.7)
def auto_rolada():   # roláda: válec podél jízdy, na čelech spirála krému
    cyl(0, 0.58, 0, 0.47, 1.5, SPONGE, 'z', 14, 0.05)
    for sz in (1, -1):
        cyl(0, 0.58, sz * 0.752, 0.4, 0.02, ICING, 'z', 14, 0); torus(0, 0.58, sz * 0.765, 0.27, 0.035, T(), 'z', seg=12, mseg=4); cyl(0, 0.58, sz * 0.766, 0.1, 0.02, T(), 'z', 10, 0)
    ell(0, 0.86, 0, 0.36, 0.2, 0.72, T(), 10)                                                                         # poleva nahoře
    for i in range(7): ell((0.33 if i % 2 else -0.33), 0.78, -0.6 + i * 0.2, 0.07, 0.14, 0.07, T(), 6)                # kapky
    cyl(0, 1.03, -0.15, 0.31, 0.07, CHOCO, 'y', 12, 0.02); steering(1.2, 0.2)
    for i in range(3): cream(0, 0.98, 0.3 + i * 0.2, 0.45)
    for i in range(10): a = i * 0.63; spr(math.cos(a) * 0.2, 1.05 - 0.03 * (i % 2), -0.5 + i * 0.09 if i < 4 else 0.25 + (i - 4) * 0.07, a * 3, i)
    exhausts(-0.9, 0.36); bumper(0.82, 0.3, 0.42); headlights(0.77, 0.72, 0.25)
def auto_dortik():   # klín dortu špičkou dopředu: piškot, krém, piškot, poleva
    def wedge(y0, y1, col, g=0.0, bev=0.04):
        w, zb, zf = 0.62 + g, -0.8 - g, 0.85 + g
        mesh([(-w, y0, zb), (w, y0, zb), (0.12, y0, zf), (-0.12, y0, zf), (-w, y1, zb), (w, y1, zb), (0.12, y1, zf), (-0.12, y1, zf)], [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], col, bev)
    wedge(0.2, 0.48, SPONGE); wedge(0.48, 0.6, TL(), 0.02, 0.03); wedge(0.6, 0.86, SPONGE); wedge(0.86, 0.98, T(), 0.04, 0.05)
    for i in range(5):                                                                                                # kapky polevy po bocích
        t = (i + 0.5) / 5
        for sx in (1, -1): ell(sx * (0.66 - 0.5 * t), 0.84, -0.8 + 1.65 * t, 0.06, 0.12 + 0.05 * (i % 2), 0.06, T(), 6)
    for i in range(4): ell(-0.45 + i * 0.3, 0.84, -0.84, 0.07, 0.13 + 0.05 * (i % 2), 0.06, T(), 6)
    cyl(0, 0.99, -0.2, 0.32, 0.07, CHOCO, 'y', 12, 0.02); steering(1.17, 0.14)
    cream(0, 0.97, 0.5, 0.6)
    for sx in (1, -1): cream(sx * 0.42, 0.97, -0.62, 0.5)
    for i in range(8): spr((-0.3 + (i % 4) * 0.2) * (1 - 0.1 * (i // 4)), 1.0, 0.1 + (i // 4) * 0.16, i * 1.1, i)
    exhausts(-0.88, 0.4); bumper(0.9, 0.3, 0.2); headlights(0.8, 0.7, 0.13)
def auto_makronka():   # makronka: dvě skořápky v barvě hráče, mezi nimi krém
    lathe([(0.001, 0.2), (0.5, 0.2), (0.64, 0.3), (0.66, 0.48), (0.001, 0.48)], T(), 16, sz=1.25)
    lathe([(0.001, 0.46), (0.6, 0.46), (0.63, 0.55), (0.6, 0.64), (0.001, 0.64)], ICING, 16, sz=1.25, rib=0.05)
    lathe([(0.001, 0.62), (0.66, 0.62), (0.64, 0.8), (0.48, 0.93), (0.25, 0.99), (0.001, 1.0)], T(), 16, sz=1.25)
    cyl(0, 1.0, -0.15, 0.32, 0.07, CHOCO, 'y', 12, 0.02); steering(1.19, 0.2); cream(0, 0.95, 0.5, 0.6)
    for i in range(10): a = 0.3 + i * 0.63; spr(math.cos(a) * 0.42, 0.94, math.sin(a) * 0.42 * 1.25, a * 3, i)
    exhausts(-0.88, 0.36); bumper(0.84, 0.3, 0.4); headlights(0.8, 0.55, 0.28)
def auto_kornout():   # zmrzlinový kornout položený špičkou dozadu, vpředu kopečky zmrzliny
    lathe([(0.001, 0), (0.5, 1.5), (0.52, 1.6), (0.001, 1.6)], WAFFLE, 12, flat=True).rotation_euler = (0, 0, 0)
    o = parts[-1]; o.rotation_euler = (math.pi / 2 - 0.12, 0, 0); o.location = (0, 0.95, 0.52)   # Blender: osa Y míří dozadu (−Z hry)
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.transform_apply(location=True, rotation=True)
    ball(0, 0.62, 0.62, 0.5, T(), seg=12); ball(0.2, 1.0, 0.45, 0.3, ICING, seg=8); ball(-0.22, 0.98, 0.5, 0.28, TL(), seg=8)
    shine(0, 0.62, 0.62, 0.5, 0.12, both=False)
    cyl(0, 0.93, -0.15, 0.3, 0.07, CHOCO, 'y', 12, 0.02); steering(1.12, 0.12)
    ball(0, 1.3, 0.5, 0.12, RED, seg=8); tube((0, 1.4, 0.5), (0.06, 1.55, 0.48), 0.016, STEM, 5)
    for i in range(8): a = i * 0.8; spr(math.cos(a) * 0.3, 1.02 + 0.06 * math.sin(a * 2), 0.75 + math.sin(a) * 0.2, a * 3, i)
    exhausts(-0.86, 0.34); bumper(1.05, 0.3, 0.3)
def kolo():   # osa kola je X, vnější strana +X (levá kola hra zrcadlí)
    torus(0, 0, 0, 0.23, 0.165, SPONGE, 'x', seg=24, mseg=10); torus(0.07, 0, 0, 0.23, 0.168, ICING, 'x', sx=0.62, seg=24, mseg=10)
    for i in range(8): a = i * math.pi / 4 + 0.2; ell(0.03, math.cos(a) * 0.37, math.sin(a) * 0.37, 0.07, 0.05, 0.05, ICING, 6)   # kapky polevy přes okraj
    cyl(0.02, 0, 0, 0.085, 0.24, METAL, 'x', 8, 0.01); ball(0.14, 0, 0, 0.05, YELLOW, seg=6)
    for i in range(16): a = i * math.pi / 8; q = 0.17 + 0.05 * (i % 3); box(0.172 - 0.02 * (i % 2), math.cos(a) * q, math.sin(a) * q, 0.025, 0.085, 0.032, SPR[i % 6], 0)
def kolo_m():   # jednodušší kolo pro soupeře a telefon
    torus(0, 0, 0, 0.23, 0.165, SPONGE, 'x', seg=12, mseg=6); torus(0.07, 0, 0, 0.23, 0.168, ICING, 'x', sx=0.62, seg=12, mseg=6)
    for i in range(8): a = i * math.pi / 4; box(0.172, math.cos(a) * 0.21, math.sin(a) * 0.21, 0.025, 0.085, 0.032, SPR[i % 6], 0)
def metla():   # čepička s metličkou na hlavu jezdce (počátek = temeno hlavy)
    ell(0, 0.0, 0, 0.17, 0.1, 0.17, CHOCO, 8); cyl(0, 0.13, 0, 0.035, 0.14, CHOCO, 'y', 6, 0.01); cyl(0, 0.2, 0, 0.045, 0.03, METAL, 'y', 6, 0)
    for k in range(4):
        a = k * math.pi / 4; cx, cz = math.cos(a), math.sin(a)
        half = [(cx * 0.11 * math.sin(j * math.pi / 8), 0.21 + 0.34 * (j / 8) ** 0.8, cz * 0.11 * math.sin(j * math.pi / 8)) for j in range(9)]
        for sgn in (1, -1):
            for j in range(8): p0, p1 = half[j], half[j + 1]; tube((sgn * p0[0], p0[1], sgn * p0[2]), (sgn * p1[0], p1[1], sgn * p1[2]), 0.012, METAL, 4)
for name, fn in [('k-kosicek', kosicek), ('k-zmrzlina', zmrzlina), ('k-lizatko', lizatko), ('k-zele', zele), ('k-susenka', susenka), ('k-susenky', susenky), ('k-dort', dort), ('auto-kosicek', auto_kosicek), ('auto-kobliha', auto_kobliha), ('auto-rolada', auto_rolada), ('auto-dortik', auto_dortik), ('auto-makronka', auto_makronka), ('auto-kornout', auto_kornout), ('kolo', kolo), ('kolo-m', kolo_m), ('metla', metla)]: export(name, fn)
