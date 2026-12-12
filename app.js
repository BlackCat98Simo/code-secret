/* L'interface et les vérifications de développement utilisent ce même moteur. */
'use strict';
const game = CodeSecret.createGame();
const testMode = new URLSearchParams(window.location.search).get('test') === '1';
const $ = id => document.getElementById(id);
const labels = ['Rouge', 'Bleu', 'Vert', 'Jaune', 'Orange', 'Violet'];
const symbols = ['R', 'B', 'V', 'J', 'O', 'Vi'];
const inks = ['#ba3d46', '#356ca5', '#367a56', '#edcc51', '#f29b38', '#865ca0'];
function peg(color) {
  const span = document.createElement('span');
  const index = CodeSecret.PALETTE.indexOf(color);
  span.className = `swatch ${color || ''}`;
  if (index < 0) span.textContent = '?';
  else {
    // Rasteriser le pion évite la transformation des fonds CSS par le mode nuit.
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 108; canvas.setAttribute('aria-hidden', 'true');
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = inks[index]; ctx.beginPath(); ctx.arc(54, 54, 53, 0, 2 * Math.PI); ctx.fill();
    ctx.fillStyle = index === 3 || index === 4 ? '#342308' : '#ffffff';
    ctx.font = 'bold 34px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(symbols[index], 54, 56); span.append(canvas);
  }
  span.setAttribute('aria-label', index < 0 ? 'À choisir' : labels[index]);
  span.title = index < 0 ? 'À choisir' : labels[index];
  return span;
}
const draft = Array(4).fill('');
let activePosition = 0;
const positions = draft.map((_, i) => {
  const button = document.createElement('button'); button.type = 'button'; button.className = 'choice';
  button.addEventListener('click', () => { activePosition = i; renderPicker(); });
  $('choices').append(button); return button;
});
const colorButtons = CodeSecret.PALETTE.map((color, i) => {
  const button = document.createElement('button'); button.type = 'button'; button.className = 'color-option';
  button.dataset.color = color;
  const sample = peg(color); sample.setAttribute('aria-hidden', 'true');
  button.append(sample, document.createTextNode(labels[i]));
  button.addEventListener('click', () => {
    draft[activePosition] = color;
    // Avancer seulement pendant le remplissage ; une correction garde sa position.
    if (draft.includes('')) activePosition = draft.indexOf('');
    renderPicker();
  });
  $('color-options').append(button); return button;
});
function renderPicker() {
  positions.forEach((button, i) => {
    const index = CodeSecret.PALETTE.indexOf(draft[i]);
    const name = index < 0 ? 'À choisir' : labels[index];
    const position = document.createElement('span'); position.className = 'position'; position.textContent = `POSITION ${i + 1}`;
    const sample = peg(draft[i]); sample.setAttribute('aria-hidden', 'true');
    const label = document.createElement('span'); label.className = 'choice-name'; label.textContent = name;
    button.replaceChildren(position, sample, label);
    button.dataset.color = draft[i]; button.setAttribute('aria-label', `Position ${i + 1} : ${name}`);
    button.setAttribute('aria-pressed', String(i === activePosition));
  });
  $('picker-help').textContent = `Choisissez la couleur de la position ${activePosition + 1}.`;
  colorButtons.forEach((button, i) => button.setAttribute('aria-pressed', String(draft[activePosition] === CodeSecret.PALETTE[i])));
}
CodeSecret.PALETTE.forEach((color, i) => {
  const item = document.createElement('span'); item.className = 'palette-item';
  item.append(peg(color), document.createTextNode(labels[i])); $('palette').append(item);
});
function render() {
  const state = game.snapshot();
  const ended = state.status === 'won' || state.status === 'lost';
  const unstarted = state.status === 'not-started';
  const remaining = 10 - state.attempts;
  $('counter').textContent = unstarted ? 'À démarrer' : ended ? (state.status === 'won' ? 'Code trouvé !' : 'Partie terminée') : `Essai ${state.attempts + 1} / 10`;
  $('remaining').textContent = `${remaining} restant${remaining === 1 ? '' : 's'}`;
  $('submit').disabled = ended || unstarted;
  [...positions, ...colorButtons].forEach(button => button.disabled = ended || unstarted);
  renderPicker();
  $('restart').textContent = unstarted ? 'Démarrer une partie' : '↻ Nouvelle partie';
  $('empty').hidden = state.history.length > 0;
  $('history').replaceChildren();
  state.history.forEach((row, i) => {
    const li = document.createElement('li'); li.className = 'history-row';
    const number = document.createElement('span'); number.className = 'row-number'; number.textContent = String(i + 1).padStart(2, '0');
    const colors = document.createElement('div'); colors.className = 'pegs'; row.guess.forEach(color => colors.append(peg(color)));
    const result = document.createElement('div'); result.className = 'result';
    result.append(document.createTextNode(`${row.result.wellPlaced} bien placée(s)`), document.createElement('br'), document.createTextNode(`${row.result.misplaced} mal placée(s)`));
    li.append(number, colors, result); $('history').append(li);
  });
  $('message').classList.toggle('error', Boolean(state.lastError));
  if (state.lastError) $('message').textContent = state.lastError.message;
  else if (ended) $('message').textContent = state.status === 'won' ? `Bravo ! Vous avez trouvé le code en ${state.attempts} essai(s).` : 'Les dix essais sont écoulés. Retentez votre chance avec un nouveau code !';
  else if (unstarted) $('message').textContent = 'Mode test : démarrez une partie avec l’API ou le bouton ci-dessous.';
  else if (state.lastResult) $('message').textContent = `${state.lastResult.wellPlaced} bien placée(s), ${state.lastResult.misplaced} mal placée(s). À vous de déduire la suite.`;
  else $('message').textContent = 'Le code est prêt. À vous de le découvrir.';
}
function startGame(options) {
  const state = game.start(options);
  draft.fill(''); activePosition = 0;
  render();
  return state;
}
function submitGuess(guess) {
  const state = game.submit(guess);
  render();
  return state;
}
$('guess-form').addEventListener('submit', event => {
  event.preventDefault();
  submitGuess([...draft]);
});
$('restart').addEventListener('click', () => {
  startGame(); positions[0].focus();
});
if (!testMode) startGame();
render();
// Expose only after the interface is ready; mutations resolve after rendering.
if (testMode) window.codeSecretTest = Object.freeze({
  version: '0.2',
  getConfig: () => ({
    apiVersion: '0.2', rulesVersion: 'code-couleurs-1.0',
    secretLength: 4, maxAttempts: 10, allowDuplicates: true,
    colors: [...CodeSecret.PALETTE]
  }),
  getState: () => game.snapshot(),
  startGame: async options => startGame(options),
  submitGuess: async guess => submitGuess(guess)
});
