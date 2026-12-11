# Mamma Mia Calzone — règles de travail (lues par chaque conversation au démarrage)

Jeu : « Pizzeria del Spaghetti de la Mamma Mia Calzone », arcade-idle de pizzeria, Paris 1964, Marco le Napolitain. Pensé d'abord pour le téléphone, en portrait.

- Le jeu en ligne : https://samueldesbrus-ai.github.io/pizzeria/
- Le dépôt : samueldesbrus-ai/pizzeria (branche main, publiée par GitHub Pages)
- Le tableau de tâches (une feuille, une ligne par tâche) : https://claude.ai/artifact/9E5QzziW8oh46HfH2KDGcS
- L'histoire après la trattoria (doc) : https://claude.ai/artifact/J5W8uArXrARskz9MFew1J3
- L'économie (doc) : https://claude.ai/artifact/XiWbZw5PfNkvGVqmbidEvx
- La mémoire technique du jeu : CAHIER.md (une section par fonctionnalité, à lire avant de toucher à une fonctionnalité, à compléter après)

## Avec Samuel
- Toujours en français.
- Finir chaque message par : « Pizzeria : https://samueldesbrus-ai.github.io/pizzeria/ »
- Il aime avancer par cartes de questions à choix (AskUserQuestion) : affiner les choix avant d'aller loin dans l'écriture ou le code. En appel vocal : questions par carte ou en mots, jamais dans un widget.
- Quand il commente en cours de travail : traiter le commentaire, puis reprendre ce qui était en cours.
- Plusieurs demandes Copilot d'un coup : un seul bloc à copier. Sinon, une demande Copilot à la fois (il les génère lui-même avec Copilot / ChatGPT).
- Ne jamais écrire une clé d'API dans la conversation (elles vont dans les secrets GitHub). Ne jamais relancer une génération ElevenLabs pour réessayer.

## Une conversation par domaine
Chaque conversation reste dans son domaine, prend ses tâches dans le tableau (colonne Domaine), passe leur État à « En cours » puis « Fait » (avec le hash du commit en note s'il y en a un). Le tableau se lit et s'écrit avec le connecteur Claude Docs (guide `topic.sheets`). Ce qui sort de son domaine devient une ligne du tableau pour le bon domaine.

| Domaine | Ce qu'elle fait | Ce qu'elle touche |
| --- | --- | --- |
| Code et intégration | Fonctionnalités, bugs, branchement des images et des textes, tests | js/, index.html, outils/test_jeu.py, CAHIER.md — la seule qui modifie le code du jeu |
| Graphisme et Copilot | Demandes Copilot une par une (joindre planches/decors/reference-style-salle.jpg si besoin), détourage, sprites, planches de contrôle envoyées à Samuel | a/ (nouvelles images), planches/, outils/ d'import d'images ; jamais js/ |
| Scénario et dialogues | Arc de l'histoire, choix, fins, répliques des personnages | Le doc de l'histoire ; les répliques prêtes à brancher y sont rangées par personnage |
| Économie et équilibrage | Prix, loyers, salaires, affluence, seuils, chapitres ; réglages chiffrés à essayer | Le doc de l'économie ; les réglages à appliquer deviennent des tâches « Code » |

Le code n'avance qu'une tâche à la fois (deux conversations dans js/ se marchent dessus). Graphisme, scénario et économie peuvent avancer en même temps.

## Technique (pour le code et le graphisme)
- Scripts classiques dans js/, portée globale partagée, chargés dans l'ordre d'index.html avec `?v=AAAAMMJJx` : changer la lettre à chaque livraison.
- Tests de bout en bout : `python3 outils/test_jeu.py [noms]` (Chromium headless, format téléphone, captures dans /tmp/pizzeria-tests). Tous doivent passer avant de pousser. Une fonctionnalité nouvelle = un test.
- Vérifier à l'œil : capturer l'écran (Playwright) et regarder avant de dire que c'est fini.
- Commits : message en français ; terminer par `Co-Authored-By: Claude <noreply@anthropic.com>` et la ligne `Claude-Session:` de la session en cours.
- Deux conversations (Code et Graphisme) poussent sur main : `git pull --rebase -q origin main` avant de commencer et juste avant de pousser.
- Pousser : `git -c push.negotiate=true push -q origin HEAD:main`, puis vérifier le hash distant. Jamais de push forcé. Un push refusé : `git pull --rebase`, relancer les tests, repousser.
- Une image remplacée sous le même nom (a/x.webp) peut rester en cache chez le joueur : le Graphisme ajoute une tâche Code pour la brancher ou en changer le nom.
- CLAUDE.md ne change que sur demande de Samuel.
- Images : webp dans a/ (sources dans planches/). Coordonnées du monde : salle de 1080 de large (trattoria 1420), seuil de la rue à y = 1842.
