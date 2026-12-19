"""Import des planches « histoire » (1600x1600, fond blanc) au format du jeu.

Lit muse/histoire/*.png (ou $HISTOIRE_SRC), écrit les feuilles dans a/,
fusionne a/sprites.json, planches de contrôle dans /tmp/controle-histoire/.
Ces persos doivent figurer dans passantsDetoures (js/medias.js) : fond déjà détouré,
nettoieAlpha effacerait des blancs internes (cheveux de Mme Lefèvre, tablier…).

Format source : 8 colonnes = directions (face, 3/4 face droite, profil droit, 3/4 dos droite,
dos, 3/4 dos gauche, profil gauche, 3/4 face gauche) — c'est déjà l'ordre du jeu
(bas, bas-droite, droite, haut-droite, haut, haut-gauche, gauche, bas-gauche) —
x 4 lignes (immobile + 3 pas). On transpose donc colonnes->lignes.

Détourage : remplissage depuis les bords sur les blancs quasi purs (comme detoure()
d'outils/import_planches.py), liseré semi-transparent sur les presque-blancs collés au fond.
Les blancs internes enfermés (tablier, chemise) sont préservés — mais attention :
js/medias.js nettoieAlpha() supprime au runtime les zones blanches quasi pures enfermées
chez tout perso absent de passantsDetoures. Le script simule ce nettoyage et compte les
pixels qui disparaîtraient ; recommandation : ajouter ces noms à passantsDetoures.

Découpage + normalisation : repris des lots 4/5 (outils/import_l4.py, import_l5.py) —
silhouettes par profils, repli grille coupée aux creux si des voisins se touchent,
chaque ligne de pas ramenée à la taille de tête/hauteur de la ligne immobile (cycle()),
feuille() : densité 1.3, ancre pieds en bas, axe = milieu du torse.

Foulée : mesurée sur la direction « droite » (écart maximal des pieds, bande basse 18 %),
calibrée sur les persos existants : foulee ~= 0,92 x écart maximal en unités monde
(marco 62/71, bourgeoise 72/72, ramoneur 72/80, dame 60/64...).

Usage : python3 outils/import_histoire.py [noms...]   (19 déc. 2026, finalisation)
"""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.environ.get('HISTOIRE_SRC') or os.path.join(RACINE, 'muse', 'histoire')
OUT = os.path.join(RACINE, 'a')
CONTROLE = '/tmp/controle-histoire'
D = 1.3
DIRECTIONS = ['bas', 'bas-droite', 'droite', 'haut-droite', 'haut', 'haut-gauche', 'gauche', 'bas-gauche']

# nom de sortie -> (fichier source, hauteur dans le monde conseillée)
# Références existantes : marco 150, giuseppe 134 (validé), dame ~140 (150x0,93),
# bourgeoise 136 (= Mme Lefèvre actuelle, fornace.js LEFEVRE='bourgeoise'),
# ramoneur 138 (= Pujol actuel, PUJOL='ramoneur'), lyceenne 130, vendeuse 132, postier 142.
PERSOS = {
    'giuseppe':  ('giuseppe-v2.png', 134),   # hauteur déjà validée en jeu, on ne la bouge pas
    'nino':      ('nino.png',        142),   # jeune homme, un peu moins grand que Marco
    'pardessus': ('pardessus.png',   148),   # grand, chapeau compris, juste sous Marco
    'lefevre':   ('lefevre.png',     136),   # même hauteur que la bourgeoise qu'elle remplace
    'rose':      ('rose.png',        132),   # jeune fleuriste menue (vendeuse 132, lyceenne 130)
    'pujol':     ('pujol.png',       140),   # fumiste trapu, un cran au-dessus du ramoneur (138)
    # Parisiens (19 déc., demande de Samuel : appliquer la planche modèle 8x4 aux PNJ non-conformes
    # de l'atlas clients-paris) : hauteurs = celles de l'atlas, sources dans $HISTOIRE_SRC.
    'employe':   ('employe.png',     146),
    'fleuriste': ('fleuriste.png',   130),
    'yeye':      ('yeye.png',        137),
    'mecanicien': ('mecanicien.png', 140),
    'pianiste':  ('pianiste.png',    140),
    'antiquaire': ('antiquaire.png', 130),
    'artiste':   ('artiste.png',     132),
    'monsieurEcharpe': ('monsieurEcharpe.png', 135),
    'cycliste':  ('cycliste.png',    144),
    'infirmiere': ('infirmiere.png', 132),
    'magicien':  ('magicien.png',   150),   # cabaret, même traitement
    'lino':      ('lino.png',       147),
}


