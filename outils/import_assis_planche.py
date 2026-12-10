"""Importe une planche de poses assises dessinée à part (Copilot / ChatGPT), 3 colonnes × 2 lignes :
colonnes = face, profil (vers la droite), trois quarts dos (vers la droite) ; ligne 1 = assis, ligne 2 = il mange.

Fond blanc retiré par remplissage depuis les bords (le trait sombre arrête le remplissage : un chapeau blanc reste entier).
Échelle : celle du personnage debout, calée sur la largeur du haut de la tête (même chapeau, même coiffure).
Point d'assise : profil et dos = dessous de la cuisse ; face (place du fond) = le ventre, pour que la nappe cache les hanches.
Usage : python3 outils/import_assis_planche.py nom planche.png [--controle]
"""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage

A_ = Path(__file__).resolve().parents[1] / 'a'


def detoure(im):
    a = np.array(im.convert('RGBA')).astype(int); rgb = a[..., :3]
    blanc = (rgb.min(-1) > 238) & (rgb.max(-1) - rgb.min(-1) < 14)
    lab, n = ndimage.label(blanc)
    bord = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    tailles = ndimage.sum(blanc, lab, range(1, n + 1))
    enclos = [k + 1 for k, t in enumerate(tailles) if t > 25 and (rgb.min(-1)[lab == k + 1] > 246).mean() > .8]   # le blanc pris entre le bras et le cou
    fond = np.isin(lab, list(bord) + enclos)
    # liseré clair laissé par l'anticrénelage : alpha selon la clarté
    proche = ndimage.binary_dilation(fond, iterations=2) & ~fond
    alpha = np.where(fond, 0, 255).astype(float)
    clair = rgb.min(-1)
    alpha[proche] = np.clip((255 - clair[proche]) / (255 - 170) * 255, 0, 255)
    a[..., 3] = alpha
    return Image.fromarray(a.astype(np.uint8))


def figures(im):
    """Les six personnages, de gauche à droite puis de haut en bas."""
    a = np.array(im)[..., 3] > 30
    lab, n = ndimage.label(ndimage.binary_dilation(a, iterations=3))
    boites = ndimage.find_objects(lab); tailles = ndimage.sum(a, lab, range(1, n + 1))
    garde = sorted([(b, t) for b, t in zip(boites, tailles)], key=lambda bt: -bt[1])[:6]
    garde = [b for b, _ in garde]
    garde.sort(key=lambda b: (b[0].start > im.height / 2, b[1].start))
    return [im.crop((b[1].start, b[0].start, b[1].stop, b[0].stop)) for b in garde]


def largeur_haut(img, part=.22):
    a = np.array(img)[..., 3] > 60; ys = np.where(a.any(1))[0]
    t = a[ys[0]: ys[0] + int((ys[-1] - ys[0]) * part)]; xs = np.where(t.any(0))[0]
    return xs[-1] - xs[0]


def assise(img, vue):
    """y du point d'assise et x des hanches, mesurés sur la silhouette."""
    a = np.array(img)[..., 3] > 60; h, w = a.shape
    larg = a.sum(1); ys = np.where(larg)[0]; haut, bas = ys[0], ys[-1]
    if vue == 'face':
        y = haut + int((bas - haut) * .66)          # le ventre
        xs = np.where(a[y])[0]; return y, (xs[0] + xs[-1]) / 2
    # la cuisse : la ligne la plus large du bas du corps ; l'assise est sous elle
    zone = range(haut + int((bas - haut) * .55), bas - int((bas - haut) * .12))
    yl = max(zone, key=lambda y: larg[y])
    y = yl
    while y < bas and larg[y] > larg[yl] * .8: y += 1
    xs = np.where(a[y - 3])[0]
    return y - 2, xs[0] + (xs[-1] - xs[0]) * .35


def importe(nom, chemin, controle=False):
    m = json.load(open(A_ / 'sprites.json'))['persos'][nom]
    debout = Image.open(A_ / f'{nom}.webp').convert('RGBA').crop((0, 0, m['w'], m['h']))
    ref = largeur_haut(debout) / m['d']                       # en unités du monde
    figs = figures(detoure(Image.open(chemin)))
    assert len(figs) == 6, len(figs)
    k = ref / np.mean([largeur_haut(f) for f in figs[:3]])   # une seule échelle pour les six
    vues = ['face', 'profil', 'dos']
    J = json.load(open(A_ / 'assis.json')); At = Image.open(A_ / 'assis.webp').convert('RGBA')
    y0 = At.height + 4; x = 0; ligneH = 0; places = []; J[nom] = {v: [] for v in vues}; repere = {}
    for i, f in enumerate(figs):
        v = vues[i % 3]
        f = f.resize((round(f.width * k), round(f.height * k)), Image.LANCZOS)
        bb = f.getbbox(); f = f.crop(bb)
        if i < 3: ay, ax = assise(f, v); repere[v] = (f.height - ay, ax)
        else: ay, ax = f.height - repere[v][0], repere[v][1]   # il mange : mêmes jambes, même assise (comptée depuis les pieds)
        if x + f.width > At.width: x = 0; y0 += ligneH + 4; ligneH = 0
        places.append((f, x, y0)); J[nom][v].append([x, y0, f.width, f.height, round(ax), round(ay)]); x += f.width + 4; ligneH = max(ligneH, f.height)
    if controle:
        o = Image.new('RGBA', (sum(p[0].width + 30 for p in places), max(p[0].height for p in places) + 20), (244, 238, 226, 255)); xx = 0
        for (f, _, _), (v, e) in zip(places, [(vues[i % 3], J[nom][vues[i % 3]][i // 3]) for i in range(6)]):
            o.alpha_composite(f, (xx, 10)); from PIL import ImageDraw; d = ImageDraw.Draw(o)
            d.line((xx, 10 + e[5], xx + f.width, 10 + e[5]), fill=(200, 0, 0)); d.line((xx + e[4], 10, xx + e[4], o.height), fill=(0, 0, 200)); xx += f.width + 30
        o.resize((o.width * 3, o.height * 3)).save('/tmp/assis-import.png'); print('/tmp/assis-import.png', k)
        return
    N = Image.new('RGBA', (At.width, y0 + ligneH + 2)); N.alpha_composite(At)
    for f, xx, yy in places: N.alpha_composite(f, (xx, yy))
    N.save(A_ / 'assis.webp', quality=90, method=6); open(A_ / 'assis.json', 'w').write(json.dumps(J, separators=(',', ':')))
    print('importé', nom, 'échelle', round(k, 3), N.size)


if __name__ == '__main__':
    importe(sys.argv[1], sys.argv[2], '--controle' in sys.argv)
