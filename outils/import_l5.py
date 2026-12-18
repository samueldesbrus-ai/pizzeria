"""Lot 5 (planches/l5, déc. 2026) : identités des commerçants et des gestionnaires, un personnage par planche.

Format : 1024 × 1024, fond transparent, 8 colonnes = directions dans l'ordre du jeu, 4 lignes (immobile puis 3 pas).
Générées dans Copilot avec identites/spritesheet-reference.png et les prompts du doc « Identités des commerçants
et gestionnaires ». Le découpage et le calage des pas sont ceux du lot 4 (outils/import_l4.py).

Usage : python3 outils/import_l5.py [noms]   (complète a/sprites.json, planche de contrôle /tmp/controle_l5.png)
"""
import json, os, sys
import numpy as np
from PIL import Image

ICI = os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(ICI, 'import_l4.py')).read().split('\nmeta = json.load')[0].replace('PLANCHES = [', 'PLANCHES_L4 = ['))

def silhouettes_grille(chemin):
    """Comme silhouettes(), quand des voisins se touchent (le journal de Gaston) : colonnes coupées au creux du profil
    près de chaque huitième de la largeur, lignes comme au lot 4."""
    im = Image.open(chemin).convert('RGBA'); a = np.array(im); masque = a[..., 3] > 40; H, W = masque.shape
    def coupes(prof, n, L):
        c = [0]
        for k in range(1, n):
            x = k * L // n; z = prof[x - L // (4 * n):x + L // (4 * n)]
            c.append(x - L // (4 * n) + int(np.argmin(z)))
        return c + [L]
    xs = coupes(masque.sum(0), 8, W); grille = [[None] * 8 for _ in range(4)]
    for ci in range(8):
        x0, x1 = xs[ci], xs[ci + 1]; rows = plages_colonne(masque[:, x0:x1].sum(1), 4)
        if len(rows) != 4: sys.exit(f'{os.path.basename(chemin)} colonne {ci} : {len(rows)} silhouettes')
        for ri, (y0, y1) in enumerate(rows):
            img = im.crop((x0, y0, x1, y1)); c = np.array(img)
            lab, n = ndimage.label(c[..., 3] > 40)   # on écarte les bouts du voisin coupés par la grille
            if n > 1:
                t = ndimage.sum(np.ones_like(lab), lab, range(1, n + 1)); boites = ndimage.find_objects(lab)
                g = boites[int(np.argmax(t))][0]   # rangée de la plus grande pièce : le personnage
                dedans = [k + 1 for k, b in enumerate(boites) if min(b[0].stop, g.stop) - max(b[0].start, g.start) > .6 * (b[0].stop - b[0].start)]
                garde = np.isin(lab, dedans)
                c[..., 3] = np.where(garde, c[..., 3], 0); img = Image.fromarray(c)
            img = img.crop(img.getbbox())
            al = np.array(img)[..., 3] > 40; h = al.shape[0]; bande = al[int(h * .3):int(h * .7)]
            ax = np.nonzero(bande)[1].mean() if bande.any() else img.width / 2
            grille[ri][ci] = (img, ax, False)
    return grille


PERSOS = [   # nom (= planches/l5/<nom>.png et a/<nom>.webp), hauteur dans le monde
    ('raymond', 140), ('carmela', 138), ('lulu', 142), ('germaine', 130), ('said', 140),
    ('simone', 136), ('gaston', 136), ('szwarc', 132), ('aubry', 140),
    ('firmin', 136), ('paolo', 120), ('odette', 138),
    ('giuseppe', 134),   # le vieux Giuseppe validé par Samuel (dossier de Muse, 15 déc.) : 8 directions immobiles, pas de marche
]
choix = set(sys.argv[1:])
meta = json.load(open(os.path.join(A, 'sprites.json')))
controle = []
for nom, h in PERSOS:
    chemin = os.path.join(PL, 'l5', nom + '.png')
    if (choix and nom not in choix) or not os.path.exists(chemin): continue
    try: s = silhouettes(chemin)
    except SystemExit as e: print(e, '→ découpage en grille'); s = silhouettes_grille(chemin)
    frames, npas = cycle(s[:4])
    meta['persos'][nom] = feuille(nom, frames, h, ref=frames[0][0][0])
    controle.append(nom); print(nom, npas, 'pas', meta['persos'][nom])
json.dump(meta, open(os.path.join(A, 'sprites.json'), 'w'), indent=1)

S = .55; lignes = []
for nom in controle:
    m = meta['persos'][nom]; im = Image.open(os.path.join(A, nom + '.webp')).convert('RGBA')
    cases = [im.crop((0, r * m['h'], m['w'], (r + 1) * m['h'])) for r in range(8)]
    cases += [im.crop((c * m['w'], 0, (c + 1) * m['w'], m['h'])) for c in (1, 2, 3)]
    cases += [im.crop((c * m['w'], 2 * m['h'], (c + 1) * m['w'], 3 * m['h'])) for c in (1, 2, 3)]
    lignes.append([c.resize((int(c.width * S), int(c.height * S))) for c in cases])
L = max(sum(c.width for c in l) for l in lignes); Hh = max(max(c.height for c in l) for l in lignes)
planche = Image.new('RGBA', (L + 20, Hh * len(lignes)), (232, 222, 200, 255))
for r, l in enumerate(lignes):
    x = 10
    for c in l: planche.alpha_composite(c, (x, r * Hh + Hh - c.height)); x += c.width
planche.convert('RGB').save('/tmp/controle_l5.png')
print('ok', len(controle))
