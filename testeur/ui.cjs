'use strict';
const path = require('node:path');
const assert = require('node:assert/strict');
const { score, standard, repeated, colors } = require('./oracle.cjs');
const rgb = { rouge: [186, 61, 70], bleu: [53, 108, 165], vert: [54, 122, 86], jaune: [237, 204, 81], orange: [242, 155, 56], violet: [134, 92, 160] };
const titleCase = c => c[0].toUpperCase() + c.slice(1);
async function prepare(f, secret = repeated, width = 1280) {
  await f.page.setViewportSize({ width, height: width < 800 ? 900 : 1000 });
  await f.open(); await f.call('startGame', { secret });
  f.note('Préparation seulement : code connu via startGame', { secret, width, moves: 'Les propositions suivantes utilisent exclusivement les commandes visibles.' });
}
async function choose(f, guess, touch = false) {
  for (let i = 0; i < guess.length; i++) {
    await f.page.locator('#choices .choice').nth(i)[touch ? 'tap' : 'click']();
    await f.page.getByRole('button', { name: titleCase(guess[i]), exact: true })[touch ? 'tap' : 'click']();
  }
}
async function submit(f, guess, rows, secret, action, touch = false) {
  await choose(f, guess, touch); await f.page.getByRole('button', { name: /Valider la proposition/ })[touch ? 'tap' : 'click']();
  rows.push({ guess, result: score(secret, guess) });
  const status = rows.at(-1).result.wellPlaced === 4 ? 'won' : rows.length === 10 ? 'lost' : 'playing';
  await verify(f, action, rows, status);
}
async function verify(f, action, expectedRows, status = 'playing') {
  const sharp = require(process.env.SHARP_MODULE || 'sharp');
  const proof = `preuves/${f.result.id}-${String(f.result.steps.length).padStart(2, '0')}.webp`;
  const png = await f.page.screenshot({ fullPage: true, animations: 'disabled' });
  await sharp(png).webp({ lossless: true }).toFile(path.join(f.out, proof));
  const observed = await f.page.evaluate(() => {
    const rect = el => { const r = el.getBoundingClientRect(); return { x: r.x + scrollX, y: r.y + scrollY, width: r.width, height: r.height }; };
    const visible = el => { const s = getComputedStyle(el); return s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) > 0; };
    const rows = [...document.querySelectorAll('#history li')].map(row => {
      const result = row.querySelector('.result'), box = rect(result);
      const ranges = [];
      for (const child of result.childNodes) if (child.nodeType === Node.TEXT_NODE && child.textContent.trim()) { const range = document.createRange(); range.selectNodeContents(child); for (const r of range.getClientRects()) ranges.push({ x: r.x + scrollX, y: r.y + scrollY, width: r.width, height: r.height }); }
      return { colors: [...row.querySelectorAll('.pegs .swatch')].map(el => ({ label: el.getAttribute('aria-label')?.toLowerCase(), box: rect(el), visible: visible(el) })), result: result.innerText, resultBox: box, textBoxes: ranges, visible: visible(result) };
    });
    return { rows, width: innerWidth, pageWidth: document.documentElement.scrollWidth, counter: document.getElementById('counter').innerText, remaining: document.getElementById('remaining').innerText, message: document.getElementById('message').innerText, error: document.getElementById('message').classList.contains('error'), disabled: document.getElementById('submit').disabled, state: window.codeSecretTest?.getState() || null };
  });
  const { data, info } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  for (const row of observed.rows) for (const c of row.colors) {
    const x = Math.floor(c.box.x + c.box.width / 4), y = Math.floor(c.box.y + c.box.height / 2);
    const offset = (y * info.width + x) * info.channels; c.screenRGB = [...data.subarray(offset, offset + 3)];
  }
  f.result.steps.push({ action, expected: { history: expectedRows, status }, observed, proof });
  assert.equal(observed.rows.length, expectedRows.length, 'Nombre de lignes visibles');
  assert.ok(observed.pageWidth <= observed.width, 'Absence de débordement horizontal');
  for (let i = 0; i < expectedRows.length; i++) {
    const expected = expectedRows[i], row = observed.rows[i]; assert.deepEqual(row.colors.map(c => c.label), expected.guess, 'Ordre des noms dans l’historique');
    for (let j = 0; j < 4; j++) {
      const c = row.colors[j]; assert.ok(c.visible && c.box.width > 0 && c.box.height > 0);
      assert.ok(c.screenRGB.every((n, k) => Math.abs(n - rgb[expected.guess[j]][k]) <= 3), `Couleur réellement affichée ligne ${i + 1}, position ${j + 1} : ${c.screenRGB}`);
      const a = c.box, b = row.resultBox;
      assert.ok(a.x + a.width <= b.x + 1 || a.x >= b.x + b.width - 1 || a.y + a.height <= b.y + 1 || a.y >= b.y + b.height - 1, 'Aucun pion ne recouvre les indices');
    }
    if (expected.result) assert.equal(row.result, `${expected.result.wellPlaced} bien placée(s)\n${expected.result.misplaced} mal placée(s)`);
    else assert.match(row.result, /^[0-4] bien placée\(s\)\n[0-4] mal placée\(s\)$/);
    assert.ok(row.visible && row.textBoxes.length >= 2, 'Deux lignes d’indices rendues');
    for (const t of row.textBoxes) assert.ok(t.x >= row.resultBox.x - 1 && t.x + t.width <= row.resultBox.x + row.resultBox.width + 1 && t.x + t.width <= observed.width + 1, 'Texte des indices entièrement contenu');
  }
  assert.equal(observed.counter, status === 'won' ? 'Code trouvé !' : status === 'lost' ? 'Partie terminée' : `Essai ${expectedRows.length + 1} / 10`);
  assert.equal(observed.remaining, `${10 - expectedRows.length} restant${expectedRows.length === 9 ? '' : 's'}`);
  assert.equal(observed.disabled, status !== 'playing');
  if (observed.state) {
    assert.equal(observed.state.status, status); assert.equal(observed.state.attempts, expectedRows.length);
    assert.deepEqual(observed.state.history.map(r => r.guess), expectedRows.map(r => r.guess));
    for (let i = 0; i < expectedRows.length; i++) if (expectedRows[i].result) assert.deepEqual(observed.state.history[i].result, expectedRows[i].result);
  }
  if (status !== 'playing') {
    assert.equal(await f.page.locator('#choices button:disabled').count(), 4);
    assert.equal(await f.page.locator('#color-options button:disabled').count(), 6);
    assert.match(observed.message, status === 'won' ? /Bravo/ : /dix essais/);
  }
  return observed;
}
async function restart(f, action = 'Cliquer Nouvelle partie') {
  await f.page.getByRole('button', { name: /Nouvelle partie/ }).click();
  await verify(f, action, []);
  assert.deepEqual(await f.page.locator('#choices .choice').evaluateAll(nodes => nodes.map(n => n.dataset.color)), ['', '', '', '']);
  assert.equal(await f.page.locator('#choices .choice').first().evaluate(el => el === document.activeElement), true);
  assert.equal(await f.page.locator('#message.error').count(), 0);
}
function register(add) {
  const ui = (id, title, expected, run) => add(id, title, expected, 'Règles communes ; score indépendant par fréquences. Adaptateur DOM et couleurs de Code secret 0.4.0 ; contrôle des pixels de chaque pion et des rectangles de texte.', run);
  ui('U01', 'Partie normale sans aucune API', 'Sans test=1, jouer aux boutons jusqu’à une fin naturelle, compteur/historique cohérents et commandes bloquées.', async f => {
    await f.open(false); assert.equal(await f.page.evaluate(() => 'codeSecretTest' in window), false);
    await verify(f, 'Chargement normal, sans préparation API', []); const rows = [];
    for (let i = 0; i < 10; i++) {
      const guess = Array(4).fill('rouge'); await choose(f, guess); await f.page.locator('#submit').click(); rows.push({ guess, result: null });
      const text = await f.page.locator('#history li').last().locator('.result').innerText();
      const counts = text.match(/\d+/g).map(Number); assert.ok(counts[0] + counts[1] <= 4);
      if (i) assert.equal(text, await f.page.locator('#history li').first().locator('.result').innerText(), 'Même proposition, mêmes indices');
      const status = counts[0] === 4 ? 'won' : rows.length === 10 ? 'lost' : 'playing';
      await verify(f, `Proposition normale ${i + 1}, uniquement par boutons`, rows, status);
      if (status !== 'playing') break;
    }
    f.note('Limite du parcours aléatoire', 'Le secret est inconnu : ce parcours vérifie la cohérence et les commandes, pas la justesse numérique de ses indices. Les autres parcours utilisent un secret connu.');
    await restart(f);
  });
  ui('U02', 'Saisie vide, trois couleurs, puis quatre', 'Les deux propositions incomplètes sont expliquées sans essai ; compléter la quatrième donne un seul coup et efface l’erreur.', async f => {
    await prepare(f); await f.page.locator('#submit').click(); let r = await verify(f, 'Valider sans couleur', []); assert.ok(r.error && r.message.trim());
    await choose(f, ['rouge', 'bleu', 'vert']); await f.page.locator('#submit').click(); r = await verify(f, 'Valider trois couleurs', []); assert.ok(r.error && r.message.trim());
    await f.page.locator('#choices .choice').nth(3).click(); await f.page.getByRole('button', { name: 'Jaune', exact: true }).click(); await f.page.locator('#submit').click();
    r = await verify(f, 'Compléter et valider une seule fois', [{ guess: standard, result: score(repeated, standard) }]); assert.equal(r.error, false);
  });
  ui('U03', 'Palette, modification et ordre réel des couleurs', 'Six choix avec nom et pion ; modifier deux positions avant validation ; historique dans le bon ordre, répétitions autorisées et anciennes lignes conservées.', async f => {
    const secret = Array(4).fill('rouge'); await prepare(f, secret);
    for (const color of colors) { const b = f.page.getByRole('button', { name: titleCase(color), exact: true }); assert.equal(await b.isVisible(), true); assert.equal(await b.locator('canvas').count(), 1); }
    await choose(f, standard);
    await f.page.locator('#choices .choice').nth(0).click(); await f.page.getByRole('button', { name: 'Violet', exact: true }).click();
    await f.page.locator('#choices .choice').nth(1).click(); await f.page.getByRole('button', { name: 'Orange', exact: true }).click();
    await f.page.locator('#submit').click();
    const guess = ['violet', 'orange', 'vert', 'jaune'], rows = [{ guess, result: score(secret, guess) }];
    await verify(f, 'Modifier rouge en violet et bleu en orange, puis valider', rows);
    await submit(f, Array(4).fill('orange'), rows, secret, 'Valider quatre oranges ; conserver la première ligne');
  });
  ui('U04', 'Parcours entièrement au clavier', 'Après Nouvelle partie : Tab, Entrée et Espace composent quatre rouges et valident ; focus visible et historique correct.', async f => {
    await prepare(f, Array(4).fill('bleu')); await restart(f);
    await f.call('startGame', { secret: Array(4).fill('bleu') });
    f.note('Préparer le secret après le tirage aléatoire du redémarrage', { secret: Array(4).fill('bleu'), focus: 'première position conservée' });
    for (let i = 0; i < 4; i++) await f.page.keyboard.press('Tab');
    assert.equal(await f.page.getByRole('button', { name: 'Rouge', exact: true }).evaluate(el => el === document.activeElement), true);
    const focus = await f.page.evaluate(() => ({ visible: document.activeElement.matches(':focus-visible'), outline: getComputedStyle(document.activeElement).outlineStyle }));
    assert.equal(focus.visible, true); assert.notEqual(focus.outline, 'none');
    for (let i = 0; i < 4; i++) await f.page.keyboard.press(i % 2 ? 'Space' : 'Enter');
    for (let i = 0; i < 6; i++) await f.page.keyboard.press('Tab');
    assert.equal(await f.page.locator('#submit').evaluate(el => el === document.activeElement), true); await f.page.keyboard.press('Enter');
    await verify(f, 'Quatre choix et une validation au clavier', [{ guess: Array(4).fill('rouge'), result: { wellPlaced: 0, misplaced: 0 } }]); f.note('Focus clavier', focus);
  });
  ui('U05', 'Victoire au premier essai et redémarrage', 'Quatre bien placées, un essai, victoire visible, boutons indisponibles ; Nouvelle partie efface les choix et l’historique.', async f => {
    await prepare(f, standard); await submit(f, standard, [], standard, 'Gagner au premier essai par les boutons'); await restart(f, 'Recommencer depuis won');
  });
  ui('U06', 'Victoire au dixième essai par les commandes', 'Neuf propositions non gagnantes, compteur au dixième, victoire prioritaire au dixième, aucun onzième coup disponible.', async f => {
    const secret = Array(4).fill('rouge'), rows = []; await prepare(f, secret);
    for (let i = 0; i < 9; i++) await submit(f, Array(4).fill('bleu'), rows, secret, `Essai ${i + 1} : quatre bleus, par boutons`);
    await submit(f, secret, rows, secret, 'Essai 10 : quatre rouges, victoire'); await restart(f, 'Recommencer après victoire au dixième');
  });
  ui('U07', 'Défaite au dixième essai par les commandes', 'Dix propositions non gagnantes, dix lignes conservées, défaite visible et commandes bloquées ; remise à zéro depuis lost.', async f => {
    const secret = Array(4).fill('rouge'), rows = []; await prepare(f, secret);
    for (let i = 0; i < 10; i++) await submit(f, Array(4).fill('bleu'), rows, secret, `Essai ${i + 1} : quatre bleus, par boutons`);
    assert.equal(await f.page.locator('#secret, #reveal').count(), 0); await restart(f, 'Recommencer depuis lost');
  });
  ui('U08', 'Nouvelle partie pendant le jeu et après refus', 'Un coup puis Nouvelle partie : compteur et choix vides ; une erreur puis Nouvelle partie : erreur effacée et focus rétabli.', async f => {
    await prepare(f); await submit(f, standard, [], repeated, 'Jouer avant de recommencer'); await restart(f, 'Recommencer depuis playing');
    await f.page.locator('#submit').click(); assert.equal(await f.page.locator('#message.error').count(), 1); await restart(f, 'Recommencer après saisie refusée');
  });
  ui('U09', 'API et interface commandent la même partie', 'API R B R V sur secret R R B V : 2/2 ; boutons R R B V : victoire au deuxième coup dans le même historique.', async f => {
    await prepare(f); const guess = ['rouge', 'bleu', 'rouge', 'vert'];
    await f.call('submitGuess', guess); const rows = [{ guess, result: { wellPlaced: 2, misplaced: 2 } }];
    await verify(f, 'Parcours d’intégration : coup API observé à l’écran', rows);
    await submit(f, repeated, rows, repeated, 'Coup suivant par boutons, relu dans le même état API');
    f.note('Distinction avec les parcours UI purs', 'Ce seul parcours mélange volontairement les deux modes pour contrôler leur synchronisation.');
  });
  ui('U10', 'Toucher simulé à 375 px', 'Cibles au moins 44 px, remplissage automatique, correction d’une position, ordre et indices lisibles après validation.', async f => {
    await prepare(f, standard, 375);
    for (const b of await f.page.locator('#choices button, #color-options button, #submit, #restart').all()) { const box = await b.boundingBox(); assert.ok(box.width >= 44 && box.height >= 44, 'Cible tactile de 44 px'); }
    for (const color of ['rouge', 'bleu', 'orange', 'jaune']) await f.page.getByRole('button', { name: titleCase(color), exact: true }).tap();
    await f.page.locator('#choices .choice').nth(2).tap(); await f.page.getByRole('button', { name: 'Vert', exact: true }).tap();
    await f.page.locator('#submit').tap(); await verify(f, 'Quatre touches, correction orange → vert et validation tactile simulée', [{ guess: standard, result: { wellPlaced: 4, misplaced: 0 } }], 'won');
  });
  for (const width of [320, 390, 720]) ui(`U11-${width}`, `Historique complet à ${width} px`, 'Dix coups via les boutons, ordre exact, indices non recouverts ni tronqués, aucun débordement horizontal.', async f => {
    const secret = Array(4).fill('violet'), rows = []; await prepare(f, secret, width);
    for (let i = 0; i < 10; i++) await submit(f, standard, rows, secret, `Largeur ${width} px, essai ${i + 1}`, true);
  });
}
module.exports = { register };
