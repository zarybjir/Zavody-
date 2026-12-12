#!/usr/bin/env python3
# ---------- Zpracování surových obrázků na herní podklady ----------
# python3 tools/art/zpracuj_obrazky.py <složka se surovými PNG> [jméno listu …]
# Vstup: obrázky z tools/art/generuj_obrazky.py; zadání a druhy listů v tools/art/obrazky.json.
#   arch    – rozřeže arch na jednotlivé kusy, zelené pozadí vyklíčuje (vyhlazená hrana, bez zeleného lemu) → assets/ui/<jméno>.png 256×256
#   textura – srovná jas, zmenší na 512×512 a udělá ji bezešvou (prolnutí s kopií posunutou o polovinu) → assets/tex/<jméno>.jpg
#   obloha  – ořízne na 2:1, zmenší na 2048×1024 a prolne levý okraj s pravým → assets/tex/obloha.jpg
# Nakonec složí kontrolní arch assets/nahled-obrazky.jpg (ikony a portréty na šachovnici, textury vydlážděné 3×3).
# Potřebuje Pillow a numpy.
import json, os, sys
import numpy as np
from PIL import Image, ImageFilter
ZDE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(ZDE, '..', '..'))
UI, TEX = os.path.join(ROOT, 'assets', 'ui'), os.path.join(ROOT, 'assets', 'tex')
IKONA, TEXTURA, OBLOHA = 256, 1024, (2048, 1024)

def rozmaz_dokola(a, r):  # Gaussovo rozmazání (přes FFT), obraz se bere jako opakovaný – vhodné pro dlaždice
    fy, fx = np.fft.fftfreq(a.shape[0])[:, None], np.fft.rfftfreq(a.shape[1])[None, :]
    jadro = np.exp(-2 * (np.pi * r) ** 2 * (fy * fy + fx * fx))
    if a.ndim == 3: jadro = jadro[..., None]
    return np.fft.irfft2(np.fft.rfft2(a, axes=(0, 1)) * jadro, s=a.shape[:2], axes=(0, 1)).astype(np.float32)

def rozmaz(a, r):  # totéž, ale s okraji zrcadlenými (obraz se neopakuje)
    p = min(int(r * 3) + 1, min(a.shape[:2]) - 1)
    return rozmaz_dokola(np.pad(a, ((p, p), (p, p)) + ((0, 0),) * (a.ndim - 2), mode='reflect'), r)[p:-p, p:-p]

# ---------- Archy: klíčování zelené a rozřezání ----------
def klicuj(rgb):
    """rgb 0..1 → (rgb bez zeleného nádechu na hranách, alfa 0..1). Pozadí = sytá zelená."""
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    zel = g - np.maximum(r, b)                      # jak moc zelená převažuje
    roh = np.concatenate([zel[:20, :20].ravel(), zel[:20, -20:].ravel(), zel[-20:, :20].ravel(), zel[-20:, -20:].ravel()])
    poz = float(np.median(roh))                     # hodnota pro čisté pozadí
    if poz < 0.25: raise SystemExit('pozadí archu není sytě zelené (rohy: %.2f) – klíčování by nefungovalo' % poz)
    t = np.clip((zel / poz - 0.35) / (0.80 - 0.35), 0, 1)
    alfa = 1 - t * t * (3 - 2 * t)
    alfa = np.clip((rozmaz(alfa, 0.7) - 0.08) / 0.84, 0, 1)          # jemně vyhladit a o chlup stáhnout hranu dovnitř
    # Zelený nádech se odstraní jen u hrany (uvnitř objektu smí zelená zůstat, třeba zelená kombinéza).
    uvnitr = np.asarray(Image.fromarray((alfa > 0.99).astype(np.uint8) * 255).filter(ImageFilter.MinFilter(9))) > 0
    g2 = np.where(uvnitr, g, np.minimum(g, np.maximum(r, b)))
    return np.dstack([r, g2, b]), alfa

