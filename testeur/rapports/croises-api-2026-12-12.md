# Essais croisés de l’API — 12 décembre 2026

Les deux jeux ont été testés avec **les mêmes sources du testeur 1.0.1, les mêmes 24 contrôles et le même oracle**, sans adapter les attentes au résultat de l’un des jeux.

Empreinte SHA-256 du testeur : `e3e7f72787c3af45494687706f9f85e58e056bdcadf90001800d588acbad2e30`. Environnement commun : Windows, Node.js 24.22.3, Chrome 158.0.8127.109, Playwright 1.62.1, contextes neufs et service workers bloqués. Suite exécutée : `api` uniquement. Les dossiers de sortie et la métadonnée de version déclarée de l’auteur ne changent pas les contrôles.

| Jeu | Prévus | Lancés | Réussis | Écarts | Non vérifiés |
| --- | ---: | ---: | ---: | ---: | ---: |
| [Code secret de l’auteur](https://blackcat98simo.github.io/code-secret/) | 24 | 24 | 24 | 0 | 0 |
| [Chromatique du camarade](https://dycms.github.io/chromatique/) | 24 | 24 | 23 | 1 | 0 |

Rapports distincts, avec actions, attendus et obtenus :

- [Code secret — rapport HTML](https://blackcat98simo.github.io/code-secret/testeur/rapports/auteur-api-croise-2026-12-12-v1-0-1/rapport.html), [données JSON](auteur-api-croise-2026-12-12-v1-0-1/rapport.json).
- [Chromatique — rapport HTML](https://blackcat98simo.github.io/code-secret/testeur/rapports/chromatique-api-croise-2026-12-12-v1-0-1/rapport.html), [données JSON](chromatique-api-croise-2026-12-12-v1-0-1/rapport.json).

Code secret affiche **v0.4.0 · PWA**. La version **v1.2.1** de Chromatique est visible dans la capture A12 ; sa version n’a pas été renseignée comme métadonnée déclarée dans la commande ni relevée automatiquement par le testeur. Les horaires UTC exacts figurent dans chaque rapport.

## Ce qui est confirmé

Les deux jeux réussissent **T01–T09**, les contrôles de configuration et d’état initial, les refus usuels et leurs priorités, les copies et getters, les six couleurs avec répétitions, les redémarrages, les fins de partie et le rechargement. Les deux séries A11 réussissent sur chaque jeu : **2592 comparaisons de scores par jeu**, soit toutes les propositions pour chacun de deux secrets fixés. Il ne s’agit pas d’une exhaustivité de tous les couples secret/proposition ni de toutes les séquences de jeu.

## Écart A12 observé sur Chromatique

Ce contrôle supplémentaire de robustesse porte sur un tableau qui possède toujours les quatre valeurs indexées **rouge–rouge–bleu–vert**, mais dont l’itérateur a été remplacé pour ne produire que `violet`. Il est distinct des neuf exemples officiels T01–T09.

**Action :** démarrer avec ce tableau comme secret, puis soumettre ce même tableau. **Attendu :** les quatre valeurs indexées sont conservées ; la promesse de proposition se résout avec `won`, **4 bien placées / 0 mal placée**, un essai et une ligne d’historique.

**Obtenu sur Chromatique :** le démarrage se résout, puis la proposition rejette avec **`TypeError: Il faut quatre couleurs autorisées.`** L’état reste `playing`, avec zéro essai et un historique vide. Le même cas réussit sur Code secret. [Capture conservée au moment du constat](chromatique-api-croise-2026-12-12-v1-0-1/preuves/A12-interruption.png). La capture montre l’écran ; le message d’exception et la réponse API sont documentés dans le rapport et le diagnostic.

Pour reproduire dans la console du jeu ouvert avec **`?test=1`** :

```js
(async () => {
  const api = window.codeSecretTest;
  const code = ['rouge', 'rouge', 'bleu', 'vert'];
  code[Symbol.iterator] = function* () { yield 'violet'; };
  await api.startGame({ secret: code });
  try {
    console.log(await api.submitGuess(code));
  } catch (error) {
    console.log(error.name, error.message, api.getState());
  }
})();
```

## Sonde complémentaire, sans changement de la suite

Dans A12, l’exception interrompt la vérification groupée avant son second sous-cas. Une **sonde distincte** a donc rejoué séparément, sur les deux URL :

| Cas isolé | Code secret | Chromatique |
| --- | --- | --- |
| Tableau ordinaire rouge–rouge–bleu–vert, secret et proposition identiques | Réussi : victoire 4/0 | Réussi : victoire 4/0 |
| Même tableau avec l’itérateur remplacé | Réussi : victoire 4/0 | Écart : `TypeError` |
| Proposition rouge–rouge–bleu–rose avec `some` remplacé par une fonction renvoyant `false` | Réussi : `invalid-color`, zéro essai | Réussi : `invalid-color`, zéro essai |

[Résultats détaillés de la sonde](diagnostic-a12-croise-2026-12-12.json). Elle confirme le premier constat et complète le second sous-cas ; elle ne change pas les totaux de la suite commune. Aucun fichier des deux jeux ni du testeur commun n’a été modifié pour obtenir ces résultats.

## Limites et suite de l’échange

Ce résultat décrit un cas d’appel programmatique à l’API, pas une erreur observée lors d’une sélection normale de couleurs dans l’interface. La suite UI spécifique de Code secret n’a pas été utilisée sur Chromatique. Les essais ne valent ni une note ni une décision de validation de l’enseignant.

Le rapport du camarade est prêt à être partagé et discuté par l’auteur. Son [retour personnel dans le README](../../README.md#retour-personnel-après-essai-de-chromatique) souligne les trois modes de jeu et signale des couleurs mal représentées en mode nuit. Les observations automatiques ci-dessus constituent une trace technique distincte de cet avis.
