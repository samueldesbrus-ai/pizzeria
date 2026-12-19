# Registre — demandes du 19 décembre 2026

Document « Demandes à Muse » (18 déc. 2026), confirmé par Samuel le 19 déc., partie 4 facultative incluse.
Production dans l'ordre du document. Critères : CRITERES-19-DEC.md (écrits avant génération).
Aucun rendu qualifié de propre/fini : Samuel juge sur l'image entière. Aucun code, aucun push,
branche proposition-didier intacte. Essais bruts des nouvelles générations dans essais-19-dec/
(fichiers .png contenant les données WebP brutes du générateur, copiées sans modification ;
les fichiers livrés hors essais sont de vrais PNG).

## Partie 2 — fichiers originaux (assemblés, aucune régénération)

### A. Six personnages d'histoire debout (1600×1600, copies byte-identiques des originaux du 17 déc.)
| Fichier | Taille | Note |
|---|---|---|
| histoire/nino.png | 1600×1600 | Original T1 du 17 déc. |
| histoire/pardessus.png | 1600×1600 | Original du 17 déc. |
| histoire/lefevre.png | 1600×1600 | Original T2 retenu |
| histoire/giuseppe.png | 1600×1600 | Original T2 retenu ; colonne 6 fautive, voir partie 3 |
| histoire/rose.png | 1600×1600 | Original T3 retenu |
| histoire/pujol.png | 1600×1600 | Original T2 retenu |

Fond blanc opaque détachable sur les 6 (détourage Claude Code). Défauts du 17 déc. inchangés :
voir REGISTRE.md du 17 déc. (marche Nino/pardessus/Lefèvre, double crayon Giuseppe, etc.).

### B. Décors et façades
| Fichier | Taille | Source / écart |
|---|---|---|
| chez-giuseppe-a-vendre.png | 2048×1152 | Conversion PNG sans perte du webp brut d'origine `media-generation-tranche-giuseppe-local-a-vendr-0-636abd78….webp` (nom tronqué dans la transmission). Façade validée 16 déc., non régénérée |
| decors/rue-lilas-giuseppe.png | 1920×768 | Original du 17 déc. **Écart de taille : 1920×768 vs source annoncée 1810×724** |
| decors/angle-rue-lilas.png | 1672×941 | Original T2 retenu |
| decors/angle-refs/ (4 fichiers) | 1672×941, 1672×941, 815×724, 3344×313 | Références reconstruites de l'angle, jointes comme demandé |
| fornace/fornace-porte-close.png | 1664×944 | Original du 17 déc. **Écart : 1664×944 vs 1672×941 annoncés** |
| fornace/trattoria-terracotta.png | 1424×1920 | Original du 17 déc. **Écart : 1424×1920 vs source 1420×1920** |
| fornace/trattoria-faience.png | 1424×1920 | Original du 17 déc. avec défauts (lambris bleu uni, devanture bleue) ; second essai en partie 4. Même écart 1424 vs 1420 |

## Partie 3 — Giuseppe, colonne 6 en génération dédiée
Références : histoire/giuseppe.png + bonus/giuseppe-neutre.png. 3 essais (max atteint).
- T1 : orientation trop profil (nez/œil visibles), proportions élancées, lignes 2/4 identiques, passage sans pied au sol.
- T2 : orientation dos-trois-quarts gauche tenue (aucun nez/œil, nœud tablier centré, cageot à gauche,
  crayon unique), passage avec pied au sol ; lignes 2/4 quasi identiques.
- T3 : idem T2, pied avant ligne 4 plus à plat ; alternance lignes 2/4 toujours non obtenue.

