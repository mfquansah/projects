// Browser test of the public demo against tools/demo_gateway_server.py (fake models).
// Run: python tools/demo_gateway_server.py 8799 &   then   NODE_PATH=$(npm root -g) node tools/e2e_demo.js
const { chromium } = require('playwright');
const fs = require('fs'), os = require('os'), path = require('path');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vl-e2e-demo-'));
fs.writeFileSync(path.join(tmp, 'bath.m4a'), 'baby giggling in the bath tub\n');
fs.writeFileSync(path.join(tmp, 'taxes.m4a'), 'a quick reminder about taxes and receipts\n');
fs.writeFileSync(path.join(tmp, 'c.m4a'), 'third file\n');
fs.writeFileSync(path.join(tmp, 'notes.txt'), 'not audio');
const BASE = 'http://127.0.0.1:' + (process.env.PORT || 8799);
let failed = 0;
const check = (name, ok, extra = '') => { console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok ? '' : '  ' + extra)); if (!ok) failed++; };

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', m => { if (m.type() === 'error' && !/40[139]|429/.test(m.text())) errors.push(m.text()); });
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));

  await page.goto(BASE + '/');
  await page.waitForSelector('.row');
  check('sample library is there', (await page.$$eval('.row', e => e.length)) >= 8);
  check('demo banner says fictional + deleted', /Public demo/.test(await page.textContent('.demo-banner')) && /fictional/.test(await page.textContent('.demo-banner')));
  check('add-your-own button goes to import', (await page.getAttribute('#demoTry','href')) === '#/import');
  check('demo note says it is for trying only', /only for trying things out/.test(await page.textContent('.demo-banner')));
  check('no Voice Memos / manual link', !(await page.$('.manual-link')));
  check('no sync line', !(await page.$('.sync')));

  // Import page: consent gating, no folder import
  await page.click('a[href="#/import"]');
  await page.waitForSelector('#demoConsent');
  check('no "From this computer" panel', !(await page.textContent('#main')).includes('From this computer'));
  check('limits are shown', /Up to 2 files/.test(await page.textContent('.drop')));
  check('Choose files is disabled until consent', await page.$eval('.drop .primary', b => b.disabled));
  await page.check('#demoConsent');
  check('Choose files enables after consent', !(await page.$eval('.drop .primary', b => b.disabled)));

  // too many files (client side)
  await page.setInputFiles('.drop input[type=file]', [path.join(tmp, 'bath.m4a'), path.join(tmp, 'taxes.m4a'), path.join(tmp, 'c.m4a')]);
  await page.waitForFunction(() => /up to 2 files/.test(document.querySelector('.sysnote')?.textContent || ''));
  check('too many files explained', true);

  // a real upload
  await page.setInputFiles('.drop input[type=file]', [path.join(tmp, 'bath.m4a')]);
  await page.waitForFunction(() => /Saved as/.test(document.body.innerText), null, { timeout: 15000 });
  check('upload finishes with a title', /Saved as/.test(await page.textContent('#main')));
  await page.click('a[href="#/search"]');
  await page.fill('#q', 'baby bath');
  await page.press('#q', 'Enter');
  await page.waitForSelector('.result', { timeout: 10000 });
  check('uploaded recording is searchable', /giggling|Baby/i.test(await page.textContent('#main')));

  // a second visitor does not see it
  const ctx2 = await browser.newContext();
  const p2 = await ctx2.newPage();
  await p2.goto(BASE + '/');
  await p2.waitForSelector('.row');
  const n1 = await page.evaluate(async () => (await (await fetch('/api/home')).json()).total_notes);
  const n2 = await p2.evaluate(async () => (await (await fetch('/api/home')).json()).total_notes);
  check('second browser sees only the samples', n2 === 11 && n1 === 12, `n1=${n1} n2=${n2}`);
  await ctx2.close();

  // start over
  await page.goto(BASE + '/#/');
  await page.waitForSelector('#demoReset');
  await Promise.all([page.waitForNavigation(), page.click('#demoReset')]);
  await page.waitForSelector('.row');
  check('start over restores the samples', (await page.evaluate(async () => (await (await fetch('/api/home')).json()).total_notes)) === 11);

  // phone layout
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto(BASE + '/#/import');
  await page.waitForSelector('#demoConsent');
  check('phone: no horizontal scroll', await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  await page.screenshot({ path: path.join(tmp, 'phone-import.png') });
  await page.setViewportSize({ width: 1280, height: 900 });

  // delete my data
  await page.goto(BASE + '/#/');
  await page.waitForSelector('#demoDelete');
  await page.click('#demoDelete');
  await page.waitForSelector('#demoGone');
  check('delete my data shows confirmation', /deleted/.test(await page.textContent('#demoGone')));
  const status = await page.evaluate(async () => (await fetch('/api/home')).status);
  check('after deleting, the old session is gone (401)', status === 401, String(status));

  check('no console errors', errors.length === 0, JSON.stringify(errors));
  await browser.close();
  console.log(failed ? `${failed} FAILED` : 'all passed');
  process.exit(failed ? 1 : 0);
})();
