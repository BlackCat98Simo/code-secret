// Parcours tactile simulé et contrôle des pixels réellement rendus, sans modifier le moteur.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const sharp = require(process.env.SHARP_MODULE || 'sharp');
const report = { codeVersion: '0.4.0', checks: [], limitations: ['Simulation Chrome ; mode nuit Samsung et filtre de confort visuel à reconfirmer sur le téléphone'] };
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    report.browser = browser.version();
    const context = await browser.newContext({ viewport: { width: 375, height: 900 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
    const page = await context.newPage(); const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    const url = process.env.BASE_URL || pathToFileURL(path.resolve('index.html')).href;
    const target = new URL(url); target.searchParams.set('test', '1');
    await page.goto(target.href); await page.waitForFunction(() => window.codeSecretTest);
    await page.evaluate(() => codeSecretTest.startGame({ secret: ['rouge', 'bleu', 'vert', 'jaune'] }));
    await page.locator('#submit').tap();
    assert.equal(await page.evaluate(() => codeSecretTest.getState().attempts), 0);
    const colors = ['rouge', 'bleu', 'vert', 'jaune', 'orange', 'violet'];
    for (const color of colors) {
      const button = page.locator(`#color-options [data-color="${color}"]`);
      const box = await button.boundingBox(); assert.ok(box.width >= 44 && box.height >= 44);
      assert.equal(await button.locator('canvas').count(), 1);
    }
    // Quatre touches successives remplissent les quatre positions sans ouvrir de menu.
    for (const color of ['rouge', 'bleu', 'orange', 'jaune']) await page.locator(`#color-options [data-color="${color}"]`).tap();
    await page.locator('#choices .choice').nth(2).tap();
    await page.locator('#color-options [data-color="vert"]').tap();
    assert.deepEqual(await page.locator('#choices .choice').evaluateAll(nodes => nodes.map(n => n.dataset.color)), ['rouge', 'bleu', 'vert', 'jaune']);
    await page.locator('#submit').tap();
    const state = await page.evaluate(() => codeSecretTest.getState());
    assert.equal(state.status, 'won'); assert.deepEqual(state.lastResult, { wellPlaced: 4, misplaced: 0 });
    assert.equal(await page.locator('#history li').count(), 1);
    assert.equal(await page.locator('#color-options button:disabled').count(), 6);
    report.checks.push({ id: 'touch', status: 'passed', observed: 'Six boutons ≥ 44 px, remplissage automatique, correction de position, refus incomplet sans essai, victoire 4/0 et historique concordant' });
    await page.locator('#restart').tap();
    assert.deepEqual(await page.locator('#choices .choice').evaluateAll(nodes => nodes.map(n => n.dataset.color)), ['', '', '', '']);
    const cdp = await context.newCDPSession(page);
    for (const mode of ['light', 'dark', 'auto-dark']) {
      await page.emulateMedia({ colorScheme: mode === 'light' ? 'light' : 'dark' });
      await cdp.send('Emulation.setAutoDarkModeOverride', { enabled: mode === 'auto-dark' });
      for (const [color, expected] of [['jaune', [237, 204, 81]], ['orange', [242, 155, 56]]]) {
        // Le quart gauche du disque évite la lettre centrale et le bord anticrénelé.
        const sample = page.locator(`#color-options [data-color="${color}"] .swatch`);
        const { data, info } = await sharp(await sample.screenshot()).removeAlpha().raw().toBuffer({ resolveWithObject: true });
        const offset = (Math.floor(info.height / 2) * info.width + Math.floor(info.width / 4)) * info.channels;
        const observed = [...data.subarray(offset, offset + 3)];
        assert.deepEqual(observed, expected);
        report.checks.push({ id: `${mode}-${color}`, status: 'passed', expected, observed });
      }
    }
    for (const width of [320, 375, 390, 720]) {
      await page.setViewportSize({ width, height: 900 });
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    }
    await page.setViewportSize({ width: 375, height: 900 });
    for (const color of ['jaune', 'orange', 'bleu', 'vert']) await page.locator(`#color-options [data-color="${color}"]`).tap();
    await page.locator('#submit').tap();
    await page.screenshot({ path: 'docs/images/colors-after-375.png', fullPage: true });
    assert.deepEqual(errors, []); report.status = 'passed';
    report.checks.push({ id: 'mobile', status: 'passed', observed: 'Aucun débordement à 320/375/390/720 px ; aucune erreur JavaScript' });
  } finally { await browser.close(); }
})().catch(e => { report.status = 'failed'; report.error = e.message; process.exitCode = 1; }).finally(() => {
  fs.writeFileSync(process.env.COLORS_REPORT_PATH || 'docs/colors-local-2026-12-12.json', JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify(report));
});
