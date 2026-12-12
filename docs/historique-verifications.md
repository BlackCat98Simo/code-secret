# Historique détaillé des vérifications

[Retour au README](../README.md)

Je conserve ici les relevés détaillés et les captures auparavant présents dans le README. Chaque résultat garde sa date, sa version et son environnement ; il ne constitue pas une nouvelle exécution. Le README présente désormais la synthèse et les étapes pour commencer.

## Vérifier

Depuis la racine du dossier, avec **Node.js** disponible, exécutez :

```sh
node --test tests/game.test.cjs tests/score-regression.cjs
```

Le 20 novembre 2026, **23 tests automatisés réussis**, dont les neuf exemples du contrat, les erreurs et les fins de partie. Les tests du navigateur vérifient aussi la synchronisation de l’API avec l’écran. [Attendus, résultats, environnement et preuves](verification.md).

### Réaudit du contrat API 0.2 du 12 décembre 2026

L’API était déjà présente avec **le même moteur et la même partie que l’interface**. Le réaudit a intégré au site une correction déjà disponible en local : lire les quatre couleurs indexées sans dépendre d’un itérateur ou d’un `some` remplacés sur les paramètres reçus. Les deux défauts ont été reproduits avant correction sur l’ancien site, puis les mêmes cas ont réussi après déploiement.

Résultats du **12 décembre 2026** : **25 tests du moteur réussis**, suite navigateur locale réussie et **25 scénarios en ligne réussis**, avec Chrome **158.0.8127.109** sur Windows. T01–T09, erreurs et priorités, copies, promesses, même état entre écran et API, victoire au dixième essai, défaite et redémarrages sont vérifiés. [Bilan de conformité, plan réalisé, preuves avant/après et limites](api-audit-2026-12-12.md) ; [rapport distant détaillé](api-audit-2026-12-12-pages.json).

### Essai manuel en simulation mobile du 12 décembre 2026

L’auteur du projet a testé le jeu publié dans le navigateur **Ecosia**, avec les formats simulés **« Samsung Galaxy 55 »** (nom communiqué), **iPhone SE** et **iPad mini**. Parcours effectué : sélectionner quatre couleurs, puis valider la proposition.

**Attendu :** boutons utilisables, indices lisibles et proposition consultable dans l’historique. **Observé et rapporté par l’auteur :** les boutons, les indices et l’historique fonctionnent correctement dans les trois formats ; aucun problème constaté. Il s’agit d’un test manuel par simulation dans le navigateur, et non d’un essai sur ces appareils physiques. La version d’Ecosia et les dimensions exactes des profils ne sont pas précisées dans ce relevé.

### Essai dans le navigateur interne de Codex à 375 px

Le **12 décembre 2026**, sur le jeu publié en version **0.2.0**, Codex a utilisé une fenêtre de **375 × 812 px**, sélectionné **rouge, bleu, vert, jaune**, puis validé une proposition. Attendu : proposition acceptée, commandes accessibles, indices et historique concordants. Observé : **Essai 2 / 10**, **9 essais restants**, **1 couleur bien placée et 1 mal placée**, et la même proposition avec les mêmes indices dans l’historique. Aucun débordement horizontal ni problème de commande constaté sur ce parcours ; aucune correction de mise en page nécessaire.

Cette capture conserve le résultat observé avant l’ajout de la PWA ; elle illustre une simulation, pas un essai sur téléphone physique.

![Une proposition validée à 375 px dans le navigateur interne de Codex](images/test-mobile-375-2026-12-12.jpg)

### PWA et test API de l’atelier 6 — 12 décembre 2026

