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
| `repliques.js` | Qui est qui (genre, âge, description), répliques accordées, salle réelle (zones, tablées), banque de Muse. |
| `acteurs.js` | Marco, employés, clients, tables et sièges, arrivées. |
| `postes.js` | Travail aux postes, service, chantiers, cartes pédagogiques. |
| `carnet.js` | Carnet du patron, pose libre, déplacer / améliorer / revendre. |
| `candidats.js` | Les dix nouveaux candidats (rôles, carte d'embauche, portraits d'emprunt, « part à »). |
| `fiche.js` | La fiche d'un employé qu'on touche : caractère, état, moral, quatre phrases. |
| `toucher.js` | Toucher un meuble (four, plan, caisse, passe-plat, table, chantier) : Marco y va tout seul. |
| `equipe.js` | Guidage du premier service, employés, joueur automatique. |
| `boucle.js` | `maj(dt)` : une image de jeu. |
| `evenements.js` | Événements aléatoires. |
| `epicerie.js` | Épicerie de la Trattoria. |
| `paliers.js` | Les systèmes qui arrivent par chapitres (réserve automatique au chapitre 1). |
| `histoire.js` | Les affaires de famille (Nino). |
| `fornace.js` | Acquérir La Fornace : bail, visite, travaux, inauguration. |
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
- **Le soir** (demande de Samuel) : à 22 h, la salle vide, l’équipe se rassemble autour de Marco ; le bilan s’ouvre ; « Payer l’équipe et fermer » : chacun sort par la porte. Puis la nuit : rue assombrie, salle éclairée, lueur des réverbères posés ; bouton « Aller au lit » → jour suivant, l’équipe revient. `S.bilanFait` évite de payer deux fois si la page est rechargée la nuit.
- Les vitres des façades laissent voir le sol de la salle (boui-boui : `carreauxFacade`, voile à 70 % sur le calque de devant).
- Le premier jour commence en plein service du midi et l'horloge ne part qu'au premier encaissement (apprentissage).
- `S.jour`, `S.journee` (comptes du jour) ; l'heure et les comptes sont communs aux deux restaurants (on ne reprend plus l'heure de la salle en y entrant).
- À venir sur ce squelette : les courses (ingrédients, stock, commerçants), les rencontres et intrigues, l'aménagement pendant le temps libre.

## Économie : francs de 1964, réserve, salaires (js/reserve.js, js/journee.js)
Décisions de Samuel (10 déc.) ; document de travail : https://claude.ai/artifact/XiWbZw5PfNkvGVqmbidEvx
- **Francs de 1964** : tout le jeu ÷ 3 (Margherita 3 F, une journée de SMIG parisien ≈ 15 F). `francs(v)` pour afficher, `arrondiF` aux 5 centimes, `F64` convertit les anciens montants du catalogue. Les parties d'avant sont divisées par 3 une fois (`s.francs1964`).
- **Réserve** : 6 ingrédients (farine, sauce, mozzarella, charcuterie, légumes et herbes, olives et anchois), `COMPOSITION` par pizza (matière 15 à 40 % du prix), sans péremption, 150 portions de place par ingrédient. Colis de la Mamma au départ. Les ingrédients partent **à la commande** (`arrivee` → `consomme`).
- **Rupture** : une pizza dont il manque un ingrédient est rayée ; le client choisit dans ce qui reste ; réserve vide → plus de clients et une annonce.
- **Gammes** : De la maison (×1) ou Importé d’Italie (×1,6) ; la part importée d’une pizza donne jusqu’à 50 centimes de pourboire en plus.
- **Achats en personne** (décision de Samuel) : chez Giuseppe, l’épicier, dans la rue des Lilas (x 2600), ou auprès de Pietro, son garçon, qui attend près de la porte pendant le temps libre tant que la rue n’est pas ouverte. La boutique montre la caisse à chaque achat. Le carnet › Réserve ne sert qu’à consulter et, en service, à envoyer quelqu’un en urgence.
- **Lots** : 10 (prix catalogue), 50 (−10 %), 100 (−20 %) ; « Compléter comme hier ».
- **Course d’urgence** en service : 10 portions à +30 %, sans remise ; un employé (commis, sinon serveuse) quitte l’équipe 45 s ; sans employé, le livreur met 60 s.
- **Salaires du soir** dans le bilan : commis 12 F, serveuse 14 F, caisse 15 F, pizzaiolo 20 F. Impayés : l’équipe ralentit (−15 % par soir impayé), Giulia s’en souvient (`S.giuliaImpayee`).
- **Crédit de l’épicier** : jamais sans le demander (« Demander crédit », carte de confirmation) ; deux fois au plus, 10 % d’intérêt, remboursé au bilan ; pas de remise sur volume tant que l’ardoise court.
- Le bilan est « Le cahier de comptes » : servis, recettes, courses, salaires, achats pour la salle, ardoise, gain.
- Pas encore : courses à pied dans la rue (quand la rue de face sera prête).

## Les systèmes arrivent par chapitres (js/paliers.js)
Décision de Samuel (11 déc.) : trois paliers, calés sur les chapitres discrets (`CHAPITRES`, js/economie.js).
- **Chapitre 1** : la boucle seule. `reserveAuto()` : Pietro refait la réserve « comme hier » au début du matin et de l’après-midi (`livraisonPietro`, les deux maisons, avec ce que la caisse peut payer, ligne « Courses » du cahier) et dépanne en service (`depannagePietro` : 20 portions au prix normal, 60 s, quand un ingrédient de la carte passe sous 6). La boutique n’a rien à choisir (`rendPietroAuto`). Pas de prix réglables, de gamme, de mode, de marché ni de gestionnaire.
- **Chapitre 2** : `courses` (lots, « Compléter comme hier », crédit, urgence), puis `prix` (Carnet › Carte).
- **Chapitre 3** : `gamme`, `mode`, `marche`, `gestionnaire`.
- Au plus un système par matin (`systemeDuMatin`, dans `nouveauJour`), chacun avec sa carte `sys_<id>`. `S.systemes` (commun aux deux maisons) note le jour d’ouverture ; une rechute (chapitre 1) ne referme rien.
- Anciennes parties : elles reçoivent sans carte ce que leur chapitre avait ouvert. `?tout` ouvre tout ; les sauvegardes d’essai (`?essai-quartier`) aussi, sauf avec `?paliers`.
- Test : `python3 outils/test_jeu.py paliers`.
- Soir gagnant (chapitre 1, décision de Samuel du 11 déc.) : l’exploitation seule, recettes − courses − salaires et loyers dus ; les achats pour la salle ne comptent pas (`exploitation`, js/maisons.js).

## Les lieux
- **Boui-boui** (1 080 × 1 920) : la cloison s'ouvre, puis la rénovation apporte finitions et cuisine ouverte (deux plans, second four).
- **Rue des Lilas** : débloquée par la rénovation et une table de trattoria. Les deux salles et les commerces sont sur le même plan de rue ; on passe les portes au joystick. Les clients arrivent par les bouts de la rue.
- **Trattoria des Lilas** (1 420 de large) : cuisine ouverte à droite, terrasse. Le commis pétrit au plan de la cuisine comme au boui-boui (retour de Samuel, 11 déc. : il ne sort plus du rideau de la réserve avec ses pâtons). Chaque salle garde son argent, son équipe, sa carte, son mobilier.
- **Épicerie** : coin de la Trattoria proposé après la première visite de Nino ; trois produits, paniers à retirer.
- Murs qu'on traverse (`MURS_AVANT`) : la façade et le mur de cuisine sont redessinés devant les personnages, ouverture découpée : on passe sous le linteau. Tout nouveau décor doit préciser son pied de mur (`sol`) et son ouverture (`trou`).
- Décorations murales : on choisit le crochet (« Place 1/N ») ; sur les murs de côté, elles sont dessinées de biais (`lateral`). Le crochet 0 (sous la planche du passe-plat) n'est plus proposé et les anciennes sauvegardes sont réaccrochées ailleurs.

### La grande rue (prototype, `?rue-face`, js/ruefront.js)
Décisions de Samuel (10 déc.) : deux rues de face reliées par un angle (rue A : Acacias → Épicerie ; rue B : Temple → Épicerie de quartier, plus tard), La Fornace devient la trattoria de Marco, le boui-boui reste dans la rue des Lilas.
- **Une seule façade** : le rez-de-chaussée de La Fornace (tranche a/rue-a4, calée à 235 px pour que sa porte tombe sur PORTE.x) remplace la façade verte au bas de la salle ; le nom de l'enseigne est peint sur le store. Même image dehors et dedans.
- **Pas de coupure, pas de fondu** : un seul monde (coordonnées de la trattoria, seuil = SEUIL_RUE). Quand Marco passe la porte, la caméra passe du cadrage de face au cadrage vu de dessus et les étages se replient vers le rez-de-chaussée ; Marco reste à l'image.
- Reste : la rue B par l'angle de droite (images à venir du Graphisme), les commerçants de la rue A.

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
- Marche : les jambes avancent avec la distance parcourue (`avancePas`, dessin.js), un cycle de 4 images couvrant deux foulées. `foulee` (unités du monde, 42 à 72, 55 par défaut) est mesurée sur l'écart des pieds en profil (`/tmp/analyse/foulee.py`, à refaire après un import). Plus de glissade : le corps et les pieds vont au même train.
- Lot 4 (`outils/import_l4.py`) : chaque ligne de marche est calée sur la tête **et** la hauteur de la ligne immobile (moyenne des deux) ; une ligne aux proportions trop différentes (les « miniatures » du bas des planches) est écartée, quitte à n'avoir qu'un ou deux pas.
- Poses assises fabriquées (`outils/assis_temoins.py`, réglées à la main : rocker, lycéenne, concierge) : haut du corps repris de la pose debout, jambes pliées peintes avec la texture du pantalon, main portée à la bouche avec une part pour l'image « mange ». Même échelle que debout. Les anciennes poses assises sont environ 18 % plus petites que leurs personnages debout, et leur 2e image de profil est en fait une vue de dos.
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

## Cuisine agrandie (deux plans, deux fours)
- Chaque plan de travail garde ses pâtons (`PLAN.stock`, `ANNEXE.stock`, `patons(k)`) : ce qu'on pétrit au second plan y reste.
- Lino prend d'abord au second plan, Rosa ou Enzo au plan principal ; chacun peut se servir chez l'autre s'il y a au moins deux pâtons ou si l'autre pizzaiolo n'est pas là (`sourcePatons`).
- Seul le four principal touche la passe : les pizzas du second four ne s'y posent plus d'elles-mêmes. Lino les porte jusqu'à la passe (`DEPOT_PASSE`, côté cuisine) et attend, pizza en main, si elle est pleine. Marco sorti du second four garde la pizza en main.
- Sans Lino, Marco peut prendre un pâton pour charger le second four (`fourLibrePourMarco`).
- Plan de pétrissage sans extension : plus d'image « table garnie » (une pizza géante) ; les pâtes étalées se dessinent une à une, à leur taille.
- Poses assises de repli (`assiseMarche`) : coupe aux trois quarts de la hauteur (et non plus à 60 %, qui ne gardait que la tête des personnages chibi).
- 13 déc. : vu de dos (tabouret du boui-boui surtout), le repli ne coupe plus net à la taille : le bas du corps est gardé, écrasé à 30 % de sa hauteur (cuisses en raccourci vers la table), fondu sur 6 px seulement, et le client descend de 60 % de cette hauteur pour reposer sur l'assise. Concerne les vingt habitants du lot 4 sans pose assise (moustachu, bouquiniste, hippie…).

## La nuit dehors
- Après le départ de l'équipe (`nuitDehors()`, js/quartier.js) : commerçants rentrés (on ne leur parle plus, pas de courses chez Giuseppe), plus de chien ni de pigeons, un seul piéton (l'agent qui fait sa ronde ; la concierge sur la rue de face).
- Les devantures de la rue des Lilas s'assombrissent davantage (boutiques fermées).
- La lumière des deux salles passe par leurs vitres (`lumieresSalles`, js/journee.js) : carreaux éclairés et flaque chaude sur le trottoir devant chaque vitre ; sur la rue de face, les vitres de La Fornace s'allument.

