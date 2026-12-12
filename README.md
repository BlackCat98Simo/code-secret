# Code secret

J’ai réalisé avec Codex ce jeu solo de déduction pour l’atelier techno. Le but est de retrouver quatre couleurs en dix essais, en utilisant les indices de chaque proposition.

[Jouer sur GitHub Pages](https://blackcat98simo.github.io/code-secret/) · [Consulter mon dépôt](https://github.com/BlackCat98Simo/code-secret)

## État actuel

J’ai publié la version **0.4.0**, jouable en ligne et en local. Elle comprend l’historique, les commandes au clavier, l’**API de test 0.2** (des fonctions JavaScript pour piloter le jeu) et l’installation facultative en **PWA** (application web installable).

Je conserve la remise J1 sous le [tag `jalon-1`](https://github.com/BlackCat98Simo/code-secret/tree/jalon-1). Mon jeu ne sauvegarde pas la partie en cours et fonctionne sans compte, serveur applicatif ni service d’IA.

## Commencer

Aucune installation n’est nécessaire : ouvrir [le jeu publié](https://blackcat98simo.github.io/code-secret/) dans un navigateur récent. En local, télécharger le ZIP du dépôt, l’extraire et ouvrir [index.html](index.html), en gardant les fichiers ensemble.

1. Une partie démarre avec quatre positions vides et **Essai 1 / 10**.
2. Choisir les couleurs avec les six boutons. Pour corriger un choix, sélectionner sa position, puis une autre couleur.
3. Valider, lire les indices et ajuster la proposition. **Nouvelle partie** efface les essais. Au clavier : Tab pour parcourir les commandes, Entrée ou Espace pour les activer.

Mon jeu utilise **rouge, bleu, vert, jaune, orange et violet**, avec répétitions. Chaque pion compte une seule fois : les bien placés d’abord, puis les mal placés parmi les occurrences restantes. Les indices ne désignent aucune position. Quatre bien placées donnent la victoire, même au dixième essai ; sinon, dix essais valides donnent la défaite. Les propositions sont ensuite bloquées et le code reste caché.

Pour l’installation sur téléphone, l’aide **Installer le jeu**, sous les règles, complète mon [guide PWA](docs/pwa.md). Mon [QR code](docs/images/qr-code-secret.png) ouvre l’adresse publique.

## Exemple d’utilisation

- **Action :** commencer une partie, choisir trois couleurs, puis valider.
- **Attendu :** un refus compréhensible, sans essai consommé. Compléter la quatrième couleur et valider doit ajouter une ligne à l’historique, avec les indices et **9 essais restants**.

## Vérifier

Depuis la racine du dépôt, avec Node.js disponible, j’utilise :

```sh
node --test tests/game.test.cjs tests/score-regression.cjs
```

J’ai fait vérifier le projet avec Codex. Mes rapports du **12 décembre 2026** consignent les résultats suivants :

| Contrôle | Résultat conservé | Preuves |
| --- | --- | --- |
| Moteur | 25 tests réussis | [Vérifications et versions testées](docs/verification.md) |
| Mon jeu 0.4.0 publié | 24 contrôles API et 13 parcours d’interface réussis | [Rapport avec captures](https://blackcat98simo.github.io/code-secret/testeur/rapports/code-secret-2026-12-12-v1-0-1/rapport.html) |
| API croisées, même testeur 1.0.1 | Mon jeu : 24/24 ; Chromatique : 23/24, un écart A12 | [Comparaison et diagnostic](testeur/rapports/croises-api-2026-12-12.md) |

Les essais navigateur ont utilisé Chrome 158 sur Windows, avec clavier et largeurs mobiles simulées. Le testeur effectue **2592 comparaisons de scores sur deux secrets fixés** ; cela ne prouve pas l’absence de tout défaut.

J’ai fait corriger un double comptage : pour le secret rouge–rouge–bleu–vert et quatre rouges proposés, j’attends **2 bien / 0 mal**. Le prototype donnait **2 / 2**, puis le même essai a donné **2 / 0** après correction. Je conserve les [preuves avant/après](docs/verification.md#correction-du-comptage-des-répétitions).

Le [mode API `?test=1`](https://blackcat98simo.github.io/code-secret/?test=1) et ses appels sont expliqués dans le [guide API](docs/api.md). Je conserve les anciens résultats et les captures, dont celle à 375 px, dans l’[historique détaillé](docs/historique-verifications.md).

## Mes choix avec Codex et mes retours d’essai

J’ai retenu une API utilisant **le même moteur et la même partie que les boutons**. Codex m’a aidé à l’implémenter et à construire les tests.

J’ai fait essayer mon jeu à un camarade. Il trouvait les listes de noms peu ergonomiques, car les couleurs des options n’étaient pas visibles. Avec Codex, je les ai remplacées par six boutons associant **couleur, nom et lettre**, avec quatre positions modifiables.

Sur mon **Samsung Galaxy réel**, j’ai confirmé l’installation et l’ouverture en **mode avion**. Après la correction 0.4.0, le jaune et l’orange s’affichent correctement en **mode nuit** et la sélection est plus confortable. Mon [bilan mobile](docs/colors-2026-12-12.md) conserve les détails.

### Retour personnel après essai de Chromatique

J’ai trouvé intéressant de comparer [Chromatique](https://dycms.github.io/chromatique/) à mon jeu : malgré leur similitude, il propose notamment **trois modes de jeu**. Le seul problème remarqué pendant mon essai concerne certaines couleurs mal représentées en mode nuit, comme auparavant sur mon propre jeu sur téléphone. Je suggère donc de préserver la fidélité des couleurs dans ce mode.

## Se repérer

| Fichier ou dossier | Rôle |
| --- | --- |
| [index.html](index.html), [style.css](style.css) | Page et présentation |
| [game.js](game.js), [app.js](app.js) | Règles, interface et API |
| [manifest.webmanifest](manifest.webmanifest), [pwa.js](pwa.js), [sw.js](sw.js) | Installation et cache hors ligne |
| [tests/](tests/), [testeur/](testeur/README.md) | Tests du moteur et projet autonome des ateliers 7 et 8 |
| [docs/](docs/), [AGENTS.md](AGENTS.md) | Preuves détaillées et consignes pour travailler sur le projet |

Mes références sont les PDF du cours *Projet — Code secret en couleurs*, édition 2.2, annexe **code-couleurs-1.0**, et *API commune de test*, contrat **0.2**, édition Google 1.5. Ils ne sont pas inclus dans le dépôt.

## Aide et reprise

Je maintiens ce projet individuel sous **BlackCat98Simo**. Pour signaler un problème, [ouvrir une issue](https://github.com/BlackCat98Simo/code-secret/issues) avec les étapes, l’attendu, l’obtenu et la version utilisée.

Pour J2, je dois encore partager et discuter le rapport avec mon camarade, déposer mon prompt de test sur Cyberlearn, préparer le tag `final` et remettre les liens et ma capsule individuelle de **4 à 5 minutes**. Les rapports, captures et corrections sont déjà reliés ci-dessus.
