# Installation et vérification PWA — version 0.3.0

Ce bilan conserve les vérifications initiales de la version 0.3.0. La version courante 0.4.0 ajoute une [palette visuelle et une protection des couleurs](colors-2026-12-12.md). L’auteur rapporte une installation et une utilisation sur Samsung Galaxy et confirme, le 12 décembre 2026, que le jaune et l’orange s’affichent correctement en mode nuit et que la sélection est plus confortable en version 0.4.0. Il confirme également l’ouverture réussie du jeu sur ce téléphone réel en mode avion.

[Retour au README](../README.md)

Une PWA est une application web que certains navigateurs peuvent installer avec un nom et une icône. Code secret reste jouable depuis son lien, avec la même API 0.2 et les mêmes règles. Référence du cours : *Atelier 6 du 25 novembre 2026 — API, mobile et PWA*, édition 1.15, pages 11 à 18.

## Travail réalisé à partir des consignes

| Pages | Consigne | Réalisation et preuve |
| --- | --- | --- |
| 11 | Observer un parcours, corriger si nécessaire, vérifier le site publié | Test réel dans le navigateur interne de Codex à 375 px ; aucun problème reproduit. Résultat et capture dans le README. Les nouvelles fonctions PWA sont une évolution demandée, pas une correction de ce parcours. |
| 12–14 | Nom, icônes, manifeste, cache et limites | Manifeste relatif au sous-dossier du dépôt, icônes PNG 192/512 et maskable, icône iOS 180, service worker et version 0.3.0. |
| 15–17 | Préparer l’installation, fermer et rouvrir, tester le hors-ligne | Critères d’installation Chrome sans erreur ; fermeture réelle d’un profil de test puis réouverture hors ligne réussie. L’installation système et l’ouverture depuis une icône physique restent à faire manuellement. |
| 16 | QR vers l’adresse publique et accompagnement à l’installation | [QR PNG](images/qr-code-secret.png), pointant vers https://blackcat98simo.github.io/code-secret/ sans paramètre de test ; aide « Installer le jeu » dans l’interface. |
| 18 | Rejouer le test API à secret connu et comparer l’écran | Secret R R B V et proposition R R R R : 2 bien, 0 mal, 1 essai, même résultat à l’écran, en ligne et hors ligne. |

Les bonus des pages 20–21 (reprise d’une partie et bouton de partage QR dans le jeu) ne sont pas implémentés. Le QR demandé page 16 est fourni dans le README et comme fichier, sans ajouter ce bouton de partage.

## Installer sur un appareil compatible