# ---------- détourage fond blanc (remplissage bords) ----------
def detoure(im, seuil=236):
    """Blancs quasi purs connectés au bord -> transparents ; blancs internes préservés.
    Liseré : presque-blancs collés au fond -> alpha proportionnel (anti-halo)."""
    a = np.array(im.convert('RGB')).astype(int)
    blanc = a.min(axis=2) > seuil
    lab, _ = ndimage.label(blanc)
    bord = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    fond = np.isin(lab, list(bord))
    pres = (a.min(axis=2) > 205) & ~fond & ndimage.binary_dilation(fond, iterations=2)
    alpha = np.where(fond, 0, 255).astype(np.uint8)
    alpha[pres] = (255 * (255 - a.min(axis=2)[pres]) / 50).clip(0, 255).astype(np.uint8)
    return Image.fromarray(np.dstack([a.astype(np.uint8), alpha]), 'RGBA')


def simule_nettoie_alpha(im):
    """Reproduit js/medias.js nettoieAlpha() : compte les pixels que le runtime effacerait
    si le perso n'est pas ajouté à passantsDetoures (zones blanches quasi pures enfermées)."""
    a = np.array(im).astype(int)
    bas, haut = a[..., :3].min(2), a[..., :3].max(2)
    blancs = (a[..., 3] > 45) & (bas > 247) & (haut - bas <= 9)
    lab, n = ndimage.label(blancs)
    effaces = 0
    if n:
        tailles = ndimage.sum(blancs, lab, range(1, n + 1))
        purs = ndimage.sum(bas >= 252, lab, range(1, n + 1))
        for t, p in zip(tailles, purs):
            if t >= 5 and p >= t * .55:
                effaces += int(t)
    return effaces


# ---------- découpage en silhouettes (lots 4/5, transposé) ----------
def bandes(profil):
    runs, i, n = [], 0, len(profil)
    while i < n:
        if profil[i]:
            j = i
            while j < n and profil[j]:
                j += 1
            runs.append([i, j]); i = j
        else:
            i += 1
    return runs


def plages(prof, n=None):
    """Silhouettes d'un profil ; miettes fusionnées, collées coupées au creux jusqu'à n."""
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


def cellule(im, x0, x1, y0, y1, nettoyer_voisins=False):
    img = im.crop((x0, y0, x1, y1))
    if nettoyer_voisins:   # écarte les bouts du voisin coupés par la grille (lot 5)
        c = np.array(img); lab, n = ndimage.label(c[..., 3] > 40)
        if n > 1:
            t = ndimage.sum(np.ones_like(lab), lab, range(1, n + 1))
            boites = ndimage.find_objects(lab)
            g = boites[int(np.argmax(t))][0]
            dedans = [k + 1 for k, b in enumerate(boites)
                      if min(b[0].stop, g.stop) - max(b[0].start, g.start) > .6 * (b[0].stop - b[0].start)]
            c[..., 3] = np.where(np.isin(lab, dedans), c[..., 3], 0)
            img = Image.fromarray(c)
    bb = img.getbbox()
    if bb is None:
        raise ValueError('cellule vide')
    img = img.crop(bb)
    al = np.array(img)[..., 3] > 40; h = al.shape[0]
    bande = al[int(h * .3):int(h * .7)]   # axe : milieu du torse
    ax = np.nonzero(bande)[1].mean() if bande.any() else img.width / 2
    return img, ax


