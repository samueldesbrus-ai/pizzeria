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

## Boucle v2 : le boui-boui (5 déc. 2026, en ligne)
- Planches dans `planches/bb/` (décors N1 et N1 agrandi, objets N1 avec états, standing 3-4, déco, Marco au travail, Enzo/Rosa/Toni/Albert en marche et au travail).
- Marco fait tout : pétrir au plan (3 s, immobile) → prendre la pâte → enfourner → la pizza cuit 6 s puis brûle 7 s plus tard (barre qui clignote, fumée) → servir à table → le client mange, puis fait la queue à la caisse → encaisser en restant derrière la caisse (1,2 s).
- Achats sur cases au sol, payés **seulement à l'arrêt** (on ne paie plus en passant) : table, affiche, pizzaiolo (choix Enzo rapide et distrait / Rosa lente et sûre), four ×2, serveuse Giulia (sert et encaisse), photo, commis Toni (pétrit), agrandir (cloison abattue, décor N1b), tables, plante, caissier Albert.
- La déco et l'agrandissement montent la réputation (★) : clients plus fréquents, meilleurs pourboires.
- L’entrée s’ouvre au passage des personnages, avec grincement et clochette, dans les trois états de la salle.
- Les objets standing 3-4 et le reste de la déco sont importés mais pas encore utilisés (trattoria, ristorante, grand restaurant).
- Sauvegarde : clé `pizzeria.v2`.