Version publiée **0.3.0**, [commit 3cfdd70](https://github.com/BlackCat98Simo/code-secret/commit/3cfdd703e2e682bb72db2b62f22b913af12a57d5). **6 contrôles PWA locaux** et **5 contrôles PWA sur GitHub Pages réussis** dans Chrome **158.0.8127.109**, dont la fermeture du navigateur puis la réouverture hors ligne avec le même profil. Le test de mise à jour du cache a réussi sur le serveur local de test : la partie reste intacte avant le clic, puis le nouveau cache est activé et l’ancien supprimé. Les **25 tests du moteur**, la suite navigateur locale et les **25 scénarios jeu/API en ligne** ont aussi réussi. Les **12 ressources** de l’application publiée correspondent au manifeste de vérification.

Test demandé page 18 : secret **rouge–rouge–bleu–vert**, proposition API **rouge–rouge–rouge–rouge** ; attendu et obtenu **2 bien placées, 0 mal placée, 1 essai utilisé**. L’écran affiche le même coup, les mêmes indices, **Essai 2 / 10** et **9 restants**. Ce cas a aussi réussi hors connexion. [Détail des consignes, résultats, preuves et étapes manuelles restantes](pwa.md).

### Retour d’un camarade et essai sur Samsung Galaxy — 12 décembre 2026

L’auteur a fait tester le jeu à un camarade de classe. Son retour : **la sélection est peu ergonomique, car les listes déroulantes affichent seulement les noms, sans montrer la couleur des options**. En réponse, la version **0.4.0** remplace les listes par **six boutons avec un pion coloré, son nom et sa lettre**. Le remplissage avance vers les positions vides ; toucher une des quatre positions permet de la corriger. Les commandes restent utilisables au clavier et mesurent au moins 44 px sur le parcours mobile contrôlé.

L’installation et l’utilisation sur un **Samsung Galaxy physique** sont rapportées par l’auteur. En mode nuit, il a observé un jaune devenu marron et un orange devenu rouge. Les pions sont désormais dessinés dans un canvas, avec des teintes explicites et un orange plus vif ; la page demande également au navigateur de conserver son thème clair pour éviter une recoloration automatique. Cette protection concerne la palette, la proposition et l’historique.

**Vérifications locales de la version 0.4.0 :** suite interface/API réussie, sélection tactile simulée, correction d’une position, saisie incomplète refusée sans essai, victoire et historique concordants. Les pixels jaunes et orange restent identiques en thème clair, sombre et avec l’assombrissement automatique de Chrome. Aucun débordement à 320/375/390/720 px. [Rapport couleur et ergonomie](colors-local-2026-12-12.json).

**Sur GitHub Pages**, la version du [commit 254c448](https://github.com/BlackCat98Simo/code-secret/commit/254c44815b0abc470e88cc07074fc5f3f5136659) a réussi les **25 scénarios jeu/API**, les **8 contrôles couleur/ergonomie** et les **5 contrôles PWA**. Les 12 ressources correspondent au manifeste, sans erreur JavaScript ni requête échouée. [Rapports et procédure](colors-2026-12-12.md#contrôle-de-la-version-publiée).

**Confirmation sur téléphone réel — 12 décembre 2026 :** l’auteur a testé la version **0.4.0** sur son **Samsung Galaxy**, en **mode nuit**. Attendu : jaune et orange reconnaissables, sélection des couleurs plus confortable. **Observé et rapporté par l’auteur : le jaune et l’orange s’affichent correctement, même en mode nuit, et la nouvelle sélection est plus commode.** Ce test manuel sur appareil physique complète les simulations Chrome ; le modèle exact, le navigateur et sa version ne sont pas précisés. Il ne constitue pas un nouveau retour du camarade. [Attendus et preuves avant/après](colors-2026-12-12.md).

![Sélecteur visuel et historique à 375 px, version 0.4.0](images/colors-after-375.png)

### Vérification initiale sur GitHub Pages du 20 novembre 2026

Le **20 novembre 2026**, **24 scénarios automatisés réussis, aucun échec**, sur [le site publié](https://blackcat98simo.github.io/code-secret/), avec Chrome **157.0.8103.79** sur Windows, piloté par Playwright dans un contexte neuf, sans cache préalable et avec les service workers bloqués. Version **0.2.0**, publication correspondant au [commit 5513df4](https://github.com/BlackCat98Simo/code-secret/commit/5513df463a1fddce4b487c6df2ecb7029119d561) ; les quatre fichiers du jeu sont identiques à ceux du tag `jalon-1`.

| Contrôle en ligne | Attendu | Obtenu |
| --- | --- | --- |
| Fichiers HTML, CSS et JavaScript | HTTP 200 et contenu identique au dépôt | 4/4 conformes |
| Jeu visible et clavier | Trois couleurs refusées sans essai ; quatre acceptées ; historique et redémarrage utilisables | Réussi |
| API 0.2 et T01–T09 | API seulement avec `?test=1`, configuration exacte, indices officiels et même partie que l’écran | Réussi |
| Erreurs et copies | Priorités respectées, refus sans essai, démarrage invalide sans mutation, copies indépendantes | Réussi : 14 saisies et 12 démarrages invalides contrôlés |
| Cycle de vie | Victoire au 10e, défaite à 10, blocage après fin, remise à zéro | Réussi |
| Affichage étroit | Historique de dix essais sans débordement horizontal à 320/390/720 px | Réussi en simulation |

La comparaison porte aussi sur chaque proposition, ses indices et le compteur affiché. Aucune erreur JavaScript d’exécution ni erreur de chargement des ressources du jeu observée. Un message de console concerne uniquement l’icône `favicon.ico` absente (404), sans effet observé sur le jeu ou l’API. [Rapport détaillé avec attendus/obtenus](tests-pages.json) et [procédure reproductible](verification.md#vérification-sur-github-pages).

Correction documentée : pour le secret rouge–rouge–bleu–vert et quatre rouges proposés, attendu **2 bien / 0 mal** ; le prototype donnait **2 / 2**, le moteur corrigé donne **2 / 0**. Les preuves avant/après et le cas reproductible sont conservés dans le guide de vérification.

### Ateliers 7 et 8 : testeur autonome

Le [projet testeur](../testeur/README.md) est indépendant du moteur et peut être copié seul dans un autre dossier. Sa suite API commune se lance sur une URL ; son adaptateur d’interface pilote les commandes visibles de ce jeu avec Playwright. Le [rapport consultable avec captures et données JSON](https://blackcat98simo.github.io/code-secret/testeur/rapports/code-secret-2026-12-12-v1-0-1/rapport.html) conserve l’attendu, l’obtenu et les limites de chaque parcours.

Le **12 décembre 2026**, sur la version publiée **0.4.0**, **24 contrôles API et 13 parcours UI réussis**, aucun écart ni contrôle non vérifié. Les tests API comprennent **2592 comparaisons de scores** sur deux secrets fixés. Les parcours UI conservent **79 captures**, dont les victoires au premier/dixième essai, la défaite au dixième et l’historique complet à 320/390/720 px ; le toucher est simulé à 375 px. Environnement : Windows, Chrome 158.0.8127.109, Playwright 1.62.1. Les **5 autocontrôles du testeur** ont aussi réussi, y compris après copie du projet dans un dossier isolé. Les fichiers du jeu restent inchangés.

Les **tests API croisés du 12 décembre 2026** ont utilisé la même suite 1.0.1 sur les deux URL : **Code secret, 24/24 réussis ; [Chromatique du camarade](https://dycms.github.io/chromatique/), 23/24 réussis, un écart A12, aucun contrôle non vérifié**. Les neuf exemples officiels et les 2592 comparaisons de scores réussissent sur chaque jeu. L’écart reproduit concerne un tableau à itérateur personnalisé, qui provoque un `TypeError` sur Chromatique. [Comparaison, deux rapports et diagnostic reproductible](../testeur/rapports/croises-api-2026-12-12.md).

Restent à effectuer par l’auteur : partager et discuter le rapport avec le camarade, partager sur Cyberlearn le prompt réellement envoyé et présenter un résultat et une limite du testeur. Les bonus de mutation sont exclus.

### Retour personnel après essai de Chromatique

J’ai essayé [Chromatique, le jeu de mon camarade](https://dycms.github.io/chromatique/). J’ai trouvé intéressant de constater que, malgré la similitude de nos deux jeux, plusieurs choix étaient différents, notamment la présence de **trois modes de jeu**. Le seul problème que j’ai remarqué concerne l’affichage de certaines couleurs en **mode nuit**, qui ne correspondaient pas aux teintes attendues. J’avais rencontré un problème comparable sur mon propre jeu en l’ouvrant sur mon téléphone. Un point à améliorer serait donc de préserver la fidélité des couleurs en mode nuit.
