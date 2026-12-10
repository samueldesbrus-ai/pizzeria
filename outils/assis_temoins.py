"""Poses assises réglées à la main, personnage par personnage, à partir de ses poses debout.

Le haut du corps (tête, buste, bras, mains) est repris tel quel. Les jambes pliées sont une seule silhouette
(cuisse, genou arrondi, tibia), remplie d'un morceau de la vraie matière du personnage (pantalon, jupe, peau)
posé en mosaïque, ombrée, cernée du même trait ; puis ses vraies chaussures.
Vues : face (ligne 0), profil (ligne 2), dos de trois quarts (ligne 3, les jambes partent vers la table).
Image « mange » : main portée à la bouche avec une part quand la main est libre, sinon la tête plonge vers l'assiette.

Usage : python3 outils/assis_temoins.py planche rocker lyceenne concierge   → /tmp/assis-temoins.png
        python3 outils/assis_temoins.py atlas rocker lyceenne concierge     → a/assis.webp et a/assis.json
Toutes les mesures sont en pixels du sprite debout (cellule de a/<nom>.webp).
"""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage
import cv2

A_ = Path(__file__).resolve().parents[1] / 'a'
TRAIT = np.array([40, 24, 16.])
SS = 4

# vue de face = place du fond, derrière la table : son point d'assise est pris plus haut (ventre), pour que la nappe cache les hanches.
# cuisse/tibia : (x0, y0, x1, y1, rayon) ; matière : (ligne, x0, y0, x1, y1) ; chaussure : (ligne, x0, y0, x1, y1) → posée en (x, y)
REGLAGES = {
    'rocker': {
        'face': {'coupe': 142, 'genoux': [(34, 137, 58, 156), (56, 137, 80, 156)], 'mains': [(18, 124, 37, 144), (76, 124, 95, 144)], 'tibias': [(38, 150, 55, 165), (59, 150, 76, 165)],
                 'matiere': (0, 40, 146, 54, 166), 'pieds': ((0, 170, 'toutes'), (30, 159)), 'assise': 132, 'ax': 57},
        'profil': {'coupe': 136, 'cuisse': (38, 121, 101, 143, 10), 'tibia': (82, 133, 100, 168, 8), 'matiere': (0, 40, 146, 54, 166),
                   'pied': ((2, 169, 'droite'), (73, 162)), 'loin': (-7, -2), 'assise': 143, 'ax': 52,
                   'main': (64, 112, 90, 138), 'manche': (46, 100, 60, 116), 'coude': (60, 114), 'bouche': (84, 72)},
        'dos': {'coupe': 134, 'cuisse': (30, 121, 90, 143, 10), 'tibia': (72, 132, 89, 165, 8), 'matiere': (0, 40, 146, 54, 166),
                'pied': ((2, 169, 'droite'), (70, 161)), 'loin': None, 'assise': 143, 'ax': 50},
    },
    'lyceenne': {
        'face': {'coupe': 146, 'genoux': [(49, 141, 64, 152), (63, 141, 78, 152)], 'tibias': [(52, 148, 62, 157), (65, 148, 75, 157)],
                 'matiere': (0, 55, 153, 61, 159), 'pieds': ((0, 160, 'toutes'), (0, 152)), 'assise': 128, 'ax': 63},
        'profil': {'coupe': 126, 'cuisse': (38, 113, 97, 136, 10), 'tibia': (80, 128, 93, 157, 6), 'matiere': (2, 52, 124, 80, 148, 'couche'),
                   'matiere_tibia': (0, 55, 153, 61, 159), 'pied': ((2, 158, 'droite'), (76, 152)), 'loin': (-6, -2), 'assise': 136, 'ax': 54},
        'dos': {'coupe': 128, 'cuisse': (36, 115, 90, 138, 10), 'tibia': (74, 130, 87, 158, 6), 'matiere': (3, 52, 130, 84, 150, 'couche'),
                'matiere_tibia': (0, 55, 153, 61, 159), 'pied': ((3, 162, 'droite'), (70, 155)), 'loin': None, 'assise': 138, 'ax': 55},
    },
    'concierge': {
        'face': {'coupe': 146, 'genoux': [(40, 141, 66, 161), (64, 141, 90, 161)], 'mains': [(16, 132, 42, 152)], 'tibias': [(44, 155, 62, 167), (69, 155, 87, 167)],
                 'matiere': (0, 45, 152, 60, 168), 'pieds': ((0, 171, 'toutes'), (36, 161)), 'assise': 134, 'ax': 64},
        'profil': {'coupe': 141, 'cuisse': (44, 127, 106, 151, 11), 'tibia': (87, 138, 106, 173, 8), 'matiere': (0, 45, 152, 60, 168),
                   'pied': ((2, 170, 'droite'), (82, 165)), 'loin': (-7, -2), 'assise': 151, 'ax': 62},
        'dos': {'coupe': 140, 'cuisse': (40, 127, 98, 151, 11), 'tibia': (80, 138, 98, 172, 8), 'matiere': (0, 45, 152, 60, 168),
                'pied': ((3, 175, 'droite'), (76, 167)), 'loin': None, 'assise': 151, 'ax': 60},
    },
}


