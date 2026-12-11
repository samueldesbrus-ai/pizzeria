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
                    [(136, 262), (150, 252), (200, 254), (252, 252), (262, 262), (264, 420), (134, 420)]),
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


# plateaux ajourés : le trait coupe le remplissage, on prend la forme du plateau (ellipse) en plus
FORMES = {('t-terrasse', 'plateau'): ((176, 268), 79, 32)}


def forme(img, m, f):
    (cx, cy), rx, ry = f; h, w = m.shape; yy, xx = np.mgrid[0:h, 0:w]
    m = m | ((((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2) <= 1)
    out = np.array(img).copy(); out[~m, 3] = 0
    return Image.fromarray(out), m


def plage(a, graines, borne):
    """Une plage du dessin (paille, nappe…) prise par remplissage depuis des graines, arrêtée par le trait d'encre."""
    lab, n = ndimage.label(~trait(a) & borne)
    m = np.isin(lab, [lab[y, x] for x, y in graines if lab[y, x]])
    return ndimage.binary_dilation(ndimage.binary_fill_holes(ndimage.binary_closing(m, iterations=2)), iterations=1)


def dossier_bois(img, contour):
    """Le dossier vu de dos : tout le bois de la chaise (montants, barreau du haut, traverse, pieds) et son trait,
    sans la paille de l'assise ni la nappe derrière. Paille et nappe sont prises comme des plages entières
    (remplissage arrêté par le trait), le bois reste opaque."""
    a = np.array(img); h, w = a.shape[:2]
    z = Image.new('L', (w, h)); ImageDraw.Draw(z).polygon(contour, fill=255); borne = np.array(z) > 0
    paille = plage(a, PAILLE['t-table4'], borne)
    nappe = plage(a, NAPPE_DERRIERE['t-table4'], np.ones_like(borne))
    # la tranche de l'assise (le bord de paille le plus proche de nous) reste devant le client : on garde le bas de la plage de paille
    ys = np.where(paille.any(1))[0]; bas = np.zeros_like(paille)
    for x in np.where(paille.any(0))[0]:
        col = np.where(paille[:, x])[0]; bas[max(col[-1] - TRANCHE, col[0]):col[-1] + 1, x] = True
    m = borne & (a[..., 3] > 30) & (~paille | bas) & ~nappe
    lab, n = ndimage.label(m)
    tailles = ndimage.sum(m, lab, range(1, n + 1)); m = np.isin(lab, [i + 1 for i, t in enumerate(tailles) if t > 150])
    out = a.copy(); out[~m, 3] = 0
    return Image.fromarray(out), m


TRANCHE = 9   # épaisseur de la tranche de paille gardée devant le client (px de l'image)
# graines : la paille de l'assise vue entre les montants, la nappe qui dépasse au-dessus du dossier
PAILLE = {'t-table4': [(200, 300), (175, 310), (225, 310), (200, 330), (185, 345), (215, 345), (165, 295), (235, 295), (200, 285)]}
NAPPE_DERRIERE = {'t-table4': [(200, 250), (150, 252), (250, 252), (130, 270), (272, 270), (125, 255), (275, 255)]}


# ce qui est posé sur la table (cruche, basilic, salière), pris par sa couleur (vert, faïence claire) dans une boîte
OBJETS = {'t-table4': (146, 76, 252, 194), 't-terrasse': (130, 168, 218, 276, 130)}   # 5e valeur : seuil du bleu pour la faïence claire (la paille de la chaise du fond ne doit pas passer)


def objets_poses(a, boite):
    h, w = a.shape[:2]; x0, y0, x1, y1 = boite[:4]; clair = boite[4] if len(boite) > 4 else 170; z = np.zeros((h, w), bool); z[y0:y1, x0:x1] = True
    r, g, b, al = [a[..., i].astype(int) for i in range(4)]
    m = z & (al > 30) & ((g > r * .92) | ((b > clair) & (r > 200) & (g > 175)))
    m = ndimage.binary_fill_holes(ndimage.binary_closing(m, iterations=4))   # la cruche entière, rayures et col compris
    lab, n = ndimage.label(m); t = ndimage.sum(m, lab, range(1, n + 1)); m = np.isin(lab, [i + 1 for i, v in enumerate(t) if v > 40])
    paille = (r > 195) & (g > .62 * r) & (g < .93 * r) & (b < 150)   # brins de paille de la chaise du fond, pris dans la boîte
    return ndimage.binary_dilation(m, iterations=2) & z & (al > 0) & ~(paille & ~ndimage.binary_erosion(m, iterations=2))


def main():
    controle = []
    for nom, calques in CALQUES.items():
        img = Image.open(A_ / f'{nom}.webp').convert('RGBA')
        for k, (graines, contour) in calques.items():
            c, m = dossier_bois(img, contour) if k == 'dossier' else calque(img, graines, contour)
            if k == 'plateau' and nom in OBJETS:   # la cruche et la salière ; pas les montants de la chaise du premier plan
                a = np.array(img); m = ndimage.binary_fill_holes(m | objets_poses(a, OBJETS[nom]))
                if 'dossier' in CALQUES[nom]: m &= ~dossier_bois(img, CALQUES[nom]['dossier'][1])[1]
                lab, n = ndimage.label(m); t = ndimage.sum(m, lab, range(1, n + 1)); m = np.isin(lab, [i + 1 for i, v in enumerate(t) if v > 80])
                o = a.copy(); o[~m, 3] = 0; c = Image.fromarray(o)
            if (nom, k) in FORMES: c, m = forme(img, m, FORMES[(nom, k)])
            if (nom, k) in FORMES and nom in OBJETS: a = np.array(img); m = m | objets_poses(a, OBJETS[nom]); o = a.copy(); o[~m, 3] = 0; c = Image.fromarray(o)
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