## Personnages : sosies et bousculades
- Jamais deux fois la même silhouette au même endroit : un client ne peut pas être un personnage déjà là (autre client, équipe, gens de la rue visibles) ; une tablée n'a pas de sosies ; un piéton de la rue dont le sosie est client disparaît le temps du repas (`personnagesPresents`, js/acteurs.js).
- Le moins possible deux fois le même jour : un client déjà venu aujourd'hui pèse 8 fois moins dans le tirage (`S.vusDuJour`, vidé au nouveau jour).
- On ne se traverse plus (`separePersonnages`) : deux personnes debout trop proches s'écartent, celle qui marche cède ; au-delà d'une seconde de blocage, celle qui marche se faufile. Dans la rue, les piétons s'écartent devant Marco.

## La rue s'ouvre par l'histoire
- Plus de déblocage par l'achat d'une table : le deuxième matin, Madame Rose (la fleuriste) frappe à la porte (carte `quartier`), la rue des Lilas s'ouvre et Marco peut aller lui-même chez Giuseppe. Les anciennes parties gardent leur rue ouverte (`S.quartierDebloque`).
- Rue de face (`?rue-face`) : pas encore le jeu normal ; il faut d'abord le coin de rue qui relie la rue de La Fornace à la rue des Lilas, sinon Marco resterait coincé devant la trattoria.

## Poses assises réglées à la main
- `outils/assis_temoins.py` : un réglage par personnage (coupe du buste, cuisse, tibia, genoux, chaussures détourées, matière). Haut du corps d'origine ; jambes en une seule silhouette cernée, de la couleur du vrai tissu (ou des vrais carreaux d'une jupe) ; vraies chaussures.
- De dos : vue de trois quarts (ligne 3), une seule jambe qui part vers la table ; les pieds ne sont plus sous le buste.
- « Mange » de profil : l'autre bras (plus sombre) porte une part à la bouche, la main du devant reste posée. De face et de dos : la tête plonge vers l'assiette.
- Même échelle que debout. Ajouter un personnage = ajouter son réglage, contrôler la planche (`planche`), puis `atlas` en repartant de l'atlas d'avant.

