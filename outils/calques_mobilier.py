"""Détourage du mobilier pièce par pièce, pour la superposition par plans.

Chaque table est une seule image (table + chaises). On en tire des calques de la même taille, posés exactement au même endroit :
  <img>-plateau : le dessus de table (nappe, plateau, ce qui est posé dessus) — repassé par-dessus les jambes des clients assis de côté
                  ou au fond, pour que leurs genoux passent sous la table ;
  <img>-dossier : le dossier de la chaise du premier plan — repassé par-dessus le client assis de dos.
Méthode : remplissage depuis un point du dessus, arrêté par le trait sombre du dessin et borné par un contour grossier,
puis trous bouchés (objets posés) et trait d'encre repris autour.
Usage : python3 outils/calques_mobilier.py   (écrit a/*-plateau.webp, a/*-dossier.webp et /tmp/calques-mobilier.png pour contrôle)
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

A_ = Path(__file__).resolve().parents[1] / 'a'

# image : calque → (graines, contour grossier qui borne le remplissage)
CALQUES = {
    't-table4': {
        'plateau': ([(200, 230), (110, 150), (290, 150), (200, 120), (150, 270), (250, 270)],
                    [(78, 92), (322, 92), (330, 200), (322, 296), (78, 296), (70, 200)]),
        'dossier': ([(200, 370), (150, 300), (250, 300), (200, 330)],
                    [(136, 255), (266, 255), (268, 420), (134, 420)]),
    },
    'bb-table-ronde': {
        'plateau': ([(200, 100), (300, 90), (250, 140), (150, 120)],
                    [(70, 35), (395, 35), (395, 180), (70, 180)]),
    },
    't-terrasse': {
        'plateau': ([(176, 280), (130, 268), (225, 268), (165, 215)],
                    [(92, 175), (262, 175), (262, 305), (92, 305)]),
    },
}


def trait(a):
    """Les traits d'encre (sombres) qui séparent les pièces du dessin."""
    rgb = a[..., :3].astype(int); lum = rgb.mean(-1)
    return (lum < 75) | (a[..., 3] < 40)


def calque(img, graines, contour):
    a = np.array(img); h, w = a.shape[:2]
    borne = Image.new('L', (w, h)); ImageDraw.Draw(borne).polygon(contour, fill=255); borne = np.array(borne) > 0
    libre = ~trait(a) & borne
    lab, n = ndimage.label(libre)
    garde = {lab[y, x] for x, y in graines if lab[y, x]}
    m = np.isin(lab, list(garde))
    m = ndimage.binary_closing(m, iterations=2)
    m = ndimage.binary_fill_holes(m)                       # sel, cruche, basilic posés dessus
    m = ndimage.binary_dilation(m, iterations=3) & borne & (a[..., 3] > 0)   # on reprend le trait d'encre du pourtour
    out = a.copy(); out[~m, 3] = 0
    return Image.fromarray(out), m


# assise en paille sous le dossier du premier plan (elle reste sous le client)
ASSISES = {'t-table4': [(158, 300), (244, 300), (246, 366), (156, 366)]}
# plateaux ajourés : le trait coupe le remplissage, on prend la forme du plateau (ellipse) en plus
FORMES = {('t-terrasse', 'plateau'): ((176, 268), 79, 32)}


def forme(img, m, f):
    (cx, cy), rx, ry = f; h, w = m.shape; yy, xx = np.mgrid[0:h, 0:w]
    m = m | ((((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2) <= 1)
    out = np.array(img).copy(); out[~m, 3] = 0
    return Image.fromarray(out), m


def sans_paille(img, m, assise=None):
    """Le dossier seul : on retire l'assise en paille, qui reste sous le client."""
    if assise:
        z = Image.new('L', m.shape[::-1]); ImageDraw.Draw(z).polygon(assise, fill=255)
        m = m & ~(np.array(z) > 0)
        out = np.array(img).copy(); out[~m, 3] = 0
        return Image.fromarray(out), m
    a = np.array(img).astype(int); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    paille = (r > 170) & (g > 0.68 * r) & (b < 0.75 * g) & (r - b > 60)
    paille = ndimage.binary_opening(paille, iterations=1)
    lab, n = ndimage.label(paille & m)
    if n:   # la grande plage de paille de l'assise, pas les reflets du bois
        k = np.argmax(ndimage.sum(paille & m, lab, range(1, n + 1))) + 1
        assise = ndimage.binary_dilation(ndimage.binary_fill_holes(lab == k), iterations=1)
        m = m & ~assise
    out = np.array(img).copy(); out[~m, 3] = 0
    return Image.fromarray(out), m


def main():
    controle = []
    for nom, calques in CALQUES.items():
        img = Image.open(A_ / f'{nom}.webp').convert('RGBA')
        for k, (graines, contour) in calques.items():
            c, m = calque(img, graines, contour)
            if k == 'dossier': c, m = sans_paille(c, m, ASSISES.get(nom))
            if (nom, k) in FORMES: c, m = forme(img, m, FORMES[(nom, k)])
            c.save(A_ / f'{nom}-{k}.webp', lossless=True)
            vue = Image.new('RGBA', img.size, (60, 160, 90, 255)); fade = img.copy(); fade.putalpha(Image.fromarray((np.array(img)[..., 3] * .35).astype(np.uint8)))
            vue.alpha_composite(fade); vue.alpha_composite(c); controle.append(vue)
            print(nom, k, int(m.sum()))
    W = sum(v.width for v in controle) + 10 * len(controle); H = max(v.height for v in controle)
    o = Image.new('RGBA', (W, H), (255, 255, 255, 255)); x = 0
    for v in controle: o.alpha_composite(v, (x, 0)); x += v.width + 10
    o.save('/tmp/calques-mobilier.png')


if __name__ == '__main__':
    main()
