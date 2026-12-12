# Vérifications et correction

[Retour au README](../README.md)

Version du code testée : **0.2.0**, [commit df1dfe7](https://github.com/BlackCat98Simo/code-secret/commit/df1dfe7c88d496f344f69d807c6a2f909d3b7328). Date : **20 novembre 2026**. Tests automatisés avec Node.js et Chrome piloté par Playwright sur Windows. Les sorties avant/après sont historiques ; le prototype défectueux n’est pas utilisé par le jeu.

## Correction du comptage des répétitions

Le premier prototype utilisait `secret.includes(couleur)` pour les mal placées : il réutilisait des occurrences déjà comptées. Pour le secret rouge–rouge–bleu–vert et la proposition rouge–rouge–rouge–rouge, **attendu : 2 bien / 0 mal ; obtenu avant : 2 bien / 2 mal**. Le moteur corrigé retire d’abord les bien placées, puis retire chaque occurrence restante dès qu’elle est utilisée : **obtenu après : 2 bien / 0 mal**.

Preuves conservées : [prototype avant correction](score-before.js), [première exécution : 5 succès / 2 échecs](tests-before.txt), [mêmes 7 tests après correction : 7 succès](tests-after.txt). Le prototype archivé n’est pas chargé par le jeu. Pour reproduire le cas isolé avec Node.js :

```powershell
$env:BEFORE='1'; node --test tests/score-regression.cjs # échec attendu : 2/2
Remove-Item Env:BEFORE
node --test tests/score-regression.cjs # succès attendu : 2/0
```

Autre adaptation : la première interface révélait le code en fin de partie. Le contrat 0.2 interdit cette révélation indépendante ; elle a été retirée de l’écran et de l’état retourné. Le test navigateur contrôle son absence après défaite.

## Vérifications automatisées

Résultats attendus écrits dans les assertions avant exécution :

| Vérification | Attendu | Obtenu |
| --- | --- | --- |
| T01 à T09 du contrat | Indices et états du tableau officiel | Conforme dans le moteur et via l’API du navigateur |
| Saisie invalide, priorité type/longueur/couleur | Refus, aucun essai ajouté | Conforme |
| Refus au 9e, victoire au 10e | 9 essais puis `won` à 10 | Conforme |
| Défaite et proposition après fin | `lost` à 10, puis `game-finished` ; historique inchangé | Conforme |
| Démarrage invalide | Promesse rejetée, état et écran inchangés | Conforme |
| API et interface | Même historique, indices et compteur dans les deux sens | Conforme |
| Rechargement en mode test | `not-started`, aucun ancien secret imposé | Conforme |
| Copies et getters | Aucune mutation indirecte du jeu ou de l’écran | Conforme |
| Clavier, redémarrage, largeurs 320/390/720 px | Commandes utilisables, historique remis à zéro, aucun débordement horizontal | Conforme dans Chrome automatisé |

Exécuter les tests du moteur (Node.js, sans dépendance) :

```sh
node --test tests/game.test.cjs tests/score-regression.cjs
```

**23 tests réussis** sur le moteur de la version 0.2.0, commit `df1dfe7`, résultat conservé dans [tests-api.txt](tests-api.txt). Les anciennes sorties avant/après documentent la version initiale ; les preuves courantes sont `tests-api.txt` et `tests-browser-api.txt`.

Test d’intégration avec Chrome et le module Node.js Playwright disponibles : depuis la racine, `node tests/browser.cjs`. Le module doit être résolu par Node.js, ou désigné par la variable `PLAYWRIGHT_MODULE`. Dans l’environnement de développement, le module fourni a été utilisé ; l’installation des prérequis sur une machine vierge n’a pas été essayée. Il ouvre le fichier local, vérifie l’interface, les neuf cas via l’API, le cycle de vie et le clavier ; [résultat](tests-browser-api.txt). Les captures générées dans `tmp/` servent à l’inspection visuelle et ne sont pas publiées.

## Contrôle ciblé de la documentation

Parcours automatisé dans Chrome : ouvrir le fichier local, choisir trois couleurs, valider, puis choisir la quatrième et valider. Attendu : refus sans essai ni historique à trois couleurs ; un essai et une entrée à quatre. Résultat et version consignés dans [test-documentation.txt](test-documentation.txt).

## Vérification sur GitHub Pages

Le 20 novembre 2026, la suite [tests/published.cjs](../tests/published.cjs) a exécuté **24 scénarios avec succès** sur https://blackcat98simo.github.io/code-secret/. Chrome **157.0.8103.79**, Windows, Playwright, contexte neuf et service workers bloqués. Il s’agit de tests sur l’application distante, sans remplacement du moteur ni du générateur aléatoire.

La version publiée testée correspond au commit `5513df463a1fddce4b487c6df2ecb7029119d561`. Les empreintes des quatre fichiers exécutés sont comparées au [manifeste historique de novembre](deployment-manifest-2026-11-20.json) : réponses HTTP 200 et contenus identiques au dépôt, également identiques aux fichiers du jeu dans le tag `jalon-1` (`ccd7755`) à cette date. Le réaudit de décembre ci-dessous porte sur une correction ultérieure du moteur.

Le [rapport JSON](tests-pages.json) conserve pour chaque scénario son identifiant, l’attendu, l’observé et le statut, ainsi que les versions, horaires UTC et empreintes contrôlées. Il comprend T01–T09, les refus (14 saisies, 12 démarrages invalides), les copies indépendantes, les getters, les promesses de mutation, la synchronisation écran/API dans les deux sens, les fins de partie, les redémarrages et le rechargement. Le jeu normal est aussi contrôlé au clavier ; l’interface est vérifiée aux largeurs 320, 390 et 720 px, avec un historique de dix essais pour le contrôle étroit.

Aucune erreur JavaScript d’exécution, requête échouée ou erreur HTTP de ressource applicative n’a été observée. Le message de console 404 pour `favicon.ico` est enregistré séparément : il concerne l’icône du site, sans effet observé sur les scénarios fonctionnels. Les captures de l’interface sur ordinateur et à 390 px ont été inspectées ; elles restent dans `tmp/`.

Pour reproduire, depuis la racine, avec Chrome et Playwright disponibles selon les mêmes prérequis que le test local :

```sh
node tests/published.cjs
```

La cible par défaut est le site GitHub Pages. `BASE_URL` permet de choisir une autre cible. Le [manifeste courant](deployment-manifest.json) décrit la version attendue : s’il y a une modification intentionnelle des fichiers du jeu, vérifier le nouveau commit puis actualiser ce manifeste avant de tester cette nouvelle version. La commande réécrit `docs/tests-pages.json` et les captures de travail ; définir `REPORT_PATH` pour conserver les anciennes preuves et écrire un nouveau rapport daté.

## Réaudit du contrat du 12 décembre 2026

[Bilan complet](api-audit-2026-12-12.md) : API déjà intégrée, correction locale des tableaux reçus publiée, 25 tests du moteur réussis, suite navigateur locale réussie et 25 scénarios distants réussis. Le rapport de novembre reste conservé ; le nouveau résultat figure dans [api-audit-2026-12-12-pages.json](api-audit-2026-12-12-pages.json).

## Préparation PWA et atelier 6

La version 0.3.0 ajoute l’installation préparée, une icône et un QR personnalisés, le hors-ligne et la mise à jour contrôlée. [Guide et preuves PWA](pwa.md) : 6 contrôles PWA locaux et 5 distants réussis, plus 25 scénarios jeu/API rejoués avec succès sur le nouveau site. Le test R R B V / R R R R donne bien 2/0 et 1 essai à l’écran et dans l’API, également hors connexion. La capture historique du parcours Codex à 375 px est conservée dans l’[historique détaillé](historique-verifications.md).

## Non vérifié

Les nouveaux essais sur téléphone et le retour du camarade sont rapportés dans le [bilan couleurs et ergonomie](colors-2026-12-12.md). L’auteur confirme aussi l’ouverture réussie du jeu en mode avion sur son Samsung Galaxy physique. Le lecteur d’écran reste à vérifier ; aucun outil officiel enseignant n’est fourni aux étudiants. La présence et le contenu d’AGENTS.md sont contrôlés ; sa découverte et son application dans une nouvelle session restent à vérifier. La vérification en ligne ci-dessus remplace la précédente limite concernant l’URL publiée.

## Palette visuelle et couleurs en mode nuit

Version 0.4.0 : [attendus, avant/après, commandes et limites](colors-2026-12-12.md). Les anciens résultats et captures ci-dessus concernent leurs versions historiques.

Le site publié au commit `254c448` a réussi 25 scénarios jeu/API, 8 contrôles couleur/ergonomie et 5 contrôles PWA. La suite navigateur locale et 6 contrôles PWA locaux ont également réussi. Le moteur reste inchangé. Le 12 décembre 2026, l’auteur confirme sur son Samsung Galaxy physique, en version 0.4.0 et en mode nuit, que le jaune et l’orange s’affichent correctement et que la sélection est plus confortable. Ce retour manuel est distinct des simulations et ne constitue pas un nouveau test du camarade.

## Ateliers 7 et 8 : testeur autonome

Le dossier [testeur](../testeur/README.md) forme un projet Node.js autonome, sans import du moteur du jeu. Les attentes API reposent sur le contrat 0.2 et sur un oracle indépendant par fréquences. Les parcours UI utilisent les commandes visibles ; les secrets déterministes sont préparés par l’API, sans remplacement du hasard ni du moteur. Un parcours normal sans API complète ces essais.

Le [rapport daté par URL](../testeur/rapports/code-secret-2026-12-12-v1-0-1/rapport.html) présente les contrôles prévus, lancés, réussis, en écart et non vérifiés, avec les étapes et les preuves. La suite commune pourra être rejouée sur l’URL d’un camarade sans vérifier ses noms de fichiers ni lui imposer le DOM de ce jeu. L’adaptateur UI reste spécifique à Code secret 0.4.0.

Exécution finale du 12 décembre 2026 : **24 contrôles API et 13 parcours UI réussis**, 37 lancés sur 37 prévus, aucun écart ni non-vérifié ; 2592 comparaisons de scores et 79 captures. Les cinq autocontrôles du testeur ont réussi, également depuis une copie isolée. Les empreintes des douze ressources du jeu sont inchangées. Les métadonnées du rapport indiquent les versions, horaires UTC et l’empreinte du testeur.

Pour les commandes, l’explication des séries et le calcul des attendus, consulter le README du testeur. Aucun outil officiel enseignant n’est nécessaire ni fourni pour ces vérifications.

## Tests API croisés du 12 décembre 2026

Même suite 1.0.1, même empreinte et mêmes 24 contrôles sur les deux jeux : **Code secret 24 réussis ; Chromatique 23 réussis et un écart A12 ; aucun non-vérifié**. Les deux jeux réussissent T01–T09 et les 2592 comparaisons de scores. La sonde complémentaire confirme le `TypeError` de Chromatique avec un tableau à itérateur personnalisé ; le tableau ordinaire et le refus d’une couleur invalide avec `some` remplacé réussissent sur les deux URL.

[Comparaison, rapports distincts, capture et reproduction](../testeur/rapports/croises-api-2026-12-12.md). Les sources du testeur et des jeux sont inchangées. Les résultats de cette suite API restent distincts du [retour personnel de l’auteur](../README.md#retour-personnel-après-essai-de-chromatique) et ne constituent pas un test de l’interface de Chromatique.