def silhouettes(im):
    """-> (grille[frame][direction] = (image, axe_x, coupée_par_le_bord), méthode)"""
    a = np.array(im); masque = a[..., 3] > 40; H, W = masque.shape
    cols = [c for c in bandes(masque.sum(0)) if c[1] - c[0] > 20]
    if len(cols) == 8:
        grille = [[None] * 8 for _ in range(4)]; ok = True
        for ci, (x0, x1) in enumerate(cols):
            rows = plages(masque[:, x0:x1].sum(1), 4)
            if len(rows) != 4:
                ok = False; break
            for ri, (y0, y1) in enumerate(rows):
                img, ax = cellule(im, x0, x1, y0, y1)
                grille[ri][ci] = (img, ax, y1 >= H - 2 or y0 <= 1 or x0 <= 1 or x1 >= W - 2)
        if ok:
            return grille, 'profils'
    # repli lot 5 : grille coupée aux creux près de chaque huitième / quart
    def coupes(prof, n, L):
        c = [0]
        for k in range(1, n):
            x = k * L // n; z = prof[x - L // (4 * n):x + L // (4 * n)]
            c.append(x - L // (4 * n) + int(np.argmin(z)))
        return c + [L]
    xs = coupes(masque.sum(0), 8, W); ys = coupes(masque.sum(1), 4, H)
    grille = [[None] * 8 for _ in range(4)]
    for ci in range(8):
        for ri in range(4):
            img, ax = cellule(im, xs[ci], xs[ci + 1], ys[ri], ys[ri + 1], nettoyer_voisins=True)
            grille[ri][ci] = (img, ax, False)
    return grille, 'grille-creux'


# ---------- normalisation des pas (lot 4) ----------
def largeur_tete(img):
    al = np.array(img)[..., 3] > 40; ys = np.nonzero(al.any(1))[0]
    if not len(ys):
        return 0
    top, bas = ys[0], ys[-1]
    bande = al[top:top + max(3, int((bas - top) * .28))]
    xs = np.nonzero(bande.any(0))[0]
    return xs[-1] - xs[0] if len(xs) else 0


def cycle(bloc):
    """bloc[frame][direction] -> frames[direction][4 images], lignes de pas gardées (indices).
    Chaque ligne de pas est ramenée à la taille de l'immobile (compromis tête/hauteur,
    lot 4) ; une ligne coupée par le bord ou aux proportions trop différentes est écartée
    et remplacée par duplication selon le schéma du lot 4 (le moteur joue 1,2,3,2)."""
    tete_ref = [largeur_tete(f) for f, _, _ in bloc[0]]
    bons, gardees = [bloc[0]], [0]
    for li, l in enumerate(bloc[1:], 1):
        if any(c for _, _, c in l):
            continue
        kt = float(np.median([r / max(largeur_tete(f), 1) for (f, _, _), r in zip(l, tete_ref)]))
        kh = float(np.median([r.height / max(f.height, 1) for (f, _, _), (r, _, _) in zip(l, bloc[0])]))
        if abs(kt / kh - 1) > .2:
            continue
        k = (kt * kh) ** .5
        bons.append(l if abs(k - 1) < .02 else
                    [(f.resize((round(f.width * k), round(f.height * k)), Image.LANCZOS), ax * k, c) for f, ax, c in l])
        gardees.append(li)
    pas = bons[1:]
    if len(pas) >= 3:
        ordre = [bons[0], pas[0], pas[1], pas[2]]
    elif len(pas) == 2:
        ordre = [bons[0], pas[0], pas[1], pas[0]]
    elif len(pas) == 1:
        ordre = [bons[0], pas[0], bons[0], pas[0]]
    else:
        raise ValueError('aucun pas exploitable')
    return [[(ordre[f][d][0], ordre[f][d][1]) for f in range(4)] for d in range(8)], gardees


# ---------- feuille au format du jeu (import_planches.feuille, sortie /tmp) ----------
def feuille(frames, haut_monde, chemin):
    ref = frames[0][0][0]; s = haut_monde * D / ref.height
    lignes = [[(f.resize((max(1, round(f.width * s)), max(1, round(f.height * s))), Image.LANCZOS), ax * s)
               for f, ax in l] for l in frames]
    gauche = max(ax for l in lignes for _, ax in l)
    droite = max(f.width - ax for l in lignes for f, ax in l)
    cw = int(np.ceil(gauche + droite)) + 6
    chh = int(max(f.height for l in lignes for f, _ in l)) + 6
    cols = max(len(l) for l in lignes)
    out = Image.new('RGBA', (cw * cols, chh * len(lignes)))
    axe = int(np.ceil(gauche)) + 3
    for r, l in enumerate(lignes):
        for c, (f, ax) in enumerate(l):
            out.alpha_composite(f, (int(round(c * cw + axe - ax)), (r + 1) * chh - 3 - f.height))
    out.save(chemin, quality=88, method=6)
    return {'w': cw, 'h': chh, 'ax': axe, 'ay': chh - 3, 'cols': cols, 'rows': len(lignes), 'd': D}, out


def mesure_foulee(feuille_im, meta):
    """Écart des pieds en profil droit (ligne 2), pas 1-3, bande basse 18 % -> unités monde."""
    ecarts = []
    for c in (1, 2, 3):
        a = np.array(feuille_im.crop((c * meta['w'], 2 * meta['h'], (c + 1) * meta['w'], 3 * meta['h'])))
        m = a[..., 3] > 40; ys = np.nonzero(m.any(1))[0]
        y0, y1 = ys.min(), ys.max() + 1; h = y1 - y0
        xs = np.nonzero(m[int(y1 - .18 * h):y1].any(0))[0]
        ecarts.append(round(float(xs.max() - xs.min()) / D, 1))
    return ecarts, int(round(.92 * max(ecarts)))


def traite(nom, fichier, haut, dossier):
    im = detoure(Image.open(os.path.join(SRC, fichier)))
    grille, methode = silhouettes(im)
    hauteurs_src = [[grille[f][d][0].height for d in range(8)] for f in range(4)]
    frames, gardees = cycle(grille)
    os.makedirs(dossier, exist_ok=True)
    meta, feuille_im = feuille(frames, haut, os.path.join(dossier, nom + '.webp'))
    ecarts, foulee = mesure_foulee(feuille_im, meta)
    meta['foulee'] = foulee
    rapport = {
        'source': fichier, 'hauteur_monde': haut, 'methode_decoupe': methode,
        'lignes_pas_gardees': gardees,
        'hauteurs_cellules_source': hauteurs_src,
        'ecarts_pieds_profil_monde': ecarts, 'foulee_mesuree': foulee,
        'pixels_effaces_par_nettoieAlpha_si_non_exempte': simule_nettoie_alpha(feuille_im),
        'meta': meta,
    }
    print(f"{nom:14s} {methode:12s} pas gardés={gardees} meta={meta} "
          f"écarts={ecarts} nettoieAlpha={rapport['pixels_effaces_par_nettoieAlpha_si_non_exempte']}px")
    return meta, rapport, feuille_im


def planche_controle(resultats, chemin, fond=(232, 222, 200, 255), echelle=.62):
    """Pour chaque perso : 8 directions x 4 frames, étiquetées (direction, frame)."""
    lignes = []
    for nom, (meta, _, im) in resultats.items():
        cases = []
        for r in range(8):
            for c in range(4):
                case = im.crop((c * meta['w'], r * meta['h'], (c + 1) * meta['w'], (r + 1) * meta['h']))
                cases.append(case.resize((max(1, int(case.width * echelle)), max(1, int(case.height * echelle)))))
        lignes.append((nom, cases))
    cw = max(c.width for _, cs in lignes for c in cs) + 2
    chh = max(c.height for _, cs in lignes for c in cs) + 14
    planche = Image.new('RGBA', (cw * 32 + 90, chh * len(lignes) + 4), fond)
    d = ImageDraw.Draw(planche)
    for r, (nom, cases) in enumerate(lignes):
        d.text((4, r * chh + chh // 2), nom, fill=(60, 40, 20, 255))
        for i, c in enumerate(cases):
            x = 90 + i * cw; y = r * chh + chh - c.height
            planche.alpha_composite(c, (x, y))
            if r == 0:
                d.text((x + 2, 2), f"{['B','BD','D','HD','H','HG','G','BG'][i // 4]}.{i % 4}", fill=(60, 40, 20, 255))
    planche.convert('RGB').save(chemin)
    print('contrôle', chemin, planche.size)


if __name__ == '__main__':
    choix = set(sys.argv[1:])
    meta_all, rapports, feuilles = {}, {}, {}
    for nom, (fichier, haut) in PERSOS.items():
        if choix and nom not in choix:
            continue
        meta, rapport, im = traite(nom, fichier, haut, OUT)
        meta_all[nom] = meta; rapports[nom] = rapport; feuilles[nom] = (meta, rapport, im)
    sprites = json.load(open(os.path.join(OUT, 'sprites.json')))
    sprites['persos'].update(meta_all)
    json.dump(sprites, open(os.path.join(OUT, 'sprites.json'), 'w'), indent=1)
    os.makedirs(CONTROLE, exist_ok=True)
    json.dump(rapports, open(os.path.join(CONTROLE, 'rapport.json'), 'w'), indent=1, ensure_ascii=False)
    if feuilles:
        items = list(feuilles.items())
        planche_controle(dict(items[:3]), os.path.join(CONTROLE, 'controle-1.png'))
        if len(items) > 3:
            planche_controle(dict(items[3:]), os.path.join(CONTROLE, 'controle-2.png'))
        planche_controle(feuilles, os.path.join(CONTROLE, 'controle-fond-sombre.png'), fond=(38, 34, 44, 255))
    print('ok ->', OUT, '+ sprites.json ; contrôle', CONTROLE)
