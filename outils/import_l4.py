"""Lot 4 (planches/l4, déc. 2026) : vingt habitants de Paris, deux par planche.

Format des planches : 1254 × 1254, fond transparent, 8 colonnes = directions dans l'ordre du jeu
(bas, bas-droite, droite, haut-droite, haut, haut-gauche, gauche, bas-gauche), lignes 0-3 = 1er personnage
(immobile puis 3 pas), lignes 4-7 = 2e personnage. La grille n'est pas régulière et certaines lignes
rapetissent : on repère les 64 silhouettes, on les range par ligne et par colonne, puis on ramène
chaque ligne à la taille de la ligne immobile.

Usage : python3 outils/import_l4.py   (complète a/sprites.json, écrit une planche de contrôle /tmp/controle_l4.png)
"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage

ICI = os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(ICI, 'import_planches.py')).read().split('\nmeta = {')[0])   # A, PL, D, feuille

PLANCHES = [   # fichier, (nom, hauteur dans le monde) × 2
    ('planche_de_sprites_marin_et_jazzman.png', ('marin', 140), ('jazzman', 144)),
    ('sprite_chibi_du_photographe_et_de_la_secrétaire.png', ('photographe', 140), ('secretaire', 134)),
    ('sprite_sheet_facteur_et_vendeuse_en_mouvement.png', ('postier', 142), ('vendeuse', 132)),
    ('sprite_sheet_professor_et_hippie_flower_power.png', ('professeur', 142), ('hippie', 134)),
    ('sprites_animés_du_paris_des_années_60.png', ('glacier', 140), ('lyceenne', 130)),
    ('sprites_de_marche_parisienne_rétro.png', ('poete', 140), ('elegante', 136)),
    ('sprites_de_marche_parisiens_ramoneur_et_bourgeoi.png', ('ramoneur', 138), ('bourgeoise', 136)),
    ('sprites_rétro_parisiens_disquaire_et_rocker_yéyé.png', ('disquaire', 142), ('rocker', 140)),
    ('spritesheet_rétro_parisien_bouquiniste_et_coutur.png', ('bouquiniste', 140), ('couturiere', 132)),
    ('spritesheet_rétro_parisien_concierge_et_maman_au.png', ('concierge', 140), ('maman', 134)),
    # planche de 1024 × 1536 à trois personnages : 4 lignes, puis 3, puis 3
    ('trois_habitants_yeye_moustachu_rousse.png', ('pois', 130, 4), ('moustachu', 140, 3), ('rousse', 132, 3)),
]


def bandes(profil):
    """Plages non vides d'un profil (somme de l'alpha sur une ligne ou une colonne)."""
    runs, i, n = [], 0, len(profil)
    while i < n:
        if profil[i]:
            j = i
            while j < n and profil[j]: j += 1
            runs.append([i, j]); i = j
        else: i += 1
    return runs


def plages_colonne(prof, n=None):
    """Silhouettes d'une colonne (plages du profil vertical). Les miettes rejoignent leur voisine ;
    si n est donné, deux silhouettes collées sont coupées au creux jusqu'à en avoir n."""
    rows = [r for r in bandes(prof) if prof[r[0]:r[1]].sum() > 30]
    while len(rows) > 1 and min(r[1] - r[0] for r in rows) < 25:
        k = min(range(len(rows)), key=lambda i: rows[i][1] - rows[i][0])
        j = k - 1 if k == len(rows) - 1 or (k > 0 and rows[k][0] - rows[k - 1][1] < rows[k + 1][0] - rows[k][1]) else k + 1
        a, b = sorted((j, k)); rows[a:b + 1] = [[rows[a][0], rows[b][1]]]
    while n and len(rows) < n:
        r = max(rows, key=lambda r: r[1] - r[0]); h = r[1] - r[0]
        zone = prof[r[0] + int(h * .3):r[0] + int(h * .7)]
        coupe = r[0] + int(h * .3) + int(np.argmin(zone))
        k = rows.index(r); rows[k:k + 1] = [[r[0], coupe], [coupe, r[1]]]
    return rows


