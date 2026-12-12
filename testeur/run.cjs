'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const { writeReport } = require('./report.cjs');
async function main() {
  const args = process.argv.slice(2), options = {};
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--headed') options.headed = true;
    else if (['--url', '--suite', '--out', '--version', '--revision', '--timeout'].includes(args[i]) && args[i + 1]) options[args[i].slice(2)] = args[++i];
    else throw Error('Argument inconnu ou valeur manquante : ' + args[i]);
  }
  if (!options.url) throw Error('Usage : node run.cjs --url https://.../ --suite api|ui|all [--headed] [--out rapports/nom] [--version 0.4.0]');
  const url = new URL(options.url);
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) throw Error('URL publique HTTP(S), sans identifiants, requise.');
  const suite = options.suite || 'all'; if (!['api', 'ui', 'all'].includes(suite)) throw Error('Suite attendue : api, ui ou all.');
  const timeout = Number(options.timeout || 15000); if (!Number.isFinite(timeout) || timeout < 1000) throw Error('Délai invalide.');
  const out = path.resolve(options.out || path.join(__dirname, 'rapports', `${url.hostname}-${new Date().toISOString().replace(/[:.]/g, '-')}-${suite}`));
  if (fs.existsSync(out)) throw Error('Le dossier de rapport existe déjà ; choisir un nouveau --out pour préserver les preuves.');
  fs.mkdirSync(path.join(out, 'preuves'), { recursive: true });
  const sources = ['package.json', 'run.cjs', 'oracle.cjs', 'api.cjs', 'ui.cjs', 'report.cjs'];
  const fingerprint = crypto.createHash('sha256'); for (const file of sources) fingerprint.update(file).update(fs.readFileSync(path.join(__dirname, file)));
  const report = { url: url.href, startedAt: new Date().toISOString(), gameVersion: options.version || null, repositoryRevision: options.revision || null, testerVersion: '1.0.1', testerSha256: fingerprint.digest('hex'), environment: { os: process.platform, node: process.version, browser: null, headed: Boolean(options.headed), serviceWorkers: 'blocked' }, cases: [], limitations: ['Échantillonnage déterministe, pas de preuve de correction exhaustive du jeu.', 'Les contrôles API communs ne dépendent pas du DOM ; le lien avec l’écran relève de la suite UI.', 'L’adaptateur UI vise Code secret 0.4.0 ; un autre jeu peut nécessiter un autre adaptateur, sans changer les attentes API.', 'Souris, clavier et toucher mobile simulé dans Chrome ; aucun appareil physique piloté.', 'Secrets connus préparés via startGame ; les coups UI passent par les commandes visibles. U09 mélange volontairement un coup API et un coup UI pour vérifier leur synchronisation.', 'Ce rapport concerne uniquement cette URL ; les essais croisés demandent un rapport distinct pour chaque jeu et les mêmes sources de test.', 'Lecteur d’écran et autres navigateurs non contrôlés.'] };
  const definitions = [];
  const add = (suite, id, title, expected, oracle, run) => definitions.push({ suite, id, title, expected, oracle, run });
  if (suite !== 'ui') require('./api.cjs').register((...a) => add('api', ...a));
  if (suite !== 'api') require('./ui.cjs').register((...a) => add('ui', ...a));
  report.cases = definitions.map(({ run, ...c }) => ({ ...c, status: 'non-verifie', steps: [] }));
  let browser;
  try {
    const playwright = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
    for (const [name, spec] of [['playwright', process.env.PLAYWRIGHT_MODULE || 'playwright'], ['sharp', process.env.SHARP_MODULE || 'sharp']]) {
      try { report.environment[name] = require(spec + '/package.json').version; } catch { report.environment[name] = 'non relevé'; }
    }
    browser = await playwright.chromium.launch({ channel: 'chrome', headless: !options.headed });
    report.environment.browser = browser.version();
    for (let i = 0; i < definitions.length; i++) {
      const definition = definitions[i], result = report.cases[i]; result.startedAt = new Date().toISOString();
      const context = await browser.newContext({ viewport: { width: 1280, height: 1000 }, deviceScaleFactor: 1, serviceWorkers: 'block', hasTouch: true });
      const page = await context.newPage(); page.setDefaultTimeout(timeout); page.setDefaultNavigationTimeout(timeout);
      const runtimeErrors = []; page.on('pageerror', e => runtimeErrors.push(e.message));
      const fixture = {
        page, context, assert, out, url: url.href, timeout, result,
        note: (action, observed) => result.steps.push({ action, observed }),
        async open(test = true) {
          const target = new URL(url); target.searchParams.delete('test'); if (test) target.searchParams.set('test', '1');
          const response = await page.goto(target.href, { waitUntil: 'load' });
          assert.ok(response && response.ok(), `Chargement HTTP ${response?.status()}`);
          const shown = await page.locator('.version').first().textContent({ timeout: 500 }).catch(() => null);
          if (shown) report.displayedVersion = shown.trim();
          if (test) await page.waitForFunction(() => typeof window.codeSecretTest === 'object');
        },
        async call(method, value, hasArgument = true) {
          return await page.evaluate(async ({ method, value, hasArgument, timeout }) => {
            const api = window.codeSecretTest;
            const pending = hasArgument ? api[method](value) : api[method]();
            if (!(pending instanceof Promise)) throw Error('CONTRAT : mutation sans Promise');
            let timer;
            try { return await Promise.race([pending, new Promise((_, reject) => { timer = setTimeout(() => reject(Error('Appel API interrompu : délai dépassé')), timeout); })]); }
            finally { clearTimeout(timer); }
          }, { method, value, hasArgument, timeout });
        }
      };
      try {
        let caseTimer;
        try {
          await Promise.race([definition.run(fixture), new Promise((_, reject) => { caseTimer = setTimeout(() => reject(Error('Parcours interrompu : délai dépassé')), 120000); })]);
        } finally { clearTimeout(caseTimer); }
        assert.deepEqual(runtimeErrors, [], 'Erreurs JavaScript pendant le parcours');
        result.status = 'reussi'; result.observed = 'Toutes les assertions prévues ont été observées ; voir les étapes.';
      } catch (error) {
        const interrupted = error.name === 'TimeoutError' || /délai dépassé|Target closed|has been closed|net::|Executable doesn't exist/.test(error.message);
        result.status = interrupted ? 'non-verifie' : 'ecart'; result.observed = String(error.message).replaceAll(process.cwd(), '[projet testeur]');
        result.diagnostic = { type: error.name, runtimeErrors };
        if (error.name === 'AssertionError') { result.diagnostic.expected = error.expected; result.diagnostic.actual = error.actual; }
        try { const proof = `preuves/${result.id}-interruption.png`; await page.screenshot({ path: path.join(out, proof), fullPage: true, timeout: 3000 }); result.steps.push({ action: 'Écran au moment du constat', observed: { status: result.status }, proof }); } catch {}
      } finally { result.finishedAt = new Date().toISOString(); await context.close(); writeReport(out, report); }
      console.log(`${result.status.toUpperCase()} ${result.id} — ${result.title}`);
    }
  } catch (e) { report.interruption = String(e.message).replaceAll(process.cwd(), '[projet testeur]'); }
  finally { if (browser) await browser.close(); report.finishedAt = new Date().toISOString(); writeReport(out, report); }
  console.log(JSON.stringify(report.totals));
  if (report.totals.ecarts || report.totals.nonVerifies) process.exitCode = 1;
}
main().catch(e => { console.error(e.message); process.exitCode = 1; });
