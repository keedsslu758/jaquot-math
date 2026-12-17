/* Optional browser smoke test: plays every grade x strand through the real UI with random answers
   and fails on any JavaScript error. Needs Playwright:  npm i -D playwright && npx playwright install chromium
   Run with:  node tests/e2e.playwright.js */
const path = require('path');
const { chromium } = require('playwright');
const url = 'file://' + path.resolve(__dirname, '..', 'index.html');
(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 420, height: 900 } })).newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/fonts\.g|ERR_|Failed to load resource/.test(m.text())) errs.push('console: ' + m.text()); });
  let rounds = 0;
  for (const g of ['K', '1', '2', '3', '4', '5', '6']) for (const s of ['NS', 'UM', 'GT', 'DH', 'MIX']) {
    await page.goto(`${url}#/play/${g}/${s}`); await page.reload();
    for (let i = 0; i < 10; i++) {
      await page.waitForSelector('.choice:not([disabled])', { timeout: 3000 });
      const n = await page.locator('.choice').count();
      await page.locator('.choice').nth(Math.floor(Math.random() * n)).click();
      await page.locator('button.next').click();
    }
    await page.waitForSelector('.results', { timeout: 3000 }); rounds++;
  }
  console.log(`${rounds} rounds played, ${errs.length} error(s)`); errs.forEach((e) => console.log(e));
  await browser.close(); process.exit(errs.length ? 1 : 0);
})();