## v3 (5 déc. 2026, en ligne)
- Postes précis (empreintes dorées, Marco s'y cale quand on lâche le doigt) ; on sert depuis n'importe quel côté de la table ; quand on enfourne dans un four plein, la pizza prête glisse sur la passe.
- Carnet du patron (bas à droite) avec pose libre ; carte des pizzas (6 recettes, goûts par client) ; trottoir et ardoise ; objets détourés par IA (rembg isnet).
- Pizzas oubliées sur la passe jetées au bout de 45 s ; sauvegarde `pizzeria.v3`.
- Les sièges ont un ancrage et une orientation propres. Les clients utilisent des poses assises dédiées, dans `a/assis.webp` (importées des planches 10, 11, 18) et `a/clients-paris.webp`.

## Événements aléatoires (5 déc. 2026)
Un toutes les 1 min 40 à 3 min 30 environ après le premier encaissement, jamais deux fois le même de suite. Bandeau rouge sous l'objectif pour les annonces, carte à choix quand il faut décider.
- **Critique incognito** : l'un des clients suivants (petit ✎ au-dessus de la table, discret). Servi en moins de 25 s → ★ +0,2 pour de bon ; lent → « Correct, sans plus » ; parti fâché → ★ −0,3 pendant 3 min.
- **Car de touristes** : 40 s d'arrivées rapprochées, tous en margherita, +4 F de pourboire, flashs d'appareil photo.
- **Chat de gouttière** (dessiné en attendant sa planche 20) : il file vers la passe et vole une pizza s'il y en a une ; Marco le chasse en s'approchant.
- **Accordéoniste** (monsieur + accordéon dessiné, tarentelle synthétisée) : une part (5 F) → il joue 90 s dans la salle, patience ×1,5 et +1 F de pourboire ; refus → il boude 20 s et joue faux (patience ×0,9).
- **Averse** : 70 s, pluie à l'écran et bruit de pluie, ×1,7 arrivées, l'ardoise ne sert plus.
- **Client sans le sou** : à la caisse, « la plonge » (il pétrit 30 s) ou « laisse filer » (★ +0,05).
- **Lettre de Naples** : 4 recettes secrètes (Montanara, Nerano, Scarpariello, La Mamma Mia en cœur), cachées du carnet jusqu'à la lettre ; les 4 réunies → ★ +0,25.
- Test : `?evt=chat` (ou critique, touristes, accordeon, pluie, sanssou, lettre) lance l'événement 3 s après le départ ; `python3 outils/test_evt.py <evt> [s] [vitesse] [ms] [nopil]`.

## Lot 3 de planches (5 déc. 2026) — `planches/l3/`, importé par `outils/import_l3.py`
- Page d'accueil (illustration 04 + titre 05 détouré, bouton qui débloque le son), icônes 192/512/180 et `manifest.json` (icône 01), aperçu WhatsApp `a/apercu.jpg` et vignette Tabula `a/vignette.webp` (planche 03). `?direct` saute l'accueil.
- Nouveaux clients avec fréquence (`FREQ`) : facteur, supporter, peintre, chanteuse, religieuse, agent, jeunes mariés (arrivent ensemble à une table libre), vedette (rare). Touristes et critique seulement par leurs événements ; inspecteur et livreur importés pour de futurs événements.
- Chat et accordéoniste en vraies planches ; pizzas dessinées (planche 25) partout où une pizza cuite s'affiche ; 5 nouvelles recettes : Bianca, Funghi, Ortolana, Capricciosa (★ 1,3), Prosciutto (après les travaux).
- Embauches au choix : serveuse Giulia / Lucia (+2 F par client qu'elle sert) / Paulette (salle plus patiente ×1,2) ; commis Toni / Momo (rapide, blagueur) ; caisse Albert / Josette (lente, +1 F par client). `S.equipe` garde le choix.
- Sofia, objets d'événements, mobilier trattoria et rue, décors 30-32, carte de Paris, déco de saison, interface, écussons, triporteur, pigeon : importés ou en attente pour la suite.

## Clients et accueil

- Dix habitués s’ajoutent au tirage normal (`FREQ_PARISIENS`). L’atlas de portraits en pied comprend des poses assises de face, de dos et de profil. Ses ancrages sont dans `a/clients-paris.json`.
- Marco et les clients échangent des salutations. En restant 2,5 s près d’un client assis, sans travailler ni rien porter, Marco lui demande si tout va bien ou si la pizza lui plaît. Ce client use sa patience 20 % moins vite et donne 2 F de plus au paiement, une fois par visite.
- La note combine la réputation et une moyenne pondérée des avis récents. Le temps d’attente, la conversation et les départs fâchés modifient ces avis.
- Badruk vient d’Ex Ruinis. Sa visite utilise sa planche d’origine, découpée aux limites réelles des images. Il entre après le dixième client installé, une fois par sauvegarde.
- Après le premier encaissement, le magicien apparaît occasionnellement et joue un tour avec sa pizza. Une table de quatre vide peut recevoir quatre clients ensemble. Le rythme des repas peut se désactiver dans Travaux.

## Cuisine ouverte

- L’agrandissement ouvre la cloison et renouvelle les deux plans. Leur stock est commun et leur préparation s’effectue en parallèle.
- Les quatre postes se déplacent individuellement depuis Matériel. Leurs positions sont conservées dans `S.cuisinePlan` et leurs accès sont validés avant confirmation.
- Le second four cuit deux pizzas indépendamment du premier. Lino s’occupe de ce poste et alimente le même passe-plat.

## Rue des Lilas

- La rénovation et l’installation d’une table de trattoria ouvrent le quartier. Longe le trottoir et franchis les portes au joystick. Les commerces s’alignent sur le même seuil que les salles, visibles en coupe dès l’approche.
- Le bouton de zoom ou la touche V change de cadrage. Le bouton d’action ou E permet de saluer les commerçants.
- Les deux restaurants conservent séparément leur solde, leur équipe, leur carte et leur mobilier. Les commandes et la cuisson de la salle quittée sont conservées en mémoire le temps de la visite de l’autre salle, sans recharger la page.
- `quartier.html` lance un essai du quartier avec deux adresses accessibles et des sauvegardes séparées de la partie normale.
- `trattoria.html` lance un essai séparé de la Trattoria olive et miel. La salle de 1 420 unités cadre en entier sur mobile. Le four, le plan de travail et le comptoir en retour forment la cuisine ouverte à droite. La salle dispose d’une table de quatre et de deux tables de deux. Les anciennes tablées de six deviennent des tables de quatre au même emplacement. Marco peut préparer jusqu’à trois pâtons avant d’en prendre un, puis sert la pizza commandée par un bouton visible près de la table.
- Les commis sortent du rideau à gauche avec leurs pâtons, qu’ils mettent à disposition au meuble de remise. L’ancien aménagement standard adopte le nouveau plan. Les meubles personnalisés sont conservés et les postes encore ancrés dans le mur reprennent leur emplacement au sol. La façade des commerces utilise des poses de face cadrées dans l’ouverture pour le salut et le clignement du chat.

## Passe-plat et caisse (5 déc. 2026)
- Les pizzas prêtes attendent sur des assiettes posées sur le plateau du passe-plat (`COMPTOIR_PASSE`), plus par terre. Poste « passe » côté salle (353, 660) : la serveuse et Marco y prennent les pizzas sans entrer en cuisine ; le chat y guette.
- Caisse : on encaisse n'importe où dans `ZONE_CAISSE` derrière le comptoir (tapis pointillé), plus besoin de viser l'empreinte.

## Murs qu'on traverse (5 déc. 2026)
- `MURS_AVANT` : la façade (y 1526-1842) et le mur de la cuisine (y 464-615) sont repris du décor et redessinés devant les personnages. Le battant utilise la texture de la façade courante et pivote sur sa charnière gauche. Il reste ouvert un instant après le passage. Tout nouveau décor doit préciser la ligne de pied (`sol`) et l’ouverture (`trou`).
- Ce qui est accroché au mur de la cuisine et les pizzas du passe-plat sont dessinés après ce mur.
- Pizzas posées (passe-plat, tables) dessinées aplaties en perspective avec leur ombre ; crue = pâte de la planche 26 + garniture crue dessinée par recette (`garnitureCrue`), froide et brûlée aussi.
- Le sol de la cuisine devant le mur (`sol_libre`) n'est pas redessiné : seuls la planche du passe-plat et le mur passent devant.
- Avec une serveuse, Marco pose la pizza cuite sur le passe-plat (depuis le four ou côté cuisine du passe-plat).

## Parties (5 déc. 2026)
- 3 emplacements sur la page d'accueil (clés `pizzeria.v3`, `pizzeria.v3.2`, `pizzeria.v3.3`, partie choisie dans `pizzeria.partie`) : résumé, Continuer / Nouvelle partie, effacer en deux touches. Bouton « Parties » dans le carnet pour revenir à l'accueil.

## Zones de contact et passages (5 déc. 2026, revu)
- Réflexe du joueur : il colle Marco contre le meuble. `ZONES` = bandes de contact devant le plan, le four, la planche du passe-plat (côté cuisine et côté salle) et autour de la caisse. Prendre, poser, enfourner, sortir se font en passant ; pétrir et encaisser marchent à l'arrêt ou en poussant le joystick contre le meuble (`heros.bute`). Plus d'immobilisation pour enfourner.
- Zones qui se touchent : `zoneDe` choisit selon ce que Marco tient (pizza → planche si serveuse ; pâte → four ; mains vides → caisse si quelqu'un attend, four si une pizza est prête, planche si une pizza attendue y est, sinon plan).
- Postes du plan et du four collés au meuble (y 414), plus de décalage de dessin pour pétrir.
- `PASSAGES` : guidage vers le milieu de l'ouverture seulement quand on va vers elle.
- Effacer la partie en cours coupe la sauvegarde automatique (sinon `pagehide` la recréait).

## Reste à faire
- Bilan du soir et journées ; déménagement vers la trattoria (standing 2 = visuels du prototype 1) ; choix de déco libres ; qualité et prix ; réputation plus riche.
- Musiques Gemini (les fichiers reçus étaient des pages de connexion Google).

## Paramètres d'adresse
- `?neuf` efface la sauvegarde · `?atelier` +500 F · `?pilote` joueur automatique · `?vitesse=4` accéléré · `?evt=<nom>` lance un événement.

## Protocole de vérification avant chaque publication
1. `python3 -m http.server 8765` à la racine, puis `python3 outils/test_pilote.py 80 4` : zéro erreur de page, toutes les cases débloquées, héros jamais immobile, ~60 images/s.
2. Regarder les captures téléphone (390 × 844) de chaque écran touché.
3. Sauvegarde : recharger sans `?neuf`, l'argent et les achats sont conservés.
4. Tailles : un nouveau personnage passe par `import_planches.py` avec sa hauteur dans le monde.

## À trancher
- Durée d'une journée de jeu et bilan du soir ; gains pendant l'absence ; classement (chiffre d'affaires ou nombre de restaurants) ; ce que rapporte une visite ; nombre de héros ; musique.
- Ajout à Tabula (entrée `JEUX` dans `app.js` + salon côté serveur).

## Salle, mobilier et rue — suite de la PR nº 1

- La cloison s’ouvre avant la rénovation. Le premier chantier garde la salle d’origine et ouvre la pièce voisine. La rénovation apporte des finitions neuves et un abat-jour blanc dans la cuisine. Les parties déjà agrandies avant cette séparation ont la rénovation incluse.
- Le passe-plat est un plateau dédié sur le pan gauche du mur de la cuisine, avec quatre places et accès des deux côtés. L’ouverture reste libre. Le panneau se dessine depuis les mêmes coordonnées sur les trois états de salle.
- Le carnet permet de déplacer, améliorer ou revendre les meubles installés. Les tables occupées attendent la fin du service. Le four est repris contre le modèle précédent. Un placement est validé si les postes et les tables restent accessibles.
- L’onglet Devanture porte le nom de la pizzeria, trois finitions de panneau, l’ardoise sur pied ou accrochée, les jardinières, les bancs et les réverbères. La terrasse se débloque après rénovation et ses tables sont servies. La pluie reste à l’extérieur.

Dans le quartier ouvert, les clients entrent et sortent par les extrémités de la rue. Les personnages présents sur le trottoir sont dessinés avec les passants, au-delà des limites de chaque façade.

## Épicerie des Lilas

Après la première visite de Nino, le carnet propose un coin épicerie à droite de la Trattoria. Trois produits se vendent au comptoir. Un panier réserve une unité de chaque produit et se paie au retrait. L’état du rayon, le stock et le panier sont sauvegardés par restaurant. `epicerie.html` lance une partie d’essai indépendante avec le rayon déjà installé.

Le Carnet regroupe ses entrées en Matériel, Travaux et Affaires. La rénovation remplace le formica libre et fournit un four de deux places. La Trattoria conserve un four de quatre places acquis à la pizzeria. La pluie reste visible sur le bas de la vitrine avec un fondu jusqu’au trottoir.

## Le jeudi au fond

`jeudi.html` lance un essai indépendant du chapitre du quai. Dans une partie normale, la visite de Nino fait suite à l’issue du pacte. La table réservée reste indisponible aux nouveaux clients pendant la visite. Marco peut ensuite rejoindre le quai depuis la porte de la Trattoria.

La position au quai et le feuillet sont enregistrés. La lumière du gardien modifie le dialogue et la somme proposée. Le retour après une rupture libère la table dès la reprise du service. Maintenir l’accord rapporte de l’argent et réserve encore la table pendant trois encaissements.