def silhouettes(chemin):
    """Toutes les silhouettes de la planche, rangées [ligne][colonne] = (image, ancre_x, coupée_par_le_bord).
    Colonnes : les 8 plages du profil horizontal. Lignes : 7 ou 8 selon la planche (le 2e personnage
    n'a parfois que 3 lignes) ; le nombre retenu est celui de la majorité des colonnes."""
    im = Image.open(chemin).convert('RGBA'); a = np.array(im)
    masque = a[..., 3] > 40; H = masque.shape[0]
    cols = [c for c in bandes(masque.sum(0)) if c[1] - c[0] > 20]
    if len(cols) != 8: sys.exit(f'{os.path.basename(chemin)} : {len(cols)} colonnes')
    profils = [masque[:, x0:x1].sum(1) for x0, x1 in cols]
    comptes = [len(plages_colonne(p)) for p in profils]
    n = max(set(comptes), key=comptes.count)
    grille = [[None] * 8 for _ in range(n)]
    for ci, ((x0, x1), prof) in enumerate(zip(cols, profils)):
        rows = plages_colonne(prof, n)
        if len(rows) != n: sys.exit(f'{os.path.basename(chemin)} colonne {ci} : {len(rows)} silhouettes au lieu de {n}')
        for ri, (y0, y1) in enumerate(rows):
            img = im.crop((x0, y0, x1, y1)); img = img.crop(img.getbbox())
            al = np.array(img)[..., 3] > 40; h = al.shape[0]
            bande = al[int(h * .3):int(h * .7)]   # l'axe : le milieu du torse, stable d'une image à l'autre
            ax = np.nonzero(bande)[1].mean() if bande.any() else img.width / 2
            grille[ri][ci] = (img, ax, y1 >= H - 2 or y0 <= 1)
    return grille


def largeur_tete(img):
    """Largeur de la tête : le haut de la silhouette (28 %), que les bras n'atteignent pas."""
    al = np.array(img)[..., 3] > 40; ys = np.nonzero(al.any(1))[0]
    if not len(ys): return 0
    top, bas = ys[0], ys[-1]; bande = al[top:top + max(3, int((bas - top) * .28))]
    xs = np.nonzero(bande.any(0))[0]
    return xs[-1] - xs[0] if len(xs) else 0


def cycle(bloc):
    """Lignes d'un personnage (immobile + 1 à 3 pas) → 4 images par direction.
    Chaque ligne est ramenée à la taille de tête de l'immobile (la tête ne doit pas gonfler pendant la marche ;
    les planches dessinent les lignes du bas plus petites, avec d'autres proportions). Une ligne coupée par le bord
    est écartée. L'immobile n'entre jamais dans la marche : le moteur joue les images 1, 2, 3, 2."""
    tete_ref = [largeur_tete(f) for f, _, _ in bloc[0]]
    bons = [bloc[0]]
    for l in bloc[1:]:
        if any(c for _, _, c in l): continue   # coupée par le bord de la planche
        kt = float(np.median([r / max(largeur_tete(f), 1) for (f, _, _), r in zip(l, tete_ref)]))   # pour caler la tête
        kh = float(np.median([r.height / max(f.height, 1) for (f, _, _), (r, _, _) in zip(l, bloc[0])]))   # pour caler la hauteur
        if abs(kt / kh - 1) > .2: continue   # proportions trop différentes (lignes « miniatures » du bas des planches)
        k = (kt * kh) ** .5   # compromis : la tête et la hauteur s’écartent chacune de 9 % au plus
        bons.append(l if abs(k - 1) < .02 else [(f.resize((round(f.width * k), round(f.height * k)), Image.LANCZOS), ax * k, c) for f, ax, c in l])
    pas = bons[1:]
    if len(pas) >= 3: ordre = [bons[0], pas[0], pas[1], pas[2]]
    elif len(pas) == 2: ordre = [bons[0], pas[0], pas[1], pas[0]]   # deux pas qui alternent
    elif len(pas) == 1: ordre = [bons[0], pas[0], bons[0], pas[0]]  # un seul pas : planche à compléter
    else: sys.exit('aucun pas exploitable')
    return [[(ordre[f][d][0], ordre[f][d][1]) for f in range(4)] for d in range(8)], len(pas)


meta = json.load(open(os.path.join(A, 'sprites.json')))
controle = []
for fichier, *gens in PLANCHES:
    s = silhouettes(os.path.join(PL, 'l4', fichier))
    if len(gens[0]) == 3:            # nombre de lignes donné pour chacun
        blocs, i = [], 0
        for g in gens: blocs.append(s[i:i + g[2]]); i += g[2]
    else:
        blocs = [s[:4], s[4:]]      # le 1er personnage a toujours 4 lignes, le 2e prend le reste (3 ou 4)
    for (nom, h, *_), bloc in zip(gens, blocs):
        frames, npas = cycle(bloc)
        meta['persos'][nom] = feuille(nom, frames, h, ref=frames[0][0][0])
        controle.append(nom); print(nom, npas, 'pas', meta['persos'][nom])
json.dump(meta, open(os.path.join(A, 'sprites.json'), 'w'), indent=1)

# planche de contrôle : pour chacun, les 8 directions immobiles puis la marche vers le bas et vers la droite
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
planche.convert('RGB').save('/tmp/controle_l4.png')
print('ok', len(controle))
