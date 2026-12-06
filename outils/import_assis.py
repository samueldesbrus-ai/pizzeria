"""Construit l'atlas des clients assis à partir des planches originales."""
import json
from pathlib import Path

from PIL import Image

# Les fonctions de découpe sont communes avec les planches de marche.
outils = Path(__file__).resolve().parent
exec((outils / "import_planches.py").read_text().split("\nmeta = {")[0])

racine = outils.parent
dossier = racine / "planches"
assets = racine / "a"
debout = json.loads((assets / "sprites.json").read_text())["persos"]
premiers = ["ouvrier", "dame", "etudiant", "monsieur", "jeunehomme", "jeunefemme", "mamie"]
nouveaux = ["touriste", "anglaise", "religieuse", "agent", "peintre", "chanteuse",
            "marie", "mariee", "supporter", "facteur", "critique", "vedette"]

def charge(nom, colonnes, lignes):
    return sprites(str(dossier / nom), colonnes, lignes, mini=220)

profils = charge("10-clients-assis.png", 3, 7)
dos1 = charge("l3/10-Clients-Assis-Dos-1.png", 3, 4)
dos2 = charge("l3/11-Clients-Assis-Dos-2.png", 3, 3)
suite = charge("l3/18-Nouveaux-Clients-Assis.png", 2, 12)

poses = {}
for i, nom in enumerate(premiers):
    dos, ligne = (dos1, i) if i < 4 else (dos2, i - 4)
    poses[nom] = {
        "dos": [dos[ligne, 0][0], dos[ligne, 1][0]],
        "profil": [profils[i, 0][0], dos[ligne, 1][0]],
        "face": [profils[i, 2][0], profils[i, 2][0]],
    }
for i, nom in enumerate(nouveaux):
    poses[nom] = {"dos": [suite[i, 0][0], suite[i, 1][0]]}

cellule = 120
colonnes = 8
total = sum(len(images) for orientations in poses.values() for images in orientations.values())
atlas = Image.new("RGBA", (colonnes * cellule, ((total + colonnes - 1) // colonnes) * cellule))
meta = {}
n = 0
for nom, orientations in poses.items():
    meta[nom] = {}
    hauteur = min(112, round((debout[nom]["ay"] / debout[nom]["d"]) * .79))
    for vue, images in orientations.items():
        cadres = []
        for image in images:
            image = image.resize((round(image.width * hauteur / image.height), hauteur), Image.Resampling.LANCZOS)
            assert image.width <= cellule
            x, y = (n % colonnes) * cellule, (n // colonnes) * cellule
            atlas.alpha_composite(image, (x, y))
            # Les profils regardent à droite. Le bassin se trouve derrière les genoux.
            pivot = .5 if vue == "face" else .36
            cadres.append([x, y, image.width, image.height, round(image.width * pivot), round(image.height * .76)])
            n += 1
        meta[nom][vue] = cadres
atlas.save(assets / "assis.webp", quality=87, method=6)
(assets / "assis.json").write_text(json.dumps(meta, separators=(",", ":")) + "\n")
