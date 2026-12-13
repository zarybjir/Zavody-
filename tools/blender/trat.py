#!/usr/bin/env python3
# ---------- Stavby u trati v Blenderu: python3 tools/blender/trat.py ----------
# plot.glb       – díl oplatkového plotu: délka 2 m (x 0…2), výška 1,3 m, tloušťka 0,5 m (z −0,5…0), líc k +Z (k silnici)
# portal.glb     – portál tunelu pro silnici o půlce šířky 8 m (hra mění měřítko v x), otvor do výšky 4 m, klenba 6,2 m
# tunel-zebro.glb – žebro klenby uvnitř tunelu pro půlku šířky 8 m
# brana-sloup.glb, brana-pas.glb – startovní brána: sloup (výška 6,2 m) a šachovnicový pás pro půlku šířky 10 m
# rampa-bok.glb  – díl zábradlí rampy: bílý válec podél z 0…1 o poloměru 0,2 m; hra ho klade po úsecích a tónuje
from spolecne import *
WAFER, WAFER_D, GREY = (0.94, 0.74, 0.42), (0.8, 0.56, 0.26), (0.72, 0.72, 0.72)

def plot():
    box(1, 0.56, -0.25, 2.0, 1.12, 0.42, WAFER, 0.04)
    for x in (0.5, 1.0, 1.5): box(x, 0.56, -0.03, 0.08, 1.0, 0.08, WAFER_D, 0)
    for y in (0.38, 0.76): box(1, y, -0.03, 2.0, 0.08, 0.08, WAFER_D, 0)
    box(1, 1.17, -0.25, 2.02, 0.17, 0.58, ICING, 0.07)
    for x in (0.45, 1.55): ball(x, 1.27, -0.25, 0.2, ICING, sy=0.8, seg=6)
    ball(1.0, 1.32, -0.25, 0.15, PINK, seg=6)

def portal():
    for sx in (-1, 1):
        for i in range(6): cyl(sx * 8.8, 0.35 + i * 0.7, 0, 0.85, 0.71, RED if i % 2 == 0 else ICING, 'y', 10, 0)
        box(sx * 8.8, -0.6, 0, 2.0, 1.4, 2.0, GINGER_D, 0.1); ball(sx * 8.8, 4.5, 0, 1.0, PINK, seg=10)
    arc = [(-8.8, 4.6), (-6.4, 5.9), (-3.2, 6.8), (0, 7.1), (3.2, 6.8), (6.4, 5.9), (8.8, 4.6)]
    for i in range(len(arc) - 1):
        (x0, y0), (x1, y1) = arc[i], arc[i + 1]
        tube((x0, y0, 0), (x1, y1, 0), 0.8, ICING, 10); tube((x0, y0 - 0.1, -0.9), (x1, y1 - 0.1, -0.9), 0.75, (0.96, 0.66, 0.77), 8)
        for t in (0.25, 0.75): ball(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - 0.75, 0.15, 0.36, ICING, sy=1.7 if t < 0.5 else 1.0, seg=6)   # stékající poleva
    for i, (x, y) in enumerate(arc[1:-1]): ball(x, y + 0.75, 0.1, 0.5, CANDY[i % 5], seg=8)
    ball(0, 8.2, 0.1, 0.8, RED, seg=10); tube((0, 8.8, 0.1), (0.25, 9.5, 0.1), 0.07, GREEN, 5)

def tunel_zebro():   # žebro klenby uvnitř tunelu (půlka šířky 8 m): oblouk z polevy s bonbony
    pts = [(-7.9, 0), (-7.9, 4), (-5.6, 5.25), (0, 6.15), (5.6, 5.25), (7.9, 4), (7.9, 0)]
    for i in range(len(pts) - 1): tube((pts[i][0], pts[i][1], 0), (pts[i + 1][0], pts[i + 1][1], 0), 0.38, ICING, 8)
    for i, (x, y) in enumerate(pts[1:-1]): ball(x, y, 0, 0.55, CANDY[i % 5], seg=8)
    for sx in (-1, 1): box(sx * 7.9, 0.3, 0, 1.0, 0.6, 1.0, PINK, 0.1)

def brana_sloup():
    box(0, -0.4, 0, 1.3, 1.6, 1.3, GINGER_D, 0.1)
    for i in range(8): cyl(0, 0.4 + (i + 0.5) * 5.8 / 8, 0, 0.42, 5.8 / 8 + 0.01, RED if i % 2 == 0 else ICING, 'y', 10, 0)
    cyl(0, 6.3, 0, 0.6, 0.25, ICING, 'y', 10); ball(0, 7.0, 0, 0.62, PINK, seg=10); ball(0, 7.75, 0, 0.3, RED, seg=8)

def brana_pas():
    n = 20
    for row in range(2):
        for c in range(n): box(-10 + (c + 0.5) * 20 / n, 5.15 + row * 0.7, 0, 20 / n, 0.7, 0.3, ICING if (row + c) % 2 else CHOCO, 0)
    box(0, 6.3, 0, 20.3, 0.3, 0.6, PINK, 0.1); box(0, 4.72, 0, 20.3, 0.16, 0.44, PINK, 0.06)
    for c in range(10): ball(-9 + c * 2, 6.2, 0.2, 0.3, PINK, sy=1.6 if c % 2 else 1.0, seg=6)
    for c in range(5): ball(-8 + c * 4, 6.65, 0, 0.36, CANDY[c], seg=8)

def rampa_bok():
    tube((0, 0, 0), (0, 0, 1), 0.2, (1, 1, 1), 8)

for name, fn in (('plot', plot), ('portal', portal), ('tunel-zebro', tunel_zebro), ('brana-sloup', brana_sloup), ('brana-pas', brana_pas), ('rampa-bok', rampa_bok)): export(name, fn)
