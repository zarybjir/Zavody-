#!/usr/bin/env python3
# ---------- Perníkové domy v Blenderu: python3 tools/blender/domy.py ----------
# Vyrobí assets/models/dum1.glb … dum3.glb. Potřebuje modul bpy (pip install bpy). Jeden dům = jedna síť s barvami
# ve vrcholech (bez textur). Rozměry: šířka 8 m (osa X), hloubka 6 m (čelo v z = 0, dům sahá do z = −6), stojí na y = 0
# (v Blenderu je nahoru osa Z; export ji převádí na Y). Čelo míří k +Z (k silnici); okna a ozdoby jsou i na bocích a vzadu. Základ sahá 2 m pod zem kvůli svahům.
from spolecne import *

def body(w, h, d, x=0, col=GINGER):
    box(x, h / 2 - 1.0, -d / 2, w, h + 2.0, d, col, 0.15)                                    # stěny včetně základu pod zemí
    box(x, 0.25, -d / 2 + 0.03, w + 0.12, 0.5, d + 0.06, GINGER_D, 0.08)                      # sokl
    for sx in (-1, 1):                                                                         # zvlněná poleva na nárožích
        for i in range(5): ball(x + sx * w / 2, 0.8 + i * (h - 1.2) / 4, 0.0, 0.17, ICING, seg=6)

# zadní okap s polevou a perly polevy podél štítů (střecha: okapy v z = 0,45 a −6,25, hřeben o rh výš)
def back(H, rh, col, door_col=CHOCO):
    around(7.7, H, 5.8, door_col); drips(-3.9, 3.9, H - 0.2, -6.22, 9, col)
    for sx in (-1, 1):
        for i in range(9): t = i / 8; ball(sx * 4.17, H - 0.12 + rh * (1 - abs(2 * t - 1)), 0.45 - t * 6.7, 0.19, ICING, seg=6)
def dum1():   # nízký dům: dvoje okna, dveře uprostřed, bílá střecha
    H = 4.2; body(7.7, H, 5.8); back(H, 2.5, ICING)
    roof(-4.15, 4.15, H - 0.05, H + 2.5, 0.45, -6.25, ICING); drips(-3.9, 3.9, H - 0.2, 0.42, 9, ICING)
    door(0, 0.02); window(-2.5, 2.2, 0.02); window(2.5, 2.2, 0.02)
    gumdrops(-3.6, -1.3, 0.3, 3); gumdrops(1.3, 3.6, 0.3, 3); chimney(2.4, H + 1.9, -3.6)
    for i in range(7): ball(-3 + i, H + 2.5, -2.9, 0.22, CANDY[i % 5], seg=6)                  # bonbony na hřebeni
def dum2():   # vyšší dům s růžovou střechou a štítem k silnici
    H = 5.2; body(7.7, H, 5.8); back(H, 2.2, PINK, (0.75, 0.2, 0.25))
    roof(-4.15, 4.15, H - 0.05, H + 2.2, 0.45, -6.25, PINK); drips(-3.9, 3.9, H - 0.2, 0.42, 9, PINK)
    # vikýř se štítem nad dveřmi
    box(0, H + 0.6, -0.9, 2.6, 1.6, 2.4, GINGER, 0.1)
    mesh([(-1.6, H + 1.35, 0.5), (1.6, H + 1.35, 0.5), (0, H + 2.7, 0.5), (-1.6, H + 1.35, -2.4), (1.6, H + 1.35, -2.4), (0, H + 2.7, -2.4)], [(0, 1, 2), (3, 5, 4), (0, 2, 5, 3), (1, 4, 5, 2), (0, 3, 4, 1)], ICING, 0.1)
    cyl(0, H + 0.7, 0.34, 0.55, 0.16, ICING, 'z', 12); cyl(0, H + 0.7, 0.4, 0.4, 0.14, GLASS, 'z', 12)
    door(-2.3, 0.02, col=(0.75, 0.2, 0.25)); window(1.6, 1.9, 0.02, 1.6, 1.4); window(-2.3, 4.0, 0.02, 1.1, 1.0); window(1.6, 4.0, 0.02, 1.1, 1.0)
    gumdrops(-0.6, 3.6, 0.3, 5); cane(-3.75, 0.3, 3.2); cane(3.75, 0.3, 3.2, GREEN)
def dum3():   # obchod: velká výloha s markýzou, čokoládová střecha
    H = 4.6; body(7.7, H, 5.8, col=(0.72, 0.45, 0.2)); back(H, 2.0, CHOCO, (0.2, 0.55, 0.5))
    roof(-4.15, 4.15, H - 0.05, H + 2.0, 0.45, -6.25, CHOCO); drips(-3.9, 3.9, H - 0.2, 0.42, 9, CHOCO); drips(-3.9, 3.9, H + 0.75, -0.9, 7, ICING, 0.24)
    box(-1.3, 1.9, 0.02, 3.9, 2.2, 0.2, ICING, 0.08); box(-1.3, 1.9, 0.08, 3.5, 1.8, 0.16, GLASS, 0.03)
    for i in range(1, 3): box(-3.05 + i * 1.17, 1.9, 0.14, 0.09, 1.8, 0.08, ICING, 0.02)
    for i in range(6):                                                                        # pruhovaná markýza
        box(-3.0 + i * 0.68, 3.25, 0.5, 0.68, 0.14, 1.1, RED if i % 2 == 0 else ICING, 0.04, rot=0)
    for i in range(3): ball(-2.3 + i, 1.35, 0.16, 0.3, CANDY[i], seg=8)                        # zboží ve výloze
    door(2.5, 0.02, 1.4, 2.4, (0.2, 0.55, 0.5)); window(2.5, 3.75, 0.02, 1.0, 0.8)
    gumdrops(-3.4, 0.8, 0.3, 5); chimney(-2.4, H + 1.5, -3.6)
    cyl(0.9, 4.05, 0.3, 0.5, 0.12, ICING, 'z', 14); cyl(0.9, 4.05, 0.36, 0.36, 0.1, PINK, 'z', 14)   # vývěsní štít (lízátko)

for name, fn in (('dum1', dum1), ('dum2', dum2), ('dum3', dum3)): export(name, fn)
