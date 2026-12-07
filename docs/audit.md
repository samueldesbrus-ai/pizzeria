# Audit de Mamma Mia Calzone

Base testée. L’aperçu rassemble le service de la Trattoria, l’épicerie et le chapitre du quai. Les essais utilisent Chromium au format mobile (390 × 730) et bureau (1 366 × 800). Les situations avancées partent de sauvegardes préparées pour déclencher les scènes de façon reproductible.

![Parcours en dix captures](parcours-audit.webp)

## Parcours vérifié

1. Créer une partie, fermer la carte d’introduction et déplacer Marco.
2. Préparer, cuire, servir et encaisser la première pizza avec le pilote interne.
3. Ouvrir puis fermer le Carnet. Sur une partie neuve, la dernière table est protégée de la revente.
4. Traverser la rue et entrer à la Trattoria. Suivre la remise des pâtons, la cuisson et le service automatique.
5. Contrôler le cadrage mobile, le Carnet et l’averse depuis la Trattoria.
6. Préparer un panier à l’épicerie et le retrouver après rechargement.
7. Parler à Nino, examiner la caisse au quai et reprendre au même point après rechargement.
8. Jouer la rupture et le pacte, avec reconnaissance par le gardien sur le parcours du pacte.

## Constats et corrections

| Priorité | Reproduction | Résultat dans la branche |
|---|---|---|
| Bloquant | Revendre la seule table de la pizzeria. Avec moins de 15 F et aucun couvert, impossible de générer une nouvelle recette. | La dernière table intérieure est protégée. Cette règle est expliquée dans sa fiche. |
| Majeur | Suivre plusieurs petits points rapprochés. Deux segments de 1 unité sont franchis en une image sans avancer l’animation. | Les segments partagent le temps de l’image et font avancer la cadence. Le cas mesuré passe de 2 à 1,6 unité pour un budget de 1,6. |
| Majeur | Suivre le trajet des pâtons dans la Trattoria. | Le correctif de service est repris dans cette branche. Le retrait se fait côté cuisine et les voies de passage sont contrôlées avant la pose de mobilier. |
| Majeur | Tenter d’avancer dans l’histoire pendant un événement de salle. | Un événement en cours ne bloque plus une visite de Nino. L’ouverture d’une carte arrête les mises à jour supplémentaires du service. Le choix au quai se répercute sur la sauvegarde de l’acte III. |
| Moyen | Toucher Nouvelle partie durant la pulsation du bouton. | Le bouton reste stable. Les commandes du Carnet les plus fréquentes ont une hauteur tactile minimale de 44 px. Les cartes et le Carnet portent un nom accessible. |
| Moyen | Chercher un poste de travail dans une Trattoria cadrée sur un petit écran. | Le plan d’ensemble reste disponible. Le bouton Rapprocher suit Marco et permet d’inspecter les postes de travail. |
| Moyen | Observer un client de l’atlas parisien en déplacement vertical. | Les vues de face et de dos de cet atlas sont des poses fixes. Les directions de marche manquantes exigent de nouveaux dessins. Les sprites de Marco sont conservés. |

## Analyse des scénarios

| Route | Partie qui fonctionne | Faiblesse observée |
|---|---|---|
| Épicerie | Les stocks, les ventes et les paniers rendent le comptoir tangible. | Le fournisseur reste principalement une suite de cartes. La route gagnerait à donner une visite au marché et un choix d’assortiment qui change les ventes. |
| Pacte | La ronde est lisible. Être reconnu modifie l’offre et le joueur peut poursuivre. La réservation a un coût visible au restaurant. | Le choix est devenu plus clair en affichant sa durée avant l’acceptation. Le bénéfice reste immédiat et la dette narrative retombe vite. |
| Rupture | La table est libérée et Marco parle à Giulia. | La résolution repose surtout sur le dialogue. Le cinéma et la remise du registre donneraient au joueur un acte de rupture à jouer. |

## Performance

Les segments dégagés utilisent un test de visibilité sur la grille avant de lancer A*. Le parcours vérifie les cases franchies et les coins. Le chargement de l’atlas du cabaret ne bloque plus l’affichage initial. La mesure porte sur le calcul des trajets et reste spécifique au navigateur et au scénario d’essai.

## Rejouer les tests

`python outils/test_audit.py /tmp/pizzeria-audit` avec Playwright et Chromium installés. Utiliser `PIZZERIA_CHROMIUM` pour indiquer un exécutable existant. Les positions préparées facilitent les tests de scénario. Le déplacement et les boutons restent exercés dans le navigateur. Les captures n’établissent ni la jouabilité sur Safari iOS ni la conformité complète à un lecteur d’écran.
