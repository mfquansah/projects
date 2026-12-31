// End-to-end browser test of every screen against tools/demo_server.py. Run: node tools/e2e.js
const { chromium } = require('playwright');
const fs = require('fs'), os = require('os'), path = require('path');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vl-e2e-'));
fs.writeFileSync(path.join(tmp, 'bath.m4a'), 'baby giggling in the bath tub\n');
fs.writeFileSync(path.join(tmp, 'taxes.m4a'), 'a quick reminder about taxes and receipts\n');
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: false });
  const page = await ctx.newPage();
  const errors = [];
  let allow400 = false;  // only around a step that deliberately triggers a 400
  page.on('console', m => { if (m.type() === 'error' && !(allow400 && /400/.test(m.text()))) errors.push('console: ' + m.text()); });
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  const log = (k, v) => console.log(k.padEnd(34), v);
  const sane = async (where) => {
    const bad = await page.evaluate(() => (document.body.innerText.match(/\b(null|undefined|NaN)\b|\[object/g) || []));
    if (bad.length) { console.log('STRAY TEXT on ' + where + ': ' + JSON.stringify(bad)); errors.push('stray text on ' + where); }
  };

  await page.goto('http://127.0.0.1:8798/');
  await page.waitForSelector('.row');
  log('library rows', await page.$$eval('.row', e => e.length));
  log('placeholder', await page.getAttribute('#q', 'placeholder'));
  log('searchbox height', await page.$eval('.searchbox', e => Math.round(e.getBoundingClientRect().height)));
  log('try links', await page.$$eval('.tryline a', e => e.length));
  log('hero headline', await page.textContent('.hero h1'));
  log('collection cards (top 4)', await page.$$eval('.cards a .t', e => e.map(x => x.textContent).join(', ')));
  log('sidebar collections (all)', await page.$$eval('.cols a .name', e => e.length));
  log('numbered rows', await page.$$eval('.row .num', e => e.slice(0, 3).map(x => x.textContent).join(',')));
  await page.screenshot({ path: path.join(tmp, '1-library.png') });
  await sane('library');

  // instant results while typing, then Enter -> full answer
  await page.fill('#q', 'grocery');
  await page.waitForFunction(() => [...document.querySelectorAll('h2.eyebrow')].some(e => e.textContent.includes('Instant')));
  log('instant heading', await page.textContent('h2.eyebrow.ul'));
  await page.press('#q', 'Enter');
  await page.waitForSelector('.verdict');
  await page.waitForSelector('.result');
  log('verdict', await page.textContent('.verdict h1'));
  log('first label', await page.textContent('.result .label'));
  log('snippet marked words', await page.$$eval('.result mark', e => e.map(x => x.textContent).join(',')));
  log('snippet time chip', await page.textContent('.result .snip .chip'));
  await page.screenshot({ path: path.join(tmp, '2-search.png'), fullPage: true });
  await sane('search');

  // filters
  await page.selectOption('select[aria-label="Collection"]', 'Work & projects');
  log('results after collection filter', await page.$$eval('.result', e => e.length));
  await page.selectOption('select[aria-label="Collection"]', '');

  // open the first result at its timestamp
  await page.click('.result .snip .chip');
  await page.waitForSelector('.ntitle');
  log('note title', await page.textContent('.ntitle'));
  await page.waitForFunction(() => document.querySelectorAll('.bars i').length === 96);
  await page.waitForTimeout(600);
  const hs = await page.$$eval('.bars i', e => e.map(x => parseInt(x.style.height)));
  log('waveform bar heights vary', `${Math.min(...hs)}..${Math.max(...hs)}px`);
  log('sound dots', await page.$$eval('.mark-dot', e => e.map(x => x.title).join('; ')));
  log('transcript rows', await page.$$eval('.seg', e => e.length));
  await page.screenshot({ path: path.join(tmp, '3-note.png'), fullPage: true });
  await sane('note');
  // transcript click seeks; play button toggles
  await page.click('.seg >> nth=3');
  await page.waitForTimeout(500);
  log('time after clicking 0:09 row', await page.textContent('.time'));
  log('active segment', (await page.textContent('.seg.active')).slice(0, 30));
  await page.click('.big');
  await page.waitForTimeout(200);
  log('play button label', await page.getAttribute('.big', 'aria-label'));
  // transcript find
  await page.fill('.transhead input', 'oats');
  log('rows after find "oats"', await page.$$eval('.seg:has(mark)', e => e.length));
  await page.fill('.transhead input', '');

  // edit title + add a tag
  await page.click('text=Edit');
  await page.fill('input.edit.title', 'A grocery list that learns');
  await page.click('button:has-text("Save")');
  await page.waitForSelector('.ntitle:has-text("A grocery list that learns")');
  log('edited note line', await page.textContent('.small'));
  await page.click('.tagadd');
  await page.fill('.tagin', 'shopping');
  await page.press('.tagin', 'Enter');
  await page.waitForSelector('.tag:has-text("shopping")');
  log('tags', await page.$$eval('.tag', e => e.map(x => x.textContent.trim()).join(', ')));
  log('details rows', await page.$$eval('dl.det dt', e => e.map(x => x.textContent).join(',')));
  log('related', await page.$$eval('.related a b', e => e.length));

  // collection via sidebar
  await page.click('.cols a:has-text("Family memories")');
  await page.waitForSelector('.lrow');
  log('collection rows', await page.$$eval('.lrow', e => e.length));

  // attention: accept suggestion, archive from review, restore
  await page.click('.attn');
  await page.waitForSelector('h1:has-text("Needs attention")');
  await page.screenshot({ path: path.join(tmp, '4-attention.png'), fullPage: true });
  await sane('attention');
  log('attention sections', await page.$$eval('section h2', e => e.map(x => x.textContent).join(' | ')));
  await page.click('button:has-text("Accept")');
  await page.waitForTimeout(500);
  log('collections after accept', await page.$$eval('.cols a span:first-child', e => e.map(x => x.textContent).join(', ')));
  await page.click('button:has-text("Archive")');
  await page.waitForTimeout(500);
  log('archived section present', (await page.$$('h2:has-text("Archived")')).length);
  await page.click('button:has-text("Restore")');
  await page.waitForTimeout(400);

  // import via file chooser
  await page.click('.nav a:has-text("Import")');
  await page.waitForSelector('.drop');
  await page.screenshot({ path: path.join(tmp, '5-import.png') });
  await sane('import');
  await page.setInputFiles('input[type=file]:not([webkitdirectory])', [path.join(tmp, 'bath.m4a'), path.join(tmp, 'taxes.m4a')]);
  await page.waitForSelector('.frow');
  await page.waitForSelector('.banner', { timeout: 20000 });
  log('import rows', await page.$$eval('.frow .fstate', e => e.map(x => x.textContent.trim().slice(0, 50)).join(' || ')));
  log('banner', (await page.textContent('.banner p')).slice(0, 60));
  await page.screenshot({ path: path.join(tmp, '6-import-done.png'), fullPage: true });
  await sane('import-done');
  log('library count after import', await page.$eval('.cols', e => e.textContent));

  // dragging out of Voice Memos delivers nothing to a browser: the page must say so, not silently reset
  await page.evaluate(() => { const el = document.querySelector('.drop'); const dt = new DataTransfer(); el.dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true })); });
  await page.waitForSelector('.sysnote:has-text("Nothing came through")');
  log('empty drop message', 'shown');
  log('voice memos row', (await page.textContent('section[aria-label="Import from this computer"]')).includes('30 recordings found on this computer'));
  // import a folder by path: files are read in place and the originals must survive
  const folder = path.join(tmp, 'vm'); fs.mkdirSync(folder);
  fs.writeFileSync(path.join(folder, 'one.m4a'), 'baby babbling at the park');
  fs.writeFileSync(path.join(folder, 'two.m4a'), 'groceries milk eggs bread');
  await page.fill('input[aria-label="Folder path on this computer"]', folder);
  await page.click('button:has-text("Import this folder")');
  await page.waitForSelector('.frow:has-text("one.m4a") .fstate:has-text("Saved as")', { timeout: 20000 });
  await page.waitForSelector('.frow:has-text("two.m4a") .fstate:has-text("Saved as")', { timeout: 20000 });
  log('folder import', (await page.$$eval('.frow .fstate', e => e.map(x => x.textContent.trim().slice(0, 28)).join(' || '))));
  log('originals kept', fs.existsSync(path.join(folder, 'one.m4a')) && fs.existsSync(path.join(folder, 'two.m4a')));
  allow400 = true;
  await page.fill('input[aria-label="Folder path on this computer"]', path.join(tmp, 'nowhere'));
  await page.click('button:has-text("Import this folder")');
  await page.waitForSelector('.sysnote:has-text("isn\'t a folder")');
  log('bad path message', 'shown');
  allow400 = false;
  await sane('import-folder');

  // test batch: the 25 newest, timed, with an estimate for the rest; then import the remaining 5
  const total = async () => (await (await fetch('http://127.0.0.1:8798/api/home')).json()).total_notes;
  const until = async (fn, ms = 90000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await fn()) return true; await new Promise(r => setTimeout(r, 300)); } return false; };
  const base = await total();
  log('batch buttons present', (await page.$$('button:has-text("Import the next 100")')).length === 1 && (await page.$$('button:has-text("Try a test batch (25 newest)")')).length === 1);
  await page.click('button:has-text("Try a test batch (25 newest)")');
  await page.waitForSelector('section[aria-label="Batch results"]', { timeout: 90000 });
  const reportText = await page.textContent('section[aria-label="Batch results"]');
  log('batch imported newest 25 only', (await total()) - base === 25);
  log('report says 25 processed', /25 recordings processed/.test(reportText));
  log('report has time, Claude usage, estimate', /Time:/.test(reportText) && /Claude:/.test(reportText) && /The other 5 recordings/.test(reportText));
  log('report text', reportText.replace(/\s+/g, ' ').slice(0, 330));
  await page.screenshot({ path: path.join(tmp, '8-batch-report.png'), fullPage: true });
  await sane('batch-report');
  if ((await total()) - base !== 25) errors.push('test batch did not import exactly 25');
  await page.click('button:has-text("Import the remaining 5")');
  const rest = await until(async () => (await total()) - base === 30);
  log('remaining 5 imported', rest);
  if (!rest) errors.push('remaining recordings were not imported');
  await page.waitForFunction(() => !document.querySelector('section[aria-label="Batch results"]') || true);

  // automatic sync (its switch is shelved, so it is driven through the API): the sidebar shows status; nothing is imported twice
  const post = (url, body) => page.evaluate(async ([u, b]) => (await fetch(u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) })).status, [url, body]);
  const before = await total();
  log('no sync switch on the Import screen', (await page.$$('text=Keep in sync with Voice Memos')).length === 0 && (await page.$$('.sync')).length === 0);
  log('turn sync on (API)', await post('/api/sync/settings', { enabled: true }));
  await page.reload();
  await page.waitForFunction(() => /Synced/.test(document.querySelector('.sync')?.textContent || ''), null, { timeout: 60000 });
  log('sidebar sync status', (await page.textContent('.sync')).trim());
  log('already-imported files not duplicated', (await total()) === before);
  const VM = path.join(__dirname, '.demo', 'voicememos');
  fs.writeFileSync(path.join(VM, '20261116 100000-NEW.m4a'), 'a quick note about the dentist appointment');
  await page.click('.sync button:has-text("Sync now")');
  const second = await until(async () => (await total()) >= before + 1);
  log('new recording picked up', second && (await total()) - before === 1);
  if (!second) errors.push('sync did not pick up the new recording');
  await new Promise(r => setTimeout(r, 4000));   // another check cycle runs: nothing may be imported twice
  log('no duplicates after more checks', (await total()) - before === 1);
  log('originals untouched', fs.readdirSync(VM).length === 31);
  await post('/api/sync/settings', { enabled: false });
  await page.reload();
  await page.waitForSelector('.cols');
  log('sync line gone when off', (await page.$$('.sync')).length === 0);
  await sane('sync');

  // sidebar collections: the five biggest, then "See more"
  await page.goto('http://127.0.0.1:8798/#/');
  await page.waitForSelector('.cols');
  const shown = await page.$$eval('.cols a .name', els => els.map(e => e.textContent));
  const counts = await page.$$eval('.cols a .c', els => els.map(e => Number(e.textContent)));
  log('sidebar shows at most 5 collections', shown.length <= 5);
  log('sidebar collections are largest first', counts.every((c, i) => i === 0 || counts[i - 1] >= c));
  const more = await page.$('.more-cols');
  if (more) {
    await more.click();
    const all = await page.$$eval('.cols a .name', els => els.length);
    log('"See more" shows every collection', all > shown.length);
    await page.click('.more-cols');
    log('"Show fewer" folds the list back', (await page.$$('.cols a')).length === shown.length);
  }
  await sane('sidebar collections');

  // the share card (a pop-up): opens, is labelled, closes with Esc, and Download is its own visible button
  await page.goto('http://127.0.0.1:8798/#/note/2');
  await page.waitForSelector('.noteSide');
  log('download is its own button', await page.isVisible('a:has-text("Download audio")'));
  await page.click('text=Share by email…');
  await page.waitForSelector('.share-card');
  log('share card fields', await page.$$eval('.share-card label', e => e.map(x => x.textContent.trim().split('\n')[0]).slice(0, 2).join(' | ')));
  await sane('share card');
  await page.keyboard.press('Escape');
  log('share card closes with Esc', (await page.$$('.share-card')).length === 0);

  // All recordings: sort, filters and select mode (nothing is archived or deleted here)
  await page.goto('http://127.0.0.1:8798/#/all');
  await page.waitForSelector('.lrow');
  log('all recordings count', await page.textContent('.subtitle'));
  log('all recordings filters', await page.$$eval('.chips .chip', e => e.map(x => x.textContent.trim()).join(' | ')));
  log('year headings', await page.$$eval('.yhead span:first-child', e => e.map(x => x.textContent).join(',')));
  const firstTitle = await page.$eval('.lrow .lt', e => e.textContent);
  const pickChip = async (chipText, option) => {
    await page.click(`.chips .chip:has-text("${chipText}")`);
    await page.waitForSelector('.menu [role=option]');
    await page.click(`.menu [role=option]:has-text("${option}")`);
    await page.waitForTimeout(400);
  };
  await pickChip('Sort', 'Oldest first');
  log('sort changes the order', (await page.$eval('.lrow .lt', e => e.textContent)) !== firstTitle);
  await page.click('.chips .chip:has-text("Sort")');
  await page.keyboard.press('Escape');
  log('menu closes with Esc', (await page.$$('.menu')).length === 0);
  await pickChip('Any time', 'Custom range');
  await page.fill('input[aria-label="From date"]', '2099-01-01');
  await page.waitForTimeout(500);
  log('a filter with no matches says so', /No recordings match/.test(await page.textContent('.empty')));
  log('active filter chip is marked', (await page.$$('.chip.active')).length > 0);
  await page.click('.empty >> text=Clear filters');
  await page.waitForTimeout(400);
  await page.click('.selbtn');
  await page.click('.lrow >> nth=0');
  log('select mode counts', await page.textContent('.bulkcount'));
  await page.click('text=Delete permanently…');
  await page.waitForSelector('[role=alertdialog]');
  await page.keyboard.press('Escape');
  log('delete confirmation can be cancelled', (await page.$$('[role=alertdialog]')).length === 0);
  await page.click('.bulkbar >> text=Done');
  await sane('all recordings');

  // Insights: numbers, charts, and every bar opens the list filtered to exactly that bar
  await page.click('.nav a:has-text("Insights")');
  await page.waitForSelector('.stats');
  await sane('insights');
  log('insights tiles', await page.$$eval('.stat', e => e.map(x => x.textContent.trim()).join(' | ')));
  log('insights charts', await page.$$eval('.icard h2', e => e.map(x => x.textContent).join(' | ')));
  const libCount = Number((await page.textContent('.stat .sv')).trim());
  const bars = await page.$$eval('a.bar', e => e.map(x => x.title));
  log('bars with recordings', bars.length);
  // a month bar: the list it opens has exactly the bar's count
  const monthTitle = await page.$eval('.icard:has(h2:has-text("by month")) a.bar', e => e.title);
  const monthN = Number(monthTitle.match(/: (\d+)/)[1]);
  await page.click('.icard:has(h2:has-text("by month")) a.bar >> nth=0');
  await page.waitForSelector('.lrow');
  const subtitle = await page.textContent('.subtitle');
  log('month bar opens a filtered list', `${monthTitle} -> "${subtitle}"`);
  if (!subtitle.startsWith(String(monthN) + ' ') && !subtitle.startsWith(String(monthN) + ' of')) errors.push('month bar count does not match the list');
  log('list shows a back link to Insights', await page.textContent('.back'));
  log('custom range is filled in', await page.$$eval('.customrange input', e => e.map(x => x.value).join(' to ')));
  await page.click('.back');
  await page.waitForSelector('.stats');
  // a sound bar: shows a removable pill, and removing it restores the full list
  await page.click('.srow >> nth=0');
  await page.waitForSelector('.lrow');
  const pill = await page.textContent('.chips .pill');
  log('sound bar opens a filtered list', `pill "${pill.trim()}", ${await page.textContent('.subtitle')}`);
  await page.click('.chips .pill');
  await page.waitForTimeout(500);
  log('removing the pill restores the list', (await page.textContent('.subtitle')).startsWith(String(libCount)));
  // an hour bar and a length bar
  await page.goto('http://127.0.0.1:8798/#/insights'); await page.waitForSelector('.stats');
  await page.click('.icard:has(h2:has-text("Time of day")) a.bar >> nth=0');
  await page.waitForSelector('.lrow');
  log('hour bar opens a filtered list', `${await page.textContent('.chips .pill')} -> ${await page.textContent('.subtitle')}`);
  await page.goto('http://127.0.0.1:8798/#/insights'); await page.waitForSelector('.stats');
  await page.click('.icard:has(h2:has-text("How long")) a.bar >> nth=0');
  await page.waitForSelector('.lrow');
  log('length bar sets the Length chip', (await page.$$eval('.chips .chip', e => e.map(x => x.textContent.trim()))).find(t => t.startsWith('Length')));
  await sane('insights list');
  await page.goto('http://127.0.0.1:8798/#/search?q=baby');
  await page.waitForTimeout(1000);
  log('search has no select mode', (await page.$$('button:has-text("Select")')).length === 0);

  // phone width
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('http://127.0.0.1:8798/#/');
  await page.waitForSelector('.row');
  log('horizontal scroll at 390px', await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth));
  await page.screenshot({ path: path.join(tmp, '7-phone.png'), fullPage: true });
  log('ERRORS', JSON.stringify(errors));
  console.log('screenshots saved in', tmp);
  if (errors.length) process.exitCode = 1;
  await browser.close();
})().catch(e => { console.error('FAILED:', e.message.split('\n').slice(0, 6).join('\n')); process.exit(1); });
