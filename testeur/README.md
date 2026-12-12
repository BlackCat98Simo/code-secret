# Testeur autonome — Code secret

Petit projet Node.js séparé du moteur du jeu, pour les ateliers 7 et 8. Ce dossier peut être copié seul dans un autre répertoire et ouvert comme projet Codex : aucun import de `../game.js`, aucun serveur de jeu requis. Il est conservé dans ce dépôt pour rendre les sources et les preuves accessibles ensemble. La suite API n'impose aucun fichier, sélecteur HTML, texte d'interface ou empreinte du jeu testé.

Références du cours : *API commune de test*, contrat 0.2, édition Google 1.5 ; règles *code-couleurs-1.0*, projet édition 2.2 ; *Atelier 7 du 2 décembre 2026*, édition 6.9 ; *Atelier 8 du 9 décembre 2026*, édition 2.14. Les documents ont été fournis par l'auteur ; ils ne sont pas redistribués ici.

## Exécuter

Prérequis : Node.js 20 ou supérieur et Google Chrome installé. Depuis **ce dossier** :

```sh
npm install
npm test
node run.cjs --url https://blackcat98simo.github.io/code-secret/ --suite all --version 0.4.0
```

Le testeur utilise les modules Playwright et Sharp uniquement dans l'environnement de test. Le jeu publié reste sans dépendance externe à l'exécution. Dans l'environnement Codex, les modules fournis peuvent être désignés avec `PLAYWRIGHT_MODULE` et `SHARP_MODULE` ; aucun chemin personnel n'est requis dans les sources. L'installation par `npm install` sur une machine vierge n'a pas été vérifiée.