## Mobilier par plans
- `outils/calques_mobilier.py` détoure au pixel près, dans chaque image de table, les pièces qui doivent repasser devant un client : `<img>-plateau` (nappe ou plateau, et ce qui est posé dessus) et `t-table4-dossier` (tout le bois de la chaise du premier plan, opaque : montants, barreau du haut, traverse, pieds ; la paille de l'assise retirée par remplissage arrêté au trait, sauf sa tranche, qui reste devant le client). Les objets posés (cruche, basilic, salière) sont pris en entier par leur couleur dans une boîte, sans les brins de paille de la chaise du fond. Remplissage arrêté par le trait d'encre, borné par un contour grossier ; plateau ajouré de la terrasse pris en ellipse.
- Ordre des plans : client de côté → le plateau repasse sur ses jambes, seulement sous ses hanches et de son côté (`plateauSurGenoux`) : ses genoux passent sous la table, son buste reste devant. Client du fond → la nappe entière repasse devant lui. Client de dos → le dossier repasse devant lui.
- Les poses de face (place du fond) ont leur point d'assise pris au ventre, pour que la nappe cache les hanches.

- Place de devant de la trattoria (vue de dos, `chaise` dans MODELES_TABLE) : la pose trois quarts dos lançait les jambes vers la droite, et le pied sortait à côté de la chaise. Le client est découpé (`dessineClientAssis`) : tout au-dessus des épaules, plus bas seulement entre les montants du dossier (31 en haut, 27 à l'assise), rien sous la paille ; ses jambes passent sous la nappe. Même découpe pour les places de dos de la formica (tabouret : `chaise: [30, 28, -12, 9]`, tout au-dessus des hanches, puis seulement le plateau du tabouret) et de la petite table des Lilas (`chaise-lilas-dos` : `[27, 24, -62, -20]`, montants du dossier, rien sous la paille). Test `jambes` (les trois tables).

## Poses assises dessinées (Copilot)
- `outils/import_assis_planche.py nom planche.png` : planche 3 × 2 (face, profil vers la droite, trois quarts dos vers la droite ; assis puis il mange). Fond blanc retiré par remplissage depuis les bords et dans les petits enclos blancs (entre le bras et le cou) ; une seule échelle pour les six images, calée sur la largeur du haut de la tête du personnage debout ; assise sous la cuisse (profil, dos) ou au ventre (face, place du fond) ; l'image « mange » reprend l'assise de l'image assise.
- Premier personnage : le marin (planche dans `planches/assis/`).
- 17 déc. : les neuf poses perdues refaites par Samuel avec Copilot (poète, moustachu, maman, élégante, disquaire, lycéenne, couturière, concierge, bourgeoise), importées depuis la planche contact (planches/assis/<nom>.png, environ 190 px de haut par figure : l'import réduit de 0,66 à 0,89, assez pour le jeu). Elles remplacent les poses réglées à la main de la lycéenne et de la concierge (leurs anciennes images restent dans l'atlas, inutilisées). Test `poses_assises` ; les neuf passent aussi le test `jambes`. L'invite Copilot est dans le message du 10 décembre au soir (assis sur une chaise invisible, même style, fond blanc, trois vues, puis la même planche en train de manger).

## Paroles (js/paroles.js)
- Calendrier : le jour 1 est le lundi 1er juin 1964 (la date avance aussi par les ellipses de saison, js/saisons.js) ; météo tirée une fois par jour (soleil, chaleur, gris, pluie), annoncée le matin avec la date.
- Bulles en passant : Marco passe près de quelqu'un de l'équipe → une réplique au-dessus de sa tête, sans arrêter le jeu (au plus une toutes les 14 à 26 s, pas deux fois la même personne avant une minute). Répliques selon le moment (arrivée du matin, service, temps calme), le métier et la personne, la météo, l'époque.
- Moments du jour : le matin, l'équipe parle du temps ; le soir, un mot de l'équipe dans le cahier de comptes (`motDuSoir`).
- Giulia (`ligneGiulia`) : d'abord comme les autres ; puis, au plus un pas par jour et seulement après plusieurs jours ensemble, quatre fils qui avancent doucement et reviennent sur ce qui a été dit (Naples et la mer, sa famille à Belleville, son père venu de Turin, ses cours de sténo). Impayée, elle est plus froide. Les autres ne le remarquent que tard (après cinq pas et le huitième jour) et rarement (1 fois sur 10).
- Clients : habitués reconnus à la troisième visite (`S.visites`), impatience quand l'attente dure, salle pleine, météo, l'époque (Tour de France 1964, yé-yé, Parapluies de Cherbourg, Gendarme de Saint-Tropez à partir de septembre…). Clients entre eux : de temps en temps, deux convives d'une même table échangent deux répliques.
- Voisins : selon la météo, le matin, le soir et l'époque, ils ont d'autres mots que leur bonjour habituel.

## Économie de fond (js/economie.js) — décisions de Samuel, 11 déc.
- **Affluence** : selon le jour (lundi ×0,8 … samedi ×1,3, dimanche ×1,1) et la météo (pluie ×1,15, chaleur ×0,85), multipliée dans le rythme d'arrivée.
- **Prix réglables** : prix conseillé (1964) ± 20 %, par 50 centimes (Carnet › Carte, « − 50 c / + 50 c »). Plus cher : moins de monde (moyenne de la carte, ×0,7 à ×1,3) et la pizza se choisit moins ; moins cher : l'inverse. Le client paie `prixDe(k)`.
- **Mode** : chaque semaine, une pizza connue est à la mode du mercredi au vendredi (choisie 3 fois plus, +10 % de monde si on la sert), puis elle lasse deux jours (×0,7). **Marché** : tous les cinq jours, un ingrédient est en pénurie (×1,35) ou en arrivage (×0,75) pendant trois jours. Giuseppe l'annonce (boutique, rue) ; les clients en parlent.
- **Loyer du samedi** : 12 F (boui-boui), 50 F (trattoria), chacun sur sa caisse. Madame Lefèvre, la propriétaire, passe au bilan. Faute d'argent, elle patiente une semaine ; le samedi suivant, c'est le double ; encore impayé → faillite.
- **Faillite** (aussi : impayés trois soirs, caisse vide, plus de crédit) : la première est une rechute (meubles saisis sauf une table, l'équipe s'en va, dettes effacées, plus de crédit) ; la deuxième met fin à la partie (épilogue, on recommence).
- **Chapitres discrets** de l'ascension de Marco (`S.chapitre`) : vivre de son travail (3 soirs gagnants de suite) → faire marcher la boutique (★ 2,5 et 80 clients servis, `ETOILE_CHAPITRE`) → faire vivre ses amis (3 employés payés 5 soirs de suite) → l'héritage (la trattoria tourne et 600 F en caisse) → devenir incontournable. Pas de liste : une pensée de Marco dans le cahier du soir, et Giulia y prend de plus en plus de place.

## Les clients par le trottoir de la rue A (js/acteurs.js, js/ruefront.js) — choix de Samuel, 11 déc.
- En rue de face, les clients (et l'acheteur de l'épicerie) arrivent par un bout de la rue au hasard, juste hors de l'écran (`horsVueRueA` : 700 au moins de la porte, repoussé hors du champ si besoin), longent le trottoir sur `VOIE_FACE` puis passent par la marche de la porte. Ils repartent par un côté au hasard, sur `VOIE_FACE_SORTIE`. Le cheminement (A*) ne vaut qu'entre 0 et la largeur de la trattoria : au-delà, ils marchent tout droit (`bordTrottoirFace`).
- Un client seul sur trois environ flâne (`flane`) : il s'arrête 1 à 2 s devant une ardoise posée sur le trottoir, sinon devant la vitrine du côté d'où il vient (`pointLecture`), tourné vers elle. Les points d'un chemin peuvent porter `pause` et `dir` (`suit`). Les tablées et les mariés ne flânent pas.
- Les badauds (`badauds`, `majBadauds`) : toutes les 22 à 42 s pendant le service, un passant s'arrête à l'ardoise ou à la vitrine puis continue vers l'autre bout. Pour l'ambiance seulement, ils ne comptent ni dans l'affluence ni ailleurs (la question d'une vraie hésitation des clients est posée à l'Économie). Test `rue_a`.

## Le coin de rue (rue de face en jeu normal)
- La rue de face est le jeu normal (`RUE_FACE`, l'ancienne vue de dessus avec `?rue-dessus`) ; ses six tranches se chargent avec le quartier (`chargeRueA`).
- La rue des Lilas (vue de dessus, le boui-boui, Giuseppe) s'arrête à l'angle (`COIN_LILAS`, 40 avant le lot de la trattoria) : la caméra ne va plus au-delà et la trattoria n'y est plus dessinée. En poussant à droite sur le trottoir, Marco tourne le coin.
- Le bout gauche de la rue A (le Café des Acacias) fait l'angle avec la rue des Lilas : en arrivant des Lilas, Marco entre dans la rue A par la gauche, tourné vers la droite ; en poussant à gauche au bout, il revient dans la rue des Lilas. (Avant le 11 déc., on arrivait par le bout droit, à l'envers du plan.)
- **Tourner le coin par la rue de côté** (retour de Samuel, 11 déc. au soir : « pas fluide, pas beau, transition PowerPoint, la taille change, une carte en haut ») : remplace le travelling. Au bout de chaque rue, une rue de côté s'enfonce dans le décor (`COINS`, `RUELLE`) : derrière le Café des Acacias (peinte sur la tranche a/rue-a1), et au bout droit de la rue des Lilas (provisoire : la même ruelle retournée, sans le Café, `dessineAngleLilas`, en attendant une vraie image d'angle du Graphisme). Marco va au bout (pousser vers le bout, ou monter près du coin), marche jusqu'au coin, puis s'enfonce de dos dans la ruelle en rapetissant (perspective vers le point de fuite, `vueRuelle`) pendant que la caméra s'approche (`cadragePassage`, ×1,9). Au fond, court fondu (0,35 s) sur la ruelle de l'autre rue, d'où il revient de face en grandissant pendant que la caméra recule. Sa position logique reste sur le trottoir ; le décalage et la taille ne sont que dessinés (`marcoDansRuelle`). `virage` vaut l'état du passage (`phase` : va, monte, descend) ; l'entrée est bloquée pendant ce temps (`majPassage`, js/boucle.js).
- **Même taille de personnages dans les deux rues** : dehors, la rue des Lilas prend le cadrage de la rue des Acacias (`majCadrageDehors`, js/dessin.js : zoom vh / 1001, pied des façades à 60 % de l'écran), et revient en 0,6 s au cadrage de la salle quand Marco entre au boui-boui.
- Plus de mini-carte en haut de la rue des Acacias : le nom de la rue s'affiche à sa place comme rue des Lilas.
- Le chien de la rue des Lilas fait demi-tour aux bouts (il trottinait sur place contre le bord) et ne passe plus l'angle.
- Plus d'arrêt sur image : les six tranches de la rue A sont décodées d'avance en ImageBitmap (`decodeTranche`) ; la première image de la rue A prenait 250 ms (50 ms au plus maintenant, mesuré en headless). Le test `coin` vérifie les bitmaps et qu'aucune image ne dépasse 150 ms pendant le passage.
- **Pluie** (retour de Samuel, 11 déc.) : dehors (rue de face, ou rue des Lilas quand Marco est sur le trottoir), tout l'écran se couvre, ciel peint compris : couleurs ternies (`saturation`), lumière baissée (`multiply`), gouttes fines et pâles partout. Dans la salle, seule la bande de rue en bas se mouille, comme avant. Test `pluie_rue`.
- Le bout droit (l’épicerie, plaque repeinte « Rue du Temple » au canevas) mènera à la rue B, pas encore dessinée. En attendant (choix de Samuel, 11 déc.) : une barrière de travaux dessinée au canevas (`BARRIERE`, `dessineBarriere` : deux tréteaux, planches rouges et blanches, panneau « Rue du Temple · Travaux », lanterne rouge qui clignote la nuit), au fond du trottoir pour que les passants de la rue A passent devant. Marco s'arrête devant (`FIN_RUE_A`) et le dit d'une bulle (`marcoAuBoutDroit`). Ses bulles s'effacent quand il tourne un coin.
- Trottoir élargi (retour de Samuel, 11 déc. : « on se trouve coincé tous les deux mètres ») : sous le pied des façades, le sol des tranches est étiré ×1,8 en profondeur (`ETIRE`, `imgY`, `dessineTranche`), le cadrage de face montre le trottoir entier (le haut des toits passe sous les compteurs). Marco longe librement la façade (la marche de la porte ne le bloque plus de côté) et glisse autour des réverbères sans s'arrêter (rue A et rue des Lilas). Files des clients : `VOIE_FACE` +80, `VOIE_FACE_SORTIE` +135. Test `trottoir`.
- Le passage (`tourneCoin`, `dessineVirage`) : un quart de tour de caméra en 0,75 s, comme une boîte qu'on tourne — l'ancienne vue se pince d'un côté, la nouvelle s'ouvre de l'autre, l'arête de l'angle dans l'ombre. Pas de fondu, pas de coupure.
- L'horloge affiche la date de 1964 (« lun 1 juin · 11:36 ») ; le premier matin s'annonce avec la date et le temps dès le premier encaissement.

## Le gestionnaire de la réserve (js/gestionnaire.js) — décision de Samuel, 11 déc.
- La réserve est derrière le rideau de la trattoria ; on y engage un gestionnaire (Carnet › Affaires › Réserve, à la trattoria). Trois candidats :
  - **Firmin**, vieux comptable des Halles : négocie (−10 % de plus), achète gros les jours d'arrivage, peu les jours de pénurie ; +60 places ; 18 F le soir ; absent le lundi.
  - **Paolo**, le petit frère de Giulia : 9 F ; se trompe dans les quantités (jusqu'à ±45 %), apprend en 20 jours ; +20 places ; Giulia en parle.
  - **Odette**, jeune femme de l'école de commerce : prévoit au plus juste (affluence du jour, pizza à la mode) ; −5 % ; +40 places ; 16 F ; refuse toute marchandise sans facture (à brancher sur l'histoire de Nino).
- Chaque matin, il refait les stocks au meilleur lot sans toucher à l'argent des salaires ni au loyer en retard ; son compte rendu remplace l'annonce du matin. Il conseille dans le carnet (pénurie, arrivage, mode, stocks bas). Son salaire est payé au bilan avec l'équipe.
- À faire en images (Copilot) : la réserve derrière le rideau, les trois candidats.

## La nuit, deuxième version (js/journee.js, js/decor.js) — retours de Samuel, 11 déc.
- Deux calques : le décor reçoit le voile avec les salles et les vitres éclairées (`voileNuit(true)`) ; les figures du trottoir (passants, Marco, terrasse, ardoises, réverbères) sont dessinées à part et reçoivent un voile **sans** les vitres (`figuresDeNuit`). Quelqu'un devant une vitre éclairée reste dans la nuit ; seuls les réverbères l'éclairent.
- Porte du boui-boui ouverte la nuit : toute l'embrasure s'éclaire, sauf le battant replié (`lumieresSalles`) ; avant, seul le carreau de la porte fermée restait éclairé, en carré, au-dessus d'une ouverture sombre. Les attaches de la guirlande passent derrière les réverbères (la guirlande est une figure à part, triée juste avant eux).
- La salle et ses vitres laissent passer la même lumière (0,8), la porte vitrée du boui-boui comprise (avant : salle plus sombre que les vitres, porte grise « transparente »).
- Rue de face : la salle n'est éclairée que quand la façade s'est repliée ; la pierre claire de la rue A reçoit un voile de plus.
- Devantures fermées : rideaux de fer baissés (dessinés, coupés autour des pots de fleurs) sur les trois boutiques des Lilas et les quatre commerces voisins de La Fornace ; plus personne aux balcons, rideaux tirés aux deux fenêtres où l'on voyait quelqu'un ; deux fenêtres veillent encore, chaudes derrière leurs rideaux.
- Les réverbères sont ceux de la ville : tous les 560 px le long de la rue des Lilas (700 px dans la rue A), au bord du trottoir ; on les contourne. Le réverbère n'est plus au catalogue (ceux déjà posés sont remboursés).
- Décorations de saison, tendues de réverbère en réverbère : fanions tricolores de juin à août, guirlandes d'ampoules du 1er décembre au 6 janvier (allumées la nuit). Une seule grande guirlande par portée (retour de Samuel, 11 déc.) : une corde qui pend, et des fanions ou des ampoules pris un à un dans l'image (`PIECES_DECO`, `guirlandeEntre`, `dessineGuirlande`), un nœud à chaque réverbère.

## Les pièces à part (js/pieces.js) : chez Giuseppe, la réserve — images Copilot, 11 déc.
- Près de Giuseppe, dans la rue des Lilas : « Entrer chez Giuseppe ». L'intérieur (a/epicerie-giuseppe.webp, source dans planches/decors/) est une pièce à part, vue de dessus, décalée à y = 3000 pour que rien du restaurant ne réagisse à Marco.
- Marco entre par la porte vitrée (en bas), Giuseppe l'accueille d'une phrase (nouvelles du marché d'abord), derrière son comptoir (le comptoir est repeint par-dessus ses jambes). Au comptoir : « Faire les courses · Giuseppe » ouvre la boutique du carnet. En redescendant par la porte, Marco ressort sur le trottoir, là où il était.
- La devanture repasse devant Marco quand il franchit la porte ; un court fondu au noir à l'entrée et à la sortie. Le soir, Giuseppe baisse son rideau et met Marco dehors.
- La réserve de la trattoria (a/reserve-trattoria.webp ; la variante de face non retenue est gardée dans planches/decors/) : Marco y entre en poussant vers le haut contre le rideau de la cuisine (`RIDEAU_PATE`). Le gestionnaire engagé attend près du bureau (son portrait a/firmin, a/paolo, a/odette s'il est chargé, sinon professeur, étudiant, secrétaire) ; au bureau, « Les comptes de la réserve » (ou « Engager un gestionnaire ») ouvre l'onglet Réserve du carnet. On ressort en redescendant par le rideau.
- Ajouter une pièce : une entrée dans `PIECES` (peinture, sol, porte, mur de devant, personnage, action).

## Une seule caisse — décision de Samuel, 11 déc.
- L'argent suit Marco d'un restaurant à l'autre (`entreRestaurant`). La première fois, les deux caisses d'avant se rejoignent (`caisseUnique`). La caisse est aussi gardée à part (`<partie>.caisse`) pour qu'un rechargement reprenne le bon montant.

## Deux restaurants, une caisse (js/maisons.js) — doc de l'économie, décisions de Samuel, 11 déc.
- **L'autre maison tourne seule** s'il y a un pizzaiolo et une serveuse (`peutTournerSeul`), sinon « Fermé, le patron est à côté ». À la fin de chaque service (`finService`) : chaque maison où Marco a passé au moins un quart du service retient ce service (`s.servicesAvec`, les 3 derniers : clients par service complet et panier) ; puis chaque maison sert sans lui le temps où il était ailleurs (`serviceSansMarco`) : moyenne × 0,75 × affluence du jour × part du service sans Marco, panier × 0,9. Sa réserve se vide (une pizza au hasard de la carte servie) ; carte vide → elle ferme plus tôt et le cahier le dit. Pas d'événement, pas de réputation qui bouge. Sans service avec Marco retenu, elle ne sert personne.
- La présence de Marco se compte en minutes de jeu par restaurant (`notePresence`, `journee().svc`), les comptes du jour par maison dans `journee().maisons` (avec / sans Marco, recettes, consommation → `s.hier` de chaque maison pour son gestionnaire).
- `chezMaison(maison, fn)` fait tourner un bout du jeu dans l'autre restaurant (sa réserve, sa carte, ses prix) en échangeant `S` et `RESTAURANT`, avec la caisse et les communs.
- **Communs** (`COMMUNS` dans base.js : ardoise de Giuseppe, chapitres, séries, faillites, servis au total) : unis la première fois que Marco change de restaurant (`unitCommuns`, ardoises additionnées), recopiés à chaque passage et gardés avec la caisse (`<partie>.caisse`).
- **Le bilan** (`ouvreBilan` → `dettesDuSoir` → `regleBilan`) : toute la paye chaque soir (les deux équipes, le gestionnaire), les deux loyers du samedi (`loyerDu`, `regleLoyer`). Si la caisse ne suffit pas, carte « Ce soir, il manque X F » : une case par employé, gestionnaire et loyer, précochées dans l'ordre (équipe d'ici, l'autre équipe, gestionnaire, loyers) tant que la caisse suffit ; Marco ne peut pas dépasser la caisse (`listeChoixPaye`, contenu de carte `c.contenu`). Puis l'ardoise avec ce qui reste. Impayés comptés par maison (`s.impayes`, Giulia).
- **Le cahier** : une partie par restaurant (« — Le boui-boui, avec Marco — » : servis, dont sans Marco, fermé ou fermé plus tôt, recettes, salaires, loyer), puis « — Total — » (courses, achats, ardoise, gain, les deux réputations). Avec un seul restaurant, l'ancien cahier.
- **Faillite** par maison (`faillite(id)`) : rechute du restaurant en défaut seulement (meubles saisis sauf une table, son équipe et son gestionnaire s'en vont) ; la deuxième faillite, où qu'elle soit, met fin à la partie. `S.failliteAVenir` est la liste des maisons en défaut.
- Le gestionnaire refait la réserve de la trattoria chaque matin, où que soit Marco (`coursesDuMatin`).
- Test `bilan_deux`.

## Le personnel des deux maisons, vendre le boui-boui (js/personnel.js) — décisions de Samuel, 11 déc.
- **Une personne, une seule maison** : les candidats engagés dans l'autre maison ne sont plus proposés (`engagesAilleurs` dans `candidatsDisponibles`, la carte du pizzaiolo, Lino ; « Plus de candidat libre »). Il n'y a que 10 personnes en tout (3 serveuses, 2 commis, 2 caissiers, Enzo, Rosa, Lino).
- Anciennes parties avec quelqu'un dans les deux maisons (`repareDoublons`, au démarrage et à chaque passage de porte) : il reste au boui-boui ; à la trattoria, un collègue libre du même métier le remplace, sinon la place se libère et les frais d'embauche sont rendus.
- Les places : `PLACES` par métier (serveuse : giulia, serveuse2, serveuse3…), `personnesDe(s)` → `{ nom, place }`. `retire` fait remonter les collègues aux premières places ; `placeLibre` respecte travaux, extension cuisine, second four (Lino, avec un pizzaiolo).
- **Réaffecter** (Carnet › Affaires › Personnel, `rendEquipes`) : « Envoyer à la trattoria / Faire venir au boui-boui », s'il y a une place là-bas en comptant les départs déjà prévus ; « Annuler ». Gratuit, effectif **le lendemain matin** (`S.mutations`, commun aux deux maisons, appliqué par `appliqueMutations` dans `nouveauJour`, dit dans l'annonce du matin) ; ce soir, il est encore payé là où il est. La salle en mémoire refait son équipe en entrant (`salle.equipeAFaire`). Fermer le boui-boui pour un temps = en retirer le pizzaiolo ou la serveuse (le loyer court).
- **Vendre le boui-boui** (définitif, depuis la trattoria, Carnet › Travaux, `articleVente` → carte de confirmation → `vendBouiboui`) : reprise = moitié des meubles, décos, matériel et travaux achetés là + `PAS_DE_PORTE` (40 F) par étoile. L'équipe passe à la trattoria s'il y a une place (elle arrive tout de suite), sinon elle part avec une journée de salaire. Le cahier du soir dit « Vente du boui-boui » et « Indemnités de départ ».
- Boui-boui vendu (`S.bouibouiVendu`, commun) : `autreRestaurant()` ne le rend plus, `lesMaisons()` non plus (Marco n'est que de passage rue des Lilas), plus de loyer ni de paye, plus de clients (`restaurantOuvert`), pas de bouton « Ouvrir » ; rideau de fer et affichette « VENDU » sur la porte (`dessineVendu`), Marco s'y arrête d'une bulle (`porteVendue`). La partie reprend à la trattoria au chargement (base.js). Test `personnel`.

## Lot 5 : identités des commerçants et des gestionnaires (outils/import_l5.py) — 11 déc.
- Un personnage par planche (planches/l5/<nom>.png, 1024 × 1024, Copilot, fond transparent) : 8 colonnes = directions, 4 lignes (immobile + 3 pas). Fiches et prompts : doc « Identités des commerçants et gestionnaires » (https://claude.ai/artifact/LY5b8ePq1a6UJWsDnVWoZG).
- Importés (les douze) : raymond, carmela, lulu, germaine, said, simone, gaston, szwarc, aubry, firmin, paolo, odette. Pour en refaire un : `python3 outils/import_l5.py <noms>`.
- Découpage du lot 4 ; si des voisins se touchent (le journal de Gaston), colonnes coupées au creux près de chaque huitième et bouts du voisin écartés.
- Fonds déjà transparents : ces noms sont dans `passantsDetoures` (js/medias.js), pas de nettoyage du blanc (tablier de Raymond).
- Branchés : Firmin, Paolo et Odette dans la réserve (js/pieces.js) ; les cinq de la rue A dans la rue (js/commercants.js). Ceux de la rue du Temple attendent la rue B. Aucun n’est dans FREQ, donc jamais clients.

## Les commerçants de la rue des Acacias (js/commercants.js) — doc de l'histoire, validé par Samuel le 11 déc.
- Cinq commerçants devant leur boutique, rue A (`COMMERCANTS_A`, tranche + place dans la tranche) : Raymond (Café des Acacias), Carmela (Épicerie italienne), Lulu (Garage vélos), Germaine (Bistrot du marché), Saïd (l'épicerie du coin). Leurs portraits du lot 5 se chargent avec la rue (`chargeRueA`). Ils se tournent vers Marco quand il passe. La nuit, boutiques fermées ; Raymond et Saïd restent jusqu'à 22 h 30. Ils comptent comme gens de la rue visibles (`personnagesPresents`).
- Dehors, rue A : le bouton d'action (centré, classe `rue-a`, la mini-carte tient lieu de nom de rue) dit « Saluer · Raymond » ; une bulle de Marco puis la réponse 2,4 s après (`bullesEquipe`, une bulle à `t` négatif attend son tour). Bonjours tirés dans l'ordre, une réplique de moment (météo, soir, Tour de France aux dates de 1964, mode, critique, signes de la famille) une fois sur trois, et ce que la rue se rappelle des choix (« Après »).
- **Affaires** (`AFFAIRES_A`) : un « ! » au-dessus du commerçant, « Parler à Raymond » ouvre la carte. Jamais pendant le service ni la nuit ; au plus une nouvelle par jour ; ignorée trois jours, elle s'efface et peut revenir une semaine plus tard (sauf le monsieur en pardessus, qui tient à l'histoire). Les choix sont gardés dans `S.rue` (commun aux deux maisons, `COMMUNS`).
  - Raymond : parts au comptoir (chapitre 2 : une Margherita prise sur la réserve de la trattoria chaque matin, 5,60 F, +5 % de monde au midi) ; bal du 14 juillet (du 10 au 13 juillet : stand → 30 F et ★ +0,1 le lendemain ; chaises → ★ +0,05) ; le monsieur en pardessus (après le pacte ou deux « oui » à Nino ; « non » gardé dans `S.rue.choix.pardessus`).
  - Carmela : la mozzarella de Palerme (pénurie de mozzarella ou chapitre 3 : importé ×1,35 au lieu de ×1,6 et plus de crédit chez Giuseppe, `coefGammeRue`, `creditPossible` ; fidèle à Giuseppe : −5 % sur la mozzarella une semaine).
  - Lulu : le maillot du Grand Prix des Acacias (dimanche 6 septembre ; sponsoriser 10 F : une chance sur trois ★ +0,2, sinon +0,05 ; une pizza : douzième).
  - Germaine : le menu à 4 F (★ > 2,5 : carte −10 % ou Margherita à 2,50 F pendant 7 jours via `prixRue` dans `prixDe`, ou −8 % de monde au midi) ; le four en panne (samedi, chapitre 3 : prêter → −20 % de monde ce soir, puis +8 % chaque samedi soir).
  - Saïd : le dépannage du soir (après une rupture pendant un service à la trattoria) : réserver 2 F le samedi → pendant le service, « Dépannage · Saïd » : 10 portions à +10 % ; au hasard : +15 %, une fois sur trois il n'a plus rien.
  - Les effets du matin (parts, sac de Saïd, bal, course) passent par `matinRue`, ajoutée à l'annonce du matin ; l'affluence par `affluenceRue`.
- **Deux par rue** (choix de Samuel, 17 déc.) : seuls Raymond et Saïd sont sur le trottoir ; Carmela, Lulu, Germaine ont `dedans: true` (pas de figure, pas de bonjour). Leurs affaires gardent leur effet, mais le « ! » est sur Raymond (`porteurAffaire`) et la carte commence par « X est passée au café ». Saïd fait aussi le troc (`trocPossible`, `troqueSaid`) : hors service, une fois par jour, quand la trattoria a moins de 15 portions de légumes, une Margherita prise sur la réserve contre 6 portions de légumes (`TROC_SAID`).
- Le vieux Giuseppe (casquette, foulard bleu, tablier crème), validé par Samuel avec Muse le 15 déc. : a/giuseppe, tiré de la bande de 8 directions du dossier de transmission (planches/giuseppe/giuseppe-neutre-muse.jpg → planches/l5/giuseppe.png, `outils/import_l5.py giuseppe`). Immobile seulement : les lignes de pas reprennent la pose debout. Dans la rue (`COMMERCES`) et derrière son comptoir (js/pieces.js).
- Rue des Lilas (js/quartier.js, `COMMERCES`) : Madame Rose et Giuseppe seulement. Giuseppe tient la boutique de l'ancienne couturière (x = 2345) ; en attendant a/devanture-giuseppe (Copilot), `devantureGiuseppe` (js/decor.js) repeint l'enseigne « ÉPICERIE · GIUSEPPE » et met ses rayons (ep-rayon-plein, ep-bocaux) dans la vitrine (`BOUTIQUE_GIUSEPPE`, coordonnées de la peinture recadrée).
- Pas encore branché : le partage des rayons (Carmela) et le triporteur (Lulu) attendent les étapes de l'histoire ; le neveu de Saïd (Karim) attend un portrait et sa place dans l'équipe. Les chiffres sont ceux proposés par le doc (« à régler », tableau ligne 30).
- **Plaque de l'angle** : « Rue des Écoles », peinte sur a/rue-a6, est repeinte « Rue du Temple » au canevas avant le décodage de la tranche (`repeintPlaque`, appelée par `decodeTranche`).
- Test `commercants`.

## Les nouveaux candidats (js/candidats.js) — doc de l'histoire, validé par Samuel le 11 déc.
- Dix personnes de plus (`NOUVEAUX`) : serveuses Yvette, Mireille, Conchita, Ginette ; commis Nanard, Vito ; caisse Henri ; pizzaiolos Gennaro, Mado ; Aldo (frère de Lino) au second four. `CANDIDATS.pizzaiolo` et `CANDIDATS.lino` remplacent les listes écrites en dur ; `secondFour(a)` remplace `a.nom === 'lino'` ; Aldo est rangé dans `s.equipe.lino`.
- Ils arrivent le matin où Marco a la trattoria (`arriveeCandidats` dans `nouveauJour`, carte « On frappe à la porte », `S.nouveauxCandidats`, commun). Avant, `candidatOuvert` les cache.
- Carte d'embauche composée des libres (`carteEmbauche`, une phrase chacun, `SUR_LA_CARTE`) ; plus de 3 choix : boutons sur deux rangées (`.nombreux`). Phrase d'arrivée en bulle (`ditEnArrivant`).
- En jeu (chiffres « à régler » du doc, tableau ligne 37) : Yvette fait tomber une pizza sur 40 (`laisseTomber`, la commande repart au four) ; Mireille et Vito sur les pourboires (`facteurPourboire`, ×0,9 / ×1,1) ; Ginette ★ +0,05 pour sa maison (`repEquipe` dans `reputation`) ; Nanard distrait 30 % hors service seulement (`distraitHors`) ; Henri sort fumer ; Gennaro au four : la salle patiente ×1,15 (`spectacleFour`) ; Mado part à 22 h (`partA`, `rentreChezSoi` : elle sort par la porte, `a.rentre`, reste payée ; la même règle servira à Karim, 21 h).
- **Portraits d'emprunt** tant que planches/l6/<nom>.png n'est pas importé (`PROVISOIRES` : sofia, secretaire, pois, mamie, glacier, moustachu, jazzman, marin, maman, ouvrier). `chargeCandidats` prend le vrai portrait dès qu'il est dans a/sprites.json (noms déjà dans `passantsDetoures`). Règle anti-sosie : `personnagesPresents` ajoute la silhouette empruntée, cet habitant ne vient pas manger pendant ce temps.
- **Lot 6** (commit 235b256, fil Scénario) : les dix portraits Copilot importés (planches/l6/<nom>.png → a/<nom>.webp, `python3 outils/import_l6.py [noms]`). Les portraits d'emprunt ne servent plus que si un fichier manque.
- Répliques : `PAROLES_EQUIPE` (au calme), `LES_AUTRES_VOIENT` (Giulia), `ARRIVEE_MAISON` (réaffectation, dite le lendemain matin par `arriveesDuMatin`) dans js/paroles.js.

## La scène de vente du boui-boui (js/personnel.js) — validé par Samuel le 11 déc.
- Carte « Vendre le boui-boui ? » : les Rodrigues (reprise habituelle) ou Monsieur Carlo (×1,5, `PRIX_CARLO`, seulement si Nino est déjà venu : `ninoEstVenu`) ; « Garder le boui-boui ». `S.repreneur` (commun) ; Carlo compte comme un « oui » à Nino (`ouiNino`).
- Ceux qui suivent disent leur phrase d'arrivée ; ceux qui partent disent au revoir sur la carte des clés (`adieuxEquipe`) ; carte « Les clés du boui-boui » selon le repreneur ; le cahier du soir ajoute la pensée de Marco (`penseeVente`) ; le soir même, Giulia dit son mot au rassemblement (`giuliaSurLaVente`, proche = `S.giulia.pas >= 5`).
- Rue des Lilas après : Madame Rose et Giuseppe en parlent une fois sur trois (`apresVente`, `APRES_VENTE`) ; une bulle de plus de Marco devant la porte.
- Pas encore : enseignes « Chez Manuel » / « Bar Carlo », Manuel et Fernanda en passants, le garçon de Carlo (images du Graphisme, tableau ligne 35) ; la fin « La petite maison ».
- Test `candidats` (et `personnel`).

## Boutons de l'écran et images perdues (js/rue.js, js/medias.js, index.html) — retours de Samuel, 11 déc.
- Le nom du lieu (« Rue des Lilas », « Chez Giuseppe ») s'affiche 3,5 s en arrivant puis s'efface ; jamais par-dessus l'annonce du jour (`body:has(#bandeau.vu)`).
- « Vue d'ensemble » est une loupe ronde (− / +) au-dessus du Carnet, plus un bouton texte en haut. Retirée dans la rue des Acacias (de face) : la façade y est déjà entière et la loupe ne faisait rien (elle basculait `planSalle` de la trattoria).
- « Ouvrir le restaurant » / « Aller au lit » et le bouton d'action (« Faire les courses », « Saluer »…) se centrent dans la colonne à gauche du Carnet : plus de chevauchement.
- `charge()` réessaie une image ratée (3 essais espacés, puis redemandable) ; `obj()` la redemande si le dessin la réclame (`rechargeSiManque`). Avant, un seul échec réseau la perdait jusqu'au rechargement : c'est ainsi que les plans de travail neufs (n3-plan) avaient disparu chez Samuel. En attendant le plan neuf, l'ancien (n1-plan) s'affiche.
- Test : `boutons`.
- Les bulles de dialogue (`bulleDialogue`) se posent sous ce qui occupe le haut de l'écran, mesuré dans la page (`hautLibre`) : compteurs, annonce, nom du lieu, mission. Avant, une limite fixe de 62 px laissait la bulle de Giuseppe sous les compteurs sur iPhone (encoche).

## Acquérir La Fornace (js/fornace.js) — décisions de Samuel, 11 déc. (cartes)
- La trattoria de la rue des Acacias (La Fornace, porte voûtée aux fleurs du n°19) n'est plus à Marco d'office. `S.fornace` (commun) : `etape` = `fermee` → `visite` → `travaux` → `prete` → `ouverte`.
- **Fermée** : vitres passées au blanc d'Espagne, affichette « Bail à céder », porte close dessinée (`devantureFornace`, appelée par `dessineRueFace`) ; la porte arrête Marco d'une bulle (`porteFornace` dans `bougeRueFace`), pas de flèche (`peutEntrerFornace`).
- **Visite** : le matin où `S.chapitre` atteint 2, carte de Madame Lefèvre (`matinFornace`, appelée par `nouveauJour`). Elle attend dans la salle en journée (`pnjFornace`, `figuresFornace`) ; « Parler à Madame Lefèvre » → carte du bail : pas-de-porte `FORNACE_PRIX.pasDePorte` (300 F), loyer 50 F seulement une fois ouverte.
- **Travaux** : à la signature, l'équipe d'office de la trattoria est retirée (on embauche après l'inauguration). Pujol le fumiste (silhouette `ramoneur`) : « Les travaux · Pujol » → carte des chantiers (`CHANTIERS_FORNACE`) payés d'avance, finis au matin : four (150 F, 2 jours, requis), enseigne (40 F, 1 jour, requis, le joueur écrit le nom sur la carte → `S.fornace.nom`, posé sur `S.enseigne` de la trattoria par `appliqueEnseigneFornace`), salle (80 F, 1 jour, ★ +0,25 via `S.bonusRep`).
- **Prête** : carte « … est prête » : inaugurer tout de suite ou plus tard (« Inaugurer » auprès de Pujol). **Ouverte** : carte d'inauguration (le quartier vient), affluence ×1,5 le jour même (`affluenceFornace` dans l'affluence), arrivée des candidats (`arriveeCandidats`), le loyer court au samedi suivant.
- Tant que La Fornace n'est pas ouverte (`trattoriaFermee()`) : pas de clients (`restaurantOuvert`), personne (`preparePersonnel`), pas une maison (`autreRestaurant`, `lesMaisons` : pas de loyer ni de part au cahier), pas d'affaires des commerçants, pas de Nino, pas de vente du boui-boui ; carnet : rien avant le bail, meubles pendant les travaux, embauche après l'inauguration. Le cahier du soir montre « La Fornace, bail et travaux » (`j.fornace`).
- Nom par défaut : « La Fornace » (fin de « La Trattoria des Lilas », qui était rue des Acacias).
- Anciennes parties : si la trattoria tournait déjà (candidats arrivés, équipe, gestionnaire, épicerie, Nino, boui-boui vendu), elle reste ouverte (`TRATTORIA_DEJA_TENUE`). Les essais `?essai-quartier` l'ont ouverte ; `&fornace=fermee|visite|travaux|prete` pour essayer une étape.
- Chiffres « à régler » par l'Économie. Test `fornace`.
- **Travaux à choix** (choix de Samuel, 17 déc. : « avec nouvelles images ») : `CHANTIERS_FORNACE.salle` et `.mobilier` ouvrent des cartes à choix (`carteDecor`, `carteMobilier`, `choisitChantier`). Décors (`DECORS_FORNACE`) : sauge et ocre (a/trattoria-olive, 80 F, ★ +0,25), terre cuite (a/trattoria-terracotta, 120 F, ★ +0,35), faïences de Naples (a/trattoria-faience, 150 F, ★ +0,45) ; un décor sans `pret: true` est grisé « bientôt » : passer `pret: true` quand son image est dans a/ (même plan que trattoria-olive). Fini, le décor remplace IMG['trattoria-olive'] (`appliqueDecorFornace`). Tables (`MOBILIERS_FORNACE`) : garder celles de Bellini, ou toutes en grandes tables à nappes, petites tables pour deux, tables rondes de bistrot (`appliqueMobilierFornace`). L'enseigne : nom et style (`ENSEIGNES`), `S.fornace.style`.
- **On ne visite pas seul** (retour de Samuel, 13 déc.) : à l'étape `visite`, la porte reste close ; Madame Lefèvre attend sur le trottoir à droite de la porte (`LEFEVRE_DEHORS`, dessinée par `figuresFornace(figures, temps, true)` dans js/ruefront.js). « Parler à Madame Lefèvre » → carte `fornaceAccueil` → `S.fornace.accompagne = S.jour` : la porte s'ouvre et elle attend dans la salle. Marco ressort sans signer : elle referme (`majFornace`). Tant que La Fornace n'est pas ouverte, Marco ne pétrit pas au plan (`travaille(heros)` sauté dans js/boucle.js).

## Cibles tactiles et alertes hors du Carnet (index.html, js/equipe.js) — analyse validée par Samuel, 11 déc.
- Tout ce qui se touche fait au moins 44 × 44 px : boutons du Carnet (achats, − 50 c / + 50 c, Parties, ×), champs de la devanture, barre de pose, boutons des cartes, accueil, boutons du bas. L'horloge ne descend plus sous 13 px. Les sous-onglets du Carnet (Réserve, Personnel, Carte…) ont le même style que les onglets.
- En paysage (hauteur ≤ 500 px), l'en-tête du Carnet tient sur une ligne et la feuille prend 96 % de la hauteur. Le jeu lui-même reste une colonne au centre ; le manifeste impose déjà le portrait une fois installé.
- **Alertes** (`majAlertes`, appelée par `objectif()`, au plus toutes les 0,4 s) : deux pastilles au-dessus du Carnet (`#alertes`), au-dessus de la loupe ou d'« Ouvrir le restaurant » s'ils sont là.
  - Réserve : l'ingrédient de la carte du jour le plus bas sous 15 portions (« Mozzarella : 6 · bientôt vide » ; rouge à 0). Toucher ouvre le Carnet › Réserve. Pas d'alerte tant que Pietro fait la réserve tout seul (chapitre 1, `reserveAuto()`).
  - Paye : ce qu'il faudra payer ce soir (`dettesDuSoir`, salaires et loyer du samedi) dépasse la caisse (« Salaires du soir · il manque 7 F » ; rouge pendant le service du soir). Toucher ouvre le Carnet › Personnel.
  - Rien pendant l'apprentissage (avant le premier encaissement), le soir après 22 h, ni pendant la pose d'un meuble.
- Test : `cibles` (portrait 390 × 844 et paysage 844 × 390).

## La première minute (js/ouverture.js) — analyse du jeu, choix de Samuel le 11 déc. (« Pizza déjà au four »)
But : un premier franc en moins de 20 s, comme les références du genre. Seulement pour une **nouvelle partie au boui-boui** (`prepareOuverture` au démarrage : rien vu, 0 F, pas d'essai) ; les anciennes sauvegardes n'ont pas `S.ouverture`.
- Marco a enfourné avant d'ouvrir : un client (`premier`) attend déjà à la table, sa Margherita est au four et sera prête 3 s après la carte d'intro. Elle ne brûle pas (`premiere`).
- Ordre du guidage (`objectif`, js/equipe.js) : sortir → servir → encaisser → pétrir → enfourner (l'ancien ordre reste pour les parties sans ouverture).
- Servi : « Pour le chef ! », 50 centimes de pourboire tout de suite (vers 5 s) et le 2e client entre. Le 1er client mange en 2,5 s au lieu de 6. Premier encaissement vers 10 s avec le pilote.
- Puis un but sous les compteurs : « Objectif : une 2e table · x / prix » (prix du catalogue). La carte du carnet arrive quand l'argent l'atteint, plus au premier encaissement.
- États : `S.ouverture` = 'attend' → 'service' → 'but' → 'fini'.
- Chiffres qui montent (toutes les parties) : à chaque encaissement des pièces volent de la caisse au compteur (`voleePieces`) et le compteur défile en 0,6 s environ (`majCompteur`, appelé par la boucle d'animation, même en pause) ; il suit tout de suite quand l'argent baisse.
- Test : `python3 outils/test_jeu.py ouverture`.

## L'envie, le fil de Naples, l'absence (version « optimisation », sur main le 13 déc.)
Faite la nuit du 11 au 12 déc. sur la branche claude/project-thread-4bbe7x, d'après l'analyse sur 4 axes (https://claude.ai/artifact/JNr9hpTrdHgu5zc1ySxmgE) ; testée par Samuel le 13 déc., puis mise sur main à sa demande. Le lien githack de test (balise <base> vers jsDelivr) n'est plus sur main.
- **Le fil de Naples** (`js/fil.js`, état commun `S.fil`) : la question « pourquoi Marco a fui Naples » posée dès le premier soir. Carte d'intro : « un départ précipité dont il ne parle à personne ». Première nuit (`nuitFil`, quand l'équipe est rentrée) : enveloppe sans timbre, la brûler ou la cacher dans la farine. Matin du jour 3 (`matinFil`, `JOUR_PARDESSUS`) : le monsieur en pardessus attend assis dans la salle fermée (image `quai-pardessus-assis`, `visiteurFil`) ; « Parler au monsieur en pardessus » (`agitFil`) ou il part à l'ouverture (`majFil`) en laissant une pièce. Les jeudis, il repasse devant la vitre (ligne du cahier, `filDuSoir`) ; si l'enveloppe est cachée, Marco vérifie la farine. Chaque dimanche à partir du jour 7 (`lettreMamma`) : quatre lettres de la Mamma (la bague de la nonna, le four du père repris « par eux », la mère de Nino, ce qu'on dit du jeudi), qui relisent les choix de Nino ; la première donne le rêve (`S.fil.reve`) de la faire venir à Paris. Fin de saison (`finDeSaison`) : un dimanche au chapitre 5, la Mamma descend du train de 7 h 12 ; variante si le pacte avec Nino tient.
- Les sauvegardes d'essai (`?essai-quartier`) n'ont pas le fil, sauf avec `?fil`.
- **L'envie de Marco** (`js/envie.js`, `ENVIES`) : sous les compteurs, après le guidage, une seule ligne : le prochain achat qui compte (pizzaiolo, serveuse, 3e table, four de 2, commis, cloison, rénovation, si le Carnet ne le refuse pas pour une autre raison que l'argent), les étapes de La Fornace, ou le pas du chapitre en cours avec son compteur (3 bons soirs, ★ 2,5 et 80 servis, 3 employés payés 5 soirs, 600 F = « faire venir la Mamma »). Doré quand la caisse le permet. La toucher ouvre le Carnet au bon onglet, ou dit où aller (`annonce`). Cible de 44 px.
- **La promesse du soir** (`promesseDuSoir`) : la dernière ligne du cahier commence par « Demain : » (Madame Rose, le pardessus, Madame Lefèvre, le système du lendemain, un chantier de Pujol, la lettre du dimanche, le jeudi de Nino, le loyer du samedi, sinon l'envie ou la météo).
- **Gains pendant l'absence** (`absenceAuRetour`, `DERNIERE_VISITE` lu dans base.js avant la première sauvegarde) : au retour, au moins 30 min après la dernière sauvegarde, plafonné à 4 h (choix de Samuel le 13 déc., 10 h donnait jusqu'à +96 F au jour 2). Sur la moyenne des services retenus (`S.servicesAvec`) : 60 % d'un service par tranche de 4 h avec un pizzaiolo et une serveuse (« La maison a tourné sans toi »), 20 % sinon (« Pietro a tenu la fenêtre »), marge × 0,7, réserve non touchée, l'heure du jeu ne bouge pas. Pas en pilote ni en essai.
- **Nino au calendrier** (js/histoire.js) : première visite après 5 encaissements à La Fornace, en service ; ensuite une scène par jeudi (`jeudiDeNino`, `h.jourScene`). La table du jeudi (pacte) s'ouvre le jeudi suivant. Sommes : 25 F (la caisse), 30 F (la nappe blanche), 35 F (garder l'accord). La scène de la lettre dit pourquoi Marco est parti (il a refusé de cacher leurs paquets dans le four de son père). « Acte III » remplacé par la date.
- Petites corrections : cartes les plus longues raccourcies (visite de Madame Lefèvre, Madame Rose, courses, clés et inauguration de La Fornace, four), carte de rechute sans noms d'employés jamais engagés, vibration courte à l'encaissement (Android), accueil : « version de test » et conseil d'installation sur iPhone (Safari efface le stockage après 7 jours).
- Test : `python3 outils/test_jeu.py fil` (et `journee` ferme l'enveloppe).
- Corrections du 13 déc. (test approfondi de Samuel) : l'envie arrondit comme le compteur (+1e-6) ; elle se met à jour à chaque rendu du Carnet et à sa fermeture (`rafraichitEnvie`) ; bulles d'alerte bornées à la largeur de l'écran ; « Payer et fermer » ; Carnet en paysage sur deux colonnes, sans « Reprendre le jeu » ; conseil iPhone « avant de commencer ». Version githack : lien rawcdn.githack.com (CDN, le préchargement des 36 fichiers n'atteint plus GitHub).
- Pas fait cette nuit : Giulia par l'histoire (décision ouverte), Carnet ouvert par morceaux et onglet « Aujourd'hui », réglages du son (son reporté), événements à choix repoussés au temps calme, nouveaux événements.

## Placements plus libres et déplacements (retours de Samuel, 13 déc., vidéo d'écran)
- **Étages du boui-boui** (`dessineEtagesBouiboui`, `imageEtagesBouiboui`, js/dessin.js) : dehors, rue des Lilas, on voyait la salle vue de dessus au-dessus de la façade, et les gens de la salle « marcher sur le mur » au-dessus de l'enseigne. Des étages (les deux immeubles des bouts de la peinture `rue-lilas`, que la rue ne montre pas) couvrent maintenant la salle, de y = 1094 à 1526 ; ils se replient vers la façade quand Marco entre (`etagesLilas` = cadrage dehors), comme ceux de La Fornace. La nuit, la salle ne s'éclaire plus à travers eux (`voileNuit`). On ne voit plus l'intérieur que par les vitres et la porte.
- On pose depuis la rue un objet de trottoir (cadrage dehors gardé pendant la pose, rue des Lilas ; `bascule = 0` rue des Acacias) ; et un objet de salle depuis la salle.
- **Jardinière contre la vitrine** : les objets de trottoir se posent jusqu'au pied de la façade (`SEUIL_RUE - 22` pour le haut de l'empreinte). L'aperçu de la pose et la case du chantier sont triés avec les figures de la rue (`apercuPose`) : sinon la façade les cachait.
- **Derrière la vitre** : une plante ou un drapeau (`VITRINE_DECO`) se pose aussi dans la bande entre la salle et la façade (`dansVitrine`, y jusqu'à 1790), hors du passage de la porte ; on le voit de la rue à travers le carreau. Pas les tables.
- **Rue des Acacias** : ce qui est posé sur le trottoir de la trattoria (jardinières, ardoises, terrasse, l'équipe qui y sert, l'aperçu, la case du chantier) ne se dessinait pas dans la vue de face. `calqueSalle` est appelé à chaque image (salle découpée à rien tant que la façade est dépliée) et son trottoir rejoint les figures de la rue. En posant, Marco resté dans la salle ne flotte plus sur la façade.
- **Passants de la rue des Lilas** : ils voient venir Marco (ou un autre passant) 140 px avant, s'écartent en biais sans s'arrêter (ralentis tout près), puis reprennent leur file (`p.voie`). Avant, ils s'arrêtaient contre lui et restaient plantés.
- **Clients et équipe** : celui qui marche vers une personne arrêtée la contourne en glissant de côté (`contourne`, js/acteurs.js) au lieu d'être repoussé dans son dos et de repartir dedans (va-et-vient). Le faufilement après 1,2 s reste en dernier recours.
- Tests `vitrine`, `contourne`, `trottoir_acacias`.
## L'avis des clients et l'étoile (js/evenements.js) — réglage du 13 déc.
Le bilan du 13 déc. relevait que l'étoile baissait quand le restaurant grandissait. Cause : `noteClient` comptait toute attente (dès ~20 s à table l'avis devenait négatif) et `S.noteAccueil` suivait les 5 derniers clients, d'où ±0,2 d'étoile selon le dernier coup de feu.
- Maintenant : une attente sous `AVIS_ATTENTE_LIBRE` (0,25 de la patience) ne coûte rien ; au-delà, même pente qu'avant ; client fâché −0,45 ; la note suit une vingtaine de clients (`AVIS_LISSAGE` = 0,05).
- Mesure au pilote (×16, `outils/mesure_saison.py`, sans déco ajoutée) : avis +0,13 à +0,16 tous les soirs, étoile ±0,03 dans la journée (avant ±0,2), ★ 2,2 atteinte au jour 5 avec la cloison, l'affiche et la photo. Avec deux plantes, un drapeau, guirlande et tableau : ★ 3 dès le jour 2.
- `outils/mesure_saison.py [jours] [vitesse] [deco 0/1]` : le pilote joue une saison et imprime chaque soir chapitre, étoile, avis, servis, caisse, étape de La Fornace (prise en raccourci, sans changer de salle ; le passage au chapitre 5 n'est donc pas mesuré).
- Test : `python3 outils/test_jeu.py avis`.
## La suite de l'histoire et les fins (js/suite.js) — choix de Samuel, 13 déc. (« lieux existants et cartes »)
Pas de nouveau lieu ni de nouveau personnage (le gel tient) : les parties 3 à 5 se jouent par cartes du matin et lignes du cahier du soir. État commun `S.suite` (dans `COMMUNS`) ; la dette est dans `S.fil` (`fil.dette`, `fil.mandats`). Chiffres « à régler » : `SUITE_PRIX`.
- **Giulia par l'histoire** (`giuliaParLHistoire`, jour 2 au boui-boui, sans serveuse) : elle se présente ; « L'engager · sans frais » ou « Pas encore » (elle reste la première de la carte des serveuses).
- **La bague de la nonna = la dette** (décision du bilan, 13 déc.) : la première lettre du dimanche dit qu'elle est au Mont-de-Piété de la via Toledo, 300 F. Les lettres suivantes (`lettresDeNaples`, 8 puis un mot court tant qu'il reste une dette) offrent « Envoyer un mandat · 50 / 100 F » (`choixMandats`, la poste de Mlle Simone). Rachetée : carte « Maintenant, je peux venir ». Le cahier note le mandat.
- **Fin de la première saison, sans la Mamma** (`finDePremiereSaison`, appelée par `matinFil`) : un dimanche au chapitre 3, La Fornace ouverte. Le texte lit Nino (pacte / rupture / rien), Giulia (proche, engagée, ailleurs) et la bague (mandats). Les anciennes parties qui ont vu la Mamma arriver (`fil.finVue` sans `suite.saison`) passent à la partie 3 avec `suite.mammaVenue` (la bague compte comme rachetée).
- **Partie 3, le triporteur** (`matinTriporteur`) : Lulu le propose (120 F) ; Nino en a un « tombé d'un camion » (60 F, un « oui »). Le soir (`recettesSuite`, au début du bilan) : 3 à 7 livraisons par le commis à 4,50 F (moitié sous la pluie, une froide sur cinq), pas de commis = pas de livraison. Le jeudi : les paquets de Nino (+10 F/jour, un « oui »). Un samedi : le père de Giulia, le Turinois. Une fois : le commissariat de la rue Charlot.
- **Partie 4, l'épicerie de Giuseppe** (`matinEpicerie`, chapitre 4) : reprise 400 F, ardoise effacée ; fournisseurs de Nino avec factures (18 F/jour) ou sans sur l'huile (28 F, un « oui ») ; le jeudi, fournir les rivaux (+20 F, un « oui ») ; un samedi, Giulia trouve les caisses du fond (tout lui dire : retour aux factures ; « ce n'est rien » : Giulia n'est plus proche). Une fois : l'inspecteur des prix (amende de 20 F sans factures).
- **Partie 5, les Boulevards** (`matinBoulevards`, chapitre 5) : lettre de M. Delorme (théâtre de la Gaîté-Temple), bail 1 200 F ; « Rester dans le quartier » mène à la petite maison. Le jeudi, l'associé de Nino paie le bail (un « oui », 15 F par soir pour lui). Bail signé : inauguration le surlendemain matin. Ensuite + 45 F par soir et un critique (★ + 0,1).
- **Les fins** (le jeu continue après) : à l'inauguration, `pacteTenu() || ouiTotal() >= 3` → « Le patron des Boulevards » (Giulia rend son tablier, `suite.giuliaPartie`) ; sinon « La table de famille » (la Mamma si la bague est rachetée, Giulia et son père si elle est proche, Nino qui ne propose plus rien). « Rester » → le dimanche suivant « La petite maison » (le mariage si Giulia est proche, la bague passée à son doigt si rachetée). « Le retour à Naples » reste la deuxième faillite.
- Les chapitres attendent l'histoire (`suitePrete`, dans `CHAPITRES`) : le triporteur 4 jours avant « L'héritage », l'épicerie 4 jours avant « Devenir incontournable ». `partieDeLaSuite()` dit où en est la suite ; la fin de saison appelle `ouvrePartie(3)` des ellipses (js/saisons.js) quand elles sont là.
- Une seule carte de la suite par matin, aucune le dimanche d'une lettre. L'envie de Marco montre le prochain achat de l'histoire (`envieSuite`).
- Test : `python3 outils/test_jeu.py suite`.




## L'étoile du chapitre 2, les réglages, le code de partie (bilan du 13 déc.)
Bilan du 13 déc. (https://claude.ai/artifact/D4MzRnrC8mcvHBv1mmgdhs) : le pilote restait au chapitre 2 (★ 1,64 à 1,79), parce que rien ne disait qu'il faut de la déco pour l'étoile.
- **L'étoile du chapitre** (`repChapitre`, js/economie.js) : la mieux notée des maisons ouvertes (avant : celle où Marco fermait le soir). Seuil `ETOILE_CHAPITRE` : ★ 2,5 (choix de Samuel du 13 déc. ; 2,2 avant). Les chiffres de l'étoile (avis des clients, attente) sont au fil Économie.
- **L'envie vise l'étoile** (`envieEtoile`, js/envie.js) : au chapitre 2, tant que ★ < 2,5, l'envie nomme l'achat de déco qui donne le plus d'étoile pour le prix (« affiche Vespa · ★ 1,0 / 2,5 ») et ouvre le Carnet › Déco. Elle passe après le four de 2 ; le bail de La Fornace (quand la caisse le permet), ses travaux et l'inauguration passent avant (`envieFornace(siPret)`). Aide (`AIDE_ETOILE`) : la déco, le mur abattu, des clients servis sans attendre ; la rénovation ne donne pas d'étoile.
- Le pilote achète la guirlande et le tableau (`PLAN_PIL`).
- **Réglages** (accueil, sous les parties) : « Son : oui/non », « Vibrations : oui/non » (seulement si le téléphone vibre). `REGLAGES` dans localStorage `pizzeria.reglages`, communs aux trois parties ; `regle(k, v)`. Tout le son passe par `MAITRE` (`sortieSon()`), coupé = volume 0 ; `vibre(ms)` remplace `navigator.vibrate`.
- **Code de partie** (accueil) : « Code » sur une partie montre un texte `MMC1:…` (les trois clés de la partie en base64) à copier ; « Coller » sur un emplacement libre reprend une partie depuis un code, puis recharge le jeu dessus. Contre l'effacement par Safari après 7 jours sans visite.
- Tests : `reglages`, `etoile`.

## Ellipses de saison (js/saisons.js) — décision de Samuel, 11 déc.
- À chaque nouvelle partie de l'histoire, le matin suivant (`matinSaison`, appelé en tête de `nouveauJour`, avant les autres cartes) : une carte sombre au mois en grand (« Juillet 1964 », classe `ellipse` de `#carte`), puis le calendrier saute.
- Les cinq parties (`PARTIES`) : 1 le boui-boui (1er juin) ; 2 La Fornace, à l'inauguration → juillet ; 3 le triporteur, après la carte « Fin de la première saison » (`saisonFinie`, js/suite.js ; à défaut chapitre 3) → septembre ; 4 l'épicerie, chapitre 4 → octobre ; 5 les Grands Boulevards, chapitre 5 → décembre (guirlandes de Noël). Les `quand` des parties 3 à 5 attendent que l'histoire les remplace ; l'histoire peut aussi appeler `ouvrePartie(n)`. `partieHistoire()` dit où on en est.
- `S.saison = { partie, decalage, depuis }`, commun aux deux maisons (`COMMUNS`). `S.jour` reste le nombre de jours joués (loyers, météo, mode, Nino, lettres) ; seule la date bouge : `dateDuJour` ajoute `decalage`, `jourDate` le retire. Saut par semaines entières vers le premier jour du mois visé ou juste après : jeudis, dimanches et samedis de loyer restent justes. Les semaines sautées ne coûtent ni loyer ni salaire.
- Une ellipse par matin au plus, et au moins 5 jours joués par partie (sauf `ouvrePartie`). Une ancienne sauvegarde déjà avancée saute d'un coup à la partie atteinte (une seule carte) ; les essais (`?essai-quartier`, `?tout`) se placent sans carte, sauf avec `?saisons`. Test `saisons`.

## La fiche d'un employé (js/fiche.js) — choix de Samuel, 13 déc. (« phrases prêtes avec un effet »)
- Un toucher bref (moins de 8 px et 0,35 s) sur un employé (`employeSous`, boîte autour de la silhouette) ouvre un petit encart en bas à gauche (`#fiche`) : portrait, nom, métier et salaire, ce qu'il fait en direct (`etatActuel`, mis à jour toutes les 0,4 s), son moral (jauge), son caractère (`SUR_LA_CARTE`) ; pour Giulia, où en est la relation (`giuliaLien`, d'après `S.giulia.pas`). Le jeu continue. La croix, un toucher ailleurs, le Carnet ou une carte la ferment. Détection dans `lache` (js/ecran.js), donc le joystick n'est pas gêné.
- **Moral** `S.moral[nom]`, 0 à 10, neutre 5 : pas ×0,9 à ×1,1 (`entrain`, dans `va`) et distraction ×1,5 à ×0,5 (`facteurDistrait`, dans `ia`). Chaque matin il revient d'un cran vers 5 ; un soir impayé le baisse d'un cran (`matinMoral`, dans `nouveauJour`).
- **Quatre phrases** (Marco parle en bulle, la réponse suit 2,4 s après ; 40 s de jeu entre deux phrases à la même personne) :
  - Encourager : ×1,12 pendant 60 s (×1,05 si le moral est sous 3) ; moral +1 la première fois du jour.
  - Féliciter : moral +2, une fois par jour (ensuite « Vous me l'avez déjà dit »).
  - Recadrer : plus aucune distraction pendant 2 min et ×1,05, mais moral −2 (−3 la deuxième fois du jour) ; Giulia se ferme un peu (deux échanges de moins avant son prochain fil).
  - Bavarder : en service, elle refuse et perd 2 s ; au calme, moral +1 la première fois du jour et une vraie réplique (`ligneEquipe`) ; pour Giulia, `ligneGiulia` : ses fils de confidences peuvent avancer.
- Chiffres à régler par l'Économie. Test `fiche`.

## Dialogues qui collent à la situation, car de touristes, Madame Rose (retours de Samuel, 13 déc.)
- Météo dite = météo vue : `meteoVisible()` (js/paroles.js). « pluie » seulement pendant l'averse (EVT pluie) et une minute après (`finAverse`) ; un jour `meteoDuJour() === 'pluie'` annonce des averses (« averses annoncées sur Paris ») et vaut « gris » entre deux averses ; soleil et chaleur ne se commentent plus après 20 h. Les jours d'averses, l'événement pluie pèse 5 fois plus (`poidsEvt`, js/evenements.js). Équipe, clients, voisins de la rue des Lilas et commerçants de la rue A (`momentsDe`) lisent tous `meteoVisible()`. La neige (fil commerçants) passe telle quelle.
- La salle réelle : `motsSalle(metier)` numérote les tables de 1 à n (`numeroTable` : du fond vers la porte, puis de gauche à droite) ; une seule table → « la table ». Serveuse/Giulia : qui attend quoi, qui s'impatiente, qui se régale, tables libres, file à la caisse ; pizzaiolo et commis : « Une Margherita pour la 2, ça vient ! ». Plus de « la 3 voudrait du pain » ni de « la fenêtre ».
- Pas de redite : `replique()` (js/acteurs.js) écarte les dix dernières répliques dites tant qu'il en reste d'autres.
- Le chien : Marco lui parle (« Pas de jambon pour toi, filou ! ») ; « Il livre les pizzas, lui aussi ? » est retiré.
- Car de touristes : seulement en plein service et avant 20 h 30 ; une minute, arrivées × 3 (`MOD.arrivee`), tous touristes (+1 F de pourboire). Salle pleine : une part de Margherita à emporter toutes les 2,5 à 4,5 s (1 F la part, une pizza consommée pour 4 parts, 12 parts au plus, `partAEmporter`). Au départ du car, le bandeau fait le compte.
- Madame Rose (js/quartier.js, bouton « Basilic ou fleurs · Madame Rose », une fois par jour, pas la nuit) : basilic = 6 portions de « Légumes et herbes » dans la réserve pour 1 F (1,50 F chez l'épicier) ; bouquets = 2 F, une image a/bouquet.webp sur chaque table pendant 3 jours (`S.fleurs` = dernier jour), réputation + 0,1 tant qu'ils tiennent (`reputation()`, js/base.js). Le matin, l'équipe ne parle des fleurs que s'il y en a. Test : `coherence`.

## Repris de la branche de Muse (proposition-didier, 14 déc.) — demande de Samuel, 17 déc. (« prendre intelligemment ce qui fonctionne »)
La branche `proposition-didier` (Muse, une autre IA) n'est pas fusionnée : 4 tests y échouaient et elle doublait des fils déjà faits. Seuls ces morceaux sont repris, réécrits et testés :
- Paramètres d'essai : `P` n'est rempli qu'en `MODE_DEV` (js/base.js) : 127.0.0.1, localhost, fichier local, ou un téléphone passé en mode essai (`?essai`, avec confirmation ; `?essai=non` l'enlève ; jeton `pizzeria.dev` en localStorage). En ligne, un lien `?neuf`, `?tout`, `?atelier`… ne fait plus rien. `?direct` reste toujours lu (rechargement de l'accueil).
- Sauvegarde contrôlée : chaque clé est `{v: 2, savedAt, checksum, data}` (`emballeSauve`, `deballeSauve`, `sommeControle` FNV-1a). L'ancien format (l'objet seul) se lit et se réécrit en v2 à la sauvegarde suivante. `ecritSauve` garde la version précédente saine en `<clé>.bak`. `sauveLue` : clé abîmée → copiée en `<clé>.corrompu-<date>`, la `.bak` reprend (`sauvegardeReparee`, bandeau au démarrage), sinon partie vide. L'autre maison (`sauveAutre`, js/maisons.js) passe aussi par `ecritSauve`. Effacer une partie enlève aussi ses `.bak`. Deux onglets sur la même partie : l'ancien cesse de sauvegarder (`storage`). Pour retoucher une sauvegarde dans un test : `deballeSauve(localStorage.getItem(k))` puis `emballeSauve(d)`.
- Code de partie MMC2 : `MMC2:<somme>.<base64>`, refusé s'il est coupé ou retouché ; MMC1 toujours lu. Coller sur un emplacement occupé demande une seconde pression (« jour n, x F en caisse »). Rappel du code au jour 3 (js/journee.js) ; `navigator.storage.persist()` au premier encaissement.
- Pause : bouton ❚❚ du HUD (44 px, `basculePause`, touche P), voile « Pause » quand c'est le joueur qui l'a demandée (`pauseManuelle`, js/postes.js) ; ▶ dès que le jeu est en pause (carte, Carnet, pose).
- Gros achat : un achat immédiat de 20 F ou plus qui dépasse le quart de la caisse passe par une carte (`confirmeGrosAchat`, js/carnet.js) qui dit ce qui restera et les salaires du soir. Embauches et meubles à poser n'en ont pas (ils ont déjà leur carte ou s'annulent).
- Filet de la boucle : `boucle` appelle `boucleImage` dans un try ; une erreur est notée une fois en console (relancée en MODE_DEV pour que les tests la voient) et l'image suivante repart. `jsonCritique` : sprites.json et assis.json en trois essais, sinon écran « Le four ne s'allume pas » avec Réessayer.
- Petits vrais : jauge du four bornée quand la pizza brûle ; une serveuse dont la commande est partie remet la pizza sur la passe (où elle refroidit et se jette à 45 s) au lieu de la faire disparaître ; « une 2e table » selon les tables posées ; l'onglet qui perd la main relâche les touches.
- Laissé de côté (à rediscuter avec Samuel) : banque de 584 répliques et js/monde-vrai.js (Muse elle-même la dit « en quarantaine »), service worker (garderait les vieilles images), zoom à deux doigts, cartes différées en plein service (perdaient des cartes), Marco qui réserve ses clients (l'empêchait de servir une autre table), rotation des commerçants et neige (fils Claude en cours), réglages étendus, bilan en 4 temps, récap de retour, cuisson parfaite, indicateurs de bord, bonus d'étoile au refus de Nino.
- Tests : `sauvegarde`, `filet` ; `reglages` et `fil` adaptés au format v2.
- 19 déc. (Samuel : « oui ») : **prix en francs et en conséquences** dans Carnet › Carte (`consequencePrix`, js/economie.js) : marge par pizza (prix − `coutMatiere`), combien de clients la choisissent encore sur 10 (`attraitPrix`), et l'effet de toute la carte sur la salle sur 100 (`effetPrix`). **Pastilles au bord de l'écran** (`ciblesHorsChamp`, `dessineIndicateursBord`, js/dessin.js) : pizza prête au four (seulement sans pizzaiolo, ou si elle commence à brûler : rouge clignotant), client qui a passé 65 % de sa patience (rouge à 85 %), file à la caisse sans caissier ni personne derrière. Une pastille par chose, rond + flèche vers elle, seulement si la chose est hors de l'écran ; rien pendant le guidage, une pause, une pose ou dans la rue. `pastillesVues` compte celles de la dernière image. Test `prix_bord`.
## La neige d'hiver (js/saisons.js, js/paroles.js) — retour de Samuel, 13 déc.
- De décembre à février, `meteoDuJour` tire aussi « neige » (jamais de chaleur) ; `METEO_TEXTE.neige`, répliques neige de l'équipe, des clients, des voisins et de Raymond, Germaine, Saïd.
- Un jour de neige se voit toute la journée : flocons à l'écran dehors (`dessineNeige`, après `dessinePluie` ; dans la salle, seulement sur le trottoir en bas), trottoir et pavés blanchis avec des congères (`solNeige`, appelée avant les personnages dans js/dessin.js pour la rue des Lilas et dans js/ruefront.js pour la rue des Acacias). Sans image.
- La guirlande d'ampoules de Noël (`decorDeSaison`, js/decor.js) remplace les fanions du 1er décembre au 6 janvier. Test `neige`.
## Retours restants du test du 13 déc. (fil du 17 déc.) — test `retours_17dec`
- **Course d'urgence** : l'employé envoyé chez l'épicier sort par la porte (un marcheur `employe` dans `clients`) ; au retour (`revientDeCourse`, js/reserve.js) il entre depuis le trottoir et rejoint son poste. Avant, son ancien but (`cibleK`) restait en mémoire : son chemin n'était jamais recalculé et il restait planté à la porte.
- **Cuisine agrandie** : la planche du passe-plat (`COMPTOIR_PASSE`) devient un obstacle au boui-boui (`obstacles`, js/chemins.js) ; on ne la traverse plus.
- **Une serveuse par pizza** : celle qui part chercher une pizza (passe ou four) retient le client ; les autres ne comptent que les pizzas que personne ne vient prendre (`pizzasLibres`, js/equipe.js).
- **Rassemblement du soir** : arc face à Marco, du côté où il regarde (`placesDuRassemblement`, js/journee.js) ; si c'est un mur, on tourne jusqu'au côté le plus dégagé.
- **Pizzas restantes** : après le service du soir, rien n'est plus jeté froid ; au rassemblement, les pizzas de la passe, des fours (cuites aux 3/5) et en main sont ramassées (`ramasseRestes`) et données à l'équipe (`partageRestes` : deux bulles, moral +1 chacun, ligne du cahier). Le cahier attend la fin des bulles.
- **Chapitre 2** : les clients servis aujourd'hui comptent tout de suite (`servisCumul`, js/envie.js ; `j.servisComptes` évite le double compte au cahier) ; l'étoile de l'envie dit la maison quand ce n'est pas ici (`etoileChapitre`). La carte `sys_prix` explique avec la Margherita (2,50 F à 3,50 F) ; le Carnet › Carte affiche les bornes en francs.
- **Clignotements** : on ne se tourne plus d'une image à l'autre (`tourne`, js/acteurs.js : plus de 10 du but et 0,14 s, sauf demi-tour) ; quand toutes les places d'un meuble sont prises, `posteLibre` donne une place libre le long du meuble (la pizzaiola visait la place d'un commis et tremblait contre lui : 256 allers-retours en 40 s, 19 maintenant).
- **Toucher un meuble** (js/toucher.js) : un toucher bref sur le four, le plan, la caisse, le passe-plat, une table ou un chantier → `allerA` ; `guideMarco` (appelé par `lireEntree`) suit le chemin A* ; le joystick reprend la main. Après la fiche d'un employé (`toucheMonde`).
- **Répliques** (js/repliques.js) : `PROFILS` (genre, âge, description vue des planches : le concierge est un homme, la yé-yé une fille). Écriture : `{m|f}`, `<sing|plur>`, `%M`, tags `[f] [h] [j] [v] [a] [1] [n] [c]`. `pour(qui, liste)` filtre et accorde (appelé par `parleTable`, `ligneEquipe`). Les bavardages dépendent de la tablée (couple, dames, messieurs, jeunes) et chacun dit sa ligne. L'époque : Madame/Mademoiselle, maris qui tiennent le porte-monnaie, compte en banque sans signature du mari (loi de 1965), serveuses sifflées « Mademoiselle ! ». Carte « sans le sou » et « client parti » accordées.
- **Salle réelle** : `zoneTable` (du fond, près de la vitrine, près de la porte, contre le mur, du milieu, en terrasse), `nomTable`, `groupeTable` (« les deux dames du fond », « le couple près de la vitrine », « le vieux monsieur du fond ») ; `motsSalle` les utilise pour l'équipe en service.
- **Banque de Muse** (branche proposition-didier, a/repliques.json) : reprises les lignes par employé, par client, d'impatience, de prix (haut/bas selon `prixDe`), de couple et de famille, des restes du soir ; écartées celles qui citent une pizza précise.
- `replique` se souvient des 30 dernières (au lieu de 10).
## Retours du test du 13 déc. au soir (corrigés le 17 déc.) — test `soir_13dec`
- **Pizza de la serveuse** : la remise sur la passe vient de la branche de Muse (js/equipe.js) ; en plus, Marco sert d'abord les clients qu'aucune serveuse n'a pris en charge (`clientAServir`, js/postes.js).
- **Car de touristes** : plus d'événement dans la dernière demi-heure d'un service, ni de car dans la dernière heure (`resteService`, js/evenements.js). Le car remplit d'un coup toutes les places libres, six au plus (`carDeTouristes`), sans sosies : touriste et Anglaise d'abord, puis des clients ordinaires marqués touristes (margherita, +1 de pourboire, flashs).
- **Embauche le soir ou la nuit** : l'employé ne se met pas au travail ; « Marché conclu : X prend son poste demain matin » (`prendPoste`, js/carnet.js). L'équipe du jour est refaite chaque matin d'après les embauches.
- **Saluer Germaine** : corrigé sur main par le fil des commerçants (elle reste désormais dans son bistrot).
- **Coin de rue** : le chemin dans la rue de côté passe à gauche du réverbère de l'angle (`RUELLE.pied` x 72, `fuite` x 190) ; Marco ne rapetisse plus qu'aux 2/5 (`LOIN` .42), fondu de 0,6 s, caméra ×1,6.
- **Rue des Acacias** : hors de la porte de La Fornace, Marco reste à `MARGE_FACADE` (30) du pied des façades, au niveau du pied des pots, vélos et scooters peints (il semblait voler devant).
- **Chez Giuseppe et la réserve** : le sol continue derrière la devanture ou la cloison du bas (Marco caché jusqu'aux épaules) ; sous la porte de Giuseppe, le store et l'enseigne repassent devant lui (`ouverture` : x0, x1, haut de l'ouverture).
## Parcours complets jusqu'aux fins (fil « Finir le jeu », 17 déc.) — `outils/parcours.py`
- `python3 outils/parcours.py <sage|sombre|reste> [jours] [port]` : le pilote joue une partie neuve à ×8 jusqu'à une fin et répond aux cartes selon une conduite (sage : refuser Nino ; sombre : oui à Nino ; reste : refuser et rester dans le quartier). Journal `/tmp/parcours-<conduite>.log` (chaque carte, chaque soir). La Fornace est prise en raccourci, puis le pilote joue à La Fornace (il ne marche pas d'une maison à l'autre, n'y embauche pas et ne parle pas à Giulia). Le jour de la sauvegarde de La Fornace repart à 1 par ce raccourci : sans effet sur le jeu normal (le jour passe avec Marco par la rue).
- Mesuré sur main 20261217e : table de famille au jour 35, patron au 37, petite maison au 34 ; aucune erreur. Boui-boui 6 jours, La Fornace au 7e, fin de saison au 2e dimanche, triporteur ≈ 5 jours, épicerie ≈ 6, Boulevards ≈ 4.
- Corrigé : la bague (`choixMandats`, js/suite.js) se rachète dès la première lettre et « Tout racheter » d'un coup quand la caisse le permet (sinon 100 F restaient dus aux Boulevards) ; le matin de la fin de saison, la suite ne joue plus de carte (le triporteur venait en juillet, avant l'ellipse de septembre) ; `piece` dans `SONS_LISTE`.
- Liste de ce qui manque (doc) : https://claude.ai/artifact/QwUDnT6C5GwPUvBmgGdtq8
- **Giulia suit Marco ?** (choix de Samuel, 17 déc. : « une carte le propose ») : à l'inauguration de La Fornace, si Giulia est engagée au boui-boui et qu'une place l'attend, la carte « Et Giulia ? » (`giuliaSuitMarco`, js/fornace.js) : « Viens avec moi, Giulia » la réaffecte pour le lendemain matin (`envoie`), « Garde le boui-boui » la laisse. Son fil de cœur n'avance que dans la maison où est Marco. Test `fornace`.
- **L'écran de fin** (choix de Samuel, 17 déc.) : la carte d'une fin mène à « La fin de l’histoire » (`ecranDeFin`, js/suite.js) : le récit des fils (Nino, les « oui », Giulia, le Turinois, la bague, le triporteur, l'épicerie, `recitDeFin`), les chiffres (jours, date, servis, étoile, caisse, employés), les fins découvertes toutes parties confondues (`finsDecouvertes`, localStorage `pizzeria.fins` ; la deuxième faillite compte comme « Le retour à Naples »), puis « Continuer à jouer » ou « Nouvelle partie » (l'accueil). L'accueil affiche « Fin : … » sur la partie. Test `suite`.
## Finalisation du 19 déc. (Didier Mystère, carte blanche de Samuel, version 20261219b)
- **Personnages d'histoire en 8 directions** (`outils/import_histoire.py`, sources `muse/histoire/`) : Giuseppe (v2, colonne 6 dédiée), Nino, monsieur en pardessus, Madame Lefèvre, Madame Rose, Pujol. Giuseppe et Rose patrouillent devant leur boutique rue des Lilas et s'arrêtent face à Marco ; Giuseppe arpente aussi derrière son comptoir. Lefèvre/Pujol remplacent bourgeoise/ramoneur (Fornace), Rose remplace la dame générique, portraits Nino/pardessus sur leurs cartes. Images versionnées `?v=20261219b` (js/medias.js) pour ne pas rester en cache.
- **Parisiens et cabaret en 8 directions** (demande de Samuel le 19 déc., planche modèle de la yé-yé) : les 10 PNJ de l'atlas `clients-paris` + magicien/lino ont leur planche 8×4 (`a/<nom>.webp`, hauteurs de l'atlas) ; `perso()` la préfère à l'atlas (plus de miroir gauche), les poses assises restent celles de l'atlas. Défaut connu des planches générées : alternance de marche lignes 2/4 imparfaite sur certaines, passage ligne 3 parfois faible.
- **Décors** : rue des Lilas retouchée avec « ALIMENTARI · GIUSEPPE » peinte (le repeint provisoire `devantureGiuseppe` est retiré) ; **angle des Lilas** : la brasserie d'angle (`a/angle-lilas.webp`) prolonge la rue, Marco marche jusqu'à sa porte puis tourne vers les Acacias (`ANGLE_LILAS`, `COINS.pizzeria`, `FIN_LILAS`) ; **Fornace porte close** (`a/fornace-porte-close.webp`) tant que le bail n'est pas signé, tranche ouverte ensuite (clé de cache `unifieFacade` = nom|fermé/ouvert|décor) ; **décors de salle** terracotta et faïence de Naples livrés (`pret: true`), aperçus dans la carte de choix, fond composé par `unifieFacade` via `decorFornaceActif`. Non branchée : la tranche « Chez Giuseppe + local à vendre » (aucun emplacement sans contredire Carmela/Saïd, Giuseppe déjà peint rue des Lilas ; à garder pour une expansion) et, comme avant, la tranche Fornace fermée du bonus (jamais validée).
- **Employé coincé** : `va()` (js/equipe.js) surveille la progression (fenêtre 2,2 s) ; chemin annulé ou but injoignable → nouvel essai ~1/s ; sans progrès → détour A* évitant un disque devant l'employé (rayons 42/66/92, `trajet(..., evite)` js/chemins.js), repos 6 s après 3 essais. État runtime `a.bloc`, jamais sauvegardé. Test `coince`.
- **Option « Assistance »** (réglages de l'accueil, activée par défaut, `pizzeria.reglages`) : coupée, elle éteint les alertes réserve/paye et les pastilles au bord de l'écran ; guidage du premier service, envie de Marco et promesse du soir inchangés. Test `assistance`.
- **Bilan du soir en 4 temps** : La journée / La paye et les dettes / Les comptes / Le mot du soir (mêmes lignes et chiffres, `CARTES.bilan` garde le texte complet, « Demain : … » en dernière ligne). `S.bilanFait` est posé dès le calcul : recharger pendant le bilan ne paie plus deux fois. Test `bilan_quatre`.
- Tests : `PLAYWRIGHT_CHROMIUM_PATH` permet un Chromium système/Chrome for Testing si le téléchargement Playwright est bloqué. Sur la machine de finalisation (CPU partagé), le test `coin` dépasse parfois son seuil d'image de 150 ms (médiane mesurée 16,7 ms) et la partie `pizzeria.test` de `sauvegarde` est bloquée par la politique réseau privé de Chrome headless ; le reste de la suite passe.
