# Pizzeria del Spaghetti de la Mamma Mia Calzone — cahier

À lire en premier par toute nouvelle discussion (Claude, ChatGPT ou autre). Jeu de Samuel pour sa plateforme Tabula.
Adresse : https://samueldesbrus-ai.github.io/pizzeria/ (ne pas renommer le dépôt : les sauvegardes y sont liées).
Cahier de conception complet (recherche, leçons des jeux précédents, montée du royaume) : https://claude.ai/artifact/WdTzhxjYtGQ8Pd7j4p1S8p

## L'esprit du jeu (décisions de Samuel)
- Arcade idle de pizzeria, téléphone en portrait d'abord. Paris, 1964 : Marco, Napolitain fraîchement arrivé, part d'un boui-boui miteux et bâtit peu à peu le « royaume de la pizza ».
- Au début on galère et on fait tout à la main (pétrir, cuire, servir, encaisser) ; puis on embauche et on améliore le matériel jusqu'à devenir gestionnaire.
- Vivant et marrant : événements aléatoires, cas insolites sans tomber dans le bizarre. Le joueur ne doit jamais s'ennuyer.
- Pas de scénario imposé : c'est la façon de gérer (déco, carte des pizzas, embauches, réputation) qui change le résultat. L'intrigue de Nino reste une suite de choix.
- Ne s'inspire pas de Pizza Kingdom (jeu existant proche).
- Le rythme compte à chaque instant (pas seulement sur une partie) : pendant le rush, toucher un meuble doit suffire pour agir.

## Règles de conception
- Une carte explique chaque mécanisme à sa première apparition, une seule chose à la fois. Guidage seulement au premier service.
- Un revers coûte de l'argent, jamais la progression.
- Un seul angle de vue (dessus légèrement incliné), une seule échelle, style chibi des planches de Samuel. Les planches font foi : ne pas mélanger d'autres styles.
- La caméra suit Marco au même zoom partout ; « Vue d'ensemble » est un bouton, pas la vue par défaut.
- Tout se vérifie au format téléphone (390 × 844).

## Organisation du code
Pas de module : les scripts de `js/` sont classiques, partagent la même portée globale et sont chargés dans cet ordre par `index.html`.

| Fichier | Contenu |
|---|---|
| `quartier.js` | La rue des Lilas : commerçants, passants, chien, pigeons. |
| `base.js` | Réglages (`R`), recettes, goûts des clients, plan des lieux (four, plan, caisse, passe-plat, `ZONES`, `PASSAGES`, `MURS_AVANT`, `CROCHETS`), catalogue du carnet, état `S` et sauvegarde. |
| `medias.js` | Chargement des images (`IMG`, `a/sprites.json`) et des sons (Web Audio). |
| `ecran.js` | Toile, caméra, doigt et clavier. |
| `chemins.js` | Obstacles, grille et chemins (A*). |
| `acteurs.js` | Marco, employés, clients, tables et sièges, arrivées. |
| `postes.js` | Travail aux postes, service, chantiers, cartes pédagogiques. |
| `carnet.js` | Carnet du patron, pose libre, déplacer / améliorer / revendre. |
| `equipe.js` | Guidage du premier service, employés, joueur automatique. |
| `boucle.js` | `maj(dt)` : une image de jeu. |
| `evenements.js` | Événements aléatoires. |
| `epicerie.js` | Épicerie de la Trattoria. |
| `histoire.js` | Les affaires de famille (Nino). |
| `dessin.js` | Dessin de la scène. |
| `rue.js` | Deux salles sur le même plan de rue. |
| `demarrage.js` | Chargement et boucle d'animation. |
| `accueil.js` | Page d'accueil et trois parties. |

Une variable globale de jeu se lit directement depuis la console ou un test (`heros`, `S`, `clients`, `FOUR`…). `window.JEU` reste pour les anciens outils.

