"""Importe les planches ChatGPT de Samuel (dossier planches/) dans a/, au format du jeu.

Personnages : une feuille par personnage, cases identiques, pieds ancrés en bas au centre,
même densité pour tous (D pixels par unité du monde). Lignes = 8 directions
(bas, bas-droite, droite, haut-droite, haut, haut-gauche, gauche, bas-gauche).
Usage : python3 outils/import_planches.py
"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage

RAC = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
PL, A = os.path.join(RAC, 'planches'), os.path.join(RAC, 'a')
D = 1.3          # pixels d'image par unité du monde (le décor fait 1080 × 1920 unités)
HEROS = 150      # hauteur de Marco dans le monde

def detoure(im, seuil=236):
    a = np.array(im.convert('RGB')).astype(int)
    blanc = a.min(axis=2) > seuil
    lab, _ = ndimage.label(blanc)
    bord = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    fond = np.isin(lab, list(bord))
    # liseré : les pixels presque blancs collés au fond deviennent semi-transparents
    pres = (a.min(axis=2) > 205) & ~fond & ndimage.binary_dilation(fond, iterations=2)
    alpha = np.where(fond, 0, 255).astype(np.uint8)
    alpha[pres] = (255 * (255 - a.min(axis=2)[pres]) / 50).clip(0, 255).astype(np.uint8)
    return Image.fromarray(np.dstack([a.astype(np.uint8), alpha]), 'RGBA')

_SESSION = None
def detoure_ia(im):
    """Détourage par IA (rembg, modèle isnet-general-use) : enlève aussi les ombres portées et les blancs entre les pieds."""
    global _SESSION
    from rembg import remove, new_session
    if _SESSION is None: _SESSION = new_session('isnet-general-use')
    out = np.array(remove(im.convert('RGB'), session=_SESSION))
    a = out[..., 3].astype(int); a[a < 14] = 0
    out[..., 3] = a.astype(np.uint8)
    return Image.fromarray(out)

def trous(im, seuil=232, mini=200):
    """Vide les zones blanches enfermées (dossiers de chaises…), laissées par le détourage par les bords."""
    a = np.array(im); rgb = a[..., :3].astype(int)
    blanc = (rgb.min(axis=2) > seuil) & (a[..., 3] > 0)
    lab, n = ndimage.label(blanc)
    for k, s in enumerate(ndimage.sum(blanc, lab, range(1, n + 1)), 1):
        if s >= mini: a[..., 3][lab == k] = 0
    # liseré clair autour des trous
    vide = a[..., 3] == 0
    pres = ndimage.binary_dilation(vide, iterations=1) & ~vide & (rgb.min(axis=2) > 215)
    a[..., 3][pres] = 90
    return Image.fromarray(a)

def sprites(path, cols, rows, mini=400):
    """Composantes connexes rangées dans leur case. Renvoie {(l,c): (image, ancre_x dans l'image)}."""
    im = detoure(Image.open(path)); a = np.array(im); m = a[..., 3] > 0
    lab, _ = ndimage.label(ndimage.binary_dilation(m, iterations=2))
    W, H = im.size; cw, ch = W / cols, H / rows; cases = {}
    for k, sl in enumerate(ndimage.find_objects(lab), 1):
        zone = (lab[sl] == k) & m[sl]
        if zone.sum() < mini: continue
        cy, cx = ndimage.center_of_mass(zone)
        cases.setdefault((int((cy + sl[0].start) // ch), int((cx + sl[1].start) // cw)), []).append((sl, k))
    out = {}
    for (r, c), lst in cases.items():
        y0 = min(s[0].start for s, _ in lst); y1 = max(s[0].stop for s, _ in lst)
        x0 = min(s[1].start for s, _ in lst); x1 = max(s[1].stop for s, _ in lst)
        keep = np.isin(lab[y0:y1, x0:x1], [k for _, k in lst]) & m[y0:y1, x0:x1]
        b = a[y0:y1, x0:x1].copy(); b[..., 3] = np.where(keep, b[..., 3], 0)
        out[(r, c)] = (Image.fromarray(b), (c + .5) * cw - x0)
    manque = [(r, c) for r in range(rows) for c in range(cols) if (r, c) not in out]
    if manque: sys.exit(f'{path} : cases vides {manque}')
    return out

def feuille(nom, frames, haut_monde, ref=None):
    """frames : liste de lignes, chaque ligne = liste de (image, ancre_x). Hauteur de référence = 1re image (ou ref)."""
    ref = ref or frames[0][0][0]; s = haut_monde * D / ref.height
    lignes = [[(f.resize((max(1, round(f.width * s)), max(1, round(f.height * s))), Image.LANCZOS), ax * s) for f, ax in l] for l in frames]
    gauche = max(ax for l in lignes for _, ax in l); droite = max(f.width - ax for l in lignes for f, ax in l)
    cw = int(np.ceil(gauche + droite)) + 6; chh = int(max(f.height for l in lignes for f, _ in l)) + 6
    cols = max(len(l) for l in lignes)
    out = Image.new('RGBA', (cw * cols, chh * len(lignes)))
    axe = int(np.ceil(gauche)) + 3
    for r, l in enumerate(lignes):
        for c, (f, ax) in enumerate(l):
            out.alpha_composite(f, (int(round(c * cw + axe - ax)), (r + 1) * chh - 3 - f.height))
    out.save(os.path.join(A, nom + '.webp'), quality=88, method=6)
    return {'w': cw, 'h': chh, 'ax': axe, 'ay': chh - 3, 'cols': cols, 'rows': len(lignes), 'd': D}

def grille_reg(path, cols, rows):
    """Planche à grille régulière (Marco) : découpe par case, ancre au centre de la case."""
    im = Image.open(path); W, H = im.size; cw, ch = W // cols, H // rows; out = {}
    for r in range(rows):
        for c in range(cols):
            cell = detoure(im.crop((c * cw, r * ch, (c + 1) * cw, (r + 1) * ch))); bb = cell.getbbox()
            out[(r, c)] = (cell.crop(bb), cw / 2 - bb[0])
    return out

meta = {'persos': {}, 'objets': {}}
P = lambda f: os.path.join(PL, f)
# Marco : marche (4) + porte une pizza (4)
mm, mp = grille_reg(P('02-marco-marche.png'), 4, 8), grille_reg(P('03-marco-pizza.png'), 4, 8)
meta['persos']['marco'] = feuille('marco', [[mm[(r, c)] for c in range(4)] + [mp[(r, c)] for c in range(4)] for r in range(8)], HEROS)
gi = sprites(P('04-giulia.png'), 8, 8)
meta['persos']['giulia'] = feuille('giulia', [[gi[(r, c)] for c in range(8)] for r in range(8)], HEROS * .9)
# clients : 8 lignes de marche + une 9e ligne avec les 3 poses assises (droite, gauche, mange)
assis = sprites(P('10-clients-assis.png'), 3, 7)
CL = [('ouvrier', '12-clients-ouvrier-dame.png', 0, 0, .97), ('dame', '12-clients-ouvrier-dame.png', 4, 1, .93),
      ('etudiant', '11-clients-etudiant-beret.png', 0, 2, .95), ('monsieur', '11-clients-etudiant-beret.png', 4, 3, .95),
      ('jeunehomme', '08-clients-couple.png', 0, 4, .97), ('jeunefemme', '08-clients-couple.png', 4, 5, .92),
      ('mamie', '09-clients-mamie.png', 0, 6, .86)]
cache = {}
for nom, f, off, ra, k in CL:
    ncol = 4 if 'mamie' in f else 8
    if f not in cache: cache[f] = sprites(P(f), ncol, 8)
    sp = cache[f]
    lignes = [[sp[(r, off + c)] for c in range(4)] for r in range(8)]
    ref_h = lignes[0][0][0].height
    # les poses assises sont mises à l'échelle pour faire 80 % de la hauteur debout
    sa = [assis[(ra, c)] for c in range(3)]
    t = .80 * ref_h / sa[0][0].height
    lignes.append([(im.resize((round(im.width * t), round(im.height * t)), Image.LANCZOS), ax * t) for im, ax in sa])
    meta['persos'][nom] = feuille(nom, lignes, HEROS * k)

# objets : grille 4 × 3, gardés à la résolution d'origine ; « l » = largeur dans le monde
obj = Image.open(P('07-objets-et-etats.png')); W, H = obj.size
NOMS = [['four', 'four-allume', 'plan', 'pizza-crue'], ['pizza', 'boite', 'comptoir', 'table'], ['billets', 'pieces', 'case', 'ardoise']]
LARG = {'four': 185, 'four-allume': 185, 'plan': 184, 'pizza-crue': 46, 'pizza': 46, 'boite': 60, 'comptoir': 190,
        'table': 215, 'billets': 70, 'pieces': 46, 'case': 190, 'ardoise': 120}
for r in range(3):
    for c in range(4):
        n = NOMS[r][c]; box = (c * W // 4, r * H // 3, (c + 1) * W // 4, (r + 1) * H // 3); cell = detoure(obj.crop(box)) if n == "case" else detoure_ia(obj.crop(box))   # la case (pointillés clairs) disparaît au détourage IA
        cell = cell.crop(cell.getbbox())
        cell.save(os.path.join(A, n + '.webp'), quality=88, method=6)
        meta['objets'][n] = {'w': cell.width, 'h': cell.height, 'l': LARG[n]}
Image.open(P('06-pizzeria-9x16.png')).convert('RGB').save(os.path.join(A, 'fond.webp'), quality=86, method=6)

# ---------- boui-boui (planches du 5 déc.) ----------
B = lambda f: P('bb/' + f)
er = grille_reg(B('07-Enzo-Rosa-Marche.png'), 8, 8)
meta['persos']['enzo'] = feuille('enzo', [[er[(r, c)] for c in range(4)] for r in range(8)], 152)
meta['persos']['rosa'] = feuille('rosa', [[er[(r, c)] for c in range(4, 8)] for r in range(8)], 138)
ta = sprites(B('08-Toni-Albert-Marche.png'), 8, 8, mini=300)
meta['persos']['toni'] = feuille('toni', [[ta[(r, c)] for c in range(4)] for r in range(8)], 133)
meta['persos']['albert'] = feuille('albert', [[ta[(r, c)] for c in range(4, 8)] for r in range(8)], 145)
mt = sprites(B('06-Marco-Au-Travail.png'), 4, 3, mini=300)
meta['persos']['marco-travail'] = feuille('marco-travail', [[mt[(r, c)] for c in range(4)] for r in range(3)], HEROS, ref=mt[(2, 0)][0])
rt = sprites(B('09-Recrues-Au-Travail.png'), 4, 4, mini=300)
for r, (n, h) in enumerate([('enzo', 152), ('rosa', 138), ('toni', 133), ('albert', 145)]):
    meta['persos'][n + '-travail'] = feuille(n + '-travail', [[rt[(r, c)] for c in range(4)]], h * 1.04)

def objets(fichier, cols, rows, noms, largeurs, troue=()):
    im = Image.open(B(fichier)); W, H = im.size; cel = {}
    for r in range(rows):
        for c in range(cols):
            n = noms[r][c]
            if not n: continue
            x = detoure_ia(im.crop((c * W // cols, r * H // rows, (c + 1) * W // cols, (r + 1) * H // rows)))
            x = x.crop(x.getbbox())
            cel[n] = x
    for n, x in cel.items():
        l = largeurs[n]
        if isinstance(l, str): l = x.width * largeurs[l] / cel[l].width   # même échelle qu'un autre objet
        x.save(os.path.join(A, n + '.webp'), quality=88, method=6)
        meta['objets'][n] = {'w': x.width, 'h': x.height, 'l': round(l, 1)}

objets('03-Objets-Niveau-1.png', 4, 4,
       [['n1-plan', 'n1-plan-pate', 'n1-plan-garnie', 'n1-four'], ['n1-four-allume', 'n1-four-fumee', 'pizza-brulee', 'n1-caisse'],
        ['n1-table', 'porte', 'porte-entrouverte', 'porte-ouverte'], ['sac-farine', 'etagere', 'ampoule', 'seau']],
       {'n1-plan': 165, 'n1-plan-pate': 'n1-plan', 'n1-plan-garnie': 'n1-plan', 'n1-four': 165, 'n1-four-allume': 'n1-four',
        'n1-four-fumee': 'n1-four', 'pizza-brulee': 46, 'n1-caisse': 115, 'n1-table': 190, 'porte': 150,
        'porte-entrouverte': 'porte', 'porte-ouverte': 'porte', 'sac-farine': 70, 'etagere': 110, 'ampoule': 30, 'seau': 55},
       troue=('n1-table', 'etagere', 'n1-plan', 'n1-plan-pate', 'n1-plan-garnie'))
objets('04-Standing-Niveaux-3-4.png', 2, 5,
       [['n3-four', 'n4-four'], ['n3-plan', 'n4-plan'], ['n3-comptoir', 'n4-comptoir'], ['n3-table2', 'n4-table2'], ['n3-table4', 'n4-table4']],
       {'n3-four': 200, 'n4-four': 200, 'n3-plan': 190, 'n4-plan': 190, 'n3-comptoir': 200, 'n4-comptoir': 200,
        'n3-table2': 215, 'n4-table2': 215, 'n3-table4': 240, 'n4-table4': 240})
objets('05-Decoration.png', 4, 2, [['tableau', 'affiche', 'neon', 'plante'], ['lustre', 'guirlande', 'photo', 'drapeau']],
       {'tableau': 110, 'affiche': 95, 'neon': 110, 'plante': 95, 'lustre': 120, 'guirlande': 160, 'photo': 85, 'drapeau': 55})
Image.open(B('01-Boui-Boui-Niveau-1.png')).convert('RGB').save(os.path.join(A, 'fond-n1.webp'), quality=86, method=6)
Image.open(B('02-Boui-Boui-Agrandi.png')).convert('RGB').save(os.path.join(A, 'fond-n1b.webp'), quality=86, method=6)

with open(os.path.join(A, 'sprites.json'), 'w') as f: json.dump(meta, f, indent=1)
print(json.dumps(meta['persos'], indent=0)[:900])
