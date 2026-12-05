# Pizzeria del Spaghetti de la Mamma Mia Calzone — cahier

À lire en premier par toute nouvelle discussion. Jeu de Samuel pour sa plateforme Tabula.
Adresse définitive : https://samueldesbrus-ai.github.io/pizzeria/ (ne pas renommer le dépôt : les sauvegardes y sont liées).
Cahier de conception complet (recherche, leçons des jeux précédents) : https://claude.ai/artifact/WdTzhxjYtGQ8Pd7j4p1S8p

## Le jeu
- Arcade idle de pizzeria, téléphone en portrait d'abord. Paris, 1964 : Marco, immigré italien, ouvre sa pizzeria.
- Personnage au joystick (doigt glissé n'importe où, ou ZQSD / flèches). Tout à la main au début, puis délégation à des employés avec un caractère et des talents.
- Déblocages par **cases au sol** : on se tient dessus, l'argent s'y vide.
- Plus tard : autres pizzerias dans Paris (prestige doux), héros au choix, visites chez les amis et classement via Tabula.
- Ne s'inspire pas de Pizza Kingdom (jeu existant proche).

## Prototype 1 (5 déc. 2026)
- Une salle : four, plan de travail, comptoir, une table. Cases : table (20 F) → serveuse Giulia (45 F) → 2e four (80 F) → table (110 F) → table (150 F).
- Boucle : le four cuit seul (5 s, 4 pizzas max) ; Marco prend jusqu'à 3 pizzas, sert les clients assis, ramasse les billets (8 F + pourboire selon l'attente).
- Client qui attend plus de 35 s : il part sans payer (on perd la commande, jamais la progression).
- Giulia : rapide, une pizza à la fois, s'arrête parfois en chemin (« ? »).
- Cartes pédagogiques une seule fois chacune (intro, cases, Giulia, client parti, fin) ; objectif en haut + flèche au début.
- Caméra zoomée qui suit Marco (700 unités de large en portrait).
- Sauvegarde locale `pizzeria.sauve` toutes les 3 s et en quittant.

## Règles de conception (tirées des jeux précédents)
- Une carte explique chaque mécanisme à sa première apparition, une seule chose à la fois.
- But et objectif toujours visibles, guidage discret.
- Un revers coûte de l'argent, jamais la progression.
- Un seul angle de vue (dessus légèrement incliné) et une seule échelle pour toutes les planches.
- Personnages en style chibi (grosse tête) ; Giulia reste telle quelle (choix de Samuel).

## Images
- Sources dans `planches/` (ChatGPT). `python3 outils/import_planches.py` les découpe dans `a/` (+ `a/sprites.json`).
- Personnages : 8 lignes = directions (bas, bas-droite, droite, haut-droite, haut, haut-gauche, gauche, bas-gauche) ; colonne 0 immobile, 1-3 marche ; Marco et Giulia : colonnes 4-7 en portant une pizza ; clients : 9e ligne = assis vers la droite, vers la gauche, en train de manger.
- Hauteurs dans le monde : Marco 150, Giulia 135, clients 129 à 146. Densité 1,3 px par unité.
- Ouvrier + dame : 2e version de la planche (la 1re avait une grille irrégulière).

## Sons (5 déc. 2026)
- Bruitages générés par Claude avec ElevenLabs (flux « Mamma Mia Calzone — sons »), choisis par Samuel, normalisés en volume dans `s/`.
- `clochette` + `porte` à l'arrivée d'un client ; `ding` quand une pizza sort du four ; `salle-calme` et `salle-pleine` = deux boucles mêlées selon le remplissage de la salle.
- En réserve pour la nouvelle boucle : `petrir`, `brule`, `caisse`. À générer : assiette posée.
- `porte.mp3` vient de « New_sfx_node_7 » (identifié par analyse : grincement grave) ; si c'est en fait la pelle du four, inverser.
- Musiques : générées par Samuel avec Gemini (prompts par niveau de standing, coup de feu, bilan du soir). Le premier envoi était des pages de connexion Google, pas des fichiers audio.

## Nouvelle boucle validée (5 déc. 2026, à coder quand les planches arrivent)
- Départ dans un boui-boui (standing 1 : terne, pauvre), Marco fait tout : pâte au plan de travail → four (cuit 6 s, brûle si on oublie) → service à table → le client paie à la caisse en sortant.
- Embauches (3 à 5 min avant la première, choix entre candidats) : pizzaiolo → serveuse (sert et encaisse) → commis (pâte) → caissier → 2e caisse si la file dépasse 3.
- Matériel à 3 niveaux par poste. Standing en 4 niveaux : boui-boui → trattoria (visuels actuels) → ristorante → grand restaurant. Extensions sur place puis déménagements.
- Gestion sans scénario : déco et style (clientèle), qualité et prix, recrutement, réputation.

## Paramètres d'adresse
- `?neuf` efface la sauvegarde · `?atelier` +500 F · `?pilote` joueur automatique · `?vitesse=4` accéléré.

## Protocole de vérification avant chaque publication
1. `python3 -m http.server 8765` à la racine, puis `python3 outils/test_pilote.py 80 4` : zéro erreur de page, toutes les cases débloquées, héros jamais immobile, ~60 images/s.
2. Regarder les captures téléphone (390 × 844) de chaque écran touché.
3. Sauvegarde : recharger sans `?neuf`, l'argent et les achats sont conservés.
4. Tailles : un nouveau personnage passe par `import_planches.py` avec sa hauteur dans le monde.

## À trancher
- Durée d'une journée de jeu et bilan du soir ; gains pendant l'absence ; classement (chiffre d'affaires ou nombre de restaurants) ; ce que rapporte une visite ; nombre de héros ; musique.
- Ajout à Tabula (entrée `JEUX` dans `app.js` + salon côté serveur).
