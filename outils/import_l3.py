"""Lot 3 (planches/l3, 5 déc. 2026) : ajoute au jeu les nouveaux clients, les personnages d'événements, les pizzas
dessinées, les visuels d'accueil. Complète a/sprites.json sans refaire les lots précédents.
Usage : python3 outils/import_l3.py"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from PIL import Image
# réutilise les outils du premier import sans le relancer
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'import_planches.py')).read().split('\nmeta = {')[0]
exec(src)
L = lambda f: os.path.join(PL, 'l3', f)
meta = json.load(open(os.path.join(A, 'sprites.json')))

# ---- clients et personnages en marche : grille 8 × 8, 4 colonnes par personnage ----
DUO = [('12-Touristes.png', ('touriste', 140), ('anglaise', 134)),
       ('13-Religieuse-Agent.png', ('religieuse', 130), ('agent', 148)),
       ('14-Artistes.png', ('peintre', 140), ('chanteuse', 134)),
       ('15-Maries.png', ('marie', 142), ('mariee', 134)),
       ('16-Supporter-Facteur.png', ('supporter', 138), ('facteur', 140)),
       ('17-Critique-Vedette.png', ('critique', 146), ('vedette', 138)),
       ('22-Inspecteur-Livreur.png', ('inspecteur', 146), ('livreur', 148)),
       ('37-Lucia-Paulette-Marche.png', ('lucia', 136), ('paulette', 134)),
       ('39-Momo-Josette-Marche.png', ('momo', 140), ('josette', 128))]
for f, *gens in DUO:
    sp = sprites(L(f), 8, 8, mini=250)
    for k, (nom, h) in enumerate(gens):
        meta['persos'][nom] = feuille(nom, [[sp[(r, 4 * k + c)] for c in range(4)] for r in range(8)], h)
        print(nom, meta['persos'][nom])
# Sofia : marche + porte une pizza, et au travail (pétrir, enfourner, encaisser)
sm, sz = grille_reg(L('07-Sofia-Marche.png'), 4, 8), grille_reg(L('08-Sofia-Pizza.png'), 4, 8)
meta['persos']['sofia'] = feuille('sofia', [[sm[(r, c)] for c in range(4)] + [sz[(r, c)] for c in range(4)] for r in range(8)], 140)
st = grille_reg(L('09-Sofia-Travail.png'), 4, 3)
meta['persos']['sofia-travail'] = feuille('sofia-travail', [[st[(r, c)] for c in range(4)] for r in range(3)], 140, ref=st[(2, 0)][0])
# Lucia et Paulette avec la pizza : 4 colonnes chacune
lp = sprites(L('38-Lucia-Paulette-Pizza.png'), 8, 8, mini=250)
for k, (nom, h) in enumerate([('lucia', 136), ('paulette', 134)]):
    marche = sprites(L('37-Lucia-Paulette-Marche.png'), 8, 8, mini=250)
    meta['persos'][nom] = feuille(nom, [[marche[(r, 4 * k + c)] for c in range(4)] + [lp[(r, 4 * k + c)] for c in range(4)] for r in range(8)], h)
mj = grille_reg(L('40-Momo-Josette-Travail.png'), 4, 2)
meta['persos']['momo-travail'] = feuille('momo-travail', [[mj[(0, c)] for c in range(4)]], 140 * 1.04)
meta['persos']['josette-travail'] = feuille('josette-travail', [[mj[(1, c)] for c in range(4)]], 128 * 1.04)
# accordéoniste : 8 directions + il joue (ligne 9)
ac = grille_reg(L('19-Accordeoniste.png'), 4, 9)
meta['persos']['accordeoniste'] = feuille('accordeoniste', [[ac[(r, c)] for c in range(4)] for r in range(9)], 142)
# chat : 8 directions, assis, il file avec la pizza — hauteur prise sur la pose de face
ch = grille_reg(L('20-Chat.png'), 4, 10)
meta['persos']['chat'] = feuille('chat', [[ch[(r, c)] for c in range(4)] for r in range(10)], 62)
pg = grille_reg(L('21-Pigeon.png'), 4, 3)
meta['persos']['pigeon'] = feuille('pigeon', [[pg[(r, c)] for c in range(4)] for r in range(3)], 26, ref=pg[(1, 0)][0])

# ---- objets et icônes : grilles régulières, détourage IA ----
def grille_obj(f, cols, rows, noms, largeurs, marge=0):
    im = Image.open(L(f)).convert('RGB'); W, H = im.size
    for r in range(rows):
        for c in range(cols):
            n = noms[r][c]
            if not n: continue
            x = detoure_ia(im.crop((c * W // cols + marge, r * H // rows + marge, (c + 1) * W // cols - marge, (r + 1) * H // rows - marge)))
            x = x.crop(x.getbbox()); x.save(os.path.join(A, n + '.webp'), quality=88, method=6)
            meta['objets'][n] = {'w': x.width, 'h': x.height, 'l': largeurs.get(n, largeurs.get('*', 100))}
            print(n, x.size)
grille_obj('25-Pizzas-Carte.png', 4, 3, [['p-margherita', 'p-marinara', 'p-napoletana', 'p-diavola'], ['p-quattro', 'p-calzone', 'p-capricciosa', 'p-funghi'],
           ['p-prosciutto', 'p-ortolana', 'p-bianca', 'p-mamma']], {'*': 46})
grille_obj('26-Pizzas-Etats.png', 4, 2, [['boule', 'pate-crue', 'part', 'brulee'], ['froide', 'boite', 'boite-ouverte', 'assiette']], {'*': 46, 'boite': 56, 'boite-ouverte': 60})
grille_obj('24-Objets-Evenements.png', 4, 4, [['gateau', 'boites', 'bougie', 'parapluie'], ['flaque', 'loterie', 'lettre', 'appareil'],
           ['photo-dedicacee', 'bouquet', 'carnet-critique', 'radio'], ['seau-savon', 'assiettes-sales', 'verre-vin', 'carafe']],
           {'gateau': 60, 'boites': 60, 'bougie': 26, 'parapluie': 90, 'flaque': 120, 'loterie': 40, 'lettre': 50, 'appareil': 40,
            'photo-dedicacee': 70, 'bouquet': 50, 'carnet-critique': 45, 'radio': 50, 'seau-savon': 55, 'assiettes-sales': 55, 'verre-vin': 20, 'carafe': 26})
grille_obj('27-Mobilier-Boui-Boui.png', 2, 2, [['bb-table-caisses', 'bb-table-ronde'], ['bb-tonneau', 'bb-banc']], {'bb-table-caisses': 200, 'bb-table-ronde': 200, 'bb-tonneau': 200, 'bb-banc': 210})
grille_obj('28-Mobilier-Trattoria.png', 3, 2, [['t-table4', 't-terrasse', 't-banquette'], ['t-chianti', 't-jardiniere', 't-bar']],
           {'t-table4': 230, 't-terrasse': 200, 't-banquette': 200, 't-chianti': 120, 't-jardiniere': 120, 't-bar': 210})
grille_obj('29-Objets-Rue.png', 3, 2, [['reverbere', 'vespa', 'velo'], ['colonne', 'kiosque', 'egout']],
           {'reverbere': 60, 'vespa': 150, 'velo': 150, 'colonne': 90, 'kiosque': 170, 'egout': 70})
grille_obj('34-Decorations-Saison.png', 4, 2, [['sapin', 'fanions', 'couronne', 'oeufs'], ['lampions', 'muguet', 'feuilles', 'bonhomme']],
           {'sapin': 90, 'fanions': 160, 'couronne': 60, 'oeufs': 55, 'lampions': 150, 'muguet': 40, 'feuilles': 90, 'bonhomme': 70})
grille_obj('23-Triporteur.png', 2, 2, [['tri-face', 'tri-dos'], ['tri-droite', 'tri-gauche']], {'*': 170})
with open(os.path.join(A, 'sprites.json'), 'w') as f: json.dump(meta, f, indent=1)
print('ok')
# planche 41 (pizzas secrètes), reçue après le lot : 3 × 1
grille_obj('41-Pizzas-Secretes.png', 3, 1, [['p-montanara', 'p-nerano', 'p-scarpariello']], {'*': 46})
with open(os.path.join(A, 'sprites.json'), 'w') as f: json.dump(meta, f, indent=1)