class Perso:
    def __init__(self, nom):
        self.nom = nom; self.m = json.load(open(A_ / 'sprites.json'))['persos'][nom]
        self.img = Image.open(A_ / f'{nom}.webp').convert('RGBA'); self.w, self.h = self.m['w'], self.m['h']; self.W = self.w + 36
        self.r = REGLAGES[nom]

    def cell(self, ligne): return self.img.crop((0, ligne * self.h, self.w, (ligne + 1) * self.h))
    def morceau(self, ligne, x0, y0, x1, y1): return self.cell(ligne).crop((x0, y0, x1, y1))

    def matiere(self, spec, w, h):
        """La couleur du vrai tissu (ou de la peau) du personnage : teinte médiane du morceau, à peine grenée.
        Les personnages sont peints en aplats : une mosaïque du motif laissait des coutures."""
        if len(spec) == 6:   # motif à garder (carreaux d'une jupe) : le morceau est étiré, couché pour une cuisse
            t = self.morceau(*spec[:5]).convert('RGB')
            if spec[5] == 'couche': t = t.rotate(90, expand=True)
            return np.array(t.resize((w, h), Image.LANCZOS)).astype(float)
        p = np.array(self.morceau(*spec).convert('RGB')).reshape(-1, 3).astype(float)
        c = np.median(p, 0); rng = np.random.default_rng(len(self.nom) * 7 + w)
        return np.clip(c + rng.normal(0, 2.2, (h, w, 1)), 0, 255) * np.ones((1, 1, 3))

    def chaussure(self, spec):
        """La vraie chaussure, détourée (pas de rectangle) : (ligne, haut, 'droite'|'gauche'|'toutes')."""
        ligne, haut, laquelle = spec; c = np.array(self.cell(ligne)); a = c[..., 3] > 40; a[:haut] = False
        lab, n = ndimage.label(a)
        comps = [(k, np.where(lab == k)) for k in range(1, n + 1)]; comps = [(k, ys, xs) for k, (ys, xs) in comps if len(xs) > 25]
        if laquelle == 'droite': garde = [max(comps, key=lambda t: t[2].mean())]
        elif laquelle == 'gauche': garde = [min(comps, key=lambda t: t[2].mean())]
        elif laquelle == 'grande': garde = [max(comps, key=lambda t: len(t[2]))]
        else: garde = comps
        m = np.isin(lab, [k for k, _, _ in garde]); m = ndimage.binary_dilation(m, iterations=1) & (c[..., 3] > 0)
        out = c.copy(); out[~m, 3] = 0; ys, xs = np.where(m)
        return Image.fromarray(out).crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)), (int(xs.min()), int(ys.min()))

    def jambe(self, formes):
        """formes : [(boîte, matière, (lumière haut, bas))] → une silhouette unique, cernée."""
        W, h = self.W, self.h; M = Image.new('L', (W * SS, h * SS)); d = ImageDraw.Draw(M); col = np.zeros((h, W, 3)); vu = np.zeros((h, W), bool)
        for (x0, y0, x1, y1, r), spec, (lh, lb) in formes:
            d.rounded_rectangle((x0 * SS, y0 * SS, x1 * SS, y1 * SS), radius=r * SS, fill=255)
            t = self.matiere(spec, x1 - x0, y1 - y0) * np.linspace(lh, lb, y1 - y0)[:, None, None]
            col[y0:y1, x0:x1] = t; vu[y0:y1, x0:x1] = True
        M = M.resize((W, h), Image.LANCZOS)
        dedans = np.array(M).astype(float) / 255
        trait = np.array(M.filter(ImageFilter.MaxFilter(3))).astype(float) / 255
        out = np.zeros((h, W, 4)); out[..., 3] = trait * 255
        out[..., :3] = TRAIT * (1 - dedans[..., None]) + col * dedans[..., None]
        return Image.fromarray(out.clip(0, 255).astype(np.uint8))

    @staticmethod
    def assombrit(im, k):
        a = np.array(im).astype(float); a[..., :3] *= k; return Image.fromarray(a.clip(0, 255).astype(np.uint8))

    # ---------------- vues ----------------
    def cote(self, vue, ligne):
        R = self.r[vue]; out = Image.new('RGBA', (self.W, self.h))
        x0, y0, x1, y1, r = R['tibia']; cx0, cy0, cx1, cy1, cr = R['cuisse']
        tib = R.get('matiere_tibia', R['matiere'])
        formes = [((x0, y0, x1, y1, r), tib, (.92, .8)), ((cx0, cy0, cx1, cy1, cr), R['matiere'], (1.16, .86))]
        pied, _ = self.chaussure(R['pied'][0]); px, py = R['pied'][1]
        if R.get('loin'):   # la jambe du fond, un peu décalée et plus sombre
            dx, dy = R['loin']
            out.alpha_composite(self.assombrit(self.jambe(formes), .7), (dx, dy)); out.alpha_composite(self.assombrit(pied, .7), (px + dx - 4, py + dy))
        out.alpha_composite(self.jambe(formes)); out.alpha_composite(pied, (px, py))
        out.alpha_composite(self.cell(ligne).crop((0, 0, self.w, R['coupe'])))
        return out

    def face(self):
        R = self.r['face']; out = Image.new('RGBA', (self.W, self.h))
        mat = R['matiere']
        out.alpha_composite(self.jambe([((x0, y0, x1, y1, 4), R.get('matiere_tibia', mat), (.78, .66)) for x0, y0, x1, y1 in R['tibias']]))
        pieds, (ox, oy) = self.chaussure(R['pieds'][0]); out.alpha_composite(pieds, (ox, R['pieds'][1][1]))   # les pieds gardent leur écart
        out.alpha_composite(self.cell(0).crop((0, 0, self.w, R['coupe'])))
        # les genoux viennent vers nous : ils passent devant le bas du buste et cachent la coupe
        genoux = [((x0, y0, x1, y1, (x1 - x0) // 2 - 1), R.get('matiere_genou', mat), (1.18, .86)) for x0, y0, x1, y1 in R['genoux']]
        out.alpha_composite(self.jambe(genoux))
        if 'jupe' in R:   # la jupe s'étale sur les genoux
            x0, y0, x1, y1, r = R['jupe']; out.alpha_composite(self.jambe([((x0, y0, x1, y1, r), R['matiere_jupe'], (1.08, .84))]))
        for x0, y0, x1, y1 in R.get('mains', []):   # les mains posées restent devant
            out.alpha_composite(self.cell(0).crop((x0, y0, x1, y1)), (x0, y0))
        return out

    # ---------------- image « mange » ----------------
    def hoche(self, im):
        a = np.array(im); cou = int(np.where(a[..., 3].any(1))[0][0] + (self.r['face']['coupe']) * .42); out = a.copy()
        out[2:cou + 2] = a[0:cou]; out[:2] = 0
        return Image.fromarray(out)

    def mange_profil(self, base):
        """L'autre bras (celui du fond, un peu plus sombre) porte la part à la bouche ; la main du devant reste posée."""
        R = self.r['profil']
        if 'main' not in R: return self.hoche(base)
        haut = np.array(self.cell(2))
        x0, y0, x1, y1 = R['main']; r, g, b, al = [haut[..., i].astype(int) for i in range(4)]
        peau = (r > 170) & (r - g >= 45) & (r - b >= 60) & (al > 100); z = np.zeros_like(peau); z[y0:y1, x0:x1] = True; peau &= z
        lab, n = ndimage.label(peau); main = lab == (np.argmax(ndimage.sum(peau, lab, range(1, n + 1))) + 1)
        main = ndimage.binary_fill_holes(ndimage.binary_dilation(main, iterations=2)) & z
        ys, xs = np.where(main); mainImg = np.zeros_like(haut); mainImg[main] = haut[main]
        mainImg = Image.fromarray(mainImg).crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
        out = base.copy(); bx, by = R['bouche']; poignet = (bx - 4, by + 18)
        bras = cerne(segment(self.morceau(2, *R['manche']), R['coude'], poignet, 12, (self.W, self.h)))
        out.alpha_composite(self.assombrit(bras, .82))
        p = part(16, 20, -25); out.alpha_composite(p, (bx - p.width // 2 + 1, by - p.height // 2 - 1))
        out.alpha_composite(self.assombrit(mainImg, .9), (poignet[0] - mainImg.width // 2, poignet[1] - mainImg.height // 2 - 2))
        return out

    def poses(self):
        pf, dz, fc = self.cote('profil', 2), self.cote('dos', 3), self.face()
        return {'dos': (dz, self.hoche(dz)), 'profil': (pf, self.mange_profil(pf)), 'face': (fc, self.hoche(fc))}


def segment(tex, p0, p1, epais, taille):
    p0 = np.array(p0, float); p1 = np.array(p1, float); L = max(1., np.linalg.norm(p1 - p0)); u = (p1 - p0) / L; n = np.array([-u[1], u[0]]); mid = (p0 + p1) / 2
    kx = tex.width / epais; ky = tex.height / L; cx, cy = tex.width / 2, tex.height / 2
    a, b = n * kx; c = cx - mid @ n * kx; d, e = u * ky; f = cy - mid @ u * ky
    return tex.transform(taille, Image.AFFINE, (a, b, c, d, e, f), Image.BILINEAR)


def cerne(im):
    al = np.array(im.getchannel('A')).astype(float) / 255; big = ndimage.grey_dilation(al, size=3); arr = np.array(im).astype(float)
    out = np.zeros_like(arr); out[..., :3] = TRAIT; out[..., 3] = big * 255
    out[..., :3] = out[..., :3] * (1 - al[..., None]) + arr[..., :3] * al[..., None]
    return Image.fromarray(out.clip(0, 255).astype(np.uint8))


def part(l=17, hh=21, angle=0):
    s = 6; o = 6; im = Image.new('RGBA', (l * s + 12, hh * s + 12)); d = ImageDraw.Draw(im)
    d.polygon([(o + l * s / 2, o), (o, o + hh * s * .8), (o + l * s, o + hh * s * .8)], fill=(40, 24, 16, 255))
    d.polygon([(o + l * s / 2, o + 10), (o + 8, o + hh * s * .8 - 4), (o + l * s - 8, o + hh * s * .8 - 4)], fill=(246, 196, 72, 255))
    d.rounded_rectangle((o, o + hh * s * .72, o + l * s, o + hh * s), radius=4 * s, fill=(40, 24, 16, 255))
    d.rounded_rectangle((o + 6, o + hh * s * .72 + 6, o + l * s - 6, o + hh * s - 6), radius=3 * s, fill=(200, 128, 52, 255))
    for px, py in ((.5, .35), (.38, .58), (.64, .6)):
        d.ellipse((o + l * s * px - 2.2 * s, o + hh * s * py - 2.2 * s, o + l * s * px + 2.2 * s, o + hh * s * py + 2.2 * s), fill=(196, 58, 36, 255))
    im = im.resize((im.width // s, im.height // s), Image.LANCZOS).filter(ImageFilter.SMOOTH)
    return im.rotate(angle, expand=True, resample=Image.BICUBIC)


def planche(noms, S=3):
    lignes = []
    for nom in noms:
        ps = Perso(nom).poses(); lignes.append([ps['face'][0], ps['face'][1], ps['profil'][0], ps['profil'][1], ps['dos'][0], ps['dos'][1]])
    W = max(sum(i.width * S + 8 for i in l) for l in lignes); H = sum(max(i.height for i in l) * S + 8 for l in lignes)
    out = Image.new('RGBA', (W, H), (244, 238, 226, 255)); y = 0
    for l in lignes:
        x = 0
        for i in l: out.alpha_composite(i.resize((i.width * S, i.height * S), Image.LANCZOS), (x, y)); x += i.width * S + 8
        y += max(i.height for i in l) * S + 8
    out.save('/tmp/assis-temoins.png'); print('/tmp/assis-temoins.png', out.size)


def atlas(noms):
    J = json.load(open(A_ / 'assis.json')); At = Image.open(A_ / 'assis.webp').convert('RGBA')
    places = []; y0 = At.height + 4; x = 0; ligneH = 0
    for nom in noms:
        p = Perso(nom); k = 1 / p.m['d']; J[nom] = {}
        for v, ims in p.poses().items():
            J[nom][v] = []; R = p.r[v]
            for im in ims:
                bb = im.getbbox(); c = im.crop(bb); c = c.resize((max(1, round(c.width * k)), max(1, round(c.height * k))), Image.LANCZOS)
                if x + c.width > At.width: x = 0; y0 += ligneH + 4; ligneH = 0
                places.append((c, x, y0)); J[nom][v].append([x, y0, c.width, c.height, round((R['ax'] - bb[0]) * k), round((R['assise'] - bb[1]) * k)])
                x += c.width + 4; ligneH = max(ligneH, c.height)
    N = Image.new('RGBA', (At.width, y0 + ligneH + 2)); N.alpha_composite(At)
    for c, xx, yy in places: N.alpha_composite(c, (xx, yy))
    N.save(A_ / 'assis.webp', quality=90, method=6); open(A_ / 'assis.json', 'w').write(json.dumps(J, separators=(',', ':')))
    print('atlas', N.size, noms)


if __name__ == '__main__':
    (planche if sys.argv[1] == 'planche' else atlas)(sys.argv[2:])
