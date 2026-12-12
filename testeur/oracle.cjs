'use strict';
// Oracle indépendant : intersection des fréquences moins les positions exactes.
// Aucun import du moteur, aucun résultat attendu calculé par l'application.
const colors = ['rouge', 'bleu', 'vert', 'jaune', 'orange', 'violet'];
function score(secret, guess) {
  const wellPlaced = secret.reduce((n, c, i) => n + Number(c === guess[i]), 0);
  const shared = colors.reduce((n, c) => n + Math.min(secret.filter(x => x === c).length, guess.filter(x => x === c).length), 0);
  return { wellPlaced, misplaced: shared - wellPlaced };
}
const initial = () => ({ status: 'not-started', attempts: 0, history: [], lastGuess: null, lastResult: null, lastError: null });
const playing = () => ({ ...initial(), status: 'playing' });
function common(s) {
  // Le contrat autorise des propriétés supplémentaires ; on ne dépend que des champs communs.
  return { status: s.status, attempts: s.attempts, history: s.history.map(r => ({ guess: r.guess, result: { wellPlaced: r.result.wellPlaced, misplaced: r.result.misplaced } })), lastGuess: s.lastGuess, lastResult: s.lastResult === null ? null : { wellPlaced: s.lastResult.wellPlaced, misplaced: s.lastResult.misplaced }, lastError: s.lastError === null ? null : { code: s.lastError.code, message: s.lastError.message } };
}
function allCodes() {
  return Array.from({ length: 1296 }, (_, n) => [216, 36, 6, 1].map(d => colors[Math.floor(n / d) % 6]));
}
const standard = ['rouge', 'bleu', 'vert', 'jaune'];
const repeated = ['rouge', 'rouge', 'bleu', 'vert'];
const examples = [
  [standard, ['rouge', 'vert', 'bleu', 'orange'], 1, 2],
  [standard, ['orange', 'violet', 'rouge', 'bleu'], 0, 2],
  [standard, ['bleu', 'rouge', 'jaune', 'vert'], 0, 4],
  [standard, ['rouge', 'bleu', 'jaune', 'vert'], 2, 2],
  [standard, standard, 4, 0], [repeated, Array(4).fill('rouge'), 2, 0],
  [repeated, ['rouge', 'bleu', 'rouge', 'vert'], 2, 2], [repeated, repeated, 4, 0],
  [repeated, ['rouge', 'bleu', 'rouge', 'rouge'], 1, 2]
];
module.exports = { colors, score, initial, playing, common, allCodes, examples, standard, repeated };