1. Ouvrir [le jeu publié](https://blackcat98simo.github.io/code-secret/) en ligne, directement ou en scannant le [QR code](images/qr-code-secret.png).
2. Sous les règles, ouvrir **Installer le jeu**. Le nom prévu est **Code secret**, avec une icône à quatre pions.
3. Si **Installer Code secret** apparaît, utiliser ce bouton. Sinon, passer par le menu du navigateur : sur Android, « Installer l’application » ou « Ajouter à l’écran d’accueil » ; sur iPhone/iPad, Partager puis « Sur l’écran d’accueil » (essayer Safari si l’option manque) ; sur ordinateur, installation depuis la barre d’adresse ou le menu de Chrome/Edge. Les intitulés et possibilités varient selon la plateforme.
4. Attendre l’indication que le jeu est prêt pour une réouverture hors connexion.
5. Ouvrir le jeu depuis sa nouvelle icône, choisir quatre couleurs et valider.
6. Fermer l’application, activer le mode avion et la rouvrir. Vérifier de nouveau commandes, indices et historique d’un nouvel essai. La partie précédente n’est pas conservée.

Les critères de manifeste et les mécanismes d’installation sont décrits dans la [documentation MDN](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable). La prise en charge du navigateur est une condition ; le contrôle automatisé Chrome ne prouve pas une installation sur tous les téléphones.

## Cache et mises à jour

Le service worker conserve uniquement onze ressources statiques du jeu. Il ne sauvegarde ni code secret, ni historique, ni donnée personnelle. Le HTML commun est utilisé hors ligne, mais les paramètres restent dans l’adresse : `?test=1` ouvre toujours une nouvelle situation `not-started`. Les autres chemins du dépôt et les ressources externes ne sont pas pris en charge par ce cache.

Une version installée continue à utiliser son ensemble cohérent de fichiers. Si une nouvelle version du service worker est prête, un bandeau propose **Actualiser le jeu** et prévient de la remise à zéro. L’activation attend ce clic. Seuls les anciens caches préfixés `code-secret-shell-` sont supprimés ; le test conserve un cache d’une autre application. Le navigateur peut supprimer ses données de site : une visite en ligne sera alors nécessaire pour préparer de nouveau le hors-ligne. [Mécanisme des service workers sur MDN](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API/Using_Service_Workers).

Pour une future modification d’un fichier précaché : incrémenter `CACHE_NAME` dans `sw.js`, actualiser la version visible et le manifeste de vérification, puis tester le passage de l’ancien au nouveau cache. Ne pas déplacer les tags historiques.

## Vérifications exécutées le 12 décembre 2026

Version testée : **0.3.0**, [commit 3cfdd703e2e682bb72db2b62f22b913af12a57d5](https://github.com/BlackCat98Simo/code-secret/commit/3cfdd703e2e682bb72db2b62f22b913af12a57d5). Windows, Chrome **158.0.8127.109**, Playwright, profils temporaires séparés des navigateurs personnels.

| Vérification | Attendu | Obtenu |
| --- | --- | --- |
| Installation technique | Manifeste reconnu, scope correct, icônes 192/512 et maskable | Conforme ; aucun critère d’installation Chrome en erreur |
| Aide à 375 px | Commandes d’installation accessibles sans débordement horizontal | Conforme |
| Hors-ligne après fermeture du navigateur | Même profil rouvert sans réseau, nouveau coup jouable | Conforme en local et sur GitHub Pages |
| API hors ligne | R R B V / R R R R : 2/0, 1 essai ; même écran ; rechargement `not-started` | Conforme en local et sur GitHub Pages |
| Mise à jour, serveur local de test | Attente sans modifier la partie, puis clic, nouvelle version et nettoyage ciblé du cache | Conforme ; mise à jour simulée, pas une installation système |
| Régression du jeu/API | Règles et état de l’écran inchangés | 25 tests du moteur, suite navigateur locale et 25 scénarios publiés réussis |
| Version réellement publiée | Toutes les ressources identiques au manifeste de vérification | 12/12 conformes au dépôt |

Preuves : [6 scénarios PWA locaux](pwa-local-2026-12-12.json), [5 scénarios PWA sur le site publié](pwa-pages-2026-12-12.json), [25 scénarios jeu/API publiés](pwa-api-pages-2026-12-12.json), [manifeste de version 0.3.0](deployment-manifest-pwa-0.3.0.json). Les rapports antérieurs de novembre et du réaudit API restent conservés. Aucun message 404 pour l’icône ni erreur JavaScript n’a été observé dans cette nouvelle suite distante.

Le QR est généré avec l’encodeur QR de ReportLab, avec marge blanche et contraste noir/blanc, à partir de l’URL publique exacte. Le décodeur natif n’est pas disponible dans le Chrome de test : le scan par une caméra de téléphone reste à effectuer, et n’est pas annoncé comme réussi.

### Reproduire

Depuis la racine, avec Chrome et le module Playwright disponibles (ou son chemin dans `PLAYWRIGHT_MODULE`) :

```sh
node tests/pwa.cjs
```

Cette commande démarre un serveur local temporaire sous `/code-secret/`, teste aussi une mise à jour simulée et écrit `docs/pwa-local-2026-12-12.json`. Les profils et captures de travail sont dans `tmp/`, ignoré par Git.

Pour viser le vrai site, en PowerShell :

```powershell
$env:BASE_URL = 'https://blackcat98simo.github.io/code-secret/'
$env:PWA_REPORT_PATH = 'docs/pwa-pages-2026-12-12.json'
node tests/pwa.cjs
$env:REPORT_PATH = 'docs/pwa-api-pages-2026-12-12.json'
node tests/published.cjs
Remove-Item Env:BASE_URL, Env:PWA_REPORT_PATH, Env:REPORT_PATH
```

Le test distant ne modifie pas le service worker publié pour simuler une autre version. Le test d’installation dans le système n’est pas automatisé. Pour éviter un ancien cache pendant les tests communs API, `tests/published.cjs` utilise un contexte neuf et bloque les service workers, comme le permet le contrat 0.2 ; le test PWA les autorise explicitement.

## À compléter par un essai manuel réel

- Scanner le QR, installer sur un téléphone ou un ordinateur compatible, lancer depuis l’icône, fermer puis rouvrir en mode avion.
- L’installation et l’ouverture en mode avion sur Samsung Galaxy sont désormais confirmées par l’auteur. Ce retour porte sur l’ouverture ; les commandes, les indices et l’historique d’un nouvel essai en mode avion sur ce téléphone restent à documenter.
- Noter le modèle réel, le navigateur, la version du jeu, l’affichage depuis l’icône et le résultat observé. Les preuves automatisées initiales ci-dessus n’utilisent aucun appareil physique ; l’essai Samsung rapporté ultérieurement est décrit dans le bilan lié en tête de page.
- Vérifier le lecteur d’écran et, si disponible, l’outil officiel du professeur. Le hors-ligne peut être perdu si le navigateur efface son cache ; il ne sauvegarde pas la partie.
