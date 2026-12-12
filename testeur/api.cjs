'use strict';
const assert = require('node:assert/strict');
const { colors, score, common, initial, playing, allCodes, examples, standard, repeated } = require('./oracle.cjs');
function stateShape(s) {
  assert.ok(['not-started', 'playing', 'won', 'lost'].includes(s.status));
  assert.ok(Number.isInteger(s.attempts) && s.attempts >= 0 && s.attempts <= 10);
  assert.equal(s.attempts, s.history.length);
  assert.equal(Object.hasOwn(s, 'secret') || Object.hasOwn(s, 'solution'), false);
  for (const row of s.history) {
    assert.equal(row.guess.length, 4); assert.ok(row.guess.every(c => colors.includes(c)));
    assert.ok(Number.isInteger(row.result.wellPlaced) && Number.isInteger(row.result.misplaced));
    assert.ok(row.result.wellPlaced >= 0 && row.result.misplaced >= 0 && row.result.wellPlaced + row.result.misplaced <= 4);
  }
  const normalized = common(s), last = normalized.history.at(-1);
  assert.deepEqual(normalized.lastGuess, last?.guess || null); assert.deepEqual(normalized.lastResult, last?.result || null);
  if (s.lastError !== null) { assert.equal(typeof s.lastError.code, 'string'); assert.ok(typeof s.lastError.message === 'string' && s.lastError.message.trim()); }
  assert.doesNotThrow(() => JSON.stringify(s), 'État sérialisable');
  assert.deepEqual(JSON.parse(JSON.stringify(normalized)), normalized, 'Champs communs sérialisables sans perte');
}
async function start(f, secret = repeated) {
  await f.open(); const s = await f.call('startGame', { secret });
  stateShape(s); assert.deepEqual(common(s), playing()); return s;
}
async function read(f) { const s = await f.page.evaluate(() => window.codeSecretTest.getState()); stateShape(s); return s; }
function register(add) {
  const api = (id, title, expected, run, oracle = 'Contrat API 0.2 : champs communs et transitions prescrites, sans sélecteur propre au jeu.') => add(id, title, expected, oracle, run);
  api('A01', 'Exposition conditionnelle', 'Objet absent sans test=1 et avec test=0 ; présent avec test=1, autres paramètres conservés.', async f => {
    await f.open(false); assert.equal(await f.page.evaluate(() => 'codeSecretTest' in window), false);
    const u = new URL(f.url); u.searchParams.set('test', '0'); await f.page.goto(u.href);
    assert.equal(await f.page.evaluate(() => 'codeSecretTest' in window), false);
    u.searchParams.set('test', '1'); u.searchParams.set('atelier', 'verification'); await f.page.goto(u.href);
    await f.page.waitForFunction(() => window.codeSecretTest); assert.equal(new URL(f.page.url()).searchParams.get('atelier'), 'verification');
    f.note('Charger les trois modes', { sansParametre: 'absent', test0: 'absent', test1: 'présent', autresParametres: 'conservés' });
  });
  api('A02', 'État initial et refus avant démarrage', 'not-started, 0 essai, champs last nuls ; null refusé avec game-not-started, seule lastError change.', async f => {
    await f.open(); const before = await read(f); assert.deepEqual(common(before), initial());
    const s = await f.call('submitGuess', null); stateShape(s); assert.equal(s.lastError.code, 'game-not-started'); assert.deepEqual({ ...common(s), lastError: null }, initial());
    f.note('submitGuess(null) avant startGame', s);
  });
  api('A03', 'Configuration et lectures synchrones', 'Version 0.2, palette exacte, quatre positions, dix essais, répétitions ; copies indépendantes.', async f => {
    await f.open();
    const r = await f.page.evaluate(() => {
      const api = codeSecretTest, config = api.getConfig(), state = api.getState();
      if (config instanceof Promise || state instanceof Promise) throw Error('CONTRAT : getter asynchrone');
      const original = JSON.parse(JSON.stringify(config)); config.colors.fill('altéré');
      return { version: api.version, original, after: api.getConfig() };
    });
    assert.equal(r.version, '0.2');
    const expected = { apiVersion: '0.2', rulesVersion: 'code-couleurs-1.0', secretLength: 4, maxAttempts: 10, allowDuplicates: true, colors };
    for (const k of Object.keys(expected)) assert.deepEqual(r.original[k], expected[k]);
    for (const k of Object.keys(expected)) assert.deepEqual(r.after[k], expected[k]);
    f.note('Lire puis modifier la copie de configuration', r);
  });
  examples.forEach(([secret, guess, wellPlaced, misplaced], i) => api(`T${String(i + 1).padStart(2, '0')}`, 'Exemple officiel du contrat', `${wellPlaced} bien / ${misplaced} mal ; un essai, historique et état exacts.`, async f => {
    await start(f, secret); const s = await f.call('submitGuess', guess); stateShape(s);
    const result = { wellPlaced, misplaced };
    assert.deepEqual(common(s), { status: wellPlaced === 4 ? 'won' : 'playing', attempts: 1, history: [{ guess, result }], lastGuess: guess, lastResult: result, lastError: null });
    assert.deepEqual(common(await read(f)), common(s)); f.note('Imposer le secret puis proposer', { secret, guess, expected: result, obtained: s });
  }, 'Valeurs fixes T01–T09 du tableau officiel, indépendantes du programme testé.'));
  api('A04', 'Refus et priorités de submitGuess', '16 saisies invalides : priorité type, longueur, couleur ; aucun coup consommé ; une saisie valide efface lastError.', async f => {
    await start(f); const base = await f.call('submitGuess', ['rouge', 'rouge', 'rouge', 'rouge']);
    const rows = await f.page.evaluate(async () => {
      const cases = [[null, 'invalid-type'], ['rouge', 'invalid-type'], [undefined, 'invalid-type'], [new Array(3), 'invalid-type'], [['rouge', null], 'invalid-type'], [['rouge', 1, 'vert', 'jaune'], 'invalid-type'], [[], 'invalid-length'], [['rose'], 'invalid-length'], [['rouge'], 'invalid-length'], [Array(5).fill('rouge'), 'invalid-length'], ...['Violet', 'violet ', 'purple', '#ff0000', '', 'rose'].map(c => [['rouge', 'bleu', 'vert', c], 'invalid-color'])];
      const out = [];
      for (let i = 0; i < cases.length; i++) { const [guess, expected] = cases[i]; const p = codeSecretTest.submitGuess(guess); if (!(p instanceof Promise)) throw Error('CONTRAT : Promise manquante'); out.push({ input: i, expected, state: await p }); }
      return out;
    });
    for (const row of rows) { stateShape(row.state); assert.equal(row.state.lastError.code, row.expected); assert.deepEqual({ ...common(row.state), lastError: null }, common(base)); }
    const valid = await f.call('submitGuess', Array(4).fill('violet')); assert.equal(valid.lastError, null); assert.equal(valid.attempts, 2);
    f.note('Essayer les types, tailles et noms invalides', rows); f.note('Proposer quatre violets après refus', valid);
  });
  api('A05', 'Démarrages invalides atomiques', 'Options d’abord, puis type/longueur/couleur ; Error codée rejetée, état complet et lastError préservés.', async f => {
    await start(f); await f.call('submitGuess', ['rouge']);
    const before = await read(f);
    const rows = await f.page.evaluate(async () => {
      const cases = [[null, 'invalid-options'], [[], 'invalid-options'], [false, 'invalid-options'], ['x', 'invalid-options'], [new Date(), 'invalid-options'], [{ extra: true, secret: null }, 'invalid-options'], [{ secret: undefined }, 'invalid-type'], [{ secret: null }, 'invalid-type'], [{ secret: new Array(4) }, 'invalid-type'], [{ secret: ['rouge', null] }, 'invalid-type'], [{ secret: ['rose'] }, 'invalid-length'], [{ secret: ['rouge', 'bleu', 'vert', 'Violet'] }, 'invalid-color']];
      const rows = [];
      for (let i = 0; i < cases.length; i++) {
        const [options, expected] = cases[i]; let error = null;
        try { const p = codeSecretTest.startGame(options); if (!(p instanceof Promise)) throw Error('CONTRAT : Promise manquante'); await p; }
        catch (e) { error = { isError: e instanceof Error, code: e.code, message: e.message }; }
        rows.push({ input: i, expected, error, state: codeSecretTest.getState() });
      } return rows;
    });
    for (const row of rows) { assert.equal(row.error?.isError, true); assert.equal(row.error.code, row.expected); assert.ok(row.error.message?.trim()); assert.deepEqual(common(row.state), common(before)); }
    assert.equal((await f.call('submitGuess', repeated)).status, 'won');
    f.note('Douze démarrages invalides puis vérification du secret conservé', rows);
  });
  api('A06', 'Copies des entrées et des états', 'Modifier les tableaux fournis, états renvoyés et erreurs copiées ne change pas la partie.', async f => {
    await f.open();
    const r = await f.page.evaluate(async () => {
      const secret = ['rouge', 'rouge', 'bleu', 'vert']; await codeSecretTest.startGame({ secret }); secret.fill('violet');
      const guess = ['rouge', 'bleu', 'rouge', 'vert']; const returned = await codeSecretTest.submitGuess(guess); guess.fill('orange');
      const before = codeSecretTest.getState(); returned.history[0].guess.fill('jaune'); returned.history[0].result.wellPlaced = 99; returned.lastGuess.fill('orange'); returned.lastResult.misplaced = 99;
      const after = codeSecretTest.getState(); await codeSecretTest.submitGuess(null);
      const errorBefore = codeSecretTest.getState(), copy = codeSecretTest.getState(); copy.lastError.message = 'altéré'; copy.history.length = 0;
      return { before, after, errorBefore, errorAfter: codeSecretTest.getState(), won: await codeSecretTest.submitGuess(['rouge', 'rouge', 'bleu', 'vert']) };
    });
    assert.deepEqual(common(r.before).lastResult, { wellPlaced: 2, misplaced: 2 }); assert.deepEqual(common(r.after), common(r.before)); assert.deepEqual(common(r.errorAfter), common(r.errorBefore)); assert.equal(r.won.status, 'won'); f.note('Modifier les copies puis relire et gagner', r);
  });
  api('A07', 'Getters sans effet de bord', 'Cent lectures ne modifient aucun champ, y compris une erreur existante.', async f => {
    await start(f); await f.call('submitGuess', null); const before = await read(f);
    await f.page.evaluate(() => { for (let i = 0; i < 100; i++) { codeSecretTest.getConfig(); codeSecretTest.getState(); } });
    const after = await read(f); assert.deepEqual(common(after), common(before)); f.note('Cent lectures', { before, after });
  });
  for (const ending of ['won', 'lost']) api(`A08-${ending}`, ending === 'won' ? 'Victoire au dixième essai' : 'Défaite après dix essais', 'Refus au neuvième sans consommer ; dix coups valides, état final et refus prioritaires après fin ; redémarrage possible.', async f => {
    await start(f, Array(4).fill('rouge')); const guess = Array(4).fill('bleu');
    for (let i = 0; i < 9; i++) { const s = await f.call('submitGuess', guess); stateShape(s); assert.equal(s.status, 'playing'); assert.equal(s.attempts, i + 1); }
    const ninth = await read(f), refused = await f.call('submitGuess', ['rouge']); assert.equal(refused.lastError.code, 'invalid-length'); assert.deepEqual({ ...common(refused), lastError: null }, common(ninth));
    const end = await f.call('submitGuess', ending === 'won' ? Array(4).fill('rouge') : guess); stateShape(end); assert.equal(end.status, ending); assert.equal(end.attempts, 10); assert.deepEqual(end.lastResult, { wellPlaced: ending === 'won' ? 4 : 0, misplaced: 0 });
    for (const input of [null, [], Array(4).fill('rouge')]) { const s = await f.call('submitGuess', input); assert.equal(s.lastError.code, 'game-finished'); assert.deepEqual({ ...common(s), lastError: null }, common(end)); }
    const reset = await f.call('startGame', { secret: standard }); assert.deepEqual(common(reset), playing()); f.note('Neuvième, dixième, refus après fin et remise à zéro', { ninth, end, reset });
  });
  api('A09', 'Formes de redémarrage aléatoire', 'startGame(), undefined et {} réinitialisent depuis playing, won et lost ; aucune exigence de code différent.', async f => {
    await f.open(); const rows = [];
    for (const status of ['playing', 'won', 'lost']) for (const mode of ['omitted', 'undefined', 'empty']) {
      await f.call('startGame', { secret: Array(4).fill('rouge') });
      if (status === 'won') await f.call('submitGuess', Array(4).fill('rouge'));
      if (status === 'lost') for (let i = 0; i < 10; i++) await f.call('submitGuess', Array(4).fill('bleu'));
      const s = await f.call('startGame', mode === 'empty' ? {} : undefined, mode !== 'omitted'); assert.deepEqual(common(s), playing()); rows.push({ from: status, mode, state: s });
    } f.note('Neuf réinitialisations', rows);
  });
  api('A10', 'Six couleurs, répétitions autorisées', 'Chaque couleur identique quatre fois est acceptée et permet de gagner sur le même secret.', async f => {
    await f.open(); const rows = [];
    for (const c of colors) { const code = Array(4).fill(c); await f.call('startGame', { secret: code }); const s = await f.call('submitGuess', code); stateShape(s); assert.equal(s.status, 'won'); assert.deepEqual(s.lastResult, { wellPlaced: 4, misplaced: 0 }); rows.push({ color: c, state: s }); }
    f.note('Six parties monochromes', rows);
  });
  for (const [index, secret] of [standard, repeated].entries()) api(`A11-${index + 1}`, '1296 propositions sur un secret fixé', 'Toutes les 6⁴ propositions : score, état et unique ligne conformes à l’oracle ; nouveau départ avant chacune.', async f => {
    await f.open(); const expected = allCodes().map(guess => ({ guess, result: score(secret, guess) }));
    const batch = await f.page.evaluate(async ({ secret, expected }) => {
      const mismatches = [];
      for (const [index, row] of expected.entries()) {
        await codeSecretTest.startGame({ secret }); const s = await codeSecretTest.submitGuess(row.guess);
        if (s.attempts !== 1 || s.history.length !== 1 || JSON.stringify(s.lastGuess) !== JSON.stringify(row.guess) || s.lastResult?.wellPlaced !== row.result.wellPlaced || s.lastResult?.misplaced !== row.result.misplaced || s.status !== (row.result.wellPlaced === 4 ? 'won' : 'playing') || s.lastError !== null || JSON.stringify(s.history[0]?.guess) !== JSON.stringify(row.guess) || s.history[0]?.result.wellPlaced !== row.result.wellPlaced || s.history[0]?.result.misplaced !== row.result.misplaced) mismatches.push({ index, expected: row, obtained: s });
      } return { compared: expected.length, mismatches };
    }, { secret, expected });
    f.note('Comparer les 1296 codes en ordre lexicographique de la palette', { secret, ...batch }); assert.equal(batch.compared, 1296); assert.deepEqual(batch.mismatches, []);
  }, 'Oracle par minimum des fréquences totales, moins les positions exactes. Exhaustif uniquement sur les propositions de CE secret ; deux secrets sur les 1296 possibles.');
  api('A12', 'Tableaux indexés et propriétés remplacées', 'Les quatre valeurs indexées font foi ; une méthode some remplacée ne rend pas rose valide.', async f => {
    await f.open(); const r = await f.page.evaluate(async () => {
      const code = ['rouge', 'rouge', 'bleu', 'vert']; code[Symbol.iterator] = function* () { yield 'violet'; };
      await codeSecretTest.startGame({ secret: code }); const won = await codeSecretTest.submitGuess(code);
      await codeSecretTest.startGame({ secret: ['rouge', 'rouge', 'bleu', 'vert'] });
      const bad = ['rouge', 'rouge', 'bleu', 'rose']; bad.some = () => false;
      return { won, refused: await codeSecretTest.submitGuess(bad) };
    });
    assert.equal(r.won.status, 'won'); assert.deepEqual(r.won.lastGuess, repeated); assert.equal(r.refused.lastError.code, 'invalid-color'); assert.equal(r.refused.attempts, 0); f.note('Remplacer itérateur puis some sur les paramètres', r);
  });
  api('A13', 'Rechargement sans partie conservée', 'Après un secret imposé et un essai, recharger en mode test redonne not-started et un historique vide.', async f => {
    await start(f); await f.call('submitGuess', Array(4).fill('rouge')); await f.page.reload(); await f.page.waitForFunction(() => window.codeSecretTest);
    const s = await read(f); assert.deepEqual(common(s), initial()); f.note('Recharger après un coup', s);
  });
}
module.exports = { register, stateShape };