## Boucle de jeu
- Marco : pétrir au plan → prendre la pâte → enfourner → sortir la pizza (elle brûle si on traîne) → servir → le client mange puis paie à la caisse.
- Zones de contact (`ZONES`, tapis pointillés) : on agit en touchant le meuble, de n'importe quel côté accessible. Prendre, poser, enfourner, sortir se font en passant ; pétrir et encaisser à l'arrêt ou en poussant le joystick contre le meuble. Quand des zones se touchent, `zoneDe` choisit selon ce que Marco tient.
- `PASSAGES` : près d'une ouverture (passe-plat, porte), Marco est guidé vers le milieu quand il va vers elle.
- Passe-plat : planche sur le pan gauche du mur de la cuisine, quatre places, accès des deux côtés. Avec une serveuse, Marco y pose la pizza cuite ; la serveuse la reprend côté salle. Pizza oubliée 45 s : jetée.
- Achats : on les pose depuis le carnet, puis une case de chantier (pointillés et cadenas, « Arrête-toi dessus ») se paie à l'arrêt.
- Embauches au choix, chacun avec un avantage et un défaut : pizzaiolo Enzo / Rosa ; serveuse Giulia / Lucia / Paulette ; commis Toni / Momo ; caisse Albert / Josette.
- Réputation (★) : déco, travaux, avis récents des clients (attente, conversation de Marco, départs fâchés). Elle fait venir plus de monde et augmente les pourboires.
- Conversation : 2,5 s près d'un client assis sans rien porter → il patiente mieux et donne 2 F de plus.

## La journée de Marco (js/journee.js)
Décisions de Samuel (10 déc.) : on commence le cœur du jeu par la journée ; ≈ 10 minutes réelles ; le temps libre file seul avec un bouton « Ouvrir le restaurant » ; valable pour les deux restaurants ; squelette d'abord, les courses ensuite.
- Matin 8 h → 11 h 30 (≈ 1 min 30, fermé) · service du midi 11 h 30 → 14 h 30 (≈ 3 min 30) · après-midi 14 h 30 → 18 h 30 (≈ 1 min 30, fermé) · service du soir 18 h 30 → 22 h (≈ 3 min 30) · bilan.
- Fermé : aucun nouveau client, aucun événement ; les clients présents finissent. À 22 h, le bilan s'ouvre quand la salle est vide (servis, fâchés, recettes, dépenses, gain, réputation), puis « Au lit » → jour suivant à 8 h.
- Le premier jour commence en plein service du midi et l'horloge ne part qu'au premier encaissement (apprentissage).
- `S.jour`, `S.journee` (comptes du jour) ; l'heure et les comptes sont communs aux deux restaurants (on ne reprend plus l'heure de la salle en y entrant).
- À venir sur ce squelette : les courses (ingrédients, stock, commerçants), les rencontres et intrigues, l'aménagement pendant le temps libre.

## Économie : stocks, courses, salaires (décisions de Samuel, 10 déc. — codé le 10 déc.)
Document de travail : https://claude.ai/artifact/XiWbZw5PfNkvGVqmbidEvx (état de l'art, repères 1964, réglages proposés).
- Stock d'ingrédients (farine, sauce, tomates, olives…), **sans péremption** pour l'instant ; 8 ingrédients au plus.
- **Gammes de produits** : la gamme change le prix d'achat et la qualité de la pizza (pourboires, réputation).
- **Gros volumes négociés** (décision stratégique) ; réserve à place limitée.
- **Courses d'urgence** dans la journée : on envoie quelqu'un, plus cher (prix non négociés) ; la rupture fait perdre du temps aux clients et aux employés.
- **Prix réels de 1964** : tout le jeu à rééchelonner (≈ ÷ 3 ; Margherita ≈ 3 F ; une journée de SMIG à Paris ≈ 15 F).
- **Salaires chaque soir**, dans le bilan.
- **Crédit de l'épicier** une ou deux fois, avec intérêts ; il pèse sur les négociations. Salaires impayés : la confiance des employés baisse (et la relation avec Giulia).
- Loyer : pas encore tranché.