| Fichier livré | Taille | Source | Défauts restants |
|---|---|---|---|
| histoire/giuseppe-col6.png | 400×1600 (cases 400×400, personnage ~335 px) | T3 (800×3200) converti en vrai PNG et normalisé à cases de 400 | Lignes 2 et 4 même jambe devant (alternance non obtenue en 3 essais) ; croisement ligne 3 faible ; nœud du foulard dessiné au centre de la nuque ; jambes d'enjambée plus longues que sur la planche d'origine |
| histoire/giuseppe-v2.png | 1600×1600 | Collage programmatique de la colonne T3 dans histoire/giuseppe.png (remplacement colonne 6, hauteur et sol alignés sur la colonne 5, vérifié visuellement) | Mêmes défauts de marche que col6 ; enjambées lignes 2/4 débordent légèrement sur les cases voisines (comme l'original) ; couture de collage invisible sur fond blanc mais colonne d'origine différente des 7 autres |

La planche actuelle histoire/giuseppe.png est aussi livrée telle quelle (partie 2), comme demandé.

## Partie 4 — facultatif confirmé par Samuel

### Originaux bonus (aucune régénération)
| Fichier | Taille | Note |
|---|---|---|
| bonus/tranche-fornace-fermee.png | 2048×1152 | Conversion PNG sans perte du fichier brut d'origine (webp). **Incluse à la demande de Samuel mais jamais validée par lui : à ne pas brancher sans son verdict** |
| bonus/giuseppe-neutre.png | 3200×800 | Poses Giuseppe neutre, original |
| bonus/giuseppe-comptoir.png | 2736×912 | Poses Giuseppe comptoir, original |
| assis/*.png (9 planches) | 1920×1280 (disquaire/lyceenne 1536×1024) | Originaux taille réelle des poses assises du 17 déc. |

### Nouvelles générations, dans l'ordre
Planche contact : contact-nouvelles-19-dec.jpg (les 5 nouvelles images + giuseppe-v2).

**2. fornace/trattoria-faience-v2.png — 1424×1920, 1 essai (T1 retenu)**
Références : trattoria-faience.png + trattoria-terracotta.png. Cadrage conservé de très près,
lambris en carreaux cobalt/blanc lisibles (2 rangées, joints visibles), devanture et encadrements
vert bouteille, lumière chaude dorée surtout à gauche et à l'entrée, aucun ajout.
Défauts restants : motifs du sol régénérés (pas identiques au pixel près à la source),
baguettes vertes horizontales autour du lambris non demandées, bordure haute pierre pâle
au lieu de bois clair, pas de grands faisceaux de lumière au centre, écart 1424 vs 1420 hérité.

**3. histoire/pardessus-v2.png — 1600×1600, 3 essais (T3 retenu)**
Référence : histoire/pardessus.png. T1 : mains dans le dos, gants noirs, pardessus boutonné tenus,
mais face/dos immobiles lignes 2-4. T2 : face/dos en marche, passage partiel côté dos,
alternance absente. T3 : codage jambes claire/sombre, alternance lisible en face et partiellement
en profils/3-4 face.
Défauts restants : pantalon bicolore clair/sombre introduit par le codage de plans (incohérent,
jambe claire arrière souvent absente ligne 4), colonnes 3/4 dos (4 et 6) sans alternance,
passage ligne 3 sans croisement en profils/3-4 face, gants peu lisibles de face lignes 2-4.

**4. histoire/nino-v2.png — 1600×1600, 3 essais (T3 retenu)**
Référence : histoire/nino.png. T1 : identité tenue, ligne 3 étroite sauf col. 7/8, alternance non démontrée.
T2 : contraste jambes excessif (pantalon tan/noir, identité dégradée), rejeté. T3 : pantalon brun
homogène, ligne 3 étroite partout col. 7/8 comprises, bras ligne 2 balancés en opposition.
Défauts restants : alternance jambes lignes 2/4 toujours non démontrée (même pied avant côté spectateur),
bras ligne 4 pendants au lieu d'inversés, ligne 4 colonnes dos/3-4 dos retombée en poses étroites,
croisement en X seulement net colonnes 1-2.

**5. histoire/lefevre-v2.png — 1600×1600, 3 essais (T3 retenu)**
Référence : histoire/lefevre.png. Carnet sous bras gauche / clés main droite sans inversion quand
présents, dos cohérent ; col. 7 vrai profil gauche un œil sur les 4 lignes ; broche dorée présente
vues face/3-4 face en T3 ; bras droit ligne 2 balancé loin en avant (profils surtout).
Défauts restants : alternance jambes lignes 2/4 absente, bras arrière ligne 4 lisible seulement
en profils (ligne 4 col. 2 bras de nouveau en avant), accessoires complets dans 25/32 cases
(carnet manquant L2C4/L4C7, clés manquantes L1C1/L1C2/L1C7/L1C8/L4C8), colonne 2 toujours
inégale (L2 trop tournée, L3 trop frontale), passage ligne 3 moyen en col. 7/8, broche aussi
visible à tort en profil col. 7 L1/L4.

## Récapitulatif essais
| Génération | Essais | Retenu |
|---|---|---|
| giuseppe-col6 (+ v2 collage) | 3 | T3 |
| trattoria-faience-v2 | 1 | T1 |
| pardessus-v2 | 3 | T3 |
| nino-v2 | 3 | T3 |
| lefevre-v2 | 3 | T3 |

Défaut transversal des planches de marche : l'alternance lignes 2/4 (autre jambe devant)
n'est obtenue de façon fiable sur aucune des 4 planches malgré descriptions en plans
proche/lointain et codages de ton ; le passage croisé ligne 3 reste partiel.
À Samuel de juger sur les images entières ; rien n'est branché ni poussé.