def pasy(obsazeno, n):
    """Z řady pravda/nepravda vybere n souvislých pásů (drobné mezery slévá od nejmenší)."""
    idx = np.flatnonzero(obsazeno)
    if not len(idx): raise SystemExit('arch je prázdný')
    hr = np.flatnonzero(np.diff(idx) > 1)
    useky = [[idx[a], idx[b]] for a, b in zip(np.r_[0, hr + 1], np.r_[hr, len(idx) - 1])]
    useky = [u for u in useky if u[1] - u[0] >= 8] or useky      # smítka pryč
    while len(useky) > n:
        k = int(np.argmin([useky[i + 1][0] - useky[i][1] for i in range(len(useky) - 1)]))
        useky[k][1] = useky[k + 1][1]; del useky[k + 1]
    if len(useky) != n: raise SystemExit('na archu je %d pásů místo %d' % (len(useky), n))
    return useky

def do_ctverce(rgb, alfa, velikost, okraj=0.06, zare=None):
    """Výřez vystředí do čtverce s okrajem, zmenší (s přednásobenou alfou, ať hrana nechytá barvu pozadí)."""
    h, w = alfa.shape; s = int(round(max(h, w) * (1 + 2 * (okraj + (0.10 if zare else 0)))))
    pl = np.zeros((s, s, 4), np.float32); y, x = (s - h) // 2, (s - w) // 2
    pl[y:y + h, x:x + w, :3] = rgb * alfa[..., None]; pl[y:y + h, x:x + w, 3] = alfa
    im = Image.fromarray((pl * 255 + 0.5).astype(np.uint8), 'RGBa').resize((velikost, velikost), Image.LANCZOS)
    a = np.asarray(im).astype(np.float32) / 255            # přednásobené
    if zare:                                                # měkká záře za objektem
        z = np.clip(rozmaz(np.asarray(Image.fromarray((a[..., 3] * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(9))).astype(np.float32) / 255, 9) * 0.85, 0, 1)
        a = np.dstack([a[..., :3] + (1 - a[..., 3:]) * z[..., None] * np.array(zare, np.float32) / 255, a[..., 3] + (1 - a[..., 3]) * z])
    al = a[..., 3:]; nep = np.where(al > 1e-4, a[..., :3] / np.maximum(al, 1e-4), 0)
    return Image.fromarray((np.clip(np.dstack([nep, al]), 0, 1) * 255 + 0.5).astype(np.uint8), 'RGBA')

def arch(L, zdroj):
    rgb = np.asarray(Image.open(zdroj).convert('RGB')).astype(np.float32) / 255
    rgb, alfa = klicuj(rgb); plne = alfa > 0.5
    sl, rd = L['mrizka']; k = 0
    for y0, y1 in pasy(plne.sum(1) > 3, rd):
        for x0, x1 in pasy(plne[y0:y1 + 1].sum(0) > 3, sl):
            yy = np.flatnonzero(plne[y0:y1 + 1, x0:x1 + 1].sum(1) > 0); ya, yb = y0 + yy[0], y0 + yy[-1]
            m = 6; sy, sx = slice(max(ya - m, 0), yb + m + 1), slice(max(x0 - m, 0), x1 + m + 1)
            jm = L['vystupy'][k]; k += 1
            do_ctverce(rgb[sy, sx], alfa[sy, sx], IKONA, zare=(255, 244, 190) if jm == 'stit' else None).save(os.path.join(UI, jm + '.png'), optimize=True)
            print(' ', jm + '.png', 'výřez %d×%d' % (sx.stop - sx.start, sy.stop - sy.start))

# ---------- Textury: bezešvost ----------
def prolni(a, osa, pas, zachovej_kontrast=True):
    """Prolne obraz s kopií posunutou o polovinu tak, aby na sebe protější okraje navazovaly. pas = šířka přechodu (podíl rozměru)."""
    n = a.shape[osa]; b = np.roll(a, n // 2, axis=osa)
    d = np.minimum(np.arange(n) + 0.5, n - np.arange(n) - 0.5) / (n * pas)     # 0 na okraji → 1 uvnitř
    w = np.clip(d, 0, 1); w = w * w * (3 - 2 * w)
    w = w.reshape([-1 if i == osa else 1 for i in range(a.ndim)])
    if not zachovej_kontrast: return w * a + (1 - w) * b
    stred = a.mean((0, 1), keepdims=True)           # prolnutí dvou nezávislých vzorků jinak zploští kresbu
    return stred + (w * (a - stred) + (1 - w) * (b - stred)) / np.sqrt(w * w + (1 - w) * (1 - w))

def perioda(a, osa):
    """Odhad rozteče pravidelné mřížky (oplatka) autokorelací jasu podél osy (desetinné px); None, když není zřetelná."""
    p = a.mean(2).mean(1 - osa); j = np.exp(-0.5 * (np.arange(-120, 121) / 40.0) ** 2); j /= j.sum()
    p = p - np.convolve(np.pad(p, 120, mode='reflect'), j, 'valid')
    ak = np.correlate(p, p, 'full')[len(p) - 1:]; ak /= ak[0] + 1e-9
    vrch = [i for i in range(12, len(p) // 2) if ak[i] > ak[i - 1] and ak[i] >= ak[i + 1] and ak[i] > 0.3]
    if not vrch: return None
    per = float(vrch[0]); k = 2
    while per * k < len(p) * 0.7:                   # zpřesnit podle vzdálenějších vrcholů
        o = int(round(per * k)); i = o - 4 + int(np.argmax(ak[o - 4:o + 5])); per = i / k; k += 1
    return per

def textura(L, zdroj):
    im = Image.open(zdroj).convert('RGB'); w, h = im.size; s = min(w, h)
    im = im.crop(((w - s) // 2, (h - s) // 2, (w - s) // 2 + s, (h - s) // 2 + s))
    a = np.asarray(im).astype(np.float32) / 255
    if L.get('mrizkova') or L['soubor'] == 'oplatka':          # vyříznout celý sudý počet polí mřížky, jinak by se čáry na švu rozjely
        px, py = perioda(a, 1), perioda(a, 0)
        if px and py:
            nx, ny = int(s * 0.94 // px) // 2 * 2, int(s * 0.94 // py) // 2 * 2
            x0, y0 = int((s - nx * px) / 2), int((s - ny * py) / 2)
            a = a[y0:y0 + int(round(ny * py)), x0:x0 + int(round(nx * px))]; print('  mřížka: rozteč %.1f×%.1f px, polí %d×%d' % (px, py, nx, ny))
        else: print('  POZOR: rozteč mřížky se nepodařilo zjistit, šev může být vidět')
    im = Image.fromarray((a * 255 + 0.5).astype(np.uint8)).resize((TEXTURA * 2, TEXTURA * 2), Image.LANCZOS)
    a = np.asarray(im).astype(np.float32) / 255
    a = a - rozmaz(a, 160) + a.mean((0, 1))                    # srovnat nerovnoměrné světlo (vinětu, přechody)
    a = np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8)).resize((TEXTURA, TEXTURA), Image.LANCZOS)).astype(np.float32) / 255
    pas = L.get('pas', 0.22)
    a = prolni(prolni(a, 1, pas), 0, pas)
    st = a.mean((0, 1)); a = st + (a - st) * L.get('kontrast', 1.0)      # volitelné zjemnění kontrastu
    if 'jas' in L: a = a * (L['jas'] / float((a @ np.array([0.299, 0.587, 0.114], np.float32)).mean()))
    Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8)).save(os.path.join(TEX, L['soubor'] + '.jpg'), quality=88, optimize=True)
    jas = a @ np.array([0.299, 0.587, 0.114], np.float32)
    print('  %s.jpg jas %.2f, rozptyl jasu %.3f, šev %.4f (vnitřek %.4f)' % ((L['soubor'], jas.mean(), jas.std()) + sev(a)))

def sev(a):
    """Průměrný skok mezi protějšími okraji oproti průměrnému skoku mezi sousedními sloupci/řádky uvnitř."""
    okraj = (np.abs(a[:, 0] - a[:, -1]).mean() + np.abs(a[0] - a[-1]).mean()) / 2
    uvnitr = (np.abs(np.diff(a, axis=1)).mean() + np.abs(np.diff(a, axis=0)).mean()) / 2
    return float(okraj), float(uvnitr)

def obloha(L, zdroj):
    im = Image.open(zdroj).convert('RGB'); w, h = im.size
    if w / h > 2: nw = h * 2; im = im.crop(((w - nw) // 2, 0, (w - nw) // 2 + nw, h))
    else: nh = w // 2; im = im.crop((0, 0, w, nh))            # zachovat horní část (zenit), odříznout spodek
    a = np.asarray(im.resize(OBLOHA, Image.LANCZOS)).astype(np.float32) / 255
    a = prolni(a, 1, 0.12, zachovej_kontrast=False)
    Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8)).save(os.path.join(TEX, 'obloha.jpg'), quality=90, optimize=True)
    print('  obloha.jpg šev vlevo/vpravo %.4f' % float(np.abs(a[:, 0] - a[:, -1]).mean()))

# ---------- Kontrolní arch ----------
def nahled(sada):
    ui = [v for L in sada['listy'] if L['druh'] == 'arch' for v in L['vystupy']]
    tex = [L['soubor'] for L in sada['listy'] if L['druh'] == 'textura']
    ui = [u for u in ui if os.path.exists(os.path.join(UI, u + '.png'))]; tex = [t for t in tex if os.path.exists(os.path.join(TEX, t + '.jpg'))]
    sl, d, m = 7, 192, 16                                      # ikony 7 vedle sebe; dlaždice textury 192 px (3×3 = 576)
    W = sl * IKONA; ri = -(-len(ui) // sl); rt = -(-len(tex) // 3)
    ob = os.path.join(TEX, 'obloha.jpg'); ho = W // 4 if os.path.exists(ob) else 0
    H = ri * IKONA + rt * (3 * d + m) + m + ho
    yy, xx = np.mgrid[0:H, 0:W]; sach = np.where(((yy // 16) + (xx // 16)) % 2 == 0, 150, 90).astype(np.uint8)   # tmavší šachovnice: světlý lem by byl vidět
    pl = Image.fromarray(np.dstack([sach] * 3)).convert('RGBA')
    for i, u in enumerate(ui):
        im = Image.open(os.path.join(UI, u + '.png')).convert('RGBA'); pl.alpha_composite(im, ((i % sl) * IKONA, (i // sl) * IKONA))
    y0 = ri * IKONA + m; mez = (W - 3 * 3 * d) // 4
    for i, t in enumerate(tex):
        im = Image.open(os.path.join(TEX, t + '.jpg')).convert('RGBA').resize((d, d), Image.LANCZOS)
        for a in range(3):
            for b in range(3): pl.paste(im, (mez + (i % 3) * (3 * d + mez) + a * d, y0 + (i // 3) * (3 * d + m) + b * d))
    if ho:
        im = Image.open(ob).convert('RGBA').resize((W // 2, ho), Image.LANCZOS)
        pl.paste(im, (0, H - ho)); pl.paste(im, (W // 2, H - ho))                 # obloha dvakrát vedle sebe – šev je uprostřed
    pl.convert('RGB').save(os.path.join(ROOT, 'assets', 'nahled-obrazky.jpg'), quality=85, optimize=True)
    print('náhled: assets/nahled-obrazky.jpg %d×%d (%d ikon/portrétů, %d textur%s)' % (W, H, len(ui), len(tex), ', obloha' if ho else ''))

if __name__ == '__main__':
    if len(sys.argv) < 2: sys.exit('použití: zpracuj_obrazky.py <složka se surovými PNG> [list …]')
    sada = json.load(open(os.path.join(ZDE, 'obrazky.json'), encoding='utf-8'))
    os.makedirs(UI, exist_ok=True); os.makedirs(TEX, exist_ok=True)
    for L in sada['listy']:
        if len(sys.argv) > 2 and L['soubor'] not in sys.argv[2:]: continue
        zdroj = os.path.join(sys.argv[1], L['soubor'] + '.png')
        if not os.path.exists(zdroj): print(L['soubor'], '– surový obrázek chybí, přeskakuji'); continue
        print(L['soubor']); {'arch': arch, 'textura': textura, 'obloha': obloha}[L['druh']](L, zdroj)
    nahled(sada)
