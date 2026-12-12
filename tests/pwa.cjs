async function pick(page, position, color) {
  await page.locator('#choices .choice').nth(position).click();
  await page.locator(`#color-options [data-color="${color}"]`).click();
}
// Contrôles PWA avec un profil Chrome temporaire, sans installation système.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const report = { startedAt: new Date().toISOString(), codeVersion: '0.4.0', environment: 'Windows / Chrome / Playwright, profil temporaire', checks: [], runtimeErrors: [], limitations: ['Installation réelle depuis une icône non effectuée', 'Aucun smartphone physique utilisé', 'Mise à jour du cache simulée sur serveur local'] };
let context, server, revision = 'v0.4.0';
async function check(id, expected, run) {
  try { const observed = await run(); report.checks.push({ id, expected, observed: observed || expected, status: 'passed' }); console.log(`PASS ${id}: ${observed || expected}`); }
  catch (e) { report.checks.push({ id, expected, observed: e.message, status: 'failed' }); throw e; }
}
(async () => {
  fs.mkdirSync('tmp', { recursive: true });
  let base = process.env.BASE_URL;
  if (!base) {
    const root = process.cwd();
    const types = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.css': 'text/css', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml' };
    server = http.createServer((req, res) => {
      const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      if (!pathname.startsWith('/code-secret/')) { res.writeHead(404).end(); return; }
      const name = pathname.slice('/code-secret/'.length) || 'index.html';
      const file = path.resolve(root, name);
      if (!file.startsWith(root + path.sep) || name.startsWith('.') || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404).end(); return; }
      let body = fs.readFileSync(file);
      if (name === 'sw.js' || name === 'index.html') body = Buffer.from(body.toString('utf8').replaceAll('v0.4.0', revision));
      res.writeHead(200, { 'Content-Type': types[path.extname(name)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(body);
    });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    base = `http://127.0.0.1:${server.address().port}/code-secret/`;
  }
  report.target = base;
  const profile = fs.mkdtempSync(path.resolve('tmp/pwa-profile-'));
  const launch = async () => {
    const c = await chromium.launchPersistentContext(profile, { channel: 'chrome', headless: true, viewport: { width: 375, height: 900 }, serviceWorkers: 'allow' });
    c.on('page', p => p.on('pageerror', e => report.runtimeErrors.push(e.message)));
    return c;
  };
  context = await launch();
  let page = await context.newPage();
  report.browser = context.browser().version();
  page.setDefaultTimeout(20000);
  await check('PWA01-manifeste', 'Manifeste valide, périmètre /code-secret/, démarrage sans test=1, icônes PNG 192/512', async () => {
    assert.equal((await page.goto(base)).status(), 200);
    await page.waitForFunction(() => navigator.serviceWorker.controller);
    const manifestURL = await page.locator('link[rel=manifest]').getAttribute('href');
    const response = await context.request.get(new URL(manifestURL, base).href);
    const manifest = await response.json();
    assert.equal(manifest.name, 'Code secret — À vous de déduire'); assert.equal(manifest.display, 'standalone');
    assert.equal(new URL(manifest.scope, base).pathname, '/code-secret/');
    assert.equal(new URL(manifest.start_url, base).search, '');
    for (const size of [192, 512]) {
      const icon = manifest.icons.find(i => i.sizes === `${size}x${size}` && i.purpose === 'any'); assert.ok(icon);
      const r = await context.request.get(new URL(icon.src, base).href); assert.equal(r.status(), 200);
      const bytes = await r.body(); assert.equal(bytes.readUInt32BE(16), size); assert.equal(bytes.readUInt32BE(20), size);
    }
    assert.ok(manifest.icons.some(i => i.purpose === 'maskable'));
    const cdp = await context.newCDPSession(page);
    const parsed = await cdp.send('Page.getAppManifest'); assert.deepEqual(parsed.errors, []);
    const installability = await cdp.send('Page.getInstallabilityErrors'); report.installability = installability;
    assert.deepEqual(installability.installabilityErrors, []);
    return 'Manifeste et icônes conformes ; aucun critère d’installation en erreur dans Chrome';
  });
  await check('PWA02-aide-mobile', 'Aide installation accessible à 375 px et statut hors ligne prêt', async () => {
    await page.locator('#installation summary').click();
    assert.match(await page.locator('#installation').innerText(), /Android/);
    assert.match(await page.locator('#installation').innerText(), /iPhone/);
    await page.waitForFunction(() => document.getElementById('pwa-status').textContent.includes('hors connexion'));
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    await page.screenshot({ path: 'tmp/pwa-installation.png', fullPage: true });
    const qrURL = new URL('docs/images/qr-code-secret.png', base).href;
    const decoder = await page.evaluate(async url => {
      if (!('BarcodeDetector' in window)) return { supported: false };
      if (!(await BarcodeDetector.getSupportedFormats()).includes('qr_code')) return { supported: false };
      const image = await createImageBitmap(await (await fetch(url)).blob());
      const result = await new BarcodeDetector({ formats: ['qr_code'] }).detect(image);
      return { supported: true, values: result.map(r => r.rawValue) };
    }, qrURL);
    report.qrDecoder = decoder;
    if (decoder.supported) assert.deepEqual(decoder.values, ['https://blackcat98simo.github.io/code-secret/']);
    return decoder.supported ? 'Aide accessible, statut prêt et QR décodé vers l’URL publique' : 'Aide accessible et statut prêt ; décodeur QR natif indisponible dans Chrome';
  });
  await check('PWA03-fermer-rouvrir-hors-ligne', 'Après fermeture du navigateur, le profil conservé rouvre le jeu sans réseau et permet un coup', async () => {
    await context.close(); context = await launch(); await context.setOffline(true);
    page = await context.newPage(); page.setDefaultTimeout(20000);
    await page.goto(base);
    for (let i = 0; i < 4; i++) await pick(page, i, ['rouge', 'bleu', 'vert', 'jaune'][i]);
    await page.locator('#submit').click();
    assert.equal(await page.locator('#history li').count(), 1);
    assert.equal(await page.locator('#remaining').innerText(), '9 restants');
    await page.screenshot({ path: 'tmp/pwa-offline.png', fullPage: true });
  });
  await check('PWA04-api-hors-ligne', 'Secret R R B V, proposition R R R R : 2/0, 1 essai, même écran ; rechargement = not-started', async () => {
    await page.goto(new URL('?test=1', base).href);
    await page.waitForFunction(() => window.codeSecretTest);
    assert.equal(await page.evaluate(() => codeSecretTest.getState().status), 'not-started');
    const state = await page.evaluate(async () => {
      await codeSecretTest.startGame({ secret: ['rouge', 'rouge', 'bleu', 'vert'] });
      return await codeSecretTest.submitGuess(Array(4).fill('rouge'));
    });
    assert.deepEqual(state.lastResult, { wellPlaced: 2, misplaced: 0 }); assert.equal(state.attempts, 1);
    assert.equal(await page.locator('#history li').count(), 1);
    assert.match(await page.locator('#history li').innerText(), /2 bien placée\(s\)\n0 mal placée\(s\)/);
    assert.equal(await page.locator('#counter').innerText(), 'Essai 2 / 10');
    await page.reload(); assert.equal(await page.evaluate(() => codeSecretTest.getState().status), 'not-started');
  });
  await context.setOffline(false);
  if (server) {
    await check('PWA05-mise-a-jour', 'Nouvelle version en attente, partie préservée avant accord, actualisation et ancien cache supprimé après clic', async () => {
      await page.goto(base);
      for (let i = 0; i < 4; i++) await pick(page, i, 'bleu');
      await page.locator('#submit').click();
      await page.evaluate(() => caches.open('autre-application-a-conserver'));
      revision = 'v0.4.0-test-update';
      await page.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); await r.update(); });
      await page.locator('#update-notice').waitFor({ state: 'visible' });
      assert.equal(await page.locator('#history li').count(), 1);
      assert.equal(await page.locator('.version').innerText(), 'v0.4.0 · PWA');
      await Promise.all([page.waitForNavigation(), page.locator('#apply-update').click()]);
      await page.waitForFunction(() => document.querySelector('.version').textContent.includes('test-update'));
      assert.equal(await page.locator('#history li').count(), 0);
      const names = await page.evaluate(() => caches.keys());
      assert.ok(names.includes('code-secret-shell-v0.4.0-test-update'));
      assert.ok(!names.includes('code-secret-shell-v0.4.0')); assert.ok(names.includes('autre-application-a-conserver'));
    });
  }
  await check('PWA06-cache-et-erreurs', 'Cache limité aux fichiers statiques, aucun secret ni URL de test persisté, aucune erreur JS', async () => {
    const entries = await page.evaluate(async () => {
      const names = (await caches.keys()).filter(n => n.startsWith('code-secret-shell-'));
      const cache = await caches.open(names[0]); return (await cache.keys()).map(r => r.url);
    });
    assert.equal(entries.length, 11); assert.ok(entries.every(url => !new URL(url).search));
    assert.deepEqual(report.runtimeErrors, []); report.cachedResources = entries.map(url => new URL(url).pathname);
  });
  report.status = 'passed';
})().catch(e => { report.status = 'failed'; report.failure = e.message; console.error(e.message); process.exitCode = 1; }).finally(async () => {
  if (context) await context.close(); if (server) await new Promise(resolve => server.close(resolve));
  report.finishedAt = new Date().toISOString(); report.summary = { passed: report.checks.filter(c => c.status === 'passed').length, failed: report.checks.filter(c => c.status === 'failed').length };
  fs.writeFileSync(process.env.PWA_REPORT_PATH || 'docs/pwa-local-2026-12-12.json', JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({ status: report.status, ...report.summary }));
});