## Économie telle que codée (js/reserve.js, js/journee.js)
Préconisation validée par Samuel : réaliste dans le ton, généreux dans les chiffres (« comme un film d'époque »).
- **Francs de 1964** : `francs(v)` affiche (centimes, espace insécable), `arrondiF` arrondit aux 5 centimes, `F64` convertit les anciens montants du catalogue (÷ 3). Margherita 3 F ; pourboire max 1 F. Les parties commencées avant sont divisées par 3 une fois (`S.francs1964`).
- **Réserve** : 6 ingrédients (farine, sauce, mozzarella, charcuterie, légumes, olives), `COMPOSITION` par pizza (matière 15 à 40 % du prix), sans péremption, 150 portions max par ingrédient. Colis de la Mamma au départ. Les ingrédients partent **à la commande** ; une pizza infaisable est rayée de l'ardoise et les clients en choisissent une autre.
- **Carnet › Affaires › Réserve** : 2 gammes (de la maison ×1, importé d'Italie ×1,6 → jusqu'à +0,50 F de pourboire), lots de 10 / 50 (−10 %) / 100 (−20 %), « Compléter comme hier ». Restaurant fermé : livraison immédiate.
- **Course d'urgence** pendant un service : 10 portions à +30 %, sans remise ; un employé (commis d'abord) quitte la salle ~45 s, sinon le livreur (~60 s). `enCourse` ne peut pas être réembauché pendant ce temps.
- **Crédit de l'épicier** : 2 fois au plus, +10 % ; pas de remise tant que l'ardoise court ; remboursé le soir.
- **Salaires du soir** (`SALAIRES`) : commis 12 F, serveuse 14 F, caissier 15 F, pizzaiolo 20 F. Impayés : `S.impayes` ralentit l'équipe (`moralEquipe`), `S.giuliaImpayee` gardé pour l'histoire de Giulia.
- **Bilan du soir** = « Le cahier de comptes » : servis, recettes, courses, salaires, achats pour la salle, ardoise, gain du jour.
- Simulation de 4 journées au pilote automatique : ~240 à 290 F de recettes par jour au départ ; courses ≈ 15-20 %, salaires ≈ 20-25 %.
- Pas de loyer pour l'instant (la propriétaire pourra venir plus tard comme personnage).

## Les lieux
- **Boui-boui** (1 080 × 1 920) : la cloison s'ouvre, puis la rénovation apporte finitions et cuisine ouverte (deux plans, second four).
- **Rue des Lilas** : débloquée par la rénovation et une table de trattoria. Les deux salles et les commerces sont sur le même plan de rue ; on passe les portes au joystick. Les clients arrivent par les bouts de la rue.
- **Trattoria des Lilas** (1 420 de large) : cuisine ouverte à droite, commis qui sortent du rideau avec leurs pâtons, terrasse. Chaque salle garde son argent, son équipe, sa carte, son mobilier.
- **Épicerie** : coin de la Trattoria proposé après la première visite de Nino ; trois produits, paniers à retirer.
- Murs qu'on traverse (`MURS_AVANT`) : la façade et le mur de cuisine sont redessinés devant les personnages, ouverture découpée : on passe sous le linteau. Tout nouveau décor doit préciser son pied de mur (`sol`) et son ouverture (`trou`).
- Décorations murales : on choisit le crochet (« Place 1/N ») ; sur les murs de côté, elles sont dessinées de biais (`lateral`). Le crochet 0 (sous la planche du passe-plat) n'est plus proposé et les anciennes sauvegardes sont réaccrochées ailleurs.

### La grande rue (prototype, `?rue-face`, js/ruefront.js)
Décisions de Samuel (10 déc.) : deux rues de face reliées par un angle (rue A : Acacias → Épicerie ; rue B : Temple → Épicerie de quartier, plus tard), La Fornace devient la trattoria de Marco, le boui-boui reste dans la rue des Lilas.
- **Une seule façade** : le rez-de-chaussée de La Fornace (tranche a/rue-a4, calée à 235 px pour que sa porte tombe sur PORTE.x) remplace la façade verte au bas de la salle ; le nom de l'enseigne est peint sur le store. Même image dehors et dedans.
- **Pas de coupure, pas de fondu** : un seul monde (coordonnées de la trattoria, seuil = SEUIL_RUE). Quand Marco passe la porte, la caméra passe du cadrage de face au cadrage vu de dessus et les étages se replient vers le rez-de-chaussée ; Marco reste à l'image.
- Reste : la rue des Lilas et le boui-boui par le bout gauche, la rue B par l'angle, les clients qui arrivent par le trottoir, les commerçants.