Une exécution crée un dossier unique dans `rapports/`, avec **rapport.html**, **rapport.json** et les captures dans **preuves/**. Ouvrir `rapport.html` puis un parcours pour retrouver ses actions, son attendu, son obtenu et ses images. Un dossier existant n'est jamais écrasé.

```sh
node run.cjs --url https://adresse-du-jeu/ --suite api --out rapports/mon-jeu-api
node run.cjs --url https://adresse-du-jeu/ --suite ui --out rapports/mon-jeu-ui --headed
```

`--headed` montre Chrome en train de jouer ; sans cette option, il travaille sans fenêtre. `--version` et `--revision` sont des métadonnées déclarées : ne pas inventer la version d'un autre jeu. Le rapport distingue la version déclarée de celle éventuellement relevée à l'écran. `--timeout 15000` règle le délai des commandes et appels API ; un parcours est plafonné à deux minutes.

## Atelier 7 : API commune et oracle

La suite appelle seulement `window.codeSecretTest` sur l'URL avec `test=1`. Elle vérifie les quatre fonctions, la version, les promesses, les états et les refus. Le mode normal et `test=0` sont également contrôlés. Les propriétés supplémentaires autorisées par le contrat sont ignorées dans les comparaisons des champs communs.

| Série | Ce qui est vérifié | Calcul de l'attendu |
| --- | --- | --- |
| A01–A03 | Exposition, état initial, configuration, getters synchrones | Valeurs fixes du contrat 0.2 |
| T01–T09 | Ordre, répétitions, correspondances exactes et déplacées | Neuf résultats fixes du tableau officiel |
| A04–A05 | Types, longueurs, noms, priorité des refus et démarrages atomiques | Ordre des contrôles du contrat ; comparaison à l'état avant refus |
| A06–A07 | Copies indépendantes et getters sans effet de bord | L'état relu doit être identique après modification des copies/lectures |
| A08–A10 | Dixième essai, blocage après fin, neuf formes/états de redémarrage, six couleurs répétées | Machine d'états prescrite ; victoire prioritaire au dixième |
| A11-1 et A11-2 | 1296 propositions pour chacun de deux secrets | Oracle indépendant par fréquences dans `oracle.cjs` |
| A12–A13 | Tableaux indexés, méthodes remplacées et rechargement | Valeurs indexées et nouvel état `not-started` du contrat |

L'oracle additionne, pour chaque couleur, le minimum de ses fréquences dans le secret et la proposition. Il retire ensuite les positions exactes pour obtenir les mal placées. Il n'importe jamais le moteur du jeu et ne demande pas à l'application de fournir le résultat attendu.

**Portée de l'exhaustivité :** A11 compare les 1296 propositions possibles pour rouge–bleu–vert–jaune, puis les 1296 pour rouge–rouge–bleu–vert. Cela couvre **2592 couples**, pas les 1296² couples possibles. Le rapport compte chaque série A11 comme un contrôle et précise ses 1296 comparaisons internes.

## Atelier 8 : interface et preuves

`ui.cjs` est un **adaptateur de l'interface Code secret 0.4.0**. Une interface de camarade peut avoir une autre structure : utiliser la suite API commune inchangée pour les tests croisés ; un autre adaptateur serait nécessaire pour ses commandes visibles.

Les parcours vérifient la saisie vide et incomplète, les six couleurs, la modification, les répétitions, l'ordre réellement peint dans l'historique, le clavier, les nouvelles parties, les victoires au premier et au dixième essai, la défaite au dixième et le blocage des commandes. Les conditions incluent la souris, le toucher simulé et les largeurs 320/375/390/720 px.

Pour rendre les résultats numériques reproductibles, `startGame` prépare un secret connu avant les parcours déterministes. **Tous leurs coups sont saisis et validés par les commandes visibles.** L'API est ensuite lue comme observation secondaire. U01 réalise aussi une partie normale sans API et sans remplacement du hasard. U09 mélange volontairement API et boutons pour contrôler la synchronisation dans les deux sens.

Les captures sont prises avant les assertions. Le test compare les pixels colorés des quatre pions à l'ordre attendu et vérifie les rectangles des indices pour repérer un recouvrement ou un texte hors de son emplacement. Les captures restent à examiner humainement : ces contrôles ne garantissent pas toute la lisibilité ni l'accessibilité.

Les preuves d'interface sont enregistrées en WebP **sans perte**, à partir de la même capture PNG dont les pixels sont comparés. Le [rapport du jeu de l'auteur](rapports/code-secret-2026-12-12-v1-0-1/rapport.html) permet de déplier un parcours puis une action précise.

## Résultat du 12 décembre 2026

Jeu publié 0.4.0, révision déclarée `85e8c945fe0c8144424fcfe4f8433da3d088c555`. Version affichée relevée : `v0.4.0 · PWA`. Windows, Node.js 24.22.3, Chrome 158.0.8127.109, Playwright 1.62.1 et Sharp 0.35.5 ; contextes neufs, service workers bloqués, sans fenêtre.

| Suite | Prévus | Lancés | Réussis | Écarts | Non vérifiés |
| --- | ---: | ---: | ---: | ---: | ---: |
| API | 24 | 24 | 24 | 0 | 0 |
| Interface | 13 | 13 | 13 | 0 | 0 |

Les deux séries A11 incluent 2592 comparaisons de scores. Les parcours UI possèdent 79 captures. Les cinq autocontrôles de l'oracle, du rapport et de l'autonomie ont réussi depuis ce dossier, puis depuis une copie isolée. Les douze ressources du jeu ont conservé leurs empreintes du manifeste de la version 0.4.0. Aucun changement du moteur, de l'interface ou du cache n'était nécessaire.

L'empreinte SHA-256 du testeur exécuté est `e3e7f72787c3af45494687706f9f85e58e056bdcadf90001800d588acbad2e30`. Elle porte sur les sources exécutables et la déclaration des dépendances, selon la liste dans `run.cjs`. Les résultats ne constituent pas une preuve exhaustive ni une validation de l'enseignant. Le comportement d'un lecteur d'écran, par exemple, n'est pas couvert par ces parcours.

## Lire les résultats et poursuivre avec le camarade

Le rapport annonce **prévus, lancés, réussis, écarts et non vérifiés**. Tous les parcours sont enregistrés avant le lancement. Un échec d'assertion est un écart ; un délai, une navigation impossible ou une commande introuvable est non vérifié. Les autres parcours sont tentés dans des contextes neufs. Une interruption globale laisse les parcours non lancés dans le rapport. Le code de sortie vaut 1 en présence d'un écart ou d'un non-vérifié.

Les tests croisés ont été exécutés le **12 décembre 2026** avec les mêmes sources 1.0.1 et la même empreinte : **24/24 réussis sur Code secret ; 23/24 sur Chromatique, un écart A12 et aucun non-vérifié**. Les deux rapports distincts et la sonde complémentaire sont reliés dans le [bilan comparatif](rapports/croises-api-2026-12-12.md). Le [retour personnel de l'auteur](../README.md#retour-personnel-après-essai-de-chromatique) est documenté séparément dans le README du jeu.

Pour rejouer la même suite API sur les deux jeux en préservant les rapports existants :

```sh
node run.cjs --url https://blackcat98simo.github.io/code-secret/ --suite api --out rapports/auteur-api-nouvel-essai
node run.cjs --url https://dycms.github.io/chromatique/ --suite api --out rapports/chromatique-api-nouvel-essai
```

Transmettre le dossier de rapport correspondant au camarade et en discuter. Si le testeur change, rejouer la même version sur les deux jeux. Les métadonnées comportent une empreinte SHA-256 du testeur pour identifier les sources employées. La publication des rapports ne remplace pas leur discussion avec le camarade.

Pour le dépôt du prompt sur Cyberlearn, reprendre le message italien original de la tâche dans le chat : l'atelier demande le texte réellement envoyé, pas une traduction ou une reconstitution. Le partage sur Cyberlearn et la présentation orale du testeur ne sont pas automatisés ici. Aucune conversation n'est publiée dans ce projet.

## Limites

Pas de test officiel enseignant fourni aux étudiants ; ces vérifications sont celles du projet. Pas d'exhaustivité de toutes les séquences d'actions, de tous les secrets ou navigateurs, ni de validation tactile réelle par le testeur. Le mode hors ligne et les filtres de nuit relèvent des preuves PWA/couleurs déjà documentées. Les bonus de mutation ne font pas partie de cette tâche.
