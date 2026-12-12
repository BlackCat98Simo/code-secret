'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { score, examples, allCodes, colors } = require('./oracle.cjs');
const { totals, writeReport } = require('./report.cjs');
test('Oracle indépendant : neuf résultats officiels fixes', () => {
  for (const [secret, guess, wellPlaced, misplaced] of examples) assert.deepEqual(score(secret, guess), { wellPlaced, misplaced });
});
test('Générateur : exactement 1296 codes distincts et palette complète', () => {
  const codes = allCodes(); assert.equal(codes.length, 1296); assert.equal(new Set(codes.map(c => c.join(','))).size, 1296);
  for (const c of codes) assert.ok(c.length === 4 && c.every(x => colors.includes(x)));
  assert.deepEqual(score(['rouge', 'rouge', 'bleu', 'vert'], Array(4).fill('rouge')), { wellPlaced: 2, misplaced: 0 });
});
test('Rapport : un contrôle interrompu ou jamais lancé ne devient pas un succès', () => {
  const cases = [{ id: 'x', suite: 'api', startedAt: 'date', status: 'reussi' }, { id: 'y', suite: 'api', startedAt: 'date', status: 'ecart' }, { id: 'z', suite: 'api', startedAt: 'date', status: 'non-verifie' }, { id: 'w', suite: 'api', status: 'non-verifie' }];
  assert.deepEqual(totals(cases), { prevus: 4, lances: 3, reussis: 1, ecarts: 1, nonVerifies: 2 });
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'code-secret-report-'));
  writeReport(out, { cases: cases.map(c => ({ ...c, title: '<script>test</script>', expected: 'attendu', oracle: 'règle', steps: [] })), limitations: ['limite'], environment: {}, url: 'https://example.org/?a=1&b=2' });
  const html = fs.readFileSync(path.join(out, 'rapport.html'), 'utf8');
  assert.ok(html.includes('&lt;script&gt;test&lt;/script&gt;')); assert.ok(!html.includes('<script>test'));
  assert.ok(html.includes('Parcours non lancé')); assert.deepEqual(JSON.parse(fs.readFileSync(path.join(out, 'rapport.json'), 'utf8')).totals, totals(cases));
});
test('Les suites sont autonomes : aucune dépendance vers le moteur du jeu', () => {
  for (const file of ['run.cjs', 'api.cjs', 'ui.cjs', 'oracle.cjs']) assert.doesNotMatch(fs.readFileSync(path.join(__dirname, file), 'utf8'), /require\(['"]\.\.\//);
  const cases = []; require('./api.cjs').register((id, title, expected, oracle, run) => cases.push({ id, run }));
  assert.equal(new Set(cases.map(c => c.id)).size, cases.length); assert.ok(cases.length >= 20);
});
test('Les propriétés supplémentaires ne deviennent pas des exigences de conformité', () => {
  const { stateShape } = require('./api.cjs');
  const { initial } = require('./oracle.cjs');
  assert.doesNotThrow(() => stateShape({ ...initial(), libre: undefined, versionPersonnelle: 'x' }));
});