## Événements aléatoires
Un toutes les 1 min 40 à 3 min 30 après le premier encaissement, jamais deux fois le même de suite.
- **Critique incognito** (imperméable, petit ✎) : servi vite → ★ +0,2 ; parti fâché → ★ −0,3 pendant 3 min.
- **Car de touristes** : 40 s de rush, margherita, gros pourboires, flashs.
- **Chat de gouttière** : il vole une pizza sur le passe-plat ; Marco le chasse en s'approchant.
- **Accordéoniste** : une part (5 F) → il joue 90 s dans la salle (patience ×1,5, pourboire +1) ; refus → il boude et joue faux.
- **Averse** : plus de passants, l'ardoise ne sert plus.
- **Client sans le sou** : la plonge (il pétrit 30 s) ou « laisse filer » (★ +0,05).
- **Lettre de Naples** : 4 recettes secrètes de la Mamma (Montanara, Nerano, Scarpariello, La Mamma Mia).
- **Magicien** : client occasionnel qui fait un tour avec sa pizza. Une table de quatre peut recevoir un groupe.

## Les affaires de famille (Trattoria)
Après plusieurs encaissements à la Trattoria, Nino (ancien voisin de Marco à Naples) revient de visite en visite : dépôt-vente, caisse sans facture, lettre de la sœur, couvert du jeudi. Chaque visite est une carte à choix.
- Si Marco accepte le pacte, Nino et l'homme au pardessus attendent à la table du fond (« Parler à Nino ») : rompre l'accord, ou le garder (24 F, table réservée trois encaissements).
- La scène du quai a été retirée (déc. 2026) ; les anciennes sauvegardes qui y étaient reprennent à la table.

## Images
- Sources : `planches/` (lots ChatGPT de Samuel). `outils/import_planches.py` (lots 1-2), `outils/import_l3.py` (lot 3), `outils/import_assis.py` (poses assises) découpent dans `a/` et complètent `a/sprites.json`.
- Personnages : 8 lignes = directions (bas, bas-droite, droite, haut-droite, haut, haut-gauche, gauche, bas-gauche) ; colonne 0 immobile, 1-3 marche ; qui porte une pizza a les colonnes 4-7. Hauteurs dans le monde : Marco 150, Giulia 135, clients 129 à 146. Densité 1,3 px par unité.
- Objets détourés par IA (rembg isnet), sauf la case de chantier (pointillés clairs, détourage classique).
- `a/clients-paris.webp` : dix habitués en petit format, à remplacer un par un par de vraies planches (décision de Samuel).
- En réserve pour la suite : Sofia (héroïne jouable), objets d'événements, déco de saison, triporteur, pigeon, ristorante et grand restaurant, carte de Paris, écussons.

## Sons
- Bruitages ElevenLabs (flux « Mamma Mia Calzone — sons ») dans `s/`. Ambiance de salle : deux boucles mêlées selon le remplissage. Accordéon et pluie synthétisés.
- Musiques : à recevoir de Samuel (Gemini).

## Sauvegarde et parties
- Trois parties : clés `pizzeria.v3`, `pizzeria.v3.2`, `pizzeria.v3.3` (+ `.trattoria` pour la 2e salle), partie choisie dans `pizzeria.partie`. Effacer la partie en cours coupe la sauvegarde automatique.

## Paramètres d'adresse
- `?direct` saute l'accueil · `?neuf` efface la partie · `?atelier` +500 F · `?pilote` joueur automatique · `?vitesse=4` accéléré · `?evt=<nom>` lance un événement.
- Essais sur sauvegardes séparées : `?direct&essai-quartier&promenade` (rue) · `…&olive&restaurant=trattoria` (Trattoria) · `…&olive&epicerie&restaurant=trattoria` (épicerie) · `…&olive&jeudi&restaurant=trattoria` (table de Nino).

## Vérifier avant chaque publication
1. `python3 outils/test_jeu.py` : 9 tests de bout en bout au format téléphone (accueil, premier service, progression, 7 événements, Trattoria, rue, épicerie, histoire, parties). Captures dans `/tmp/pizzeria-tests`. Un test : `python3 outils/test_jeu.py trattoria`.
2. `python3 outils/test_pilote.py 80 4` (serveur `python3 -m http.server 8765` à la racine) pour suivre une partie seconde par seconde.
3. Regarder les captures de chaque écran touché.

## Reste à faire
- Redessiner les dix habitués de l'atlas, un par un, en vraies planches.
- Bilan du soir et journées ; gains pendant l'absence ; classement Tabula (chiffre d'affaires ou nombre de restaurants).
- Suite du royaume : ristorante, grand restaurant, quartiers de Paris ; Sofia jouable.
- Musiques.
